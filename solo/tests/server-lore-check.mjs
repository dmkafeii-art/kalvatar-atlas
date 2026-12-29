// The public lore projection: allowlisted fields only, no Game Master material or sign of it, both languages,
// verified starts (Castia reported, not guessed), the calendar the Atlas shows, and a catalog that is current.
import { readFileSync, existsSync } from 'node:fs';
import vm from 'node:vm';
import { SOURCES, ALLOW } from '../data/build.mjs';
import { lore, catalog, makeCounter, secretLeaks } from './server-helpers.mjs';
import { halfTranslated } from '../../tools/world-data/check-helpers.mjs';
import { charterDate } from '../server/lib/calendar.mjs';

const root = new URL('../../', import.meta.url);
const counter = makeCounter();
const ok = counter.assert;
const L = lore(), C = catalog();
const raw = JSON.parse(readFileSync(new URL('entries.json', root), 'utf8'));
const rawEs = JSON.parse(readFileSync(new URL('entries_es.json', root), 'utf8'));
const text = JSON.stringify(L);

// Sources: only published Atlas files and the structured world data. No campaign or server files.
ok(SOURCES.every(f => !/campaign|server\/|table-of-twelve|\.dev\.vars|\.env/i.test(f)), 'sources exclude campaign and server files');
ok(L.sources.map(s => s.file).join() === SOURCES.join(), 'projection lists its sources');

// Allowlist: every projected entry has exactly the allowed shape.
const ENTRY_KEYS = ['id', 'category', 'region', 'title', 'subtitle', 'summary', 'aliases', 'related', 'facts', 'sections', 'images'].sort().join();
ok(L.entries.length === raw.length, 'every public entry projected');
for (const e of L.entries) {
  ok(Object.keys(e).filter(k=>k!=='socialStats').sort().join() === ENTRY_KEYS, `entry keys ${e.id}`);
  if(e.socialStats) ok(['folk','outlaws'].includes(e.category)&&Object.keys(e.socialStats).every(k=>['charisma','strength'].includes(k))&&Object.values(e.socialStats).every(v=>Number.isInteger(v)&&v>=1&&v<=30), 'only public social abilities '+e.id);
  for (const s of e.sections) ok(Object.keys(s).every(k => ['ref', 'title', 'text', 'table'].includes(k)), `section keys ${e.id}`);
  for (const img of e.images) ok(Object.keys(img).every(k => [...ALLOW.image, 'review'].includes(k)) && existsSync(new URL(img.src, root)), `image ${e.id} ${img.src}`);
}

