// Houses, workshops and hulls a player can own. Prices and rents are the Atlas's own (`houses-and-rents`, `price-list`,
// `house-vanris`, `work-at-sea`, `jobs-and-wages`): a house sells for about fifteen years of its rent, rent is counted
// by the month and collected each Coinsday, a storm repair is a tenth of the hull. What a boat or a workshop earns is
// game design (Flare, 27 December), built on two Atlas figures: a quarter of a fishing sloop makes about an Anchor a
// month and double in a good one; a master craftsman earns 4 to 6 Anchors and a journeyman costs 2.
// Everything is counted here. The narrator only hears about it.
import { CYCLE_LENGTH, MONTH_LENGTH } from './calendar.mjs';
import { today, isNoonPast } from './working-account.mjs';
import { editPersonalPlace } from './personal-places.mjs';
import { outlook } from './ship-master.mjs';
import { leaveShip, runWages, shipBusy, shipNote, shipOrder, shipView, validMarket, validShip } from './ship.mjs';

const p = (en, es) => ({ en, es }), O = 1000, A = 100, T = 10;
export const HOLDING_LIMIT = 12, HOLDING_DICE = 240;
const TOWNS = ['ironfort', 'bastion', 'frosthold', 'greyhaven', 'silverport', 'southhaven', 'stormreach', 'sunhold', 'saltreach', 'black-harbor', 'aurelion'];
const PORTS = ['frosthold', 'greyhaven', 'silverport', 'southhaven', 'stormreach', 'saltreach', 'black-harbor'];
const house = (id, name, price, rent, site, extra = {}) => ({ id, type: 'house', name, price, month: rent, site, ...extra });
const hull = (id, name, price, extra = {}) => ({ id, type: 'hull', name, price, month: price / 40, ...extra });
export const KINDS = Object.freeze([
  house('tangle-cottage', p('A cottage in the Tangle', 'Una casita en la Maraña'), 5 * O, 33, 'commons-harbor'),
  house('commons-cottage', p('A cottage in the Commons', 'Una casita en el Común'), 15 * O, A, 'commons-harbor'),
  house('commons-workshop', p('A craftsman’s house with a workshop, in the Commons', 'Una casa de artesano con taller, en el Común'), 30 * O, 2 * A, 'commons-harbor', { workshop: true }),
  house('old-quarter-house', p('A town house in the old quarter', 'Una casa de ciudad en el barrio viejo'), 90 * O, 6 * A, 'old-quarter'),
  house('banking-house', p('A town house in the banking quarter', 'Una casa de ciudad en el barrio de la banca'), 150 * O, 10 * A, 'banking-quarter'),
  house('heights-house', p('A town house in the upper rings', 'Una casa de ciudad en los anillos altos'), 225 * O, 15 * A, 'vol-kaern-heights'),
  house('town-workshop', p('A craftsman’s house with a workshop', 'Una casa de artesano con taller'), 8 * O, 5 * T, null, { workshop: true, towns: TOWNS, small: true }),
  hull('sloop', p('A fishing sloop', 'Un balandro de pesca'), 4 * O),
  hull('coaster', p('A coasting merchantman, one mast', 'Un mercante costero, de un mástil'), 200 * O),
  hull('merchantman', p('An ocean merchantman, three masts', 'Un mercante oceánico, de tres mástiles'), 1000 * O),
  hull('storm-hull', p('An ocean merchantman with a Vanris storm-hull', 'Un mercante oceánico con casco de tormenta Vanris'), 1200 * O, { ports: ['stormreach'], sound: true }),
].map(Object.freeze));
export const TRADES = Object.freeze([['bakery', p('bakery', 'panadería')], ['cobbler', p('cobbler’s', 'zapatería')], ['tailor', p('tailor’s', 'sastrería')], ['chandler', p('chandlery', 'cerería')], ['carpenter', p('carpenter’s', 'carpintería')], ['smithy', p('smithy', 'herrería')]].map(([id, name]) => Object.freeze({ id, name })));
export const kindOf = id => KINDS.find(k => k.id === id), USES = ['let', 'own', 'run'], int = (n, a, b) => Number.isSafeInteger(n) && n >= a && n <= b;
// What a workshop run by a hired journeyman brings a month: a master's takings, less the wages.
const shop = k => k.small ? { takings: 175, wage: A } : { takings: 5 * A, wage: 2 * A };

