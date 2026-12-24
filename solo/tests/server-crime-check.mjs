// Theft, the law and a name in each town. Invented people only; no provider call.
import { readFileSync } from 'node:fs';
import { engine, CHARACTER, makeCounter } from './server-helpers.mjs';
import { diceRoller } from '../server/lib/rng.mjs';
import { epochAt } from '../server/lib/calendar.mjs';
import { buildPrompt, BUDGET } from '../server/lib/narrator/prompt.mjs';
import { validateState } from '../server/lib/state.mjs';
import { notAnAct } from '../server/lib/engine.mjs';
import { CRIMES, COURTS, BOUNTY, readTheft, courtOf } from '../server/lib/crime.mjs';

const E = engine(), counter = makeCounter(), ok = counter.assert, NELL = 'local:nell', t = (l, en, es) => l === 'es' ? es : en;
const atlas = JSON.parse(readFileSync(new URL('../../adventurers.json', import.meta.url))).law;
for (const [id, [tier, fine, name]] of Object.entries(CRIMES)) {
  const c = atlas.crimes.find(x => x.id === id), f = c.fine[1] ? c.fine : atlas.tier_fine[tier];
  ok(c.base_tier === tier && f.join() === fine.join() && c.name.join('|') === name.en + '|' + name.es, 'as the Atlas has it: ' + id);
}
ok(JSON.stringify(atlas.bounty) === JSON.stringify(BOUNTY), 'bounties are the Atlas’s');
for (const [id, c] of Object.entries(COURTS)) { const p = atlas.places.find(x => x.id === id), a = atlas.agencies[p.arrest]; ok(p.mult === c.mult && a[0][1] === c.who.es.replace(/’/g, "'") && a[2][0] === c.bribe[0], 'the court of ' + id); }
ok(courtOf('goldwind', 'heartland') === 'goldwind' && courtOf('x', 'icy-expanse') === 'hold', 'each town has a court');

const reads = s => readTheft(s, notAnAct);
for (const s of ['*robo una daga*', '*le robo la bolsa al mercader*', '*intento robar unas monedas*', '*I steal a dagger*', '*I pick his pocket*', 'I try to steal a purse from the merchant', '*me robo una manzana*']) ok(reads(s), 'a theft: ' + s);
for (const s of ['*le robo un beso*', '*I steal a kiss*', '*le robo una mirada*', '*I steal a glance at her*', '"robo todo lo que puedo"', '¿robo la bolsa?', 'no robo nada', '*el ladrón robó mi bolsa*', '*hablamos del robo de anoche*', '*I steal the show*', '*le robo la atención*', 'si robo algo me atrapan', '*I would steal a horse for you*', '*me robaron la bolsa*', '*bailo con Nell*']) ok(!reads(s), 'not a theft: ' + s);
ok(reads('*robo una daga del puesto*').thing === 'daga' && reads('*robo el caballo del mercader*').grand, 'what is stolen');

let seen = null, reply = {};
const narrator = { id: 'script', live: false,
  async interpret() { return { proposal: { affordance: null, intent: 'test', check: null }, usage: {} }; },
  async narrate(ctx) { seen = ctx; return { proposal: { speaker: null, choices: [], proposals: [], summary: 'x', narration: 'x', ...reply }, usage: {} }; } };
const play = async (state, action, dice = [15, 15, 15]) => { seen = null; const r = await E.playTurn({ state: structuredClone(state), action: typeof action === 'string' ? { type: 'free', text: action } : action, narrator, dice: diceRoller(dice) }); validateState(r.state, E.world); return r; };
const pick = choiceId => ({ type: 'choice', choiceId });

