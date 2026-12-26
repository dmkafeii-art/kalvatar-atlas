// Crimes, the law and a name in each town. The offences, their fines, who comes for you, what a bribe is worth and
// the price on a head are the Atlas's (adventurers.json, "law"). When the law shows up, what a sentence takes in
// days and what a name is worth are house rules of this game, not canon. The engine owns coins, days and dice; the
// DM may only report an offence the player committed in the scene, never arrest or fine anybody.
import { fold, isRefusal } from './continuity.mjs';

const pair = (en, es) => ({ en, es }), DAY = 1440;
const isInt = (n, lo, hi) => Number.isSafeInteger(n) && n >= lo && n <= hi;
// [tier, fine, name]
export const CRIMES = Object.freeze({
  brawl: [0, [5, 30], pair('A tavern brawl, fists only', 'Una pelea de taberna, solo a puñetazos')],
  drunk: [0, [2, 10], pair('Drunk and loud in the street at night', 'Borracho y escandaloso en la calle de noche')],
  theft: [1, [10, 50], pair('Petty theft: a purse, a coat, a loaf', 'Un robo menor: una bolsa, un abrigo, un pan')],
  smuggling: [1, [100, 500], pair('Smuggling: goods landed without duty', 'Contrabando: mercancía desembarcada sin pagar derechos')],
  assault: [2, [200, 1000], pair('Assault with a blade, and nobody died', 'Una agresión con arma blanca, y nadie murió')],
  'grand-theft': [2, [500, 3000], pair('Stealing a horse, a saurian, or a cargo', 'Robar un caballo, un saurio o una carga')],
  coin: [2, [500, 2000], pair('Passing drowned Anchors (false gold)', 'Pasar Anclas ahogadas (oro falso)')],
  seal: [2, [1000, 5000], pair('A false customs seal, or a false manifest', 'Un sello de aduana falso, o un manifiesto falso')],
  temple: [2, [500, 2000], pair('Defiling a temple, or breaking a great oath', 'Profanar un templo, o romper un gran juramento')],
  murder: [3, [5000, 20000], pair('Murder', 'Asesinato')],
});
export const BOUNTY = Object.freeze([null, [500, 1000], [2000, 6000], [10000, 40000]]);
const WATCH = pair('the watch', 'la guardia'), SOLDIERS = pair('the house’s soldiers', 'los soldados de la casa'), KESS = pair('Mother Kess’s people', 'la gente de Madre Kess');
// Who comes, how much heavier the fines are, and [chance, cost] of a bribe at the arrest.
export const COURTS = Object.freeze({
  goldwind: { who: WATCH, mult: 1.5, bribe: [0.75, [10, 10]] },
  frontier: { who: SOLDIERS, mult: 1, bribe: [0.2, [100, 500]] },
  'heartland-lord': { who: SOLDIERS, mult: 1, bribe: [0.2, [100, 500]] },
  colonial: { who: WATCH, mult: 1, bribe: [0.75, [10, 10]] },
  hold: { who: SOLDIERS, mult: 1, bribe: [0.2, [100, 500]] },
  fairweather: { who: KESS, mult: 1, bribe: [1, [100, 1000]] },
});
export const courtOf = (placeId, region) => placeId === 'goldwind' ? 'goldwind' : placeId === 'varan-port' ? 'fairweather'
  : { 'northern-frontier': 'frontier', heartland: 'heartland-lord', 'central-heartland': 'heartland-lord', 'southern-wilds': 'colonial', 'icy-expanse': 'hold' }[region] || 'heartland-lord';

// House rules.
const SENTENCE = [1, 14, 72, 36], NAME_COST = [1, 2, 4, 8], COMES = [2, 4, 7, 12], FORGOTTEN = [10, 72, null, null], WAY_OUT = [10, 13, 16, 19];
const MAX = 20, MAX_NAME = 10;

