// Writes the PRIVATE STAGING config for the solo Worker: solo/server/wrangler.staging.json (ignored by Git).
// It never deploys anything. It refuses any setting that could reach the Campaigns database, sign people in
// without Google, or spend money:
//   - its own Worker name and its own D1 database (never the Campaigns one, never the local placeholder);
//   - an https origin without port or path; a workers.dev origin must be this Worker's own;
//   - no SOLO_DEV_USER or build-time AI key; default mock and zero budget. Explicit openai-pilot profile
//     only when the owner opts in via Workers Builds; D1 ai_enabled still gates every paid turn.
//   - Google OAuth and AI credentials are runtime Worker secrets, never generated here.
//
//   SOLO_STAGING_ORIGIN=https://solo-staging.example.com \
//   SOLO_STAGING_D1_ID=<id printed by "wrangler d1 create kalvatar-solo-staging"> \
//   node solo/server/prepare-staging.mjs
//
// Optional: SOLO_STAGING_D1_NAME (default kalvatar-solo-staging), SOLO_STAGING_WORKER (default kalvatar-solo-staging),
// SOLO_STAGING_OUT (another output path, for tests).
import { readFileSync, writeFileSync } from 'node:fs';

const here = new URL('./', import.meta.url);
const strip = text => text.replace(/^\s*\/\/.*$/gm, '');
const base = JSON.parse(strip(readFileSync(new URL('wrangler.jsonc', here), 'utf8')));
const env = process.env;
const fail = message => { console.error('Refused: ' + message); process.exit(1); };

const origin = env.SOLO_STAGING_ORIGIN || '';
const url = URL.parse(origin);
if (!url || url.origin !== origin || url.protocol !== 'https:' || url.port || !/^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(url.hostname)) fail('SOLO_STAGING_ORIGIN must be an https origin without a port, path or trailing slash.');
const worker = env.SOLO_STAGING_WORKER || 'kalvatar-solo-staging';
if (!/^[a-z0-9][a-z0-9-]{2,62}$/.test(worker) || ['kalvatar-atlas', 'kalvatar-solo'].includes(worker)) fail('SOLO_STAGING_WORKER must be a new Worker name, not the Campaigns or development one.');
const workersDev = url.hostname.endsWith('.workers.dev');
if (workersDev && !url.hostname.startsWith(worker + '.')) fail(`a workers.dev origin must start with the Worker name (${worker}.<subdomain>.workers.dev).`);

const dbName = env.SOLO_STAGING_D1_NAME || 'kalvatar-solo-staging';
const dbId = env.SOLO_STAGING_D1_ID || '';
const campaign = (() => { try { return JSON.parse(readFileSync(new URL('../../server/wrangler.production.json', here), 'utf8')).d1_databases?.[0]; } catch { return null; } })();
const devDb = base.d1_databases[0];
if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(dbId)) fail('SOLO_STAGING_D1_ID must be the id of the staging D1 database.');
if (dbId === devDb.database_id || /^0{8}-/.test(dbId)) fail('that is the local placeholder database.');
if (/atlas|campaign/i.test(dbName) || dbName === devDb.database_name || dbName === campaign?.database_name || dbId === campaign?.database_id) fail('the staging database must be its own, never the Campaigns database.');
if (env.SOLO_DEV_USER) fail('unset SOLO_DEV_USER: staging signs in with Google only.');
if ((env.SOLO_AI_MODE && env.SOLO_AI_MODE !== 'mock') || env.SOLO_AI_KEY) fail('staging runs the mock narrator; paid calls are not authorized.');

// Owner-approved initial $10 prepaid balance; reserve at most $1 globally/month during the pilot.
 // OpenAI standard GPT-5.4 mini pricing checked 2026-12-15:
 // https://developers.openai.com/api/docs/models/gpt-5.4-mini
const profile = env.SOLO_STAGING_AI_PROFILE || 'mock';
if (!['mock', 'openai-pilot'].includes(profile)) fail('Unknown staging AI profile.');
const pilot = profile === 'openai-pilot';
const config = {
  name: worker,
  main: base.main,
  compatibility_date: base.compatibility_date,
  workers_dev: workersDev,
  preview_urls: false,
  ...(workersDev ? {} : { routes: [{ pattern: url.hostname, custom_domain: true }] }),
  assets: base.assets,
  observability: { enabled: true },
  vars: {
    SOLO_ORIGIN: origin,
    SOLO_AI_MODE: 'mock',
    SOLO_GLOBAL_MONTHLY_MICROUSD: '0',
    ...(pilot ? {
      SOLO_AI_MODE: 'live',
      SOLO_AI_FORMAT: 'openai',
      SOLO_AI_MODEL: 'gpt-5.4-mini',
      SOLO_PRICE_INPUT_PER_MTOK: '0.75',
      SOLO_PRICE_OUTPUT_PER_MTOK: '4.50',
      SOLO_PRICE_CACHED_INPUT_PER_MTOK: '0.075',
      SOLO_GLOBAL_MONTHLY_MICROUSD: '1000000',
      SOLO_USER_DAILY_MICROUSD: '200000',
      SOLO_USER_MONTHLY_MICROUSD: '1000000',
    } : {}),
    SOLO_USER_TURNS_PER_MINUTE: '8',
    SOLO_USER_DAILY_TURNS: '150',
    SOLO_SAVES_PER_USER: '5',
  },
  d1_databases: [{ binding: 'SOLO_DB', database_name: dbName, database_id: dbId, migrations_dir: devDb.migrations_dir }],
};

const out = env.SOLO_STAGING_OUT ? new URL(env.SOLO_STAGING_OUT, 'file://' + process.cwd() + '/') : new URL('wrangler.staging.json', here);
writeFileSync(out, JSON.stringify(config, null, 2) + '\n');
console.log(`Staging config written: ${out.pathname}`);
console.log(`Worker ${worker}, D1 ${dbName}, origin ${origin}${workersDev ? ' (workers.dev)' : ' (custom domain)'}; ${pilot ? 'OpenAI pilot, $1 monthly / $0.20 user daily, D1 switch required' : 'mock narrator, AI budget 0'}.`);
console.log(`Google OAuth authorized JavaScript origin: ${origin}`);
console.log(`Google OAuth authorized redirect URI: ${origin}/auth/google/callback`);
