// Paying less to read the same (Kafeii, 25 December): the rules and the town are marked for reuse, nothing else is
// stored, no word is lost, and a provider that refuses the marks still gets the turn. No network.
import assert from 'node:assert/strict';
import { engine, CHARACTER } from './server-helpers.mjs';
import { diceRoller } from '../server/lib/rng.mjs';
import { epochAt } from '../server/lib/calendar.mjs';
import { createProviderNarrator, costMicro } from '../server/lib/narrator/provider.mjs';
import { buildPrompt } from '../server/lib/narrator/prompt.mjs';

const E = engine(); let checks = 0; const ok = (v, m) => { checks++; assert.ok(v, m); }, eq = (a, b, m) => { checks++; assert.deepEqual(a, b, m); };
const pricing = { inputPerMTok: 8, outputPerMTok: 40, cachedInputPerMTok: 0.4, cacheWriteInputPerMTok: 10 };
const text = c => typeof c === 'string' ? c : c.map(x => x.text).join(''), marks = body => { let at = '', out = []; for (const m of body.messages) for (const p of typeof m.content === 'string' ? [{ text: m.content }] : m.content) { at += p.text; if (p.prompt_cache_breakpoint) out.push(at); } return out; };
const good = () => new Response(JSON.stringify({ choices: [{ message: { content: JSON.stringify({ narration: 'x', choices: [], proposals: [], summary: 'x' }) } }], usage: { prompt_tokens: 5000, completion_tokens: 200, prompt_tokens_details: { cached_tokens: 2300, cache_write_tokens: 0 } } }));
for (const language of ['es', 'en']) {
  // Real contexts of a few turns in the same place.
  const seen = []; let s = E.createState({ characterInput: CHARACTER, startId: 'goldwind', language, origin: {}, epoch: epochAt(new Date('2026-12-19T15:00:00Z')) });
  const N = { id: 's', live: false, async interpret() { return { proposal: { affordance: null, intent: 'x', check: null }, usage: {} }; }, async narrate(c) { seen.push(c); return { proposal: { narration: 'The gulls wheel over the planks and the morning goes on.', speaker: null, speech: [], choices: [], proposals: [], summary: 'x' }, usage: {} }; } };
  for (const t of language === 'es' ? ['Miro los barcos', 'Me siento a mirar el mar', 'Canto una canción', 'Pienso en mi casa'] : ['I look at the ships', 'I sit and watch the sea', 'I sing a song', 'I think of home']) s = (await E.playTurn({ state: structuredClone(s), action: { type: 'free', text: t }, narrator: N, dice: diceRoller([10]) })).state;
  const bodies = []; let refuse = false, why = "Unknown parameter: 'prompt_cache_options'.";
  const make = model => createProviderNarrator({ format: 'openai', model, apiKey: 'k', pricing, fetchImpl: async (_u, i) => { const b = JSON.parse(i.body); bodies.push(b); return refuse && b.prompt_cache_options ? new Response(JSON.stringify({ error: { type: 'invalid_request_error', message: why } }), { status: 400 }) : good(); } });
  const astra = make('gpt-6.3-astra'); for (const c of seen) await astra.narrate(c);
  bodies.forEach((b, i) => {
    const p = buildPrompt('narrate', seen[i]);
    eq(b.messages.map(m => text(m.content)), [p.system, p.scene, p.turn], 'not a word is lost or moved between messages');
    const o = JSON.parse(p.scene); ok(o.scene && o.lore.length, 'the scene is still one JSON');
    const m = marks(b); ok(b.prompt_cache_options.mode === 'explicit' && m.length >= 2 && m.length <= 4 && m[0] === p.system, 'rules and town are marked');
    ok(!m.at(-1).includes('"scene":') && !m.at(-1).includes('"npcs"'), 'nothing that changes is ever stored');
  });
  const last = bodies.map(b => marks(b)); ok(last.slice(1).every((m, i) => m.some(x => x !== m[0] && last[i].includes(x))), language + ' the town is reused from one turn to the next');
  // The set of passages is the one it always was: only the order changed.
  for (const c of seen) { const shuffled = buildPrompt('narrate', { ...c, lore: c.lore.map(({ ambient, at, ...l }) => l) }), now = buildPrompt('narrate', c); eq(JSON.parse(now.scene).lore.map(l => l.ref).sort(), JSON.parse(shuffled.scene).lore.map(l => l.ref).sort(), 'the same passages'); eq(now.scene.length, shuffled.scene.length, 'and the same length'); }
  // Refused marks: the turn goes out plain, once, and the next one does not try again.
  bodies.length = 0; refuse = true; const wary = make('gpt-6.3-astra'); let r = await wary.narrate(seen[0]);
  ok(r.proposal.narration === 'x' && bodies.length === 2 && !bodies[1].prompt_cache_options && typeof bodies[1].messages[1].content === 'string' && r.usage.attempts === 1, 'a refusal costs the player nothing');
  eq(bodies[1].messages.map(m => m.content), bodies[0].messages.map(m => text(m.content)), 'same words'); await wary.narrate(seen[1]); eq(bodies.length, 3, 'one resend only');
  bodies.length = 0; why = 'Your request was rejected by our safety policy.'; await make('gpt-6.3-astra').withAttempts(1).narrate(seen[0]).catch(() => {}); eq(bodies.length, 1, 'any other refusal is not sent again');
  // Too short to be stored, or another provider: no marks.
  refuse = false; bodies.length = 0; await make('gpt-6.2-sol').interpret(seen[0]).catch(() => {}); ok(typeof bodies[0].messages[0].content === 'string' && marks(bodies[0]).every(m => m.length >= 1024 * 4), 'short rules are marked only together with the town');
  bodies.length = 0; await make('older-model').narrate(seen[0]); ok(!bodies[0].prompt_cache_options && typeof bodies[0].messages[1].content === 'string', 'other models as before');
}
eq(costMicro(pricing, { inputTokens: 5000, cachedInputTokens: 2300, cacheWriteTokens: 0, outputTokens: 200 }), Math.ceil(2700 * 8 + 2300 * 0.4 + 200 * 40), 'the ledger counts what was read, stored and plain');
console.log('server-cache-check: ' + checks + ' assertions passed');
