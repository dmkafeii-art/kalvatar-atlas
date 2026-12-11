import { readFileSync, writeFileSync } from 'node:fs';

const configFile = new URL('../server/wrangler.jsonc', import.meta.url);
const outputFile = new URL('../server/wrangler.production.json', import.meta.url);
const { ATLAS_ORIGIN, ATLAS_D1_ID, ATLAS_D1_NAME, ATLAS_R2_BUCKET } = process.env;

function productionOrigin(value) {
  const url = URL.parse(value || '');
  return url?.origin === value && url.protocol === 'https:' && !url.port
    && /^[a-z0-9-]+(?:\.[a-z0-9-]+)*\.[a-z]{2,}$/.test(url.hostname)
    && !url.hostname.endsWith('.localhost');
}

if (!productionOrigin(ATLAS_ORIGIN)) {
  throw new Error('ATLAS_ORIGIN must be the public HTTPS origin, without a trailing slash or port.');
}
const config = JSON.parse(readFileSync(configFile, 'utf8'));
const [database] = config.d1_databases;
const [bucket] = config.r2_buckets;
if (!/^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i.test(ATLAS_D1_ID || '')
    || ATLAS_D1_ID === database.database_id
    || ATLAS_D1_ID === '00000000-0000-0000-0000-000000000000') {
  throw new Error('ATLAS_D1_ID must be the ID of the production D1 database.');
}
if (!ATLAS_D1_NAME?.trim() || !ATLAS_R2_BUCKET?.trim()) {
  throw new Error('Set ATLAS_D1_NAME and ATLAS_R2_BUCKET to the production resource names.');
}

config.vars.ATLAS_ORIGIN = ATLAS_ORIGIN;
database.database_id = ATLAS_D1_ID;
database.database_name = ATLAS_D1_NAME.trim();
bucket.bucket_name = ATLAS_R2_BUCKET.trim();
config.secrets = { required: ['GOOGLE_CLIENT_ID', 'GOOGLE_CLIENT_SECRET'] };

writeFileSync(outputFile, JSON.stringify(config, null, 2) + '\n');
console.log('Production config: server/wrangler.production.json');
console.log('Google authorized redirect URI: ' + ATLAS_ORIGIN + '/auth/google/callback');
