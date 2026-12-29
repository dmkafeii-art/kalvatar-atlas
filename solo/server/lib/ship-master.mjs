// The one who knows where to go. A captain, or anybody of the save who knows the sea, reads the same prices the player can
// read and proposes the best voyages; or takes the ship trading alone, port after port, while the player lives elsewhere.
//
// Nothing here is guessed by the GM: the plans come from ship.mjs's prices, the routes from the Atlas, the weather from the
// server's dice. A captain trading alone uses only the money put in the ship's chest, pays the crew and the yard out of it,
// keeps a tenth of the profit (the Atlas's "privilege"; the tenth is Flare's, 29 December) and sends the rest to the savings.
import { CYCLE_LENGTH, MONTH_LENGTH } from './calendar.mjs';
import { today } from './working-account.mjs';
import { isYoung } from './romance.mjs';
import { kindOf } from './holdings.mjs';
import { clearPrivateGuest } from './personal-places.mjs';
import { GOODS, RIGS, berth, buyPrice, crossing, followCabins, goodOf, holdUsed, recordSale, saleOf, sellPrice, share, soldAt, PORT_DAYS, oweWages, premium, voyageWages } from './ship.mjs';

const p = (en, es) => ({ en, es }), int = (n, a, b) => Number.isSafeInteger(n) && n >= a && n <= b;
export const NEAR_DAYS = 12, PLANS = 3, FAR_DAYS = 80;
const GRAVEDAY = 6;
// The save as it was that day, for prices that remember when a port last bought.
const on = (s, day) => ({ ...s, time: { ...s.time, elapsedMinutes: s.time.elapsedMinutes - (today(s) - day) * 1440 } });