const lawOf = s => s.law ?? (s.law = { records: [], names: {} });
export const openRecords = (s, placeId = s.location.placeId) => (s.law?.records || []).filter(r => r.placeId === placeId && r.seen);
export const lawStop = s => s.law?.stop && s.law.stop.placeId === s.location.placeId && openRecords(s).length ? s.law.stop : null;
const worst = list => Math.max(...list.map(r => CRIMES[r.crime][0]));
const total = list => list.reduce((n, r) => n + r.fine, 0);
const spread = ([a, b], n) => a + (n * 7919) % (b - a + 1);

export function nameHere(s, placeId = s.location.placeId, day = null) {
  const n = s.law?.names?.[placeId];
  if (!n) return 0;
  // A bad name fades: one step every ten days without another.
  return n.score < 0 && day != null ? Math.min(0, n.score + Math.floor(Math.max(0, day - n.day) / 10)) : n.score;
}
const WORDS = [[-7, pair('Infamous', 'Infame')], [-4, pair('Ill-spoken', 'De mala fama')], [-1, pair('Watched', 'Bajo sospecha')], [0, pair('Unknown', 'Sin fama')], [3, pair('Well spoken of', 'De buen nombre')], [6, pair('Respected', 'Persona respetada')], [Infinity, pair('Beloved', 'Muy querido por la gente')]];
export const nameWord = score => WORDS.find(([top]) => score <= top)[1];
export function addName(s, delta, text, turn, day) {
  const law = lawOf(s), id = s.location.placeId, score = nameHere(s, id, day), old = law.names[id];
  law.names[id] = { score: Math.max(-MAX_NAME, Math.min(MAX_NAME, score + delta)), day, deeds: [...(old?.deeds || []), { turn, delta, text }].slice(-4) };
}

export function commit(s, crime, { seen, turn, day, region, victim = null }) {
  const law = lawOf(s), [tier, fine, name] = CRIMES[crime], court = COURTS[courtOf(s.location.placeId, region)];
  const r = { id: 'crime-' + turn, crime, placeId: s.location.placeId, turn, day, seen, fine: Math.max(1, Math.round(spread(fine, turn) * court.mult)), ...(victim ? { victim } : {}) };
  law.records = [...law.records.filter(x => x.id !== r.id), r];
  while (law.records.length > MAX) law.records.splice(Math.max(0, law.records.findIndex(x => !x.seen)), 1);
  if (seen) addName(s, -NAME_COST[tier], name, turn, day);
  return r;
}

