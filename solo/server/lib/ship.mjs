// A ship of one's own. A hull bought in holdings.mjs works for the player under somebody else's captain; here the player
// takes the command: names it, has its cabin, signs a crew and a captain on wages, loads a hold and sails where they like.
//
// What is the Atlas's: the price of every good at home and abroad (the `trade-of-…` entries), "Goldwind charges a third
// more than a common port", the factor's and harbor's cut, wages (`work-at-sea`), rations, a storm repair of a tenth of the
// hull, no sailing on Graveday. What is game design (Flare, 28 December): the size of a lot and of a hold, how fast a port
// has enough of one thing, the size of the smaller crews, and the odds of bad weather.
import { CYCLE_LENGTH, MONTH_LENGTH } from './calendar.mjs';
import { today } from './working-account.mjs';
import { registerPerson } from './continuity.mjs';
import { editPersonalPlace } from './personal-places.mjs';
import { callBack, npcKey, npcOf, runView, seafarers, sendOff, validRun, outlook, yearOf } from './ship-master.mjs';

const p = (en, es) => ({ en, es }), T = 10, A = 100;
const int = (n, a, b) => Number.isSafeInteger(n) && n >= a && n <= b;
// hold: spaces. crew and captain: Bits a month. leg: the longest crossing the hull can make, in days.
export const RIGS = Object.freeze({
  sloop: { hold: 12, hands: 2, crew: 2.5 * A, captain: 3 * A, leg: 10 },
  coaster: { hold: 60, hands: 12, crew: 16.5 * A, captain: 15 * A },
  merchantman: { hold: 300, hands: 60, crew: 110 * A, captain: 30 * A },
  'storm-hull': { hold: 300, hands: 60, crew: 110 * A, captain: 30 * A },
});
// A lot of each good: spaces it takes, price of the lot by region, and the ports that sell it at the price of home.
// deep: how many lots a port buys at the full price before it has enough.
const H = 'heartland', F = 'northern-frontier', S = 'southern-wilds', I = 'icy-expanse';
const good = (id, en, es, space, home, from, at, deep = 80) => Object.freeze({ id, name: p(en, es), space, home, from, at, deep });
export const GOODS = Object.freeze([
  good('wine', 'Sunhold wine, a case of 12', 'Vino de Bastión del Sol, caja de 12', 1, H, ['sunhold'], { [H]: 36, [F]: 60, [S]: 72 }),
  good('brightleaf', 'Brightleaf, a crate of 40 bricks', 'Hoja clara, caja de 40 ladrillos', 1, H, ['sunhold'], { [H]: 240, [F]: 600, [S]: 600, [I]: 800 }, 240),
  good('glass', 'Everfall glass, a crate of 20 panes', 'Vidrio de Caída Eterna, caja de 20 hojas', 1, H, ['everfall'], { [H]: 200, [F]: 400, [S]: 400 }),
  good('candles', 'White candles, a case of 100', 'Velas blancas, caja de 100', 1, H, ['silverport'], { [H]: 200 }),
  good('books', 'Books, a crate of 5', 'Libros, caja de 5', 1, H, ['goldwind'], { [H]: 500, [S]: 1000 }, 10),
  // Four fine things of the Heartland at the price the Atlas gives for one (`silverport`, `price-list`, trade of the Heartland).
  good('greatwine', 'Sunhold wine of a great year, 6 bottles', 'Vino de gran año de Bastión del Sol, 6 botellas', 1, H, ['sunhold'], { [H]: 600 }, 8),
  good('scent', 'Silverport scent, a vial', 'Perfume de Puerto Plata, un frasco', 1, H, ['silverport'], { [H]: 500 }, 8),
  good('bells', 'A ship’s bell from Pearl Groove', 'Una campana de barco del Surco de Perlas', 1, H, ['easthold-westwatch-and-pearl-groove'], { [H]: 500 }, 8),
  good('tools', 'Aurelion tool-rolls, guild-made', 'Rollo de herramientas de Aurelion, obra de gremio', 1, H, ['aurelion'], { [H]: 500, [S]: 750 }, 8),
  good('grain', 'Grain, 10 sacks', 'Grano, 10 sacos', 2, H, ['easthold-westwatch-and-pearl-groove', 'sunhold'], { [H]: 30, [F]: 40, [I]: 100 }),
  good('salt', 'Saltreach salt, 10 sacks', 'Sal de Confín de Sal, 10 sacos', 2, F, ['saltreach'], { [F]: 20, [H]: 50 }),
  good('saltfish', 'Salt-fish, a barrel', 'Pescado salado, un barril', 1, F, ['greyhaven'], { [F]: 40, [H]: 80 }),
  good('iron', 'Bastion iron, 5 bars', 'Hierro de Bastión, 5 barras', 1, F, ['bastion', 'ironfort'], { [F]: 50, [H]: 100, [S]: 150, [I]: 200 }),
  good('tartan', 'Tarvan tartan, 2 bolts', 'Tartán, 2 rollos', 1, F, ['ironfort', 'greyhaven'], { [F]: 200, [H]: 600 }, 40),
  good('woad', 'Ironfort blue woad, 50 dye-cakes', 'Glasto de Fuerte de Hierro, 50 panes de tinte', 1, F, ['ironfort'], { [F]: 100, [H]: 300 }, 40),
  good('furs', 'Furs, 10 good pelts', 'Pieles, 10 buenas', 1, null, ['greyhaven', 'stormreach', 'frosthold', 'snowvah', 'crystalhaven'], { [F]: 100, [I]: 100, [H]: 400 }),
  good('mast', 'Mast-pine, a mainmast', 'Pino de mástil, un palo mayor', 8, F, ['stormreach', 'greyhaven'], { [F]: 500, [H]: 1500 }, 10),
  good('coffee', 'Southhaven coffee, a 50-pound sack', 'Café de Puerto Sur, saco de 50 libras', 1, S, ['southhaven'], { [S]: 200, [H]: 1000, [F]: 1500, [I]: 2500 }),
  good('sugar', 'Cane-sugar, 50 loaves', 'Azúcar de caña, 50 panes', 1, S, ['southhaven'], { [S]: 150, [H]: 500, [I]: 1000 }),
  good('cotton', 'Cotton, a bale', 'Algodón, una bala', 1, S, ['southhaven'], { [S]: 200, [H]: 500 }),
  good('cacao', 'Cacao, a 50-pound sack', 'Cacao, saco de 50 libras', 1, S, ['southhaven', 'kaskan', 'zalkareth'], { [S]: 100, [H]: 750 }, 40),
  good('spices', 'Spices and fire-pepper, 50 pouches', 'Especias y ají de fuego, 50 bolsitas', 1, S, ['southhaven', 'kaskan', 'jakupur'], { [S]: 50, [H]: 500 }, 40),
  good('sap', 'Jungle-sap, 4 casks', 'Savia de la selva, 4 toneles', 2, S, ['southhaven', 'zalkareth'], { [S]: 200, [H]: 800 }, 40),
  good('ironwood', 'Ironwood, a keel-timber', 'Palo de hierro, una quilla', 8, S, ['southhaven', 'zalkareth'], { [S]: 2000, [H]: 6000 }, 6),
  good('capes', 'Worked feather-capes, 2', 'Capas de plumas trabajadas, 2', 1, S, ['jakupur', 'kaskan'], { [S]: 1000, [H]: 5000 }, 3),
  good('oil', 'Whale-oil, a barrel', 'Aceite de ballena, un barril', 2, I, ['frosthold'], { [I]: 100, [S]: 240, [H]: 300, [F]: 360 }),
  good('ambergris', 'Ambergris, 5 ounces', 'Ámbar gris, 5 onzas', 1, I, ['frosthold'], { [I]: 1000, [H]: 5000 }, 3),
  good('icebrand', 'Icebrand, a case of 12', 'Ardehielo, caja de 12', 1, I, ['kaldmark', 'varan-port'], { [I]: 48, [H]: 240 }),
  good('icefish', 'Frostcured fish, a barrel', 'Pescado curado al hielo, un barril', 1, I, ['frosthold'], { [I]: 30, [H]: 70 }),
]);
export const goodOf = id => GOODS.find(g => g.id === id);
export const GLUT_DAYS = 2 * MONTH_LENGTH, NAME_MAX = 30, LOTS = 300, GLUTS = 40, SALES = 240, LEG = 10, OWED_MONTHS = 1;

