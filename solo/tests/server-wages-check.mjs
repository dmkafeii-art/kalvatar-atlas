// Being paid for work done in the story (owner screenshot: Oswin kept stalling over four Bits). The GM's figure, the
// engine's coins, once. Invented scenes; the GM is simulated.
import { makeService, signIn, client, rid, engine, CHARACTER, makeCounter } from './server-helpers.mjs';
import { diceRoller } from '../server/lib/rng.mjs';
import { epochAt } from '../server/lib/calendar.mjs';
import { buildPrompt, BUDGET } from '../server/lib/narrator/prompt.mjs';
import { validateState } from '../server/lib/state.mjs';
import { wageIntent, wageFigures, WAGE } from '../server/lib/wages.mjs';

const E = engine(), counter = makeCounter(), ok = counter.assert, OSWIN = 'local:oswin', t = (l, en, es) => l === 'es' ? es : en;
for (const x of ['Oswin, pay me my four Bits', 'I collect my pay', '"Where is my pay?"', "He hasn't paid me the 4 Bits", 'I hold out my hand for the coins', 'You owe me four Bits', 'I take the four Bits', 'Cobro mi paga', 'Oswin, págame', 'no me ha pagado las 4 Olas', 'me debes cuatro Olas', 'Recibo mi jornal', 'Vengo a cobrar', 'no me están pagando mis Olas']) ok(wageIntent(x), 'asks for the pay: ' + x);
for (const x of ['How much do you pay?', '¿Cuánto me pagas?', 'I pay him four Bits', 'Le pago 4 Olas', 'Give me a kiss', 'dame un beso', 'I will pay the rent', 'Good morning', 'me da la mano', 'Pago la cuenta', 'If you pay me I will do it', 'Give me the hammer']) ok(!wageIntent(x), 'does not: ' + x);
for (const [x, want] of [['Yvette completed the work and earned four Bits.', { earned: 4, offer: null }], ['Your balance is still 56 Bits, but it should be 60.', { earned: null, offer: null }], ['“I’ll pay you six Bits for the job.”', { earned: null, offer: 6 }], ['«Aquí tienes, cinco Olas por tu trabajo.»', { earned: 5, offer: null }], ['«Te pago tres Olas por la entrega.»', { earned: null, offer: 3 }], ['The room costs 10 Bits.', { earned: null, offer: null }], ['You pay 4 Bits.', { earned: null, offer: null }]]) ok(JSON.stringify(wageFigures([x])) === JSON.stringify(want), 'figure in: ' + x + ' ' + JSON.stringify(wageFigures([x])));

