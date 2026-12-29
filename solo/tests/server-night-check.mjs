// What stays after a private moment: what was said afterwards, and the first meeting the day after. Invented people;
// the GM is simulated. The act is never kept.
import { engine, CHARACTER, makeCounter, atHome } from './server-helpers.mjs';
import { diceRoller } from '../server/lib/rng.mjs';
import { epochAt } from '../server/lib/calendar.mjs';
import { buildPrompt, BUDGET } from '../server/lib/narrator/prompt.mjs';
import { validateState } from '../server/lib/state.mjs';
import { normalizeNarrative } from '../character.mjs';
import { rewindClock } from '../server/lib/clock-correction.mjs';
import { rememberNight, validateNight, NIGHT_TEXT } from '../server/lib/night.mjs';

const E = engine(), counter = makeCounter(), ok = counter.assert, NELL = 'local:nell', t = (l, en, es) => l === 'es' ? es : en;
const PRIVATE = normalizeNarrative({ rating: 'mature', romance: 'private', adultPlayer: true, adultCharacter: true, topics: { npcRomance: true } });
let seen = null, reply = {};
const narrator = { id: 'script', live: false, async interpret() { return { proposal: { affordance: null, intent: 'x', check: null }, usage: {} }; }, async narrate(ctx) { seen = ctx; const p = buildPrompt('narrate', ctx); ok(p.turn.length <= BUDGET.narrate.turn && p.turn.includes(JSON.stringify(ctx.romanceRule || '').slice(1, 40)), 'fits'); return { proposal: { speaker: null, speech: [], choices: [], proposals: [], summary: 'x', narration: 'x', ...reply }, usage: {} }; } };
const act = async (state, action) => { seen = null; const r = await E.playTurn({ state: structuredClone(state), action, narrator, dice: diceRoller([10, 10, 10]) }); return { state: validateState(JSON.parse(JSON.stringify(r.state)), E.world), response: r.response }; };
const play = async (s, text) => (await act(s, { type: 'free', text })).state;
const rule = () => seen.romanceRule || '';
for (const lang of ['es', 'en']) {
  const base = E.createState({ characterInput: CHARACTER, startId: 'goldwind', language: lang, origin: {}, epoch: epochAt(new Date('2026-12-19T15:00:00Z')) }), nell = base.npcs[NELL];
  base.location = { placeId: nell.placeId, siteId: nell.siteId }; nell.met = true; nell.status = 'companion'; base.party.companions = [NELL]; base.history.focus = NELL; base.preferences = PRIVATE; nell.bond = { stage: 'together', since: 1, moments: 0 }; atHome(base, NELL);
  const speak = { speaker: NELL, narration: t(lang, '"Come here," Nell says.', '«Ven aquí», dice Nell.'), speech: [{ index: 0, npc: NELL }] };
  const after = t(lang, 'She tells you of the lighthouse where she learned to read. You promise to go there together before winter. You are both naked.', 'Te habla del faro donde aprendió a leer. Prometen ir juntos antes del invierno. Los dos están desnudos.');
  reply = { ...speak, interlude: 'privacy' }; const going = await play(base, t(lang, '*I have sex with her slowly*', '*tenemos sexo lento*'));
  reply = { ...speak, interlude: 'privacy', aftermath: after };
  const faded = (await act(going, { type: 'choice', choiceId: 'romance:fade' })).state, night = faded.npcs[NELL].night;
  ok(/lighthouse|faro/.test(night.text) && !/naked|desnud/.test(night.text), lang + ' what was said is kept, the bodies are not: ' + night.text);
  reply = speak;
  const line = t(lang, '"What a quiet hour."', '"Qué hora tan tranquila."');
  await play(faded, line); ok(/lighthouse|faro/.test(rule()) && !/first time they face/.test(rule()), lang + ' the same night, the GM knows what was said');
  // The day after, once.
  const dawn = structuredClone(faded); dawn.time.elapsedMinutes += 1440; dawn.history.desire = { npc: NELL, turn: dawn.history.turns };
  let s = await play(dawn, t(lang, '"Good morning."', '"Buenos días."')); ok(/first time they face each other/.test(rule()) && /lighthouse|faro/.test(rule()), lang + ' the first meeting the day after');
  ok(!seen.resolution.unasked, lang + ' one initiative in that reply, not two');
  ok(s.npcs[NELL].night.met && s.npcs[NELL].night.text, lang + ' noted');
  s = await play(s, t(lang, '"What news is there from the harbor?"', '"¿Qué noticias hay del puerto?"')); ok(!/first time they face|lighthouse|faro/.test(rule()), lang + ' and then life goes on');
  s.time.elapsedMinutes += 9 * 1440; await play(s, t(lang, '"Do you remember what you told me that night, about the lighthouse?"', '"¿Te acuerdas de lo que me dijiste esa noche, del faro?"')); ok(/lighthouse|faro/.test(rule()) && /speaking of it/.test(rule()), lang + ' days later, when it is spoken of');
  // Whoever says no more, romance off, or an ended bond: nothing.
  const off = structuredClone(dawn); off.preferences = normalizeNarrative({ ...PRIVATE, romance: 'off' }); await play(off, line); ok(!/lighthouse|faro|face each other/.test(rule()), lang + ' romance off');
  const ended = structuredClone(dawn); ended.npcs[NELL].bond.stage = 'ended'; await play(ended, line); ok(!/lighthouse|faro|face each other/.test(rule()), lang + ' an ended bond');
  await play(dawn, t(lang, '"Not now, please."', '"Ahora no, por favor."')); ok(!/face each other/.test(rule()), lang + ' a no comes first');
  // The clock put back across midnight: the dates follow, the memory stays.
  const back = structuredClone(faded); back.time.elapsedMinutes = 1440; const day = 2; Object.assign(back.npcs[NELL], { night: { ...back.npcs[NELL].night, day }, said: { love: { first: 1, last: day, days: 2 } } }); back.npcs[NELL].bond.lastDay = day;
  rewindClock(back, 720); validateState(back, E.world); ok(back.npcs[NELL].night.day === 1 && back.npcs[NELL].bond.lastDay === 1 && back.npcs[NELL].said.love.days === 1 && back.npcs[NELL].night.text, lang + ' survives a corrected clock');
  // Left without fading.
  const left = await play(going, t(lang, 'I get dressed.', 'Me visto.')); ok(left.npcs[NELL].night && !left.npcs[NELL].night.text, lang + ' left on foot: a day after, no invented words');
  const stopped = await play(going, t(lang, '"Not tonight."', '"Esta noche no."')); ok(!stopped.npcs[NELL].night, lang + ' a no leaves no night behind');
}
const n = { saveLocal: true }; rememberNight(n, 3, 'Una frase tranquila sobre el mar y las velas. '.repeat(30)); ok(n.night.text.length <= NIGHT_TEXT && n.night.text.endsWith('.'), 'whole sentences, bounded');
for (const bad of [{ day: 0 }, { day: 1, text: '' }, { day: 1, act: 'x' }, { day: 1, met: false }]) { let f = 0; validateNight({ saveLocal: true, night: bad }, () => f++); ok(f === 1, 'refused ' + JSON.stringify(bad)); }
console.log(counter.count + ' night assertions passed');
