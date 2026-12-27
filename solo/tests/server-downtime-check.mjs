// Days let go by in one stroke: beds, wages, Coinsday accounts, early stops, and the GM telling them. Invented saves.
import { makeService, signIn, client, rid, engine, CHARACTER, makeCounter } from './server-helpers.mjs';
import { diceRoller } from '../server/lib/rng.mjs';
import { epochAt } from '../server/lib/calendar.mjs';
import { validateState } from '../server/lib/state.mjs';
import { buildProjection, buildRuntime } from '../data/build.mjs';
import { readDowntime, planDowntime, wageOf, nextFeast } from '../server/lib/downtime.mjs';

const E = engine(), counter = makeCounter(), ok = counter.assert, W = E.world, D = 1440, same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const dm = { id: 's', live: false, async interpret() { throw new Error('no reading needed'); }, async narrate(c) { dm.seen = c; return { proposal: { narration: 'The gulls circle.', speaker: null, speech: [], choices: [], proposals: [{ type: 'time', minutes: 45 }], summary: 'x' }, usage: {} }; } };
const make = (lang, bits = 100) => { const s = E.createState({ characterInput: CHARACTER, startId: 'goldwind', language: lang, origin: {}, epoch: epochAt(new Date('2026-03-02T15:00:00Z')) }); s.purse.bits = bits; delete s.purse.coins; s.history.turns = 1; return validateState(s, W); };
const turn = async (s, action) => { dm.seen = null; const r = await E.playTurn({ state: structuredClone(s), action, narrator: dm, dice: diceRoller([10, 10]), luck: [6, 6, 6, 6, 6, 6] }); validateState(JSON.parse(JSON.stringify(r.state)), W); return r; };
const pick = (s, choiceId) => turn(s, { type: 'choice', choiceId }), say = (s, text) => turn(s, { type: 'free', text });

for (const [text, want] of [['Dejo pasar 5 días', [5, 'rest']], ['*dejamos pasar una semana entrenando*', [7, 'rest']], ['Trabajo como escriba durante 5 días', [5, 'work']], ['Pasamos un mes trabajando', [36, 'work']], ['dejo pasar unos días', [3, 'rest']], ['(adelanta tres días)', [3, 'rest']], ['We let three days pass', [3, 'rest']], ['I work for ten days', [10, 'work']], ['We skip ahead a week', [7, 'rest']]]) { const r = readDowntime(text); ok(r?.days === want[0] && r.what === want[1], text + ' → ' + JSON.stringify(r)); }
ok(readDowntime('Espero hasta el Monedía').until === 'coinsday' && readDowntime('I rest until the next feast').until === 'feast', 'until a day with a name');
for (const text of ['"Espero dos días"', '¿Esperamos dos días?', 'No espero dos días', 'Le digo que espero dos días', 'hace tres días', 'En tres días vuelvo', 'Si espero dos días', 'Espero una hora', 'Paso el día con ella', 'Pasaron tres días', 'Vuelvo después de dos días', 'Quiero un cuarto por tres noches', 'I will be back in three days', 'I tell her I will wait two days']) ok(readDowntime(text) === null, 'not a skip: ' + text);

