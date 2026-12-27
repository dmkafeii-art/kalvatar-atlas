// Read-only access to the public lore projection: places, passages, prices and bounded retrieval.
// It accepts either the full projection (.solo-build/lore.public.json, used by tests and tools) or the Worker's
// light index (.solo-build/lore.index.json) with a `passages` loader that fetches one entry's section text on
// demand. Both are built by solo/data/build.mjs; the engine and the narrator never see the raw Atlas files.

import { buildGoods } from './goods.mjs';
import { VENUES } from './living-world.mjs';

export const PASSENGER_MODES = Object.freeze(['deck', 'rations', 'cabin']);

// Draft availability rule (game design, not canon): what a market in a port of each kind sells from the
// Price List. Clothing with a published range is offered by quality (see goods.mjs).
// Other variable-price rows still require their own rules; never sell status-restricted goods.
export const MARKET_SECTIONS = Object.freeze({
  great: ['Food and drink', 'Clothing', 'Letters and news', 'Arms, armor, and firearms', 'Healing'],
  legal: ['Food and drink', 'Clothing', 'Letters and news', 'Healing'],
  hidden: ['Food and drink', 'Clothing'],
});
// Healing rows that are goods you carry; the rest of the Healing section are services.
const HEALING_GOODS = /salve|draught/i;
// Keep the source row ID and all canonical bounds; a local ready-made offer is
// the lower end of the published range, not a new universal canon price.
function marketPrice(row) {
  if (row.section.en === 'Clothing') {
    if (/reefpurple|kin-knit/i.test(row.item.en)) return null;
    if (/^Good boots$/i.test(row.item.en) && row.bits.length === 2 &&
        row.bits.every(([lo,hi])=>Number.isSafeInteger(lo)&&lo>0&&lo===hi)) return Math.max(...row.bits.map(x=>x[0])); // good boots are proof make; harbor make is its own offer
    if (/^Clothes fit for the Turning$/i.test(row.item.en) && row.bits.length === 1) {
      const [lo,hi]=row.bits[0];
      return Number.isSafeInteger(lo)&&Number.isSafeInteger(hi)&&lo>0&&hi>=lo?lo:null;
    }
  }
  return row.bits.length === 1 && row.bits[0][0] === row.bits[0][1] && Number.isSafeInteger(row.bits[0][0]) && row.bits[0][0]>0 ? row.bits[0][0] : null;
}
const LODGING_BED = /^A bed in a shared room/;

const fold = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const textOf = (v, lang) => (v && typeof v === 'object' ? v[lang] ?? v.en : v) ?? '';

const PASSAGE_CACHE = 300; // entries' section text kept per isolate

