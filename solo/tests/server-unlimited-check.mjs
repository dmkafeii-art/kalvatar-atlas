// Unlimited DM budget (Kafeii, 24 December 2026): no ceiling of ours stops the narrator, the ledger keeps running,
// the owner switches limits from the panel, and an empty balance at the provider costs the player nothing. No network.
import { makeService, signIn, client, CHARACTER, rid, makeCounter } from './server-helpers.mjs';
import { createNarrator, narratorConfig } from '../server/lib/narrator/index.mjs';

const counter = makeCounter(), ok = counter.assert;
const at = Date.parse('2026-12-24T15:00:00Z');
let clock = at, mode = 'ok', calls = [], gate = null;
const ERR = {
  credit: [429, { error: { code: 'credit_balance_exhausted', type: 'insufficient_quota', message: 'private body' } }],
  limit: [429, { error: { code: 'project_spend_limit_exceeded', type: 'insufficient_quota' } }],
  access: [401, { error: { code: 'invalid_api_key' } }],
  throttle: [429, { error: { code: 'rate_limit_exceeded' } }, { 'Retry-After': '37' }],
};
const fetchImpl = async (_url, init) => {
  const body = JSON.parse(init.body); calls.push(body);
  if (gate) await gate;
  const narrate = JSON.stringify(body.messages[0].content).includes('Task: narrate');
  const fail = ERR[mode === 'credit-on-narrate' ? (narrate ? 'credit' : null) : mode];
  if (fail) return new Response(JSON.stringify(fail[1]), { status: fail[0], headers: fail[2] || {} });
  const out = narrate ? { narration: `The harbor smells of tar, scene ${calls.length}.`, choices: [], proposals: [], summary: 'looked ' + calls.length } : { affordance: 'look', intent: 'look' };
  return new Response(JSON.stringify({ choices: [{ message: { content: JSON.stringify(out) } }], usage: { prompt_tokens: 2500, completion_tokens: 200, prompt_tokens_details: { cached_tokens: 0, cache_write_tokens: 0 } } }), { status: 200 });
};
// The production profile, with the old ceilings set absurdly low so any leftover would show.
const env = { SOLO_OWNER_EMAIL: 'owner@example.test', SOLO_AI_MODE: 'live', SOLO_AI_FORMAT: 'openai', SOLO_AI_KEY: 'sk-never-shown', SOLO_AI_MODEL: 'gpt-6.3-astra', SOLO_PRICE_INPUT_PER_MTOK: '8', SOLO_PRICE_OUTPUT_PER_MTOK: '40', SOLO_PRICE_CACHED_INPUT_PER_MTOK: '0.40', SOLO_PRICE_CACHE_WRITE_PER_MTOK: '10',
  SOLO_INTERPRET_MODEL: 'gpt-6.2-sol', SOLO_INTERPRET_PRICE_INPUT_PER_MTOK: '2', SOLO_INTERPRET_PRICE_OUTPUT_PER_MTOK: '10', SOLO_INTERPRET_PRICE_CACHED_INPUT_PER_MTOK: '0.10', SOLO_INTERPRET_PRICE_CACHE_WRITE_PER_MTOK: '2.50',
  SOLO_BUDGET_MODE: 'unlimited', SOLO_GLOBAL_MONTHLY_MICROUSD: '1', SOLO_USER_DAILY_MICROUSD: '1', SOLO_USER_MONTHLY_MICROUSD: '1' };
const cfg = narratorConfig(env); ok(cfg.live, 'the production profile is live');
const svc = makeService({ env, narrator: createNarrator(env, { fetchImpl }), pricing: cfg.pricing, now: () => clock }), sql = svc.db.sql;
const owner = signIn(svc.db, { email: 'owner@example.test' }), player = signIn(svc.db, { email: 'player@example.test' });
const O = client(svc.service, owner.cookie), P = client(svc.service, player.cookie), nobody = client(svc.service, null), ADMIN = '/api/solo/admin';
sql.prepare("UPDATE solo_settings SET value='1' WHERE key='ai_enabled'").run();
// Already far past the former $60 month and $3 day, and past a personal override saved long ago.
const put = sql.prepare('INSERT INTO solo_budget (scope,held,spent) VALUES (?,0,?)');
put.run('global:2026-12', 75_000_000); put.run('global:2026-11', 4_000_000);
put.run(`user:${player.userId}:2026-12`, 40_000_000); put.run(`user:${player.userId}:2026-12-24`, 9_000_000); put.run(`user:${player.userId}:2026-11`, 2_000_000);
sql.prepare("INSERT INTO solo_settings VALUES ('budget.daily:player@example.test','1000'),('budget.monthly:player@example.test','2000')").run();

const path = '/api/solo/saves/', newSave = async C => (await C.post('/api/solo/saves', { requestId: rid(), character: CHARACTER, startId: 'goldwind', language: 'es' })).body.save.id;
const sid = await newSave(P), row = id => sql.prepare('SELECT * FROM solo_saves WHERE id=?').get(id);
let v = 1;
const turn = (C, id, version, text = 'Observo a la gente del puerto con calma', turnId = rid('t')) => C.post(path + id + '/turns', { turnId, expectedVersion: version, action: { type: 'free', text } });

