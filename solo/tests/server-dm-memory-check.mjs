// What the GM remembers after many turns, and the notebook the player can read and correct. Invented people; the
// GM is simulated.
import { makeService, signIn, client, rid, engine, CHARACTER, makeCounter } from './server-helpers.mjs';
import { diceRoller } from '../server/lib/rng.mjs';
import { epochAt } from '../server/lib/calendar.mjs';
import { validateState } from '../server/lib/state.mjs';
import { buildPrompt, BUDGET } from '../server/lib/narrator/prompt.mjs';
import { addNote, notesFor, dictatedNote, trimMemories, NOTEBOOK_LIMITS } from '../server/lib/notebook.mjs';

const counter = makeCounter(), ok = counter.assert, NELL = 'local:nell';
{
  const E = engine(); let seen, reply = {}, asked;
  const dm = { id: 's', live: false, async interpret(c) { asked = c; return { proposal: { affordance: null, intent: 'x', check: null }, usage: {} }; }, async narrate(c) { seen = c; return { proposal: { narration: 'The lamps sway over the water.', speaker: null, speech: [], choices: [], proposals: [], summary: 'A quiet moment', ...reply }, usage: {} }; } };
  const run = async (s, text) => { const r = await E.playTurn({ state: structuredClone(s), action: { type: 'free', text }, narrator: dm, dice: diceRoller([10, 10, 10]) }); validateState(r.state, E.world); return r; };
  for (const lang of ['en', 'es']) for (const bio of ['', 'A long life by the sea. '.repeat(60)]) {
    let s = E.createState({ characterInput: { ...CHARACTER, bio }, startId: 'goldwind', language: lang, origin: {}, epoch: epochAt(new Date('2026-12-19T15:00:00Z')) }); const n = s.npcs[NELL];
    n.placeId = 'goldwind'; n.siteId = s.location.siteId; n.met = true; n.status = 'companion'; s.party.companions = [NELL]; s.history.focus = NELL;
    const line = lang === 'es' ? '*Me siento junto a Nell* "Cuéntame más de tu día"' : '*I sit by Nell* "Tell me more about your day"', tag = lang + (bio ? ' long bio' : '');
    reply = { summary: 'Marisol lent them a copper kettle', proposals: [{ type: 'note', kind: 'promise', text: 'Idris promised Marisol to return her copper kettle before the new moon.' }, { type: 'note', kind: 'bogus', text: 'Marisol is a tinsmith with a brother at sea.' }, { type: 'note', text: 'A third one is too many.' }] };
    s = (await run(s, line)).state;
    ok(s.history.notebook.length === 2 && s.history.notebook[0].kind === 'promise' && s.history.notebook[1].kind === 'fact', tag + ' the GM writes down at most two');
    for (let i = 0; i < 20; i++) { reply = { summary: 'Turn ' + i + ' by the pier with nothing new to tell' }; s = (await run(s, line)).state; }
    const before = s.purse.bits, st = JSON.parse(buildPrompt('narrate', seen).turn).state, p = buildPrompt('narrate', seen), q = buildPrompt('interpret', asked);
    ok(st.recent.length >= 5, tag + ' the last turns are there, not one: ' + st.recent.length);
    ok(st.notebook.some(x => /copper kettle/.test(x.text)) && st.note_rule, tag + ' an old promise is still in front of the GM');
    ok(p.turn.length <= BUDGET.narrate.turn && q.turn.length <= BUDGET.interpret.turn, tag + ' inside the budget');
    ok(JSON.parse(p.turn).offered.length > 0, tag + ' and the actions still fit');
    reply = {}; await run(s, lang === 'es' ? '"¿Qué hay de la tetera de Marisol?"' : '"What about the kettle from Marisol?"');
    ok(JSON.parse(buildPrompt('narrate', seen).turn).state.earlier?.some(x => /kettle/.test(x)), tag + ' a recap from long ago comes back when named');
    s = (await run(s, lang === 'es' ? '(recuerda que Nell no soporta el pescado)' : "(remember that Nell can't stand fish)")).state;
    ok(s.history.notebook.at(-1).by === 'player' && /Nell/.test(s.history.notebook.at(-1).text) && s.purse.bits === before, tag + ' an aside becomes a note');
    const id = s.history.notebook[0].id; reply = { proposals: [{ type: 'note', closes: id }] }; s = (await run(s, line)).state;
    ok(s.history.notebook.find(x => x.id === id).done && !notesFor(s, 'good evening').some(x => x.id === id), tag + ' a kept promise is crossed out');
  }
}
{
  const word = i => 'bcdfghjklm'[i % 10] + 'aeiou'[i % 5] + 'nprstvzlgd'[Math.floor(i / 10) % 10] + 'aeiou'[Math.floor(i / 100) % 5] + 'xwyq'[Math.floor(i / 1000) % 5 % 4] + 'aeiou'[Math.floor(i / 1000) % 5];
  const s = { history: { turns: 5 } }; let refused = null;
  addNote(s, { kind: 'plan', text: 'They will sail with Captain Odalys on the first tide.', by: 'gm', day: 1 });
  ok(addNote(s, { kind: 'plan', text: 'They will sail with captain Odalys on the first tide', by: 'gm', day: 2 }) === null && s.history.notebook.length === 1, 'the same thing is not written twice');
  for (let i = 0; i < 240; i++) addNote(s, { text: word(i) + ' met ' + word(i + 500) + ' near ' + word(i + 1000), by: 'gm', day: 2 });
  ok(s.history.notebook.length === NOTEBOOK_LIMITS.total && s.history.notebook[0].kind === 'plan', 'bounded, and an open plan outlives small facts');
  for (let i = 0; i < 101 && !refused; i++) try { addNote(s, { text: word(i + 2000) + ' owes ' + word(i + 3000) + ' and ' + word(i + 4000), by: 'player', day: 2 }); } catch (e) { refused = e.code; }
  ok(refused === 'notebook_full', 'the player has room for a hundred');
  for (const t of ['no olvides que le debo una cena a Tomás', "OK", 'recuerda que hoy llueve?', 'what does Nell remember about me']) ok(Boolean(dictatedNote([t])) === t.startsWith('no olvides'), 'dictated or not: ' + t);
  const m = [{ text: 'Was saved from the fire by the player.' }, { text: 'Received 5 Bits from the player.' }, { text: 'Fears the open sea.' }]; trimMemories(m, 2);
  ok(m.length === 2 && !m.some(x => /Bits/.test(x.text)), 'a person forgets the change before the rescue');
}
{
  const cast = { 0: { summary: 'x', narration: 'The square is loud. A dozen carts go by and nobody minds the rain. A juggler drops a pin and laughs, and children chase it to the well while the bells ring for the noon market and the smell of bread fills the arcade. Then an old woman called Belisaria shows you a broken astrolabe and asks who could mend it.' } };
  let i = 0, seen; const base = { id: 's', live: false, async interpret() { return { proposal: { affordance: null, intent: 'x', check: null }, usage: {} }; }, async narrate(c) { seen = c; const r = cast[i++] || { narration: 'The afternoon goes on over the harbor.', summary: 'Nothing new' }; return { proposal: { speaker: null, speech: [], choices: [], proposals: [], ...r }, usage: {} }; } };
  const { db, service } = makeService({ narrator: base, env: { SOLO_USER_TURNS_PER_MINUTE: '1000', SOLO_USER_DAILY_TURNS: '1000' } }), A = client(service, signIn(db, { email: 'memory-a@example.test' }).cookie), B = client(service, signIn(db, { email: 'memory-b@example.test' }).cookie);
  const made = await A.post('/api/solo/saves', { requestId: rid(), character: CHARACTER, startId: 'goldwind', language: 'en' }), path = '/api/solo/saves/' + made.body.save.id; let version = made.body.save.version;
  const play = async text => { const r = await A.post(path + '/turns', { turnId: rid('t'), expectedVersion: version, action: { type: 'free', text } }); ok(r.status === 200, 'turn ' + r.status + ' ' + (r.body?.error || '')); version = r.body.version; return r; };
  await play('*I look around the square*'); for (let k = 0; k < 9; k++) await play('*I watch the boats go by*');
  await play('*I think about the astrolabe*');
  ok(seen.journalRecall?.[0]?.turn === 1 && /Belisaria/.test(seen.journalRecall[0].reply), 'an old scene comes back by its own words, and the part that names them');
  const post = b => A.post(path + '/notebook', { expectedVersion: version, ...b });
  ok((await B.post(path + '/notebook', { expectedVersion: version, op: 'add', text: 'x' })).status === 404, 'nobody else writes in it');
  ok((await A.post(path + '/notebook', { expectedVersion: version - 1, op: 'add', text: 'x y' })).status === 409, 'stale refused');
  for (const bad of [{ op: 'add', text: 'x'.repeat(221) }, { op: 'add' }, { op: 'done' }, { op: 'burn', id: 1 }]) ok((await post(bad)).status === 400, 'refused ' + bad.op);
  ok((await A.post(path + '/notebook', { op: 'add', text: 'no version' })).status === 400, 'needs a version');
  let r = await post({ op: 'add', text: 'My sister Ofelia keeps bees.' }); version = r.body.save.version; const id = r.body.view.history.notebook[0].id, turns = r.body.view.history.turns;
  ok(r.status === 200 && r.body.view.history.notebook[0].by === 'player' && turns === 11, 'added without a turn');
  r = await post({ op: 'done', id }); version = r.body.save.version; ok(r.body.view.history.notebook[0].done === true, 'crossed out');
  r = await post({ op: 'open', id }); version = r.body.save.version; ok(!r.body.view.history.notebook[0].done, 'open again');
  ok((await post({ op: 'remove', id: 999 })).status === 404, 'no such note');
  r = await post({ op: 'remove', id }); version = r.body.save.version; ok(!r.body.view.history.notebook?.length, 'deleted');
}
console.log(counter.count + ' GM memory assertions passed');
