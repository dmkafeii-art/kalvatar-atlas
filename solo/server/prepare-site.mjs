// Assembles what the solo Worker serves as static assets, in .solo-build/site:
//   - Nova's allowlisted browser client (built by solo/prepare-client.mjs into .solo-build/client);
//   - the public lore passages, one file per entry, under /_lore/<worldVersion>/. The Worker answers every
//     outside request for /_lore/* with 404 and reads these files only through its ASSETS binding.
// Also writes .solo-build/lore.index.json, the light index bundled into the Worker.
//   node solo/server/prepare-site.mjs
import { spawnSync } from 'node:child_process';
import { cpSync, mkdirSync, rmSync, readdirSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { writeBuild } from '../data/build.mjs';

const root = fileURLToPath(new URL('../../', import.meta.url));
const build = root + '.solo-build/';
const { lore, passages } = writeBuild();
const client = spawnSync(process.execPath, [root + 'solo/prepare-client.mjs'], { stdio: 'inherit' });
if (client.status !== 0) process.exit(client.status || 1);
if (!existsSync(build + 'client/index.html')) throw new Error('The client build is missing');

rmSync(build + 'site', { recursive: true, force: true });
cpSync(build + 'client', build + 'site', { recursive: true });
if (existsSync(build + 'site/_lore')) throw new Error('The client must not contain /_lore');
mkdirSync(build + `site/_lore/${lore.worldVersion}`, { recursive: true });
cpSync(build + `passages/${lore.worldVersion}`, build + `site/_lore/${lore.worldVersion}`, { recursive: true });
const count = readdirSync(build + `site/_lore/${lore.worldVersion}`).length;
if (count !== passages.length) throw new Error('Passage count mismatch');
console.log(`Prepared .solo-build/site: the client plus ${count} private lore passages (${lore.worldVersion})`);
