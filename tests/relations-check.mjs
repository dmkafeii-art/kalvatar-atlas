// Relations check for the Living Atlas. Run from the repository root: node tests/relations-check.mjs
// Loads relations.js with the English entries (no browser, so text mentions are not counted here)
// and checks the related lists, a few fact links, and that a plain number is not read as a name.
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const read = file => readFileSync(new URL('../' + file, import.meta.url), 'utf8');
const entries = JSON.parse(read('entries.json'));
const ctx = { window: {}, document: { readyState: 'loading' }, addEventListener() {}, setTimeout, console, entries, byId: Object.fromEntries(entries.map(e => [e.id, e])) };
vm.createContext(ctx);
vm.runInContext(read('relations.js'), ctx);
const R = ctx.window.AtlasRelations;

let failures = 0;
const check = (ok, message) => { console.log((ok ? 'PASS  ' : 'FAIL  ') + message); if (!ok) failures++; };
const linkTo = (from, to) => R.of(from)?.links.find(l => l.id === to);
const factTo = (from, to, label) => !!linkTo(from, to)?.out?.facts.includes(label);

const { problems, oneWayRelated } = R.check();
check(!problems.length, 'Every related id exists, none lists itself or a duplicate' + (problems.length ? ':\n      - ' + problems.slice(0, 10).join('\n      - ') : ''));
console.log(`      (${oneWayRelated} related links are one-way; they stay one-way)`);

check(factTo('council', 'goldwind', 'Seat'), 'Council of the Charted Isles: Seat → Goldwind');
check(factTo('house-kaldmark', 'nine-fleets', 'Allies'), 'House Kaldmark: Allies → The Nine Fleets');
check(factTo('kaldmark', 'house-kaldmark', 'Held by'), 'Kaldmark: Held by → House Kaldmark');
check(!!linkTo('greyhaven', 'northern-frontier')?.out?.region, 'Greyhaven lies in the Northern Frontier (region)');
check(!factTo('arcane-registry', 'first-dragons', 'Maximum ring count'), '"Nine" (a number) is not read as "the Nine" (the First Dragons)');
check(!!linkTo('goldwind', 'eamos-goldwind')?.out?.related, 'Goldwind lists Eamos Goldwind as related');

const p = R.path('lampet', 'kaldmark');
check(Array.isArray(p) && p[0].id === 'lampet' && p.at(-1).id === 'kaldmark' && p.length <= 6, 'A chain of connections links Lampet to Kaldmark' + (p ? ': ' + p.map(s => s.title).join(' → ') : ''));
const a = R.around('house-kaldmark', 1);
check(a && a.nodes.length > 1 && a.links.every(l => a.nodes.some(n => n.id === l.from) && a.nodes.some(n => n.id === l.to)), 'around() returns a closed small graph');

let facts = 0, regions = 0;
for (const e of entries) for (const l of R.of(e.id).links) { if (l.out?.facts.length) facts++; if (l.out?.region) regions++; }
check(facts > 300 && regions > 100, `${facts} fact links and ${regions} region links found`);

console.log(failures ? `\n${failures} check(s) failed.` : '\nAll checks passed.');
process.exit(failures ? 1 : 0);