for (const lang of ['en', 'es']) {
  const t = (en, es) => lang === 'es' ? es : en, s = make(lang);
  // Rest: a shared bed each night, health back, and no model call.
  const hurt = structuredClone(s); hurt.health.current = 3; hurt.health.conditions = ['exhausted', 'bruised', 'wounded']; hurt.history.focus = Object.keys(hurt.npcs)[0];
  let r = await pick(hurt, 'downtime:5:rest');
  ok(!dm.seen && r.response.delta.minutes === 5 * D && r.state.purse.bits === 100 - 15 && r.state.health.current === r.state.health.max && same(r.state.health.conditions, ['wounded']) && r.state.history.focus === null, lang + ' five days, five beds: ' + r.response.narration);
  ok((await pick(hurt, 'downtime:10:rest')).state.health.conditions.length === 0, lang + ' ten days of rest close a wound');
  // Work: the Atlas's monthly wage for the character's own trade, bed and board included.
  r = await pick(s, 'downtime:36:work'); ok(r.state.purse.bits === 100 + wageOf(s).month && /36/.test(r.response.narration), lang + ' a month’s wage: ' + r.response.narration);
  ok((await pick(make(lang, 0), 'downtime:3:work')).state.purse.bits > 0, lang + ' and with an empty purse');
  // Money for two nights stops the days there; none at all refuses without moving the clock.
  r = await pick(make(lang, 7), 'downtime:5:rest'); ok(r.state.purse.bits === 1 && r.response.delta.minutes < 3 * D && r.response.delta.minutes > D && /not cover|no alcanza/.test(r.response.narration), lang + ' as far as the purse goes');
  r = await say(make(lang, 0), t('I rest for three days', 'Descanso tres días')); ok(r.response.delta.minutes === 0 && !dm.seen && /working|trabajando/.test(r.response.narration), lang + ' and the way out is told');
  // Own house: no bed to pay. A debt: awake on the day.
  let own = make(lang, 60000); own.location.siteId = 'commons-harbor'; for (const id of ['holding:buy:commons-cottage:purse', 'holding:use:h1:own']) own = (await pick(own, id)).state;
  r = await pick(own, 'downtime:10:rest'); ok(r.state.purse.bits === own.purse.bits, lang + ' at home, free');
  const owes = structuredClone(s); owes.debts = [{ id: 'debt-1', npc: 'x', name: { en: 'Odo', es: 'Odo' }, bits: 9, turn: 1, dueAt: 2 * D }]; r = await pick(owes, 'downtime:10:rest'); ok(r.response.delta.minutes === 2 * D && /Odo/.test(r.response.narration), lang + ' stops for a debt');
  // Coinsday: past noon, so the rents are in; and the next feast by name.
  let let1 = make(lang, 60000); let1.location.siteId = 'commons-harbor'; let1 = (await pick(let1, 'holding:buy:commons-cottage:purse')).state;
  r = await pick(let1, 'downtime:coinsday:rest'); ok(r.response.clock.cycle === 8 && r.response.clock.time.hour === 12 && r.state.reckonersAccount.balanceBits > 0 && /Coinsday accounts|Cuentas del Monedía/.test(r.response.narration), lang + ' until Coinsday: ' + r.response.narration);
  r = await pick(let1, 'downtime:36:rest'); ok(r.state.reckonersAccount.balanceBits >= 70, lang + ' every Coinsday in between');
  r = await pick(s, 'downtime:feast:rest'); ok(r.response.narration.includes(nextFeast(W, s).name[lang]), lang + ' until a feast');
  // In the story: one telling, the facts printed once, the clock moved once.
  const n = structuredClone(let1); r = await say(n, t('*I let 5 days go by, training with my friends*', '*Dejo pasar 5 días, entrenando con mis amigos*'));
  ok(dm.seen.resolution.downtime.days === 5 && r.response.delta.minutes === 5 * D && r.state.purse.bits === n.purse.bits - 15 && (r.response.narration.match(/5 (?:days|días)/g) || []).length === 1, lang + ' told by the GM: ' + r.response.narration);
  dm.seen = null; r = await say(s, t('(skip three days)', '(adelanta tres días)')); ok(!dm.seen && r.response.delta.minutes === 3 * D, lang + ' a private note is free');
  r = await say(s, t('*I leave the inn and work three days at the docks*', '*Trabajo tres días en los muelles*')); ok(r.response.delta.minutes === 3 * D && r.state.purse.bits > s.purse.bits, lang + ' working, in words');
  // Nothing skips a fight or the law, nor an invented number.
  for (const id of ['downtime:0:rest', 'downtime:99:rest', 'downtime:5:steal']) { let c = null; try { await pick(s, id); } catch (e) { c = e.code; } ok(c === 'unknown_choice', id + ' ' + c); }
  ok(planDowntime(W, { ...s, combat: {} }, { days: 1, what: 'rest' }).reason === 'busy', lang + ' not in a fight');
  const v = E.playerView(s).downtime; ok(v.plans.length === 18 && v.plans.find(x => x.id === 'downtime:5:rest').cost === 15 && v.feast.name[lang], lang + ' the panel shows the same figures');
}
{ const { db, service } = makeService({ narrator: { ...dm, live: false } }), A = client(service, signIn(db, { email: 'days@example.test' }).cookie), made = await A.post('/api/solo/saves', { requestId: rid(), character: CHARACTER, startId: 'goldwind', language: 'es' }), save = made.body.save;
  const r = await A.post('/api/solo/saves/' + save.id + '/turns', { turnId: rid(), expectedVersion: save.version, action: { type: 'choice', choiceId: 'downtime:3:work' } }); ok(r.status === 200 && r.body.turn.delta.minutes === 3 * D, 'through the service: ' + r.status + JSON.stringify(r.body).slice(0, 200)); }
{ const { index } = buildRuntime(buildProjection().lore), light = { ...W, lore: index }, s = make('es'); ok(same(nextFeast(light, s), nextFeast(W, s)) && nextFeast(W, s), 'the live server knows the feasts too'); }
console.log(counter.count + ' downtime assertions passed');
