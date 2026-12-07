// Search check for the Living Atlas. Run from the repository root: node tests/search-check.mjs
// Loads search.js and the entries (no browser needed) and checks that every title finds its
// own entry first, in English and Spanish, plus a set of typos, other-language names and
// compound names. Exit code 1 means something needs fixing before you push.
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const read = file => readFileSync(new URL('../' + file, import.meta.url), 'utf8');
const ctx = { window: {}, console };
vm.runInNewContext(read('search.js'), ctx);
const S = ctx.window.AtlasSearch;
const raw = JSON.parse(read('entries.json'));
const es = JSON.parse(read('entries_es.json'));

// Same fields app.js puts in searchText (category and creature labels left out).
const text = e => [e.title, e.summary, e.subtitle, e.region, ...(e.aliases || []), ...e.sections.flatMap(s => [s.title, ...(s.paragraphs || []), ...(s.list || []), ...(s.table ? [s.table.caption, ...s.table.headers, ...s.table.rows.flat()] : [])]), ...(e.facts || []).flat()].join(' ');
function entriesFor(lang) {
  const list = raw.map(e => {
    const t = lang === 'es' ? es[e.id] : null;
    const fields = Object.fromEntries(Object.entries(t || {}).filter(([, v]) => v !== null && v !== undefined && v !== ''));
    return { ...e, ...fields, id: e.id, region: e.region, aliases: [...new Set([e.title, ...(e.aliases || []), ...(t?.aliases || [])])] };
  });
  for (const e of list) e.searchText = S.fold(text(e));
  S.index(list, { extraNames: e => lang === 'en' ? [es[e.id]?.title, ...(es[e.id]?.aliases || [])].filter(Boolean) : [] });
  return list;
}

let failures = 0;
const check = (ok, message) => { console.log((ok ? 'PASS  ' : 'FAIL  ') + message); if (!ok) failures++; };
const rank = (list, q, id) => { const i = S.search(list, q).findIndex(r => r.entry.id === id); return i < 0 ? Infinity : i + 1; };

const cases = {
  en: [
    ['goldwnd', 'goldwind', 1], ['krytsa', 'krysta', 1], ['heath newt', 'hearth-newt', 1], ['lampet harbor', 'lampet', 1],
    ["inkers' circle", 'inkers-circle', 1], ['the two mons and the tides', 'two-moons-and-the-tides', 1],
    ['catkin', 'cat-kin', 1], ['half orcs', 'orcs', 1], ['La Marea Rey', 'king-tide', 3], ['gente de marfil', 'ivory-kin', 3]
  ],
  es: [
    ['goldwnd', 'goldwind', 1], ['marea rey', 'king-tide', 1], ['King Tide', 'king-tide', 3], ['gente de maril', 'ivory-kin', 1],
    ['las dos lunas', 'two-moons-and-the-tides', 1], ['marea réy', 'king-tide', 1]
  ]
};

for (const lang of ['en', 'es']) {
  const list = entriesFor(lang);
  const counts = {}; for (const e of list) counts[S.fold(e.title)] = (counts[S.fold(e.title)] || 0) + 1;
  const misses = list.filter(e => counts[S.fold(e.title)] === 1 && rank(list, e.title, e.id) !== 1);
  check(!misses.length, `${lang}: every title finds its own entry first` + (misses.length ? ': ' + misses.slice(0, 8).map(e => e.title).join(', ') : ''));
  for (const [q, id, top] of cases[lang]) { const r = rank(list, q, id); check(r <= top, `${lang}: "${q}" finds ${id} (rank ${r === Infinity ? 'none' : r}, needs ${top} or better)`); }
  const t0 = performance.now(), queries = ['g', 'gold', 'goldwind', 'goldwnd', 'salt', 'tide', 'moons and', 'krytsa', 'house of', 'the'];
  for (const q of queries) S.search(list, q);
  const ms = (performance.now() - t0) / queries.length;
  check(ms < 25, `${lang}: ${ms.toFixed(1)} ms per query on average (first typo builds the word list)`);
}

console.log(failures ? `\n${failures} check(s) failed.` : '\nAll checks passed.');
process.exit(failures ? 1 : 0);