let seen, reply = {};
const dm = { id: 's', live: false, async interpret() { return { proposal: { affordance: null, intent: 'x', check: null }, usage: {} }; }, async narrate(c) { seen = c; { const p = buildPrompt('narrate', c).turn; ok(p.length <= BUDGET.narrate.turn && (!c.wageRule || p.includes('"wage_rule"')), 'the rule reaches the GM and fits'); } return { proposal: { narration: 'The gulls circle over the pier.', speaker: null, speech: [], choices: [], proposals: [], summary: 'x', ...reply }, usage: {} }; } };
const say = async (s, text) => { const r = await E.playTurn({ state: structuredClone(s), action: { type: 'free', text }, narrator: dm, dice: diceRoller([10, 10]) }); validateState(JSON.parse(JSON.stringify(r.state)), E.world); return r; };
const by = (text, more = {}) => ({ speaker: OSWIN, narration: text, speech: [{ index: 0, npc: OSWIN }], ...more });
for (const lang of ['en', 'es']) {
  const base = E.createState({ characterInput: CHARACTER, startId: 'goldwind', language: lang, origin: {}, epoch: epochAt(new Date('2026-12-19T15:00:00Z')) }), n = base.npcs[OSWIN];
  Object.assign(n, { met: true, status: 'present' }); base.location = { placeId: n.placeId, siteId: n.siteId }; base.history.focus = OSWIN; base.purse.bits = 56;
  // The narrator pays, with its own proposal.
  reply = by(t(lang, '"I will pay you four Bits for the work," says Oswin.', '«Te pago cuatro Olas por el trabajo», dice Oswin.'));
  const offered = (await say(base, t(lang, '"Is there any work for me?"', '"¿Hay trabajo para mí?"'))).state; ok(offered.purse.bits === 56, lang + ' an offer is not a payment');
  const pays = by(t(lang, '"Well done. Here are your four Bits," says Oswin.', '«Bien hecho. Aquí tienes tus cuatro Olas», dice Oswin.'), { proposals: [{ type: 'wage', bits: 4, npc: OSWIN }] });
  reply = pays; let r = await say(offered, t(lang, 'I finish the work and show it to him.', 'Termino el trabajo y se lo enseño.'));
  ok(seen.wageRule?.agreed === 4 && r.state.purse.bits === 60 && r.response.delta.bits === 4, lang + ' the work is done and paid: ' + r.state.purse.bits);
  ok(/four Bits|cuatro Olas/.test(r.response.narration), lang + ' and the words about it stay');
  const paid = r.state; r = await say(paid, t(lang, '"And my pay?" I finish the work again', '"¿Y mi paga?" Termino el trabajo otra vez')); ok(r.state.purse.bits === 60, lang + ' not twice');
  r = await say(paid, t(lang, 'I collect my four Bits', 'Cobro mis cuatro Olas')); ok(r.state.purse.bits === 60, lang + ' nor by asking');
  // The narrator forgets: the player collects.
  reply = by(t(lang, '"You have earned four Bits, no question," says Oswin.', '«Te has ganado cuatro Olas, sin duda», dice Oswin.')); const owed = (await say(offered, t(lang, 'I finish the work.', 'Termino el trabajo.'))).state; ok(owed.purse.bits === 56, lang + ' words alone move nothing');
  reply = {}; r = await say(owed, t(lang, 'Oswin, pay me my four Bits', 'Oswin, págame mis cuatro Olas')); ok(r.state.purse.bits === 60 && r.record.affordance === 'wage:collect', lang + ' and the player collects it');
  r = await say(owed, t(lang, 'Oswin, pay me my forty Bits', 'Oswin, págame mis cuarenta Olas')); ok(r.state.purse.bits === 56, lang + ' the figure is not the player’s to choose');
  // Limits on what the narrator may give.
  for (const [why, p] of [['too much', { bits: WAGE.most + 1, npc: OSWIN }], ['never agreed', { bits: 90, npc: OSWIN }], ['nobody', { bits: 4, npc: 'local:nobody' }], ['nothing', { bits: 0, npc: OSWIN }], ['half', { bits: 1.5, npc: OSWIN }]]) { reply = by('x', { proposals: [{ type: 'wage', ...p }] }); ok((await say(offered, t(lang, 'I finish the work.', 'Termino el trabajo.'))).state.purse.bits === 56, lang + ' refused: ' + why); }
  reply = by('x', { proposals: [{ type: 'wage', bits: 4, npc: OSWIN }] }); ok((await say(offered, t(lang, 'What a fine day.', 'Qué buen día.'))).state.purse.bits === 56, lang + ' not in ordinary talk');
}
{ // What happened to Elii: the GM admits it in an aside, and only the journal has it.
  const base = { ...dm }, { db, service } = makeService({ narrator: base, env: { SOLO_USER_TURNS_PER_MINUTE: '1000', SOLO_USER_DAILY_TURNS: '1000' } }), A = client(service, signIn(db, { email: 'wages@example.test' }).cookie);
  const made = await A.post('/api/solo/saves', { requestId: rid(), character: CHARACTER, startId: 'goldwind', language: 'en' }), path = '/api/solo/saves/' + made.body.save.id; let v = made.body.save.version, view;
  const play = async text => { const r = await A.post(path + '/turns', { turnId: rid('t'), expectedVersion: v, action: { type: 'free', text } }); ok(r.status === 200, r.status + ' ' + r.body?.error); v = r.body.version; view = r.body.view; return r.body; };
  reply = {}; for (let i = 0; i < 3; i++) await play('*I look at the ships*');
  const before = view.purse.bits; reply = { narration: "You're right. I've been stalling, and I apologize. The work is complete and earned four Bits. The game engine hasn't credited the payment.", proposals: [] };
  await play("(He never paid me. I did the work!)"); ok(view.purse.bits === before, 'the aside alone moves nothing');
  reply = {}; await play('*I watch the gulls*'); await play('(I was never paid my four Bits)'); ok(view.purse.bits === before + 4, 'collected in an aside too: ' + (view.purse.bits - before));
  await play('(I was never paid my four Bits)'); ok(view.purse.bits === before + 4, 'once');
}
console.log(counter.count + ' wage assertions passed');