// ---- What the player may do when stopped, and paying of their own accord.
export function lawActions(s, { region, preview, dcs, coins, priv, routes }) {
  const list = openRecords(s);
  if (!list.length || priv) return [];
  const stop = lawStop(s), tier = worst(list), fine = total(list), court = COURTS[courtOf(s.location.placeId, region)], who = court.who, out = [];
  const upper = t => t[0].toUpperCase() + t.slice(1), add = a => out.push({ available: true, reason: null, kind: 'activity', law: true, ...a });
  const pay = { minutes: 20, price: fine, available: s.purse.bits >= fine, reason: s.purse.bits >= fine ? null : 'purse', effects: [{ type: 'bits', delta: -fine, why: 'fine' }] };
  if (tier < 3) add({ id: 'law:pay', minutes: pay.minutes, price: fine, available: pay.available, reason: pay.reason,
    label: pair((stop ? 'Pay the fine' : 'Settle your fines with the law') + ' (' + coins(fine, 'en') + ')', (stop ? 'Paga la multa' : 'Salda tus multas con la ley') + ' (' + coins(fine, 'es') + ')'),
    outcome: { text: pair('You pay ' + coins(fine, 'en') + '. The fine is entered as paid, and the law has nothing more to ask of you here.', 'Pagas ' + coins(fine, 'es') + '. La multa queda anotada como pagada, y la ley no tiene nada más que pedirte aquí.'), effects: pay.effects, law: { op: 'clear', paid: true } } });
  const days = SENTENCE[tier], exile = tier === 3 && routes?.length ? routes[0] : null;
  const span = l => days === 1 ? (l === 'es' ? 'una noche en el calabozo' : 'a night in the cells') : l === 'es' ? days + ' días de encierro' : days + ' days locked up';
  add({ id: 'law:surrender', minutes: days * DAY, label: pair('Give yourself up (' + span('en') + (exile ? ', then exile' : '') + ')', 'Entrégate (' + span('es') + (exile ? ', y después el destierro' : '') + ')'),
    outcome: { text: pair('You give yourself up. ' + upper(span('en')) + (exile ? ', and then you are put on a ship to ' + exile.name.en + ', banished from here.' : ', and the account is closed.'), 'Te entregas. ' + upper(span('es')) + (exile ? ', y después te suben a un barco rumbo a ' + exile.name.es + ', con destierro de este lugar.' : ', y la cuenta queda cerrada.')),
      effects: exile ? [{ type: 'move', placeId: exile.id, siteId: null }] : [], law: { op: 'clear', from: s.location.placeId } } });
  if (!stop) return out;
  const odds = skills => skills.flatMap(skill => dcs.map(dc => ({ skill, dc, p: preview({ skill, dc }).probability })));
  const best = (skills, dc) => { const c = odds(skills).filter(x => x.dc === dc).sort((a, b) => b.p - a.p)[0]; return { skill: c.skill, dc: c.dc, mode: 'normal' }; };
  if (!stop.tried) {
    add({ id: 'law:talk', minutes: 10, check: best(['persuasion', 'deception'], WAY_OUT[tier]), label: pair('Talk your way out', 'Convéncelos de que te dejen ir'),
      success: { text: pair('They let you go, for today. The charge still stands.', 'Te dejan ir, por hoy. El cargo sigue en pie.'), effects: [], law: { op: 'quiet', days: 2 } },
      failure: { text: pair('They do not believe a word, and they do not let go. The fine rises by half.', 'No te creen una palabra, y no te sueltan. La multa sube a la mitad más.'), effects: [], law: { op: 'worse' } } });
    const [chance, range] = court.bribe, cost = spread(range, stop.turn), all = odds(['persuasion', 'deception', 'trade']), unit = all[0].p > 1 ? 100 : 1;
    const near = all.reduce((a, b) => Math.abs(b.p - chance * unit) < Math.abs(a.p - chance * unit) ? b : a);
    add({ id: 'law:bribe', minutes: 5, price: cost, available: s.purse.bits >= cost, reason: s.purse.bits >= cost ? null : 'purse', check: { skill: near.skill, dc: near.dc, mode: 'normal' }, label: pair('Slip them a bribe (' + coins(cost, 'en') + ')', 'Ofréceles un soborno (' + coins(cost, 'es') + ')'),
      success: { text: pair(upper(who.en) + (tier < 2 ? ' take the coin and forget your face.' : ' look the other way, for now.'), upper(who.es) + (tier < 2 ? ' toma la moneda y se olvida de tu cara.' : ' mira para otro lado, por ahora.')), effects: [{ type: 'bits', delta: -cost, why: 'bribe' }], law: tier < 2 ? { op: 'clear' } : { op: 'quiet', days: 5 } },
      failure: { text: pair('They take the coin, and hold you all the same. The fine rises by half.', 'Se quedan con la moneda, y te retienen igual. La multa sube a la mitad más.'), effects: [{ type: 'bits', delta: -cost, why: 'bribe' }], law: { op: 'worse' } } });
    add({ id: 'law:flee', minutes: 15, check: best(['athletics', 'stealth'], Math.min(16, WAY_OUT[tier])), label: pair('Run for it', 'Echa a correr'),
      success: { text: pair('You lose them in the streets. They know your face now.', 'Los pierdes entre las calles. Ahora conocen tu cara.'), effects: [], law: { op: 'quiet', days: 1 } },
      failure: { text: pair('They bring you down before the corner. It hurts, and the fine rises by half.', 'Te derriban antes de la esquina. Duele, y la multa sube a la mitad más.'), effects: s.health.current > 2 ? [{ type: 'health', delta: -2 }] : [], law: { op: 'worse' } } });
  }
  return out;
}
export function applyLaw(s, law, { turn, day, region }) {
  if (!law) return;
  const l = lawOf(s), place = law.from || s.location.placeId;
  if (law.op === 'clear') { l.records = l.records.filter(r => r.placeId !== place || !r.seen); delete l.stop; if (law.paid) delete l.quietUntil; }
  if (law.op === 'quiet') { delete l.stop; l.quietUntil = s.time.elapsedMinutes + law.days * DAY; }
  if (law.op === 'worse') { for (const r of openRecords(s)) r.fine = Math.min(1e6, Math.ceil(r.fine * 1.5)); if (l.stop) l.stop.tried = true; }
  if (law.op === 'crime') commit(s, law.crime, { seen: law.seen, turn, day, region, victim: law.victim });
}

