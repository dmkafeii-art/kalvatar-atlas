// A long private scene between adults that does not repeat itself, and what the two keep from it: suggestion only,
// nothing decided for the player, nothing kept that is explicit, unwilling or about anyone young. Invented people.
import { engine, CHARACTER, makeCounter, atHome } from './server-helpers.mjs';
import { diceRoller } from '../server/lib/rng.mjs';
import { epochAt } from '../server/lib/calendar.mjs';
import { buildPrompt, BUDGET } from '../server/lib/narrator/prompt.mjs';
import { validateState } from '../server/lib/state.mjs';
import { normalizeNarrative } from '../character.mjs';
import { suggestive, bluntWords, addKeepsake, KEEPSAKES } from '../server/lib/romance.mjs';

const E = engine(), counter = makeCounter(), ok = counter.assert, NELL = 'local:nell', t = (l, en, es) => l === 'es' ? es : en;
let seen = null, reply = {};
const narrator = { id: 'script', live: false,
  async interpret() { return { proposal: { affordance: null, intent: 'test', check: null }, usage: {} }; },
  async narrate(ctx) { seen = ctx; return { proposal: { speaker: null, choices: [], proposals: [], summary: 'x', narration: 'x', ...reply }, usage: {} }; } };
const play = (state, text) => { seen = null; return E.playTurn({ state: structuredClone(state), action: { type: 'free', text }, narrator, dice: diceRoller([10, 10, 10]) }); };
const PRIVATE = normalizeNarrative({ rating: 'mature', romance: 'private', adultPlayer: true, adultCharacter: true, topics: { npcRomance: true } });
const reload = s => validateState(JSON.parse(JSON.stringify(s)), E.world);

