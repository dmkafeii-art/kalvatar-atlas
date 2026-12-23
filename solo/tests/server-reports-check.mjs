// "This went wrong": one turn and a note reach the owner, and nothing else does. Synthetic accounts and prose.
import { createD1, makeService, signIn, client, CHARACTER, rid, makeCounter } from './server-helpers.mjs';
const db = createD1(), counter = makeCounter(), ok = counter.assert, env = { SOLO_OWNER_EMAIL: 'owner@example.test' };
const { service } = makeService({ db, env });
const A = client(service, signIn(db, { email: 'a@example.test' }).cookie), B = client(service, signIn(db, { email: 'b@example.test' }).cookie), O = client(service, signIn(db, { email: 'owner@example.test' }).cookie);
const make = async who => (await who.post('/api/solo/saves', { requestId: rid(), character: CHARACTER, startId: 'goldwind', language: 'es' })).body.save;
let save = await make(A); const path = '/api/solo/saves/' + save.id;
const played = await A.post(path + '/turns', { turnId: rid(), expectedVersion: save.version, action: { type: 'free', text: '*miro el puerto* "Qué bonito"' } });
ok(played.status === 200, 'a turn is played');
const turn = played.body.turn.turn, before = JSON.stringify((await A.get(path)).body), note = 'Esperaba <b>otra</b> cosa';

ok((await A.get('/api/solo/session')).body.features.report === true, 'the button is offered');
ok((await B.post(path + '/report', { turn, note })).status === 404, 'nobody reports another player\'s turn');
for (const bad of [{}, { turn: 0 }, { turn, note: 5 }, { turn, note: 'x'.repeat(501) }]) ok((await A.post(path + '/report', bad)).status === 400, 'refused: ' + JSON.stringify(bad).slice(0, 40));
ok((await A.post(path + '/report', { turn: 999 })).body.error === 'turn_not_found', 'the turn has to exist');
ok((await A.post(path + '/report', { turn, note })).body.reported === turn, 'sent');
ok(JSON.stringify((await A.get(path)).body) === before, 'the game, its version and its quota do not change');
await A.post(path + '/report', { turn, note: note + '!' });

ok((await A.get('/api/solo/admin/reports')).status === 403 && (await A.post('/api/solo/admin/reports', { id: 'a'.repeat(32), status: 'done' })).status === 403, 'only the owner reads and closes');
let list = (await O.get('/api/solo/admin/reports')).body.reports, r = list[0];
ok(list.length === 1 && r.note === note + '!', 'the same turn is one report, with the last note');
ok(r.turn === turn && /miro el puerto/.test(r.input.text) && r.reply === played.body.turn.narration.slice(0, 2600) && 'source' in r.engine && Array.isArray(r.engine.rejected), 'it holds what is needed to understand the turn');
ok(!/a@example|google_|seed|email/i.test(JSON.stringify(r)), 'and nothing about the account or the hidden state');
ok((await O.post('/api/solo/admin/reports', { id: r.id, status: 'done' })).status === 200 && !(await O.get('/api/solo/admin/reports')).body.reports.length && (await O.get('/api/solo/admin/reports?status=done')).body.reports.length === 1, 'closed reports are set aside');
ok((await O.post('/api/solo/admin/reports', { id: 'f'.repeat(32), status: 'done' })).status === 404 && (await O.get('/api/solo/admin/reports?status=x')).status === 422, 'bad requests are refused');

ok((await B.del(path)).status === 404 && (await O.get('/api/solo/admin/reports?status=done')).body.reports.length === 1, 'a stranger deletes nothing');
ok((await A.del(path)).status === 204 && !(await O.get('/api/solo/admin/reports?status=done')).body.reports.length, 'deleting the save deletes its reports');
ok(db.sql.prepare("SELECT value FROM solo_settings WHERE key='ai_enabled'").get().value === '0', 'other settings are untouched');
console.log(counter.count + ' report assertions passed');
