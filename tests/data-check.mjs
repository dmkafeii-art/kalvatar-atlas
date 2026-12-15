// Data check for the Living Atlas. Run from the repository root: node tests/data-check.mjs
// English and Spanish move together (AGENTS.md): same ids, same sections and facts, same secret
// and table sections, and the same number of items in the glossary, rumours, timeline, tours
// and calendar. Also: related links and image files exist.
import { readFileSync, existsSync } from 'node:fs';

const read = file => JSON.parse(readFileSync(new URL('../' + file, import.meta.url), 'utf8'));
const root = new URL('../', import.meta.url).pathname;
let failures = 0;
const check = (ok, message, list = []) => { console.log((ok ? 'PASS  ' : 'FAIL  ') + message + (list.length ? ':\n      - ' + list.slice(0, 10).join('\n      - ') + (list.length > 10 ? `\n      … and ${list.length - 10} more` : '') : '')); if (!ok) failures++; };

const en = read('entries.json'), es = read('entries_es.json');
const ids = en.map(e => e.id), byId = Object.fromEntries(en.map(e => [e.id, e]));
check(new Set(ids).size === ids.length, `${ids.length} entries, every id unique`, ids.filter((id, i) => ids.indexOf(id) !== i));
check(ids.every(id => es[id]) && Object.keys(es).every(id => byId[id]), 'every entry has a Spanish twin and nothing extra', [...ids.filter(id => !es[id]).map(id => 'no Spanish: ' + id), ...Object.keys(es).filter(id => !byId[id]).map(id => 'Spanish only: ' + id)]);

const shape = [];
for (const e of en) {
  const s = es[e.id]; if (!s) continue;
  for (const k of ['title', 'summary', 'subtitle']) if (e[k] && !s[k]) shape.push(`${e.id}: no Spanish ${k}`);
  if (s.sections && s.sections.length !== e.sections.length) shape.push(`${e.id}: ${e.sections.length} sections in English, ${s.sections.length} in Spanish`);
  if (s.facts && s.facts.length !== (e.facts || []).length) shape.push(`${e.id}: ${(e.facts || []).length} facts in English, ${s.facts.length} in Spanish`);
  (s.sections || []).forEach((b, i) => {
    const a = e.sections[i]; if (!a) return;
    if (!!a.secret !== !!b.secret) shape.push(`${e.id}, section ${i + 1}: secret in one language only`);
    if (!!a.table !== !!b.table) shape.push(`${e.id}, section ${i + 1}: table in one language only`);
    if (a.table && b.table && a.table.rows.length !== b.table.rows.length) shape.push(`${e.id}, section ${i + 1}: table rows differ`);
    const rumour = t => /^(Rumors|Rumores)$/.test(t || '');
    if (rumour(a.title) !== rumour(b.title)) shape.push(`${e.id}, section ${i + 1}: rumours in one language only`);
  });
}
check(!shape.length, 'English and Spanish entries have the same shape (sections, facts, secrets, tables, rumours)', shape);

// The page and the rumours wall read a Rumors section's paragraphs only: a list there is never shown.
const listRumours = [...en.map(e => [e.id, e.sections]), ...Object.entries(es).map(([id, e]) => [id + ' (es)', e.sections || []])]
  .flatMap(([id, secs]) => secs.filter(x => /^(Rumors|Rumores)$/.test(x.title || '') && (x.list || []).length && !(x.paragraphs || []).length).map(() => id));
check(!listRumours.length, 'every Rumors section keeps its rumours as paragraphs, which the page shows', listRumours);

const related = en.flatMap(e => (e.related || []).filter(r => !byId[r] || r === e.id).map(r => `${e.id} → ${r}`));
check(!related.length, 'every related link points to another entry', related);

const text = readFileSync(new URL('../entries.json', import.meta.url), 'utf8') + readFileSync(new URL('../entries_es.json', import.meta.url), 'utf8');
const images = [...new Set(text.match(/assets\/[A-Za-z0-9_./-]+\.(?:webp|png|jpg|jpeg|svg)/g) || [])];
check(images.every(p => existsSync(root + p)), `every image the entries name exists (${images.length})`, images.filter(p => !existsSync(root + p)));

for (const name of ['glossary', 'rumors', 'timeline', 'tours']) {
  const a = read(name + '.json'), b = read(name + '_es.json');
  const count = x => Array.isArray(x) ? x.length : Object.keys(x).length;
  check(count(a) === count(b), `${name}: ${count(a)} in English, ${count(b)} in Spanish`);
}
const ca = read('calendar.json'), cb = read('calendar_es.json');
check(JSON.stringify(Object.keys(ca)) === JSON.stringify(Object.keys(cb)) && (ca.months || []).length === (cb.months || []).length, 'calendar: same parts and months in both languages');

// Share pages (e/<id>.html, es/<id>.html) must match the entries: run `node tools/share-pages.mjs` after changes.
const { page } = await import('../tools/share-pages.mjs');
const stale = [];
for (const e of en) for (const [dir, lang] of [['e', 'en'], ['es', 'es']]) {
  const file = root + dir + '/' + e.id + '.html';
  if (!existsSync(file)) stale.push(`${dir}/${e.id}.html is missing`);
  else if (readFileSync(file, 'utf8') !== page(e, lang)) stale.push(`${dir}/${e.id}.html is out of date`);
}
check(!stale.length, `share pages are up to date (${en.length * 2}); if not, run node tools/share-pages.mjs`, stale);

console.log(failures ? `\n${failures} check(s) failed.` : '\nAll checks passed.');
process.exit(failures ? 1 : 0);