// Once a turn, outdoors: old small matters are forgotten, and the law may find somebody it looks for.
export function lawTick(s, { turn, day, region, roll, priv, moved }) {
  const l = s.law;
  if (!l) return null;
  l.records = l.records.filter(r => { const keep = FORGOTTEN[CRIMES[r.crime][0]]; return keep == null || day - r.day < keep; });
  if (l.stop && !lawStop(s)) delete l.stop;
  const list = openRecords(s);
  if (l.stop || priv || !list.length || (l.quietUntil || 0) > s.time.elapsedMinutes || list.every(r => r.turn >= turn)) return null;
  if (roll() > Math.min(18, COMES[worst(list)] * (moved ? 2 : 1))) return null;
  l.stop = { placeId: s.location.placeId, turn };
  return stopText(s, region);
}
export function stopText(s, region) {
  const list = openRecords(s), who = COURTS[courtOf(s.location.placeId, region)].who, names = l => [...new Set(list.map(r => CRIMES[r.crime][2][l].split(':')[0]))].join('; ');
  const up = t => t[0].toUpperCase() + t.slice(1), many = /^los /u.test(who.es);
  return pair(up(who.en) + (/watch/.test(who.en) ? ' stops' : ' stop') + ' you. The charge: ' + names('en') + '.', up(who.es) + (many ? ' te cierran' : ' te cierra') + ' el paso. El cargo: ' + names('es') + '.');
}

