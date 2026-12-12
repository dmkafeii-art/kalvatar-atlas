// Builds the economy audit: coins, the Price List, every coin amount written in the entries (with its
// sentence in both languages where they pair one to one), wages, fees and tolls, the trade catalogue's
// documented quotes against its estimates, consistency checks, and the gaps that need Kafeii.
// Amounts are read in Bits from the English text; nothing is priced here.
import vm from 'node:vm';
import { entries, es, byId, plain, resolve, factsOf, blocksOf, tablesOf, read, readJSON } from './common.mjs';
import { amounts, BITS } from './coins.mjs';

const adv = readJSON('adventurers.json'), AES = adv.es || {};
const trade = (() => { const ctx = { window: {}, console }; vm.createContext(ctx); vm.runInContext(read('trade-catalog.js'), ctx); return ctx.window.KalvatarTradeCatalog; })();
const pair = (en, sp) => ({ en, es: sp });
const COIN_ES = /\b(olas?|mareas?|anclas?|orsal(es)?)\b/i;
const sentences = t => plain(t).split(/(?<=[.!?])\s+(?=[“"«¿¡A-ZÁÉÍÓÚÑ0-9])/);
const WAGE = /\b(earns?|earned|paid|pays|wages?|salary|a day's work|hire[sd]?|per day|a day|a month|a year|a Cycle|a voyage|a race|a visit)\b/i;
const PERIOD = [['day', /\b(a|per|each) day\b|\bdaily\b|\ba day's\b/i], ['cycle', /\ba Cycle\b/i], ['month', /\b(a|per|each) month\b|\bmonthly\b/i], ['year', /\b(a|per|each) year\b|\byearly\b/i], ['voyage', /\b(a|per|one) voyage\b/i], ['race', /\ba race\b/i], ['visit', /\ba visit\b/i]];

export const vocab = {
  coins: { bit: ['Bit', 'Ola'], tide: ['Tide', 'Marea'], anchor: ['Anchor', 'Ancla'], orsal: ['Orsal', 'Orsal'] },
  period: { day: ['a day', 'al día'], cycle: ['a Cycle', 'por Ciclo'], month: ['a month', 'al mes'], year: ['a year', 'al año'], voyage: ['a voyage', 'por viaje'], race: ['a race', 'por carrera'], visit: ['a visit', 'por visita'] },
  kind: { documented: ['Documented in the Atlas', 'Documentado en el Atlas'], tool: ['Tool data, with its source', 'Dato de herramienta, con su fuente'], estimate: ['Estimate, not canon', 'Estimación, no canon'], rumor: ['Rumour', 'Rumor'] },
  fee: { percent: ['of the value', 'del valor'], perMast: ['a mast', 'por palo'], perTon: ['a ton', 'por tonelada'], flat: ['each time', 'cada vez'] },
  checks: { consistent: ['Consistent', 'Coherente'], rounded: ['Consistent once rounded', 'Coherente al redondear'], unclear: ['Check by hand', 'Revisar a mano'], inconsistent: ['Inconsistent', 'Incoherente'], gap: ['Gap: needs Kafeii', 'Hueco: necesita a Kafeii'] },
};

// Fees, tolls and tithes, read by hand (the amount is written in each source).
const FEES = [
  { id: 'gate-tithe', rate: { percent: 10 }, where: 'ironfort', refs: ['mercantile-congress#s8.l0', 'ironfort#s1.p0', 'northern-frontier#s2.p1'] },
  { id: 'gate-tithe-passage', rate: { percent: 10 }, where: 'ironfort', refs: ['long-war#s13.l2'] },
  { id: 'strait-money', rate: { bits: 10, per: 'perMast' }, where: 'stormreach', refs: ['stormreach#f:The strait-money', 'house-vanris#f:Trades'] },
  { id: 'tollmen', rate: { bits: 10, per: 'perMast' }, where: 'northern-frontier', refs: ['returned-crown-and-the-tollmen#f:The toll'] },
  { id: 'rose-surety', rate: { percent: 2 }, where: 'house-alastor', refs: ['house-alastor#s3.p1'] },
  { id: 'fairweather-dues', where: 'varan-port', refs: ['trade-of-the-icy-expanse#f:Dues'] },
  { id: 'registry-tenth', rate: { percent: 10 }, where: null, refs: ['coins-and-prices#s2.p0', 'coinage#s4.p1'] },
];
const TOOL_FEES = [
  { id: 'widows-teeth-pilot', note: 'greyhaven', bits: 100 },
  { id: 'goldwind-ferry', note: 'goldwind', bits: 1 },
];

function pairSentences(en, sp) {
  const a = sentences(en).filter(s => amounts(s).length), b = sentences(sp || '').filter(s => COIN_ES.test(s));
  // One to one when both languages have as many coin sentences; otherwise the whole Spanish passage.
  return a.map((s, i) => a.length === b.length ? { en: s, es: b[i] } : { en: s, es: plain(sp || ''), esScope: 'passage' });
}

export function buildEconomy() {
  const audit = [];
  // Coins and their regional names.
  const coinFacts = factsOf('coins-and-prices').slice(0, 3).map(f => ({ label: f.label, value: f.value, ref: f.pointer }));
  const coinTable = tablesOf('coinage').filter(r => r.title.en === 'The four coins').map(r => ({ coin: pair(r.en[0], r.es[0]), metal: pair(r.en[1], r.es[1]), worth: pair(r.en[2], r.es[2]), ref: r.pointer }));
  const regionalNames = tablesOf('coins-and-prices').filter(r => r.headers.en.join() === 'Region,Gold,Silver,Copper').map(r => ({ region: pair(r.en[0], r.es[0]), gold: pair(r.en[1], r.es[1]), silver: pair(r.en[2], r.es[2]), copper: pair(r.en[3], r.es[3]), ref: r.pointer }));
  for (const c of coinTable) {
    const unit = c.coin.en.toLowerCase(), worth = amounts(c.worth.en)[0];
    if (BITS[unit] && worth) audit.push({ kind: worth.lo === BITS[unit] ? 'consistent' : 'inconsistent', note: `${c.coin.en}: "${c.worth.en}" = ${worth.lo} Bits; Coins and Prices gives ${BITS[unit]}.`, refs: [c.ref, 'coins-and-prices#/facts/0'] });
  }

  // The Price List, row by row.
  // Some sections have more than one price column (the harbor make and the proof make).
  const priceList = tablesOf('price-list').map(r => {
    const cols = r.en.slice(1).map((v, i) => ({ header: pair(r.headers.en[i + 1], r.headers.es[i + 1]), value: pair(v, r.es[i + 1]), bits: amounts(v, true).map(a => [a.lo, a.hi]) }));
    return { section: r.title, item: pair(r.en[0], r.es[0]), price: cols[0].value, prices: cols, bits: cols.flatMap(c => c.bits), ref: r.pointer };
  });
  // Other tables with coin amounts (contracts, makes, wages…).
  const tables = entries.filter(e => e.id !== 'price-list').flatMap(e => tablesOf(e.id).filter(r => r.en.some(c => amounts(c).length)).map(r => ({ entry: e.id, section: r.title, headers: r.headers, row: { en: r.en, es: r.es }, bits: r.en.flatMap(c => amounts(c, true).map(a => [a.lo, a.hi])), ref: r.pointer })));

  // Every coin amount written in the entries (facts and text), with its sentence.
  const mentions = [];
  for (const e of entries) {
    for (const f of factsOf(e.id)) { const a = amounts(f.value.en, true); if (a.length) mentions.push({ entry: e.id, kind: 'documented', text: pair(`${f.label.en}: ${f.value.en}`, `${f.label.es}: ${f.value.es}`), bits: a.map(x => [x.lo, x.hi]), ref: f.pointer }); }
    for (const b of blocksOf(e.id)) {
      const pairs = pairSentences(b.en, b.es);
      if (!pairs.length) continue;
      const rumor = b.title.en === 'Rumors';
      for (const p of pairs) mentions.push({ entry: e.id, kind: rumor ? 'rumor' : 'documented', text: { en: p.en, es: p.es }, ...(p.esScope ? { esScope: p.esScope } : {}), bits: amounts(p.en).map(x => [x.lo, x.hi]), ref: b.pointer });
    }
  }
  // Pay: the mentions that speak of wages, fees for work or income, with their period.
  const pay = mentions.filter(m => m.kind === 'documented' && WAGE.test(m.text.en)).map(m => ({ ...m, period: PERIOD.find(([, re]) => re.test(m.text.en))?.[0] || null }));

  const fees = [
    ...FEES.map(f => { const refs = f.refs.map(r => resolve(r)); return { id: f.id, where: f.where && byId[f.where] ? f.where : null, rate: f.rate || null, kind: 'documented', text: { en: refs[0].kind === 'fact' ? `${refs[0].label.en}: ${refs[0].en}` : refs[0].en, es: refs[0].kind === 'fact' ? `${refs[0].label.es}: ${refs[0].es}` : refs[0].es }, refs: refs.map(r => r.pointer) }; }),
    ...TOOL_FEES.map(f => { const n = adv.travel.notes[f.note]; return { id: f.id, where: f.note, rate: { bits: f.bits, per: 'flat' }, kind: 'tool', text: pair(n, AES[n] ?? null), refs: [`adventurers.json#travel.notes.${f.note}`] }; }),
  ];

  // Passage fares on the Price List against the passage tool (daily rate × days of the legs).
  const mode = id => adv.travel.modes.find(m => m.id === id).bits;
  const leg = (a, b) => adv.travel.legs.find(l => l[0] === a && l[1] === b)?.[2];
  // As the passage tool does: a cabin costs a fifth more on any leg that starts or ends in the Icy Expanse.
  const icy = id => adv.travel.ports.find(p => p.id === id)?.region === 'Icy Expanse';
  const fareChecks = [
    ['Ironfort to Goldwind', ['ironfort', 'goldwind']],
    ['Goldwind to Southhaven', ['goldwind', 'southhaven']],
    ['Southhaven to Varan Port', ['southhaven', 'varan-port']],
    ['Tip to tip', ['ironfort', 'goldwind', 'southhaven', 'varan-port', 'snowvah']],
  ];
  for (const [label, path] of fareChecks) {
    const row = priceList.find(r => r.item.en.startsWith(label));
    if (!row) continue;
    let days = 0, c = 0;
    for (let i = 0; i + 1 < path.length; i++) { const n = leg(path[i], path[i + 1]) || 0; days += n; c += n * mode('cabin') * (icy(path[i]) || icy(path[i + 1]) ? adv.travel.ice : 1); }
    c = Math.round(c);
    const [deck, cabin] = row.prices[0].bits, d = days * mode('rations');
    const near = (v, [lo, hi]) => v >= lo * 0.9 && v <= hi * 1.1, inside = (v, [lo, hi]) => v >= lo && v <= hi;
    const ok = deck && cabin && near(d, deck) && near(c, cabin), exact = ok && inside(d, deck) && inside(c, cabin);
    audit.push({ kind: exact ? 'consistent' : ok ? 'rounded' : 'inconsistent', note: `${row.item.en}: ${days} days × ${mode('rations')} Bits = ${d} Bits on deck (list: ${deck?.join('–')}), ${mode('cabin')} Bits a day in a cabin, a fifth more on legs to or from the ice = ${c} Bits (list: ${cabin?.join('–')}).`, refs: [row.ref, 'adventurers.json#travel.modes'] });
  }
  // Daily rates on the Price List against the passage tool.
  for (const [item, id] of [['Deck passage, bring your own food', 'deck'], ['Deck passage with ship', 'rations'], ['Cabin passage', 'cabin']]) {
    const row = priceList.find(r => r.item.en.startsWith(item));
    if (row) audit.push({ kind: row.prices[0].bits[0]?.[0] === mode(id) ? 'consistent' : 'inconsistent', note: `${row.item.en}: ${row.price.en} on the Price List; the passage tool charges ${mode(id)} Bits a day.`, refs: [row.ref] });
  }
  // The merchant ledger's wage presets against Jobs and Wages.
  const jw = factsOf('jobs-and-wages');
  const presets = [['laborer', 100, 3], ['journeyman', 200, 4], ['master (lower)', 400, 5], ['master (upper)', 600, 5]];
  for (const [who, bits, i] of presets) {
    // The amount quoted "a month" in the fact (a fact can also give a day, a Cycle and a year).
    const f = jw[i], all = f ? amounts(f.value.en) : [], a = all.find(x => /^\s*a month/.test(f.value.en.slice(f.value.en.indexOf(x.text) + x.text.length))) || all[0];
    const ok = a && (bits === a.lo || bits === a.hi);
    audit.push({ kind: ok ? 'consistent' : 'inconsistent', note: `Merchant ledger preset, ${who}: ${bits} Bits a month; Jobs and Wages "${f?.label.en}: ${f?.value.en}".`, refs: [f?.pointer].filter(Boolean) });
  }
  const cp = factsOf('coins-and-prices'), dayF = cp.find(f => f.key === "Laborer's day"), monthF = cp.find(f => f.key === "Laborer's month");
  const day = dayF && amounts(dayF.value.en)[0], month = monthF && amounts(monthF.value.en)[0];
  if (day && month) audit.push({ kind: 'rounded', note: `A laborer's ${day.lo} Bits a day over a 36-day month is ${day.lo * 36} Bits; the month is quoted as ${month.lo} Bits. Both are as written; the tools use the monthly quote.`, refs: [dayF.pointer, monthF.pointer, 'jobs-and-wages#/facts/0'] });

  // The trade catalogue: documented quotes, single references, and the estimates the tools mark.
  const goods = trade.goods.filter(g => g.name);
  const regionsShort = ['Frontier', 'Heartland', 'South', 'Ice'];
  const missing = regionsShort.map((r, i) => ({ region: r, without: goods.filter(g => g.prices && g.prices[i] == null).length }));
  const estimates = Object.entries(trade.estimateAnchors || {}).map(([id, [region, bits, en, sp]]) => ({ id, region: regionsShort[region], bits, unit: pair(en || goods.find(g => g.id === id)?.name[0] || id, sp || goods.find(g => g.id === id)?.name[1] || null), kind: 'estimate', source: `trade-catalog.js#estimateAnchors.${id}` }));
  // Goods the catalogue sources to the Price List: same price on both.
  const norm = s => String(s).toLowerCase().replace(/[’']/g, "'").replace(/\s+/g, ' ').trim();
  // The catalogue words its goods its own way, so each is matched to the Price List row sharing most words.
  const words = s => new Set(norm(s).replace(/[^a-z' ]/g, ' ').split(' ').filter(w => w.length > 2 && !['the', 'and', 'with', 'for', 'one', 'day', 'your'].includes(w)));
  const like = (a, b) => { const x = words(a), y = words(b); const n = [...x].filter(w => y.has(w)).length; return n / Math.max(1, Math.min(x.size, y.size)); };
  // A good agrees when a row sharing at least half its words carries the same amount; otherwise it is left for review.
  for (const g of goods.filter(g => g.source === 'price-list')) {
    const ref = g.reference, has = Array.isArray(ref) ? ref : ref != null ? [ref, ref] : null;
    const rows = priceList.map(r => [like(g.name[0], r.item.en), r]).filter(([x]) => x >= 0.5).sort((a, b) => b[0] - a[0]).map(([, r]) => r);
    if (!has) continue;
    const hit = rows.find(r => r.bits.some(([lo, hi]) => lo === has[0] && (has[1] == null || hi === has[1])));
    if (hit) audit.push({ kind: 'consistent', note: `"${g.name[0]}": ${JSON.stringify(ref)} Bits, as the Price List's "${hit.item.en}: ${hit.prices.map(c => c.value.en).join(' / ')}".`, refs: [hit.ref, `trade-catalog.js#${g.id}`] });
    else audit.push({ kind: 'unclear', note: `"${g.name[0]}": catalogue ${JSON.stringify(ref)} Bits; no Price List row with that amount${rows[0] ? ` (nearest: "${rows[0].item.en}: ${rows[0].price.en}")` : ''}. Check by hand.`, refs: [rows[0]?.ref, `trade-catalog.js#${g.id}`].filter(Boolean) });
  }
  for (const m of missing) audit.push({ kind: 'gap', note: `${m.without} catalogue goods with regional prices have no quote for the ${m.region}.`, refs: ['trade-catalog.js'] });
  audit.push({ kind: 'gap', note: `${goods.filter(g => !g.prices).length} of ${goods.length} catalogue goods have one reference price and no regional split; ${estimates.length} have a DM estimate that the tools mark as such.`, refs: ['trade-catalog.js'] });

  return {
    coins: { facts: coinFacts, table: coinTable, regionalNames },
    priceList, tables, mentions, pay, fees,
    trade: { goods: goods.length, withRegionalPrices: goods.filter(g => g.prices).length, missingByRegion: missing, estimates, source: 'trade-catalog.js' },
    audit,
  };
}
