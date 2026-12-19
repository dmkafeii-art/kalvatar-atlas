// The configurable defeat: "checkpoint" returns the world to the last safe snapshot (taken at the start, on
// arrival by passage, after a night at an inn and on finishing a quest, written atomically with the turn);
// "consequences" comes to at 1 health, exhausted; "permanent" ends the story.
import { makeService, signIn, client, CHARACTER, rid, makeCounter, world } from './server-helpers.mjs';
import { createMockNarrator } from '../server/lib/narrator/mock.mjs';
import { validateState } from '../server/lib/state.mjs';

const counter = makeCounter(), ok = counter.assert;
const ENV = { SOLO_USER_TURNS_PER_MINUTE: '1000', SOLO_USER_DAILY_TURNS: '1000' };
const at = Date.parse('2026-12-14T15:00:00Z');

// The mock, except that "leap" is a reckless jump: a barely reachable athletics check with harm at stake.
const mock = createMockNarrator();
const reckless = {
  id: 'reckless', live: false,
  async interpret(ctx) { return /leap/.test(ctx.action.text || '') ? { proposal: { affordance: null, intent: 'leap', check: { skill: 'athletics', dc: 22, stakes: 'harm' } }, usage: {} } : mock.interpret(ctx); },
  async narrate(ctx) { const r = await mock.narrate(ctx); if (ctx.resolution.check && !ctx.resolution.check.success && ctx.resolution.check.stakes === 'harm') r.proposal.proposals = [{ type: 'harm', amount: 2 }]; return r; },
};

async function setup(deathMode, email) {
  const { db, service } = makeService({ env: ENV, narrator: reckless, now: () => at });
  const me = signIn(db, { email });
  const api = client(service, me.cookie);
  const created = await api.post('/api/solo/saves', { requestId: rid(), character: { ...CHARACTER, attributes:{...CHARACTER.attributes,might:2,insight:0}, deathMode }, startId: 'goldwind', language: 'en' });
  const id = created.body.save.id;
  let version = 1;
  const play = async (action, turnId = rid('t'), expectedVersion = version) => {
    const r = await api.post(`/api/solo/saves/${id}/turns`, { turnId, expectedVersion, action: typeof action === 'string' ? { type: 'choice', choiceId: action } : action });
    if (r.status === 200 && !r.body.replayed) version = r.body.version;
    return r;
  };
  const row = () => db.sql.prepare('SELECT * FROM solo_saves WHERE id = ?').get(id);
  const fall = async () => { let r; for (let i = 0; i < 24; i++) { r = await play({ type: 'free', text: 'I leap from the crane to the mast' }); if (r.body.view.status !== 'active') break; } return r; };
  return { db, api, id, created, play, row, fall, get version() { return version; } };
}

// ---------------------------------------------------------------- checkpoint mode
const c = await setup('checkpoint', 'cp@example.test');
ok(c.created.body.save.checkpoint.reason === 'start' && c.created.body.save.checkpoint.version === 1, 'a new save starts with a checkpoint');
ok(c.row().checkpoint_state === c.row().state, 'the start snapshot is the new state');
const rest = await c.play('rest:inn');
ok(rest.status === 200 && rest.body.turn.checkpoint.reason === 'rest', 'a night at the inn makes a checkpoint');
ok(c.row().checkpoint_version === c.version && c.row().checkpoint_reason === 'rest' && c.row().checkpoint_state === c.row().state, 'snapshot written with the turn that made it');
const snapshot = JSON.parse(c.row().checkpoint_state);
await c.play('beat:oswin-ask');
await c.play('buy:pl-6-1');
await c.play('move:sentinel-docks');
ok(c.row().checkpoint_version === 2, 'ordinary turns leave the checkpoint alone');
const progressed = (await c.api.get(`/api/solo/saves/${c.id}`)).body.view;
ok(progressed.purse.bits === snapshot.purse.bits - 30 && progressed.inventory.length === snapshot.inventory.length + 1 && progressed.inventory.some(i=>i.itemId==='pl-6-1') && progressed.quests['local:satchel'], 'progress after the checkpoint');

const down = await c.fall();
ok(down.body.view.status === 'defeated' && down.body.view.health.current === 0, 'reckless leaps end in defeat');
ok(down.body.view.choices.length === 1 && down.body.view.choices[0].id === 'restore' && /checkpoint/i.test(down.body.view.choices[0].label), 'the only way on is the checkpoint');
ok(down.body.view.actions.every(a => a.kind === 'restore'), 'nothing else is offered while defeated');
ok((await c.play('look')).body.error === 'unknown_choice', 'other actions are refused while defeated');
const turnsBefore = down.body.view.history.turns;
const restoreId = rid('t'), restoreFrom = c.version;
const back = await c.play('restore', restoreId);
const v = back.body.view;
ok(back.status === 200 && v.status === 'active' && back.body.turn.restored.reason === 'rest', 'restored');
for (const k of ['purse', 'inventory', 'location', 'time', 'quests', 'party', 'factions', 'flags', 'discovered', 'events', 'health']) ok(JSON.stringify(v[k]) === JSON.stringify(snapshot[k]), `${k} back as it was at the checkpoint`);
ok(Object.keys(v.npcs).length === Object.values(snapshot.npcs).filter(n => n.met).length, 'people met since the checkpoint are unmet again');
ok(v.history.turns === turnsBefore + 1 && v.history.restores === 1 && back.body.version === c.version, 'the story keeps counting turns and versions');
ok(back.body.turn.narration.length > 0 && back.body.turn.check === null, 'narrated, no dice');
const replay = await c.play('restore', restoreId, restoreFrom);
ok(replay.body.replayed && JSON.stringify(replay.body.turn) === JSON.stringify(back.body.turn) && (await c.api.get(`/api/solo/saves/${c.id}`)).body.save.version === c.version, 'retrying the restore replays it; nothing restored twice');
ok((await c.play('restore')).body.error === 'unknown_choice', 'no restore once active again');
const journal = (await c.api.get(`/api/solo/saves/${c.id}/turns?limit=50`)).body.turns;
ok(journal.some(t => t.turn.status === 'defeated') && journal[0].turn.restored, 'the journal keeps the defeat and the return');
ok(c.row().checkpoint_version === 2, 'restoring does not move the checkpoint');

