// Builds the world data files from the published Atlas. Run from the repository root:
//   node tools/world-data/build.mjs
// Writes data/houses.json and data/bestiary.json. `node tests/houses-check.mjs` and
// `node tests/bestiary-check.mjs` fail when these files are out of date.
import { writeFileSync, mkdirSync } from 'node:fs';
import { buildAll } from './all.mjs';

const out = buildAll();
mkdirSync(new URL('../../data/', import.meta.url), { recursive: true });
for (const [file, data] of Object.entries(out)) {
  writeFileSync(new URL('../../data/' + file, import.meta.url), JSON.stringify(data, null, 1) + '\n');
  console.log('wrote data/' + file);
}
