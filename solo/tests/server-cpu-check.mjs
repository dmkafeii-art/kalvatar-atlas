// The Free plan gives a request about 10 ms of processor time. Known costly habits stay out, and startup compiles.
import { readFileSync, readdirSync } from 'node:fs';
import { engine, makeCounter } from './server-helpers.mjs';
import { warmUp } from '../server/lib/warm-up.mjs';
import { number, appraisalMoney } from '../server/lib/krysta-appraisal.mjs';
const counter = makeCounter(), ok = counter.assert, lib = new URL('../server/lib/', import.meta.url);
const es = new Intl.NumberFormat('es-PA', { maximumFractionDigits: 3 }), en = new Intl.NumberFormat('en-US', { maximumFractionDigits: 3 });
let same = true; for (let b = 0; b < 9_000_000; b += b < 20_000 ? 1 : 977) for (const v of [b / 100, b / 1000]) if (es.format(v) !== number(v) || en.format(v) !== number(v)) same = false;
ok(same, 'amounts read exactly as before'); ok(appraisalMoney(1_234_567, 'es') === '12,345.67 anclas (1,234.567 orsales)', 'with their coins');
for (const f of [...readdirSync(lib).map(x => x), ...readdirSync(new URL('narrator/', lib)).map(x => 'narrator/' + x)].filter(x => x.endsWith('.mjs'))) ok(!/\.toLocale(?:String|DateString|TimeString)\(/.test(readFileSync(new URL(f, lib), 'utf8')), 'no formatter built on every call: ' + f);
const E = engine(); ok(await warmUp(E) === 2, 'the warm-up plays both languages');
ok(await warmUp({ createState() { throw new Error('synthetic'); } }) === 0, 'and never stops the Worker from starting');
const worker = readFileSync(new URL('../server/worker.mjs', import.meta.url), 'utf8'); ok(worker.indexOf('await warmUp(engine)') > 0 && worker.indexOf('await warmUp(engine)') < worker.indexOf('export default'), 'at startup, not inside a request');
console.log(counter.count + ' processor time assertions passed');
