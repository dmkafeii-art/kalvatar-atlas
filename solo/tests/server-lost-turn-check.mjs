// A turn whose answer was lost: the player can ask whether it arrived, free and without playing it. Synthetic only.
import { createD1, makeService, signIn, client, CHARACTER, rid, makeCounter } from './server-helpers.mjs';
import { createMockNarrator } from '../server/lib/narrator/mock.mjs';
const db = createD1(), counter = makeCounter(), ok = counter.assert, mock = createMockNarrator();
let calls = 0, gate = null;
const narrator = { ...mock, interpret: c => { calls++; return mock.interpret(c); }, narrate: async c => { calls++; if (gate) await gate; return mock.narrate(c); } };
const { service } = makeService({ db, narrator, env: { SOLO_USER_TURNS_PER_MINUTE: '3' } }), A = client(service, signIn(db, { email: 'a@example.test' }).cookie);
const save = (await A.post('/api/solo/saves', { requestId: rid(), character: CHARACTER, startId: 'goldwind', language: 'en' })).body.save, path = '/api/solo/saves/' + save.id + '/turns';
const turn = { turnId: rid('t'), expectedVersion: save.version, action: { type: 'free', text: 'I study the harbor crowd' } }, ask = t => A.post(path, { ...t, checkOnly: true });

let r = await ask(turn); ok(r.status === 409 && r.body.error === 'turn_not_saved' && r.body.notCommitted === true && calls === 0, 'never sent: not saved, and asking plays nothing');
let open; gate = new Promise(res => { open = res; });
const running = A.post(path, turn); for (let i = 0; i < 200 && !db.sql.prepare('SELECT lease_token FROM solo_saves WHERE id=?').get(save.id).lease_token; i++) await new Promise(res => setTimeout(res, 5));
for (let i = 0; i < 8; i++) { r = await ask(turn); ok(r.status === 409 && r.body.error === 'turn_in_progress' && r.body.retryAfter >= 1 && r.body.retryAfter <= 30, 'still running, asked ' + i); }
r = await A.post(path, turn); ok(r.body.error === 'turn_in_progress', 'sending it again while it runs does not play it twice');
db.sql.prepare('UPDATE solo_saves SET lease_until = lease_until - 20 WHERE id=?').run(save.id);
ok((await ask(turn)).body.retryAfter <= 10, 'the wait is the time that is really left');
open(); gate = null; const done = await running; ok(done.status === 200, 'the turn finishes');
const spent = calls; r = await ask(turn); ok(r.status === 200 && r.body.replayed === true && r.body.version === done.body.version && calls === spent, 'and is found, once, without a new call');
const next = { turnId: rid('t'), expectedVersion: done.body.version, action: { type: 'free', text: 'I wait for a while' } };
ok((await A.post(path, next)).status === 200, 'asking eleven times used none of the three turns a minute');
ok((await ask({ ...turn, turnId: rid('t') })).body.error === 'stale_version', 'an older turn that never arrived says the save moved on');
// Whatever breaks, before or after the narrator, the save is free at once and the same turn can be retried.
const free = () => db.sql.prepare('SELECT lease_token FROM solo_saves WHERE id=?').get(save.id).lease_token === null;
let version = (await A.get('/api/solo/saves/' + save.id)).body.save.version;
for (const broken of [/INSERT INTO solo_turns/, null]) {
  const one = { turnId: rid('t'), expectedVersion: version, action: { type: 'free', text: 'I nod politely' } }, D = { ...db, prepare: q => { if (broken?.test(q) && hits++ === 0) throw new Error('synthetic failure'); return db.prepare(q); }, batch: x => db.batch(x) };
  let hits = 0; const fragile = { ...narrator, get live() { if (!broken && !free() && hits++ === 0) throw new Error('synthetic failure'); return false; } }; const quiet = console.error; console.error = () => {};
  const B = client(makeService({ db: D, narrator: fragile, env: { SOLO_USER_TURNS_PER_MINUTE: '100' } }).service, signIn(db, { email: 'a@example.test' }).cookie);
  const bad = await B.post(path, one); console.error = quiet;
  ok(hits > 0 && bad.status === 500 && free(), 'the save is not left held after ' + (broken || 'a failure before the narrator'));
  const again = await B.post(path, one); ok(again.status === 200, 'and the same turn can be sent again'); version = again.body.version;
}
{ // Renewal, with a fast clock: the hold grows back while the narrator is still writing.
  const real = globalThis.setInterval; globalThis.setInterval = f => real(f, 5); let done; gate = new Promise(res => { done = res; });
  const one = { turnId: rid('t'), expectedVersion: version, action: { type: 'free', text: 'I nod politely' } }, slow = client(makeService({ db, narrator, env: { SOLO_USER_TURNS_PER_MINUTE: '100' } }).service, signIn(db, { email: 'a@example.test' }).cookie).post(path, one);
  while (free()) await new Promise(res => setTimeout(res, 1));
  const until = () => db.sql.prepare('SELECT lease_until u FROM solo_saves WHERE id=?').get(save.id).u, before = until();
  db.sql.prepare('UPDATE solo_saves SET lease_until = lease_until - 20 WHERE id=?').run(save.id); await new Promise(res => setTimeout(res, 20));
  ok(until() >= before, 'the hold is renewed while the turn lives'); globalThis.setInterval = real; done(); gate = null; ok((await slow).status === 200 && free(), 'and let go at the end');
}
// A long turn keeps its hold; the hold is short, so one that dies lets go soon.
const source = (await import('node:fs')).readFileSync(new URL('../server/lib/service.mjs', import.meta.url), 'utf8');
ok(/LEASE_SECONDS = 30, LEASE_RENEW_MS = 10_000, LEASE_RENEWALS = 9/.test(source) && /clearInterval\(beat\); \}\n  \}/.test(source), 'renewed while alive, up to two minutes');
// Worker: a dropped connection does not stop the turn.
const { readFileSync } = await import('node:fs'); ok(/waitUntil\?\.\(answer/.test(readFileSync(new URL('../server/worker.mjs', import.meta.url), 'utf8')), 'the Worker keeps the turn alive');
console.log(counter.count + ' lost turn assertions passed');
