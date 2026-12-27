// The Working Account of the Reckoners' Hall, by the Atlas entry `working-account` (approved by Kafeii, 21 December):
// 250 Anchors or more in ten books, a result with 2d6 for each book at the two Share-outs of the year, the Hall's
// tenth, an agent for an Anchor a month and the agent's letter. The Share-out day is from `coinsday-reading`: the last
// Coinsday of Idel and of Okram, at the noon bell. Everything is counted here; the narrator only hears about it.
// Not yet in the game: the black line, the Krysta checkbook and the black signet.
import { DAYS_IN_YEAR, ATLAS_YEAR, CYCLE_LENGTH, MONTH_LENGTH, MINUTES_PER_DAY, OPENING_MINUTE } from './calendar.mjs';

export const ANCHOR = 100;
export const RULES = Object.freeze({ least: 250 * ANCHOR, book: 50 * ANCHOR, fee: 5 * ANCHOR, wait: 10 * MINUTES_PER_DAY, dice: 60 });
const p = (en, es) => ({ en, es });
export const BOOKS = Object.freeze([
  ['paper', p('The Paper Book', 'El Cuaderno del Papel'), 'steady', p('the Council’s notes and the guilds’ bonds', 'las notas del Consejo y los bonos de los gremios')],
  ['stone', p('The Stone Book', 'El Cuaderno de la Piedra'), 'steady', p('rents: warehouses, coffee-houses, half a street in Silverport', 'rentas: almacenes, casas de café, media calle de Puerto Plata')],
  ['cup', p('The Cup Book', 'El Cuaderno de la Copa'), 'steady', p('vineyards, stillhouses and brightleaf', 'viñas, destilerías y hoja clara')],
  ['harbor', p('The Harbor Book', 'El Cuaderno del Puerto'), 'lively', p('ships, shipyards, rope, and forty voyages at a time', 'barcos, astilleros, cuerda y cuarenta viajes a la vez')],
  ['granary', p('The Granary Book', 'El Cuaderno del Granero'), 'lively', p('grain and salt, bought before the harvest', 'grano y sal, comprados antes de la cosecha')],
  ['herd', p('The Herd Book', 'El Cuaderno de la Manada'), 'lively', p('aurocs, goats and wrack cows', 'uros, cabras y vacas del alga')],
  ['silk', p('The Silk Book', 'El Cuaderno de la Seda'), 'lively', p('cloth, scent and next season’s coats', 'telas, perfumes y los abrigos de la próxima temporada')],
  ['hunters', p('The Hunters’ Book', 'El Cuaderno de los Cazadores'), 'wild', p('a sponsor’s share in Hunter companies', 'la parte del patrocinador en compañías de Cazadores')],
  ['wreck', p('The Wreck Book', 'El Cuaderno de los Naufragios'), 'wild', p('salvage claims on ships nobody has found yet', 'reclamos de rescate de barcos que nadie ha encontrado')],
  ['bold', p('The Bold Book', 'El Cuaderno Audaz'), 'wild', p('Krysta brokers, whalers and other wild concerns', 'corredores de Krysta, balleneros y otros negocios bravos')],
].map(([id, name, temper, what]) => Object.freeze({ id, name, temper, what })));
const IDS = BOOKS.map(b => b.id), bookOf = id => BOOKS.find(b => b.id === id);
// edge: 'plus' adds 1 to the roll, 'floor' makes any roll below 5 a 5, 'net' never loses more than 20, 'doubles' count twice.
export const AGENTS = Object.freeze([
  ['grey', p('Wilmot Grey', 'Wilmot Gris'), 'paper', 'plus'], ['deepledger', p('Grunda Deepledger', 'Grunda Librohondo'), 'stone', 'plus'], ['dell', p('Hortense Dell', 'Hortense Dell'), 'cup', 'plus'],
  ['tarn', p('Captain Ines Tarn', 'La capitana Ines Tarn'), 'harbor', 'floor'], ['reed', p('Dunstan Reed', 'Dunstan Junco'), 'granary', 'floor'], ['threebit', p('Zilpa Threebit', 'Zilpa Tresolas'), 'herd', 'floor'], ['ruche', p('Valentin Ruche', 'Valentin Volante'), 'silk', 'floor'],
  ['tassel', p('Rufus Tassel', 'Rufus Borla'), 'hunters', 'net'], ['fathom', p('Merta Fathom', 'Merta Braza'), 'wreck', 'net'], ['bright', p('Cosmo Bright', 'Cosmo Brillante'), 'bold', 'doubles'], ['blot', p('Blot', 'Borrón'), null, 'plus'],
].map(([id, name, book, edge]) => Object.freeze({ id, name, book, edge })));
const TABLE = { steady: [-4, 0, 2, 3, 4, 5, 8], lively: [-15, -6, 1, 4, 8, 14, 25], wild: [-50, -20, -5, 5, 18, 35, 80] };
const row = n => n <= 2 ? 0 : n <= 4 ? 1 : n <= 6 ? 2 : n === 7 ? 3 : n <= 9 ? 4 : n <= 11 ? 5 : 6;
export const LETTERS = Object.freeze([
  p('Your grain ship is being held at Southhaven. The captain says the papers are missing. The papers say the captain is.', 'Tienen retenido tu barco de grano en Puerto Sur. El capitán dice que faltan los papeles. Los papeles dicen que falta el capitán.'),
  p('One of your cows has taken first ribbon at the fair. Her name is Duchess. A portrait is enclosed.', 'Una de tus vacas ganó el primer listón de la feria. Se llama Duquesa. Se adjunta un retrato.'),
  p('A village has written to thank you for the bridge. You did not know you had built a bridge.', 'Un pueblo te escribe para darte las gracias por el puente. No sabías que habías construido un puente.'),
  p('The dockers of a wharf you partly own have put down their hooks. They would like to speak to the owner.', 'Los estibadores de un muelle que es en parte tuyo soltaron los ganchos. Quieren hablar con el dueño.'),
  p('Somebody has offered double for your part in one small, old ship. Nobody can say why.', 'Alguien ofrece el doble por tu parte de un barco pequeño y viejo. Nadie sabe decir por qué.'),
  p('Your money is on both sides of the same quarrel. One side has hired Hunters.', 'Tu dinero está en los dos lados del mismo pleito. Uno de los lados contrató Cazadores.'),
  p('A captain has named her ship after you, and hopes you will come and break the bottle.', 'Una capitana le puso tu nombre a su barco, y espera que vayas a romper la botella.'),
  p('The warehouse burned down. It was insured for a good deal more than it was worth, and a wreck-clerk would like a word.', 'Se quemó el almacén. Estaba asegurado por bastante más de lo que valía, y un investigador de naufragios quiere hablar contigo.'),
  p('A polite stranger asked your agent for a list of what you own. The agent refused, and was followed home.', 'Un desconocido muy educado le pidió a tu agente la lista de lo que tienes. Tu agente se negó, y lo siguieron hasta su casa.'),
  p('You own a twelfth of something the letter will not name. Come in person.', 'Eres dueño de la doceava parte de algo que la carta no quiere nombrar. Ven en persona.'),
]);