const isPort = (world, id) => Boolean(world.place(id)?.port);
export const buyPrice = (world, g, placeId) => isPort(world, placeId) && g.from.includes(placeId) ? g.at[world.regionOf(placeId)] ?? null : null;
// What a port pays for a lot, before it has enough: the Atlas's price there, less the tenth that goes to the factor and
// the harbor. The lists give Goldwind's price, which is a third above a common port's.
export function sellPrice(world, g, placeId) {
  const base = isPort(world, placeId) ? g.at[world.regionOf(placeId)] : null; if (!base) return null;
  const region = world.regionOf(placeId), local = region === g.home || g.home === null && region !== H;
  const list = g.from.includes(placeId) ? base * 8 / 10 : region !== H ? local ? base * 7 / 6 : base : placeId === 'goldwind' ? local ? base * 4 / 3 : base : local && !g.from.includes('goldwind') ? base * 7 / 6 : base * 3 / 4;
  return Math.max(1, Math.floor(list * 9 / 10));
}
// A quay full of coffee pays less for more coffee: three quarters, then a half, then a quarter.
export const share = (g, sold) => sold < g.deep ? 4 : sold < 2 * g.deep ? 3 : sold < 4 * g.deep ? 2 : 1;
// One market for everybody: what any of the player's ships sold in a port counts for all of them, each sale for its own two
// months. `ship.sold` is the older ledger, one to each ship; it is read until it runs out and never written again.
const recent = (s, list) => (list || []).filter(x => today(s) - x.day < GLUT_DAYS);
export const soldAt = (s, ship, g, placeId) => [...recent(s, s.holdings?.sold), ...recent(s, ship.sold)].filter(x => x.good === g.id && x.placeId === placeId).reduce((n, x) => n + x.lots, 0);
export function saleOf(world, s, ship, g, lots, placeId = s.location.placeId) {
  const each = sellPrice(world, g, placeId); if (!each) return 0;
  const had = soldAt(s, ship, g, placeId); let total = 0;
  for (let i = 0; i < lots; i++) total += Math.floor(each * share(g, had + i) / 4);
  return total;
}
export function recordSale(s, ship, g, lots, placeId) {
  const day = today(s), kept = recent(s, s.holdings.sold), same = kept.find(c => c.good === g.id && c.placeId === placeId && c.day === day); if (same) same.lots = Math.min(LOTS * 10, same.lots + lots); else kept.push({ good: g.id, placeId, day, lots }); s.holdings.sold = kept.slice(-SALES);
}
const validSales = (world, list, most) => Array.isArray(list) && list.length <= most && list.every(c => c && Object.keys(c).every(k => ['good', 'placeId', 'day', 'lots'].includes(k)) && goodOf(c.good) && world.isPlace(c.placeId) && int(c.day, -1e6, 1e9) && int(c.lots, 1, LOTS * 10));
export const validMarket = (world, list) => list === undefined || validSales(world, list, SALES);
export const holdUsed = ship => (ship.cargo || []).reduce((n, c) => n + goodOf(c.good).space * c.lots, 0);
export const monthlyWages = (kind, ship) => (ship.crew ? RIGS[kind].crew : 0) + (ship.captain ? RIGS[kind].captain : 0);
export const shipName = h => h.ship?.name || '';

