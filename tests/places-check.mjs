// Cartography inventory check. Run from the repository root: node tests/places-check.mjs
// The inventory must be up to date, copy coordinates and routes exactly from where they already are
// (the charts in frontier-map.js and the passage tool in adventurers.json), cite readable text in both
// languages, and add no coordinate, distance or route of its own.
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { buildAll } from '../tools/world-data/all.mjs';
import { byId } from '../tools/world-data/common.mjs';
import { textAt, pointersIn, halfTranslated, secretRuns } from '../tools/world-data/check-helpers.mjs';

const read = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const data = JSON.parse(read('data/places.json'));
const adv = JSON.parse(read('adventurers.json'));
const charts = (() => { const ctx = { window: {}, console, document: {} }; vm.createContext(ctx); vm.runInContext(read('frontier-map.js'), ctx); return ctx.window.AtlasCharts.charts; })();
let failures = 0;
const check = (ok, message, detail = []) => {
  console.log((ok ? 'PASS  ' : 'FAIL  ') + message);
  if (!ok) { failures++; for (const d of detail.slice(0, 12)) console.log('      ' + d); }
};

check(JSON.stringify(buildAll()['places.json']) === JSON.stringify(data), 'data/places.json is up to date (run node tools/world-data/build.mjs)');
const pointers = pointersIn(data);
const bad = pointers.filter(p => textAt(p, 'en') == null || textAt(p, 'es') == null);
check(!bad.length, `all ${pointers.length} references point to readable text in English and Spanish`, bad);

// Sources in adventurers.json exist.
const advSources = [];
JSON.stringify(data, (k, v) => { if (typeof v === 'string' && v.startsWith('adventurers.json#')) advSources.push(v); return v; });
const lost = advSources.filter(s => {
  const path = s.slice('adventurers.json#'.length).split(/[./]/);
  let x = adv; for (const k of path) x = x?.[/^\d+$/.test(k) ? +k : k];
  return x === undefined;
});
check(!lost.length, `all ${advSources.length} references into adventurers.json exist`, lost);

// Coordinates are copied from the charts, never made.
const chartSites = Object.entries(charts).flatMap(([chart, c]) => (c.sites || []).map(s => ({ chart, entry: s.target || s.id, site: s.id, x: s.x, y: s.y })));
const coords = data.places.flatMap(p => p.chart.map(c => ({ ...c, entry: p.id })));
const made = coords.filter(c => !chartSites.some(s => s.chart === c.chart && s.site === c.site && s.entry === c.entry && s.x === c.x && s.y === c.y));
check(!made.length && coords.length > 0, `${coords.length} chart positions, each identical to frontier-map.js`, made.map(c => `${c.entry} ${c.chart} ${c.x},${c.y}`));
check(coords.every(c => c.approximate), 'every chart position is marked approximate, as the charts say');

// The sea network is the passage tool's, leg for leg.
const legs = data.network.legs;
check(legs.length === adv.travel.legs.length && legs.every((l, i) => { const [f, t, d] = adv.travel.legs[i]; return l.from === f && l.to === t && l.days === d; }), `${legs.length} legs, identical to adventurers.json`);
const portIds = new Set(adv.travel.ports.map(p => p.id));
check(legs.every(l => portIds.has(l.from) && portIds.has(l.to)), 'every leg joins two ports of the passage tool');
check(data.network.fairPassages.every(f => f.check === 'consistent'), `the Travel entry's ${data.network.fairPassages.length} fair passages agree with the legs (a week is a ten-day Cycle)`, data.network.fairPassages.filter(f => f.check !== 'consistent').map(f => f.passage.en));

// Other routes: the days given are written in the source.
const words = { 1: /\ba day\b|\bone day\b|\ba day's\b|\ba day’s\b|\bday apart\b|\bin a day\b/i, 2: /\btwo days\b/i, 11: /\beleven days\b/i };
const unsaid = data.routes.filter(r => r.days != null && r.status !== 'implied' && !r.refs.some(p => (words[r.days] || /$^/).test(textAt(p, 'en') || ''))).map(r => `${r.id}: ${r.days} days`);
check(!unsaid.length, `every route's days are written in its source (${data.routes.filter(r => r.days != null && r.status !== 'implied').length} routes with days)`, unsaid);
// Implied days (Kafeii's 9 Dec 2026 decisions): a fortnight is two ten-day Cycles, a week is one, and the Cycle entry is cited.
const cycleDays = +textAt('cycle#/facts/0', 'en').match(/\d+/)[0];
const implied = data.routes.filter(r => r.status === 'implied');
check(implied.every(r => r.refs.includes('cycle#/facts/0') && r.refs.some(p => (r.days === 2 * cycleDays ? /\bfortnight\b/i : /$^/).test(textAt(p, 'en') || '')) && (!r.returnDays || r.refs.some(p => (r.returnDays === cycleDays ? /\ba week\b/i : /$^/).test(textAt(p, 'en') || '')))), `${implied.length} route(s) with implied days read a fortnight as two Cycles and a week as one, citing the Cycle`, implied.map(r => r.id));
check(data.routes.filter(r => r.status === 'rumor').every(r => r.refs.every(p => /Rumors/.test(byId[p.split('#')[0]].sections[+p.split('/')[2]]?.title || ''))), 'routes marked rumour come from a Rumors section');

check(data.mapNeeds.regions.every(r => r.withCoordinates <= r.places) && data.mapNeeds.cities.length > 0, 'map needs are counted from the data');

const half = halfTranslated(data);
check(!half.length, 'every value with English has its Spanish, and the other way round', half);
const { compared, leaks } = secretRuns(data);
check(compared > 0 && !leaks.length, `no Game Master secret text in the data (${compared} secret passages compared)`, leaks);

console.log(failures ? `\n${failures} check(s) failed.` : '\nAll checks passed.');
process.exit(failures ? 1 : 0);