// Shortest way by sea to every port, never by a crossing the hull cannot make.
const charts = new WeakMap();
export function voyages(world, from, leg = Infinity) {
  if (!charts.has(world)) charts.set(world, new Map()); const chart = charts.get(world), key = from + '|' + leg; if (chart.has(key)) return chart.get(key);
  const best = new Map([[from, 0]]), open = new Set([from]);
  while (open.size) {
    const at = [...open].sort((a, b) => best.get(a) - best.get(b))[0]; open.delete(at);
    for (const r of world.routesFrom(at)) { const d = best.get(at) + r.days; if (r.days <= leg && d < (best.get(r.to) ?? Infinity)) { best.set(r.to, d); open.add(r.to); } }
  }
  best.delete(from); chart.set(key, best); return best;
}
// The best hold for one crossing: price steps as a port fills up, best use of the space first, or of the coins if they run short.
function fill(world, s, ship, at, to, room, money) {
  const steps = GOODS.flatMap(g => {
    const buy = buyPrice(world, g, at), each = buy && sellPrice(world, g, to); if (!each) return [];
    const had = soldAt(s, ship, g, to), out = []; let n = had;
    for (const end of [g.deep, 2 * g.deep, 4 * g.deep, Infinity]) if (n < end) { const gain = Math.floor(each * share(g, n) / 4) - buy; if (gain > 0) out.push({ g, buy, gain, lots: Math.min(end - n, 300) }); n = end; }
    return out;
  });
  const pack = key => {
    const load = new Map(); let left = room, coins = money, gain = 0;
    for (const x of [...steps].sort((a, b) => key(b) - key(a))) { const n = Math.min(x.lots, Math.floor(left / x.g.space), Math.floor(coins / x.buy)); if (n <= 0) continue; load.set(x.g.id, (load.get(x.g.id) || 0) + n); left -= n * x.g.space; coins -= n * x.buy; gain += n * x.gain; }
    return { load: [...load].map(([good, lots]) => ({ good, lots })), cost: money - coins, gain };
  };
  const a = pack(x => x.gain / x.g.space), b = pack(x => x.gain / x.buy); return b.gain > a.gain ? b : a;
}
const carried = (world, s, ship, to) => ship.cargo.reduce((n, c) => { const v = saleOf(world, s, ship, goodOf(c.good), c.lots, to); return v ? n + v - c.cost : n; }, 0);
// What is worth doing from this port, the next voyage included: a poor cargo towards a rich port may be the best start.
// Everything is counted clean: after the crew, the captain, the Hall's bond and, with the player aboard, the rations.
export function plans(world, s, h, { at = h.placeId, money, reach = 'far', only = null, heads = 0 }) {
  const kind = kindOf(h.kind), costs = (from, to, days, cost) => voyageWages(h, days) + premium(world, h, kind, from, to, days, cost) + 2 * days * heads;
  // Wages and bond are set aside before a single sack is bought.
  const stock = (from, to, days, space, coins) => { const first = fill(world, s, ship, from, to, space, Math.max(0, coins - costs(from, to, days, 0))); return fill(world, s, ship, from, to, space, Math.max(0, coins - costs(from, to, days, first.cost))); };
  const rig = RIGS[h.kind], ship = h.ship, room = rig.hold - holdUsed(ship), far = reach === 'near' ? NEAR_DAYS : FAR_DAYS, out = [];
  for (const [to, days] of voyages(world, at, rig.leg)) {
    if (only ? to !== only : days > far || !world.place(to)?.port) continue;
    const x = stock(at, to, days, room, money), sale = carried(world, s, ship, to), next = only ? null : [...voyages(world, to, rig.leg)].filter(([e, d]) => d <= far && world.place(e)?.port).map(([e, d]) => ({ ...stock(to, e, d, rig.hold, money + x.gain - costs(at, to, days, x.cost)), to: e, d })).map(e => ({ ...e, net: e.gain - costs(to, e.to, e.d, e.cost) })).sort((a, b) => b.net / (days + b.d) - a.net / (days + a.d))[0];
    const gain = x.gain + sale, bond = premium(world, h, kind, at, to, days, x.cost + ship.cargo.reduce((n, c) => n + c.cost, 0)), wages = voyageWages(h, days), net = gain - wages - bond - 2 * days * heads, then = Math.max(0, next?.net || 0);
    out.push({ to, days, ...x, sale, gain, wages, bond, net, next: then ? { to: next.to, load: next.load, cost: next.cost, costs: next.gain - next.net, net: next.net, days: next.d } : null, score: (net + then) / (days + (then ? next.d : 0) + 2 * PORT_DAYS) });
  }
  return out.filter(x => only || x.score > 0).sort((a, b) => b.score - a.score || a.days - b.days);
}

// ---- Who knows the sea.
const SEA = /(?<!\p{L})(?:sailors?|seam[ae]n|deckhands?|ship['’]?s captain|captain of (?:a|the|your|her|his) (?:ship|sloop|boat|vessel)|first mate|helms(?:man|woman)|navigators?|harbor pilots?|bos['’]?u?n|boatswain|whalers?|fisher(?:man|woman)|sailed (?:for|with|as|on|the)|grew up (?:on|at) (?:a |the )?(?:ships?|boats?|sea)|knows (?:the sea|ships|these waters)|marin[eo]r[oa]s?|naveg(?:ante|aba|o)|timonel(?:a)?|contramaestre|pilot[oa] (?:de puerto|del puerto)|capitan[ae]? de(?:l| un| su| tu)? barco|balleter[oa]|ballener[oa]|pescador(?:a)?|crecio en (?:un barco|el mar|barcos)|conoce (?:el mar|los barcos|estas aguas)|al mando de tu barco)(?!\p{L})/u;
const fold = v => String(v || '').normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
export const knowsSea = (state, n) => SEA.test([n.role?.en, n.role?.es, n.name?.en, state.npcNotes?.[n.id], ...(n.memory || []).map(m => m.text)].map(fold).join(' . '));
// People of this save who could take the helm: they are here, know the sea, and hold nothing against the player.
export function seafarers(state, h) {
  const at = state.location;
  return Object.values(state.npcs).filter(n => n.met && n.saveLocal && !n.shopKind && !n.unnamed && !n.offDuty && !n.companionSeparated && (n.status === 'companion' || n.status === 'present' && n.placeId === at.placeId && (n.siteId ?? null) === (at.siteId ?? null)) && !(state.history.sceneApart || []).includes(n.id) && n.id !== h?.ship?.captain && !(n.relationship?.trust < 0) && !(n.relationship?.grievances || []).length && !isYoung(state, n) && knowsSea(state, n)).slice(0, 4);
}
export const npcKey = id => id.replaceAll(':', '~'), npcOf = key => String(key || '').replaceAll('~', ':');

