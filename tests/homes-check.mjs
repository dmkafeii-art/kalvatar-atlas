// Houses and rents check. Run from the repository root: node tests/homes-check.mjs
// Loads adventurers-homes.js without a browser: prices must match the Price List and the districts Kafeii approved,
// every option must have both languages, and any saved or random state must give a valid price.
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
const read = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const ctx = { window: {}, console, localStorage: { getItem: () => null, setItem: () => {} } };
vm.runInNewContext(read('adventurers-homes.js'), ctx);
const H = ctx.window.KalvatarHomes, L = H.LABELS;
let failures = 0, checks = 0;
const ok = (c, m) => { checks++; if (!c) { failures++; console.log('FAIL', m); } };
const eq = (a, b, m) => ok(a === b, `${m}: got ${a}, want ${b}`);
const T = 10, A = 100, O = 1000, q = o => H.quote(o).total;
const gw = (district, type, mode = 'rent') => q({ place: 'goldwind', district, type, mode });

// The Price List.
eq(gw('commons', 'room'), 3 * T, 'a room in the lower rings');
eq(gw('commons', 'craft'), 2 * A, 'craftsman house in Goldwind');
eq(gw('silk', 'townhouse'), 15 * A, 'upper-ring townhouse');
ok(gw('silk', 'townhouse', 'buy') >= 200 * O, 'upper-ring townhouse to buy');
eq(q({ place: 'town', type: 'craft' }), 5 * T, 'craftsman house in a town');
eq(q({ place: 'town', type: 'craft', mode: 'buy' }), 8 * O, 'craftsman house in a town, to buy');
eq(q({ place: 'village', type: 'cottage', mode: 'buy' }), O, 'fisher cottage');
eq(q({ place: 'town', type: 'share' }), T, 'share of a room');
eq(H.EXTRAS.servant.flat, 6 * T, 'a servant, found');
const rows = JSON.parse(read('entries.json')).find(e => e.id === 'price-list').sections.find(s => s.title === 'Lodging and rent').table.rows.map(r => r.join(' ')).join('\n');
for (const s of ['3 Tides a month', '5 Tides a month (2 Anchors in Goldwind)', '15 Anchors a month', '1 Orsal', '8 Orsals', '200 Orsals']) ok(rows.includes(s), 'the Price List still says ' + s);

// Approved by Kafeii on 25 Dec 2026.
for (const [d, k, rent, buy, land] of [['tangle', 'cottage', null, 5, null], ['commons', 'cottage', A, 15, 5], ['commons', 'craft', 2 * A, 30, 10], ['old', 'townhouse', 6 * A, 90, 30], ['bank', 'townhouse', 10 * A, 150, 50]]) {
  if (rent) eq(gw(d, k), rent, `${d} ${k} rent`);
  eq(gw(d, k, 'buy'), buy * O, `${d} ${k} price`);
  if (land) eq(gw(d, k, 'land'), land * O, `${d} ${k} lot`);
}
eq(gw('commons', 'share'), 13, 'share in the Commons'); eq(gw('commons', 'rooms'), 5 * T, 'family rooms'); eq(gw('tangle', 'room'), 2 * T, 'Tangle room');
eq(gw('scholar', 'room'), 5 * T, 'student room'); eq(gw('scholar', 'townhouse'), 8 * A, 'scholar house');
eq(q({ mode: 'land', district: 'commons', type: 'craft', extras: { water: 1 } }), 20 * O, 'a lot on the water in the Commons');
eq(H.quote({ mode: 'land', district: 'silk' }).blocked, 'kaern', 'upper ground is not sold');
eq(H.quote({ mode: 'buy', district: 'rose' }).blocked, 'rose', 'the Rose is not sold');

// Extras.
eq(q({ type: 'cottage', extras: { yard: 1, hearth: 1 } }), 115, 'percentages add up'); eq(q({ type: 'cottage', extras: { bedroom: 2 } }), 140, 'two bedrooms');
eq(q({ type: 'cottage', extras: { servant: 1 } }), 160, 'a servant is a wage'); eq(q({ mode: 'buy', type: 'cottage', extras: { servant: 1 } }), 15 * O, 'and never part of a price');
eq(q({ type: 'cottage', extras: { leaks: 1, noise: 1, smell: 1, floods: 1, name: 1, haunted: 1 } }), 30, 'a floor under the worst house');
eq(q({ mode: 'land', type: 'cottage', extras: { bath: 1 }, state: 'ruin' }), 5 * O, 'a lot has no bath and no condition');
for (const p of Object.keys(H.PLACES)) for (const d of p === 'goldwind' ? Object.keys(H.DISTRICTS) : ['commons']) for (const mode of ['rent', 'buy', 'land']) {
  const at = H.allowed(H.norm({ place: p, district: d, mode })); ok(at.length > 0, `${p} ${d} ${mode} has something`);
  let last = 0; for (const type of at) { const x = H.quote({ place: p, district: d, mode, type }); if (x.blocked) continue; ok(x.total >= last && x.total > 0, `${p} ${d} ${mode} ${type} costs no less than the one before`); last = x.total; }
}

