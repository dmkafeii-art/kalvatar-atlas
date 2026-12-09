// Adventure tables check. Run from the repository root: node tests/tables-check.mjs
// Atlas rows must quote their source word for word; procedural rows must be grounded in entries
// that name what the row names, with the Atlas's own Spanish for those names.
import { readFileSync } from 'node:fs';
import { buildAll } from '../tools/world-data/all.mjs';
import { byId, es, plain } from '../tools/world-data/common.mjs';
import { textAt, pointersIn, fold, halfTranslated, secretRuns } from '../tools/world-data/check-helpers.mjs';

const read = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const data = JSON.parse(read('data/adventure-tables.json'));
const adv = JSON.parse(read('adventurers.json'));
const rumorIds = new Set(JSON.parse(read('rumors.json')).map(r => r.id));
let failures = 0;
const check = (ok, message, detail = []) => {
  console.log((ok ? 'PASS  ' : 'FAIL  ') + message);
  if (!ok) { failures++; for (const d of detail.slice(0, 12)) console.log('      ' + d); }
};

check(JSON.stringify(buildAll()['adventure-tables.json']) === JSON.stringify(data), 'data/adventure-tables.json is up to date (run node tools/world-data/build.mjs)');
const pointers = pointersIn(data);
const bad = pointers.filter(p => textAt(p, 'en') == null || textAt(p, 'es') == null);
check(!bad.length, `all ${pointers.length} references point to readable text in English and Spanish`, bad);

const rows = Object.entries(data.tables).flatMap(([region, t]) => Object.entries(t).flatMap(([table, list]) => list.map(r => ({ region, table, ...r }))));
const atlas = rows.filter(r => r.kind === 'atlas'), proc = rows.filter(r => r.kind === 'procedural');
check(atlas.every(r => r.ref) && proc.every(r => !r.ref && r.grounds?.length), `${atlas.length} Atlas rows carry a source and ${proc.length} procedural rows carry their grounds instead`);

const ext = atlas.filter(r => !/^[a-z0-9-]+#\//.test(r.ref)).filter(r => {
  if (r.ref.startsWith('rumors.json#')) return !rumorIds.has(r.ref.split('#')[1]);
  let x = adv; for (const k of r.ref.slice('adventurers.json#'.length).split('.')) x = x?.[k];
  return x === undefined;
}).map(r => r.ref);
check(!ext.length, 'every rumour-list and passage-tool reference exists', ext);
const misquoted = atlas.filter(r => /^[a-z0-9-]+#\//.test(r.ref) && !(textAt(r.ref, 'en') || '').includes(r.text.en)).map(r => r.ref);
check(!misquoted.length, 'every Atlas hook and rumour is quoted word for word from its section', misquoted);

const allText = (id, lang) => { const e = lang === 'en' ? byId[id] : es[id]; return e ? plain(JSON.stringify([e.title, e.facts, (e.sections || []).map((s, i) => /^Game Master/.test(byId[id].sections[i]?.title || '') ? null : [s.title, s.paragraphs, s.list, s.table])])) : ''; };
const ungrounded = [];
for (const r of proc) {
  const lost = r.grounds.filter(g => !byId[g]);
  if (lost.length) ungrounded.push(`${r.id}: no entry ${lost.join(', ')}`);
  for (const t of r.terms) {
    if (!r.grounds.some(g => fold(allText(g, 'en')).includes(fold(t.en)))) ungrounded.push(`${r.id}: "${t.en}" is in none of ${r.grounds.join(', ')}`);
    if (!fold(r.text.es).includes(fold(t.es))) ungrounded.push(`${r.id}: Spanish row lacks "${t.es}"`);
    if (!r.grounds.some(g => fold(allText(g, 'es')).includes(fold(t.es)))) ungrounded.push(`${r.id}: the Atlas Spanish of ${r.grounds.join(', ')} never says "${t.es}"`);
  }
}
check(!ungrounded.length, `every procedural row names only what its entries name, with the Atlas's Spanish (${proc.reduce((a, r) => a + r.terms.length, 0)} names checked)`, ungrounded);

const half = halfTranslated(data);
check(!half.length, 'every value with English has its Spanish, and the other way round', half);
const { compared, leaks } = secretRuns(data);
check(compared > 0 && !leaks.length, `no Game Master secret text in the data (${compared} secret passages compared)`, leaks);

console.log(failures ? `\n${failures} check(s) failed.` : '\nAll checks passed.');
process.exit(failures ? 1 : 0);
