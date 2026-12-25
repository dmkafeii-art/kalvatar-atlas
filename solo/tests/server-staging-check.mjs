// Private staging configuration: what prepare-staging.mjs writes, and everything it refuses. Also the owner's
// admin commands (printed, never run here). Nothing is deployed or contacted.
import { spawnSync } from 'node:child_process';
import { readFileSync, mkdtempSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createD1, makeCounter } from './server-helpers.mjs';

const counter = makeCounter(), ok = counter.assert;
const root = new URL('../../', import.meta.url);
const tmp = mkdtempSync(join(tmpdir(), 'solo-staging-'));
const GOOD = { SOLO_STAGING_ORIGIN: 'https://solo-staging.example.com', SOLO_STAGING_D1_ID: '12345678-1234-4234-8234-123456789abc' };
const clean = Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith('SOLO_')));
let n = 0;
const prepare = vars => {
  const out = join(tmp, `staging-${n++}.json`);
  const r = spawnSync(process.execPath, ['solo/server/prepare-staging.mjs'], { cwd: root, env: { ...clean, ...vars, SOLO_STAGING_OUT: out }, encoding: 'utf8' });
  return { status: r.status, out: r.stdout + r.stderr, config: existsSync(out) ? JSON.parse(readFileSync(out, 'utf8')) : null };
};

const good = prepare(GOOD);
ok(good.status === 0 && good.config, 'a valid staging config is written');
const c = good.config;
ok(c.name === 'kalvatar-solo-staging' && c.preview_urls === false && c.workers_dev === false && c.routes[0].pattern === 'solo-staging.example.com' && c.routes[0].custom_domain, 'own Worker on a custom domain, no previews');
ok(c.d1_databases.length === 1 && c.d1_databases[0].binding === 'SOLO_DB' && c.d1_databases[0].database_name === 'kalvatar-solo-staging' && c.d1_databases[0].database_id === GOOD.SOLO_STAGING_D1_ID, 'own D1 database');
ok(!('r2_buckets' in c) && !JSON.stringify(c).includes('kalvatar-atlas'), 'no Campaigns database or bucket');
ok(c.vars.SOLO_ORIGIN === GOOD.SOLO_STAGING_ORIGIN && c.vars.SOLO_AI_MODE === 'mock' && c.vars.SOLO_GLOBAL_MONTHLY_MICROUSD === '0', 'mock narrator and a zero AI budget');
ok(!('SOLO_DEV_USER' in c.vars) && !Object.keys(c.vars).some(k => /KEY|SECRET|CLIENT/.test(k)), 'no development sign-in and no secret in the config');
ok(c.assets.directory.endsWith('.solo-build/site') && c.assets.run_worker_first.includes('/_lore/*'), 'same assets and private passages as development');
ok(/redirect URI: https:\/\/solo-staging\.example\.com\/auth\/google\/callback/.test(good.out), 'prints the Google redirect URI');
const pilot = prepare({ ...GOOD, SOLO_STAGING_AI_PROFILE: 'openai-pilot' });
ok(pilot.status === 0 && pilot.config.vars.SOLO_AI_MODE === 'live', 'explicit pilot profile only');
ok(pilot.config.vars.SOLO_AI_MODEL==='gpt-6.3-astra'&&pilot.config.vars.SOLO_PRICE_INPUT_PER_MTOK==='8'&&pilot.config.vars.SOLO_PRICE_OUTPUT_PER_MTOK==='40'&&pilot.config.vars.SOLO_PRICE_CACHED_INPUT_PER_MTOK==='0.40'&&pilot.config.vars.SOLO_PRICE_CACHE_WRITE_PER_MTOK==='10','production pilot uses verified Astra standard rates');
ok(pilot.config.vars.SOLO_INTERPRET_MODEL==='gpt-6.2-sol'&&pilot.config.vars.SOLO_INTERPRET_PRICE_INPUT_PER_MTOK==='2'&&pilot.config.vars.SOLO_INTERPRET_PRICE_OUTPUT_PER_MTOK==='10'&&pilot.config.vars.SOLO_INTERPRET_PRICE_CACHED_INPUT_PER_MTOK==='0.10'&&pilot.config.vars.SOLO_INTERPRET_PRICE_CACHE_WRITE_PER_MTOK==='2.50','hybrid uses verified Sol standard rates for interpretation');
const sol=prepare({...GOOD,SOLO_STAGING_AI_PROFILE:'openai-sol-pilot'});
ok(sol.status===0&&sol.config.vars.SOLO_AI_MODEL==='gpt-6.2-sol'&&sol.config.vars.SOLO_GLOBAL_MONTHLY_MICROUSD==='60000000'&&sol.config.vars.SOLO_PRICE_CACHE_WRITE_PER_MTOK==='2.50'&&!('SOLO_INTERPRET_MODEL' in sol.config.vars),'manual Sol-only alternative keeps cap; no older mini fallback');
const astra=prepare({...GOOD,SOLO_STAGING_AI_PROFILE:'openai-astra-pilot'});
ok(astra.status===0&&astra.config.vars.SOLO_AI_MODEL==='gpt-6.3-astra'&&astra.config.vars.SOLO_GLOBAL_MONTHLY_MICROUSD==='60000000'&&!('SOLO_INTERPRET_MODEL' in astra.config.vars),'manual Astra-only comparison remains available');
ok([pilot,sol,astra].every(p=>p.config.vars.SOLO_BUDGET_MODE === 'unlimited') && !('SOLO_BUDGET_MODE' in c.vars), 'owner-approved unlimited budget for the live profiles only');
ok(pilot.config.vars.SOLO_GLOBAL_MONTHLY_MICROUSD === '60000000', 'the former ceiling is only what limits start from if the owner turns them on');
ok(pilot.config.vars.SOLO_USER_DAILY_MICROUSD === '3000000' && pilot.config.vars.SOLO_USER_MONTHLY_MICROUSD === '6000000' && !('SOLO_USER_DAILY_TURNS' in pilot.config.vars) && pilot.config.vars.SOLO_USER_TURNS_PER_MINUTE === '8', 'money budgets and minute protection unchanged; no daily turn setting');
ok(pilot.config.d1_databases[0].database_id === c.d1_databases[0].database_id && !Object.keys(pilot.config.vars).some(k => /KEY|SECRET|CLIENT/.test(k)), 'existing database and no build-time credentials');
const wd = prepare({ ...GOOD, SOLO_STAGING_ORIGIN: 'https://kalvatar-solo-staging.someone.workers.dev' });
ok(wd.status === 0 && wd.config.workers_dev === true && !wd.config.routes, 'a workers.dev origin uses workers_dev');

