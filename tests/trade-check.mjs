// Trade catalogue check. Run from the repository root: node tests/trade-check.mjs
// Every good has a unique id, an English and Spanish name (its own or from adventurers.json),
// a source entry that exists, four regional prices (Frontier, Heartland, South, Ice) and sound ranges.
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const read = file => readFileSync(new URL('../' + file, import.meta.url), 'utf8');
const ctx = { window: {}, console };
vm.runInNewContext(read('trade-catalog.js'), ctx);
const C = ctx.window.KalvatarTradeCatalog;
const entries = new Set(JSON.parse(read('entries.json')).map(e => e.id));
const base = new Map((JSON.parse(read('adventurers.json')).trade?.goods || []).map(g => [g.id, g]));

let failures = 0;
const check = (ok, message, list = []) => { console.log((ok ? 'PASS  ' : 'FAIL  ') + message + (list.length ? ':\n      - ' + list.slice(0, 10).join('\n      - ') : '')); if (!ok) failures++; };
const problems = { ids: [], names: [], sources: [], prices: [], text: [] };
const seen = new Set();
for (const g of C.goods) {
  if (seen.has(g.id)) problems.ids.push(g.id); seen.add(g.id);
  const named = g.name || base.get(g.id)?.name;
  if (!named) problems.names.push(`${g.id}: no name here or in adventurers.json`);
  else if (g.name && !(Array.isArray(g.name) && g.name.length === 2 && g.name.every(Boolean))) problems.names.push(`${g.id}: name needs English and Spanish`);
  if (g.source && !entries.has(g.source)) problems.sources.push(`${g.id}: "${g.source}" is not an entry`);
  for (const k of ['note', 'place']) if (g[k] && !(Array.isArray(g[k]) && g[k].length === 2)) problems.text.push(`${g.id}: ${k} needs English and Spanish`);
  if (g.prices) {
    if (g.prices.length !== 4) problems.prices.push(`${g.id}: ${g.prices.length} prices, needs 4`);
    for (const v of g.prices) {
      if (Array.isArray(v) ? (v.length !== 2 || !(v[0] >= 0) || (v[1] !== null && v[1] < v[0])) : (v !== null && !(typeof v === 'number' && v >= 0))) problems.prices.push(`${g.id}: ${JSON.stringify(v)}`);
    }
  }
}
check(!problems.ids.length, `${C.goods.length} goods, every id unique`, problems.ids);
check(!problems.names.length, 'every good has an English and Spanish name', problems.names);
check(!problems.sources.length, 'every source is an Atlas entry', problems.sources);
check(!problems.text.length, 'notes and places come in both languages', problems.text);
check(!problems.prices.length, 'prices: four regions, no negative values, ranges low to high', problems.prices);
const regions = ['northern-frontier', 'central-heartland', 'southern-wilds', 'icy-expanse'];
const flowsOk = regions.every(r => Array.isArray(C.flows?.[r]?.imports) && Array.isArray(C.flows?.[r]?.exports));
check(flowsOk, 'every region lists its imports and exports');

console.log(failures ? `\n${failures} check(s) failed.` : '\nAll checks passed.');
process.exit(failures ? 1 : 0);
