// A bill the narrator may propose for something small that the engine does not know: a massage, a musician, flowers,
// an hour in a rowing boat. The narrator names it and its price; this module decides whether it can stand. No coin
// moves unless the player says so: with the button, or by paying in words once the price has been said. Rooms,
// meals, passages, hired hands and market goods keep their own rules, and nothing here ever gives money or power.
import { fold, coinAmounts, isRefusal } from './continuity.mjs';
import { readDeal } from './deals.mjs';

export const BILL = Object.freeze({ turns: 4, name: 60, service: 60, goods: 40 });
const isInt = (n, a, b) => Number.isSafeInteger(n) && n >= a && n <= b;
// Settled elsewhere, by published prices.
const ELSEWHERE = /\b(?:rooms?|(?:nights?|noches?) (?:at|in|en)|lodging|habitacion(?:es)?|cuartos?|alojamiento|hospedaje|breakfasts?|lunch(?:es)?|dinners?|desayunos?|almuerzos?|cenas?|banos?|baths?|passages?|pasajes?|camarotes?|cabins?|berths?|debts?|deudas?|tips?|propinas?|loans?|prestamos?|deposit[os]?|savings|ahorros|investments?|inversion(?:es)?)\b/u;
// Never sold by improvisation: what would change play or be worth real money.
const PRECIOUS = /\b(?:krysta\w*|cristal(?:es)?|crystals?|gems?|gemas?|joyas?|jewel\w*|diamantes?|diamonds?|rub(?:y|ies|i|ies)|oro|gold(?:en)?|plata maciza|ingots?|lingotes?|swords?|espadas?|weapons?|armas?|armou?rs?|armaduras?|bows?|arcos?|crossbows?|ballestas?|pistols?|pistolas?|axes?|hachas?|shields?|escudos?|potions?|pocion(?:es)?|elixirs?|scrolls?|pergaminos? magicos?|magic\w*|magic[oa]s?|enchanted|encantad[oa]s?|houses?|casas?|ships?|barcos?|horses?|caballos?|slaves?|esclav[oa]s?|title|titulos?|deeds?|escrituras?)\b/u;
const ILLICIT = /\b(?:drugs?|drogas?|poisons?|venenos?|sex\w*|prostitut\w*)\b/u;
const clean = s => String(s || '').replace(/[\u0000-\u001f\u007f"“”«»*_[\]{}<>|]/gu, ' ').replace(/\s+/gu, ' ').trim();

// A proposal that may stand, or the reason it does not.
export function readBill(p, { here = [], sold = () => false } = {}) {
  const name = clean(p?.name), kind = p?.kind === 'goods' ? 'goods' : 'service', f = fold(name);
  if (!name || name.length > BILL.name || !/\p{L}{3}/u.test(name)) return { why: 'bill without a short name' };
  if (!isInt(p.bits, 1, BILL[kind])) return { why: 'bill outside everyday prices' };
  if (p.npc != null && !here.includes(p.npc)) return { why: 'bill from somebody who is not here' };
  if (ELSEWHERE.test(f)) return { why: 'the engine already sells this' };
  if (ILLICIT.test(f) || kind === 'goods' && PRECIOUS.test(f)) return { why: 'not sold by improvisation' };
  if (kind === 'goods' && sold(f)) return { why: 'the market already sells this' };
  return { bill: { name, kind, bits: p.bits, npc: p.npc ?? null } };
}
// Something a street seller may well have, which the price list does not name.
export const everyday = text => { const f = fold(text); return !PRECIOUS.test(f) && !ELSEWHERE.test(f) && !ILLICIT.test(f); };
export const oneOff = text => /\b(?:music\w*|bards?|bardos?|juglar(?:es)?|minstrels?|cantantes?|singers?|bailarin\w*|dancers?|masajistas?|masseu\w*|masajes?|massages?|retratos?|portraits?|pintor[ae]?s?|painters?|barber[oa]?s?|adivin[oa]s?|fortune.?tellers?)\b/u.test(fold(text));
const BUYING = /\b(?:compro|compramos|(?:le|te|se l[oa]s?) compro|me l[oa]s? llevo|nos l[oa]s? llevamos|(?:i|we) buy|i'll take (?:it|them|one)|we'll take (?:it|them|one))\b/u;
const named = (name, f) => fold(name).split(/[^\p{L}]+/u).some(w => w.length > 3 && f.includes(w.slice(0, Math.max(4, w.length - 2))));
// Does this line pay? `judge` says when it is a question, a refusal, a maybe or a plan.
export function paysNow(text, judge) {
  const f = fold(text); if (!f || isRefusal(text) || /[?¿]/u.test(text)) return false;
  const why = judge(text); if (why && why !== 'speech') return false;
  return readDeal(text, { judge })?.act === 'pay' || BUYING.test(f);
}
// The player's line about the bill on the table: 'pay', 'cancel' or null.
export function answersBill(text, bill, { judge, latest }) {
  const f = fold(text), read = readDeal(text, { judge });
  if (/\b(?:no,? gracias|no,? thanks|no thank you|olvidalo|dejalo|mejor no|never ?mind|forget it)\b/u.test(f)) return 'cancel';
  if (read?.days || read?.meals?.add.length || read?.extras?.bath || read?.hire) return null;
  const amounts = coinAmounts(text); if (amounts.length && !amounts.includes(bill.bits)) return null;
  if (paysNow(text, judge)) return latest || named(bill.name, f) || amounts.length ? 'pay' : null;
  return latest && !/[?¿]/u.test(text) && [null, undefined, false, 'speech'].includes(judge(text)) && ['accept', 'yes'].includes(read?.act) && f.split(/\s+/u).length <= 8 ? 'pay' : null;
}
// The price was already said: by the player in this line, or in the reply just before.
export const priceIsClear = (bits, text, reply) => coinAmounts(text).includes(bits) || coinAmounts(reply || '').includes(bits);

// Eating what the scene has already served is told, not looked up in the pack. Only one plain thing, by itself, that
// nobody has put on the table is something to look for: "me como una manzana".
export function atTheTable(text, heard = []) {
  const f = fold(text).trim(), said = fold(heard.join(' '));
  const m = f.match(/^(?:me |nos |we |i )?(?:las |los |la |lo )?\p{L}+\s+((?:una?|unos|unas|el|la|los|las|mi|mis|dos|tres|some|an?|the|my|two|three) [\p{L} '-]{3,50})$/u);
  if (!m) return !/^(?:me |nos )?(?:l[oa]s? )\p{L}+$|^\p{L}+ (?:it|them|that)$/u.test(f);
  return m[1].split(/[^\p{L}]+/u).some(w => w.length > 3 && said.includes(w.slice(0, Math.max(4, w.length - 1))));
}

// When it is worth telling the narrator that it may write one. Keeps ordinary turns free of the rule.
const TRADE = /\b(?:cuanto|cuanta|precio|cuesta|cobr\w+|pag(?:o|a|ar\w*|amos|are)|compr\w+|contrat\w+|alquil\w+|encarg\w+|pid[oe]\w*|pedir\w*|quier[oe]\w*|queremos|quisier\w+|necesit\w+|me gustaria|nos gustaria|(?:de(?:n|me|nos)|dame|danos|ponme|ponganos|pongame|sirv(?:e|a|en)(?:me|nos)|traiga(?:me|nos)|trae(?:me|nos))|me (?:da|das|pone|pones|sirve|trae|llevo)|nos (?:da|das|pone|pones|sirve|trae|llevamos)|para llevar|otra ronda|otr[oa]s? (?:dos|tres|jarras?|platos?|cervezas?)|(?:give|bring|get) (?:me|us)|ask (?:\S+ ){1,5}for|to go|to take away|another (?:round|one|two)|(?:two|three) more|how much|price|cost|pay|buy|hire|rent|order|want|need|would like|i'd like)\b/u;
export const mayBill = text => TRADE.test(fold(text));
export const billRule = (rates, lang) => ({
  use: 'Only if someone here sells or does a small thing the player asks for that no offered action covers. Name its price in the story and add ONE proposal {"type":"bill","name":short name in the story language,"bits":integer,"kind":"service"|"goods","npc":id|null}. Allowed even when oocOnly. The engine charges, never you: do not say that coins changed hands. No rooms, meals, travel, hired hands, weapons, gems or magic.',
  priceGuide: { meal: rates.meal, privateRoomNight: rates.lodging, helperPerDay: rates.helper, skilledPerDay: rates.skilled, most: BILL.service },
});
export function validateBill(state, LIMITS, world, fail) {
  const b = state.history?.bill;
  if (b != null && (!isInt(b.turn, 1, state.history.turns) || !world.isPlace(b.placeId) || typeof b.name !== 'string' || !b.name || b.name.length > BILL.name || !['service', 'goods'].includes(b.kind) || !isInt(b.bits, 1, BILL.service) || b.npc != null && !state.npcs[b.npc])) fail('bill');
}
// Something small that was bought. A keepsake of this save: no power, no grade and no resale price.
export function keepGoods(state, bill, turn, limits) {
  const same = state.inventory.find(i => i.source === 'alpha-inventory' && Object.values(i.name).some(n => fold(n) === fold(bill.name)));
  if (same) { if (same.qty < limits.stack) same.qty++; return true; }
  const id = 'custom:item:' + turn;
  if (state.inventory.length >= limits.inventory || state.inventory.some(i => i.id === id)) return false;
  state.inventory.push({ id, localId: id, name: { en: bill.name, es: bill.name }, qty: 1, source: 'alpha-inventory', acquiredTurn: turn,
    details: { kind: 'other', description: '', origin: '', acquisition: bill.stolen ? 'Stolen' : 'Bought for ' + bill.bits + ' Bits', documentation: '', assessment: '' } });
  return true;
}