// ---- Trading alone.
export function validRun(world, x, limits) {
  return x && typeof x === 'object' && Object.keys(x).every(k => ['fund', 'base', 'home', 'reach', 'ready', 'made', 'back', 'leg'].includes(k)) && int(x.fund, 0, limits.bits) && int(x.base, 1, limits.bits) && world.isPlace(x.home) && ['near', 'far'].includes(x.reach) && int(x.ready, -1e6, 1e9) && int(x.made, 0, limits.bits) && (x.back === undefined || world.isPlace(x.back))
    && (x.leg === undefined || x.leg && Object.keys(x.leg).every(k => ['to', 'days', 'due'].includes(k)) && world.isPlace(x.leg.to) && int(x.leg.days, 1, 1000) && int(x.leg.due, -1e6, 1e9));
}
// What a chest needs: the dearest hold of the next two voyages, and a month of wages.
export function wantedChest(world, s, h, reach, most) {
  const x = plans(world, s, h, { money: most, reach })[0]; if (!x) return 0;
  return Math.max(1, Math.min(most, Math.ceil((x.wages + x.bond + 1.2 * Math.max(x.cost, x.next ? x.next.cost + x.next.costs : 0)) / 10) * 10));
}
// What leaving it to the captain brings home in a month. Not an estimate from one good voyage: the same captain, the same
// prices and the same year are played out first, empty crossings and tired markets included, and that is the figure shown.
// Nothing is offered that does not beat letting the hull, which asks for no chest and no trouble.
const YEAR = 365, seen = new Map();
export function yearOf(world, s, h, reach, fund) {
  const x = h.ship, key = [h.kind, h.placeId, today(s), reach, fund, Boolean(x.captain), JSON.stringify([x.cargo, x.sold || [], x.wages || 0, h.owed || 0])].join('|'); if (seen.has(key)) return seen.get(key);
  const hull = { id: h.id || 'h1', kind: h.kind, placeId: h.placeId, use: 'own', ...(h.owed ? { owed: h.owed } : {}), ship: { ...structuredClone(x), name: x.name || 'x', crew: true, captain: 'c' } }, had = x.cargo.reduce((n, c) => n + c.cost, 0);
  const t = { time: { ...s.time }, language: 'en', location: { ...s.location }, party: { companions: [] }, history: { turns: 1 }, personalPlaces: [], npcs: { c: { id: 'c', name: { en: 'c', es: 'c' }, memory: [], status: 'present' } }, holdings: { list: [hull] } };
  sendOff(world, t, hull, { fund, reach, turn: 1 }); t.time.elapsedMinutes += YEAR * 1440; runMasters(world, t, 1, [], kindOf, { limits: { bits: 1e12 }, money: String });
  const run = hull.ship.run, worth = (t.reckonersAccount?.balanceBits || 0) + (run ? run.fund + hull.ship.cargo.reduce((n, c) => n + c.cost, 0) : hull.ship.cargo.reduce((n, c) => n + c.cost, 0)) - (hull.ship.wages || 0) - fund - had, month = run ? Math.floor(worth * MONTH_LENGTH / YEAR) : 0;
  if (seen.size > 200) seen.clear(); seen.set(key, month); return month;
}
export function outlook(world, s, h, reach, most) {
  const chest = most > 0 ? wantedChest(world, s, h, reach, most) : 0, month = chest ? yearOf(world, s, h, reach, chest) : 0;
  return month > kindOf(h.kind).month ? { chest, month } : null;
}
export function sendOff(world, s, h, { fund, reach, turn }) {
  const n = s.npcs[h.ship.captain]; s.party.companions = s.party.companions.filter(id => id !== n.id); clearPrivateGuest(s, n.id); delete n.service; delete n.companionSeparated;
  n.status = 'away'; if (s.history.focus === n.id) s.history.focus = null;
  n.memory.push({ turn, text: 'Took the ' + h.ship.name + ' trading for the player, with a chest of ' + fund + ' Bits.' }); if (n.memory.length > 20) n.memory.shift();
  h.ship.run = { fund, base: fund, home: h.placeId, reach, ready: today(s), made: 0 };
}
export function callBack(world, s, h) {
  const run = h.ship.run, here = s.location.placeId, from = run.leg?.to || h.placeId, way = voyages(world, from, RIGS[h.kind].leg); run.back = here === from || way.has(here) && world.place(here)?.port ? here : run.home;
  const days = (run.leg ? Math.max(0, run.leg.due - today(s)) + PORT_DAYS : 0) + (run.back === from ? 0 : way.get(run.back) || 0); return { to: run.back, days };
}
function savings(s, bits, turn, limits) { if (bits <= 0) return; const a = s.reckonersAccount ||= { institution: 'reckoners-hall', balanceBits: 0, openedTurn: turn, lastTurn: turn }; a.balanceBits = Math.min(limits.bits, a.balanceBits + bits); a.lastTurn = turn; }
function lieIn(s, world, h, day, ashore) {
  followCabins(s, world); const n = s.npcs[h.ship.captain]; if (!n) return;
  Object.assign(n, { placeId: h.placeId, siteId: berth(world, h.placeId), status: ashore ? 'present' : 'away' }); const c = (s.personalContacts || []).find(q => q.id === n.id); if (c) Object.assign(c, { placeId: n.placeId, siteId: n.siteId });
}
// Everything that happened since the last turn to the ships that trade alone. Dates decide, so it can be told only once.
export function runMasters(world, s, turn, dice, kindOf, { limits, money }) {
  const now = today(s), pool = dice.slice(Math.floor(dice.length / 2)), d6 = () => { while (pool.length) { const n = pool.shift(); if (n <= 18) return (n - 1) % 6 + 1; } return 4; }, told = [];
  for (const h of s.holdings?.list || []) {
    const ship = h.ship, run = ship?.run; if (!run) continue;
    const news = { ports: [], sent: 0, storms: 0, end: null }, close = why => { savings(s, run.fund, turn, limits); news.end = { why, bits: run.fund }; delete ship.run; lieIn(s, world, h, now, true); };
    for (let guard = 0; guard < 500 && ship.run; guard++) {
      if (run.leg) {
        if (run.leg.due > now) break;
        const leg = run.leg, day = leg.due, then = on(s, day), v = crossing(world, h, kindOf(h.kind), run.leg.to, run.leg.days, d6, true, limits, true); if (v.weather === 'storm') news.storms++;
        h.placeId = run.leg.to; delete run.leg; run.ready = day + PORT_DAYS; news.ports.push(h.placeId);
        for (const c of [...ship.cargo]) { const g = goodOf(c.good), bits = saleOf(world, then, ship, g, c.lots, h.placeId); if (!bits || bits < c.cost / 2 && !run.back) continue; run.fund = Math.min(limits.bits, run.fund + bits); recordSale(then, ship, g, c.lots, h.placeId); ship.cargo = ship.cargo.filter(q => q !== c); }
        oweWages(h, leg.days, limits);
        // Old repairs are paid little by little, never with the money that buys the next cargo.
        for (const [o, k, keep] of [[ship, 'wages', 0], [h, 'owed', Math.ceil(run.base * .7)]]) { const due = Math.min(o[k] || 0, Math.max(0, run.fund - keep)); run.fund -= due; if (o[k] === due) delete o[k]; else if (due) o[k] -= due; }
        const over = run.fund - run.base; if (over > 0) { const kept = over - Math.floor(over / 10); run.fund = run.base; run.made = Math.min(limits.bits, run.made + kept); news.sent += kept; savings(s, kept, turn, limits); }
        if (run.back === h.placeId) close('home');
        continue;
      }
      if (run.back === h.placeId) { close('home'); break; }
      if (run.ready > now) break;
      if (run.fund < 1 && !ship.cargo.length) { close('broke'); break; }
      if (((run.ready % CYCLE_LENGTH) + CYCLE_LENGTH) % CYCLE_LENGTH === GRAVEDAY) { run.ready++; continue; }
      const then = on(s, run.ready), x = plans(world, then, h, { money: run.fund, reach: run.reach, only: run.back || null })[0]; if (!x) { close('idle'); break; }
      for (const c of x.load) { const bits = buyPrice(world, goodOf(c.good), h.placeId) * c.lots, had = ship.cargo.find(q => q.good === c.good); run.fund -= bits; if (had) { had.lots += c.lots; had.cost += bits; } else ship.cargo.push({ good: c.good, lots: c.lots, cost: bits }); }
      run.fund -= Math.min(run.fund, x.bond); run.leg = { to: x.to, days: x.days, due: run.ready + x.days };
    }
    if (ship.run) lieIn(s, world, h, now, false);
    if (news.ports.length || news.end) told.push(p(tell(world, h, news, now, money, 'en'), tell(world, h, news, now, money, 'es')));
  }
  return told.length ? p(told.map(x => x.en).join(' '), told.map(x => x.es).join(' ')) : null;
}
const title = (world, id, l) => world.entry(id).title[l];
function tell(world, h, x, now, money, l) {
  const es = l === 'es', n = h.ship.name, at = title(world, h.placeId, l), leg = h.ship.run?.leg, days = d => d + (es ? d === 1 ? ' día' : ' días' : d === 1 ? ' day' : ' days');
  return [es ? 'Noticias de ' + n + ': ' : 'News of the ' + n + ': ', x.ports.length > 1 ? es ? x.ports.length + ' travesías; la última, a ' + at + '.' : x.ports.length + ' voyages; the last, to ' + at + '.' : x.ports.length ? es ? 'llegó a ' + at + '.' : 'it reached ' + at + '.' : es ? 'está en ' + at + '.' : 'it lies at ' + at + '.',
    x.storms ? es ? ' Le alcanzó una tormenta; el seguro cubrió los daños.' : ' A storm caught it; the bond covered the damage.' : '', x.sent ? (es ? ' A tus ahorros: ' : ' To your savings: ') + money(x.sent, l) + '.' : x.ports.length ? es ? ' Esta vez no dejó ganancia.' : ' No profit this time.' : '',
    x.end ? (x.end.why === 'home' ? es ? ' Vuelve a estar a tus órdenes.' : ' It is yours to command again.' : x.end.why === 'broke' ? es ? ' La caja no alcanza para seguir y espera allí tus órdenes.' : ' The chest cannot carry it further; it waits there for you.' : es ? ' No encuentra un negocio que deje ganancia y prefiere esperar allí tus órdenes.' : ' It finds no trade that leaves a profit and would rather wait there for you.') + (x.end.bits ? (es ? ' La caja vuelve a tus ahorros: ' : ' The chest returns to your savings: ') + money(x.end.bits, l) + '.' : '') : leg ? es ? ' Ahora va a ' + title(world, leg.to, l) + ' y llega en ' + days(Math.max(0, leg.due - now)) + '.' : ' Now bound for ' + title(world, leg.to, l) + ', due in ' + days(Math.max(0, leg.due - now)) + '.' : ''].join('');
}
export const runView = (world, s, h) => { const r = h.ship.run; return r && { fundBits: r.fund, baseBits: r.base, madeBits: r.made, reach: r.reach, back: r.back ? world.entry(r.back).title : null, at: world.entry(h.placeId).title, to: r.leg ? world.entry(r.leg.to).title : null, days: r.leg ? Math.max(0, r.leg.due - today(s)) : 0 }; };
export const cargoLine = (load, l) => load.map(c => c.lots + ' × ' + goodOf(c.good).name[l]).join('; ');