// ---------------------------------------------------------------- nothing of ours stops it
for (let i = 0; i < 12; i++) { clock += 10_000; const r = await turn(P, sid, v); ok(r.status === 200, 'plays past every former ceiling: ' + JSON.stringify(r.body).slice(0, 120)); v = r.body.version; }
let quotas = (await P.get('/api/solo/session')).body.quotas;
ok(quotas.unlimited === true && quotas.dailyMicro === null && quotas.monthlyMicro === null && quotas.globalRemainingMicro === null, 'a real mode, not a large number');
const cost = sql.prepare('SELECT SUM(cost_micro) AS c, COUNT(*) AS n FROM solo_usage').get();
ok(cost.n === calls.length && cost.c > 0 && quotas.spentTodayMicro === 9_000_000 + cost.c && quotas.spentMonthMicro === 40_000_000 + cost.c && quotas.heldTodayMicro === 0, 'every call is still in the ledger, and nothing stays held');
ok(sql.prepare("SELECT spent FROM solo_budget WHERE scope='global:2026-12'").get().spent === 75_000_000 + cost.c, 'the global month keeps adding up');

// ---------------------------------------------------------------- the panel
let a = (await O.get(ADMIN)).body, me = a.players.find(p => p.email === 'player@example.test');
ok(a.global.mode === 'unlimited' && a.global.spentMicro === 75_000_000 + cost.c && a.global.spentTotalMicro === 79_000_000 + cost.c && a.global.spentTodayMicro === 9_000_000 + cost.c, 'day, month and all time');
ok(me.spentTodayMicro === 9_000_000 + cost.c && me.spentMonthMicro === 40_000_000 + cost.c && me.spentTotalMicro === 42_000_000 + cost.c, 'and by player');
ok(a.months.map(m => m.month).join() === '2026-12,2026-11' && a.models.length === 2 && a.models.reduce((t, m) => t + m.costMicro, 0) === cost.c && a.models.every(m => m.monthCostMicro === m.costMicro && m.inputTokens > 0), 'by month and by model');
ok((await P.post(ADMIN, { action: 'budget_mode', mode: 'unlimited' })).status === 403 && (await nobody.post(ADMIN, { action: 'budget_mode', mode: 'limited' })).status === 401 && (await O.post(ADMIN, { action: 'budget_mode', mode: 'limited' }, { Origin: 'https://evil.example.test' })).status === 403, 'only the owner, from the game itself');
ok((await O.post(ADMIN, { action: 'budget_mode', mode: 'Unlimited' })).status === 422 && (await O.post(ADMIN, { action: 'global_budget', monthlyMicro: -1 })).status === 422 && (await O.post(ADMIN, { action: 'global_budget', monthlyMicro: 1.5 })).status === 422, 'bad values change nothing');
a = (await O.post(ADMIN, { action: 'budget_mode', mode: 'limited' })).body;
ok(a.global.mode === 'limited' && a.global.capMicro === 1, 'limits on, with no release');
clock += 60_000; let n = calls.length, r = await turn(P, sid, v);
ok(r.status === 429 && r.body.error === 'global_budget_exhausted' && calls.length === n && r.body.quotas.unlimited === false, 'and they hold at once');
await O.post(ADMIN, { action: 'global_budget', monthlyMicro: 500_000_000 });
r = await turn(P, sid, v); ok(r.status === 429 && r.body.error === 'user_budget_exhausted' && r.body.period === 'daily' && calls.length === n, 'personal limits come back exactly as they were saved');
await O.post(ADMIN, { action: 'budget_mode', mode: 'unlimited' });
r = await turn(P, sid, v); ok(r.status === 200, 'limits off again: the very next turn plays'); v = r.body.version;

