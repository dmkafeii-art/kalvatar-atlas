// Timeline and map data check. Run from the repository root: node tests/world-data-check.mjs
// Loads world-data.js with the English entries and timeline (no browser) and checks how years are read.
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const read = file => readFileSync(new URL('../' + file, import.meta.url), 'utf8');
const entries = JSON.parse(read('entries.json'));
const ctx = { window: {}, console, entries, byId: Object.fromEntries(entries.map(e => [e.id, e])), timeline: JSON.parse(read('timeline.json')) };
vm.createContext(ctx);
vm.runInContext(read('world-data.js'), ctx);
const T = ctx.window.AtlasTimeline;

let failures = 0;
const check = (ok, message) => { console.log((ok ? 'PASS  ' : 'FAIL  ') + message); if (!ok) failures++; };
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

check(same(T.parse('Around 30 EC'), { year: 30, end: null, approx: true, before: false, after: false }), '"Around 30 EC" is about 30');
check(T.parse('50–55 EC')?.end === 55, '"50–55 EC" is a range');
check(T.parse('Before 1 EC')?.before === true, '"Before 1 EC" is before 1');
check(T.parse('Hacia 30 EC')?.approx === true, '"Hacia 30 EC" (Spanish) is about 30');
check(T.parse('Nine') === null, 'a value without EC is not a date');
check(T.now === 175, 'the present year comes from the Kalvatar entry (175 EC)');

const ev = T.events();
check(ev.filter(e => e.source === 'timeline').length === ctx.timeline.length, `every timeline event is dated (${ctx.timeline.length})`);
check(ev.length > 60, `${ev.length} dated events in all`);
check(ev.every((e, i) => !i || ev[i - 1].year <= e.year), 'events are in order');
check(ev.some(e => e.entry === 'goldwind' && e.label === 'Founded' && e.year === 30 && e.approx), 'Goldwind: Founded around 30 EC');
check(ev.filter(e => e.future).every(e => e.year > 175), 'only years after 175 EC are marked as still to come');
const unread = T.check();
check(!unread.length, 'every fact that mentions EC has a readable year' + (unread.length ? ':\n      - ' + unread.slice(0, 8).join('\n      - ') : ''));

console.log(failures ? `\n${failures} check(s) failed.` : '\nAll checks passed.');
process.exit(failures ? 1 : 0);