// What a town cannot have: never chosen, never priced, always explained in both languages.
const keeps = (o, k) => k in H.norm({ type: 'cottage', ...o, extras: { [k]: 1 } }).extras;
for (const place of ['frosthold', 'snowvah', 'varan', 'kaldmark', 'firegate', 'crystalhaven']) for (const k of ['yard', 'well', 'stable', 'cold', 'hearth']) ok(!keeps({ place }, k), `${place} has no ${k}`);
for (const [place, ks] of [['highspire', ['water', 'dock', 'floods', 'stable']], ['elyria', ['water', 'dock']], ['highbough', ['cellar', 'well', 'yard']], ['duskmire', ['cellar', 'wards']], ['blackharbor', ['wards']], ['truce', ['floods']]]) for (const k of ks) ok(!keeps({ place }, k), `${place} has no ${k}`);
for (const [place, k] of [['silverport', 'yard'], ['silverport', 'dock'], ['zalkareth', 'dock'], ['southhaven', 'wards'], ['jakupur', 'stable'], ['northreach', 'stable']]) ok(keeps({ place }, k), `${place} may have ${k}`);
ok(!keeps({ district: 'silk', type: 'townhouse' }, 'water') && !keeps({ district: 'silk', type: 'townhouse' }, 'smell') && keeps({ district: 'commons' }, 'water') && !keeps({ district: 'tangle' }, 'stable'), 'Goldwind by district');
ok(!keeps({ type: 'room' }, 'stable') && !keeps({ type: 'share' }, 'servant') && keeps({ type: 'rooms' }, 'servant'), 'a room is not a house');
eq(H.quote({ place: 'highbough', mode: 'land' }).blocked, 'tree', 'no ground in a tree');
ok(!H.allowed(H.norm({ place: 'snowvah' })).includes('mansion'), 'no great houses in Snowvah');
for (const [k, list] of [...Object.entries(H.CANNOT), ...Object.entries(H.CANNOT_HERE)]) { ok(k in H.PLACES || k in H.DISTRICTS, `${k} exists`); for (const [why, xs] of list) { ok(H.GONE[why]?.length === 2, `${why} is explained`); ok(xs.every(x => x in H.EXTRAS), `${k} ${why} lists real extras`); } }

// Labels, places and bad input.
for (const [set, keys] of [['extra', Object.keys(H.EXTRAS)], ['type', ['share', 'room', 'rooms', 'cottage', 'craft', 'townhouse', 'mansion']]]) for (const k of keys) ok(L[set][k]?.length === 2 && L[set][k].every(Boolean), `${set} ${k} in both languages`);
const en = new Map(JSON.parse(read('entries.json')).map(e => [e.id, e.title])), es = JSON.parse(read('entries_es.json'));
for (const [k, [id, a, b]] of Object.entries(H.PLACES)) if (id && k !== 'easthold') { ok(en.get(id)?.replace(/'/g, '’') === a, `${k} name: ${en.get(id)}`); ok(es[id]?.title.replace(/'/g, '’') === b, `${k} nombre: ${es[id]?.title}`); }
for (const [k, d] of Object.entries(H.DISTRICTS)) ok(en.has(d.entry), `${k} has a page`);
for (const bad of [null, 5, 'x', { place: '__proto__', type: 'constructor', extras: { bedroom: 99, nope: 3, yard: -4 } }, { extras: null }, { mode: 'buy', type: 'share' }]) ok(H.quote(bad).total > 0, 'bad input is safe');
eq(H.norm({ extras: { bedroom: 99 } }).extras.bedroom, 6, 'bedrooms are capped');
let seed = 7; const rand = () => (seed = seed * 16807 % 2147483647) / 2147483647;
for (let i = 0; i < 500; i++) { const s = H.randomHome(rand, { place: Object.keys(H.PLACES)[i % Object.keys(H.PLACES).length], mode: ['rent', 'buy'][i % 2] }), x = H.quote(s); ok(JSON.stringify(H.norm(s)) === JSON.stringify(s) && x.total > 0, 'random home'); }
eq(H.money(15250, false), '15 Orsals, 2 Anchors and 5 Tides', 'money'); eq(H.rentMoney(1500, true), '15 Anclas', 'rents in Anchors'); eq(H.money(13, true), '1 Marea y 3 Olas', 'dinero');
console.log(failures ? `${failures} of ${checks} failed` : `All ${checks} home checks passed.`);
process.exit(failures ? 1 : 0);
