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

import {scan} from '../public-export.mjs';
export function secretRuns(data) {
  return {compared:scan.compared, leaks:scan.unsafe('data.json',JSON.stringify(data)) ? ['blocked'] : []};
}
