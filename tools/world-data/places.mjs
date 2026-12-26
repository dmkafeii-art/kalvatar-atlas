// Builds the cartography inventory: places, existing coordinates, the sea network and other documented
// routes, hazards, consistency checks, and which regions and cities most need detailed maps.
// Coordinates and routes are only those the Atlas already has; nothing is placed or measured here.
import vm from 'node:vm';
import { entries, es, byId, plain, resolve, factsOf, regionIds, read, readJSON, tablesOf } from './common.mjs';

const adv = readJSON('adventurers.json');
const T = adv.travel, ES = adv.es || {};
const charts = (() => { const ctx = { window: {}, console, document: {} }; vm.createContext(ctx); vm.runInContext(read('frontier-map.js'), ctx); return ctx.window.AtlasCharts.charts; })();
const worldRegions = (() => { const s = read('app.js'), i = s.indexOf('const regions=['); if(i<0)throw new Error('app.js: map regions array not found'); const j = s.indexOf(';\n', i); return vm.runInNewContext(s.slice(i + 'const regions='.length, j)); })();
const es_ = s => ES[s] ?? null;
// Regions that are not region entries, with the Atlas's own Spanish (i18n_es.json).
const regionLabel = { 'The Sea': ['The Sea', 'El mar'], 'All regions': ['All regions', 'Todas las regiones'], Below: ['Below', 'Abajo'], 'Beyond the Veil': ['Beyond the Veil', 'Más allá del Velo'] };
const pair = (en, sp) => ({ en, es: sp });

export const vocab = {
  portKind: { great: ['Great port', 'Gran puerto'], legal: ['Port of call', 'Puerto de escala'], hidden: ['Hidden harbor', 'Puerto oculto'] },
  siteKind: { port: ['Port', 'Puerto'], sea: ['Sea feature', 'Accidente marino'], land: ['Inland', 'Interior'], area: ['District', 'Barrio'], lighthouse: ['Lighthouse', 'Faro'] },
  mode: { sea: ['By sea', 'Por mar'], river: ['Upriver', 'Río arriba'], road: ['By road', 'Por tierra'], rider: ['Courier on an auroc', 'Correo en uro'] },
  status: { confirmed: ['Stated in the Atlas', 'Dicho en el Atlas'], rumor: ['Rumour', 'Rumor'], implied: ['Implied by the text; reading approved by Kafeii (9 Dec 2026)', 'Implícito en el texto; lectura aprobada por Kafeii (9 dic 2026)'] },
  checks: { consistent: ['Consistent', 'Coherente'], inconsistent: ['Inconsistent', 'Incoherente'], unclear: ['Unclear', 'Poco claro'], decided: ['Decided', 'Decidido'], gap: ['Gap', 'Hueco'] },
};

