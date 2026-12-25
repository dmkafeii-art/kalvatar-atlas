// "local_model_call" (owner, 25 December): a turn foreseen as bookkeeping that needed the DM was refused. Through the
// real service with a live (fake) narrator, so that the forecast, the money and the turn agree. EN and ES.
import assert from 'node:assert/strict';
import { makeService, signIn, client, CHARACTER, rid, createD1, engine } from './server-helpers.mjs';
import { diceRoller } from '../server/lib/rng.mjs';
import { epochAt } from '../server/lib/calendar.mjs';

let checks = 0; const eq = (a, b, m) => { checks++; assert.deepEqual(a, b, m); }, ok = (v, m) => { checks++; assert.ok(v, m); };
const base = engine(); let calls = 0, line = '';
const usage = { provider: 'fake', model: 'fake', inputTokens: 10, outputTokens: 5, cachedInputTokens: 0, costMicro: 7, purpose: 'narrate' };
const live = { id: 'fake', live: true, model: 'fake', plan: { attempts: 1 }, async interpret() { calls++; return { proposal: { affordance: null, intent: 'x', check: null }, usage }; }, async narrate() { calls++; return { proposal: { narration: line, speaker: null, speech: [], choices: [], proposals: [], summary: 'x' }, usage }; } };
const pricing = { inputPerMTok: 1, outputPerMTok: 5 };
async function table(sharedEngine, language, enabled = '1') {
  const db = createD1(), who = signIn(db, { email: 'p@x.test' }), { service } = makeService({ db, narrator: live, pricing, sharedEngine, env: { SOLO_BUDGET_MODE: 'unlimited' } });
  db.sql.prepare("UPDATE solo_settings SET value = ? WHERE key = 'ai_enabled'").run(enabled);
  const c = client(service, who.cookie), made = await c.post('/api/solo/saves', { character: CHARACTER, startId: 'goldwind', language, title: 'x', requestId: rid() });
  return { db, c, made };
}

const T = { es: [['Vamos donde el arrendador', '«Deben 18 Olas en total. La renta es de 6 Olas al mes», dice el arrendador.'], ['Vamos al almacén abandonado', 'Un candado roto cuelga de la puerta del almacén.'], ['Regresamos con el arrendador y le pago la deuda y dos meses más', 'El arrendador cuenta las monedas y firma el libro con calma.']],
  en: [['We go to see the landlord', '“They owe 18 Bits in total. Rent is 6 Bits a month,” says the landlord.'], ['We go to the old warehouse', 'A broken padlock hangs from the warehouse door.'], ['We go back to the landlord and I pay the debt and two more months', 'The landlord counts the coins and signs the ledger without hurry.']] };
for (const language of ['es', 'en']) for (const wrong of [false, true]) {
  // `wrong`: every turn is mistaken for bookkeeping.
  const { db, c, made } = await table(wrong ? { ...base, isLocalDeal: () => true } : base, language);
  eq(made.status, 201, JSON.stringify(made.body)); const id = made.body.id || made.body.save?.id || made.body.saveId; let version = made.body.version ?? made.body.save?.version ?? 1, view;
  for (const [text, reply] of T[language]) {
    line = reply; calls = 0;
    const r = await c.post(`/api/solo/saves/${id}/turns`, { turnId: rid('t'), expectedVersion: version, action: { type: 'free', text } });
    eq(r.status, 200, language + ' ' + text + ': ' + JSON.stringify(r.body).slice(0, 200)); ok(calls > 0, 'the DM tells it'); version = r.body.version; view = r.body;
  }
  eq(view.turn.delta.bits, -30, language + ' back and paid in one turn');
  ok(db.sql.prepare('SELECT SUM(spent) AS n FROM solo_budget').get().n > 0, 'the late reservation is settled'); eq(db.sql.prepare('SELECT COALESCE(SUM(held),0) AS n FROM solo_budget').get().n, 0, 'nothing stays held');
  // With the DM switched off, a mistaken forecast never spends.
  db.sql.prepare("UPDATE solo_settings SET value = '0' WHERE key = 'ai_enabled'").run(); calls = 0;
  const off = await c.post(`/api/solo/saves/${id}/turns`, { turnId: rid('t'), expectedVersion: version, action: { type: 'free', text: T[language][1][0] } });
  eq([off.status, off.body.error?.code || off.body.error || off.body.code, calls], [503, 'ai_disabled', 0], language + ' the switch still rules');
}
console.log('server-foreseen-check: ' + checks + ' assertions passed');