const quiet = s => s.status === 'active' && !s.pendingCheck && !s.combat;
export function soldHere(s, k) {
  const at = s.location.placeId, site = s.location.siteId;
  if (k.type === 'house') return k.towns ? k.towns.includes(at) : at === 'goldwind';
  return k.ports ? k.ports.includes(at) : PORTS.includes(at) || at === 'goldwind' && site === 'sentinel-docks';
}
const typical = h => { const k = kindOf(h.kind), m = shop(k); return h.use === 'own' ? 0 : h.use === 'run' ? m.takings - m.wage : k.month; };
const resale = h => Math.max(0, Math.floor(kindOf(h.kind).price * 9 / 10) - (h.owed || 0));
const label = (h, l) => (h.ship ? h.ship.name + ', ' : '') + kindOf(h.kind).name[l] + (h.trade ? ' (' + TRADES.find(t => t.id === h.trade).name[l] + ')' : '');

export function validateHoldings(s, world, limits, fail) {
  const x = s.holdings; if (x == null) return;
  const ids = new Set(), good = typeof x === 'object' && !Array.isArray(x) && Object.keys(x).every(k => ['n', 'list', 'last', 'sold'].includes(k)) && validMarket(world, x.sold) && int(x.n, 1, 1e6) && Array.isArray(x.list) && x.list.length <= HOLDING_LIMIT && x.list.every(h => {
    const k = kindOf(h?.kind); if (!k || !/^h\d{1,7}$/u.test(h.id) || Number(h.id.slice(1)) > x.n || ids.has(h.id)) return false; ids.add(h.id);
    return Object.keys(h).every(q => ['id', 'kind', 'placeId', 'use', 'trade', 'paid', 'boughtTurn', 'owed', 'home', 'ship'].includes(q)) && world.isPlace(h.placeId) && USES.includes(h.use) && (k.type === 'house' ? h.ship === undefined : h.use === 'let' ? h.ship === undefined : h.use === 'own' && validShip(s, world, h, limits)) && (h.use === 'run' ? Boolean(k.workshop) && TRADES.some(t => t.id === h.trade) : h.trade === undefined)
      && int(h.paid, -1e6, 1e9) && int(h.boughtTurn, 1, s.history.turns) && (h.owed === undefined || int(h.owed, 1, limits.bits)) && (h.home === undefined || h.use === 'own' && /^local:place:[1-6]$/u.test(h.home));
  }) && (x.last === undefined || int(x.last?.turn, 1, s.history.turns) && Array.isArray(x.last.rows) && x.last.rows.length <= HOLDING_LIMIT && x.last.rows.every(r => /^h\d{1,7}$/u.test(r?.id) && Number.isSafeInteger(r.bits)));
  if (!good) fail('holdings');
}