// ---------------------------------------------------------------- an empty balance
clock += 60_000;
for (const [kind, code] of [['credit', 'narrator_provider_credit'], ['credit-on-narrate', 'narrator_provider_credit'], ['limit', 'narrator_provider_limit'], ['access', 'narrator_provider_access'], ['throttle', 'narrator_rate_limited']]) {
  clock += 60_000; const before = row(sid), turns = sql.prepare('SELECT COUNT(*) AS n FROM solo_turns').get().n; n = calls.length; mode = kind;
  const turnId = rid('t'), text = 'Le pregunto al estibador por el barco ' + turnId;
  r = await turn(P, sid, v, text, turnId);
  ok(r.status === 503 && r.body.error === code && r.body.notCommitted === true && !JSON.stringify(r.body).includes('private body'), kind + ': named for what it is');
  ok(Boolean(r.body.retryAfter) === (kind === 'throttle'), kind + ': only a temporary limit asks to wait');
  ok(calls.length - n === (kind === 'credit-on-narrate' ? 2 : 1), kind + ': one refusal, no automatic retry');
  const after = row(sid); ok(JSON.stringify(after) === JSON.stringify(before) && after.lease_token === null && sql.prepare('SELECT COUNT(*) AS n FROM solo_turns').get().n === turns, kind + ': the save is byte for byte the same');
  ok(sql.prepare("SELECT COUNT(*) AS n FROM solo_reservations WHERE status='held'").get().n === 0, kind + ': nothing left held');
  // Topped up: the same request goes through once, with nobody touching the panel.
  mode = 'ok'; r = await turn(P, sid, v, text, turnId); ok(r.status === 200 && !r.body.replayed, kind + ': the same turn plays after the top-up'); v = r.body.version;
  const again = await turn(P, sid, v - 1, text, turnId); ok(again.status === 200 && again.body.replayed && row(sid).version === v, kind + ': and only once');
}
a = (await O.get(ADMIN)).body;
ok(['narrator_provider_credit', 'narrator_provider_limit', 'narrator_provider_access', 'narrator_rate_limited'].every(c => a.failures.some(f => f.code === c && f.lastAt > 0)) && a.models.every(m => m.provider === 'openai'), 'the owner sees why turns failed, apart from the usage by model');
ok(a.failures.find(f => f.code === 'narrator_provider_limit').count === 1, 'counted by turn');

// ---------------------------------------------------------------- what the provider really said, and a check of both models
clock += 60_000; mode = 'limit';
{
  const mine = await newSave(O); r = await turn(O, mine, 1); ok(r.body.error === 'narrator_provider_limit' && r.body.provider?.status === 429 && r.body.provider.code && r.body.provider.model === 'gpt-6.2-sol', 'the owner gets the original code: ' + JSON.stringify(r.body.provider));
  r = await turn(P, sid, v); ok(r.body.error === 'narrator_provider_limit' && !r.body.provider, 'a player does not');
  a = (await O.get(ADMIN)).body; ok(a.providerError.kind === 'narrator_provider_limit' && a.providerError.at > 0, 'and the panel keeps it');
  const saves = JSON.stringify(sql.prepare('SELECT * FROM solo_saves ORDER BY id').all()); n = calls.length;
  let c = (await O.post(ADMIN, { action: 'provider_check' })).body; ok(c.checks.length === 2 && c.checks.every(x => !x.ok && x.code === 'narrator_provider_limit' && x.provider.code) && calls.length === n + 2, 'a refusal is told for each model, one request each');
  mode = 'ok'; c = (await O.post(ADMIN, { action: 'provider_check' })).body; ok(c.checks.map(x => x.model).join() === 'gpt-6.2-sol,gpt-6.3-astra' && c.checks.every(x => x.ok && x.costMicro > 0), 'both answer when the limit is gone, with nothing to reset');
  ok((await O.post(ADMIN, { action: 'provider_check' })).status === 200 && (await O.post(ADMIN, { action: 'provider_check' })).status === 429, 'three a minute at most');
  ok((await P.post(ADMIN, { action: 'provider_check' })).status === 403 && saves === JSON.stringify(sql.prepare('SELECT * FROM solo_saves ORDER BY id').all()) && sql.prepare("SELECT COUNT(*) AS n FROM solo_reservations WHERE status='held'").get().n === 0, 'only the owner, no save touched, nothing held');
  ok(!JSON.stringify([a, c]).includes('sk-never-shown') && !JSON.stringify(a.providerError).includes('private body'.repeat(2)), 'no key');
}
// ---------------------------------------------------------------- unlimited money is not unlimited requests
clock += 60_000; const start = calls.length; let statuses = [];
for (let i = 0; i < 9; i++) { r = await turn(P, sid, v); statuses.push(r.status); if (r.status === 200) v = r.body.version; }
ok(statuses.slice(0, 8).every(s => s === 200) && statuses[8] === 429 && r.body.error === 'rate_limited' && calls.length - start <= 32, 'eight turns a minute, each with bounded calls');
clock += 60_000; let open; gate = new Promise(done => { open = done; });
const first = turn(P, sid, v); await new Promise(done => setTimeout(done, 50));
const second = await turn(P, sid, v); ok(second.status === 409 && second.body.error === 'turn_in_progress', 'one turn at a time per save');
open(); gate = null; ok((await first).status === 200, 'and the first one lands');
ok(calls.every(c => c.max_completion_tokens <= 1800), 'token caps unchanged');
ok((await nobody.post(path + sid + '/turns', {})).status === 401, 'sign-in still required');
sql.prepare("UPDATE solo_invites SET revoked_at='x' WHERE email='player@example.test'").run(); ok((await turn(P, sid, v + 1)).status === 403, 'and an invitation');
sql.prepare("UPDATE solo_settings SET value='0' WHERE key='ai_enabled'").run();
const oid = await newSave(O); n = calls.length; r = await turn(O, oid, 1); ok(r.status === 503 && r.body.error === 'ai_disabled' && calls.length === n, 'the emergency switch still works');
ok(!JSON.stringify([a, r.body, quotas]).includes('sk-never-shown'), 'no key in any answer');
console.log(`${counter.count} unlimited budget assertions passed`);