for (const lang of ['es', 'en']) {
  const blunt = t(lang, ['*I undress her*', '*I have sex with her slowly*', '*I have sex with her hard*', '*we have an orgasm*'], ['*la desnudo*', '*tenemos sexo lento*', '*tenemos sexo duro*', '*tenemos un orgasmo*']);
  const all = blunt.map(x => [0, 1, 2].map(n => suggestive(x, lang, n)));
  ok(all.every(a => new Set(a).size === 3), lang + ' three wordings for each wish');
  ok(new Set(all.map(a => a[0])).size === 4, lang + ' undressing, slow, urgent and giving in stay different things');
  ok(all.flat().every(x => x && !bluntWords(x)), lang + ' and none of them is explicit');

  const base = E.createState({ characterInput: CHARACTER, startId: 'goldwind', language: lang, origin: {}, epoch: epochAt(new Date('2026-12-19T15:00:00Z')) });
  const nell = base.npcs[NELL]; base.location = { placeId: nell.placeId, siteId: nell.siteId }; nell.met = true; base.history.focus = NELL; base.preferences = PRIVATE;
  nell.bond = { stage: 'together', since: 1, moments: 0 };
  const line = t(lang, '"Come here, storm," Nell says.', '«Ven aquí, tormenta», dice Nell.'), speak = { speaker: NELL, narration: line, speech: [{ index: 0, npc: NELL }] };
  const theirs = t(lang, 'Nell calls the player "storm", because of the night of the thunder.', 'Nell le dice «tormenta», por la noche de los truenos.');

  // A scene of several turns: each reply is asked for something else.
  reply = { ...speak, interlude: 'privacy' };
  let s = atHome(structuredClone(base), NELL); const beats = [], heard = [];
  for (let i = 0; i < 5; i++) { const r = await play(s, t(lang, '*I have sex with her slowly*', '*tenemos sexo lento*')); s = r.state; beats.push(seen.romanceRule.match(/For this reply, if it fits: ([^.]+)\./)?.[1]); heard.push(seen.input.inCharacter); }
  ok(beats.every(Boolean) && new Set(beats).size === 5, lang + ' five turns, five different turns of the scene');
  ok(heard.every((x, i) => !i || x !== heard[i - 1]), lang + ' the DM never gets the same sentence twice running');
  ok(/never explicit/.test(seen.romanceRule), lang + ' the register is the same');

  // What is only theirs.
  reply = { ...speak, proposals: [{ type: 'keepsake', npc: NELL, text: theirs }] };
  let r = await play(base, t(lang, '"I love you." *I kiss her*', '"Te amo." *la beso*'));
  ok(r.state.npcs[NELL].keepsakes?.[0]?.text === theirs && !r.state.npcs[NELL].memory.some(m => m.text === theirs), lang + ' kept apart from ordinary memories');
  ok(E.playerView(reload(r.state)).npcs[NELL].keepsakes.length === 1, lang + ' shown, and there after a reload');
  const kept = r.state; r = { state: kept }; let echoed = null; for (let i = 0; i < 4 && !echoed; i++) { r = await play(r.state, t(lang, '*I kiss her again*', '*la beso otra vez*')); if (seen.romanceRule.includes(theirs)) echoed = seen; }
  ok(echoed && r.state.npcs[NELL].keepsakes.length === 1, lang + ' it comes back, and is not kept twice');
  const p = buildPrompt('narrate', echoed); ok(p.turn.length <= BUDGET.narrate.turn && p.turn.includes(theirs.slice(0, 12)), lang + ' and it fits the prompt');
  for (const [why, text] of [['explicit', t(lang, 'The night they had sex on the table.', 'La noche en que tuvieron sexo en la mesa.')], ['unwilling', t(lang, 'The night she was drunk and laughed.', 'La noche que ella estaba borracha y reía.')], ['empty', ' '], ['endless', 'a '.repeat(120)]]) {
    reply = { ...speak, proposals: [{ type: 'keepsake', npc: NELL, text }] }; r = await play(base, t(lang, '*I kiss her*', '*la beso*'));
    ok(!r.state.npcs[NELL].keepsakes, lang + ' not kept: ' + why);
  }
  reply = { ...speak, proposals: [{ type: 'keepsake', npc: NELL, text: theirs }] };
  const strangers = structuredClone(base); delete strangers.npcs[NELL].bond; ok(!(await play(strangers, t(lang, '*I kiss her*', '*la beso*'))).state.npcs[NELL].keepsakes, lang + ' nothing is theirs before there is a bond');
  const off = structuredClone(base); off.preferences = normalizeNarrative({ ...PRIVATE, romance: 'off' }); ok(!(await play(off, t(lang, '*I kiss her*', '*la beso*'))).state.npcs[NELL].keepsakes && !seen.romanceRule, lang + ' romance off is off');

  // A couple shows it now and then in ordinary life; friends do not.
  reply = speak; const plain = t(lang, 'What news is there from the harbor?', '¿Qué noticias hay del puerto?'); let shown = 0, wrong = 0;
  for (let i = 0; i < 8; i++) for (const [who, add] of [[kept, 1], [strangers, 0]]) { const x = structuredClone(who); x.history.turns = 20 + i; x.history.lastExchange = null; x.history.recent = []; x.history.desire = { npc: NELL, turn: 20 + i }; try { await play(x, plain); } catch { continue; } if (/are a couple/.test(seen?.romanceRule || '')) add ? shown++ : wrong++; }
  ok(shown === 2 && wrong === 0, lang + ' twice in eight ordinary turns, never between friends: ' + shown + '/' + wrong);
}
// The list stays short and the first one stays.
{ const s = E.createState({ characterInput: CHARACTER, startId: 'goldwind', language: 'en', origin: {}, epoch: epochAt(new Date('2026-12-19T15:00:00Z')) }), n = s.npcs[NELL]; n.met = true; s.preferences = PRIVATE; n.bond = { stage: 'together', since: 1, moments: 0 };
  const lines = ['The blue ribbon under the pillow', 'Pancakes burnt on purpose every feast', 'A whistle meaning come home', 'Counting gulls before sleeping', 'The borrowed scarf never returned', 'Nicknamed after a stubborn goat', 'Dancing barefoot when thunder starts', 'Writing notes inside bread loaves', 'Arguing about soup like generals', 'One candle left burning always'];
  lines.forEach((x, i) => addKeepsake(s, n, x, i + 1)); ok(n.keepsakes.length === KEEPSAKES && n.keepsakes[0].text === lines[0] && n.keepsakes.at(-1).text === lines.at(-1), 'the first and the latest are kept');
  reload(s); let refused = false; try { const bad = structuredClone(s); bad.npcs[NELL].keepsakes = [{ day: 0, text: 7 }]; reload(bad); } catch { refused = true; } ok(refused, 'a forged list is refused'); }
console.log(counter.count + ' closeness assertions passed');
