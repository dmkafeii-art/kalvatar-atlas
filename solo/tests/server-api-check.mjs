// The solo API: sign-in and alpha access, ownership, idempotent and version-checked turns, replay and duplicate
// rewards, concurrency, deletion, export, headers, rate limits, and save/reload with a fresh server.
import { makeService, signIn, client, CHARACTER, rid, makeCounter, ORIGIN, engine } from './server-helpers.mjs';

const counter = makeCounter(), ok = counter.assert;
const ENV = { SOLO_USER_TURNS_PER_MINUTE: '1000' };
const shared = engine();
const { db, service } = makeService({ env: ENV, sharedEngine: shared });
const alice = signIn(db, { email: 'alice@example.test', name: 'Alice' });
const bob = signIn(db, { email: 'Bob@Example.test', name: 'Bob' });
const carol = signIn(db, { email: 'carol@example.test', invite: false });
const A = client(service, alice.cookie), B = client(service, bob.cookie), Cc = client(service, carol.cookie), anon = client(service, null);

const newSave = async (c = A, extra = {}) => c.post('/api/solo/saves', { requestId: rid(), character: CHARACTER, startId: 'goldwind', language: 'en', ...extra });
const turn = (c, id, expectedVersion, action, turnId = rid('t')) => c.post(`/api/solo/saves/${id}/turns`, { turnId, expectedVersion, action });
const choice = choiceId => ({ type: 'choice', choiceId });

// Headers on everything.
for (const res of [await anon.get('/api/solo/session'), await anon.get('/api/solo/saves'), await anon.get('/api/solo/starts')]) {
  ok(res.headers.get('cache-control') === 'private, no-store', 'no-store');
  ok(res.headers.get('x-content-type-options') === 'nosniff' && res.headers.get('referrer-policy') === 'no-referrer', 'security headers');
}

// Public start list, no AI, no sign-in.
const starts = await anon.get('/api/solo/starts');
ok(starts.status === 200 && starts.body.starts.some(s => s.id === 'goldwind' && s.scenario === 'goldwind-alpha'), 'starts are public');
ok(!starts.body.starts.some(s => s.id === 'castia') && starts.body.blocked.some(s => s.id === 'castia'), 'Castia listed as blocked only');

// Sign-in and the private alpha.
ok((await anon.get('/api/solo/saves')).status === 401, 'anonymous refused');
ok((await anon.post('/api/solo/saves', {})).status === 401, 'anonymous cannot create');
const forged = client(service, '__Host-kalvatar-session=' + 'A'.repeat(43));
ok((await forged.get('/api/solo/saves')).status === 401, 'forged session refused');
ok((await Cc.get('/api/solo/saves')).status === 403 && (await Cc.get('/api/solo/saves')).body.error === 'alpha_invite_required', 'uninvited refused');
const sess = await Cc.get('/api/solo/session');
ok(sess.body.signedIn && !sess.body.alpha && sess.body.quotas === null, 'session reports no alpha access');
ok((await B.get('/api/solo/session')).body.alpha, 'invite matches email case-insensitively');
db.sql.prepare("UPDATE solo_invites SET revoked_at = 'now' WHERE email = 'bob@example.test'").run();
ok((await B.get('/api/solo/saves')).status === 403, 'revoked invite refused');
db.sql.prepare("UPDATE solo_invites SET revoked_at = NULL WHERE email = 'bob@example.test'").run();

// Request hygiene on writes.
ok((await A.post('/api/solo/saves', { requestId: rid() }, { Origin: 'https://evil.example' })).body.error === 'bad_origin', 'cross-origin write refused');
ok((await A.post('/api/solo/saves', 'requestId=x', { 'Content-Type': 'application/x-www-form-urlencoded' })).status === 415, 'form posts refused');
ok((await A.post('/api/solo/saves', '{"requestId":', {})).status === 400, 'broken JSON refused');
ok((await A.post('/api/solo/saves', { requestId: rid(), pad: 'x'.repeat(20000) })).status === 413, 'oversized body refused');
ok((await A.post('/api/solo/saves', { requestId: 'short' })).body.error === 'invalid_request_id', 'request id format');
ok((await newSave(A, { character: { ...CHARACTER, name: '' } })).status === 422, 'invalid character refused');
ok((await newSave(A, { startId: 'castia' })).body.error === 'start_unavailable', 'blocked start refused');

