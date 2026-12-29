// Public lore projection for Kalvatar: Tales of the Isles (solo RPG).
//
// This is the only door between the Atlas and the solo game. The narrator, the engine and the player
// interface read what this file builds, never entries.json. It copies an explicit allowlist of public
// fields from the published Atlas files and the structured world data in data/, and drops:
//   - every section with a `secret` field or a "Game Master…" title (in either language), with no
//     placeholder, count or flag left behind (no secret-presence indicators);
//   - dossier, epigraph, translation status and any other field not on the allowlist;
//   - campaign files (data/table-of-twelve-public.json, campaign-*.mjs) and anything under server/.
// Nothing here is new canon. Starts and statuses are build metadata, not lore.
//
//   node solo/data/build.mjs            writes .solo-build/lore.public.json and solo/data/catalog.public.json
//   node solo/data/build.mjs --check    fails if solo/data/catalog.public.json is out of date
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync, mkdirSync, rmSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const ROOT = new URL('../../', import.meta.url);
const readText = file => readFileSync(new URL(file, ROOT), 'utf8');
const readJSON = file => JSON.parse(readText(file));

// Every source file the projection reads. Nothing else is opened.
export const SOURCES = Object.freeze([
  'entries.json', 'entries_es.json', 'rumors.json', 'rumors_es.json', 'calendar.json', 'calendar_es.json',
  'adventurers.json', 'statblocks.json', 'data/places.json', 'data/economy.json', 'data/bestiary.json', 'data/houses.json',
  'data/adventure-tables.json', 'audits/visual-art-inventory.json', 'frontier-map.js',
]);

export const SCHEMA = 'kalvatar-solo-lore/1';
export const CATALOG_SCHEMA = 'kalvatar-solo-catalog/1';

// Allowlists. A field that is not named here never reaches the projection.
export const ALLOW = Object.freeze({
  entry: ['id', 'category', 'region', 'title', 'subtitle', 'summary', 'aliases', 'related', 'facts', 'socialStats', 'sections', 'illustration', 'gallery'],
  section: ['title', 'paragraphs', 'list', 'table'],
  table: ['caption', 'headers', 'rows'],
  image: ['src', 'thumb', 'full', 'width', 'height', 'alt', 'caption'],
});

const GM_TITLE = /^(Game Master|Secretos del (Máster|Master|DJ|Director))/i;
export const isPrivateSection = (en, es) => !en || 'secret' in en || (es && 'secret' in es) || GM_TITLE.test(en.title || '') || GM_TITLE.test(es?.title || '');

// Plain text: Spanish glosses [[español|English]] keep the Spanish, markdown emphasis goes.
export const plain = value => String(value ?? '')
  .replace(/\[\[([^|\]]+)\|[^\]]*\]\]/g, '$1')
  .replace(/\*\*|\*/g, '')
  .replace(/\s+/g, ' ')
  .trim();
const pair = (en, es) => ({ en: plain(en), es: plain(es ?? en) });

export const REGIONS = Object.freeze({
  'Northern Frontier': 'northern-frontier', 'Central Heartland': 'heartland', 'Heartland': 'heartland',
  'Southern Wilds': 'southern-wilds', 'Icy Expanse': 'icy-expanse', 'The Sea': 'the-sea', 'Below': 'below',
  'Beyond the Veil': 'beyond-the-veil', 'The Sealed Waters': 'sealed-waters', 'All regions': 'anywhere',
  'Coral Kingdoms': 'coral-kingdoms',
});
const regionKey = name => REGIONS[name] || 'anywhere';

// Starts that have more than a verified settlement behind them. Everything else is a candidate.
// Status is build metadata for the game, not a statement about the world.
const START_STATUS = Object.freeze({
  goldwind: { status: 'alpha', note: 'First complete end-to-end path (Alpha 01).' },
  'duskmire-haven': { status: 'prototype', note: "Scripted in Nova's vertical slice." },
  ironport: { status: 'prototype', note: "Scripted in Nova's vertical slice. The entry's title is Slatemouth." },
  kaskan: { status: 'prototype', note: "Scripted in Nova's vertical slice." },
});

function sha256(text) { return createHash('sha256').update(text).digest('hex'); }

function projectImage(img, review) {
  if (!img || typeof img.src !== 'string' || !img.src.startsWith('assets/')) return null;
  const out = {};
  for (const k of ALLOW.image) if (img[k] != null) out[k] = typeof img[k] === 'string' ? plain(img[k]) : img[k];
  out.review = review || 'U';
  return out;
}