export const holdingChoice = id => typeof id === 'string' && id.startsWith('holding:');
// holding:buy:<kind>:<purse|savings>, holding:sell:<id>, holding:use:<id>:<let|own|run>[:<trade>]
export function applyHolding(world, s, id, turn, { limits, money, spendPurse, gainPurse }) {
  const [, op, x, y, z, more] = id.split(':'); if (more !== undefined && op !== 'ship') return { error: 'holding_invalid' };
  if (!quiet(s)) return { error: 'holding_unavailable' };
  const own = s.holdings ? structuredClone(s.holdings) : { n: 0, list: [] };
  if (op === 'buy') {
    const k = kindOf(x); if (!k || z !== undefined || !['purse', 'savings'].includes(y)) return { error: 'holding_invalid' };
    if (!soldHere(s, k)) return { error: 'holding_unavailable' };
    if (own.list.length >= HOLDING_LIMIT) return { error: 'holding_full' };
    if (k.price > (y === 'savings' ? s.reckonersAccount?.balanceBits || 0 : s.purse.bits)) return { error: 'bank_insufficient_funds' };
    if (y === 'savings') { s.reckonersAccount.balanceBits -= k.price; s.reckonersAccount.lastTurn = turn; } else spendPurse(k.price);
    const h = { id: 'h' + ++own.n, kind: k.id, placeId: s.location.placeId, use: 'let', paid: today(s), boughtTurn: turn }; own.list.push(h); s.holdings = own;
    const from = y === 'savings' ? p('your savings', 'tus ahorros') : p('your purse', 'tu bolsa');
    return { label: p('Buy: ' + k.name.en, 'Compra: ' + k.name.es), fact: k.type === 'house'
      ? p('The deed is signed and sealed: ' + k.name.en + ' is yours. ' + money(k.price, 'en') + ' left ' + from.en + '. It is let at ' + money(k.month, 'en') + ' a month; a collector takes it to your savings each Coinsday.', 'La escritura queda firmada y sellada: ' + k.name.es + ', a tu nombre. Salieron ' + money(k.price, 'es') + ' de ' + from.es + '. Se alquila por ' + money(k.month, 'es') + ' al mes; un cobrador lo lleva a tus ahorros cada Monedía.')
      : p('The papers are signed: ' + k.name.en + ', built and rigged, is yours. ' + money(k.price, 'en') + ' left ' + from.en + '. A captain and crew work it for you. After wages, an ordinary month leaves ' + money(k.month, 'en') + '; it goes to your savings each Coinsday. She sails insured: a storm can cost some days of earnings, never your money.', 'Los papeles quedan firmados: ' + k.name.es + ', con todo su aparejo, a tu nombre. Salieron ' + money(k.price, 'es') + ' de ' + from.es + '. Lo trabajan un capitán y su tripulación. Pagados los sueldos, un mes corriente deja ' + money(k.month, 'es') + '; va a tus ahorros cada Monedía. Navega asegurado: una tormenta puede quitarte unos días de ganancia, nunca tu dinero.') };
  }
  // holding:ship:<order>:<id>[:…], in ship.mjs.
  if (op === 'ship') {
    const h = own.list.find(q => q.id === y); if (!h || kindOf(h.kind).type !== 'hull') return { error: 'holding_invalid' };
    if (h.placeId !== s.location.placeId && x !== 'recall') return { error: 'holding_far' };
    const kept = s.holdings; s.holdings = own; const done = shipOrder(world, s, h, kindOf(h.kind), id, turn, { limits, money, spendPurse, gainPurse, npcLimit: limits.npcs });
    if (done.error) s.holdings = kept; return done;
  }
  const h = own.list.find(q => q.id === x); if (!h) return { error: 'holding_invalid' };
  if (h.placeId !== s.location.placeId) return { error: 'holding_far' };
  const k = kindOf(h.kind), home = h.home && (s.personalPlaces || []).find(q => q.id === h.home);
  if (home?.inside) return { error: 'holding_occupied' };
  if (shipBusy(s, h)) return { error: shipBusy(s, h) };
  const leave = () => { if (home) s.personalPlaces = s.personalPlaces.filter(q => q !== home); delete h.home; };
  if (op === 'sell' && y === undefined) {
    const bits = resale(h); if (s.purse.bits + bits > limits.bits) return { error: 'bank_insufficient_funds' };
    leave(); own.list = own.list.filter(q => q !== h); if (own.list.length) s.holdings = own; else delete s.holdings; if (bits) gainPurse(bits);
    const sold = { label: p('Sell: ' + label(h, 'en'), 'Vende: ' + label(h, 'es')), fact: p('Sold: ' + label(h, 'en') + '. The buyer pays nine tenths of its price' + (h.owed ? ', less the repairs still owed' : '') + ': ' + money(bits, 'en') + ', now in your purse.', 'Vendido: ' + label(h, 'es') + '. El comprador paga nueve décimos de su precio' + (h.owed ? ', menos las reparaciones pendientes' : '') + ': ' + money(bits, 'es') + ', ya en tu bolsa.') };
    if (h.ship) leaveShip(s, h, turn); return sold;
  }
  if (op === 'use' && y === 'let' && z === undefined && h.ship) {
    const name = h.ship.name; leave(); leaveShip(s, h, turn); h.use = 'let'; h.paid = today(s); s.holdings = own;
    return { label: p('Let it sail for you: ' + name, 'Que navegue por su cuenta: ' + name), fact: p('A hired captain and crew work the ' + name + ' for you again. After wages, an ordinary month leaves ' + money(k.month, 'en') + '.', 'Un capitán y una tripulación a sueldo vuelven a trabajar ' + name + ' para ti. Pagados los sueldos, un mes corriente deja ' + money(k.month, 'es') + '.') };
  }
  if (op === 'use' && USES.includes(y) && k.type === 'house') {
    if (y === 'run' ? !k.workshop || !TRADES.some(t => t.id === z) : z !== undefined) return { error: 'holding_invalid' };
    if (h.use === y && h.trade === z) return { error: 'holding_invalid' };
    leave(); delete h.trade; h.use = y; if (z) h.trade = z; h.paid = today(s);
    if (y === 'own') {
      const n = s.language === 'es' ? 'Mi casa' : 'My house', names = (s.personalPlaces || []).map(q => q.name), name = names.includes(n) ? n + ' ' + h.id.slice(1) : n, had = new Set((s.personalPlaces || []).map(q => q.id));
      try { editPersonalPlace(s, world, { id: null, name, kind: 'home', siteId: k.site, terms: k.name[s.language === 'es' ? 'es' : 'en'], guestsAllowed: true, confirmed: true }); } catch { return { error: 'holding_no_room' }; }
      h.home = s.personalPlaces.find(q => !had.has(q.id)).id;
    }
    s.holdings = own; const m = shop(k), t = z && TRADES.find(q => q.id === z).name;
    return { label: p('Change the use of: ' + k.name.en, 'Cambia el uso de: ' + k.name.es), fact: y === 'let' ? p(k.name.en + ' is let again, at ' + money(k.month, 'en') + ' a month.', k.name.es + ': vuelve a estar en alquiler, por ' + money(k.month, 'es') + ' al mes.')
      : y === 'own' ? p('The tenants leave and the key is yours. ' + k.name.en + ' is your home now: you can go in, rest and receive guests. It brings no rent.', 'Los inquilinos se van y la llave es tuya. ' + k.name.es + ' es ahora tu casa: puedes entrar, descansar y recibir visitas. No da alquiler.')
      : p('You open a ' + t.en + ' and hire a journeyman at ' + money(m.wage, 'en') + ' a month. After wages, an ordinary month leaves ' + money(m.takings - m.wage, 'en') + '; a poor one less, a good one more.', 'Abres una ' + t.es + ' y contratas a un oficial por ' + money(m.wage, 'es') + ' al mes. Pagado el sueldo, un mes corriente deja ' + money(m.takings - m.wage, 'es') + '; uno flojo, menos; uno bueno, más.') };
  }
  return { error: 'holding_invalid' };
}

