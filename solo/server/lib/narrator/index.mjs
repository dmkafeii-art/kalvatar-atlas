// Chooses the narrator for a request. The mock is the default and the only narrator until Kafeii authorizes
// paid calls. A live narrator needs ALL of: SOLO_AI_MODE=live, a provider format, a model, a key stored as a
// Worker secret, owner-confirmed prices, and a global monthly budget above zero. The database kill switch
// (solo_settings.ai_enabled) and the budget reservation are checked again on every turn.
import { createMockNarrator } from './mock.mjs';
import { createProviderNarrator, ATTEMPTS_PER_CALL, isAstra } from './provider.mjs';
import { worstCase } from './prompt.mjs';

const num = v => (v == null || v === '' ? NaN : Number(v));

export function narratorConfig(env = {}) {
  const pricing = { inputPerMTok: num(env.SOLO_PRICE_INPUT_PER_MTOK), outputPerMTok: num(env.SOLO_PRICE_OUTPUT_PER_MTOK), cachedInputPerMTok: num(env.SOLO_PRICE_CACHED_INPUT_PER_MTOK) };
  if (!Number.isFinite(pricing.cachedInputPerMTok)) delete pricing.cachedInputPerMTok;
  const writeRate=num(env.SOLO_PRICE_CACHE_WRITE_PER_MTOK);
  if(Number.isFinite(writeRate)&&writeRate>=0)pricing.cacheWriteInputPerMTok=writeRate;
  const missing = [];
  if (env.SOLO_AI_MODE !== 'live') missing.push('SOLO_AI_MODE=live');
  if (!['anthropic', 'openai'].includes(env.SOLO_AI_FORMAT)) missing.push('SOLO_AI_FORMAT');
  if (!env.SOLO_AI_MODEL) missing.push('SOLO_AI_MODEL');
  if (!env.SOLO_AI_KEY) missing.push('SOLO_AI_KEY (Worker secret)');
  if (!(pricing.inputPerMTok >= 0) || !(pricing.outputPerMTok >= 0)) missing.push('SOLO_PRICE_INPUT_PER_MTOK and SOLO_PRICE_OUTPUT_PER_MTOK');
  if(isAstra(env.SOLO_AI_FORMAT,env.SOLO_AI_MODEL)&&!(pricing.cacheWriteInputPerMTok>=pricing.inputPerMTok))missing.push('SOLO_PRICE_CACHE_WRITE_PER_MTOK');
  if (!(num(env.SOLO_GLOBAL_MONTHLY_MICROUSD) > 0)) missing.push('SOLO_GLOBAL_MONTHLY_MICROUSD');
  return { live: missing.length === 0, missing, format: env.SOLO_AI_FORMAT, model: env.SOLO_AI_MODEL, endpoint: env.SOLO_AI_ENDPOINT || undefined, pricing };
}

export function createNarrator(env = {}, { fetchImpl } = {}) {
  const cfg = narratorConfig(env);
  if (!cfg.live) return createMockNarrator();
  return createProviderNarrator({ format: cfg.format, model: cfg.model, apiKey: env.SOLO_AI_KEY, endpoint: cfg.endpoint, pricing: cfg.pricing, fetchImpl });
}

// The most a single turn can cost: an interpretation and a narration, each with one repair retry, every
// prompt at its full budget, every reply at its output cap, no cache discount. Budgets reserve this much.
// A chosen action skips the interpretation call.
export function worstCaseTurn(pricing, actionType = 'free', plan = {}) {
  const kinds = actionType === 'choice' ? ['narrate'] : ['interpret', 'narrate'];
  const attempts=plan.attempts??ATTEMPTS_PER_CALL;
  const calls = kinds.map(kind=>{const c=worstCase(kind);return {inputTokens:c.inputTokens+(plan.inputMargin||0),outputTokens:plan.maxOutputTokens?.[kind]??c.outputTokens};});
  const tokens = calls.reduce((t, c) => ({ inputTokens: t.inputTokens + c.inputTokens * attempts, outputTokens: t.outputTokens + c.outputTokens * attempts }), { inputTokens: 0, outputTokens: 0 });
  const inputRate=pricing?Math.max(pricing.inputPerMTok,pricing.cacheWriteInputPerMTok??0,pricing.cachedInputPerMTok??0):0;
  const micro = pricing ? Math.ceil(tokens.inputTokens * inputRate + tokens.outputTokens * pricing.outputPerMTok) : null;
  return { calls: kinds.length * attempts, ...tokens, micro };
}
