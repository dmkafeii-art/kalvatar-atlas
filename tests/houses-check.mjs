// Noble houses dataset check. Run from the repository root: node tests/houses-check.mjs
// The dataset must be up to date, every value must point to published text in both languages,
// every person must be named in that text, and nothing may come from Game Master material.
import { readFileSync } from 'node:fs';
import { buildAll } from '../tools/world-data/all.mjs';
import { byId, es, plain } from '../tools/world-data/common.mjs';

const read = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const data = JSON.parse(read('data/houses.json'));
let failures = 0;
const check = (ok, message, detail = []) => {
  console.log((ok ? 'PASS  ' : 'FAIL  ') + message);
  if (!ok) { failures++; for (const d of detail.slice(0, 12)) console.log('      ' + d); }
};

const fresh = buildAll()['houses.json'];
check(JSON.stringify(fresh) === JSON.stringify(data), 'data/houses.json is up to date (run node tools/world-data/build.mjs)');

// Resolve a pointer like "house-faust#/sections/7/paragraphs/5" or "#/facts/3" in both languages.
const text = (ptr, lang) => {
  const m = ptr.match(/^([a-z0-9-]+)#\/(facts\/(\d+)|sections\/(\d+)(?:\/(paragraphs|list)\/(\d+))?)$/);
  if (!m) return null;
  const e = lang === 'en' ? byId[m[1]] : es[m[1]];
  if (!e) return null;
  if (m[3] != null) { const f = e.facts?.[+m[3]]; return f ? plain(f[0] + ': ' + f[1]) : null; }
  const s = e.sections?.[+m[4]];
  if (!s || /^Game Master/.test(byId[m[1]].sections[+m[4]].title)) return null;
  if (!m[5]) return plain([...(s.paragraphs || []), ...(s.list || [])].join(' '));
  const v = s[m[5]]?.[+m[6]];
  return v == null ? null : plain(v);
};
const pointers = [];
JSON.stringify(data, (k, v) => { if (typeof v === 'string' && /^[a-z0-9-]+#\//.test(v)) pointers.push(v); return v; });
const bad = pointers.filter(p => text(p, 'en') == null || text(p, 'es') == null);
check(!bad.length, `all ${pointers.length} references point to readable text in English and Spanish`, bad);

const houses = data.houses;
check(houses.length === 21, `21 houses (20 noble houses and the Wingate family): ${houses.length}`);
check(houses.filter(h => h.type === 'noble').every(h => h.rankGroup), 'every noble house has its rank group from The Noble Houses overview');

const fold = s => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const has = (t, n) => fold(t).includes(fold(n));
const miss = [], missEs = [], titles = [];
for (const h of houses) for (const m of h.members) {
  // A person's own entry title counts as naming them.
  const en = [...m.refs.map(p => text(p, 'en')), m.entry ? byId[m.entry].title : ''], sp = [...m.refs.map(p => text(p, 'es')), m.entry ? plain(es[m.entry].title) : ''];
  const given = m.name.en.split(' ')[0], givenEs = m.name.es.split(' ')[0];
  if (!en.some(t => has(t, given))) miss.push(`${m.id}: "${given}" not in ${m.refs.join(', ')}`);
  if (!sp.some(t => has(t, givenEs))) missEs.push(`${m.id}: "${givenEs}" not in the Spanish of ${m.refs.join(', ')}`);
  for (const n of [m.name, m.fullName].filter(Boolean)) {
    if (n.en.includes(' ') && !en.some(t => has(t, n.en))) miss.push(`${m.id}: full name "${n.en}" never written in its refs`);
    if (n.es.includes(' ') && !sp.some(t => has(t, n.es))) missEs.push(`${m.id}: full name "${n.es}" never written in the Spanish refs`);
  }
  if (m.title && !(en.some(t => has(t, m.title.en)) && sp.some(t => has(t, m.title.es)))) titles.push(`${m.id}: title ${m.title.en}/${m.title.es}`);
}
check(!miss.length, 'every person is named in the English text they point to', miss);
check(!missEs.length, 'every person is named in the Spanish text they point to', missEs);
check(!titles.length, 'every title appears in the person\'s own references, in both languages', titles);

const members = Object.fromEntries(houses.flatMap(h => h.members.map(m => [m.id, m])));
// A source names a person if it writes their name, is their own entry, or (for the head) says "the head".
const names = (m, p) => {
  const t = text(p, 'en'), entry = p.split('#')[0];
  return has(t, m.name.en.split(' ')[0]) || m.entry === entry || (m.roles.includes('head') && /\bthe head\b/.test(t));
};
const kinBad = [];
for (const h of houses) for (const k of h.kinship) {
  const a = members[k.a], b = members[k.b];
  if (!a || !b) { kinBad.push(`${k.a} ${k.rel} ${k.b}: unknown person`); continue; }
  if (!k.refs.some(p => names(a, p) && names(b, p))) kinBad.push(`${k.a} ${k.rel} ${k.b}: no source names both (${k.refs.join(', ')})`);
}
check(!kinBad.length, `every kinship line (${houses.reduce((a, h) => a + h.kinship.length, 0)}) has a source that names both people`, kinBad);

const unBad = houses.flatMap(h => h.unnamedKin.filter(u => !has(text(u.ref, 'en'), members[u.of].name.en.split(' ')[0]) && !/\b(he|she|his|her)\b/i.test(text(u.ref, 'en'))).map(u => `${u.of} ${u.kin}: ${u.ref}`));
check(!unBad.length, 'unnamed kin are counted in a passage about the person', unBad);

// Ties between houses name the other house (or family, or person) in their source.
const tieBad = houses.flatMap(h => h.ties.filter(t => {
  const o = houses.find(x => x.id === t.house);
  const other = o ? [o.name.en.replace(/^House /, ''), o.facts.knownAs?.value.en.replace(/^the /, '')] : [t.entry ? byId[t.entry]?.title.split(' ')[0] : t.name];
  return !other.some(n => n && has(text(t.ref, 'en'), n));
}).map(t => `${h.id} → ${t.house || t.entry || t.name}: ${t.ref}`));
check(!tieBad.length, 'ties between houses name the other side in their source', tieBad);

// People with their own entry and a "House" fact are listed under that house.
const memberEntries = new Set(Object.values(members).map(m => m.entry).filter(Boolean));
const houseByName = Object.fromEntries(houses.map(h => [h.name.en.replace(/^House /, ''), h.id]));
const unlisted = Object.values(byId).filter(e => ['folk', 'people', 'outlaws'].includes(e.category)).flatMap(e => (e.facts || []).filter(([k, v]) => k === 'House' && houseByName[v.split(/[,;( ]/)[0]]).map(() => e.id)).filter(id => !memberEntries.has(id));
check(!unlisted.length, 'every entry whose facts name a house is listed among its people', unlisted);

// Shared surnames are not kinship: two people of one surname are linked only by a source line.
const lucan = members['house-silverthorn/lucan'];
check(lucan && lucan.entry === null && members['house-alastor/lucan'].entry === 'lucan-alastor', 'Lucan of Silverthorn is not linked to Lucan Alastor');

// Every bilingual value has both languages.
const half = [];
JSON.stringify(data, function (k, v) {
  if (v && typeof v === 'object' && !Array.isArray(v) && 'en' in v && 'es' in v && k !== 'about') {
    if ((v.en == null) !== (v.es == null) || (typeof v.en === 'string' && !v.en.trim()) !== (typeof v.es === 'string' && !v.es.trim())) half.push(`${k}: ${JSON.stringify(v).slice(0, 90)}`);
  }
  return v;
});
check(!half.length, 'every value with English has its Spanish, and the other way round', half);

// Nothing from the Game Master's secrets: no run of eight words from a secret appears in the data.
const secrets = [];
for (const e of Object.values(byId)) for (const s of e.sections) if (s.secret) {
  try { const x = JSON.parse(Buffer.from(s.secret, 'base64').toString('utf8')); secrets.push(...[...(x.paragraphs || []), ...(x.list || [])].map(plain)); } catch {}
}
for (const e of Object.values(es)) for (const s of e.sections || []) if (s.secret) {
  try { const x = JSON.parse(Buffer.from(s.secret, 'base64').toString('utf8')); secrets.push(...[...(x.paragraphs || []), ...(x.list || [])].map(plain)); } catch {}
}
const shingle = (list, set) => { for (const p of list) { const w = fold(p).replace(/[^\p{L}\p{N}' ]/gu, ' ').split(/\s+/).filter(Boolean); for (let i = 0; i + 8 <= w.length; i++) set.add(w.slice(i, i + 8).join(' ')); } return set; };
const shingles = shingle(secrets, new Set());
// Secrets sometimes repeat a rumour that is already public; only text found nowhere else counts.
const visible = [];
for (const e of [...Object.values(byId), ...Object.values(es)]) { for (const s of e.sections || []) visible.push(...(s.paragraphs || []), ...(s.list || [])); for (const f of e.facts || []) visible.push(f.join(' ')); }
for (const f of ['rumors.json', 'rumors_es.json']) for (const r of JSON.parse(read(f))) visible.push(r.text);
const open = shingle(visible.map(plain), new Set());
for (const s of open) shingles.delete(s);
const words = [];
JSON.stringify(data.houses, (k, v) => { if (typeof v === 'string') words.push(...fold(v).replace(/[^\p{L}\p{N}' ]/gu, ' ').split(/\s+/).filter(Boolean), '|'); return v; });
const leaks = [];
for (let i = 0; i + 8 <= words.length; i++) { const s = words.slice(i, i + 8).join(' '); if (!s.includes('|') && shingles.has(s)) leaks.push(s); }
check(secrets.length > 0 && !leaks.length, `no Game Master secret text in the data (${secrets.length} secret passages compared)`, leaks);

console.log(failures ? `\n${failures} check(s) failed.` : '\nAll checks passed.');
process.exit(failures ? 1 : 0);
