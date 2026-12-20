// Krysta appraiser check. Run from the repository root: node tests/krysta-check.mjs
// Loads adventurers-krysta.js (no browser needed) and checks that its prices match the Atlas price
// list, follow the color rules in the `krysta` entry, and that random stones are always valid.
// Exit code 1 means something needs fixing before you push.
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const read = file => readFileSync(new URL('../' + file, import.meta.url), 'utf8');
const ctx = { window: {}, console, localStorage: { getItem: () => null, setItem: () => {} } };
vm.runInNewContext(read('adventurers-krysta.js'), ctx);
const K = ctx.window.KalvatarKrysta;
let failures = 0, checks = 0;
const ok = (cond, msg) => { checks++; if (!cond) { failures++; console.log('FAIL', msg); } };
const eq = (got, want, msg) => ok(got === want, `${msg}: got ${JSON.stringify(got)}, want ${JSON.stringify(want)}`);
const A = n => n * 100; // Anchors to Bits

// The price list's own Krysta figures (trade-catalog.js, source price-list).
const trade = read('trade-catalog.js');
const ref = id => Number(new RegExp(`id:'${id}'[^\\n]*?reference:\\[?(\\d+)`).exec(trade)?.[1]);
eq(K.appraise({ circle: 1, craft: 'refined' }).bits, ref('krysta-battery-small'), 'small refined battery matches the price list');
const worked = K.appraise({ circle: 1, craft: 'worked' }).bits;
ok(Math.abs(worked - ref('krysta-battery-worked')) <= ref('krysta-battery-worked') * .15, 'worked battery within 15% of the price list');
ok(K.appraise({ circle: 1, craft: 'masterpiece' }).bits >= ref('krysta-masterpiece') * .85, 'first-circle masterpiece near the price list floor');
const raw = K.appraise({ circle: 1, craft: 'raw' }).bits;
ok(raw >= A(2) && raw <= A(10), 'raw thumb of Krysta is 2 to 10 Anchors');

// Worked examples given to Kafeii on 20 Dec 2026.
let a = K.appraise({ circle: 3, craft: 'worked', purity: 'slight', papers: 'registered' });
eq(a.bits, A(270), 'clear, third circle, worked, slight inclusions');
eq(a.tithe, A(27), 'Registry tenth');
eq(a.legal, A(297), 'price with the tenth');
eq(K.appraise({ circle: 3, color: 'red', craft: 'refined' }).bits, A(12), 'red, third circle, refined');
eq(K.appraise({ circle: 1, craft: 'masterpiece' }).bits, A(900), 'clear first-circle masterpiece');

// Size doubles per circle.
for (let c = 2; c <= 9; c++) eq(K.appraise({ circle: c }).bits, 2 * K.appraise({ circle: c - 1 }).bits, `circle ${c} doubles circle ${c - 1}`);

// Color rules.
for (const color of ['red', 'yellow', 'blue']) {
  eq(K.appraise({ circle: 2, color }).kind, 'full', `${color} is a full color`);
  eq(K.appraise({ circle: 2, color, specialist: true }).bits, 2 * K.appraise({ circle: 2, color }).bits, `${color}: a specialist buyer pays double`);
}
for (const color of ['orange', 'green', 'violet']) {
  a = K.appraise({ circle: 7, color });
  eq(a.kind, 'mixed', `${color} is intermediate`);
  eq(a.circle, 3, `${color} is capped at the third circle`);
  ok(a.notes.includes('capped'), `${color} cap is noted`);
  ok(K.appraise({ circle: 2, color, specialist: true }).bits === K.appraise({ circle: 2, color }).bits, `${color}: no specialist bonus`);
  ok(K.appraise({ color, craft: 'masterpiece' }).notes.includes('mixed-masterpiece'), `${color} masterpiece is flagged`);
}
ok(K.appraise({ color: 'clear', circle: 2 }).bits > K.appraise({ color: 'red', circle: 2, specialist: true }).bits, 'clear beats any colored stone of the same size');
eq(K.appraise({ color: 'red', purity: 'cloudy' }).bits, K.appraise({ color: 'red' }).bits, 'purity only counts for clear stones');
eq(K.appraise({ craft: 'raw', maker: 'famous' }).bits, K.appraise({ craft: 'raw' }).bits, 'raw stone has no maker');

// Papers.
a = K.appraise({ circle: 4, papers: 'dark' });
eq(a.dark[0], Math.round(a.bits * 1.5), 'dark glass low end');
eq(a.dark[2], a.bits * 3, 'dark glass high end');
eq([1, 2, 3, 4, 5, 6].map(K.darkFactor).join(','), '1.5,1.5,2,2,3,3', 'd6 for dark glass');
eq(a.shop, a.bits / 2, 'a shop pays half');

// Money and wages.
eq(K.money(A(12), false), '12 Anchors', 'money: Anchors');
eq(K.money(120, true), '1 Ancla y 2 Mareas', 'money: mixed coins, Spanish');
eq(K.money(1, false), '1 Bit', 'money: one Bit');
eq(K.money(A(7680), true), '7,680 Anclas', 'money: thousands');
eq(K.wages(A(297), false), 'about 30 years of a laborer’s pay', 'wages: years');
eq(K.wages(A(6), true), 'unos 6 meses de jornal', 'wages: months');

// Random stones are always valid and obey the rules.
let seed = 7;
const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
for (let i = 0; i < 2000; i++) {
  const s = K.randomStone(rand), r = K.appraise(s);
  ok(r.bits > 0, 'random stone has a price');
  if (r.kind === 'mixed') ok(s.circle <= 3, 'random intermediate stone stays small');
  if (r.kind !== 'clear') ok(s.craft !== 'masterpiece', 'random colored stone is never a masterpiece');
  if (s.craft === 'raw') ok(s.maker === 'none', 'random raw stone has no maker');
}

// Wired into Adventurers and the page.
const adv = read('adventurers.js'), index = read('index.html');
ok(adv.includes('["krysta", "#adventurers/krysta", "Krysta appraiser", "Tasador de Krysta"]'), 'tool is listed in Adventurers');
ok(adv.includes("window.KalvatarKrysta.render("), 'route renders the appraiser');
ok(/<script src="adventurers-krysta\.js\?v=\d+" defer><\/script><script src="adventurers\.js/.test(index), 'script loads before adventurers.js');
ok(!/—/.test(read('adventurers-krysta.js')), 'no em-dashes in the appraiser');

console.log(failures ? `${failures} of ${checks} Krysta checks failed` : `All ${checks} Krysta checks pass`);
process.exit(failures ? 1 : 0);