// ---- The Share-outs: the last Coinsday (the ninth day of the Cycle) of Idel and of Okram, the sixth and tenth months.
const COINSDAY = 8, dayOf = (year, ordinal) => (year - ATLAS_YEAR) * DAYS_IN_YEAR + ordinal - 1, mod = (n, m) => ((n % m) + m) % m;
const lastCoinsday = (year, month) => { let d = dayOf(year, (month + 1) * MONTH_LENGTH); while (mod(d, CYCLE_LENGTH) !== COINSDAY) d--; return d; };
export const today = s => dayOf(s.time.epoch.year, s.time.epoch.ordinal) + Math.floor((OPENING_MINUTE + s.time.elapsedMinutes) / MINUTES_PER_DAY);
const minuteNow = s => (OPENING_MINUTE + s.time.elapsedMinutes) % MINUTES_PER_DAY;
export const isNoonPast = s => minuteNow(s) >= 720;
const yearOf = day => ATLAS_YEAR + Math.floor(day / DAYS_IN_YEAR);
// The Share-outs whose noon bell has rung by now, after `since`; and the one to come.
const rung = s => minuteNow(s) >= 720 ? today(s) : today(s) - 1;
export function shareOuts(since, until) {
  const out = [];
  for (let y = yearOf(since); y <= yearOf(until); y++) for (const [month, name] of [[5, p('Idel', 'Idel')], [9, p('Okram', 'Okram')]]) { const day = lastCoinsday(y, month); if (day > since && day <= until) out.push({ day, name }); }
  return out;
}
export const nextShareOut = s => shareOuts(rung(s), rung(s) + DAYS_IN_YEAR)[0];
export const isShareOutDay = s => shareOuts(today(s) - 1, today(s)).length > 0 && minuteNow(s) >= 720;

