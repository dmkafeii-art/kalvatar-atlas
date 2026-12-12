import {execFileSync} from 'node:child_process';
import {readFileSync, realpathSync} from 'node:fs';
import {resolve, sep} from 'node:path';

const file = realpathSync(process.argv[2] || '.');
if (file.startsWith(realpathSync('.')+sep) || !file.endsWith(sep+'gm-secrets.json')) {
  throw Error('Choose gm-secrets.json outside this repository.');
}
const config = resolve('server/wrangler.production.json');
const production = JSON.parse(readFileSync(config,'utf8'));
const bucket = production.r2_buckets.find(b=>b.binding==='BUCKET')?.bucket_name;
if (!bucket || !production.vars.ATLAS_ORIGIN.startsWith('https://')) throw Error('Check production configuration');
process.env.GM_SECRETS_FILE = file;
const {checkPublic} = await import('./public-export.mjs');
checkPublic(process.cwd());
execFileSync(process.platform==='win32'?'npx.cmd':'npx', [
  '--yes','wrangler@4.92.0','r2','object','put',bucket+'/gm-secrets.json',
  '--config',config,'--remote','--file',file,'--content-type','application/json'
],{stdio:'inherit'});