// One Coinsday of one holding, in Bits: `roll` is 2d6, `days` is up to a Cycle.
export function earns(h, roll, days = CYCLE_LENGTH) {
  const k = kindOf(h.kind), part = n => Math.floor(n * days / MONTH_LENGTH); if (h.use === 'own') return 0;
  const good = roll <= 6 ? 1 : roll <= 9 ? 2 : k.type === 'hull' ? 4 : 3;
  if (h.use === 'run') { const m = shop(k); return part(m.takings * good / 2 - m.wage); }
  if (k.type === 'house') return part(k.month);
  // A let hull sails under the Hall's bond: a storm costs the Cycle's earnings, never the owner's money.
  return roll === 2 && !k.sound ? 0 : part(k.month * good / 2);
}
// Every Coinsday whose noon bell has rung since each holding was last paid. `dice` is a list of d20, the server's own.
export function runHoldings(s, turn, dice, { limits, money }) {
  const x = s.holdings; if (!x?.list.length) return null;
  const until = isNoonPast(s) ? today(s) : today(s) - 1, pool = [...dice], d6 = () => { while (pool.length) { const n = pool.shift(); if (n <= 18) return (n - 1) % 6 + 1; } return 0; };
  const two = () => { const a = d6(), b = d6(); return a && b ? a + b : 7; }, rows = [], storms = [], wages = [];
  for (const h of x.list) {
    if (h.ship) continue;
    let net = 0, any = false;
    for (let day = h.paid + 1; day <= until; day++) if ((day % CYCLE_LENGTH + CYCLE_LENGTH) % CYCLE_LENGTH === 8) {
      const got = earns(h, h.use === 'let' && kindOf(h.kind).type === 'house' || h.use === 'own' ? 7 : two(), Math.min(CYCLE_LENGTH, day - h.paid));
      h.paid = day; any = true; if (!got && kindOf(h.kind).type === 'hull' && h.use === 'let') storms.push(h); net += got;
    }
    if (!any || h.use === 'own') continue;
    // Repairs are paid out of what the hull earns next. They never reach into the player's purse.
    const left = net - (h.owed || 0); if (left < 0) h.owed = Math.min(limits.bits, -left); else delete h.owed;
    rows.push({ id: h.id, bits: Math.max(0, left), h });
  }
  const total = rows.reduce((n, r) => n + r.bits, 0);
  if (rows.length) x.last = { turn, rows: rows.map(({ id, bits }) => ({ id, bits })) };
  if (total) { const acc = s.reckonersAccount ||= { institution: 'reckoners-hall', balanceBits: 0, openedTurn: turn, lastTurn: turn }; acc.balanceBits = Math.min(limits.bits, acc.balanceBits + total); acc.lastTurn = turn; }
  // One's own crew is paid after the rents of the day have come in.
  for (const h of x.list) if (h.ship && !h.ship.run) { const w = runWages(s, h, h.kind, until, turn, { limits, money }); if (w) wages.push(w); }
  const crews = l => wages.map(w => w[l]).join(' ');
  if (!rows.length) return wages.length ? p(crews('en'), crews('es')) : null;
  const line = l => rows.filter(r => r.bits).map(r => label(r.h, l) + ', ' + money(r.bits, l)).join('; '), hurt = [...new Set(storms)];
  const say = l => (l === 'es' ? 'Cuentas del Monedía. ' : 'The Coinsday accounts. ') + (total ? line(l) + '. ' + (l === 'es' ? 'A tus ahorros: ' : 'To your savings: ') + money(total, l) + '.' : l === 'es' ? 'Esta vez no quedó nada para tus ahorros.' : 'Nothing was left for your savings this time.')
    + hurt.map(h => l === 'es' ? ' Una tormenta dañó: ' + label(h, l) + '. El seguro pagó el astillero y esos días no ganó nada.' + (h.owed ? ' Reparaciones pendientes: ' + money(h.owed, l) + ', que saldrán de lo que gane.' : '') : ' A storm damaged: ' + label(h, l) + '. The bond paid the yard, and those days earned nothing.' + (h.owed ? ' Repairs still owed: ' + money(h.owed, l) + ', out of what it earns.' : '')).join('');
  return p([say('en'), crews('en')].filter(Boolean).join(' '), [say('es'), crews('es')].filter(Boolean).join(' '));
}

