// Read-only access to the public lore projection: places, passages, prices and bounded retrieval.
// Everything here comes from .solo-build/lore.public.json (built by solo/data/build.mjs). The engine and the
// narrator never see the raw Atlas files.

export const PASSENGER_MODES = Object.freeze(['deck', 'rations', 'cabin']);

// Draft availability rule (game design, not canon): what a market in a port of each kind sells from the
// Price List. Rows with more than one price, no price, or a price range are left out until Nova decides
// how haggling and regional prices work.
export const MARKET_SECTIONS = Object.freeze({
  great: ['Food and drink', 'Clothing', 'Letters and news', 'Arms, armor, and firearms', 'Healing'],
  legal: ['Food and drink', 'Clothing', 'Letters and news', 'Healing'],
  hidden: ['Food and drink', 'Clothing'],
});
// Healing rows that are goods you carry; the rest of the Healing section are services.
const HEALING_GOODS = /salve|draught/i;
const LODGING_BED = /^A bed in a shared room/;

const fold = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

export function createWorld(lore) {
  if (!lore || lore.schema !== 'kalvatar-solo-lore/1') throw new TypeError('Unknown lore projection');
  const entries = new Map(lore.entries.map(e => [e.id, e]));
  const places = new Map(lore.places.map(p => [p.id, p]));
  const starts = new Map(lore.starts.map(s => [s.id, s]));
  const items = new Map(lore.economy.priceList.map(r => [r.id, r]));
  const modes = new Map(lore.travel.modes.map(m => [m.id, m]));
  const factions = new Map(lore.factions.map(f => [f.id, f]));
  const rumorsByEntry = new Map();
  for (const r of lore.rumors) for (const id of r.entries) {
    if (!rumorsByEntry.has(id)) rumorsByEntry.set(id, []);
    rumorsByEntry.get(id).push(r);
  }

  // Passenger network: the passage tool's legs, both ways, split at every stop that has an entry,
  // plus confirmed sea and river routes between place entries.
  const edges = new Map();
  const addEdge = (a, b, days, source, mode = 'sea') => {
    if (a === b || !entries.has(a) || !entries.has(b) || entries.get(a).category !== 'place' || entries.get(b).category !== 'place' || !(days > 0)) return;
    for (const [x, y] of [[a, b], [b, a]]) {
      if (!edges.has(x)) edges.set(x, new Map());
      const prev = edges.get(x).get(y);
      if (!prev || prev.days > days) edges.get(x).set(y, { to: y, days, source, mode });
    }
  };
  for (const leg of lore.travel.legs) {
    const points = [{ id: leg.from, day: 0 }, ...leg.stops.filter(s => s.entry).map(s => ({ id: s.entry, day: s.day })), { id: leg.to, day: leg.days }];
    for (let i = 0; i + 1 < points.length; i++) addEdge(points[i].id, points[i + 1].id, points[i + 1].day - points[i].day, leg.source);
  }
  for (const r of lore.travel.routes) {
    if (r.status === 'confirmed' && ['sea', 'river'].includes(r.mode) && r.days) addEdge(r.from, r.toEntry, r.days, r.refs[0], r.mode);
  }

  // Names for retrieval: titles and aliases in both languages, longest first.
  const names = [];
  for (const e of lore.entries) {
    for (const n of [e.title.en, e.title.es, ...e.aliases.en, ...e.aliases.es]) {
      const k = fold(n).replace(/^the /, '');
      if (k.length >= 4) names.push([k, e.id]);
    }
  }
  names.sort((a, b) => b[0].length - a[0].length);

  const regionOfPlace = id => places.get(id)?.region || entries.get(id)?.region || 'anywhere';

  const world = {
    lore, worldVersion: lore.worldVersion, entries, places, starts, items, modes, factions,

    entry: id => entries.get(id) || null,
    place: id => places.get(id) || null,
    isPlace: id => entries.get(id)?.category === 'place',
    regionOf: regionOfPlace,
    siteOf: (placeId, siteId) => places.get(placeId)?.sites.find(s => s.id === siteId) || null,
    start: id => starts.get(id) || null,
    item: id => items.get(id) || null,

    routesFrom(placeId) {
      return [...(edges.get(placeId)?.values() || [])].sort((a, b) => a.days - b.days || a.to.localeCompare(b.to));
    },

    fare(modeId, days, from, to) {
      const m = modes.get(modeId);
      if (!m || !Number.isInteger(days) || days < 1) return null;
      const icy = [from, to].some(p => regionOfPlace(p) === 'icy-expanse');
      const factor = icy && lore.travel.iceFactorAppliesTo === modeId && lore.travel.iceFactor ? lore.travel.iceFactor : 1;
      return { mode: modeId, days: Math.max(1, Math.round(days * m.timeFactor)), bits: Math.ceil(m.bitsPerDay * days * m.timeFactor * factor), source: m.source };
    },

    marketAt(placeId) {
      const port = places.get(placeId)?.port;
      const sections = MARKET_SECTIONS[port] || [];
      return lore.economy.priceList.filter(r => sections.includes(r.section.en)
        && (r.section.en !== 'Healing' || HEALING_GOODS.test(r.item.en))
        && r.bits.length === 1 && r.bits[0][0] === r.bits[0][1] && r.bits[0][0] > 0)
        .map(r => ({ id: r.id, name: r.item, section: r.section, price: r.bits[0][0], ref: r.ref }));
    },

    lodgingAt(placeId) {
      if (!places.get(placeId)?.port) return null;
      const bed = lore.economy.priceList.find(r => r.section.en === 'Lodging and rent' && LODGING_BED.test(r.item.en) && r.bits.length === 1);
      return bed ? { id: bed.id, name: bed.item, price: bed.bits[0][0], ref: bed.ref } : null;
    },

    // Names of entries mentioned in a piece of text (titles and aliases, either language).
    mentioned(text, limit = 6) {
      const t = ' ' + fold(text).replace(/[^\p{L}\p{N}' ]/gu, ' ').replace(/\s+/g, ' ') + ' ';
      const found = [];
      for (const [name, id] of names) {
        if (found.includes(id)) continue;
        if (t.includes(' ' + name + ' ')) found.push(id);
        if (found.length >= limit) break;
      }
      return found;
    },

    // Bounded retrieval: public passages only, each with its source pointer, never over budgetChars.
    retrieve({ placeId, siteId = null, entryIds = [], text = '', language = 'en', budgetChars = 6000, rumorLimit = 2 }) {
      const lang = language === 'es' ? 'es' : 'en';
      const out = [];
      let used = 0;
      const seen = new Set();
      const take = (snippet, cap) => {
        if (seen.has(snippet.ref) || !snippet.text) return;
        const room = budgetChars - used;
        if (room < 120) return;
        const body = snippet.text.length > Math.min(cap, room) ? snippet.text.slice(0, Math.min(cap, room) - 1).replace(/\s+\S*$/, '') + '…' : snippet.text;
        seen.add(snippet.ref);
        out.push({ ...snippet, text: body });
        used += body.length + snippet.title.length + 8;
      };
      const summaryOf = (e, kind = 'atlas') => ({ ref: `${e.id}#/summary`, entry: e.id, kind, title: e.title[lang], text: [e.summary[lang], ...e.facts.slice(0, 6).map(f => `${f.label[lang]}: ${f.value[lang]}`)].join(' · ') });
      const sectionOf = (e, s) => ({ ref: s.ref, entry: e.id, kind: 'atlas', title: `${e.title[lang]}: ${s.title[lang]}`, text: s.text[lang] });

      const place = entries.get(placeId);
      const words = new Set(fold(text).split(/[^\p{L}\p{N}]+/u).filter(w => w.length >= 4));
      const overlap = s => [...words].filter(w => fold(s.text[lang]).includes(w)).length;
      if (place) {
        take(summaryOf(place), 900);
        const site = siteId ? world.siteOf(placeId, siteId) : null;
        const ranked = place.sections.map((s, i) => ({ s, score: overlap(s) * 10 + (site && fold(s.text[lang]).includes(fold(site.label[lang]).split(' ')[0]) ? 3 : 0) - i * 0.1 }))
          .sort((a, b) => b.score - a.score).slice(0, 3);
        for (const { s } of ranked) take(sectionOf(place, s), 900);
      }
      const mentioned = text ? world.mentioned(text) : [];
      for (const id of [...entryIds, ...mentioned]) {
        const e = entries.get(id);
        if (!e) continue;
        take(summaryOf(e), 700);
        const best = e.sections.map(s => ({ s, score: overlap(s) })).filter(x => x.score > 0).sort((a, b) => b.score - a.score)[0];
        if (best) take(sectionOf(e, best.s), 700);
      }
      if (place) {
        for (const id of place.related.slice(0, 4)) { const e = entries.get(id); if (e) take(summaryOf(e), 400); }
        const region = entries.get(regionOfPlace(placeId));
        if (region) take(summaryOf(region), 400);
        for (const r of (rumorsByEntry.get(placeId) || []).slice(0, rumorLimit)) take({ ref: r.ref, entry: placeId, kind: 'rumor', title: r.heardAt[lang], text: r.text[lang] }, 300);
      }
      return out;
    },
  };
  return world;
}