// ---- The rules of what may be written in a save.
const clean = v => typeof v === 'string' && v.trim() === v && v.length > 1 && v.length <= NAME_MAX && /\p{L}/u.test(v) && !/[\u0000-\u001f\u007f"“”«»<>{}[\]|:*_]/u.test(v);
export function validShip(s, world, h, limits) {
  const x = h.ship, r = RIGS[h.kind];
  return Boolean(r) && x && typeof x === 'object' && Object.keys(x).every(k => ['name', 'crew', 'captain', 'paid', 'wages', 'cargo', 'sold', 'run'].includes(k)) && (x.run === undefined || Boolean(x.captain) && x.crew && validRun(world, x.run, limits)) && clean(x.name) && typeof x.crew === 'boolean'
    && (x.captain === undefined || typeof x.captain === 'string' && Boolean(s.npcs[x.captain])) && int(x.paid, -1e6, 1e9) && (x.wages === undefined || int(x.wages, 1, limits.bits))
    && Array.isArray(x.cargo) && x.cargo.length <= GOODS.length && new Set(x.cargo.map(c => c?.good)).size === x.cargo.length && x.cargo.every(c => c && Object.keys(c).every(k => ['good', 'lots', 'cost'].includes(k)) && goodOf(c.good) && int(c.lots, 1, LOTS) && int(c.cost, 0, limits.bits)) && holdUsed(x) <= r.hold
    && (x.sold === undefined || validSales(world, x.sold, GLUTS));
}

// ---- The cabin: a private room that goes where the ship goes.
export const berth = (world, placeId) => placeId === 'goldwind' ? 'sentinel-docks' : null;
const cabinOf = (s, h) => h.home && (s.personalPlaces || []).find(q => q.id === h.home) || null;
const cabinName = (s, name) => (s.language === 'es' ? 'Camarote de ' : 'Cabin of ') + name;
function addCabin(s, world, h) {
  if (berth(world, h.placeId) === null && (world.place(h.placeId)?.sites || []).length) return false;
  const at = s.location, had = new Set((s.personalPlaces || []).map(q => q.id));
  try { editPersonalPlace(s, world, { id: null, name: cabinName(s, h.ship.name), kind: 'room', siteId: berth(world, at.placeId), terms: s.language === 'es' ? 'El camarote de tu propio barco. Viaja contigo.' : 'The cabin of your own ship. It travels with you.', guestsAllowed: true, confirmed: true }); } catch { return false; }
  h.home = s.personalPlaces.find(q => !had.has(q.id)).id;
  return true;
}
// After a restored checkpoint the registered rooms are today's and the ship is where it was then: the cabin follows it.
export function followCabins(s, world) {
  for (const h of s.holdings?.list || []) {
    const c = h.ship && cabinOf(s, h); if (!c || c.placeId === h.placeId) continue;
    Object.assign(c, { placeId: h.placeId, siteId: berth(world, h.placeId), inside: false, guestId: null, invitedId: null }); delete c.secondGuestId;
  }
}

// ---- Orders given in port. They cost coins, never time, and never ask the GM.
const CAPTAINS = ['Maren Quoll', 'Teodric Sable', 'Ysolde Varn', 'Brannoc Tarry', 'Oswin Drake', 'Calla Fenwright', 'Nessa Coble', 'Ilar Wend'];
const drop = (list, x) => list.filter(q => q !== x);
export function shipOrder(world, s, h, kind, id, turn, { limits, money, spendPurse, gainPurse, npcLimit }) {
  const [, , op, , x, y, z, more] = id.split(':'), bad = code => ({ error: code }), r = RIGS[kind.id], ship = h.ship, name = ship?.name;
  if (!r || more !== undefined) return bad('holding_invalid');
  if (op === 'take' || op === 'name') {
    const wanted = String(x || '').replace(/\s+/gu, ' ').trim(); if (y !== undefined || !clean(wanted)) return bad('ship_name');
    if ((s.holdings.list || []).some(q => q !== h && q.ship?.name === wanted)) return bad('ship_name');
    if (op === 'name') {
      if (!ship || name === wanted) return bad('holding_invalid');
      const c = cabinOf(s, h), next = cabinName(s, wanted); if (c?.inside) return bad('holding_occupied');
      if (c && (s.personalPlaces || []).some(q => q !== c && q.name === next)) return bad('ship_name');
      if (c) c.name = next; ship.name = wanted;
      return { label: p('Rename your ship: ' + wanted, 'Cambia el nombre de tu barco: ' + wanted), fact: p('Fresh paint on the stern: the ' + name + ' is now the ' + wanted + '.', 'Pintura fresca en la popa: el barco ' + name + ' se llama ahora ' + wanted + '.') };
    }
    if (ship) return bad('holding_invalid');
    h.use = 'own'; h.ship = { name: wanted, crew: false, paid: today(s), cargo: [] };
    if (!addCabin(s, world, h)) { h.use = 'let'; delete h.ship; return bad('holding_no_room'); }
    return { label: p('Take command: ' + wanted, 'Toma el mando: ' + wanted), fact: p('The old crew signs off and the ship is yours to command. The name on the stern is ' + wanted + '. The cabin is yours: you can go in, rest and receive guests. It needs a crew before it can sail; it no longer earns by itself.', 'La tripulación anterior se despide y el barco queda a tu mando. En la popa se lee ' + wanted + '. El camarote es tuyo: puedes entrar, descansar y recibir visitas. Necesita tripulación para zarpar, y ya no gana dinero por su cuenta.') };
  }
  if (!ship) return bad('holding_invalid');
  const place = (v, l) => world.entry(v).title[l];
  if (op === 'recall' && x === undefined) {
    if (!ship.run || ship.run.back) return bad('holding_invalid'); const { to, days } = callBack(world, s, h);
    return { label: p('Call the ' + name + ' back', 'Haz volver ' + name), fact: p('Word goes out to the ' + name + ': come to ' + place(to, 'en') + '. ' + (days ? 'It should be there in about ' + days + (days === 1 ? ' day.' : ' days.') : 'It is here.') + ' On arrival it is yours to command again and what is in the chest goes back to your savings.', 'Sale el aviso para ' + name + ': que venga a ' + place(to, 'es') + '. ' + (days ? 'Debería llegar en unos ' + days + (days === 1 ? ' día.' : ' días.') : 'Ya está aquí.') + ' Al llegar vuelve a estar a tu mando y lo que haya en la caja regresa a tus ahorros.') };
  }
  if (ship.run) return bad('ship_away');
  if (op === 'crew' && x === undefined) {
    if (ship.crew) return bad('holding_invalid'); ship.crew = true;
    return { label: p('Sign a crew: ' + name, 'Contrata tripulación: ' + name), fact: p(r.hands + ' hands put their mark on the articles of the ' + name + '. They draw ' + money(r.crew, 'en') + ' a month between them, only for the days of each voyage; it comes out of your savings on Coinsday.', r.hands + ' marineros ponen su marca en el contrato de ' + name + '. Entre todos cobran ' + money(r.crew, 'es') + ' al mes, solo por los días de cada viaje; sale de tus ahorros en Monedía.') };
  }
  // Somebody the player already knows, who knows the sea.
  if (op === 'captain' && x !== undefined) {
    const n = seafarers(s, h).find(q => q.id === npcOf(x)); if (ship.captain || y !== undefined) return bad('holding_invalid'); if (!n) return bad('ship_not_sailor');
    ship.captain = n.id; n.memory.push({ turn, text: 'Agreed to captain the player’s own ship, the ' + name + ', on wages.' }); if (n.memory.length > 20) n.memory.shift();
    return { label: p('Captain of the ' + name + ': ' + n.name.en, 'Al mando de ' + name + ': ' + n.name.es), fact: p(n.name.en + ' says yes and takes the helm of the ' + name + ' for ' + money(r.captain, 'en') + ' a month, only for the days of each voyage; it comes out of your savings on Coinsday.', n.name.es + ' dice que sí y toma el timón de ' + name + ' por ' + money(r.captain, 'es') + ' al mes, solo por los días de cada viaje; sale de tus ahorros en Monedía.') };
  }
  if (op === 'captain') {
    if (ship.captain) return bad('holding_invalid');
    const taken = new Set(Object.values(s.npcs).map(n => n.name.en)), who = CAPTAINS.map((_, i) => CAPTAINS[(i + turn) % CAPTAINS.length]).find(n => !taken.has(n)); if (!who) return bad('holding_unavailable');
    const n = registerPerson(s, { name: who, role: p('Captain of your ship', 'Al mando de tu barco'), placeId: h.placeId, siteId: berth(world, h.placeId), turn, limit: npcLimit }); if (!n) return bad('holding_unavailable');
    n.memory.push({ turn, text: 'Signed on as captain of the player’s own ship, the ' + name + '.' }); ship.captain = n.id;
    return { label: p('Hire a captain: ' + who, 'Contrata capitán: ' + who), fact: p(who + ' takes the helm of the ' + name + ' for ' + money(r.captain, 'en') + ' a month, only for the days of each voyage. A sailor who knows these waters meets fewer storms.', who + ' toma el timón de ' + name + ' por ' + money(r.captain, 'es') + ' al mes, solo por los días de cada viaje. Quien conoce estas aguas se topa con menos tormentas.') };
  }
  if (op === 'dismiss' && ['crew', 'captain'].includes(x) && y === undefined) {
    if (!ship[x]) return bad('holding_invalid'); if (ship.wages) return bad('ship_wages');
    const who = x === 'captain' ? s.npcs[ship.captain] : null; if (who) { who.memory.push({ turn, text: 'The player paid them off and let them go from the ' + name + '.' }); if (who.memory.length > 20) who.memory.shift(); delete ship.captain; } else ship.crew = false;
    return { label: p(who ? 'Let the captain go' : 'Pay off the crew', who ? 'Despide a quien capitanea' : 'Despide a la tripulación'), fact: p((who ? who.name.en : 'The crew') + ' leaves the ' + name + ', paid up.', (who ? who.name.es : 'La tripulación') + ' deja ' + name + ', con todo pagado.') };
  }
  const from = v => v === 'savings' ? s.reckonersAccount?.balanceBits || 0 : v === 'purse' ? s.purse.bits : -1;
  const pay = (v, bits) => { if (v === 'savings') { s.reckonersAccount.balanceBits -= bits; s.reckonersAccount.lastTurn = turn; } else spendPurse(bits); };
  const out = v => v === 'savings' ? p('your savings', 'tus ahorros') : p('your purse', 'tu bolsa');
  if ((op === 'wages' || op === 'repair') && ['purse', 'savings'].includes(x) && y === undefined) {
    
    const bits = op === 'wages' ? ship.wages || 0 : h.owed || 0; if (!bits) return bad('holding_invalid'); if (from(x) < bits) return bad('bank_insufficient_funds');
    pay(x, bits); if (op === 'wages') delete ship.wages; else delete h.owed;
    return op === 'wages' ? { label: p('Pay the crew of the ' + name, 'Paga a la gente de ' + name), fact: p('The crew of the ' + name + ' is paid: ' + money(bits, 'en') + ' from ' + out(x).en + '.', 'Cobra la gente de ' + name + ': ' + money(bits, 'es') + ', de ' + out(x).es + '.') }
      : { label: p('Repair the ' + name, 'Repara ' + name), fact: p('The yard makes the ' + name + ' sound again: ' + money(bits, 'en') + ' from ' + out(x).en + '.', 'El astillero deja ' + name + ' como nuevo: ' + money(bits, 'es') + ', de ' + out(x).es + '.') };
  }
  // The captain takes the ship trading alone, with a chest of the player's own money.
  if (op === 'trade') {
    const fund = Number(y); if (!['near', 'far'].includes(x) || !/^\d{1,9}$/u.test(y || '') || !int(fund, 1, limits.bits) || !['purse', 'savings'].includes(z)) return bad('holding_invalid');
    if (!ship.captain) return bad('ship_no_captain'); if (!ship.crew) return bad('ship_no_crew'); if (h.owed) return bad('ship_hurt'); if (cabinOf(s, h)?.inside) return bad('holding_occupied'); if (from(z) < fund) return bad('bank_insufficient_funds');
    // Never sent out to lose: with this chest and this reach, a whole year has to end in clean profit.
    const month = yearOf(world, s, h, x, fund); if (month <= 0) return bad('ship_no_trade');
    pay(z, fund); sendOff(world, s, h, { fund, reach: x, turn }); const n = s.npcs[ship.captain];
    return { label: p('Let ' + n.name.en + ' trade with the ' + name, 'Que ' + n.name.es + ' comercie con ' + name), fact: p(n.name.en + ' takes the ' + name + ' and chooses the ports. In the chest: ' + money(fund, 'en') + ' from ' + out(z).en + '. The wages of each voyage and the bond are paid out of it; what it earns above that goes to your savings at every port, less the captain’s tenth. With this chest, about ' + money(month, 'en') + ' clean a month over a year; a long voyage takes months to show its first profit. Call the ship back whenever you like.', n.name.es + ' se lleva ' + name + ' y elige los puertos. En la caja: ' + money(fund, 'es') + ', de ' + out(z).es + '. De ahí salen los sueldos de cada viaje y el seguro; lo que gane por encima va a tus ahorros en cada puerto, menos el décimo de quien capitanea. Con esta caja, unas ' + money(month, 'es') + ' limpias al mes a lo largo de un año; un viaje largo tarda meses en dar su primera ganancia. Puedes hacer volver el barco cuando quieras.') };
  }
  const g = goodOf(x), lots = Number(y); if (!g || !/^\d{1,3}$/u.test(y || '') || !int(lots, 1, LOTS)) return bad('holding_invalid');
  const row = ship.cargo.find(c => c.good === g.id);
  if (op === 'load' && ['purse', 'savings'].includes(z)) {
    const each = buyPrice(world, g, h.placeId); if (!each) return bad('holding_unavailable');
    if (holdUsed(ship) + lots * g.space > r.hold || (row?.lots || 0) + lots > LOTS) return bad('ship_full'); const bits = each * lots; if (from(z) < bits) return bad('bank_insufficient_funds');
    pay(z, bits); if (row) { row.lots += lots; row.cost += bits; } else ship.cargo.push({ good: g.id, lots, cost: bits });
    return { label: p('Load the ' + name + ': ' + g.name.en, 'Carga ' + name + ': ' + g.name.es), fact: p('Into the hold of the ' + name + ': ' + lots + ' × ' + g.name.en + '. ' + money(bits, 'en') + ' from ' + out(z).en + '. Hold: ' + holdUsed(ship) + ' of ' + r.hold + '.', 'A la bodega de ' + name + ': ' + lots + ' × ' + g.name.es + '. ' + money(bits, 'es') + ', de ' + out(z).es + '. Bodega: ' + holdUsed(ship) + ' de ' + r.hold + '.') };
  }
  if (op === 'unload' && z === undefined) {
    if (!row || row.lots < lots) return bad('holding_invalid'); const bits = saleOf(world, s, ship, g, lots, h.placeId); if (!bits) return bad('ship_no_buyer');
    if (s.purse.bits + bits > limits.bits) return bad('bank_insufficient_funds');
    const cost = Math.round(row.cost * lots / row.lots); row.lots -= lots; row.cost -= cost; if (!row.lots) ship.cargo = drop(ship.cargo, row);
    recordSale(s, ship, g, lots, h.placeId);
    gainPurse(bits); const net = bits - cost, sum = l => net >= 0 ? (l === 'es' ? 'Ganancia: ' : 'Profit: ') + money(net, l) : (l === 'es' ? 'Pérdida: ' : 'Loss: ') + money(-net, l);
    return { label: p('Sell cargo: ' + g.name.en, 'Vende carga: ' + g.name.es), fact: p('Sold on the quay: ' + lots + ' × ' + g.name.en + '. ' + money(bits, 'en') + ' to your purse, factor and harbor dues already taken. ' + sum('en') + '.', 'Vendido en el muelle: ' + lots + ' × ' + g.name.es + '. ' + money(bits, 'es') + ' a tu bolsa, descontados el corredor y el puerto. ' + sum('es') + '.') };
  }
  return bad('holding_invalid');
}
// Nothing may be left behind when the ship is sold or let again.
export const shipBusy = (s, h) => !h.ship ? null : h.ship.run ? 'ship_away' : h.ship.cargo.length ? 'ship_loaded' : dueNow(s, h) ? 'ship_wages' : null;
export function leaveShip(s, h, turn) { const n = h.ship?.captain && s.npcs[h.ship.captain]; if (n) { n.memory.push({ turn, text: 'The player gave up the ' + h.ship.name + ' and paid them off.' }); if (n.memory.length > 20) n.memory.shift(); } delete h.ship; }

// ---- Wages: crews sign on for a voyage (`work-at-sea`), so they are paid for its days and the days of port that go with it.
// A ship at her moorings costs nothing. Each Coinsday what is due comes out of the savings, never out of the purse.
export const PORT_DAYS = 2;
export const voyageWages = (h, days) => Math.ceil(monthlyWages(h.kind, h.ship) * (days + PORT_DAYS) / MONTH_LENGTH);
export const oweWages = (h, days, limits) => { const bits = voyageWages(h, days); if (bits) h.ship.wages = Math.min(limits.bits, (h.ship.wages || 0) + bits); };
// The Reckoners' bond: what a storm would cost on this crossing, on average, and a quarter more for the Hall.
export function premium(world, h, kind, from, to, days, cost) {
  const icy = [from, to].some(x => world.regionOf(x) === I), storm = [0, 0, 1, 3, 6][2 + (h.ship.captain ? 0 : 1) + (icy ? 1 : 0)] / 36, legs = Math.min(7, Math.ceil(days / LEG));
  return Math.ceil(1.25 * (1 - (1 - storm) ** legs) * (kind.sound ? cost * .1 : kind.price / 10 + cost * .25));
}
const dueNow = (s, h) => h.ship.wages || 0;
const coinsday = day => (day % CYCLE_LENGTH + CYCLE_LENGTH) % CYCLE_LENGTH === 8;
export function runWages(s, h, kind, until, turn, { limits, money }) {
  let last = null; for (let day = h.ship.paid + 1; day <= until; day++) if (coinsday(day)) last = day;
  if (last === null) return null;
  h.ship.paid = last; const due = h.ship.wages || 0; if (!due) return null;
  const acc = s.reckonersAccount, paid = Math.min(due, acc?.balanceBits || 0), left = due - paid;
  if (paid) { acc.balanceBits -= paid; acc.lastTurn = turn; } if (left) h.ship.wages = left; else delete h.ship.wages;
  const n = h.ship.name;
  return p('Wages of the ' + n + ': ' + (paid ? money(paid, 'en') + ' from your savings.' : 'your savings do not reach.') + (left ? ' Still owed: ' + money(left, 'en') + '.' : ''), 'Sueldos de ' + n + ': ' + (paid ? money(paid, 'es') + ' de tus ahorros.' : 'tus ahorros no alcanzan.') + (left ? ' Se les debe: ' + money(left, 'es') + '.' : ''));
}

// ---- Setting sail.
export function sailings(world, s, kindOf) {
  const at = s.location.placeId, out = [], heads = 1 + s.party.companions.length;
  for (const h of (s.holdings?.list || []).filter(q => q.ship && !q.ship.run && q.placeId === at)) for (const r of world.routesFrom(at)) {
    const rig = RIGS[h.kind], fare = world.fare('own', r.days, at, r.to); if (!fare || rig.leg && r.days > rig.leg) continue;
    const owed = h.ship.wages || 0, month = monthlyWages(h.kind, h.ship);
    out.push({ holding: h.id, name: h.ship.name, to: r.to, siteId: berth(world, r.to), days: fare.days, bits: fare.bits * heads, reason: !h.ship.crew ? 'no_crew' : h.owed ? 'ship_hurt' : month && owed > month * OWED_MONTHS ? 'wages_due' : null, source: fare.source });
  }
  return out;
}
// One crossing: the ship, its cabin, its captain and its hold arrive, whatever the sea did. `dice` is the server's own d20s,
// read from the far end so that they are not the ones the Coinsday accounts use.
// What the sea does to one crossing: by the length of it, the ice, and whether somebody who knows the sea has the helm.
export function crossing(world, h, kind, to, days, d6, captain, limits, insured = false) {
  const icy = [h.placeId, to].some(x => world.regionOf(x) === I), risk = 2 + (captain ? 0 : 1) + (icy ? 1 : 0); let worst = 0;
  for (let i = 0; i < Math.min(7, Math.ceil(days / LEG)); i++) { const n = d6() + d6(); worst = Math.max(worst, n <= risk ? 2 : n === risk + 1 ? 1 : 0); }
  // Under the Hall's bond the yard and the lost cargo are paid for: the weather is a story, not a debt.
  if (insured) return { weather: ['fair', 'rough', 'storm'][worst], hurt: 0, lost: [], insured };
  const lost = [], hurt = worst === 2 && !kind.sound ? kind.price / 10 : 0;
  if (worst) for (const c of [...h.ship.cargo]) { const n = Math.min(c.lots, Math.ceil(c.lots * (worst === 2 && !kind.sound ? .25 : .1))); c.cost -= Math.round(c.cost * n / c.lots); c.lots -= n; lost.push({ good: c.good, lots: n }); if (!c.lots) h.ship.cargo = drop(h.ship.cargo, c); }
  if (hurt) h.owed = Math.min(limits.bits, (h.owed || 0) + hurt);
  return { weather: ['fair', 'rough', 'storm'][worst], hurt, lost };
}
export function sail(world, s, order, turn, dice, kindOf, { limits }) {
  const h = s.holdings?.list.find(q => q.id === order.holding); if (!h?.ship) return null;
  const pool = [...dice].reverse(), d6 = () => { while (pool.length) { const n = pool.shift(); if (n <= 18) return (n - 1) % 6 + 1; } return 4; };
  const sea = crossing(world, h, kindOf(h.kind), order.to, order.days, d6, Boolean(h.ship.captain), limits, Boolean(order.insured));
  oweWages(h, order.days, limits);
  const cabin = cabinOf(s, h); h.placeId = order.to; if (cabin) { Object.assign(cabin, { placeId: order.to, siteId: berth(world, order.to), inside: false, guestId: null, invitedId: null }); delete cabin.secondGuestId; }
  const n = h.ship.captain && s.npcs[h.ship.captain]; if (n && n.status !== 'companion') Object.assign(n, { status: 'present', placeId: order.to, siteId: berth(world, order.to), seenTurn: turn });
  return { ship: h.ship.name, days: order.days, ...sea, captain: n?.name || null };
}
export function voyageText(v, money) {
  const list = l => v.lost.map(x => x.lots + ' × ' + goodOf(x.good).name[l]).join('; ');
  const say = l => l === 'es' ? (v.weather === 'fair' ? `${v.ship} llega entero tras ${v.days} ${v.days === 1 ? 'día' : 'días'} de mar.` : v.weather === 'rough' ? `Mala mar en el camino de ${v.ship}.` : `Una tormenta alcanzó a ${v.ship}.`) + (v.insured && v.weather === 'storm' ? ' El seguro del Salón de los Tesoreros cubre los daños.' : '') + (v.hurt ? ` El casco necesita reparación: ${money(v.hurt, l)}.` : '') + (v.lost.length ? ` Se perdió carga: ${list(l)}.` : '')
    : (v.weather === 'fair' ? `The ${v.ship} comes in whole after ${v.days} ${v.days === 1 ? 'day' : 'days'} at sea.` : v.weather === 'rough' ? `Heavy seas on the way for the ${v.ship}.` : `A storm caught the ${v.ship}.`) + (v.insured && v.weather === 'storm' ? ' The Reckoners’ bond covers the damage.' : '') + (v.hurt ? ` The hull needs repairs: ${money(v.hurt, l)}.` : '') + (v.lost.length ? ` Cargo lost: ${list(l)}.` : '');
  return p(say('en'), say('es'));
}

// ---- What the player and the GM see.
const funds = s => Math.max(s.purse.bits, s.reckonersAccount?.balanceBits || 0);
export function shipView(world, s, h, free, kind) {
  const ship = h.ship, r = RIGS[h.kind], here = free && !ship?.run && h.placeId === s.location.placeId; if (!r) return null;
  if (!ship) return { command: false, hold: r.hold, crewBits: r.crew, captainBits: r.captain };
  const used = holdUsed(ship);
  return { command: true, name: ship.name, crew: ship.crew, captain: ship.captain ? s.npcs[ship.captain]?.name || null : null, crewBits: r.crew, captainBits: r.captain, hands: r.hands, wagesBits: dueNow(s, h), hold: r.hold, used, coastal: Boolean(r.leg), run: runView(world, s, h),
    seafarers: here && !ship.captain ? seafarers(s, h).map(n => ({ key: npcKey(n.id), name: n.name })) : [], chest: here && ship.captain && ship.crew ? { near: outlook(world, s, h, 'near', funds(s)), far: outlook(world, s, h, 'far', funds(s)), let: kind.month } : null,
    cargo: ship.cargo.map(c => { const g = goodOf(c.good); return { id: g.id, name: g.name, lots: c.lots, space: g.space, costBits: c.cost, saleBits: here ? saleOf(world, s, ship, g, c.lots) : 0, oneBits: here ? saleOf(world, s, ship, g, 1) : 0 }; }),
    market: here ? GOODS.flatMap(g => { const each = buyPrice(world, g, h.placeId); return each ? [{ id: g.id, name: g.name, space: g.space, priceBits: each, most: Math.max(0, Math.floor((r.hold - used) / g.space)) }] : []; }) : [] };
}
export const shipNote = (world, s, h, lang) => { const x = h.ship, run = x.run, who = x.captain ? s.npcs[x.captain]?.name[lang] : 'the player'; return { what: x.name + ' (' + (lang === 'es' ? 'el barco propio de quien juega' : 'the player’s own ship') + ')', ...(run ? { at: run.leg ? 'at sea, bound for ' + world.entry(run.leg.to).title[lang] : world.entry(h.placeId).title[lang], use: who + ' is trading with it alone and chooses the ports; neither is here' } : { at: h.placeId, use: 'under the player’s own command; its cabin is theirs' }), captain: who, crew: x.crew ? RIGS[h.kind].hands + ' hands' : 'none signed yet', ...(x.cargo.length ? { hold: x.cargo.slice(0, 6).map(c => c.lots + ' × ' + goodOf(c.good).name[lang]).join('; ') } : {}) }; };
// "Bautizo mi balandro como Golondrina": a christening said in the story counts.
const CHRISTENS = /(?<!\p{L})(?:(?:bautizo|nombro|llamo|llamar[eé]) (?:a |al )?(?:mi |el |este |nuestro )?(?:barco|balandro|mercante|nave|velero)(?: (?:como|con el nombre(?: de)?|de nombre))?|(?:mi|el|nuestro) (?:barco|balandro|mercante|nave|velero) se (?:llama|llamar[aá])|i (?:name|christen|call) (?:my|the|this|our) (?:ship|boat|sloop|merchantman|vessel)|(?:my|our) (?:ship|boat|sloop|merchantman|vessel) is (?:called|named))/iu;
export function christening(text) {
  const t = String(text || '').normalize('NFC'), at = CHRISTENS.exec(t); if (!at || /[?¿]/u.test(t)) return null;
  const m = /^[,:]? ["“«*]?((?:(?:[Ee]l|[Ll]a|[Ll]os|[Ll]as|[Tt]he) )?\p{Lu}[\p{L}'’-]*(?: (?:de|del|la|el|los|las|of|the|\p{Lu}[\p{L}'’-]*)){0,4})/u.exec(t.slice(at.index + at[0].length));
  const v = m && m[1].replace(/(?: (?:de|del|la|el|los|las|of|the))+$/u, '').trim();
  return v && clean(v) ? v : null;
}