export function createWorld(lore, { passages = null } = {}) {
  const full = lore?.schema === 'kalvatar-solo-lore/1', light = lore?.schema === 'kalvatar-solo-lore-index/1';
  if (!full && !light) throw new TypeError('Unknown lore projection');
  if (light && typeof passages !== 'function') throw new TypeError('The light index needs a passage loader');
  const entries = new Map(lore.entries.map(e => [e.id, e]));
  // Section text by entry: from the full projection, or loaded once and kept (bounded) from the passage files.
  const passageCache = new Map();
  async function sectionsOf(id) {
    const e = entries.get(id);
    if (!e) return [];
    if (full) return e.sections;
    if (passageCache.has(id)) { const v = passageCache.get(id); passageCache.delete(id); passageCache.set(id, v); return v; }
    let loaded;
    try { loaded = await passages(id); } catch { return []; } // degrade to summaries; try again next time
    const known = new Set(e.sections.map(x => x.ref));
    const list = (loaded?.sections || []).filter(x => known.has(x.ref) && x.text && typeof x.text.en === 'string');
    passageCache.set(id, list);
    if (passageCache.size > PASSAGE_CACHE) passageCache.delete(passageCache.keys().next().value);
    return list;
  }
  const folded = new WeakMap();
  const foldedText = (section, lang) => {
    let f = folded.get(section);
    if (!f) folded.set(section, f = {});
    return f[lang] ??= fold(section.text[lang]);
  };
  const places = new Map(lore.places.map(p => [p.id, p]));
  for(const v of VENUES){
    const p=places.get(v.placeId);if(!p||!entries.has(v.entry))continue;
    if(!p.sites.some(s=>s.id===v.id))places.set(p.id,{...p,sites:[...p.sites,{id:v.id,kind:'venue',name:v.name,label:v.label,entry:v.entry,image:v.image?{src:v.image}:null}]});
  }
  const starts = new Map(lore.starts.map(s => [s.id, s]));
  const items = new Map(lore.economy.priceList.map(r => [r.id, r])), goods = buildGoods(lore.economy.priceList);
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

  // Names for retrieval: titles and aliases in both languages, looked up by word n-grams (no scan of every name).
  const nameIndex = new Map();
  let longest = 1;
  for (const e of lore.entries) {
    for (const n of [e.title.en, e.title.es, ...e.aliases.en, ...e.aliases.es]) {
      const k = fold(n).replace(/['’]/g, '').replace(/^the /, '').replace(/[^\p{L}\p{N} ]/gu, ' ').replace(/\s+/g, ' ').trim();
      if (k.length < 4) continue;
      const words = k.split(' ').length;
      longest = Math.max(longest, words);
      if (!nameIndex.has(k) || nameIndex.get(k).length > k.length) nameIndex.set(k, e.id);
    }
  }
  const regionOfPlace = id => places.get(id)?.region || entries.get(id)?.region || 'anywhere';

  const world = {
    lore, worldVersion: lore.worldVersion, entries, places, starts, items, modes, factions,

    entry: id => entries.get(id) || null,
    place: id => places.get(id) || null,
    isPlace: id => entries.get(id)?.category === 'place',
    regionOf: regionOfPlace,
    // Rows of the Adventurers tables, from the light index or the full projection.
    tableRows: (region, set) => lore.tables ? lore.tables[region]?.[set] || [] : (lore.encounterTables?.[region]?.[set] || []).filter(r => r.ref).map(r => ({ id: r.ref, kind: r.kind, text: r.text, ...(r.entry ? { entry: r.entry } : {}) })),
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

    // Whether the traders of a port deal in this section of the Price List.
    tradesIn: (placeId, section) => (MARKET_SECTIONS[places.get(placeId)?.port] || []).includes(section),

    marketAt(placeId) {
      const port = places.get(placeId)?.port;
      const sections = MARKET_SECTIONS[port] || [];
      return lore.economy.priceList.filter(r => sections.includes(r.section.en)
        && (r.section.en !== 'Healing' || HEALING_GOODS.test(r.item.en))
        && marketPrice(r) != null)
        .map(r => ({ id: r.id, name: r.item, section: r.section, price: marketPrice(r), ref: r.ref,
          ...(r.bits.length===1&&r.bits[0][0]!==r.bits[0][1]?{variable:true}:{}) }));
    },

    // Clothes and boots by quality, where clothing is sold. High fashion needs a great port.
    good: id => goods.get(id) || null,
    clothesAt(placeId) {
      const port = places.get(placeId)?.port;
      if (!(MARKET_SECTIONS[port] || []).includes('Clothing')) return [];
      return [...goods.values()].filter(g => !g.arms && (!g.high || port === 'great'));
    },
    armsAt: placeId => (MARKET_SECTIONS[places.get(placeId)?.port] || []).includes('Arms, armor, and firearms') ? [...goods.values()].filter(g => g.arms) : [],

    lodgingAt(placeId) {
      if (!places.get(placeId)?.port) return null;
      const bed = lore.economy.priceList.find(r => r.section.en === 'Lodging and rent' && LODGING_BED.test(r.item.en) && r.bits.length === 1);
      return bed ? { id: bed.id, name: bed.item, price: bed.bits[0][0], ref: bed.ref } : null;
    },

    privateRoomAt(placeId) {
      if (!places.get(placeId)?.port) return null;
      const row = lore.economy.priceList.find(r => r.section.en === 'Lodging and rent' && /^A private room at a decent inn/i.test(r.item.en) && r.bits.length === 1);
      return row ? {id:row.id, name:row.item, price:row.bits[0][0], ref:row.ref} : null;
    },

    // Names of entries mentioned in a piece of text (titles and aliases, either language), longest match first.
    mentioned(text, limit = 6) {
      const words = fold(text).replace(/['’]/g, '').replace(/[^\p{L}\p{N} ]/gu, ' ').split(/\s+/).filter(Boolean).slice(0, 400);
      const found = [];
      for (let i = 0; i < words.length && found.length < limit; i++) {
        for (let n = Math.min(longest, words.length - i); n >= 1; n--) {
          const id = nameIndex.get(words.slice(i, i + n).join(' '));
          if (id) { if (!found.includes(id)) found.push(id); i += n - 1; break; }
        }
      }
      return found;
    },

    sectionsOf,

    // Bounded retrieval: public passages only, each with its source pointer, never over budgetChars.
    async retrieve({ placeId, siteId = null, entryIds = [], priorityIds = [], text = '', language = 'en', budgetChars = 6000, rumorLimit = 2 }) {
      const lang = language === 'es' ? 'es' : 'en';
      const out = [];
      let used = 0;
      const seen = new Set();
      const take = (snippet, cap) => {
        if (seen.has(snippet.ref) || !snippet.text) return;
        const room = budgetChars - used - snippet.title.length - 8;
        if (room < 120) return;
        const body = snippet.text.length > Math.min(cap, room) ? snippet.text.slice(0, Math.min(cap, room) - 1).replace(/\s+\S*$/, '') + '…' : snippet.text;
        seen.add(snippet.ref);
        out.push({ ...snippet, text: body });
        used += body.length + snippet.title.length + 8;
      };
      // A birthday asked for goes first: the summary is cut from the end.
      const asksBirth = /\b(?:birthday|born|cumpleanos|naciste|nacio|birth sign|signo)\b/u.test(fold(text)), birthday = e => asksBirth && e.facts.find(f => /birthday/i.test(f.label.en));
      // "Ezra · Albatross · 11th" was read aloud as "the 11th of Albatross": the day and the month together, the sign apart.
      const told = f => { if (!/birthday/i.test(f.label.en)) return f.value[lang]; const m = /^([\p{L}]+) · ([\p{L} ]+?) · (\d+)(\w*)(.*)$/u.exec(f.value[lang]); return !m ? f.value[lang] : lang === 'es' ? `${m[3]} de ${m[1]} (signo: ${m[2]})${m[5]}` : `${m[1]} ${m[3]}${m[4]} (birth sign: ${m[2]})${m[5]}`; };
      const summaryOf = (e, kind = 'atlas') => ({ ref: `${e.id}#/summary`, entry: e.id, kind, title: e.title[lang], text: [...(birthday(e) ? [`${birthday(e).label[lang]}: ${told(birthday(e))}`] : []), e.summary[lang], ...e.facts.filter((f, i) => i < 6 && !(asksBirth && /^birthday/i.test(f.label.en))).map(f => `${f.label[lang]}: ${told(f)}`)].join(' · ') });
      const sectionOf = (e, s) => ({ ref: s.ref, entry: e.id, kind: 'atlas', title: `${e.title[lang]}: ${s.title[lang]}`, text: s.text[lang] });

      const place = entries.get(placeId);
      const words = [...new Set(fold(text).split(/[^\p{L}\p{N}]+/u).filter(w => w.length >= 4))].slice(0, 60);
      const overlap = s => { const t = foldedText(s, lang); let n = 0; for (const w of words) if (t.includes(w)) n++; return n; };
      const mentioned = text ? world.mentioned(text) : [];
      // Treat explicit topic requests as retrieval anchors, not as world facts or new discoveries.
      // Titles and aliases do not necessarily include every conversational synonym for an institution.
      // All expansions are IDs in the existing public projection; missing/stale entries are skipped.
      const query = fold(text);
      const hunterMention = /\b(?:hunters?|cazador(?:es|a|as)?)\b/u.test(query)
        || mentioned.some(id => ['hunters','the-ranking','hunter-companies','the-roll-of-companies','hunters-citadel'].includes(id));
      const rankTopic = /\b(?:ranks?|ranking|tally|rango(?:s)?|clasificacion|puesto(?:s)?|bronze|silver|gold|platinum|bronce|plata|oro|platino)\b/u.test(query);
      const companyTopic = /\b(?:compan(?:y|ies)|crew(?:s)?|compania(?:s)?|roll|registro|capitan(?:es)?|captain(?:s)?)\b/u.test(query);
      const hunterIds = hunterMention ? [
        ...(rankTopic ? (/\b(?:ranking|tally|clasificacion|leaderboard)\b/u.test(query) ? ['the-ranking','hunters'] : ['hunters','the-ranking']) : companyTopic ? ['hunter-companies','the-roll-of-companies','hunters'] : ['hunters']),
        ...(companyTopic && rankTopic ? ['hunter-companies','the-roll-of-companies'] : []),
      ] : [];
      const requested = [...new Set([...hunterIds, ...mentioned])].filter(id => entries.has(id) && id !== placeId);
      const wanted = [...new Set([...requested,placeId,...priorityIds,...entryIds])].filter(id => entries.has(id));
      const loaded = new Map(await Promise.all(wanted.map(async id => [id, await sectionsOf(id)])));
      const bestPassage = id => (loaded.get(id)||[])
        .filter(s=>!/^rumou?rs$|^rumores$/i.test(s.title[lang]||'')&&s.text[lang])
        .map((s,i)=>({s,score:overlap(s)*10+words.reduce((n,w)=>n+Number(fold(s.title[lang]).includes(w))*16,0)-i*.1}))
        .sort((a,b)=>b.score-a.score)[0];
      // Put the two strongest explicit topics in front of ambient place lore. Keep a targeted
      // passage first when it matches the question, and retain summaries as fallbacks.
      for (const id of requested.slice(0,2)) {
        const e=entries.get(id),best=bestPassage(id);
        if(best&&best.score>0)take({...sectionOf(e,best.s),query:true},480);
        take({...summaryOf(e),query:true},420);
      }
      // A named person or venue in the scene must not lose its lore to generic city descriptions.
      for(const id of [...new Set(priorityIds)].slice(0,4)){
        const e=entries.get(id);if(!e)continue;
        take(summaryOf(e),500);
        const best=(loaded.get(id)||[]).filter(s=>!/^rumou?rs$|^rumores$/i.test(s.title[lang]||'')&&s.text[lang]).map((s,i)=>({s,score:overlap(s)*10-i*.1})).sort((a,b)=>b.score-a.score)[0];
        if(best)take(sectionOf(e,best.s),400);
      }
      for (const id of requested.slice(2,4)) {
        const e=entries.get(id),best=bestPassage(id);
        if(best&&best.score>0)take({...sectionOf(e,best.s),query:true},420);
        take({...summaryOf(e),query:true},350);
      }
      if (place) {
        take({...summaryOf(place),ambient:1}, 900);
        const site = siteId ? world.siteOf(placeId, siteId) : null;
        const siteWord = site ? fold(textOf(site.name || site.label, lang)).replace(/^(the|el|la|los|las) /, '').split(' ')[0] : null;
        const ranked = (loaded.get(placeId) || []).map((s, i) => ({ s, score: overlap(s) * 10 + (siteWord && foldedText(s, lang).includes(siteWord) ? 3 : 0) - i * 0.1 }))
          .sort((a, b) => b.score - a.score).slice(0, 3);
        for (const { s } of ranked) take({...sectionOf(place, s),ambient:2,at:(loaded.get(placeId)||[]).indexOf(s)}, 900);
      }
      for (const id of [...entryIds, ...mentioned]) {
        const e = entries.get(id);
        if (!e) continue;
        take(summaryOf(e), 700);
        const best = (loaded.get(id) || []).map(s => ({ s, score: overlap(s) })).filter(x => x.score > 0).sort((a, b) => b.score - a.score)[0];
        if (best) take(sectionOf(e, best.s), 700);
      }
      if (place) {
        for (const id of place.related.slice(0, 4)) { const e = entries.get(id); if (e) take({...summaryOf(e),ambient:1}, 400); }
        const region = entries.get(regionOfPlace(placeId));
        if (region) take({...summaryOf(region),ambient:1}, 400);
        for (const r of (rumorsByEntry.get(placeId) || []).slice(0, rumorLimit)) take({ ref: r.ref, entry: placeId, kind: 'rumor', title: r.heardAt[lang], text: r.text[lang] }, 300);
      }
      return out;
    },
  };
  return world;
}
