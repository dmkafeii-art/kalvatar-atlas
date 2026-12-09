// Helpers shared by tests/houses-check.mjs and tests/bestiary-check.mjs.
import { byId, es, plain, entries, readJSON } from './common.mjs';

// Text at a pointer such as "house-faust#/sections/7/paragraphs/5", "#/facts/3" or "#/sections/2",
// in 'en' or 'es'. Null when it does not exist or is Game Master material.
export function textAt(ptr, lang) {
  const tr = ptr.match(/^([a-z0-9-]+)#\/sections\/(\d+)\/table\/rows\/(\d+)$/);
  if (tr) {
    const e = lang === 'en' ? byId[tr[1]] : es[tr[1]], s = e?.sections?.[+tr[2]];
    if (!s || /^Game Master/.test(byId[tr[1]].sections[+tr[2]]?.title || '')) return null;
    const row = s.table?.rows?.[+tr[3]];
    return row ? plain(row.join(' | ')) : null;
  }
  const m = ptr.match(/^([a-z0-9-]+)#\/(facts\/(\d+)|sections\/(\d+)(?:\/(paragraphs|list)\/(\d+))?)$/);
  if (!m) return null;
  const e = lang === 'en' ? byId[m[1]] : es[m[1]];
  if (!e) return null;
  if (m[3] != null) { const f = e.facts?.[+m[3]]; return f ? plain(f[0] + ': ' + f[1]) : null; }
  const s = e.sections?.[+m[4]];
  if (!s || /^Game Master/.test(byId[m[1]].sections[+m[4]]?.title || '')) return null;
  if (!m[5]) return plain([...(s.paragraphs || []), ...(s.list || [])].join(' '));
  const v = s[m[5]]?.[+m[6]];
  return v == null ? null : plain(v);
}

export function pointersIn(data) {
  const out = [];
  JSON.stringify(data, (k, v) => { if (typeof v === 'string' && /^[a-z0-9-]+#\//.test(v)) out.push(v); return v; });
  return out;
}

export const fold = s => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

// Values shaped { en, es } must have both or neither.
export function halfTranslated(data, skip = ['about']) {
  const half = [];
  JSON.stringify(data, function (k, v) {
    if (v && typeof v === 'object' && !Array.isArray(v) && 'en' in v && 'es' in v && !skip.includes(k)) {
      if ((v.en == null) !== (v.es == null) || (typeof v.en === 'string' && !v.en.trim()) !== (typeof v.es === 'string' && !v.es.trim())) half.push(`${k}: ${JSON.stringify(v).slice(0, 90)}`);
    }
    return v;
  });
  return half;
}

// Runs of eight words from the Game Master's secrets that are not also in public text.
export function secretRuns(data) {
  const decode = s => { try { const x = JSON.parse(Buffer.from(s, 'base64').toString('utf8')); return [...(x.paragraphs || []), ...(x.list || []), ...(x.table?.rows || []).map(r => r.join(' '))].map(plain); } catch { return []; } };
  const secrets = [];
  for (const e of [...Object.values(byId), ...Object.values(es)]) for (const s of e.sections || []) if (s.secret) secrets.push(...decode(s.secret));
  const shingle = (list, set) => { for (const p of list) { const w = fold(p).replace(/[^\p{L}\p{N}' ]/gu, ' ').split(/\s+/).filter(Boolean); for (let i = 0; i + 8 <= w.length; i++) set.add(w.slice(i, i + 8).join(' ')); } return set; };
  const secret = shingle(secrets, new Set());
  const visible = [];
  for (const e of [...Object.values(byId), ...Object.values(es)]) { for (const s of e.sections || []) { visible.push(...(s.paragraphs || []), ...(s.list || [])); for (const row of s.table?.rows || []) visible.push(row.join(' ')); } for (const f of e.facts || []) visible.push(f.join(' ')); }
  for (const f of ['rumors.json', 'rumors_es.json']) for (const r of readJSON(f)) visible.push(r.text);
  for (const s of shingle(visible.map(plain), new Set())) secret.delete(s);
  const words = [];
  JSON.stringify(data, (k, v) => { if (typeof v === 'string') words.push(...fold(v).replace(/[^\p{L}\p{N}' ]/gu, ' ').split(/\s+/).filter(Boolean), '|'); return v; });
  const leaks = [];
  for (let i = 0; i + 8 <= words.length; i++) { const s = words.slice(i, i + 8).join(' '); if (!s.includes('|') && secret.has(s)) leaks.push(s); }
  return { compared: secrets.length, leaks };
}