function projectTable(en, es) {
  if (!en) return null;
  return {
    caption: pair(en.caption, es?.caption),
    headers: (en.headers || []).map((h, i) => pair(h, es?.headers?.[i])),
    rows: (en.rows || []).map((row, r) => row.map((cell, c) => pair(cell, es?.rows?.[r]?.[c]))),
  };
}

function projectEntry(en, es, review) {
  const sections = [];
  en.sections.forEach((s, i) => {
    const t = es?.sections?.[i];
    if (isPrivateSection(s, t)) return;
    const textEn = [...(s.paragraphs || []), ...(s.list || []).map(x => '- ' + x)].map(plain).join('\n');
    const textEs = [...(t?.paragraphs || []), ...(t?.list || []).map(x => '- ' + x)].map(plain).join('\n');
    const out = { ref: `${en.id}#/sections/${i}`, title: pair(s.title, t?.title), text: { en: textEn, es: textEs || textEn } };
    const table = projectTable(s.table, t?.table);
    if (table) {
      out.table = table;
      // Give the narrator public table facts as well as prose, without exposing raw entries.
      for(const lang of ['en','es']){
        const rows=table.rows.map(row=>row.map((cell,i)=>[table.headers[i]?.[lang],cell[lang]].filter(Boolean).join(': ')).join(' · '));
        out.text[lang]=[out.text[lang],table.caption[lang],...rows].filter(Boolean).join('\n');
      }
    }
    sections.push(out);
  });
  const images = [projectImage(en.illustration, review), ...(en.gallery || []).map(g => projectImage(g, review))].filter(Boolean);
  return {
    id: en.id,
    category: en.category,
    region: regionKey(en.region),
    title: pair(en.title, es?.title),
    subtitle: pair(en.subtitle, es?.subtitle),
    summary: pair(en.summary, es?.summary),
    aliases: { en: (en.aliases || []).map(plain), es: (es?.aliases || []).map(plain) },
    related: (en.related || []).filter(x => typeof x === 'string'),
    facts: (en.facts || []).map((f, i) => ({ label: pair(f[0], es?.facts?.[i]?.[0]), value: pair(f[1], es?.facts?.[i]?.[1]), ref: `${en.id}#/facts/${i}` })),
    sections,
    images,
  };
}

const translate = (dict, s) => dict?.[s] ?? s;

