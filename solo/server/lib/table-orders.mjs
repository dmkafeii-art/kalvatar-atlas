// Food and drink ordered in talk at an inn: "tráenos dos asados y un postre". The DM improvises the dish; the
// engine keeps the order, brings it and charges it. A dish is paid at a published price of the same kind (a roast
// is "a good dinner with wine"), course by course, when it reaches the table and never before. Leaving first
// cancels what has not come. No model decides a dish, an amount or whether it arrived.
import { isRefusal } from './continuity.mjs';

export const TABLE_LIMITS = Object.freeze({ items: 8, qty: 12, name: 60, wait: 2, dessertWait: 3, menuTurns: 6 });
const flat = s => String(s || '').normalize('NFC').replace(/[\u00C0-\u024F]/g, c => c.normalize('NFD')[0]).toLowerCase().replace(/[’]/g, "'");
const isInt = (n, lo, hi) => Number.isSafeInteger(n) && n >= lo && n <= hi;
const W = list => new RegExp('^(?:' + list + ')$', 'u');
// kind → course and the published row that prices it. Order matters: the first match names the dish.
const KINDS = [
  ['dessert', 'sweet', /^fishbread/i, W("postres?|desserts?|pastel(?:es)?|cakes?|tartas?|tarts?|flan(?:es)?|dulces?|sweets?|pudin(?:es)?|puddings?|helados?")],
  ['good', 'main', /^a good dinner/i, W("asados?|roasts?|corderos?|lamb|venados?|venison|res|beef|steaks?|filetes?|patos?|duck|langostas?|lobsters?|cenas?|dinners?|suppers?|banquetes?|feasts?|ternera|veal|cerdo|pork|costillas?|ribs|jabali|boar")],
  ['meal', 'main', /^a common-table meal/i, W("comidas?|meals?|pescados?|fish|pollos?|chicken|platos?|plates?|guisos?|estofados?|stews?|empanadas?|pies?|tortillas?|quesos?|cheese|desayunos?|breakfasts?|almuerzos?|lunch(?:es)?|huevos|eggs|mariscos?|shellfish|camarones|shrimp|salchichas?|sausages?")],
  ['soup', 'main', /^a bowl of chowder/i, W("sopas?|soups?|caldos?|broth|chowders?")],
  ['side', 'main', /^a loaf of bread/i, W("pan|panes|bread|papas?|patatas?|potatoes|arroz|rice|ensaladas?|salads?|verduras?|vegetables")],
  ['ale', 'drink', /^mug of small ale/i, W("cervezas?|ales?|beers?")],
  ['coffee', 'drink', /^cup of southhaven coffee/i, W("cafes?|coffees?")],
  ['tea', 'drink', /^cup of brightleaf/i, W("tes|teas?|infusion(?:es)?")],
  ['drink', 'drink', /^ironfort black ale/i, W("vinos?|wines?|sidras?|ciders?|ron|rum|hidromiel|mead|jugos?|juices?|licor(?:es)?|tragos?|drinks?|bebidas?")],
];
const COUNT = { un: 1, una: 1, uno: 1, a: 1, an: 1, one: 1, dos: 2, two: 2, tres: 3, three: 3, cuatro: 4, four: 4, cinco: 5, five: 5, seis: 6, six: 6 };
const STRONG = /\b(?:trae(?:me|nos|le|les)?|traiga(?:n|me|nos|le|les)?|traigan(?:me|nos)|sirve(?:me|nos)|sirva(?:me|nos|n)|pon(?:me|nos|ga|ganos|game)|reserva(?:me|nos)|aparta(?:me|nos)|pido|pedimos|ordeno|ordenamos|bring|fetch|get us|serve us|pour (?:me|us)|i order|we order|(?:i|we)'ll have|(?:i|we) will have)\b/u;
const WEAK = /\b(?:quiero|queremos|quisiera|quisieramos|dame|danos|deme|denos|para mi|para ella|para el|me gustaria|nos gustaria|(?:i|we)(?:'d| would) like|(?:i|we) want|(?:can|could|may) (?:i|we) (?:have|get)|give (?:me|us)|for me|for her|for him)\b/u;
const SERVER = /\b(?:meser[oa]s?|moz[oa]s?|mos[oa]|camarer[oa]s?|posader[oa]s?|tabernero|tabernera|waiter|waitress|server|barmaid|barkeep|innkeeper)\b/u;
const ALL = /\b(?:todo|eso|lo (?:que|de) (?:pedimos|pedi|ordenamos|ordene|siempre)|(?:nuestro|el|mi) pedido|(?:nuestra|la|mi) orden|everything|that|it all|what (?:we|i) (?:ordered|asked for)|(?:our|the|my) order)\b/u;
const FETCH = /\b(?:(?:nuestra|la|mi) (?:comida|cena|almuerzo)|(?:our|the|my) (?:food|dinner|meal|supper|lunch))\b/u;
const WHERE = /\b(?:donde esta|ya viene|cuando (?:llega|viene)|se (?:tarda|demora)|falta mucho|where(?:'s| is)|is (?:it|the food|our food) (?:coming|ready)|how long)\b/u;
const CANCEL = /\b(?:cancel(?:a|e|o|en|amos|ar)?|olvid(?:a|e|en|emos)|forget|never mind|ya no quer(?:emos|o))\b[^.!?]{0,30}\b(?:pedido|orden|comida|cena|postre|order|food|dinner|dessert)\b/u;
const NOT = /\b(?:no|nunca|never|don't|do not|not|sin|without|si|if|ayer|yesterday|manana|tomorrow|otro dia|someday|algun dia)\b/u;
const PEOPLE = /^(?:ti|mi|ella|el|ellos|nosotros|usted|vos|you|me|her|him|us|them|la|las|los|un|una|the|a|my|your|nuestro|nuestra)$/u;

// Dishes named in a line, with how many. Keeps the player's own words as the name.
export function dishesIn(raw) {
  const text = String(raw || '').normalize('NFC'), f = flat(text), words = [...f.matchAll(/[\p{L}\d']+/gu)], out = [];
  for (let i = 0; i < words.length; i++) {
    const k = KINDS.find(x => x[3].test(words[i][0]));
    if (!k) continue;
    // "Tus dulces labios", "sweet girl": an adjective, not a pudding.
    const next = words[i + 1];
    if (/^(?:dulces?|sweets?|tes?|res)$/u.test(words[i][0]) && next && /^\s+$/u.test(f.slice(words[i].index + words[i][0].length, next.index)) && !/^(?:con|de|y|and|with|para|for|please|por)$/u.test(next[0])) continue;
    let from = i, end = i, kind = k;
    const before = words[i - 1]?.[0], near = [words[i - 1], words[i - 2], words[i - 3]].map(w => w?.[0]);
    // "Pies" are feet in Spanish: a pie says what is in it. "Apple pie" is a pudding; "un plato de asado", the roast.
    if (/^pies?$/u.test(words[i][0]) && !/^(?:apple|honey|berry|cherry|pear|meat|fish|eel|pork|beef|chicken|pigeon|hot)$/u.test(before || '')) continue;
    if (/^pies?$/u.test(words[i][0]) && /^(?:apple|honey|berry|cherry|pear)$/u.test(before || '')) { kind = KINDS[0]; from = i - 1; }
    const gap = (a, b) => f.slice(words[a].index + words[a][0].length, words[b].index);
    if (/^(?:platos?|plates?)$/u.test(words[i][0]) && /^(?:de|of)$/u.test(words[i + 1]?.[0] || '') && words[i + 2] && KINDS.some(x => x[3].test(words[i + 2][0]))) continue;
    for (let j = i + 1; j < Math.min(words.length - 1, i + 6); j++) {
      if (!/^\s+$/u.test(gap(j - 1, j)) || !/^(?:con|de|al|a la|with|of|in|en)$/u.test(words[j][0])) { if (j === end + 1) break; else continue; }
      const w = words[j + 1]; if (!w || !/^\s+$/u.test(gap(j, j + 1)) || PEOPLE.test(w[0]) || /^(?:final|fin|end|principio|mismo|vez)$/u.test(w[0]) || /^\p{Lu}/u.test(text.slice(w.index))) break;
      end = j + 1;
      const more = words[end + 1];
      if (more && /^\s+$/u.test(gap(end, end + 1)) && /(?:ad[oa]s?|id[oa]s?|ed|potatoes|bread|sauce)$/u.test(more[0])) end++;
      j = end;
    }
    const n = near.map((w, d) => d && !/^(?:platos?|plates?|vasos?|copas?|jarras?|tazas?|tarros?|rebanadas?|porcion(?:es)?|trozos?|raciones|glass(?:es)?|mugs?|cups?|slices?|pieces?|bowls?|bottles?|de|of|buen|buena|good|nice|hot)$/u.test(near[d - 1] || '') ? null : COUNT[w] || (/^\d{1,2}$/u.test(w || '') ? Number(w) : null)).find(Boolean) || null;
    out.push({ kind: kind[0], name: text.slice(words[from].index, words[end].index + words[end][0].length).slice(0, TABLE_LIMITS.name), qty: n });
    i = end;
  }
  // Potatoes beside a roast come with it.
  const main = out.find(d => ['good', 'meal'].includes(d.kind));
  if (!main) return out;
  const es = /\b(?:y|con|trae|tienes|quiero|un|una|dos)\b/u.test(f);
  for (const d of out.filter(d => d.kind === 'side' && !d.qty)) if ((main.name + d.name).length < TABLE_LIMITS.name - 6) main.name += (es ? ' con ' : ' with ') + d.name;
  return out.filter(d => d.kind !== 'side' || d.qty);
}
// A reference to an existing meal is not an order. Keep this narrow: a
// correction about the room must never cancel drinks or another course.
const mealWords = /\b(?:comidas?|almuerzos?|porciones|raciones|platos?|lunch(?:es)?|food|meals?|servings?|portions?)\b/u;
const paidWords = /\b(?:ya (?:\w+ ){0,4}(?:pague|pagamos|cobraste|cobraron|pagad[oa]s?|pag[oa]s?)|already (?:\w+ ){0,3}(?:paid|charged)|paid (?:\w+ ){0,4}already|no (?:me )?(?:cobres|cobren|vuelvas a cobrar)(?: \w+){0,4} (?:otra vez|de nuevo|denuevo|dos veces)|do not charge (?:me |us )?(?:again|twice)|don't charge (?:me |us )?(?:again|twice))\b/u;
const dispute = /\b(?:ya (?:me |nos |te |lo |la |las |se |habia |habian |habias |he |hemos |habiamos |le |les |estaban |estaba |estan |esta |eso |todo |quedo |fue |fueron )*(?:pagad[oa]s?|pag[oa]s?|pague|pagamos|cobrad[oa]s?|cobraste|cobraron)|(?:cobro|cargo) (?:doble|duplicado)|(?:vuelves? a cobrar|cobrando (?:de nuevo|denuevo|otra vez))|(?:double|duplicate) charge|paid (?:for )?(?:this|that|it) already)\b/u;
const genericMeal = d => d.kind === 'meal' && /^(?:comidas?|almuerzos?|meals?|lunch(?:es)?)$/u.test(flat(d.name));
export function mealCorrection(raw, items) {
  const f = flat(raw).replace(/\s+/gu,' ');
  if ((/[?¿]/u.test(f) && !/\b(?:ya (?:pague|pagamos)|i already paid|we already paid|cobro duplicado|duplicate charge)\b/u.test(f)) || !(paidWords.test(f)||dispute.test(f)) || /\b(?:room|nights?|habitacion|cuarto|noches?|rent|renta|bebidas?|drinks?|postres?|desserts?)\b/u.test(f)) return false;
  return mealWords.test(f) || items.length === 1 && genericMeal(items[0]) && /\b(?:eso|esto|that|it)\b/u.test(f);
}
// Cancel the queued generic line only. No free dishes, invented payment or purse change.
export function dropMeal(state) {
  const t = state.table;
  if (!t?.items.some(genericMeal)) return false;
  t.items = t.items.filter(d => !genericMeal(d));
  if (!t.items.length && !t.served.length && !t.menu) delete state.table;
  return true;
}
// Only a real, same-visit debit in the engine ledger can back a correction.
// The narrator, player-supplied amounts and NPC memories are never receipts.
export function priorMeal(state, before) {
  const rows = state.history.outcomes || [];
  for (let i = rows.length - 1; i >= 0; i--) {
    const row = rows[i], line = row.text.en;
    if (row.placeId !== state.location.placeId || (row.siteId ?? null) !== (state.location.siteId ?? null) ||
        state.history.turns - row.turn > 40 || /(?:Inside: |Outside the premises|Arrival: |Returned to checkpoint|^Meal charge reversed)/u.test(line)) break;
    if (row.turn >= before) continue;
    if (/^Brought to the table:/u.test(line)) break;
    const paid = line.match(/^Resolved action: Pay: ([^·;]+) · [^;]+; Actual coin change: -([1-9]\d*) Bits\b/u);
    if (paid && mealWords.test(flat(paid[1]))) return Number(paid[2]);
  }
  return 0;
}
export function disputedDebit(state) {
  const t = state.table, dish = t?.served.at(-1);
  if (!dish || !genericMeal(dish) || t.items.length || dish.qty !== 1 || !dish.price) return 0;
  // Legacy duplicate: the automatic delivery immediately followed a private
  // correction. Never reverse an ordinary second order on a player's word.
  if (!state.history.recent.some(r => r.turn === t.turn - 1 && r.action === 'ooc')) return 0;
  const receipt = state.history.outcomes?.find(o => o.turn === t.turn);
  if (!receipt?.text.en.startsWith('Brought to the table: '+tableNames([dish])+'. You pay ') ||
      !receipt.text.en.match(new RegExp('Actual coin change: -'+dish.price+' Bits(?:;|$)'))) return 0;
  return priorMeal(state, t.turn) >= dish.price ? dish.price : 0;
}

// Newest first. A successful review closes the audited interval. A refusal
// leaves it open. Only the engine's confirmed single-dish debit can be undone.
export function mealDebits(state, venue, rows) {
  const names = x => typeof x==='string'?[x]:[x?.en,x?.es].filter(Boolean);
  const current = names(venue.venueName||venue.name);
  const visit=[];
  for(const r of rows){
    if(r.turn!==state.history.turns-visit.length || r.placeId!==state.location.placeId ||
       (r.siteId??null)!==(state.location.siteId??null) || !names(r.interior).some(n=>current.includes(n)) ||
       (r.actionId==='table:review'&&r.bits>0))break;
    visit.push(r);
  }
  const debits=[];
  let paid=false, priorNote=false, disputed=-1;
  for(const row of visit.reverse()){
    const fact=row.fact||'', input=flat(row.input);
    const m=fact.match(/^Brought to the table: 1 × (comida|almuerzo|meal|lunch)\. You pay ([1-9]) Bits?\./iu);
    const dish={kind:'meal',name:m?.[1]||'comida'};
    // A complaint before delivery withdraws authorization even if an old
    // prepayment was recorded as a cash handover instead of a named bill.
    const objection=mealCorrection(input,[dish]) ||
      (mealWords.test(input)&&/\b(?:ya (?:\w+ ){0,6}(?:pagad[oa]s?|pague|pagamos|cobraste|cobraron)|already paid|otra vez|de nuevo|denuevo|again|twice|duplicad[oa]|doble|reintegro|refund)\b/u.test(input));
    if(objection||row.actionId==='table:review'&&row.bits===0)disputed=row.turn;
    else if(readTable(input,{toServer:true})?.items?.some(genericMeal)){disputed=-1;paid=false;}
    if(m&&row.bits===-Number(m[2])&&fact.includes('Actual coin change: '+row.bits+' Bits')&&
       (row.turn-disputed<=2&&disputed>=0 || paid&&priorNote)){
      debits.push({turn:row.turn,name:m[1],bits:-row.bits});
      disputed=-1;
    }
    if(row.bits<0&&/^Resolved action: Pay: /u.test(fact)&&mealWords.test(flat(fact.split(' · ')[0])))paid=true;
    if(m)paid=false;
    priorNote=row.kind==='ooc';
  }
  return debits;
}

// What the line does to the table: { type: 'order'|'menu'|'deliver'|'cancel'|'count', … } or null.
export function readTable(raw, { open = [], menu = [], toServer = false } = {}) {
  const f = flat(raw);
  if ((paidWords.test(f)||dispute.test(f)) && mealWords.test(f) && !/\b(?:otr[oa]s?|another|extra|more)\b/u.test(f)) return null;
  if (open.length && CANCEL.test(f)) return { type: 'cancel' };
  const parts = String(raw || '').normalize('NFC').split(/[.!?¿¡;\n"“”«»*]+|,?\s+(?:and|y)\s+(?=(?:bring|get|tr[aá]e|tr[aá]i|s[ií]rv|res[eé]rv|ap[aá]rt)\p{L}*)/iu).map(s => s.trim()).filter(Boolean);
  if (!open.length && STRONG.test(f) && /\b(?:lo que (?:pedimos|pedi|ordenamos)|what we ordered|(?:nuestro|our) (?:pedido|order))\b/u.test(f) || !open.length && WHERE.test(f) && FETCH.test(f)) return { type: 'none' };
  const served = toServer || SERVER.test(f) || menu.length > 0 || open.length > 0;
  const orders = [], pair = /\b(?:para (?:los|las) dos|para (?:ambos|ambas|nosotros)|for (?:both|the two) of us|for two|para dos)\b/u.test(f);
  let deliver = false, count = null;
  for (const p of parts) {
    const c = flat(p), strong = STRONG.test(c), asks = strong || WEAK.test(c) && served;
    if (paidWords.test(c) || dispute.test(c) || !open.length && /\b(?:lo que pedimos|que ya pedimos|we ordered|i ordered|que pedi|que ordenamos)\b/u.test(c)) continue;
    if (NOT.test(c) && !/\b(?:solo|only|just)\b/u.test(c)) { if (/\b(?:no|don't|not)\b/u.test(c)) continue; if (/\b(?:si|if|ayer|yesterday|manana|tomorrow|algun dia|someday)\b/u.test(c)) continue; }
    if (open.length && (WHERE.test(c) || strong && (ALL.test(c) || FETCH.test(c)))) { deliver = true; continue; }
    const dishes = dishesIn(p), us = pair || /\b(?:nos|\p{L}+nos|us|we|we'll|we'd|queremos|pedimos|ordenamos)\b/u.test(c);
    // "For me, the food ..." in conversation is not a new purchase.
    if (!strong && dishes.length && dishes.every(genericMeal) && !/\b(?:dame|danos|deme|denos|quiero|quisiera|queremos|quisieramos|give|want|like|have|get|gustaria)\b/u.test(c)) continue;
    if (asks && dishes.length) { orders.push(...dishes.map(d => ({ ...d, qty: d.qty && !pair ? d.qty : pair ? 2 : us && d.kind !== 'dessert' ? 2 : 1 }))); continue; }
    const number = (c.match(/\b(dos|tres|cuatro|cinco|seis|un[oa]?|two|three|four|five|six|one|[1-9])\b/u) || [])[1], n = number ? COUNT[number] || Number(number) : null;
    if (asks && !dishes.length && menu.length && (n || ALL.test(c) || /\b(?:traenos|traeme|bring (?:us|me))$/u.test(c))) { orders.push(...menu.map(d => ({ ...d, qty: n || (us && d.kind !== 'dessert' ? 2 : 1) }))); continue; }
    if (open.length && n && !/[?¿]/u.test(raw) && /\b(?:solo|sola|solamente|only|just)\b/u.test(c) && (/\b(?:rebanadas?|porcion(?:es)?|platos?|slices?|portions?|plates?|esta bien|basta|is fine|is enough)\b/u.test(c) || c.split(/\s+/u).length <= 3)) count = n;
  }
  if (orders.length) return { type: 'order', items: orders.slice(0, TABLE_LIMITS.items).map(d => ({ ...d, qty: Math.min(d.qty, TABLE_LIMITS.qty) })) };
  if (deliver) return { type: 'deliver' };
  if (count) return { type: 'count', qty: count };
  // "¿Tienes asado?" is asking what there is; the next "tráenos dos" means that.
  const asked = /[?¿]/u.test(raw) && /\b(?:tiene[ns]?|hay|sirven|ofrecen|do you (?:have|serve)|have you got|is there|any)\b/u.test(f) && (toServer || SERVER.test(f) || open.length || menu.length || parts.some(p => /\b(?:tiene[ns]?|hay|sirven|ofrecen|do you (?:have|serve)|have you got|is there|any)\b/u.test(flat(p)) && dishesIn(p).length)) ? dishesIn(raw).map(({ kind, name }) => ({ kind, name })) : [];
  return asked.length ? { type: 'menu', items: asked.slice(0, 4) } : null;
}
const rowOf = (kind, market) => { const k = KINDS.find(x => x[0] === kind); return k && market.find(r => k[2].test(r.name.en)) || null; };
const courseOf = kind => KINDS.find(x => x[0] === kind)[1];
export const tableTotal = items => items.reduce((n, d) => n + d.price * d.qty, 0);
export const tableNames = items => items.map(d => d.qty + ' × ' + d.name).join(', ');

// One turn at the table. Changes state.table only and returns what happened; the caller moves the coins.
export function tableTurn(state, { raw, turn, market, venue, toServer, quiet, credit = 0 }) {
  // What stands in the player's favor with this house pays too.
  const funds = state.purse.bits + credit;
  const t = state.table, here = Boolean(t && venue === t.venue);
  if (t && !here) { delete state.table; return t.items.length ? { event: 'left', items: t.items } : null; }
  const open = t?.items || [], menu = t?.menu && turn - t.menuTurn <= TABLE_LIMITS.menuTurns ? t.menu : [];
  if (!venue) return null;
  const read = raw && !isRefusal(raw) ? readTable(raw, { open, menu, toServer }) : raw ? readTable(raw, { open, menu, toServer: false }) : null;
  const table = () => state.table ||= { venue, turn, items: [], served: [] };
  if (read?.type === 'cancel') { state.table.items = []; return { event: 'cancelled', items: open }; }
  if (read?.type === 'menu') { Object.assign(table(), { menu: read.items, menuTurn: turn }); return null; }
  if (read?.type === 'none') return { event: 'none', items: [] };
  if (read?.type === 'count' && open.length) { const last = open.at(-1); if (last.qty !== read.qty) { if (tableTotal(open) + (read.qty - last.qty) * last.price > funds) return null; last.qty = read.qty; t.turn = turn; return { event: 'ordered', items: open }; } }
  if (read?.type === 'order') {
    // "Bring the meal" after a separate payment asks for delivery. A fresh
    // order ("another lunch", "two meals") still goes through normally.
    if (read.items.every(genericMeal) && FETCH.test(flat(raw)) &&
        !/\b(?:otr[oa]s?|mas|extras?|another|more|additional|new|nuev[oa]s?)\b/u.test(flat(raw)) &&
        priorMeal(state, turn)) return null;
    const add = read.items.map(d => ({ d, row: rowOf(d.kind, market) })).filter(x => x.row).map(({ d, row }) => ({ kind: d.kind, name: d.name, qty: d.qty, item: row.id, price: row.price }));
    if (add.length) {
      const items = open.map(d => ({ ...d }));
      // Saying the same dish again settles its number; it does not double it.
      for (const d of add) { const same = items.find(x => x.kind === d.kind && (flat(x.name) === flat(d.name) || flat(x.name).startsWith(flat(d.name)) || flat(d.name).startsWith(flat(x.name)))); if (same) same.qty = d.qty; else items.push(d); }
      if (items.length > TABLE_LIMITS.items || tableTotal(items) > funds) return { event: 'short', items };
      const now = table(); now.items = items; now.turn = turn; delete now.menu; delete now.menuTurn;
      return { event: 'ordered', items };
    }
  }
  if (!open.length || quiet) return null;
  const first = open.filter(d => courseOf(d.kind) !== 'sweet'), course = first.length ? first : open;
  if (read?.type !== 'deliver' && turn - t.turn < (first.length || !t.served.length ? TABLE_LIMITS.wait : TABLE_LIMITS.dessertWait)) return null;
  const bits = tableTotal(course);
  if (bits > funds) { state.table.items = []; return { event: 'short', items: course }; }
  t.items = open.filter(d => !course.includes(d)); t.served = [...t.served, ...course].slice(-TABLE_LIMITS.items); t.turn = turn;
  return { event: 'served', items: course, bits };
}
export function validateTable(state, world, LIMITS, fail) {
  const t = state.table;
  if (t == null) return;
  const dish = d => d && KINDS.some(k => k[0] === d.kind) && typeof d.name === 'string' && d.name.length > 0 && d.name.length <= TABLE_LIMITS.name + 8;
  const line = d => dish(d) && (d.tab === undefined || d.tab === true) && isInt(d.qty, 1, TABLE_LIMITS.qty) && isInt(d.price, 0, LIMITS.bits) && Boolean(world.item(d.item));
  if (typeof t.venue !== 'string' || t.venue.length > 120 || !isInt(t.turn, 0, 1e7) || ![t.items, t.served].every(l => Array.isArray(l) && l.length <= TABLE_LIMITS.items && l.every(line)) || t.menu != null && (!Array.isArray(t.menu) || t.menu.length > 4 || !t.menu.every(dish) || !isInt(t.menuTurn, 0, 1e7))) fail('table');
}
