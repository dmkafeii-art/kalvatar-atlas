// Provider-independent adapter for a model narrator. DISABLED unless every switch is on (see index.mjs):
// no request leaves the Worker without an owner-configured mode, model, key, prices and budget.
// Wire formats: Anthropic Messages and OpenAI-compatible Chat Completions. Verify both against the providers'
// current documentation before the first authorized call; the request shape is isolated in toRequest().
import { buildPrompt } from './prompt.mjs';
import { extractJSON } from './contract.mjs';

export class NarratorError extends Error {
  constructor(code, message) { super(message || code); this.code = code; }
}

// Prices are US dollars per million tokens, configured by the owner at activation (never guessed here).
// One dollar per million tokens is one micro-dollar per token, so costs stay in integers of micro-dollars.
export function costMicro(pricing, usage) {
  const uncached = Math.max(0, usage.inputTokens - usage.cachedInputTokens);
  return Math.ceil(uncached * pricing.inputPerMTok + usage.cachedInputTokens * (pricing.cachedInputPerMTok ?? pricing.inputPerMTok) + usage.outputTokens * pricing.outputPerMTok);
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
    // Providers that cache prompt prefixes automatically reuse the identical system and scene messages.
    toRequest: (model, p) => ({
      model, max_completion_tokens: p.maxOutputTokens, response_format: { type: 'json_object' },
      messages: [{ role: 'system', content: p.system }, { role: 'user', content: p.scene }, { role: 'user', content: p.turn }],
    }),
    fromResponse: body => ({
      text: body?.choices?.[0]?.message?.content || '',
      inputTokens: body?.usage?.prompt_tokens || 0,
      cachedInputTokens: body?.usage?.prompt_tokens_details?.cached_tokens || 0,
      outputTokens: body?.usage?.completion_tokens || 0,
      stop: body?.choices?.[0]?.finish_reason || null,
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
export const ATTEMPTS_PER_CALL = 2; // one repair retry for malformed JSON or clear language drift

export function createProviderNarrator({ format, model, apiKey, endpoint, pricing, fetchImpl = fetch, timeoutMs = 20000 }) {
  const f = FORMATS[format];
  if (!f) throw new NarratorError('narrator_misconfigured', 'Unknown provider format');
  if (!model || !apiKey) throw new NarratorError('narrator_misconfigured', 'Missing model or key');
  if (!pricing || !(pricing.inputPerMTok >= 0) || !(pricing.outputPerMTok >= 0)) throw new NarratorError('narrator_misconfigured', 'Missing prices');

  async function call(kind, ctx) {
    const prompt = buildPrompt(kind, ctx);
    const usages = [];
    let repair='json';
    for (let attempt = 1; attempt <= ATTEMPTS_PER_CALL; attempt++) {
      const started = Date.now();
      const p = attempt === 1 || repair==='transport' ? prompt : { ...prompt, turn: prompt.turn + (repair==='language'?'\nWrong language. Rewrite in the locked output language. JSON only.':'\nYour previous reply was not one valid JSON object. Reply again with only the JSON object.') };
      let res;
      try {
        res = await fetchImpl(endpoint || f.endpoint, { method: 'POST', headers: f.headers(apiKey), body: JSON.stringify(f.toRequest(model, p)), redirect: 'manual', signal: AbortSignal.timeout(timeoutMs) });
      } catch {
        throw Object.assign(new NarratorError('narrator_unreachable'), { usages });
      }
      // Manual redirect handling works on older Workers; never forward credentials.
      if([500,502,503,504,529].includes(res.status)&&attempt<ATTEMPTS_PER_CALL){repair='transport';continue;}
      if (!res.ok) throw Object.assign(new NarratorError(res.status === 429 ? 'narrator_rate_limited' : 'narrator_failed', `Provider status ${res.status}`), { usages });
      const body = await res.json().catch(() => null);
      const out = f.fromResponse(body);
      const usage = { provider: format, model, purpose: kind, attempt, inputTokens: out.inputTokens, cachedInputTokens: out.cachedInputTokens, outputTokens: out.outputTokens, latencyMs: Date.now() - started };
      usage.costMicro = costMicro(pricing, usage);
      usages.push(usage);
      const proposal = extractJSON(out.text);
      if (proposal) {
        if(kind==='narrate'&&clearlyWrongLanguage(proposal,ctx.language)){repair='language';continue}
        return { proposal, usage: sumUsage(usages) };
      }
      repair='json';
    }
    throw Object.assign(new NarratorError(repair==='language'?'narrator_language':'narrator_invalid'), { usages });
  }

  return {
    id: `${format}:${model}`,
    live: true,
    interpret: ctx => call('interpret', ctx),
    narrate: ctx => call('narrate', ctx),
  };
}

export function sumUsage(list) {
  const u = { provider: list[0]?.provider, model: list[0]?.model, purpose: list[0]?.purpose, attempts: list.length, inputTokens: 0, cachedInputTokens: 0, outputTokens: 0, costMicro: 0, latencyMs: 0 };
  for (const x of list) for (const k of ['inputTokens', 'cachedInputTokens', 'outputTokens', 'costMicro', 'latencyMs']) u[k] += x[k] || 0;
  return u;
}
