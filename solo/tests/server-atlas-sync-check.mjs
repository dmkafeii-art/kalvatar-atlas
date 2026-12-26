// The published Atlas inside the game: its newer entries are there, private sections are not, its children are protected
// in every save, and an entry never overrules somebody the player already knows. Invented saves, simulated GM.
import { readFileSync } from 'node:fs';
import { engine, CHARACTER, makeCounter } from './server-helpers.mjs';
import { buildProjection, isPrivateSection } from '../data/build.mjs';
import { diceRoller } from '../server/lib/rng.mjs';
import { epochAt } from '../server/lib/calendar.mjs';
import { normalizeNarrative } from '../character.mjs';
import { isYoung, romancePossible, canonAgeYoung, learnAges } from '../server/lib/romance.mjs';
import { canFight } from '../server/lib/fight.mjs';
import { validateState } from '../server/lib/state.mjs';

const E = engine(), counter = makeCounter(), ok = counter.assert, W = E.world;
const NEW = ['rose-district', 'silk-ring', 'birth-signs', 'beasts-of-the-gods', 'houses-and-rents', 'the-roll-of-companies', 'working-account', 'nell-brackwater', 'kiera-tallis', 'seraphine-vasseur', 'delphine-lockwood', 'didi', 'marit', 'house-of-four-chairs'];
for (const id of NEW) ok(W.entry(id)?.title.es && W.entry(id).summary.en, id + ' is in the game');
// Nothing from a Game Master's section, in either language.
const json = f => JSON.parse(readFileSync(new URL('../../' + f, import.meta.url), 'utf8')), en = json('entries.json'), es = json('entries_es.json'), out = JSON.stringify(buildProjection().lore.entries);
let hidden = 0; for (const e of en) e.sections.forEach((s, i) => { const t = es[e.id]?.sections?.[i]; if (!isPrivateSection(s, t)) return; hidden++; for (const v of [s.secret, t?.secret]) for (const x of [v].flat()) if (typeof x === 'string' && x.length > 24) ok(!out.includes(x.slice(0, 60)), e.id + ' keeps its secret'); ok(!out.includes(`"${e.id}#/sections/${i}"`), e.id + ' section ' + i + ' stays out'); });
ok(hidden > 200, 'private sections were checked: ' + hidden);
// Ages as the Atlas writes them.
for (const [v, y] of [['Fourteen, by the look of it', true], ['fifteen', true], ['seventeen', true], ['5', true], ['11', true], ['looks like a young girl; was alive generations ago', true], ['seventy-one', false], ['forty-one', false], ['19 (born 156 EC)', false], ['100, just come of age by elven standards', false], ['Nineteen', false], ['about twenty-five', false], ['looks to be in her early twenties; her true age is unknown', false]]) ok(canonAgeYoung(v) === y, v);
const young = learnAges(W); for (const id of ['didi', 'pip', 'elara', 'tavi', 'nell-merrow', 'andy-lodge-clerk', 'ivo-stillwind']) ok(young.has(id), id + ' is protected');
ok(!young.has('marit') && !young.has('emma-lindholm') && !young.has('therroc-vol-kohrhal'), 'and adults are not');
let seen = null; const dm = { id: 's', live: false, async interpret() { return { proposal: { affordance: null, intent: 'x', check: null }, usage: {} }; }, async narrate(c) { seen = c; return { proposal: { narration: 'x', speaker: null, choices: [], proposals: [], summary: 'x' }, usage: {} }; } };
const say = (s, text) => E.playTurn({ state: structuredClone(s), action: { type: 'free', text }, narrator: dm, dice: diceRoller([10, 10]) });
for (const lang of ['en', 'es']) {
  const t = (a, b) => lang === 'es' ? b : a, s = E.createState({ characterInput: CHARACTER, startId: 'goldwind', language: lang, origin: {}, epoch: epochAt(new Date('2026-12-19T15:00:00Z')) }), nell = s.npcs['local:nell'];
  s.location = { placeId: nell.placeId, siteId: nell.siteId }; nell.met = true; s.history.focus = nell.id;
  s.preferences = normalizeNarrative({ rating: 'mature', romance: 'private', adultPlayer: true, adultCharacter: true, topics: { npcRomance: true } });
  ok(romancePossible(s, nell) && !isYoung(s, nell), lang + ' Nell of the docks is an adult');
  // A connection linked to a child of the Atlas, whatever the save says of them.
  s.personalContacts = [{ id: 'local:contact:1', name: 'Pip', role: t('friend', 'amigo'), notes: '', lead: '', kind: 'friend', atlasId: 'pip', placeId: 'goldwind', siteId: null, stage: 'met' }];
  const kid = { ...structuredClone(nell), id: 'local:contact:1', name: { en: 'Pip', es: 'Pip' }, role: { en: 'friend', es: 'amigo' }, memory: [] };
  ok(isYoung(s, kid) && !romancePossible(s, kid) && !canFight(s, kid), lang + ' locked by the Atlas'); s.personalContacts = [];
  await say(s, t('"Nell, when is your birthday?"', '"Nell, ¿cuándo es tu cumpleaños?"'));
  const own = seen.lore.find(l => l.entry === 'nell-brackwater'); ok(own && /Ezra/.test(own.text) && /in this save|esta partida/.test(own.text), lang + ' Nell knows her birthday: ' + own?.text.slice(0, 140));
  await say(s, t('"Nell, how much is that crate?"', '"Nell, ¿cuánto pesa esa caja?"')); ok(!seen.lore.some(l => l.entry === 'nell-brackwater'), lang + ' and it stays out of the way otherwise');
  // Somebody of this save who shares a name with an entry.
  s.npcs['local:scene:1'] = { ...structuredClone(nell), id: 'local:scene:1', name: { en: 'Merit', es: 'Merit' }, role: { en: 'Sweeper', es: 'Barrendera' }, memory: [] }; validateState(s, W);
  const FULL = t('Merita Threadgold', 'Merita Hilodoro'); s.history.focus = 'local:scene:1';
  for (const ask of [t('"Merit, how was the morning?"', '"Merit, ¿cómo estuvo la mañana?"'), t('"What is your full name?"', '"¿Cuál es tu nombre completo?"'), t('"What is your surname?"', '"¿Cuál es tu apellido?"')]) {
    await say(s, ask); const m = seen.lore.filter(l => l.entry === 'marit'); ok(m.length && m.every(l => /^\[/.test(l.text) && l.text.includes(FULL)), lang + ' Merit is ' + FULL + ', and what was lived stands: ' + ask + ' ' + m[0]?.text.slice(0, 160)); }
  await say(s, t('*I look at the water*', '*miro el agua*')); ok(!seen.lore.some(l => l.entry === 'marit'), lang + ' not on every turn');
  s.history.focus = nell.id;
  await say(s, t('"What is the Rose District?"', '"¿Qué es el Distrito Rosa?"')); ok(seen.lore.some(l => l.entry === 'rose-district' && !/^\[/.test(l.text)), lang + ' the new places are known');
}
console.log(counter.count + ' Atlas sync assertions passed');