// ---- What the player says about it.
const SHIP = /(?<!\p{L})(?:barcos?|balandro|mercante|nave|velero|tripulacion|capitan[ae]?|timon|rumbo|zarp\p{L}*|naveg\p{L}*|ship|sloop|boat|merchantman|vessel|crew|captain|helm|sail\p{L}*|voyage|cargo|carga)(?!\p{L})/u;
const ASKS = /(?<!\p{L})(?:adonde|donde|que (?:rumbo|puerto|ruta|viaje)|rumbo|sug[ie]\p{L}*|recom[ie]\p{L}*|prop[ou]\p{L}*|consejo|conviene|decid\p{L}*|elig\p{L}*|elij\p{L}*|encarg\p{L}*|a cargo|comerci\p{L}*|negoci\p{L}*|contrat\p{L}*|capitan[ae]?|where|which (?:port|way)|what course|suggest\p{L}*|recommend\p{L}*|advice|advise|decide|choose|pick|charge|trad(?:e|ing)|hire|captain)(?!\p{L})/u;
export const asksMaster = (text, names) => { const t = fold(text); return ASKS.test(t) && (SHIP.test(t) || names.some(n => n && t.includes(fold(n)))); };
// A plain order: 'trade' (alone, the captain chooses), 'voyage' (all aboard, the captain chooses), 'crew', 'captain'.
export function masterOrder(text) {
  const t = fold(text); if (/[?¿]/u.test(text) || /(?<!\p{L})(?:no|nunca|not|never|don['’]?t|manana|tomorrow|si|if)(?!\p{L})/u.test(t)) return null;
  if (/(?<!\p{L})(?:elige|elija|escoge|decide|decida|escoja) (?:tu |usted |ella |el )?(?:el )?(?:rumbo|puerto|destino)(?!\p{L})|llev[ae]nos (?:adonde|a donde|donde) (?:quieras|convenga|mejor|sea|mas)|(?:choose|pick|set) (?:the|our|a) (?:course|port|destination)(?!\p{L})|take us (?:where|wherever)/u.test(t)) return { op: 'voyage' };
  if (/(?<!\p{L})(?:enc[aá]rgate|que se encargue|se encarg(?:a|ue)|hazte cargo|ocupate|llevate) (?:\p{L}+ ){0,3}(?:del?|el|la|mi|nuestro) ?(?:barco|balandro|mercante|nave)|encargate tu del barco|que (?:\p{L}+ ){1,3}se encargue del? (?:mi |nuestro )?(?:barco|balandro|mercante|nave)|(?:comerci[ae]|navega|negoci[ae]) (?:tu )?por (?:tu|su) cuenta|(?:take|you have) charge of (?:the|my|our) (?:ship|sloop|boat)|take (?:the|my|our) (?:ship|sloop|boat) (?:and trade|trading|out trading)|trade (?:with (?:the|my) (?:ship|sloop|boat) )?on (?:your|his|her|their) own/u.test(t)) return { op: 'trade', reach: /(?<!\p{L})(?:lejos|donde mas|far|wherever)(?!\p{L})/u.test(t) ? 'far' : 'near' };
  if (/(?<!\p{L})(?:contrato|contratamos|contratemos|quiero contratar|i hire|we hire|i want to hire|let['’]?s hire|sign on) (?:\p{L}+ ){0,2}(?:tripulacion|marineros|crew|sailors|hands)(?!\p{L})/u.test(t)) return { op: 'crew' };
  if (/(?<!\p{L})(?:contrato|contratamos|contratemos|quiero contratar|i hire|we hire|i want to hire|let['’]?s hire) (?:\p{L}+ ){0,2}(?:capitan[ae]?|captain)(?!\p{L})/u.test(t)) return { op: 'captain' };
  if (/(?<!\p{L})(?:se|seas|sea|seras|sera|nombro|be|as|make|name)(?!\p{L})[^.!]{0,40}(?<!\p{L})(?:capitan[ae]?|captain)(?!\p{L})/u.test(t)) return { op: 'name' };
  return null;
}