// Arrival by passage makes a checkpoint, in the same statement as the turn.
const sail = await c.play('travel:duskmire-haven:deck');
ok(sail.status === 200 && sail.body.turn.checkpoint.reason === 'arrival' && c.row().checkpoint_version === c.version && JSON.parse(c.row().checkpoint_state).location.placeId === 'duskmire-haven', 'arrival checkpoint');

// Finishing a quest makes one too.
const q = await setup('checkpoint', 'quest@example.test');
for (const a of ['beat:oswin-ask', 'move:sentinel-docks', 'beat:satchel-search', 'move:sovereign-harbor']) await q.play(a);
const done = await q.play('beat:satchel-return');
ok(done.body.turn.checkpoint.reason === 'quest' && q.row().checkpoint_reason === 'quest' && JSON.parse(q.row().checkpoint_state).quests['local:satchel'].rewarded, 'quest checkpoint, reward included');

// A tampered snapshot is refused and nothing changes.
const t = await setup('checkpoint', 'tamper@example.test');
await t.play('rest:inn');
await t.fall();
const bad = JSON.parse(t.row().checkpoint_state);
bad.purse.bits = 999999;
bad.checkpoint.turn = 0;
t.db.sql.prepare('UPDATE solo_saves SET checkpoint_state = ? WHERE id = ?').run(JSON.stringify(bad), t.id);
const refused = await t.play('restore');
ok(refused.status === 409 && refused.body.error === 'checkpoint_invalid' && t.row().status === 'defeated', 'a snapshot that does not match the save is refused');
const other = JSON.parse(t.row().state);
const swapped = { ...JSON.parse(t.row().checkpoint_state), checkpoint: other.checkpoint, character: { ...other.character, name: 'Someone Else' }, purse: { bits: 999999 } };
t.db.sql.prepare('UPDATE solo_saves SET checkpoint_state = ? WHERE id = ?').run(JSON.stringify(swapped), t.id);
ok((await t.play('restore')).body.error === 'checkpoint_invalid', 'a snapshot of another character is refused');

// ---------------------------------------------------------------- the other modes
const k = await setup('consequences', 'cons@example.test');
const kd = await k.fall();
ok(kd.body.view.status === 'defeated' && kd.body.view.choices[0].id === 'recover', 'consequences: come to');
const up = await k.play('recover');
ok(up.body.view.status === 'active' && up.body.view.health.current === 1 && up.body.view.health.conditions.includes('exhausted') && up.body.turn.delta.minutes === 480, 'at 1 health, exhausted, eight hours later');

const p = await setup('permanent', 'perm@example.test');
const pd = await p.fall();
ok(pd.body.view.status === 'ended' && pd.body.view.choices.length === 0, 'permanent: the story ends');
ok((await p.play('look')).body.error === 'save_ended', 'an ended save takes no turns');
ok((await p.api.get(`/api/solo/saves/${p.id}`)).status === 200 && (await p.api.get(`/api/solo/saves/${p.id}/export`)).status === 200, 'an ended save can still be read and exported');

// A save from before checkpoints (no snapshot) falls back to coming to.
const l = await setup('checkpoint', 'legacy@example.test');
const legacy = JSON.parse(l.row().state);
delete legacy.checkpoint;
l.db.sql.prepare('UPDATE solo_saves SET state = ?, checkpoint_state = NULL, checkpoint_version = NULL, checkpoint_reason = NULL WHERE id = ?').run(JSON.stringify(legacy), l.id);
const ld = await l.fall();
ok(ld.body.view.status === 'defeated' && ld.body.view.choices[0].id === 'recover', 'no snapshot: comes to instead');

// The schema guards the checkpoint marker.
const W = world();
const s = JSON.parse(c.row().state);
const tamper = f => { const x = structuredClone(s); f(x); try { validateState(x, W); return false; } catch { return true; } };
ok(tamper(x => { x.checkpoint.reason = 'cheat'; }) && tamper(x => { x.checkpoint.turn = x.history.turns + 5; }) && tamper(x => { x.checkpoint.placeId = 'castia'; }) && tamper(x => { x.history.restores = -1; }), 'checkpoint marker validated');

console.log(`${counter.count} checkpoint assertions passed`);