// Routes and rules the entries state outside the sea network (refs read by hand).
const OTHER_ROUTES = [
  { id: 'crown-route', from: 'bastion', to: 'castia', mode: 'sea', days: 20, returnDays: 10, status: 'implied', refs: ['bastion#s2.p0', 'cycle#f:Length'], note: 'Ironfort sails the same route ("From Bastion, as from Ironfort"). A fortnight north and a week home, read as two ten-day Cycles and one: Kafeii approved the reading (9 Dec 2026).' },
  { id: 'goldwind-aurelion-courier', from: 'goldwind', to: 'aurelion', mode: 'rider', days: 1, refs: ['aurelion#s2.p0', 'house-holst#s2.l2'] },
  { id: 'heartland-crossing', from: 'heartland', to: 'heartland', mode: 'rider', days: 2, refs: ['house-silverthorn#s4.l2'], note: 'Across the Heartland, by a Lanthis rider; the road is not named.' },
  { id: 'briarcrown-rosemarch', from: 'briarcrown', to: 'house-alastor', mode: 'sea', days: 1, refs: ['briarcrown#s3.p0'], note: "To the Rose House's gardens on Rosemarch, which has no entry." },
  { id: 'jakupur-ixtalu', from: 'jakupur', to: 'fishbread', mode: 'river', days: 1, refs: ['fishbread#f:Where'], note: 'Ixtalu, the Warm Steps, has no entry of its own.' },
  { id: 'goldwind-thorne-estate', from: 'goldwind', to: 'thorne-estate', mode: 'sea', days: 1, refs: ['thorne-estate#f:Where'] },
  { id: 'tip-to-tip', from: 'northern-frontier', to: 'icy-expanse', mode: 'sea', refs: ['travel#f:Tip-to-tip passage', 'kalvatar#s1.p0'] },
  { id: 'harbinger-run', from: 'ironfort', to: 'goldwind', mode: 'sea', days: 11, status: 'rumor', refs: ['travel#s5.p0'] },
];
const RULES = [
  { id: 'fast-hull', refs: ['travel#f:Fast hull', 'travel#s1.p0'] },
  { id: 'convoy', refs: ['travel#f:Convoy', 'travel#s1.p0'] },
  { id: 'king-tide', refs: ['travel#s1.p0', 'king-tide#f:Comes'] },
  { id: 'graveday', refs: ['cycle#f:Never sail on'] },
  { id: 'week', refs: ['cycle#f:Length'] },
];
const HAZARDS = [
  { id: 'widows-teeth', place: 'widows-teeth', note: 'greyhaven', refs: ['widows-teeth#f:Kind'] },
  { id: 'serpents-coil', place: 'serpents-coil', note: 'serpents-coil', refs: ['house-vanris#s6.l0'] },
  { id: 'black-harbor', place: 'black-harbor', note: 'black-harbor', refs: [] },
  { id: 'hollowkey', place: 'hollowkey', note: 'hollowkey', refs: [] },
  { id: 'crystalhaven', place: 'crystalhaven', note: 'crystalhaven', refs: [] },
  { id: 'the-murk', place: 'greyhaven', refs: ['northern-frontier#s1.p0'] },
  { id: 'tollmen', place: 'northern-frontier', refs: ['returned-crown-and-the-tollmen#f:The Tollmen', 'returned-crown-and-the-tollmen#f:The toll'] },
  { id: 'the-ice', place: 'varan-port', note: 'varan-port', refs: [] },
];