// Creation is idempotent.
const requestId = rid();
const s1 = await A.post('/api/solo/saves', { requestId, character: CHARACTER, startId: 'goldwind', language: 'en' });
const s2 = await A.post('/api/solo/saves', { requestId, character: CHARACTER, startId: 'goldwind', language: 'en' });
ok(s1.status === 201 && s2.status === 200 && s2.body.replayed && s1.body.save.id === s2.body.save.id, 'same requestId, same save');
const id = s1.body.save.id;
ok(/^s_[0-9a-f]{32}$/.test(id) && s1.body.save.version === 1, 'save id and version');
ok(!JSON.stringify(s1.body).includes('seed') && !('secret' in s1.body.view), 'no dice seed in the player view');
ok(Object.keys(s1.body.view.npcs).length === 0, 'unmet people are not listed');
ok(s1.body.view.choices.length >= 3 && s1.body.view.actions.some(a => a.kind === 'buy'), 'view offers choices and the full action list');

// Ownership: Bob sees nothing of Alice's.
ok((await B.get(`/api/solo/saves/${id}`)).status === 404, 'other user cannot read');
ok((await B.get(`/api/solo/saves/${id}/export`)).status === 404, 'other user cannot export');
ok((await B.get(`/api/solo/saves/${id}/turns`)).status === 404, 'other user cannot read the journal');
ok((await turn(B, id, 1, choice('look'))).status === 404, 'other user cannot play');
ok((await B.del(`/api/solo/saves/${id}`)).status === 404, 'other user cannot delete');
ok((await B.get('/api/solo/saves')).body.saves.length === 0, "other user's list is empty");
ok((await A.get(`/api/solo/saves/s_${'0'.repeat(32)}`)).status === 404, 'unknown save is 404');
ok((await A.get('/api/solo/saves/../../etc')).status === 404, 'path tricks are 404');

// Turns: validation, version checks, replay, reuse, stale writes.
ok((await turn(A, id, 1, { type: 'free', text: '' })).body.error === 'invalid_action', 'empty action refused');
ok((await turn(A, id, 1, { type: 'free', text: 'x'.repeat(501) })).body.error === 'invalid_action', 'over-long action refused');
ok((await turn(A, id, 1, { type: 'god-mode' })).body.error === 'invalid_action', 'unknown action type refused');
ok((await turn(A, id, 1, choice('buy:pl-99-0'))).body.error === 'unknown_choice', 'unknown choice refused');
ok((await turn(A, id, 0, choice('look'))).body.error === 'invalid_expected_version', 'version must be positive');
ok((await turn(A, id, 7, choice('look'))).body.error === 'stale_version', 'future version refused');
const t1id = rid('t');
const t1 = await turn(A, id, 1, choice('beat:oswin-ask'), t1id);
ok(t1.status === 200 && t1.body.version === 2 && !t1.body.replayed, 'turn commits and bumps the version');
const again = await turn(A, id, 1, choice('beat:oswin-ask'), t1id);
ok(again.status === 200 && again.body.replayed && JSON.stringify(again.body.turn) === JSON.stringify(t1.body.turn) && again.body.version === 2, 'retry replays the stored answer');
ok((await turn(A, id, 1, choice('look'), t1id)).body.error === 'turn_id_reused', 'same turnId with another action refused');
ok((await turn(A, id, 1, choice('look'))).body.error === 'stale_version', 'stale write refused');
ok((await A.get(`/api/solo/saves/${id}`)).body.save.version === 2, 'version unchanged by refused turns');

// Concurrency: two different turns from the same version, exactly one wins.
const race = await Promise.all([turn(A, id, 2, choice('look')), turn(A, id, 2, choice('wait'))]);
ok(race.filter(r => r.status === 200).length === 1 && race.filter(r => r.status === 409).length === 1, 'one of two concurrent turns commits');
let version = (await A.get(`/api/solo/saves/${id}`)).body.save.version;
ok(version === 3, 'exactly one version added');
ok(db.sql.prepare('SELECT COUNT(*) AS n FROM solo_turns WHERE save_id = ?').get(id).n === 2, 'two turns stored');
ok(db.sql.prepare('SELECT lease_token FROM solo_saves WHERE id = ?').get(id).lease_token === null, 'lease released');