// ---- Theft in the player's own words, outside quotes: "*robo una daga del puesto*", "*I pick his pocket*".
const STEAL = /(?<!\p{L})(?<!(?:^|[^\p{L}])(?:el|un|del|al|este|ese|aquel|mi|tu|su|por|de|cada|otro|ningun|no|ni|nunca|jamas) )(?:(?:yo )?(?:(?:me|le|les|te) )?(?:robo|hurto|birlo|afano|sustraigo)|(?:intento|trato de|procuro|voy a|aprovecho para|decido|logro)(?: \p{L}+)? (?:robar|hurtar|birlar|afanar)\p{L}*|(?:i|and|then) (?:\p{L}+ly )?(?:steal|pickpocket|shoplift|swipe|filch|pilfer|rob|burgle)|i (?:try|attempt|decide|manage) to (?:(?:steal|pickpocket|shoplift|swipe|filch|pilfer|rob)|(?:pick|lift) (?:his|her|their|the|a)(?: \p{L}+)? (?:pocket|purse|wallet))|i (?:pick|lift) (?:his|her|their|the|a)(?: \p{L}+)? (?:pocket|purse|wallet))(?!\p{L})(?<rest>[^.;!\n]*)/u;
// A stolen kiss is not a crime.
const TENDER = /(?<!\p{L})(?:besos?|besito|kiss(?:es)?|mirad\p{L}*|glances?|looks?|sonris\p{L}*|smiles?|coraz\p{L}*|hearts?|aliento|breath|atencion|attention|show|escena|scene|momentos?|moments?|risas?|laughs?|bailes?|dances?|abraz\p{L}*|hugs?|suspir\p{L}*|sue[nñ]os?|sleep|naps?|siesta|tiempo|time|nights?|noches?|sorbos?|sips?|bocados?|bites?)(?!\p{L})/u;
const GRAND = /(?<!\p{L})(?:caballos?|horses?|saurios?|saurians?|carga(?:mento)?|cargo|carreta|wagon|barco|bote|ship|boat)(?!\p{L})/u;
const LOOSE = /(?<!\p{L})(?:bolsas?|bolsillos?|monederos?|carteras?|monedas?|dinero|olas?|mareas?|purses?|pockets?|wallets?|coins?|money|bits?|tides?)(?!\p{L})/u;
const quoted = /"[^"\n]*"|“[^”\n]*”|«[^»\n]*»/gu;
export function readTheft(raw, judge) {
  const text = String(raw || '').normalize('NFC').replace(quoted, ' ').replace(/[*_]/gu, ' ').replace(/\s+/gu, ' ').trim(), f = fold(text), m = STEAL.exec(f);
  if (!m || TENDER.test(m.groups.rest) || isRefusal(text) || judge(text)) return null;
  // "robó" is somebody else's past.
  if (/ó(?!\p{L})/u.test(text.slice(m.index, m.index + m[0].length - m.groups.rest.length).toLowerCase())) return null;
  const rest = m.groups.rest.replace(/^\s*(?:from )?/u, '').trim();
  const [, thing, owner] = /^(.*?)(?:\s+(?:from|a|al|del|de la|de los|de las|to|off|de)\s+(.*))?$/u.exec(rest) || [];
  const read = { grand: GRAND.test(rest), coins: !thing || LOOSE.test(thing) || !/(?:^|\s)(?:una?|unos|unas|el|la|los|las|su|sus|an?|the|his|her|their|some|algo de|two|three|dos|tres)\s/u.test(' ' + thing + ' '), thing: (thing || '').replace(/^(?:una?|unos|unas|el|la|los|las|su|sus|an?|the|his|her|their|some)\s+/u, '').replace(/\s+(?:y|and|mientras|while|sin|without|cuando|when|del|de la|from|en|in|on|que|with|con)\s.*$/u, '').slice(0, 60).trim(), owner: owner || rest };
  const at = read.thing ? f.indexOf(read.thing, m.index) : -1;
  return { ...read, called: at >= 0 && f.length === text.length ? text.slice(at, at + read.thing.length) : read.thing };
}
export function theftAction(s, read, { coins, goods, region, npc = null, bold = 0 }) {
  const dcOf = n => [10, 13, 16, 19][Math.min(3, Math.max(0, n))];
  // "daga" is "Una daga"; "abrigo" is "Un abrigo de lona encerada". The head of the name, never a word inside it.
  const head = n => fold(n).replace(/^(?:an?|the|una?|el|la) /u, '').split(/[(,]/u)[0].trim();
  const g = !read.coins && !read.grand && goods.find(x => !/letter|post|carta/iu.test(x.section?.en || '') && !/^(?:a |an )?(?:letter|scribe|sealed)/iu.test(x.name.en) && [x.name.en, x.name.es].some(n => head(n) === read.thing || read.thing.length > 3 && (head(n).split(' ')[0] === read.thing || head(n).split(' ').at(-1) === read.thing)));
  const crime = read.grand || g?.price >= 500 ? 'grand-theft' : 'theft';
  const dc = dcOf((g ? (g.price <= 20 ? 0 : g.price <= 100 ? 1 : g.price < 500 ? 2 : 3) : read.grand ? 3 : read.coins ? 1 : 2) + (npc ? 1 : 0) + (bold >= 3 ? 1 : 0));
  const take = 5 + spread([0, 40], s.history.turns + 3), own = !read.coins && !g ? read.called : null, what = l => g ? g.name[l] : own || coins(take, l), seen = { op: 'crime', crime, seen: true, victim: npc?.id || null };
  return { id: 'crime:theft', kind: 'activity', minutes: 10, available: true, reason: null, crime: true, label: pair('Steal ' + (g ? g.name.en : own || 'a purse'), 'Roba ' + (g ? g.name.es : own || 'una bolsa')), check: { skill: 'stealth', dc, mode: 'normal' },
    success: { text: pair('You take it and nobody notices: ' + what('en') + '.', 'Te lo llevas y nadie se da cuenta: ' + what('es') + '.'), effects: g ? [{ type: 'item_add', item: g.id, qty: 1 }] : own ? [] : [{ type: 'winnings', bits: take }], ...(own ? { keep: own } : {}), law: { op: 'crime', crime, seen: false, victim: npc?.id || null } },
    failure: { text: pair('You are seen with your hand where it should not be. You keep nothing, and they know your face.', 'Te ven con la mano donde no debe estar. No te quedas con nada, y ya conocen tu cara.'), effects: [], law: seen } };
}

// ---- What the player says when the law has them.
export function readLaw(raw, s, judge) {
  if (!lawStop(s)) return null;
  const f = fold(String(raw || '').replace(/[*_]/gu, ' ')).replace(/\s+/gu, ' ').trim(), why = judge(raw);
  if (why && why !== 'speech') return null;
  if (/\b(?:soborn\w*|bribe\w*|les ofrezco (?:unas )?(?:monedas|dinero)|i (?:offer|slip) (?:them|him|her) (?:some )?(?:coins?|money))\b/u.test(f)) return 'law:bribe';
  if (/\b(?:pago (?:la|mi|las|mis) multas?|pago lo que (?:debo|pidan|piden)|i pay (?:the|my) fines?|i(?:'ll| will) pay (?:the|my) fines?|pagare la multa)\b/u.test(f)) return 'law:pay';
  if (/\b(?:me entrego|me rindo|voy con ustedes|i surrender|i give (?:up|myself up)|i go with (?:them|you))\b/u.test(f)) return 'law:surrender';
  if (/\b(?:huyo|me escapo|escapo|echo a correr|salgo corriendo|corro|me doy a la fuga|i run|i flee|i bolt|i escape|i make a run for it)\b/u.test(f)) return 'law:flee';
  if (/\b(?:(?:intento|trato de) (?:convencer|explicar|persuadir)\w*|los convenzo|l[eo]s? (?:explico|miento)|i (?:try to )?(?:convince|persuade|explain|talk my way|lie to them)\b)/u.test(f)) return 'law:talk';
  return null;
}

// ---- For the DM.
const OFFENCE = /(?<!\p{L})(?:golpe\p{L}*|pego|peg(?:arle|ar)|punetaz\p{L}*|patada\p{L}*|apunal\p{L}*|acuchill\p{L}*|atac\p{L}*|agred\p{L}*|amenaz\p{L}*|extorsion\p{L}*|chantaj\p{L}*|mat(?:o|ar|arlo|arla|arle)|asesin\p{L}*|envenen\p{L}*|poison\p{L}*|deguell\p{L}*|incendi\p{L}*|contraband\p{L}*|falsific\p{L}*|profan\p{L}*|secuestr\p{L}*|asalt\p{L}*|rob(?:o|ar|arle|arlo|arla)|estaf\p{L}*|hit|punch\p{L}*|kick\p{L}*|stab\p{L}*|slash\p{L}*|attack\p{L}*|threaten\p{L}*|extort\p{L}*|blackmail\p{L}*|kill\p{L}*|murder\p{L}*|smuggl\p{L}*|forg(?:e|ing)|defil\p{L}*|kidnap\p{L}*|steal\p{L}*|rob|swindl\p{L}*|burn down|set fire)(?!\p{L})/u;
const DEED = /(?<!\p{L})(?:ayud\p{L}*|salv\p{L}*|defiend\p{L}*|proteg\p{L}*|rescat\p{L}*|curo|sano|regal\p{L}*|don(?:o|ar)|devuelv\p{L}*|reparto|limosna|help\p{L}*|sav(?:e|ing)|defend\p{L}*|protect\p{L}*|rescu\p{L}*|heal\p{L}*|give away|donat\p{L}*|return the)(?!\p{L})/u;
export const readsOffence = text => OFFENCE.test(fold(String(text || '').replace(quoted, ' ')));
export function lawRule(s, { text, priv, day, region }) {
  const said = fold(text), parts = [];
  if (OFFENCE.test(said)) parts.push('If in this reply the player really commits an offence (not self-defence, a jest, a threat never carried out, or talk): {"type":"crime","kind":' + Object.keys(CRIMES).filter(k => k !== 'theft' && k !== 'grand-theft').map(k => '"' + k + '"').join('|') + ',"seen":bool,"victim":id|null}. seen = somebody who would tell saw it. People react by who they are; companions may object. Tell it without a sermon. Never arrest, fine or name a penalty: the engine does.');
  if (!priv && DEED.test(said)) parts.push('If the player does something here that people will talk about: {"type":"renown","delta":1|-1,"text":"the deed in under 12 words"}. Not for courtesy or paid work.');
  const stop = lawStop(s);
  if (stop) parts.push(stopText(s, region).en + ' They stand in front of the player now and wait for an answer; they do not leave, search, hurt or drag anybody off unless the resolution says so.');
  return parts.length ? parts.join(' ') : null;
}
export function lawContext(s, lang, day, coins) {
  const list = openRecords(s), score = nameHere(s, undefined, day), deeds = s.law?.names?.[s.location.placeId]?.deeds || [], hidden = (s.law?.records || []).filter(r => !r.seen && r.placeId === s.location.placeId).length;
  if (!list.length && !score && !hidden) return null;
  return { nameHere: nameWord(score)[lang], ...(score ? { heardOf: deeds.slice(-2).map(d => d.text[lang]) } : {}), ...(list.length ? { wantedFor: [...new Set(list.map(r => CRIMES[r.crime][2][lang]))], fine: coins(total(list), lang), ...(worst(list) >= 2 ? { priceOnHead: coins(spread(BOUNTY[worst(list)], list[0].turn), lang) } : {}) } : {}), ...(hidden ? { undiscoveredThefts: hidden, note: 'Only the player and whoever was with them know. Nobody else suspects by magic.' } : {}) };
}
export function lawView(s, day) {
  if (!s.law) return null;
  const places = [...new Set([...Object.keys(s.law.names), ...s.law.records.filter(r => r.seen).map(r => r.placeId)])];
  return { stopped: Boolean(lawStop(s)), places: places.map(id => { const list = openRecords(s, id), score = nameHere(s, id, day); return { id, score, word: nameWord(score), deeds: (s.law.names[id]?.deeds || []).slice().reverse(), wanted: list.map(r => ({ name: CRIMES[r.crime][2], fine: r.fine, day: r.day })), fine: total(list), ...(list.length && worst(list) >= 2 ? { bounty: spread(BOUNTY[worst(list)], list[0].turn) } : {}) }; }) };
}
export function validateLaw(s, world, LIMITS, fail) {
  const l = s.law;
  if (l == null) return;
  if (typeof l !== 'object' || Object.keys(l).some(k => !['records', 'names', 'stop', 'quietUntil'].includes(k)) || !Array.isArray(l.records) || l.records.length > MAX || !l.names || typeof l.names !== 'object') fail('law');
  const both = (t, n) => ['en', 'es'].every(k => typeof t?.[k] === 'string' && t[k].length <= n);
  for (const r of l.records) if (!Object.hasOwn(CRIMES, r?.crime) || !world.isPlace(r.placeId) || !isInt(r.turn, 0, 1e7) || !isInt(r.day, 0, 1e7) || typeof r.seen !== 'boolean' || !isInt(r.fine, 1, 1e6) || r.id !== 'crime-' + r.turn || r.victim != null && typeof r.victim !== 'string') fail('law record');
  for (const [id, n] of Object.entries(l.names)) if (!world.isPlace(id) || !isInt(n?.score, -MAX_NAME, MAX_NAME) || !isInt(n.day, 0, 1e7) || !Array.isArray(n.deeds) || n.deeds.length > 4 || n.deeds.some(d => !both(d.text, 160) || !isInt(d.turn, 0, 1e7) || !isInt(d.delta, -8, 8))) fail('name');
  if (l.stop != null && (!world.isPlace(l.stop.placeId) || !isInt(l.stop.turn, 0, 1e7) || l.stop.tried != null && l.stop.tried !== true)) fail('law stop');
  if (l.quietUntil != null && !isInt(l.quietUntil, 0, LIMITS.elapsedMinutes + 10 * DAY)) fail('law quiet');
}
