// Provider-independent adapter for a model narrator. DISABLED unless every switch is on (see index.mjs):
// no request leaves the Worker without an owner-configured mode, model, key, prices and budget.
// Wire formats: Anthropic Messages and OpenAI-compatible Chat Completions. Verify both against the providers'
// current documentation before the first authorized call; the request shape is isolated in toRequest().
import { buildPrompt, worstCase } from './prompt.mjs';
import { extractJSON } from './contract.mjs';
import { replyFault } from '../continuity.mjs';
import { absentVoice } from '../presence.mjs';

export class NarratorError extends Error {
  constructor(code, message) { super(message || code); this.code = code; }
}

// Prices are US dollars per million tokens, configured by the owner at activation (never guessed here).
// One dollar per million tokens is one micro-dollar per token, so costs stay in integers of micro-dollars.
export function costMicro(pricing, usage) {
  const read = Math.min(usage.inputTokens, Math.max(0, usage.cachedInputTokens || 0));
  const uncached = Math.max(0, usage.inputTokens - read);
  // GPT-6 cache writes can cost 1.25x ordinary input. If write telemetry is absent,
  // conservatively bill all non-cached input at the configured write rate.
  const writePrice = pricing.cacheWriteInputPerMTok ?? pricing.inputPerMTok;
  const written = Math.min(uncached, Math.max(0, usage.cacheWriteTokens ?? (pricing.cacheWriteInputPerMTok != null ? uncached : 0)));
  return Math.ceil((uncached - written) * pricing.inputPerMTok + written * writePrice + read * (pricing.cachedInputPerMTok ?? pricing.inputPerMTok) + usage.outputTokens * pricing.outputPerMTok);
}

// The text in parts, each reusable one marked at its end. A prefix under the provider's 1,024-token minimum is not
// worth a mark (five characters to a token is a cautious count for our rules and Spanish prose).
const MIN_CACHED = 1024 * 5;
function keep(text, ends, before = 0) {
  const marks = ends.filter(n => n > 0 && before + n >= MIN_CACHED), parts = [];
  let at = 0;
  for (const n of marks) { parts.push({ type: 'text', text: text.slice(at, n), prompt_cache_breakpoint: { mode: 'explicit' } }); at = n; }
  if (at < text.length) parts.push({ type: 'text', text: text.slice(at) });
  return marks.length ? parts : text;
}

