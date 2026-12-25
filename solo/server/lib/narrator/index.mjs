// Chooses the narrator for a request. The mock is the default and the only narrator until Kafeii authorizes
// paid calls. A live narrator needs ALL of: SOLO_AI_MODE=live, a provider format, a model, a key stored as a
// Worker secret, owner-confirmed prices, and a budget: the unlimited mode or a global monthly amount above zero. The database kill switch
// (solo_settings.ai_enabled) and the budget reservation are checked again on every turn.
import { createMockNarrator } from './mock.mjs';
import { createProviderNarrator, ATTEMPTS_PER_CALL, isReasoningPilot } from './provider.mjs';
import { worstCase } from './prompt.mjs';

const num = v => (v == null || v === '' ? NaN : Number(v));

function readPricing(env, prefix) {
  const pricing = { inputPerMTok: num(env[prefix+'INPUT_PER_MTOK']), outputPerMTok: num(env[prefix+'OUTPUT_PER_MTOK']), cachedInputPerMTok: num(env[prefix+'CACHED_INPUT_PER_MTOK']) };
  if (!Number.isFinite(pricing.cachedInputPerMTok)) delete pricing.cachedInputPerMTok;
  const writeRate=num(env[prefix+'CACHE_WRITE_PER_MTOK']);
  if(Number.isFinite(writeRate)&&writeRate>=0)pricing.cacheWriteInputPerMTok=writeRate;
  return pricing;
}
const validRates=p=>Number.isFinite(p.inputPerMTok)&&p.inputPerMTok>=0&&Number.isFinite(p.outputPerMTok)&&p.outputPerMTok>=0&&(p.cachedInputPerMTok==null||p.cachedInputPerMTok>=0);
export function narratorConfig(env = {}) {
  const pricing=readPricing(env,'SOLO_PRICE_');
  const missing = [];
  if (env.SOLO_AI_MODE !== 'live') missing.push('SOLO_AI_MODE=live');
  if (!['anthropic', 'openai'].includes(env.SOLO_AI_FORMAT)) missing.push('SOLO_AI_FORMAT');
  if (!env.SOLO_AI_MODEL) missing.push('SOLO_AI_MODEL');
  if (!env.SOLO_AI_KEY) missing.push('SOLO_AI_KEY (Worker secret)');
  if (!validRates(pricing)) missing.push('SOLO_PRICE_INPUT_PER_MTOK and SOLO_PRICE_OUTPUT_PER_MTOK');
  if(isReasoningPilot(env.SOLO_AI_FORMAT,env.SOLO_AI_MODEL)&&!(pricing.cacheWriteInputPerMTok>=pricing.inputPerMTok))missing.push('SOLO_PRICE_CACHE_WRITE_PER_MTOK');
  if (env.SOLO_BUDGET_MODE !== 'unlimited' && !(num(env.SOLO_GLOBAL_MONTHLY_MICROUSD) > 0)) missing.push('SOLO_GLOBAL_MONTHLY_MICROUSD');
  // A phase-specific model is optional for legacy deployments, but an incomplete hybrid config
  // never silently uses the other model or the wrong rates.
  const splitConfigured=Object.keys(env).some(k=>k==='SOLO_INTERPRET_MODEL'||k.startsWith('SOLO_INTERPRET_PRICE_'));
  const interpretModel=splitConfigured?env.SOLO_INTERPRET_MODEL:undefined;
  const interpretPricing=splitConfigured?readPricing(env,'SOLO_INTERPRET_PRICE_'):undefined;
  if(splitConfigured){
    if(env.SOLO_AI_FORMAT!=='openai'||!isReasoningPilot(env.SOLO_AI_FORMAT,interpretModel))missing.push('SOLO_INTERPRET_MODEL');
    if(!validRates(interpretPricing)||!(interpretPricing.cacheWriteInputPerMTok>=interpretPricing.inputPerMTok))missing.push('SOLO_INTERPRET_PRICE_*');
  }
  return { live: missing.length === 0, missing, format: env.SOLO_AI_FORMAT, model: env.SOLO_AI_MODEL, endpoint: env.SOLO_AI_ENDPOINT || undefined, pricing, ...(splitConfigured?{interpretModel,interpretPricing}:{}) };
}

export function createNarrator(env = {}, { fetchImpl } = {}) {
  const cfg = narratorConfig(env);
  if (!cfg.live) return createMockNarrator();
  const shared={format:cfg.format,apiKey:env.SOLO_AI_KEY,endpoint:cfg.endpoint,fetchImpl};
  const narrator=createProviderNarrator({...shared,model:cfg.model,pricing:cfg.pricing});
  if(!cfg.interpretModel)return narrator;
  const interpreter=createProviderNarrator({...shared,model:cfg.interpretModel,pricing:cfg.interpretPricing});
  function combine(i,n){
    return {
      id: `${i.id}→${n.id}`, model:n.model, interpretModel:i.model, live:true,
      labRunners:[{runner:i,pricing:cfg.interpretPricing},{runner:n,pricing:cfg.pricing}],
      plan:{attempts:n.plan.attempts,flexible:Boolean(i.plan.flexible&&n.plan.flexible),
        phases:{interpret:{...i.plan,pricing:cfg.interpretPricing},narrate:{...n.plan,pricing:cfg.pricing}}},
      withAttempts:count=>combine(i.withAttempts(count),n.withAttempts(count)),
      interpret:ctx=>i.interpret(ctx),narrate:ctx=>n.narrate(ctx),
    };
  }
  return combine(interpreter,narrator);
}

// The most a single turn can cost: an interpretation and a narration, each with one repair retry, every
// prompt at its full budget, every reply at its output cap, no cache discount. Budgets reserve this much.
// A chosen action skips the interpretation call.
export function worstCaseTurn(pricing, actionType = 'free', plan = {}) {
  const kinds = ['choice','direction'].includes(actionType) ? ['narrate'] : ['interpret', 'narrate'];
  let calls=0,inputTokens=0,outputTokens=0,micro=0,priced=true;
  for(const kind of kinds){
    const phase=plan.phases?.[kind]??plan;
    const rates=phase.pricing??pricing;
    const attempts=phase.attempts??plan.attempts??ATTEMPTS_PER_CALL;
    const c=worstCase(kind),input=c.inputTokens+(phase.inputMargin||0),output=phase.maxOutputTokens?.[kind]??c.outputTokens;
    calls+=attempts;inputTokens+=input*attempts;outputTokens+=output*attempts;
    if(!rates){priced=false;continue;}
    const inputRate=Math.max(rates.inputPerMTok,rates.cacheWriteInputPerMTok??0,rates.cachedInputPerMTok??0);
    // Each call is rounded up separately, as in the usage ledger.
    micro+=attempts*Math.ceil(input*inputRate+output*rates.outputPerMTok);
  }
  return {calls,inputTokens,outputTokens,micro:priced?micro:null};
}