export function buildProjection() {
  const raw = Object.fromEntries(SOURCES.map(f => [f, readText(f)]));
  const J = f => JSON.parse(raw[f]);
  const entriesEn = J('entries.json'), entriesEs = J('entries_es.json');
  const adventurers = J('adventurers.json'), places = J('data/places.json'), economy = J('data/economy.json');
  const bestiary = J('data/bestiary.json'), houses = J('data/houses.json'), tables = J('data/adventure-tables.json');
  const audit = J('audits/visual-art-inventory.json');
  const reviewOf = Object.fromEntries((audit.rows || []).map(r => [r.id, r.review]));
  // District names of chart sites (the Atlas's own chart data), read the same way tools/world-data/places.mjs does.
  const charts = (() => { const ctx = { window: {}, console, document: {} }; vm.createContext(ctx); vm.runInContext(raw['frontier-map.js'], ctx); return ctx.window.AtlasCharts?.charts || {}; })();
  const districtOf = new Map(Object.values(charts).flatMap(c => (c.sites || []).filter(x => Array.isArray(x.district)).map(x => [x.id, pair(x.district[0], x.district[1])])));
  const ids = new Set(entriesEn.map(e => e.id));

  // Only two public ability scores from an exact named folk/outlaw statblock.
  // Never expose the block's notes, combat abilities or a ship/creature's scores as a person's.
  const statblocks = J('statblocks.json');
  const entries = entriesEn.map(e => {
    const entry = projectEntry(e, entriesEs[e.id], reviewOf[e.id]);
    if (!['folk','outlaws'].includes(e.category)) return entry;
    const blocks = (statblocks[e.id] || []).filter(b => b.name === e.title && Array.isArray(b.abilities));
    if (blocks.length !== 1) return entry;
    const socialStats = {};
    for (const [ability,key] of [['CHA','charisma'],['STR','strength']]) {
      const row = blocks[0].abilities.find(a => a[0] === ability);
      const score = Number(row?.[1]);
      if (Number.isInteger(score) && score >= 1 && score <= 30) socialStats[key] = score;
    }
    return Object.keys(socialStats).length ? {...entry,socialStats} : entry;
  });
  const byId = Object.fromEntries(entries.map(e => [e.id, e]));
  const byCategory = c => entries.filter(e => e.category === c);
  const brief = e => ({ id: e.id, region: e.region, name: e.title, summary: e.summary, image: e.images[0] || null });

  // Rumours stay rumours: every one carries status 'rumor' and is never merged into facts.
  const rumorsEn = J('rumors.json'), rumorsEs = Object.fromEntries(J('rumors_es.json').map(r => [r.id, r]));
  const rumors = rumorsEn.map(r => ({
    id: r.id, status: 'rumor', region: regionKey(r.region), entries: (r.entries || []).filter(x => ids.has(x)),
    text: pair(r.text, rumorsEs[r.id]?.text), heardAt: pair(r.heardAt, rumorsEs[r.id]?.heardAt), ref: `rumors.json#${r.id}`,
  }));

  // Places, routes, hazards: copied from data/places.json, already built from public text.
  const placeList = places.places.map(p => ({
    id: p.id, name: p.name, region: p.region?.id || regionKey(p.region?.en), port: p.port ? p.port.kind : null,
    sites: (p.chart || []).filter(c => c.grid === 'goldwind' || c.chart === p.id).map(c => ({ id: c.site, kind: c.kind, name: districtOf.get(c.site) || null, label: c.label })),
    facts: Object.values(p.facts || {}).map(f => ({ label: f.label, value: f.value, ref: f.ref })),
  }));
  const travel = {
    legs: places.network.legs.map(l => ({ from: l.from, to: l.to, days: l.days, main: !!l.main, stops: l.stops.map(s => ({ id: s.id, day: s.day, entry: s.entry, name: s.name })), source: l.source })),
    ways: places.network.ways.map(w => ({ id: w.id, name: w.name, note: w.note, entry: w.entry })),
    modes: places.network.modes.map(m => ({ id: m.id, name: m.name, bitsPerDay: m.bitsPerDay, timeFactor: m.timeFactor, note: m.note, source: m.source })),
    routes: places.routes.map(r => ({ id: r.id, from: r.from, to: r.to, fromEntry: r.fromEntry, toEntry: r.toEntry, mode: r.mode, days: r.days ?? null, returnDays: r.returnDays ?? null, status: r.status, refs: r.refs, text: r.text })),
    rules: places.rules,
    hazards: places.hazards,
    iceFactor: places.network.iceFactor ?? null,
    iceFactorAppliesTo: 'cabin',
  };

  // Economy: coins and the Price List, in Bits. Item ids are stable pointers into the Price List.
  const itemId = ref => { const m = ref.match(/^price-list#\/sections\/(\d+)\/table\/rows\/(\d+)$/); return m ? `pl-${m[1]}-${m[2]}` : null; };
  const priceList = economy.priceList.map(r => ({
    id: itemId(r.ref), section: r.section, item: r.item, price: r.price, bits: r.bits, ref: r.ref,
  })).filter(r => r.id);
  const pay = (economy.pay || []).map(p => ({ entry: p.entry, period: p.period, text: p.text, bits: p.bits, ref: p.ref, kind: p.kind }));

  // Peoples: the playable list of the Adventurers tools, joined to their public entries.
  const playable = new Set(adventurers.peoples.map(p => p.id));
  const peoples = byCategory('people').map(e => ({
    ...brief(e), playable: playable.has(e.id),
    tagline: (() => { const p = adventurers.peoples.find(x => x.id === e.id); return p ? pair(p.tagline, translate(adventurers.es, p.tagline)) : null; })(),
  }));
  const homelands = Object.entries(adventurers.homelands).map(([id, h]) => ({ id, entry: ids.has(h.entry) ? h.entry : null, name: pair(h.name, translate(adventurers.es, h.name)), region: h.region }));
  const demographics = adventurers.folk?.npc?.weights || {};

  // Occupations with Atlas pay (the Downtime table) and every pay mention in the economy audit.
  const occupations = adventurers.downtime.work.map((row, i) => ({
    id: `work-${i}`, name: pair(row[0], translate(adventurers.es, row[0])), pay: pair(row[1], translate(adventurers.es, row[1])),
    saves: pair(row[2], translate(adventurers.es, row[2])), ref: `adventurers.json#downtime.work/${i}`,
  }));

  const factions = [...byCategory('power'), ...byCategory('houses')].map(e => {
    const h = houses.houses.find(x => x.id === e.id);
    return {
      ...brief(e), category: e.category, houseType: h?.type || null,
      seat: h?.facts?.seat?.value || null, allies: h?.facts?.allies?.value || null, rivals: h?.facts?.rivals?.value || null,
    };
  });

  const religions = byCategory('gods').map(e => ({ ...brief(e), facts: e.facts.filter(f => /Domain|Symbol|Worship|Alignment|Keeps|Feast|Day/i.test(f.label.en)) }));

  // NPC identities: public folk, outlaws and the named members of the houses (public passages only).
  const npcs = [
    ...[...byCategory('folk'), ...byCategory('outlaws')].map(e => ({ ...brief(e), entry: e.id, category: e.category, facts: e.facts })),
    ...houses.houses.flatMap(h => h.members.filter(m => !m.entry).map(m => ({
      id: m.id, entry: null, house: h.id, region: h.region?.id || 'anywhere', name: m.name, title: m.title || null,
      roles: m.roles, deceased: !!m.deceased, status: m.status, refs: m.refs,
    }))),
  ];

  const creatures = bestiary.creatures.map(c => ({
    id: c.id, name: c.name, region: c.region?.id || 'anywhere', kind: c.kind?.label || null,
    habitat: { places: c.habitat?.places || [], regions: c.habitat?.regions || [] }, sizes: c.sizes, types: c.types, cr: c.cr,
    mount: (c.mount || []).length > 0, draught: (c.draught || []).length > 0, image: byId[c.id]?.images?.[0] || null,
  }));

  const encounterTables = Object.fromEntries(Object.entries(tables.tables).map(([region, set]) => [region,
    Object.fromEntries(Object.entries(set).map(([name, rows]) => [name, rows.map(r => ({ kind: r.kind, status: r.kind === 'procedural' ? 'suggestion' : (name === 'rumors' ? 'rumor' : 'atlas'), text: r.text, teller: r.teller || null, entry: r.entry || null, ref: r.ref || r.id || null }))]))]));

  // The tavern generator, as talk of the common room. Suggestions, like the other procedural rows.
  const tavern = adventurers.folk?.tavern || {}, roomLine = (set, i, region, en, es) => ({ kind: 'procedural', status: 'suggestion', text: pair(en, es), teller: null, entry: null, ref: `adventurers.json#folk.tavern.${set}/${region || 'any'}/${i}` });
  for (const [key, region] of [['northern-frontier', 'northern-frontier'], ['central-heartland', 'heartland'], ['southern-wilds', 'southern-wilds'], ['icy-expanse', 'icy-expanse']]) if (encounterTables[region]) encounterTables[region].inn = ['', key].flatMap(k => [
    ...(tavern.tonight?.[k] || []).map((r, i) => roomLine('tonight', i, k, 'Tonight in the common room: ' + r[0], 'Esta noche en el salón: ' + r[1])),
    ...(tavern.crowd?.[k] || []).map((r, i) => roomLine('crowd', i, k, 'At the next tables: ' + r[0], 'En las mesas vecinas: ' + r[1])),
    ...((k ? tavern.rules_region?.[k] : tavern.rules) || []).map((r, i) => roomLine('rules', i, k, 'A rule of the house on the wall: ' + r[0], 'Una regla de la casa en la pared: ' + r[1])),
  ]);

  const cal = J('calendar.json'), calEs = J('calendar_es.json');
  const bells = byId['bells-and-watches'];
  const calendar = {
    year: cal.year,
    months: cal.months.map((m, i) => ({ index: i, name: m.name, epithet: pair(m.epithet, calEs.months?.[i]?.epithet), season: pair(m.season, calEs.months?.[i]?.season), keeps: pair(m.keeps, calEs.months?.[i]?.keeps) })),
    monthLength: 36, stillDays: { count: cal.still_days.count, keeps: pair(cal.still_days.keeps, calEs.still_days?.keeps) },
    cycle: cal.cycle.map((d, i) => ({ index: i, day: pair(d.day, calEs.cycle?.[i]?.day), for: pair(d.for, calEs.cycle?.[i]?.for) })),
    fixedFeasts: cal.fixed_feasts.map((f, i) => ({ month: f.month, day: f.day, feast: pair(f.feast, calEs.fixed_feasts?.[i]?.feast), keeper: f.keeper })),
    siteRule: { today: pair(cal.site_rule.today, calEs.site_rule?.today), cycleEpoch: pair(cal.site_rule.cycle_epoch, calEs.site_rule?.cycle_epoch) },
    bells: bells ? { entry: 'bells-and-watches', facts: bells.facts } : null,
  };

  // Starts: every port the Atlas documents is a verified settlement. Castia is reported, never guessed.
  const starts = placeList.filter(p => p.port && ids.has(p.id)).map(p => ({
    id: p.id, entry: p.id, name: p.name, region: p.region, port: p.port, sites: p.sites,
    image: byId[p.id]?.images?.[0] || null,
    status: START_STATUS[p.id]?.status || 'candidate',
    note: START_STATUS[p.id]?.note || (p.port === 'hidden' ? 'Hidden harbor: suits outlaw or smuggler openings.' : 'Verified Atlas settlement; opening scene not yet written.'),
  }));
  const castiaRoute = travel.routes.find(r => r.to === 'castia');
  const paragraphAbout = (id, pattern) => {
    const e = entriesEn.find(x => x.id === id), t = entriesEs[id];
    for (const [i, s] of (e?.sections || []).entries()) {
      if (isPrivateSection(s, t?.sections?.[i])) continue;
      const k = (s.paragraphs || []).findIndex(p => pattern.test(p));
      if (k >= 0 && t?.sections?.[i]?.paragraphs?.[k]) return { text: pair(s.paragraphs[k], t.sections[i].paragraphs[k]), ref: `${id}#/sections/${i}/paragraphs/${k}` };
    }
    return null;
  };
  const factAbout = (id, pattern) => {
    const e = byId[id];
    const f = e?.facts.find(x => pattern.test(x.value.en));
    return f ? { text: { en: `${f.label.en}: ${f.value.en}`, es: `${f.label.es}: ${f.value.es}` }, ref: f.ref } : null;
  };
  const castia = {
    id: 'castia', entry: null, status: 'blocked', name: { en: 'Castia', es: 'Castia' },
    verified: [
      paragraphAbout('exodus-and-the-landing', /Castia, the port city/),
      factAbout('long-war', /Castia/),
      castiaRoute ? { text: castiaRoute.text, ref: castiaRoute.refs[0], route: castiaRoute.id, days: castiaRoute.days, returnDays: castiaRoute.returnDays } : null,
    ].filter(Boolean),
    missing: ['An Atlas entry for Castia (no entry id exists)', 'Named settlements on the coast of Castia facing Kalvatar', 'Coordinates or chart position', 'Approved illustration'],
    note: 'Castia appears only inside other entries: the Free Cities’ port city on Assios, an Alliance port, the end of the Crown Route from Bastion and Ironfort. A Castia start needs Kafeii to publish the place first.',
  };

  const sourceHashes = SOURCES.map(f => ({ file: f, sha256: sha256(raw[f]) }));
  const worldVersion = 'w-' + sha256(JSON.stringify(sourceHashes)).slice(0, 12);

  const lore = {
    schema: SCHEMA, worldVersion, sources: sourceHashes,
    policy: {
      public: 'Built from the published Atlas files and data/ only, through explicit field allowlists.',
      excluded: ['Game Master sections and their titles', 'secret fields', 'dossier, epigraph, translation status', 'campaign records and campaign files', 'server/ and private storage'],
      allow: ALLOW,
    },
    regions: Object.fromEntries(Object.entries(REGIONS).map(([name, id]) => [id, { name, entry: ids.has(id) ? id : null }])),
    entries, rumors, places: placeList, travel, economy: { coins: economy.coins, priceList, pay },
    peoples, homelands, demographics, occupations, factions, religions, npcs, creatures, encounterTables, calendar,
    starts: [...starts, castia],
  };

  // The catalog is the small slice a character creator and start screen need. It is committed so the
  // static prototype can read it from GitHub Pages without the server.
  const catalog = {
    schema: CATALOG_SCHEMA, worldVersion, about: 'Public options for character creation and starts, built by solo/data/build.mjs. Not canon; statuses are build metadata.',
    starts: lore.starts,
    peoples: peoples.map(p => ({ id: p.id, name: p.name, playable: p.playable, region: p.region, tagline: p.tagline, image: p.image })),
    homelands,
    faiths: religions.map(r => ({ id: r.id, name: r.name, region: r.region })),
    factions: factions.map(f => ({ id: f.id, name: f.name, category: f.category, region: f.region })),
    occupations,
    coins: [{ id: 'bit', bits: 1 }, { id: 'tide', bits: 10 }, { id: 'anchor', bits: 100 }, { id: 'orsal', bits: 1000 }],
    calendar: { year: calendar.year, months: calendar.months.map(m => ({ index: m.index, name: m.name, season: m.season })), cycle: calendar.cycle.map(c => c.day), siteRule: calendar.siteRule },
  };
  return { lore, catalog };
}

const stable = value => JSON.stringify(value, null, 1) + '\n';

export const INDEX_SCHEMA = 'kalvatar-solo-lore-index/1';

// What the Worker carries. The bundle holds a light index (titles, summaries, facts, section titles and refs,
// places, passages and fares, prices, rumours, starts); the section text of each entry is a separate passage file
// served privately from the Worker's static assets and fetched only when a scene needs it. Same public data,
// split so the Worker stays small and quick to start (Cloudflare Free plan: 3 MB, 10 ms of CPU per request).
export const compactTables = tables => Object.fromEntries(Object.entries(tables || {}).map(([region, sets]) => [region, Object.fromEntries(Object.entries(sets).filter(([set]) => set !== 'rumors').map(([set, rows]) => [set,
  rows.filter(r => r.ref && r.text?.en).map(r => ({ id: r.ref, kind: r.kind, text: r.text, ...(r.entry ? { entry: r.entry } : {}) }))]))]));
export function buildRuntime(lore) {
  const index = {
    schema: INDEX_SCHEMA, worldVersion: lore.worldVersion, regions: lore.regions,
    entries: lore.entries.map(e => ({
      id: e.id, category: e.category, region: e.region, title: e.title, subtitle: e.subtitle, summary: e.summary,
      aliases: e.aliases, related: e.related, facts: e.facts, ...(e.socialStats?{socialStats:e.socialStats}:{}), sections: e.sections.map(s => ({ ref: s.ref, title: s.title })),
    })),
    rumors: lore.rumors, places: lore.places, travel: lore.travel, economy: { priceList: lore.economy.priceList },
    peoples: lore.peoples.map(p => ({ id: p.id, name: p.name, playable: p.playable, region: p.region })),
    demographics: lore.demographics || {},
    homelands: lore.homelands, factions: lore.factions.map(f => ({ id: f.id, name: f.name, category: f.category, region: f.region })),
    starts: lore.starts,
    // Feasts with a fixed date, for days let go by (downtime.mjs).
    calendar: { months: lore.calendar.months.map(m => ({ name: m.name })), fixedFeasts: lore.calendar.fixedFeasts.map(f => ({ month: f.month, day: f.day, feast: f.feast })) },
    // The Adventurers tables the narrator may draw from. Rumours already travel above.
    tables: compactTables(lore.encounterTables),
  };
  const passages = lore.entries.map(e => ({ id: e.id, worldVersion: lore.worldVersion, sections: e.sections.map(s => ({ ref: s.ref, title: s.title, text: s.text })) }));
  return { index, passages };
}

// Writes every build output under .solo-build/ and the committed catalog.
export function writeBuild() {
  const { lore, catalog } = buildProjection();
  const { index, passages } = buildRuntime(lore);
  const dir = new URL('.solo-build/', ROOT);
  mkdirSync(dir, { recursive: true });
  writeFileSync(new URL('lore.public.json', dir), JSON.stringify(lore));
  writeFileSync(new URL('lore.index.json', dir), JSON.stringify(index));
  const passageDir = new URL(`passages/${lore.worldVersion}/`, dir);
  rmSync(new URL('passages/', dir), { recursive: true, force: true });
  mkdirSync(passageDir, { recursive: true });
  for (const p of passages) writeFileSync(new URL(`${p.id}.json`, passageDir), JSON.stringify(p));
  writeFileSync(new URL('solo/data/catalog.public.json', ROOT), stable(catalog));
  return { lore, catalog, index, passages };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const catalogFile = new URL('solo/data/catalog.public.json', ROOT);
  if (process.argv.includes('--check')) {
    const { catalog } = buildProjection();
    const current = (() => { try { return readFileSync(catalogFile, 'utf8'); } catch { return ''; } })();
    if (current !== stable(catalog)) { console.error('solo/data/catalog.public.json is out of date: run node solo/data/build.mjs'); process.exit(1); }
    console.log('catalog up to date', catalog.worldVersion);
  } else {
    const { lore, index, passages } = writeBuild();
    const mb = v => (JSON.stringify(v).length / 1e6).toFixed(2);
    console.log(`lore ${lore.worldVersion}: ${lore.entries.length} entries, ${lore.rumors.length} rumours, ${lore.starts.length} starts; full ${mb(lore)} MB, Worker index ${mb(index)} MB, ${passages.length} passage files ${mb(passages)} MB → .solo-build/`);
  }
}
