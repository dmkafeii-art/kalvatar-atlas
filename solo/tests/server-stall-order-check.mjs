// A meal at a fair stall (owner screenshot, 25 December). Invented people; the DM is simulated.
import { engine, CHARACTER, makeCounter } from './server-helpers.mjs';
import { diceRoller } from '../server/lib/rng.mjs';
import { epochAt } from '../server/lib/calendar.mjs';
import { validateState } from '../server/lib/state.mjs';

const E = engine(), counter = makeCounter(), ok = counter.assert, NELL = 'local:nell';
let seen = null, reply = {};
const dm = { id: 's', live: false, async interpret() { return { proposal: { affordance: null, intent: 'x', check: null }, usage: {} }; }, async narrate(c) { seen = c; return { proposal: { narration: 'The lamps sway.', speaker: null, speech: [], choices: [], proposals: [], summary: 'x', ...reply }, usage: {} }; } };
const run = async (s, text) => { seen = null; const r = await E.playTurn({ state: structuredClone(s), action: { type: 'free', text }, narrator: dm, dice: diceRoller([10, 10, 10]) }); validateState(r.state, E.world); return r; };
const T = {
  es: { food: 'bundle de costillas, pan y cerveza', ask: 'le pido un bundle de costillas, pan y cerveza al del puesto', pay: 'pago', two: 'dos bundles para llevar',
    order: ['bebemos como salvajes, comemos hasta arrepentirnos, nell y merit es muy probable que esten tipsy, yo le pido dos bundles para llevar al que atiende.', '"Dos bundles más para llevar, por favor", le digo al que atiende.', 'comemos hasta arrepentirnos. Le digo al del puesto: "Deme dos bundles más para llevar."', '"¿Cuánto por dos bundles para llevar?"', '"Otra ronda para la mesa."'],
    eat: ['comemos y bebemos hasta arrepentirnos', 'bebemos como salvajes', 'nos comemos el pan y las costillas', 'bebo mi cerveza'], none: 'me como una manzana', pack: 'como raciones de viaje' },
  en: { food: 'bundle of ribs, bread and beer', ask: 'I order a bundle of ribs, bread and beer from the stall keeper', pay: 'I pay', two: 'two bundles to go',
    order: ['We drink like savages, we eat until we regret it, and I ask the stall keeper for two bundles to go.', '"Two more bundles to go, please," I tell the keeper.', '"Bring us two more."', '"How much for two bundles to go?"', '"Another round for the table."'],
    eat: ['we eat and drink until we regret it', 'we drink like savages', 'we eat the bread and the ribs', 'drink my beer'], none: 'eat an apple', pack: 'eat travel rations' },
};
for (const lang of ['en', 'es']) {
  const t = T[lang], base = E.createState({ characterInput: CHARACTER, startId: 'goldwind', language: lang, origin: {}, epoch: epochAt(new Date('2026-12-19T15:00:00Z')) }), n = base.npcs[NELL];
  n.placeId = 'goldwind'; n.siteId = 'sovereign-harbor'; base.location = { placeId: 'goldwind', siteId: 'sovereign-harbor' }; n.met = true; n.status = 'companion'; base.party.companions = [NELL]; base.history.focus = NELL; base.purse.bits = 500;
  const bill = (name, bits) => ({ proposals: [{ type: 'bill', name, bits, kind: 'goods', npc: null }], narration: 'The keeper wraps it up.' });
  reply = bill(t.food, 12);
  const paid = (await run((await run(base, t.ask)).state, t.pay)).state;
  ok(paid.purse.bits === 488, lang + ' the first plate is paid');
  reply = bill(t.two, 24);
  for (const line of t.order) {
    const r = await run(paid, line); ok(seen?.billRule && r.state.history.bill?.bits === 24 && r.state.purse.bits === 488, lang + ' priced, nothing charged yet: ' + line);
    ok((await run(r.state, t.pay)).state.purse.bits === 464, lang + ' and paid with a yes: ' + line);
  }
  reply = {};
  for (const line of t.eat) { const r = await run(paid, line); ok(seen && r.record.affordance !== 'look:consume', lang + ' eating what was served is told: ' + line); }
  ok((await run(paid, t.none)).record.affordance === 'look:consume', lang + ' what nobody served is still not there');
  ok(/^consume:/.test((await run(paid, t.pack)).record.affordance || ''), lang + ' and the pack still feeds');
}
console.log(counter.count + ' stall order assertions passed');