// The errand's reward is paid once, however often the paying turn is retried.
const play = async c => { const r = await turn(A, id, version, choice(c)); ok(r.status === 200, `play ${c} (${r.body?.error || ''})`); version = r.body.version; return r; };
await play('move:sentinel-docks');
await play('beat:satchel-search');
await play('move:sovereign-harbor');
const before = (await A.get(`/api/solo/saves/${id}`)).body.view.purse.bits;
const payId = rid('t');
const paid = await turn(A, id, version, choice('beat:satchel-return'), payId);
ok(paid.status === 200 && paid.body.turn.delta.bits === 10, 'reward paid');
for (let i = 0; i < 3; i++) ok((await turn(A, id, version, choice('beat:satchel-return'), payId)).body.replayed, 'reward turn replayed');
version = paid.body.version;
const after = (await A.get(`/api/solo/saves/${id}`)).body.view;
ok(after.purse.bits === before + 10 && after.quests['local:satchel'].rewarded, 'reward counted once');
ok(!after.actions.some(a => a.id === 'beat:satchel-return'), 'the paying beat closes');

// Journal and export.
const journal = await A.get(`/api/solo/saves/${id}/turns?limit=3`);
ok(journal.status === 200 && journal.body.turns.length === 3 && journal.body.next, 'journal pages');
const exp = await A.get(`/api/solo/saves/${id}/export`);
ok(exp.status === 200 && /attachment/.test(exp.headers.get('content-disposition')) && exp.body.turns.length === version - 1, 'export has every turn');
ok(!JSON.stringify(exp.body).includes('"seed"') && !JSON.stringify(exp.body).includes('"record"'), 'export carries no seed or audit record');

// Save and reload: a fresh server over the same database sees the same game.
const view1 = (await A.get(`/api/solo/saves/${id}`)).body;
const fresh = makeService({ db, env: ENV });
const view2 = (await client(fresh.service, alice.cookie).get(`/api/solo/saves/${id}`)).body;
ok(JSON.stringify(view1) === JSON.stringify(view2), 'reload gives an identical save');
const cont = await turn(client(fresh.service, alice.cookie), id, version, choice('look'));
ok(cont.status === 200 && cont.body.version === version + 1, 'play continues after reload');
version = cont.body.version;

// Saves are isolated from each other.
const other = (await newSave(A)).body.save.id;
const otherView = (await A.get(`/api/solo/saves/${other}`)).body.view;
ok(otherView.purse.bits === 60 && Object.keys(otherView.quests).length === 0, 'a second save starts clean');
ok((await A.get('/api/solo/saves')).body.saves.length === 2, 'both saves listed');

// Deletion takes the turns with it.
ok((await A.del(`/api/solo/saves/${other}`, {})).status === 204, 'delete');
ok((await A.get(`/api/solo/saves/${other}`)).status === 404 && (await A.del(`/api/solo/saves/${other}`)).status === 404, 'deleted is gone');
ok((await A.del(`/api/solo/saves/${id}`, { Origin: 'https://evil.example' })).status === 403, 'cross-origin delete refused');

// Save limit per player.
const lim = makeService({ env: { ...ENV, SOLO_SAVES_PER_USER: '2' } });
const z = signIn(lim.db, { email: 'z@example.test' });
const Z = client(lim.service, z.cookie);
ok((await newSave(Z)).status === 201 && (await newSave(Z)).status === 201, 'two saves');
ok((await newSave(Z)).body.error === 'save_limit', 'third save refused');

// Minute rate limit stays; the legacy daily quota is no longer enforced.
let clock = Date.parse('2026-12-14T15:00:10Z');
const rl = makeService({ env: { SOLO_USER_TURNS_PER_MINUTE: '3', SOLO_USER_DAILY_TURNS: '5' }, now: () => clock });
const y = signIn(rl.db, { email: 'y@example.test' });
const Y = client(rl.service, y.cookie);
const ys = (await newSave(Y)).body.save.id;
let yv = 1;
const yturn = async () => { const r = await turn(Y, ys, yv, choice('wait')); if (r.status === 200) yv = r.body.version; return r; };
const burst = [await yturn(), await yturn(), await yturn(), await yturn()];
ok(burst.slice(0, 3).every(r => r.status === 200) && burst[3].status === 429 && burst[3].body.error === 'rate_limited' && burst[3].headers.get('retry-after'), 'per-minute limit');
clock += 61_000;
ok((await yturn()).status === 200 && (await yturn()).status === 200, 'next minute allowed');
clock += 61_000;
ok((await yturn()).status === 200, 'sixth same-day turn allowed despite legacy daily setting');
const quota=(await Y.get('/api/solo/session')).body.quotas;
ok(!('dailyTurns' in quota)&&!('turnsToday' in quota)&&'dailyMicro' in quota&&'monthlyMicro' in quota, 'money quotas remain; no daily turn meter');

console.log(`${counter.count} API assertions passed`);