const REFUSALS = [
  ['http origin', { SOLO_STAGING_ORIGIN: 'http://solo-staging.example.com' }],
  ['origin with a path', { SOLO_STAGING_ORIGIN: 'https://solo-staging.example.com/' }],
  ['origin with a port', { SOLO_STAGING_ORIGIN: 'https://solo-staging.example.com:8443' }],
  ['loopback origin', { SOLO_STAGING_ORIGIN: 'https://localhost' }],
  ['missing database id', { SOLO_STAGING_D1_ID: '' }],
  ['placeholder database', { SOLO_STAGING_D1_ID: '00000000-0000-4000-8000-00000000501a' }],
  ['Campaigns database name', { SOLO_STAGING_D1_NAME: 'kalvatar-atlas' }],
  ['campaign-like database name', { SOLO_STAGING_D1_NAME: 'campaigns-copy' }],
  ['development database name', { SOLO_STAGING_D1_NAME: 'kalvatar-solo-dev' }],
  ['Campaigns Worker name', { SOLO_STAGING_WORKER: 'kalvatar-atlas' }],
  ['development Worker name', { SOLO_STAGING_WORKER: 'kalvatar-solo' }],
  ['someone else\'s workers.dev', { SOLO_STAGING_ORIGIN: 'https://other-app.someone.workers.dev' }],
  ['development sign-in', { SOLO_DEV_USER: 'me@example.com' }],
  ['live narrator', { SOLO_AI_MODE: 'live' }],
  ['an AI key', { SOLO_AI_KEY: 'sk-test' }],
  ['retired mini pilot', { SOLO_STAGING_AI_PROFILE: 'openai-mini-pilot' }],
];
for (const [label, vars] of REFUSALS) { const r = prepare({ ...GOOD, ...vars }); ok(r.status === 1 && !r.config && /Refused/.test(r.out), `refuses ${label}`); }

// The migrations make a fresh staging database with paid calls off and nothing else.
const db = createD1();
ok(db.sql.prepare("SELECT value FROM solo_settings WHERE key = 'ai_enabled'").get().value === '0', 'a fresh database starts with paid calls off');
const tables = db.sql.prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%'").all().map(r => r.name).sort();
ok(JSON.stringify(tables) === JSON.stringify(['atlas_google_links', 'atlas_oauth_attempts', 'atlas_sessions', 'solo_budget', 'solo_invites', 'solo_rate', 'solo_reservations', 'solo_saves', 'solo_settings', 'solo_turns', 'solo_usage', 'users']), `only solo and sign-in tables (${tables.join(', ')})`);
ok(db.sql.prepare('SELECT COUNT(*) AS n FROM solo_invites').get().n === 0, 'nobody is invited until the owner invites them');

// Admin commands: validated arguments, one fixed statement, no shell.
const admin = (...a) => spawnSync(process.execPath, ['solo/server/tools/staging-admin.mjs', ...a, '--print'], { cwd: root, encoding: 'utf8' });
const inv = admin('invite', 'Player@Example.com');
ok(inv.status === 0 && /--remote/.test(inv.stdout) && /wrangler\.staging\.json/.test(inv.stdout) && /'player@example\.com'/.test(inv.stdout), 'invite runs against the remote staging database, email lowercased');
for (const bad of ["x'); DROP TABLE solo_saves; --@example.com", 'not-an-email', '', 'a@b']) ok(admin('invite', bad).status === 1, `refuses invite "${bad}"`);
ok(admin('ai-on').status === 1, 'there is no ai-on');
ok(admin('ai-off').status === 0 && /value = '0'/.test(admin('ai-off').stdout), 'ai-off is the kill switch');
for (const cmd of ['revoke player@example.com', 'invites', 'saves', 'usage', 'ai-status']) ok(admin(...cmd.split(' ')).status === 0, `${cmd.split(' ')[0]} available`);
const usage = admin('usage').stdout;
ok(!/prompt|narration|text/i.test(usage.split('--command')[1] || ''), 'usage reads counts and cost, never text');

console.log(`${counter.count} staging assertions passed`);