// No Game Master material, and no trace that there is any: no secret field, no GM section or title, no placeholder.
let keys = new Set();
JSON.stringify(L, (k, v) => { keys.add(k); return v; });
ok(!keys.has('secret') && !keys.has('dossier') && !keys.has('epigraph') && !keys.has('translations'), 'no private or unlisted keys anywhere');
ok(!/Game Master’s secrets|Game Master's secrets|Secretos del (Máster|Master|DJ)/i.test(text), 'no GM section titles');
let publicSections = 0, gmSections = 0;
for (const e of raw) for (const [i, s] of e.sections.entries()) {
  const priv = 'secret' in s || /^Game Master/i.test(s.title) || 'secret' in (rawEs[e.id]?.sections?.[i] || {});
  if (priv) { gmSections++; ok(!L.entries.find(x => x.id === e.id).sections.some(p => p.ref === `${e.id}#/sections/${i}`), `GM section ${e.id}/${i} absent`); } else publicSections++;
}
ok(L.entries.reduce((n, e) => n + e.sections.length, 0) === publicSections, 'public sections kept one for one, nothing added in place of GM sections');
ok(gmSections > 150, `the Atlas has GM sections to exclude (${gmSections})`);
const leaks = secretLeaks(L);
ok(leaks.compared > 150 && leaks.leaks.length === 0, `no eight-word run of any GM secret in the projection (${leaks.leaks.slice(0, 2).join(' / ')})`);
ok(secretLeaks(C).leaks.length === 0, 'no GM secret in the catalog');

// Both languages.
const half = halfTranslated({ entries: L.entries.map(e => ({ title: e.title, summary: e.summary, facts: e.facts, sections: e.sections.map(s => ({ title: s.title })) })), rumors: L.rumors, starts: L.starts, occupations: L.occupations, calendar: L.calendar.months });
ok(half.length === 0, `every bilingual value has both languages (${half.slice(0, 2).join(' / ')})`);
ok(L.entries.find(e => e.id === 'goldwind').title.es === 'Ventoro', 'Goldwind is Ventoro in Spanish');

// Rumours stay rumours.
ok(L.rumors.length > 300 && L.rumors.every(r => r.status === 'rumor'), 'every rumour carries status rumor');
ok(Object.values(L.encounterTables).every(t => (t.rumors || []).every(r => r.status === 'rumor') && Object.values(t).flat().every(r => r.kind !== 'procedural' || r.status === 'suggestion')), 'table rows keep their status');

// Starts: verified Atlas settlements; Castia reported with its sources and blocked.
const ids = new Set(raw.map(e => e.id));
const playable = L.starts.filter(s => s.status !== 'blocked');
ok(playable.length >= 20 && playable.every(s => ids.has(s.entry) && raw.find(e => e.id === s.entry).category === 'place' && s.port), 'every open start is a published port');
ok(L.starts.find(s => s.id === 'goldwind').status === 'alpha', 'Goldwind is the alpha start');
for (const id of ['duskmire-haven', 'ironport', 'kaskan']) ok(L.starts.find(s => s.id === id).status === 'prototype', `${id} matches the vertical slice`);
ok(raw.find(e => e.id === 'ironport').title === 'Slatemouth', 'ironport is Slatemouth');
const castia = L.starts.find(s => s.id === 'castia');
ok(castia.status === 'blocked' && castia.entry === null && !ids.has('castia'), 'Castia has no entry and is blocked');
ok(castia.verified.length >= 3 && castia.verified.every(v => /Castia/.test(v.text.en) && /Castia/.test(v.text.es)), 'Castia findings quote the Atlas in both languages');
ok(L.starts.every(s => !('x' in s) && !('y' in s) && !('coordinates' in s)), 'no coordinates invented for starts');
ok(C.starts.length === L.starts.length && C.worldVersion === L.worldVersion, 'catalog carries the starts');
ok(C.peoples.filter(p => p.playable).length === 30, 'thirty playable peoples');

// The committed catalog is current.
const committed = readFileSync(new URL('solo/data/catalog.public.json', root), 'utf8');
ok(committed === JSON.stringify(C, null, 1) + '\n', 'solo/data/catalog.public.json is up to date (run node solo/data/build.mjs)');

// Economy and travel are copied, not made up.
ok(L.economy.priceList.every(r => /^pl-\d+-\d+$/.test(r.id) && /^price-list#\/sections\/\d+\/table\/rows\/\d+$/.test(r.ref)), 'price list rows keep their sources');
const gd = L.travel.legs.find(l => l.from === 'goldwind' && l.to === 'duskmire-haven');
ok(gd && gd.days === 1, 'Goldwind to Duskmire Haven is one day in the passage tool');

// The calendar: the game's "today" is the Atlas's own (pack2.js charterDate) for every day of two years.
const pack = readFileSync(new URL('pack2.js', root), 'utf8');
const fn = pack.match(/function charterDate\(.*?return \{ordinal[^}]*\}\}/s)[0];
const atlasCharter = vm.runInNewContext(`(${fn})`, { Intl, Date, Object, Number, Math });
for (const year of [2026, 2028]) for (let d = 0; d < 366; d++) {
  const date = new Date(Date.UTC(year, 0, 1, 17) + d * 86400000);
  if (date.getUTCFullYear() !== year) continue;
  const a = atlasCharter(date), b = charterDate(date);
  ok(a.ordinal === b.ordinal && a.month === b.month && a.day === b.day && a.cycle === b.cycle, `charter date ${date.toISOString().slice(0, 10)}`);
}
const today = charterDate(new Date('2026-12-14T20:00:00-05:00'));
ok(today.month === 9 && today.day === 24 && today.ordinal === 348, '2026-12-14 is Okram 24th, 175 EC');

console.log(`${counter.count} lore assertions passed (${L.entries.length} entries, ${publicSections} public sections, ${gmSections} GM sections excluded, ${leaks.compared} secret passages compared)`);
