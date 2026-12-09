// Shared helpers for the world data builders. Reads only the published Atlas files.
// Game Master material is never read: no `secret` field, and no section titled "Game Master…".
import { readFileSync } from 'node:fs';

const root = new URL('../../', import.meta.url);
export const read = file => readFileSync(new URL(file, root), 'utf8');
export const readJSON = file => JSON.parse(read(file));

export const entries = readJSON('entries.json');
export const es = readJSON('entries_es.json');
export const byId = Object.fromEntries(entries.map(e => [e.id, e]));

export const gmSection = s => /^(Game Master|Secretos del Máster|Secretos del DJ)/i.test(s?.title || '');

// Plain text: Spanish glosses [[español|English]] keep the Spanish, markdown marks go.
export const plain = s => String(s ?? '')
  .replace(/\[\[([^|\]]+)\|[^\]]*\]\]/g, '$1')
  .replace(/\*\*|\*/g, '')
  .replace(/\s+/g, ' ')
  .trim();

// A ref is 'f:Label', 'sN.pM' or 'sN.lM', optionally prefixed with 'entry-id#'.
// Returns { id, pointer, kind, en, es, label } with plain text in both languages.
export function resolve(ref, home) {
  const [id, local] = ref.includes('#') ? ref.split('#') : [home, ref];
  const en = byId[id], sp = es[id];
  if (!en || !sp) throw new Error(`${ref}: no entry ${id}`);
  let m;
  if ((m = local.match(/^f:(.+)$/))) {
    const i = (en.facts || []).findIndex(([k]) => k === m[1]);
    if (i < 0) throw new Error(`${ref}: ${id} has no fact "${m[1]}"`);
    const f = en.facts[i], g = sp.facts?.[i];
    if (!g) throw new Error(`${ref}: no Spanish fact ${i}`);
    return { id, pointer: `${id}#/facts/${i}`, kind: 'fact', label: { en: plain(f[0]), es: plain(g[0]) }, en: plain(f[1]), es: plain(g[1]) };
  }
  if ((m = local.match(/^s(\d+)\.(p|l)(\d+)$/))) {
    const si = +m[1], key = m[2] === 'p' ? 'paragraphs' : 'list', k = +m[3];
    const s = en.sections[si], t = sp.sections?.[si];
    if (!s || !t) throw new Error(`${ref}: no section ${si}`);
    if (gmSection(s)) throw new Error(`${ref}: points into Game Master material`);
    const a = s[key]?.[k], b = t[key]?.[k];
    if (a == null || b == null) throw new Error(`${ref}: no ${key} ${k} in both languages`);
    return { id, pointer: `${id}#/sections/${si}/${key}/${k}`, kind: key, section: { en: s.title, es: t.title }, en: plain(a), es: plain(b), rawEn: a, rawEs: b };
  }
  throw new Error(`bad ref ${ref}`);
}

// Facts of an entry as [{ i, en: {label, value}, es: {label, value}, pointer }].
export const factsOf = id => (byId[id].facts || []).map(([k, v], i) => {
  const g = es[id].facts?.[i] || [];
  return { i, label: { en: plain(k), es: plain(g[0]) }, value: { en: plain(v), es: plain(g[1]) }, pointer: `${id}#/facts/${i}`, key: k };
});

// Every readable block of an entry (no Game Master sections), with its pointer.
export function blocksOf(id) {
  const out = [], e = byId[id], t = es[id];
  e.sections.forEach((s, si) => {
    if (gmSection(s)) return;
    for (const key of ['paragraphs', 'list']) (s[key] || []).forEach((p, k) => {
      const q = t.sections?.[si]?.[key]?.[k];
      out.push({ pointer: `${id}#/sections/${si}/${key}/${k}`, ref: `${id}#s${si}.${key[0]}${k}`, si, key, k, title: { en: s.title, es: t.sections?.[si]?.title }, en: p, es: q });
    });
  });
  return out;
}

// Table rows of an entry (no Game Master sections): { pointer, title, headers, caption, en: [cells], es: [cells] }.
export function tablesOf(id) {
  const out = [], e = byId[id], t = es[id];
  e.sections.forEach((s, si) => {
    if (gmSection(s) || !s.table) return;
    const u = t.sections?.[si]?.table;
    (s.table.rows || []).forEach((row, r) => out.push({
      pointer: `${id}#/sections/${si}/table/rows/${r}`, si, r,
      title: { en: s.title, es: plain(t.sections?.[si]?.title) },
      headers: { en: (s.table.headers || []).map(plain), es: (u?.headers || []).map(plain) },
      caption: { en: plain(s.table.caption), es: plain(u?.caption) },
      en: row.map(plain), es: (u?.rows?.[r] || []).map(plain),
    }));
  });
  return out;
}

export const sectionIndex = (id, title) => byId[id].sections.findIndex(s => s.title === title);

// Quotes from a Rumors section: “text” (teller).
export function splitRumor(s) {
  const m = plain(s).match(/^[“"«](.+?)[”"»]\.?\s*\((.+?)\.?\)\.?\s*$/);
  return m ? { text: m[1], teller: m[2] } : { text: plain(s), teller: null };
}

// Names that point to one entry, for finding mentions in fact values.
// Ambiguous names (shared by two entries) are left out, as in CANON.md.
export function nameIndex(filter = () => true) {
  const seen = new Map();
  for (const e of entries) {
    if (!filter(e)) continue;
    const names = new Set([e.title, e.title.replace(/^(House|The) /, ''), ...(e.aliases || [])]);
    for (const n of names) {
      if (!n || n.length < 4 || !/^[A-ZÁÉÍÓÚÑ]/.test(n.replace(/^the /, ''))) continue;
      const k = n.replace(/^the /, '');
      if (seen.has(k) && seen.get(k) !== e.id) seen.set(k, null); else seen.set(k, e.id);
    }
  }
  return [...seen].filter(([, id]) => id).sort((a, b) => b[0].length - a[0].length);
}

export function mentions(text, index, exclude = []) {
  const found = new Set(), taken = [];
  for (const [name, id] of index) {
    if (exclude.includes(id)) continue;
    const re = new RegExp(`(^|[^\\p{L}])${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\p{L}])`, 'gu');
    let m;
    while ((m = re.exec(text))) {
      const a = m.index + m[1].length, b = a + name.length;
      if (taken.some(([x, y]) => a < y && b > x)) continue;
      taken.push([a, b]); found.add(id);
    }
  }
  return [...found];
}

export const regionIds = {
  'Central Heartland': 'heartland', 'Heartland': 'heartland',
  'Northern Frontier': 'northern-frontier', 'Southern Wilds': 'southern-wilds',
  'Icy Expanse': 'icy-expanse', 'Coral Kingdoms': 'coral-kingdoms',
};