// "Trato hecho, te lo compro": the story has come to a sale, so the deed is offered under it. Only the button moves coins.
const DEAL = /(?<!\p{L})(?:compr\p{L}*|vend\p{L}*|en venta|trato hecho|buy\p{L}*|bought|sell\p{L}*|sale|sold|deal|purchas\p{L}*)(?!\p{L})/iu;
const NAMED = [['storm-hull', /vanris|casco de tormenta|storm.?hull/iu], ['merchantman', /mercante oce[aá]nico|tres (?:m[aá]stiles|palos)|ocean merchant|three.?mast/iu], ['coaster', /mercante coster|de cabotaje|coasting|coaster/iu], ['sloop', /balandr|sloop|(?:bote|barco|barca) de pesca|fishing (?:boat|smack)/iu], ['tangle-cottage', /(?:casa|casita)[^.!?]{0,40}mara[nñ]a|mara[nñ]a[^.!?]{0,40}(?:casa|casita)|(?:house|cottage)[^.!?]{0,40}tangle|tangle[^.!?]{0,40}(?:house|cottage)/iu], ['workshop', /casa de artesano|casa con taller|craftsman.s house|house with a workshop/iu], ['commons-cottage', /casita|cottage/iu]];
export function storySale(s) {
  const x = s.history.lastExchange, said = x ? (x.player || '') + ' \n ' + (x.reply || '') : '';
  if (!quiet(s) || !DEAL.test(said) || (s.holdings?.list.length || 0) >= HOLDING_LIMIT || s.holdings?.list.some(h => h.boughtTurn === s.history.turns)) return null;
  const mine = NAMED.find(([, r]) => r.test(x.player || '')) || NAMED.find(([, r]) => r.test(x.reply || '')) || NAMED.find(([, r]) => (s.history.replies || []).slice(-2).some(t => r.test(t))); if (!mine) return null;
  const k = KINDS.find(k => (mine[0] === 'workshop' ? k.workshop : k.id === mine[0]) && soldHere(s, k)), from = !k ? null : s.purse.bits >= k.price ? 'purse' : (s.reckonersAccount?.balanceBits || 0) >= k.price ? 'savings' : null;
  return from ? { id: 'holding:buy:' + k.id + ':' + from, name: k.name, price: k.price } : null;
}
export function holdingsView(world, s) {
  const at = s.location.placeId, x = s.holdings, free = quiet(s);
  return { full: (x?.list.length || 0) >= HOLDING_LIMIT, sale: storySale(s), trades: TRADES, list: (x?.list || []).map(h => { const k = kindOf(h.kind); return { id: h.id, name: k.name, type: k.type, use: h.use, workshop: Boolean(k.workshop), trade: h.trade ? TRADES.find(t => t.id === h.trade) : null, here: free && h.placeId === at && !h.ship?.run, place: world.place(h.placeId)?.name || null, monthBits: typical(h), sellBits: resale(h), owedBits: h.owed || 0, lastBits: x.last?.rows.find(r => r.id === h.id)?.bits ?? null, ...(k.type === 'hull' ? { ship: shipView(world, s, h, free, k) } : {}) }; }),
    offers: free ? KINDS.filter(k => soldHere(s, k)).map(k => ({ id: k.id, type: k.type, name: k.name, price: k.price, monthBits: k.month, workshop: Boolean(k.workshop), ...(k.type === 'hull' ? { tradeBits: outlook(world, s, { kind: k.id, placeId: at, ship: { crew: true, captain: 'nobody', cargo: [] } }, 'far', Math.max(s.purse.bits, s.reckonersAccount?.balanceBits || 0) - k.price)?.month || 0 } : {}) })) : [], docks: at === 'goldwind' && s.location.siteId !== 'sentinel-docks' };
}
const coinWords = (bits, l) => [[O, 'Orsal', 'Orsals', 'Orsal', 'Orsales'], [A, 'Anchor', 'Anchors', 'Ancla', 'Anclas'], [T, 'Tide', 'Tides', 'Marea', 'Mareas'], [1, 'Bit', 'Bits', 'Ola', 'Olas']].reduce((r, [v, a, b, c, d]) => { const n = Math.floor(r.left / v); return n ? { left: r.left % v, out: [...r.out, n + ' ' + (l === 'es' ? n === 1 ? c : d : n === 1 ? a : b)] } : r; }, { left: bits, out: [] }).out.join(', ');
const TOPIC = /(?<!\p{L})(?:compr\p{L}*|vend\p{L}*|alquil\p{L}*|invert\p{L}*|buy\p{L}*|sell\p{L}*|purchas\p{L}*|rent\p{L}*|invest\p{L}*|own)(?!\p{L}).{0,80}(?<!\p{L})(?:casas?|casitas?|taller|negocio|barcos?|balandros?|mercantes?|propiedad\p{L}*|houses?|cottages?|workshop|business|ships?|boats?|sloops?|merchantman|propert\p{L}*)(?!\p{L})/iu;
// What the narrator may know: what is owned, and where a purchase is really made.
export function holdingsContext(world, s, lang, text = '') {
  const list = (s.holdings?.list || []).map(h => h.ship ? shipNote(world, s, h, lang) : ({ what: label(h, lang), at: h.placeId, use: h.use === 'own' ? 'the player’s own home' : h.use === 'run' ? 'run for the player by a hired journeyman' : kindOf(h.kind).type === 'hull' ? 'worked for the player by a captain and crew' : 'let to tenants', ...(h.owed ? { repairsOwed: coinWords(h.owed, lang) } : {}), ...(r => r ? { lastAccounts: r.bits ? coinWords(r.bits, lang) + (lang === 'es' ? ', ya en los ahorros' : ', already in savings') : lang === 'es' ? 'nada esta vez' : 'nothing this time' } : {})(s.holdings.last?.rows.find(r => r.id === h.id)) })), last = s.history.lastExchange, asks = TOPIC.test(text) || DEAL.test(text) && NAMED.some(([, r]) => r.test((last?.player || '') + ' ' + (last?.reply || '')));
  if (!list.length && !asks) return null;
  return { owned: list, ...(asks ? { forSaleHere: KINDS.filter(k => soldHere(s, k) || k.type === 'hull' && !k.ports && s.location.placeId === 'goldwind').map(k => ({ what: k.name[lang], price: coinWords(k.price, lang), ...(k.type === 'hull' && s.location.placeId === 'goldwind' ? { at: lang === 'es' ? 'Los Muelles del Centinela' : 'The Sentinel Docks' } : {}) })) } : {}), rule: 'Buying, selling, letting and collecting are settled by the server, never in the story: no deed is signed and no coin changes hands in your text. People may show a house or a hull, name its price exactly as written here, and advise. When the player agrees to buy, the seller agrees too, lays the deed out ready to be signed and stops there: the player signs with a button under the story. Never add new conditions, errands or paperwork before it. Never invent income, tenants’ debts or losses.' };
}