const sum = o => Object.values(o || {}).reduce((n, x) => n + x, 0);
export const invested = a => sum(a?.books);
const int = (n, a, b) => Number.isSafeInteger(n) && n >= a && n <= b;
export function validateWorkingAccount(s, limits, fail) {
  const a = s.reckonersInvestmentAccount; if (a == null) return;
  const books = (o, least) => o && typeof o === 'object' && !Array.isArray(o) && Object.entries(o).every(([k, v]) => IDS.includes(k) && int(v, least, limits.bits));
  const KEYS = ['institution', 'registeredTurn', 'books', 'agent', 'settled', 'leave', 'pending', 'short', 'last'];
  const good = typeof a === 'object' && !Array.isArray(a) && a.institution === 'reckoners-hall' && int(a.registeredTurn, 1, s.history.turns) && Object.keys(a).every(k => KEYS.includes(k))
    && (a.books === undefined ? Object.keys(a).length === 2 : books(a.books, 1) && sum(a.books) <= limits.bits && int(a.settled, -1e6, 1e9)
      && (a.agent == null || AGENTS.some(x => x.id === a.agent.id && (x.book ? a.agent.book === undefined : IDS.includes(a.agent.book) && a.agent.book !== 'bold')))
      && (a.leave == null || books(a.leave, 1)) && (a.short === undefined || a.short === true)
      && (a.pending == null || Array.isArray(a.pending) && a.pending.length <= 12 && a.pending.every(x => int(x?.bits, 1, limits.bits) && int(x.due, 0, 1e9)))
      && (a.last == null || int(a.last.day, -1e6, 1e9) && int(a.last.turn, 0, s.history.turns) && Array.isArray(a.last.rows) && a.last.rows.length <= 10 && a.last.rows.every(r => IDS.includes(r?.book) && int(r.roll, 2, 13) && int(r.pct, -100, 200) && Number.isSafeInteger(r.bits)) && int(a.last.hall, 0, limits.bits) && int(a.last.fee, 0, RULES.fee) && Number.isSafeInteger(a.last.net) && (a.last.letter === undefined || int(a.last.letter, 1, 10))));
  if (!good) fail('Reckoners investment registration');
}