for (const lang of ['en', 'es']) {
  const base = E.createState({ characterInput: CHARACTER, startId: 'goldwind', language: lang, origin: {}, epoch: epochAt(new Date('2026-12-19T15:00:00Z')) });
  const nell = base.npcs[NELL];
  base.location = { placeId: nell.placeId, siteId: nell.siteId }; nell.met = true; base.history.focus = NELL; base.purse.bits = 5000;
  const purse = t(lang, '*I steal a purse from a merchant*', '*le robo la bolsa a un mercader*');

  let r = await play(base, purse, [20, 20]);
  ok(r.state.purse.bits > base.purse.bits && r.state.law.records[0].seen === false && !Object.keys(r.state.law.names).length, lang + ' a clean theft: coins, and nobody knows');
  await play(r.state, t(lang, '"Nice day."', '"Lindo día."'));
  ok(seen.law.undiscoveredThefts === 1 && !seen.law.wantedFor, lang + ' only the DM is told');
  r = await play(base, t(lang, '*I steal a dagger from the stall*', '*robo una daga del puesto*'), [20, 20]);
  ok(r.state.inventory.some(i => /dagger|daga/i.test(i.name[lang])) && r.state.purse.bits === base.purse.bits, lang + ' goods come along');
  r = await play(base, t(lang, '*I steal a paper kite*', '*robo un farolillo pintado*'), [20, 20]);
  ok(r.state.inventory.some(i => /paper kite|farolillo pintado/.test(i.name[lang]) && i.details.acquisition === 'Stolen'), lang + ' and so do things no list knows');

  // Seen, stopped, and every way out.
  r = await play(base, t(lang, '*I steal the purse from Nell*', '*le robo la bolsa a Nell*'), [1, 20]);
  const caught = r.state, rec = caught.law.records[0];
  ok(rec.seen && rec.victim === NELL && caught.purse.bits === base.purse.bits, lang + ' caught in the act, and nothing gained');
  ok(caught.npcs[NELL].relationship.trust === base.npcs[NELL].relationship.trust - 3 && caught.npcs[NELL].memory.length, lang + ' the victim remembers');
  ok(caught.law.names.goldwind.score === -2 && !caught.law.stop, lang + ' and the town talks');
  const wall = E.playerView(caught).law.places[0];
  ok(wall.here && wall.wanted.length === 1 && wall.fine === rec.fine && rec.fine >= 15 && rec.fine <= 75, lang + ' the fine is the Atlas’s, half again in Goldwind');
  r = await play(caught, t(lang, '"Nice day."', '"Lindo día."'), [1]);
  const held = r.state;
  ok(held.law.stop && new RegExp(t(lang, 'The watch stops you', 'La guardia te cierra el paso')).test(r.response.narration), lang + ' the watch arrives: ' + r.response.narration);
  ok(r.response.choices.map(c => c.id).join() === 'law:pay,law:surrender,law:talk,law:bribe,law:flee', lang + ' and the choices are about it');
  ok(E.affordances(held).filter(a => ['move', 'travel', 'rest', 'work'].includes(a.kind)).every(a => !a.available), lang + ' nobody walks off');
  await play(held, t(lang, '"What is this about?"', '"¿De qué se trata?"')); ok(/stand in front/.test(seen.lawRule), lang + ' the DM plays the watch');
  const prompt = buildPrompt('narrate', seen); ok(/law_rule/.test(prompt.turn) && prompt.turn.length <= BUDGET.narrate.turn, lang + ' within budget');

  for (const how of [pick('law:pay'), t(lang, '*I pay the fine*', '*pago la multa*')]) { r = await play(held, how); ok(r.state.purse.bits === held.purse.bits - rec.fine && !r.state.law.records.length && !r.state.law.stop, lang + ' paid and closed'); }
  r = await play(held, pick('law:surrender')); ok(!r.state.law.stop && r.state.time.elapsedMinutes - held.time.elapsedMinutes >= 14 * 1440, lang + ' served');
  for (const how of [pick('law:flee'), t(lang, '*I run*', '*echo a correr*')]) { r = await play(held, how, [20, 1]); ok(!r.state.law.stop && r.state.law.records.length === 1 && r.state.law.quietUntil, lang + ' got away, still wanted'); }
  r = await play(held, pick('law:flee'), [1, 1]); ok(r.state.law.stop.tried && r.state.health.current === held.health.current - 2 && r.state.law.records[0].fine === Math.ceil(rec.fine * 1.5), lang + ' brought down');
  ok(r.response.choices.map(c => c.id).join() === 'law:pay,law:surrender', lang + ' and out of tricks');
  r = await play(held, pick('law:bribe'), [20]); ok(!r.state.law.records.length && r.state.purse.bits === held.purse.bits - 10, lang + ' the watch forgets for a Tide');
  r = await play(held, pick('law:talk'), [20]); ok(!r.state.law.stop && r.state.law.records.length === 1, lang + ' talked out of it, for today');
  r = await play(caught, pick('law:pay'), [1]); ok(!r.state.law.records.length, lang + ' paid before anybody came');

  // Violence and worse are reported by the DM, only for what the player did.
  const hit = t(lang, '*I smuggle a crate past the customs table*', '*paso de contrabando una caja frente a la aduana*');
  reply = { proposals: [{ type: 'crime', kind: 'smuggling', seen: true, victim: null }] };
  r = await play(base, hit, [20, 20]); ok(r.state.law?.records[0].crime === 'smuggling' && /assault/.test(seen.lawRule), lang + ' smuggling with witnesses');
  for (const text of [t(lang, '"I could kill for a pie."', '"Mataría por un pastel."'), t(lang, '*I sit by the fire*', '*me siento junto al fuego*'), t(lang, 'Do I attack him?', '¿Lo ataco?')]) { r = await play(base, text, [20, 20]); ok(!r.state.law?.records?.length, lang + ' no crime in: ' + text); }
  reply = { proposals: [{ type: 'crime', kind: 'murder', seen: true, victim: null }] };
  const killer = (await play(base, t(lang, '*I poison the sailor*', '*enveneno al marinero*'), [20, 20])).state;
  reply = {};
  ok(E.playerView(killer).law.places[0].bounty >= 10000 && !E.affordances(killer).some(a => a.id === 'law:pay'), lang + ' murder has a price on its head and no fine');
  r = await play(killer, pick('law:surrender'), [20]); ok(r.state.location.placeId !== 'goldwind' && !r.state.law.records.length, lang + ' prison, and then exile');
  ok(E.affordances(killer).find(a => a.id === 'social:persuasion:' + NELL).check.dc > E.affordances(base).find(a => a.id === 'social:persuasion:' + NELL).check.dc, lang + ' a bad name makes people harder to win over');

  reply = { proposals: [{ type: 'renown', delta: 1, text: t(lang, 'Pulled a child out of the water', 'Sacó a un niño del agua') }] };
  r = await play(base, t(lang, '*I save the boy from the water*', '*salvo al niño del agua*'), [20, 20]); ok(r.state.law.names.goldwind.score === 1, lang + ' a good deed is talked about');
  ok((await play(r.state, t(lang, '*I help the old man*', '*ayudo al viejo*'), [20, 20])).state.law.names.goldwind.score === 1, lang + ' once a day');
  reply = {};
  const bad = structuredClone(caught); bad.law.records[0].fine = 0; let threw = false; try { validateState(bad, E.world); } catch { threw = true; } ok(threw, lang + ' a tampered record is refused');
}
console.log(counter.count + ' crime assertions passed');
