// Builds the regional adventure tables. Two kinds of rows, never mixed:
// - atlas: published Atlas text (the "At the table" and "Adventure hooks" sections, the Rumors
//   sections, the rumour list, and the passage tool's way-lights and port notes), with its source;
// - procedural: suggestions written for play from Atlas facts (tables-procedural.mjs), not canon.
import { entries, es, byId, plain, blocksOf, splitRumor, regionIds, readJSON } from './common.mjs';
import procedural from './tables-procedural.mjs';

const adv = readJSON('adventurers.json'), AES = adv.es || {};
const rumorsEn = readJSON('rumors.json'), rumorsEs = Object.fromEntries(readJSON('rumors_es.json').map(r => [r.id, r]));
const KEY = { 'Central Heartland': 'heartland', 'Northern Frontier': 'northern-frontier', 'Southern Wilds': 'southern-wilds', 'Icy Expanse': 'icy-expanse', 'The Sea': 'the-sea', 'All regions': 'anywhere', Below: 'below', 'Beyond the Veil': 'beyond-the-veil' };
const key = region => KEY[region] || regionIds[region] || 'anywhere';

export const vocab = {
  regions: {
    'northern-frontier': ['Northern Frontier', 'Frontera del Norte'], heartland: ['Central Heartland', 'Corazón Central'], 'southern-wilds': ['Southern Wilds', 'Tierras Salvajes del Sur'], 'icy-expanse': ['Icy Expanse', 'Extensión Helada'],
    'the-sea': ['The Sea', 'El mar'], anywhere: ['All regions', 'Todas las regiones'], below: ['Below', 'Abajo'], 'beyond-the-veil': ['Beyond the Veil', 'Más allá del Velo'],
  },
  tables: {
    hooks: ['Hooks from the Atlas', 'Ganchos del Atlas'], rumors: ['Rumours', 'Rumores'], contracts: ['Contracts', 'Contratos'], notices: ['Notice board', 'Tablón de anuncios'],
    roads: ['Roads and caravans', 'Caminos y caravanas'], travel: ['Travel events', 'Sucesos de viaje'], sea: ['At sea', 'En el mar'],
  },
  kinds: { atlas: ['Atlas text', 'Texto del Atlas'], procedural: ['Suggestion for play, not canon', 'Sugerencia para jugar, no canon'] },
  note: ['Atlas hooks and rumours are published text: a hook is an idea for a scene, and a rumour is what people say, not what happened. Procedural rows are suggestions.', 'Los ganchos y rumores del Atlas son texto publicado: un gancho es una idea para una escena, y un rumor es lo que la gente dice, no lo que pasó. Las filas procedimentales son sugerencias.'],
};

export function buildTables() {
  const tables = {};
  const add = (region, table, row) => { ((tables[region] ||= {})[table] ||= []).push(row); };

  for (const e of entries) {
    const region = key(e.region);
    for (const b of blocksOf(e.id)) {
      if (b.title.en === 'At the table' || b.title.en === 'Adventure hooks') add(region, 'hooks', { kind: 'atlas', text: { en: plain(b.en), es: plain(b.es) }, entry: e.id, category: e.category, ref: b.pointer });
      if (b.title.en === 'Rumors') { const a = splitRumor(b.en), c = splitRumor(b.es || ''); add(region, 'rumors', { kind: 'atlas', text: { en: a.text, es: c.text }, teller: { en: a.teller, es: c.teller }, entry: e.id, category: e.category, ref: b.pointer }); }
    }
  }
  for (const r of rumorsEn) {
    const s = rumorsEs[r.id];
    add(key(r.region), 'rumors', { kind: 'atlas', text: { en: plain(r.text), es: plain(s?.text) }, teller: { en: plain(r.heardAt), es: plain(s?.heardAt) }, entries: r.entries || [], ref: `rumors.json#${r.id}` });
  }
  // At sea: the way-lights and port notes of the passage tool.
  for (const [id, w] of Object.entries(adv.travel.ways)) add('the-sea', 'sea', { kind: 'atlas', text: { en: `${w.name}: ${w.note}`, es: `${AES[w.name]}: ${AES[w.note]}` }, entry: byId[id] ? id : null, ref: `adventurers.json#travel.ways.${id}` });
  for (const [port, n] of Object.entries(adv.travel.notes)) add(key(byId[port]?.region), 'sea', { kind: 'atlas', text: { en: n, es: AES[n] }, entry: byId[port] ? port : null, ref: `adventurers.json#travel.notes.${port}` });

  for (const [region, rows] of Object.entries(procedural)) rows.forEach(([table, [en, es_], grounds, terms], i) =>
    add(region, table, { kind: 'procedural', id: `${region}/${table}/${i}`, text: { en, es: es_ }, grounds, terms: terms.map(([a, b]) => ({ en: a, es: b })) }));

  const counts = Object.fromEntries(Object.entries(tables).map(([r, t]) => [r, Object.fromEntries(Object.entries(t).map(([k, v]) => [k, v.length]))]));
  return { tables, counts };
}