const tidy = a => { for (const k of ['leave', 'pending']) if (a[k] && !(Array.isArray(a[k]) ? a[k].length : Object.keys(a[k]).length)) delete a[k]; return a; };
const savings = (s, turn) => s.reckonersAccount ||= { institution: 'reckoners-hall', balanceBits: 0, openedTurn: turn, lastTurn: turn };
const amounts = text => { const n = String(text).split('.').map(x => /^\d{1,7}$/u.test(x) ? Number(x) * ANCHOR : NaN); return n.length === 10 && n.every(Number.isSafeInteger) ? Object.fromEntries(IDS.map((id, i) => [id, n[i]]).filter(([, v]) => v)) : null; };
const nameList = (o, money, l) => Object.entries(o).map(([k, v]) => bookOf(k).name[l] + ' ' + money(v, l)).join(', ');
// bank:investment:fund:<savings|purse>:<ten amounts in Anchors>, call:<now|next>:<ten amounts>, agent:<id|none>[:<book>]
export function applyInvestment(s, id, turn, { limits, money, spendPurse }) {
  const [, , op, x, y] = id.split(':'), old = s.reckonersInvestmentAccount, a = old?.books ? structuredClone(old) : { institution: 'reckoners-hall', registeredTurn: old?.registeredTurn || turn, books: {}, settled: rung(s) };
  if (op === 'fund') {
    const put = amounts(y), total = sum(put); if (!put || !total || !['savings', 'purse'].includes(x)) return { error: 'bank_invalid_amount' };
    for (const [k, v] of Object.entries(put)) { a.books[k] = (a.books[k] || 0) + v; if (a.books[k] < RULES.book) return { error: 'bank_invest_book' }; }
    if (invested(a) < RULES.least) return { error: 'bank_invest_minimum' };
    if (total > (x === 'savings' ? s.reckonersAccount?.balanceBits || 0 : s.purse.bits) || invested(a) > limits.bits) return { error: 'bank_insufficient_funds' };
    if (x === 'savings') { s.reckonersAccount.balanceBits -= total; s.reckonersAccount.lastTurn = turn; } else spendPurse(total);
    delete a.short; s.reckonersInvestmentAccount = tidy(a);
    const next = nextShareOut(s), days = next.day - today(s), from = { en: x === 'savings' ? 'your savings' : 'your purse', es: x === 'savings' ? 'tus ahorros' : 'tu bolsa' };
    return { label: p('Put ' + money(total, 'en') + ' to work', 'Pon a trabajar ' + money(total, 'es')), fact: p((old?.books ? 'The Gallery adds to your working account: ' : 'The Gallery opens your working account: ') + nameList(put, money, 'en') + '. It came out of ' + from.en + '. The next Share-out is in ' + days + ' days, in ' + next.name.en + '. The money can grow or shrink.', (old?.books ? 'La Galería añade a tu cuenta que trabaja: ' : 'La Galería abre tu cuenta que trabaja: ') + nameList(put, money, 'es') + '. Salió de ' + from.es + '. El próximo Reparto es en ' + days + ' días, en ' + next.name.es + '. El dinero puede crecer o perderse.') };
  }
  if (!old?.books) return { error: 'bank_invest_none' };
  if (op === 'call') {
    const take = amounts(y), total = sum(take); if (!take || !total || !['now', 'next'].includes(x)) return { error: 'bank_invalid_amount' };
    for (const [k, v] of Object.entries(take)) { const left = (a.books[k] || 0) - (x === 'next' ? a.leave?.[k] || 0 : 0) - v; if (left < 0) return { error: 'bank_insufficient_funds' }; }
    if (x === 'next' && !isShareOutDay(s)) {
      a.leave = { ...(a.leave || {}) }; for (const [k, v] of Object.entries(take)) a.leave[k] = (a.leave[k] || 0) + v;
      s.reckonersInvestmentAccount = a; const next = nextShareOut(s);
      return { label: p('Call back ' + money(total, 'en') + ' at the Share-out', 'Pide sacar ' + money(total, 'es') + ' en el Reparto'), fact: p('The Gallery notes it: ' + money(total, 'en') + ' will go to your savings at the Share-out of ' + next.name.en + ', free. Until then it keeps working.', 'La Galería lo anota: ' + money(total, 'es') + ' pasarán a tus ahorros en el Reparto de ' + next.name.es + ', gratis. Hasta entonces siguen trabajando.') };
    }
    for (const [k, v] of Object.entries(take)) { a.books[k] -= v; if (!a.books[k]) delete a.books[k]; if (a.leave?.[k] > (a.books[k] || 0)) { if (a.books[k]) a.leave[k] = a.books[k]; else delete a.leave[k]; } }
    if (isShareOutDay(s)) {
      const acc = savings(s, turn); if (acc.balanceBits + total > limits.bits) return { error: 'bank_insufficient_funds' }; acc.balanceBits += total; acc.lastTurn = turn; settleShape(s, a);
      return { label: p('Call back ' + money(total, 'en'), 'Saca ' + money(total, 'es')), fact: p('It is the Share-out: ' + money(total, 'en') + ' go back to your savings, free.', 'Es el Reparto: ' + money(total, 'es') + ' vuelven a tus ahorros, gratis.') };
    }
    if ((a.pending || []).length >= 12) return { error: 'bank_invalid_amount' };
    const cut = Math.ceil(total / 10), bits = total - cut; a.pending = [...(a.pending || []), { bits, due: s.time.elapsedMinutes + RULES.wait }]; settleShape(s, a);
    return { label: p('Sell ' + money(total, 'en') + ' in a hurry', 'Vende con prisa ' + money(total, 'es')), fact: p('The Hall sells in a hurry. One in ten is lost: ' + money(cut, 'en') + '. In a Cycle, ten days, ' + money(bits, 'en') + ' will be in your savings.', 'La Casa vende con prisa. Se pierde uno de cada diez: ' + money(cut, 'es') + '. En un Ciclo, diez días, tendrás ' + money(bits, 'es') + ' en tus ahorros.') };
  }
  if (op === 'agent') {
    if (x === 'none') { if (!a.agent) return { error: 'bank_invalid_amount' }; delete a.agent; s.reckonersInvestmentAccount = a; return { label: p('Let your agent go', 'Despide a tu agente'), fact: p('Your account has no agent now. There will be no more letters, and no fee.', 'Tu cuenta ya no tiene agente. No habrá más cartas ni más pago.') }; }
    const g = AGENTS.find(q => q.id === x); if (!g || (g.book ? y !== undefined : !IDS.includes(y) || y === 'bold')) return { error: 'bank_invalid_amount' };
    a.agent = { id: g.id, ...(g.book ? {} : { book: y }) }; s.reckonersInvestmentAccount = a;
    return { label: p(g.name.en + ' looks after your account', g.name.es + ' lleva tu cuenta'), fact: p(g.name.en + ' is your agent now, for ' + bookOf(g.book || y).name.en + '. The fee is 1 Anchor a month, taken as 5 at each Share-out, and a letter will find you wherever you are.', g.name.es + ' lleva ahora tu cuenta, para ' + bookOf(g.book || y).name.es + '. Cobra 1 Ancla al mes, que se descuenta de a 5 en cada Reparto, y una carta te encontrará donde estés.') };
  }
  return { error: 'bank_invalid_amount' };
}
// An emptied account closes; what is still on its way to the savings keeps it on the books.
function settleShape(s, a) { tidy(a); if (!Object.keys(a.books).length && !a.pending) delete s.reckonersInvestmentAccount; else s.reckonersInvestmentAccount = a; }

