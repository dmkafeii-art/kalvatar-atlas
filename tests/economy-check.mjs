// Economy audit check. Run from the repository root: node tests/economy-check.mjs
// The audit must be up to date, quote its sentences word for word, read amounts the same way twice,
// keep the Price List whole, and say each fee's amount where it is cited.
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { buildAll } from '../tools/world-data/all.mjs';
import { tablesOf } from '../tools/world-data/common.mjs';
import { amounts } from '../tools/world-data/coins.mjs';
import { textAt, pointersIn, halfTranslated, secretRuns } from '../tools/world-data/check-helpers.mjs';

const read = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const data = JSON.parse(read('data/economy.json'));
const adv = JSON.parse(read('adventurers.json'));
const trade = (() => { const ctx = { window: {}, console }; vm.createContext(ctx); vm.runInContext(read('trade-catalog.js'), ctx); return ctx.window.KalvatarTradeCatalog; })();
let failures = 0;
const check = (ok, message, detail = []) => {
  console.log((ok ? 'PASS  ' : 'FAIL  ') + message);
  if (!ok) { failures++; for (const d of detail.slice(0, 12)) console.log('      ' + d); }
};

const rebuiltEconomy = buildAll()['economy.json'];
if (JSON.stringify(rebuiltEconomy) !== JSON.stringify(data)) {
  for (const k of Object.keys(rebuiltEconomy)) {
    if (JSON.stringify(rebuiltEconomy[k]) !== JSON.stringify(data[k])) {
      console.log('DEBUG ECON KEY', k);
      if (Array.isArray(rebuiltEconomy[k]) && Array.isArray(data[k])) {
        console.log('DEBUG LENGTHS', rebuiltEconomy[k].length, data[k].length);
        const n = Math.max(rebuiltEconomy[k].length, data[k].length);
        for (let i = 0; i < n; i++) if (JSON.stringify(rebuiltEconomy[k][i]) !== JSON.stringify(data[k][i])) {
          console.log('DEBUG FIRST', i, JSON.stringify(rebuiltEconomy[k][i]), JSON.stringify(data[k][i])); break;
        }
      }
    }
  }
}
check(JSON.stringify(rebuiltEconomy) === JSON.stringify(data), 'data/economy.json is up to date (run node tools/world-data/build.mjs)');
const pointers = pointersIn(data);
const bad = pointers.filter(p => textAt(p, 'en') == null || textAt(p, 'es') == null);
check(!bad.length, `all ${pointers.length} references point to readable text in English and Spanish`, bad);

const ext = [];
JSON.stringify(data, (k, v) => { if (typeof v === 'string' && /^(adventurers\.json|trade-catalog\.js)(#|$)/.test(v)) ext.push(v); return v; });
const lost = ext.filter(s => {
  if (s === 'trade-catalog.js') return false;
  if (s.startsWith('trade-catalog.js#estimateAnchors.')) return !(s.split('.').pop() in trade.estimateAnchors);
  if (s.startsWith('trade-catalog.js#')) return !trade.goods.some(g => g.id === s.split('#')[1]);
  let x = adv; for (const k of s.slice('adventurers.json#'.length).split(/[./]/)) x = x?.[/^\d+$/.test(k) ? +k : k];
  return x === undefined;
});
check(!lost.length, `all ${ext.length} references into adventurers.json and trade-catalog.js exist`, lost);

check(data.priceList.length === tablesOf('price-list').length, `the Price List is whole (${data.priceList.length} rows)`);
const quoted = data.mentions.filter(m => !(textAt(m.ref, 'en') || '').includes(/\/facts\//.test(m.ref) ? m.text.en.replace(/^[^:]+: /, '') : m.text.en));
check(!quoted.length, `all ${data.mentions.length} coin mentions are quoted word for word from their source`, quoted.map(m => m.ref));
const fact = m => /\/facts\//.test(m.ref);
const reread = data.mentions.filter(m => JSON.stringify(amounts(fact(m) ? m.text.en.replace(/^[^:]+: /, '') : m.text.en, fact(m)).map(a => [a.lo, a.hi])) !== JSON.stringify(m.bits));
check(!reread.length, 'every amount reads the same again from its sentence', reread.map(m => m.ref));
const esQuoted = data.mentions.filter(m => m.text.es && !/\/facts\//.test(m.ref) && !(textAt(m.ref, 'es') || '').includes(m.text.es));
check(!esQuoted.length, `${data.mentions.filter(m => !m.esScope).length} Spanish sentences, and ${data.mentions.filter(m => m.esScope).length} whole Spanish passages where the sentences do not pair one to one, are quoted word for word too`, esQuoted.map(m => m.ref));

const SAID = { percent: { 10: /tenth|one Tide in every Anchor|a Tide in every Anchor/i, 2: /one in every fifty/i }, perMast: /Tide a mast/i };
const unsaid = data.fees.filter(f => f.kind === 'documented' && f.rate).filter(f => {
  const re = f.rate.percent ? SAID.percent[f.rate.percent] : SAID[f.rate.per];
  return !re || !f.refs.some(r => re.test(textAt(r, 'en') || ''));
}).map(f => f.id);
check(!unsaid.length, `every documented fee's rate is written in its source (${data.fees.length} fees)`, unsaid);

check(data.audit.filter(a => /^(Bit|Tide|Anchor|Orsal):/.test(a.note)).every(a => a.kind === 'consistent'), 'the four coins agree between Coinage and Coins and Prices');
check(data.trade.estimates.every(e => e.kind === 'estimate'), `the ${data.trade.estimates.length} catalogue estimates are kept apart as estimates`);

const half = halfTranslated(data);
check(!half.length, 'every value with English has its Spanish, and the other way round', half);
const { compared, leaks } = secretRuns(data);
check(compared > 0 && !leaks.length, `no Game Master secret text in the data (${compared} secret passages compared)`, leaks);

console.log(failures ? `\n${failures} check(s) failed.` : '\nAll checks passed.');
process.exit(failures ? 1 : 0);