export function buildPlaces() {
  const audit = [];
  const ports = Object.fromEntries(T.ports.map((p, i) => [p.id, { ...p, i }]));
  const chartSites = [];
  for (const [chart, c] of Object.entries(charts)) for (const s of c.sites || []) chartSites.push({ chart, entry: s.target || s.id, site: s.id, x: s.x, y: s.y, kind: s.kind || null, label: pair(s.en, s.es), grid: chart === 'northern-frontier' ? 'world' : chart });
  const featured = Object.fromEntries(worldRegions.flatMap(r => (r.places || []).map(p => [p, r.id])));
  const linkedFrom = {};
  for (const e of entries) for (const r of e.related || []) linkedFrom[r] = (linkedFrom[r] || 0) + 1;

  const ids = new Set([...entries.filter(e => e.category === 'place').map(e => e.id), ...Object.keys(ports)]);
  const keep = /^(Kind|Type|What it is|Where|Held by|Near|Founded|Population|Gateway to|Connections|Harbor|Port|Location|Capital|Ruled by|Ruler|Who lives there|Run by|Kept by|Ward of)$/;
  const places = [...ids].filter(id => byId[id]).map(id => {
    const e = byId[id], rid = regionIds[e.region] || null;
    const p = ports[id];
    return {
      id, name: pair(e.title, plain(es[id].title)), category: e.category,
      region: { en: e.region, es: rid ? plain(es[rid].title) : regionLabel[e.region]?.[1] ?? null, id: rid },
      facts: Object.fromEntries(factsOf(id).filter(f => keep.test(f.key)).map(f => [f.key, { label: f.label, value: f.value, ref: f.pointer }])),
      port: p ? { kind: p.kind, source: `adventurers.json#travel.ports/${p.i}` } : null,
      chart: chartSites.filter(s => s.entry === id).map(({ chart, site, x, y, kind, label, grid }) => ({ chart, site, x, y, kind, grid, label, approximate: true })),
      worldMap: featured[id] ? { region: featured[id] } : null,
      linkedFrom: linkedFrom[id] || 0,
    };
  });

  // The sea network of the Adventurers passage tool: legs in days, with the stops on the way.
  const stopName = s => T.ways[s] ? pair(T.ways[s].name, es_(T.ways[s].name)) : byId[s] ? pair(byId[s].title, plain(es[s].title)) : pair(s, null);
  const legs = T.legs.map(([from, to, days, main, stops], i) => ({ from, to, days, main: !!main, stops: stops.map(([s, d]) => ({ id: s, day: d, entry: byId[s] ? s : null, name: stopName(s) })), source: `adventurers.json#travel.legs/${i}` }));
  const ways = Object.entries(T.ways).map(([id, w]) => ({ id, name: pair(w.name, es_(w.name)), note: pair(w.note, es_(w.note)), entry: byId[id] ? id : null, source: `adventurers.json#travel.ways.${id}` }));
  const modes = T.modes.map((m, i) => ({ id: m.id, name: pair(m.name, es_(m.name)), bitsPerDay: m.bits, timeFactor: m.time, note: pair(m.note, es_(m.note)), source: `adventurers.json#travel.modes/${i}` }));
  const notes = Object.entries(T.notes).map(([port, n]) => ({ port, text: pair(n, es_(n)), source: `adventurers.json#travel.notes.${port}` }));

  // Fair passages in the Travel entry, against the network (a week is a ten-day Cycle).
  const fair = tablesOf('travel').filter(r => r.title.en === 'Fair passages').map(r => {
    const [a, b] = r.en[0].split(' → ');
    const m = r.en[1].match(/(\d+)(?:–(\d+))? weeks/);
    const lo = m ? +m[1] * 10 : null, hi = m ? +(m[2] || m[1]) * 10 : null;
    // "far ice" names no port: it is matched to the one main leg out of Varan Port.
    const from = Object.values(ports).find(p => p.name === a)?.id, to = Object.values(ports).find(p => p.name === b)?.id || null;
    const leg = legs.find(l => l.main && l.from === from && (to ? l.to === to : true));
    const status = leg && lo != null ? (leg.days >= lo && leg.days <= hi ? 'consistent' : 'inconsistent') : 'unclear';
    if (status !== 'consistent') audit.push({ kind: status, note: `Travel table "${r.en.join(': ')}" vs the passage tool (${leg ? leg.days + ' days' : 'no matching leg'})`, refs: [r.pointer, leg?.source].filter(Boolean) });
    return { passage: pair(r.en[0], r.es[0]), duration: pair(r.en[1], r.es[1]), days: lo == null ? null : [lo, hi], leg: leg?.source || null, check: status, ref: r.pointer };
  });
  // The trunk: main legs from Ironfort to the last port of the far ice (Southhaven → Jakupur is a branch).
  const ends = legs.filter(l => l.main).map(l => l.to).filter(t => !legs.some(l => l.main && l.from === t));
  const trunk = (function find(at, path) { if (ends.includes(at) && path.length) return path; for (const l of legs.filter(l => l.main && l.from === at && !path.includes(l))) { const r = find(l.to, [...path, l]); if (r && r.at(-1).to !== 'jakupur') return r; } return null; })('ironfort', []) || [];
  const main = trunk.reduce((a, l) => a + l.days, 0), months = main / 36;
  audit.push({ kind: months >= 5 && months <= 6 ? 'consistent' : 'inconsistent', note: `${trunk.map(l => l.from).concat(trunk.at(-1)?.to).join(' → ')} by the main legs: ${main} days, ${months.toFixed(1)} months of 36 days; the Travel entry says five to six months tip to tip.`, refs: ['travel#/facts/0', ...trunk.map(l => l.source)] });
  // The fare to Southhaven against the passage tool's daily rates.
  const gs = legs.find(l => l.from === 'goldwind' && l.to === 'southhaven'), rate = id => T.modes.find(m => m.id === id).bits;
  const deck = gs.days * rate('rations') / 100, cabin = gs.days * rate('cabin') / 100;
  audit.push({ kind: deck === 3 && cabin === 12 ? 'consistent' : 'inconsistent', note: `Goldwind to Southhaven: ${gs.days} days × ${rate('rations')} Bits (deck, ship's rations) = ${deck} Anchors and × ${rate('cabin')} Bits (cabin) = ${cabin} Anchors; Southhaven says 3 Anchors on deck or 12 in a cabin.`, refs: ['southhaven#/sections/2/paragraphs/0', gs.source] });
  audit.push({ kind: 'decided', note: 'The Crown Route takes "a fortnight" north and "a week" home. A week is a ten-day Cycle, so the route is read as 20 days north and 10 home (Kafeii approved the reading, 9 Dec 2026).', refs: ['bastion#/sections/2/paragraphs/0', 'cycle#/facts/0'] });

  const other = OTHER_ROUTES.map(r => {
    const refs = r.refs.map(x => resolve(x));
    return { id: r.id, from: r.from, to: r.to, fromEntry: byId[r.from] ? r.from : null, toEntry: byId[r.to] ? r.to : null, mode: r.mode, days: r.days ?? null, ...(r.returnDays ? { returnDays: r.returnDays } : {}), status: r.status || 'confirmed', refs: refs.map(x => x.pointer), text: { en: refs[0].en, es: refs[0].es }, ...(r.note ? { note: r.note } : {}) };
  });
  const rules = RULES.map(r => { const refs = r.refs.map(x => resolve(x)); return { id: r.id, text: { en: refs[0].kind === 'fact' ? `${refs[0].label.en}: ${refs[0].en}` : refs[0].en, es: refs[0].kind === 'fact' ? `${refs[0].label.es}: ${refs[0].es}` : refs[0].es }, refs: refs.map(x => x.pointer) }; });
  const hazards = HAZARDS.map(h => {
    const refs = h.refs.map(x => resolve(x));
    const note = h.note ? notes.find(n => n.port === h.note) : null;
    return { id: h.id, place: byId[h.place] ? h.place : null, text: note ? note.text : { en: refs[0].kind === 'fact' ? `${refs[0].label.en}: ${refs[0].en}` : refs[0].en, es: refs[0].kind === 'fact' ? `${refs[0].label.es}: ${refs[0].es}` : refs[0].es }, sources: [...(note ? [note.source] : []), ...refs.map(x => x.pointer)] };
  });

  // Which regions and cities most need detailed maps: measured, not judged.
  const buckets = [...new Set(places.map(p => p.region.en))];
  const regions = buckets.map(name => {
    const rid = regionIds[name] || null;
    const inRegion = places.filter(p => p.region.en === name && p.id !== rid);
    return {
      region: rid || name, name: rid ? pair(byId[rid].title, plain(es[rid].title)) : pair(...(regionLabel[name] || [name, null])),
      places: inRegion.length,
      withCoordinates: inRegion.filter(p => p.chart.some(c => c.grid === 'world')).length,
      ports: inRegion.filter(p => p.port).length,
      portsWithCoordinates: inRegion.filter(p => p.port && p.chart.some(c => c.grid === 'world')).length,
      detailedChart: !!rid && Object.keys(charts).includes(rid),
    };
  }).sort((a, b) => (b.places - b.withCoordinates) - (a.places - a.withCoordinates));
  const cities = places.filter(p => p.port && p.port.kind !== 'hidden').map(p => ({ id: p.id, name: p.name, region: p.region.id, port: p.port.kind, cityChart: Object.keys(charts).includes(p.id), linkedFrom: p.linkedFrom, legs: legs.filter(l => l.from === p.id || l.to === p.id).length }))
    .sort((a, b) => (a.cityChart - b.cityChart) || ((b.port === 'great') - (a.port === 'great')) || (b.linkedFrom + 3 * b.legs) - (a.linkedFrom + 3 * a.legs));
  for (const p of places.filter(p => p.port && !p.chart.length)) audit.push({ kind: 'gap', note: `${p.name.en} is a port of the passage tool with no coordinates on any chart.`, refs: [p.port.source] });

  return { places, network: { legs, ways, modes, notes, iceFactor: T.ice, fairPassages: fair }, routes: other, rules, hazards, mapNeeds: { regions, cities }, audit };
}