export function result(book, a, b, agent) {
  const g = AGENTS.find(x => x.id === agent?.id), mine = g && (g.book || agent.book) === book;
  let roll = a + b; if (mine && g.edge === 'plus') roll++; if (mine && g.edge === 'floor') roll = Math.max(5, roll);
  let pct = TABLE[bookOf(book).temper][row(Math.min(12, roll))];
  if (mine && g.edge === 'net') pct = Math.max(-20, pct);
  if (mine && g.edge === 'doubles' && a === b) pct = Math.max(-100, pct * 2);
  return { roll, pct };
}
// Whatever has fallen due by the save's clock. `dice` is a list of d20 of this turn, the server's own.
export function runShareOuts(s, turn, dice, { limits, money }) {
  const a = s.reckonersInvestmentAccount; if (!a?.books) return null;
  const notes = [], bank = () => savings(s, turn), credit = bits => { const acc = bank(); acc.balanceBits = Math.min(limits.bits, acc.balanceBits + bits); acc.lastTurn = turn; };
  const due = (a.pending || []).filter(x => x.due <= s.time.elapsedMinutes);
  if (due.length) { const bits = due.reduce((n, x) => n + x.bits, 0); a.pending = a.pending.filter(x => !due.includes(x)); credit(bits); notes.push(p('The Reckoners have finished selling: ' + money(bits, 'en') + ' are in your savings.', 'Los Tesoreros terminaron de vender: ' + money(bits, 'es') + ' ya están en tus ahorros.')); }
  const pool = [...dice], d6 = () => { while (pool.length) { const n = pool.shift(); if (n <= 18) return (n - 1) % 6 + 1; } return 3 + turn % 2; }, d10 = () => pool.length ? (pool.shift() - 1) % 10 + 1 : turn % 10 + 1;
  for (const out of shareOuts(a.settled, rung(s))) {
    a.settled = out.day; if (!Object.keys(a.books).length) continue;
    const rows = IDS.filter(k => a.books[k]).map(book => { const r = result(book, d6(), d6(), a.agent); return { book, ...r, bits: Math.trunc(a.books[book] * r.pct / 100) }; });
    const all = rows.reduce((n, r) => n + r.bits, 0), won = rows.reduce((n, r) => n + Math.max(0, r.bits), 0), hall = all > 0 ? Math.floor(all / 10) : 0, fee = a.agent ? RULES.fee : 0;
    // What a book loses is gone from that book; what the books earn is paid into the savings, less the tenth and the fee.
    for (const r of rows) if (r.bits < 0) { a.books[r.book] += r.bits; if (a.books[r.book] <= 0) delete a.books[r.book]; }
    let paid = won - hall - fee;
    if (paid >= 0) credit(paid); else { const acc = bank(), take = Math.min(acc.balanceBits, -paid); acc.balanceBits -= take; acc.lastTurn = turn; paid += take; for (const k of Object.keys(a.books).sort((x, y) => a.books[y] - a.books[x])) { if (paid >= 0) break; const cut = Math.min(a.books[k], -paid); a.books[k] -= cut; paid += cut; if (!a.books[k]) delete a.books[k]; } }
    const letter = a.agent ? d10() : undefined, net = all - hall - fee;
    a.last = { day: out.day, turn, rows, hall, fee, net, ...(letter ? { letter } : {}) };
    // Orders left for this day, free.
    let back = 0; for (const [k, v] of Object.entries(a.leave || {})) { const t = Math.min(v, a.books[k] || 0); back += t; if (t) { a.books[k] -= t; if (!a.books[k]) delete a.books[k]; } } delete a.leave; if (back) credit(back);
    // Under 250 there is until the next Share-out to fill it up; then it goes back to sleep.
    let asleep = 0; if (Object.keys(a.books).length && invested(a) < RULES.least) { if (a.short) { asleep = invested(a); a.books = {}; credit(asleep); } else a.short = true; } else delete a.short;
    const line = l => rows.map(r => bookOf(r.book).name[l] + ' ' + (r.bits < 0 ? '−' : '+') + money(Math.abs(r.bits), l)).join('; ');
    const end = l => (net < 0 ? (l === 'es' ? 'Pérdida' : 'Loss') : (l === 'es' ? 'Ganancia' : 'Gain')) + (l === 'es' ? ' neta: ' : ' after the Hall’s tenth and fees: ') + money(Math.abs(net), l) + '.';
    notes.push(p('The Share-out of ' + out.name.en + '. ' + line('en') + '. ' + end('en') + (back ? ' ' + money(back, 'en') + ' went back to your savings, as you asked.' : '') + (asleep ? ' The account was still under 250 Anchors: ' + money(asleep, 'en') + ' went back to your savings.' : a.short ? ' The account is under 250 Anchors. You have until the next Share-out to fill it.' : '') + (letter ? ' A letter from ' + AGENTS.find(g => g.id === a.agent.id).name.en + ': “' + LETTERS[letter - 1].en + '”' : ''),
      'El Reparto de ' + out.name.es + '. ' + line('es') + '. ' + end('es') + (back ? ' ' + money(back, 'es') + ' volvieron a tus ahorros, como pediste.' : '') + (asleep ? ' La cuenta seguía por debajo de 250 Anclas: ' + money(asleep, 'es') + ' volvieron a tus ahorros.' : a.short ? ' La cuenta quedó por debajo de 250 Anclas. Tienes hasta el próximo Reparto para completarla.' : '') + (letter ? ' Una carta de ' + AGENTS.find(g => g.id === a.agent.id).name.es.replace(/^La /u, 'la ') + ': «' + LETTERS[letter - 1].es + '»' : '')));
  }
  settleShape(s, a);
  return notes.length ? p(notes.map(x => x.en).join(' '), notes.map(x => x.es).join(' ')) : null;
}
export function investmentView(s) {
  const a = s.reckonersInvestmentAccount, next = nextShareOut(s), day = today(s);
  return { registered: Boolean(a?.books), investedBits: invested(a), leastBits: RULES.least, leastBookBits: RULES.book, feeBits: RULES.fee,
    books: BOOKS.map(b => ({ ...b, bits: a?.books?.[b.id] || 0, leaving: a?.leave?.[b.id] || 0 })), agents: AGENTS, agent: a?.agent || null, next: { days: next.day - day, name: next.name }, shareOutDay: isShareOutDay(s),
    pending: (a?.pending || []).map(x => ({ bits: x.bits, days: Math.max(0, Math.ceil((x.due - s.time.elapsedMinutes) / MINUTES_PER_DAY)) })), short: Boolean(a?.short),
    last: a?.last ? { rows: a.last.rows.map(r => ({ ...r, name: bookOf(r.book).name })), hall: a.last.hall, fee: a.last.fee, net: a.last.net, letter: a.last.letter ? LETTERS[a.last.letter - 1] : null } : null };
}
// What the narrator may know. No sums to invent, no promise of gain.
export function investmentContext(s, lang, atBank) {
  const a = s.reckonersInvestmentAccount, next = nextShareOut(s), fresh = a?.last?.letter && s.history.turns - a.last.turn <= 2;
  return { open: Boolean(a?.books), ...(a?.books ? { investedBits: invested(a), books: Object.keys(a.books).map(k => bookOf(k).name[lang]) } : {}), ...(a?.agent ? { agent: AGENTS.find(g => g.id === a.agent.id).name[lang] } : {}), daysToShareOut: next.day - today(s),
    ...(fresh ? { letterJustArrived: LETTERS[a.last.letter - 1][lang] } : {}), ...(atBank ? { terms: 'The Gallery, under the roof of the Hall: 250 Anchors or more among ten books, at least 50 in each; results at the Share-outs of Idel and Okram, never promised; the Hall keeps a tenth of gains; an agent costs 1 Anchor a month. The player opens and changes it in the Bank panel: no money moves in the story.' } : {}) };
}