const FORMATS = {
  anthropic: {
    endpoint: 'https://api.anthropic.com/v1/messages',
    headers: key => ({ 'x-api-key': key, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' }),
    toRequest: (model, p) => ({
      model, max_tokens: p.maxOutputTokens, temperature: 0.7,
      // The rules segment and the scene segment are marked as cacheable prefixes.
      system: [{ type: 'text', text: p.system, cache_control: { type: 'ephemeral' } }],
      messages: [{ role: 'user', content: [
        { type: 'text', text: p.scene, cache_control: { type: 'ephemeral' } },
        { type: 'text', text: p.turn },
      ] }],
    }),
    fromResponse: body => ({
      text: (body?.content || []).filter(c => c.type === 'text').map(c => c.text).join(''),
      inputTokens: (body?.usage?.input_tokens || 0) + (body?.usage?.cache_read_input_tokens || 0) + (body?.usage?.cache_creation_input_tokens || 0),
      cachedInputTokens: body?.usage?.cache_read_input_tokens || 0,
      outputTokens: body?.usage?.output_tokens || 0,
      stop: body?.stop_reason || null,
    }),
  },
  openai: {
    endpoint: 'https://api.openai.com/v1/chat/completions',
    headers: key => ({ authorization: `Bearer ${key}`, 'content-type': 'application/json' }),
    // `p.cache`: say what to keep (the rules, the town) instead of paying to store a tail that never comes back.
    toRequest: (model, p) => ({
      model, max_completion_tokens: p.maxOutputTokens, response_format: { type: 'json_object' },
      ...(p.reasoningEffort ? { reasoning_effort: p.reasoningEffort, service_tier: 'default', store: false } : {}),
      ...(p.cache ? { prompt_cache_options: { mode: 'explicit' } } : {}),
      messages: [{ role: 'system', content: p.cache ? keep(p.system, [p.system.length]) : p.system }, { role: 'user', content: p.cache ? keep(p.scene, p.reusable || [], p.system.length) : p.scene }, { role: 'user', content: p.turn }],
    }),
    fromResponse: body => ({
      text: body?.choices?.[0]?.message?.content || '',
      inputTokens: body?.usage?.prompt_tokens || 0,
      cachedInputTokens: body?.usage?.prompt_tokens_details?.cached_tokens || 0,
      ...(Number.isInteger(body?.usage?.prompt_tokens_details?.cache_write_tokens) ? { cacheWriteTokens: body.usage.prompt_tokens_details.cache_write_tokens } : {}),
      measured: Number.isInteger(body?.usage?.prompt_tokens) && Number.isInteger(body?.usage?.completion_tokens),
      outputTokens: body?.usage?.completion_tokens || 0,
      stop: body?.choices?.[0]?.finish_reason || null,
      refused: Boolean(body?.choices?.[0]?.message?.refusal),
    }),
  },
};

// High-confidence language drift check. Proper names and short/ambiguous replies are not classified.
const MARKERS={
 en:new Set('the you your yours they their them with from that this these those there into through while when what which were was have has been will would could should does her him his its to of at as and but are not'.split(' ')),
 es:new Set('el la las los que del una uno pero para con sus se te tú usted como por esta este mientras hacia sobre está están dice mira puedes tienes al lo le han hay eres'.split(' '))
};
export function clearlyWrongLanguage(proposal,language){
 if(!['en','es'].includes(language)||typeof proposal?.narration!=='string')return false;
 const opposite=language==='en'?'es':'en';
 const blocks=[proposal.narration,...proposal.narration.split(/\n+/u),proposal.summary,proposal.aftermath].filter(s=>typeof s==='string');
 return blocks.some(block=>{
  const words=block.toLowerCase().match(/[\p{L}]+/gu)||[];
  if(words.length<12)return false;
  const wrong=words.filter(w=>MARKERS[opposite].has(w)).length,expected=words.filter(w=>MARKERS[language].has(w)).length;
  return wrong>=6&&wrong>=expected*3+2;
 });
}
export const ATTEMPTS_PER_CALL = 2; // one bounded repair OR transport retry per model phase
// Why a provider refused a request before doing any work. Only allowlisted machine-readable codes cross this
// boundary, never raw error text. OpenAI answers 429 for all three of throttling, an empty prepaid balance and a
// spend limit set in its own dashboard; error.type 'insufficient_quota' alone does not tell the last two apart, so
// the specific code is read first. https://developers.openai.com/api/docs/guides/error-codes (24 Dec 2026)
const SPEND_LIMIT_CODES=new Set(['organization_spend_limit_exceeded','project_spend_limit_exceeded','api_key_spend_limit_exceeded','billing_hard_limit_reached']);
// Assigned by OpenAI to the account's usage tier: nobody switches it off.
const TIER_CODES=new Set(['organization_usage_limit_exceeded']);
const THROTTLE_CODES=new Set(['rate_limit_exceeded','requests','tokens','slow_down']);
const ACCESS_CODES=new Set(['invalid_api_key','model_not_found','permission_denied','insufficient_permissions','unsupported_country_region_territory']);
const CREDIT_CODES=new Set(['credit_balance_exhausted','insufficient_quota','billing_not_active','credit_balance_too_low','insufficient_credits','credits_exhausted','payment_required','billing_error']);
function retryDelay(res){
  const header=res.headers.get('retry-after');
  if(header==null||!header.trim())return null;
  const secs=/^\d+(?:\.\d+)?$/.test(header.trim())?Number(header):(Date.parse(header)-Date.now())/1000;
  return Number.isFinite(secs)?Math.max(1,Math.ceil(secs)):null;
}
async function providerRejection(res){
  if(res.status<400||res.status>=500)return null;
  const body=await res.json().catch(()=>null);
  const detail=providerDetail(res,body);
  // The specific code decides before the broad type: a throttled request may still say insufficient_quota.
  for(const c of [body?.error?.code,body?.code,body?.error?.type,body?.type]){
    if(TIER_CODES.has(c))return {code:'narrator_provider_tier',detail};
    if(SPEND_LIMIT_CODES.has(c))return {code:'narrator_provider_limit',detail};
    if(CREDIT_CODES.has(c))return {code:'narrator_provider_credit',detail};
    if(ACCESS_CODES.has(c))return {code:'narrator_provider_access',detail};
    if(res.status===429&&THROTTLE_CODES.has(c))break;
  }
  if(res.status===402)return {code:'narrator_provider_credit',detail};
  if(res.status===401||res.status===403)return {code:'narrator_provider_access',detail};
  if(res.status!==429)return {code:'narrator_failed',detail};
  const retryAfter=retryDelay(res);
  return {code:'narrator_rate_limited',detail,retryAfter:retryAfter??10,shortRetry:retryAfter==null?2:retryAfter<=2?retryAfter:null};
}
// What the provider really answered, for the server log and the owner alone. Keys and account ids are cut out.
const word=v=>typeof v==='string'&&/^[\w.:-]{1,80}$/.test(v)?v:null;
export const redact=v=>typeof v==='string'?v.replace(/\b(?:sk|org|proj|user|key|sess)[-_][\w*.-]{4,}/giu,'[…]').replace(/[\w.+-]+@[\w.-]+/gu,'[…]').replace(/[\u0000-\u001f\u007f]+/gu,' ').trim().slice(0,300):'';
function providerDetail(res,body){
  return {status:res.status,code:word(body?.error?.code)||word(body?.code),type:word(body?.error?.type)||word(body?.type),message:redact(body?.error?.message??body?.message),requestId:word(res.headers.get('x-request-id'))};
}
// The request was refused at the door: no inference, no cost, and repeating it by itself cannot help.
export const PROVIDER_REFUSALS=Object.freeze(['narrator_provider_credit','narrator_provider_limit','narrator_provider_tier','narrator_provider_access']);

// The flagship must have space for reasoning AND visible JSON. The same policy is used by the
// provider and reservation; never expand one without the other. Low effort is deliberate for live play.
export const ASTRA_POLICY = Object.freeze({ reasoningEffort:'low', maxOutputTokens:Object.freeze({interpret:800,narrate:1800}), inputMargin:128, flexible:true });
export const isAstra = (format, model) => format==='openai' && model==='gpt-6.3-astra';
export const isSol = (format, model) => format==='openai' && model==='gpt-6.2-sol';
export const isReasoningPilot = (format, model) => isAstra(format,model)||isSol(format,model);

export function createProviderNarrator({ format, model, apiKey, endpoint, pricing, fetchImpl = fetch, timeoutMs = 20000, maxAttempts = ATTEMPTS_PER_CALL, sleep = ms=>new Promise(resolve=>setTimeout(resolve,ms)) }) {
  const f = FORMATS[format];
  if (!f) throw new NarratorError('narrator_misconfigured', 'Unknown provider format');
  if (!model || !apiKey) throw new NarratorError('narrator_misconfigured', 'Missing model or key');
  if (!pricing || !(pricing.inputPerMTok >= 0) || !(pricing.outputPerMTok >= 0)) throw new NarratorError('narrator_misconfigured', 'Missing prices');

  if(isReasoningPilot(format,model)&&!(pricing.cacheWriteInputPerMTok>=pricing.inputPerMTok))throw new NarratorError('narrator_misconfigured','Missing GPT-6 cache-write rate');
  if(!Number.isInteger(maxAttempts)||maxAttempts<1||maxAttempts>ATTEMPTS_PER_CALL)throw new NarratorError('narrator_misconfigured','Invalid attempt limit');
  const plan = { ...(isReasoningPilot(format,model)?ASTRA_POLICY:{}), attempts:maxAttempts };
  // GPT-6 takes the marks. Should the provider refuse them, the same turn goes out once more in the plain form.
  let cacheControls = format === 'openai' && Boolean(plan.reasoningEffort);
  async function call(kind, ctx) {
    const base=buildPrompt(kind, ctx);
    let prompt = plan.reasoningEffort ? {...base,cache:cacheControls,reasoningEffort:plan.reasoningEffort,maxOutputTokens:plan.maxOutputTokens[kind]} : base;
    const usages = [];
    let repair='json',hint='';
    // No usage returned after an ambiguous remote failure: reserve conservatively rather than report zero.
    const unknownUsage = (attempt,started) => {
      if(!plan.reasoningEffort)return;
      const usage={provider:format,model,purpose:kind,attempt,inputTokens:worstCase(kind).inputTokens+plan.inputMargin,cachedInputTokens:0,outputTokens:plan.maxOutputTokens[kind],latencyMs:Date.now()-started,estimated:true};
      usage.costMicro=costMicro(pricing,usage);usages.push(usage);
    };
    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      const started = Date.now();
      const p = attempt === 1 || repair==='transport' ? prompt : { ...prompt, turn: prompt.turn + (repair==='language'?'\nWrong language. Rewrite in the locked output language. JSON only.':repair==='story'?'\n'+hint+' Same JSON shape. JSON only.':'\nYour previous reply was not one valid JSON object. Reply again with only the JSON object.') };
      let res;
      try {
        res = await fetchImpl(endpoint || f.endpoint, { method: 'POST', headers: f.headers(apiKey), body: JSON.stringify(f.toRequest(model, p)), redirect: 'manual', signal: AbortSignal.timeout(timeoutMs) });
      } catch {
        unknownUsage(attempt,started);
        throw Object.assign(new NarratorError('narrator_unreachable'), { usages });
      }
      // Rate limiting normally rejects before inference. Honor a long Retry-After
      // in the client instead of burning the save lease or making an unbounded
      // number of paid requests. A short retry shares the existing attempt cap.
      const rejection=await providerRejection(res);
      if(rejection&&res.status===400&&prompt.cache&&/cache|(unknown|unsupported|unrecognized|invalid)[^.]*(parameter|argument|content|type|value)/i.test(JSON.stringify([rejection.detail?.code,rejection.detail?.message]))&&!/policy|safety|moderation/i.test(JSON.stringify([rejection.detail?.code,rejection.detail?.message]))){
        console.error('solo cache marks refused',JSON.stringify(rejection.detail));
        cacheControls=false;prompt={...prompt,cache:false};attempt--;continue;
      }
      if(rejection){
        if(rejection.code==='narrator_rate_limited'&&rejection.shortRetry!=null&&attempt<maxAttempts){
          repair='transport';await sleep(rejection.shortRetry*1000);continue;
        }
        throw Object.assign(new NarratorError(rejection.code),{usages,provider:{...rejection.detail,model,phase:kind},...(rejection.retryAfter!=null?{retryAfter:rejection.retryAfter}:{})});
      }
      // Manual redirect handling works on older Workers; never forward credentials.
      if([500,502,503,504,529].includes(res.status)){
        unknownUsage(attempt,started);
        if(attempt<maxAttempts){repair='transport';continue;}
      }
      if (!res.ok) throw Object.assign(new NarratorError('narrator_failed', `Provider status ${res.status}`), { usages, provider: { ...providerDetail(res, await res.json().catch(() => null)), model, phase: kind } });
      const body = await res.json().catch(() => null);
      const out = f.fromResponse(body);
      if(plan.reasoningEffort&&!out.measured)unknownUsage(attempt,started);
      else {
        const usage = { provider: format, model, purpose: kind, attempt, inputTokens: out.inputTokens, cachedInputTokens: out.cachedInputTokens, ...(out.cacheWriteTokens!=null?{cacheWriteTokens:out.cacheWriteTokens}:{}), outputTokens: out.outputTokens, latencyMs: Date.now() - started };
        usage.costMicro = costMicro(pricing, usage);
        if(plan.reasoningEffort&&pricing.cacheWriteInputPerMTok!=null&&out.cacheWriteTokens==null)usage.estimated=true;
        usages.push(usage);
      }
      // A provider boundary is not malformed JSON. Do not send a repair/retry around a refusal.
      if(out.refused||out.stop==='content_filter'||out.stop==='refusal')throw Object.assign(new NarratorError('narrator_boundary'),{usages});
      const proposal = extractJSON(out.text);
      if (proposal) {
        if(kind==='narrate'&&clearlyWrongLanguage(proposal,ctx.language)){repair='language';continue}
        // Someone else answering, bookkeeping talk or a repeated reply gets the same single bounded repair,
        // never an extra call: on the last attempt the engine settles what it can.
        const ghost=kind==='narrate'&&attempt<maxAttempts&&!ctx?.input?.oocOnly?absentVoice(proposal?.narration,ctx):null;
        const fault=ghost?{hint:`${ghost.names[0]} is not in this scene and cannot speak, act or arrive. Tell it again with only the people in cast.here.`}:kind==='narrate'&&attempt<maxAttempts?replyFault(proposal,ctx):null;
        if(fault){repair='story';hint=fault.hint;continue}
        return { proposal, usage: sumUsage(usages) };
      }
      repair='json';
    }
    throw Object.assign(new NarratorError(repair==='language'?'narrator_language':'narrator_invalid'), { usages });
  }

  // One tiny request, on the same address and key as a turn, never repeated. It says whether this model answers now.
  async function probe() {
    const started = Date.now(), p = { system: 'Reply with the JSON object {"ok":true}.', scene: 'Connection check.', turn: 'JSON only.', maxOutputTokens: 64, ...(plan.reasoningEffort ? { reasoningEffort: plan.reasoningEffort, cache: cacheControls } : {}) };
    let res;
    try { res = await fetchImpl(endpoint || f.endpoint, { method: 'POST', headers: f.headers(apiKey), body: JSON.stringify(f.toRequest(model, p)), redirect: 'manual', signal: AbortSignal.timeout(timeoutMs) }); }
    catch { return { model, ok: false, code: 'narrator_unreachable', provider: null, costMicro: 0, latencyMs: Date.now() - started }; }
    const account = { organization: word(res.headers.get('openai-organization')), project: word(res.headers.get('openai-project')) };
    if (!res.ok) {
      const rejection = await providerRejection(res);
      return { model, ok: false, code: rejection?.code || 'narrator_failed', provider: { ...(rejection?.detail || providerDetail(res, null)), model, phase: 'check' }, ...account, costMicro: 0, latencyMs: Date.now() - started };
    }
    const out = f.fromResponse(await res.json().catch(() => null));
    return { model, ok: true, code: null, provider: null, ...account, inputTokens: out.inputTokens, outputTokens: out.outputTokens, costMicro: costMicro(pricing, out), latencyMs: Date.now() - started };
  }

  return {
    probe,
    id: `${format}:${model}`,
    model, live: true, plan,
    withAttempts: count=>createProviderNarrator({format,model,apiKey,endpoint,pricing,fetchImpl,timeoutMs,maxAttempts:count,sleep}),
    interpret: ctx => call('interpret', ctx),
    narrate: ctx => call('narrate', ctx),
  };
}

export function sumUsage(list) {
  const u = { provider: list[0]?.provider, model: list[0]?.model, purpose: list[0]?.purpose, attempts: list.length, inputTokens: 0, cachedInputTokens: 0, outputTokens: 0, costMicro: 0, latencyMs: 0 };
  for (const x of list) for (const k of ['inputTokens', 'cachedInputTokens', 'outputTokens', 'costMicro', 'latencyMs']) u[k] += x[k] || 0;
  if(list.some(x=>x.estimated))u.estimated=true;
  return u;
}

