// Paying somebody's rent or debt: "pago la deuda y dos meses más", "I'll cover what they owe". The story said how much
// a month costs or what is owed; this reads those figures and what the player means to pay. The engine moves the coins,
// once, and never without the player's word. The player's own debts and the room at an inn have their own rules.
import { fold, coinSpans, coinAmounts } from './continuity.mjs';

const B = '(?<![\\p{L}])', E = '(?![\\p{L}])', re = (s, f = 'u') => new RegExp(B + '(?:' + s + ')' + E, f);
const N = { un: 1, una: 1, one: 1, a: 1, dos: 2, two: 2, tres: 3, three: 3, cuatro: 4, four: 4, cinco: 5, five: 5, seis: 6, six: 6, siete: 7, seven: 7, ocho: 8, eight: 8, nueve: 9, nine: 9, diez: 10, ten: 10, once: 11, doce: 12, eleven: 11, twelve: 12 };
const NUM = '(\\d{1,2}|' + Object.keys(N).join('|') + ')', count = w => N[w] || Number(w) || 0;
const PAY = re("(?:(?:le|les|te|se l[oa]s?|nos) )?(?:pago|pagamos|paguemos|cubro|cubrimos|saldo|saldamos|liquido|liquidamos|abono|adelanto)|(?:quiero|queremos|voy a|vamos a|dejame|prefiero) (?:pagar|cubrir|saldar|liquidar|adelantar)\\p{L}*|pagarle|(?:le|les) (?:doy|entrego|damos)|cobra(?:me|nos|te)?|cobre(?:me|nos)?|(?:i|we)(?:'ll| will)? (?:pay|cover|settle|clear|hand|give)|(?:want|like|going) to (?:pay|cover|settle)|charge me|let me (?:pay|cover)|pay|here (?:is|are)");
const DUE = re("rentas?|alquiler(?:es)?|arriendos?|mensualidad(?:es)?|deudas?|atrasos?|atrasad[oa]s?|lo que (?:deben|debe|adeudan|falta)|mes(?:es)?|rents?|debts?|arrears|months?|what (?:they|she|he) owes?|overdue");
const OWED = re("deudas?|atrasos?|atrasad[oa]s?|pendientes?|lo que (?:deben|debe|adeudan|falta)|que (?:deben|debe)|todo|debts?|arrears|overdue|owed?|owes|everything|back rent");
const MINE = re("mi deuda|mis deudas|(?:le|te|les) debo|que debo|my debts?|i owe|cuarto|habitacion|posada|inn|room");
const NOT = re("no|nunca|jamas|tampoco|si|cuando|manana|luego|despues|tal vez|quizas?|not|never|\\p{L}+n't|if|when|tomorrow|later|maybe|perhaps|pague|pagamos ayer|paid");
const UNCHARGED = re("no (?:me |nos |te |le |se )*(?:lo |la |los |las )?(?:ha[ns]? |has )?(?:cobr\\p{L}+|descont\\p{L}+|rest\\p{L}+)|(?:did not|didn't|never|haven't|hasn't|not) (?:yet )?(?:charged?|taken?|took|deduct\\p{L}*)|falta cobrar\\p{L}*|cobr(?:a|e)(?:me|nos)|charge me");

// "Ciento ochenta Olas", "one hundred and eighty Bits", "1.200 Olas": figures as storytellers write them.
const WORDS = { uno: 1, un: 1, una: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7, ocho: 8, nueve: 9, diez: 10, once: 11, doce: 12, trece: 13, catorce: 14, quince: 15, dieciseis: 16, diecisiete: 17, dieciocho: 18, diecinueve: 19, veinte: 20, veintiuno: 21, veintiun: 21, veintiuna: 21, veintidos: 22, veintitres: 23, veinticuatro: 24, veinticinco: 25, veintiseis: 26, veintisiete: 27, veintiocho: 28, veintinueve: 29, treinta: 30, cuarenta: 40, cincuenta: 50, sesenta: 60, setenta: 70, ochenta: 80, noventa: 90, cien: 100, ciento: 100, doscientos: 200, doscientas: 200, trescientos: 300, trescientas: 300, cuatrocientos: 400, cuatrocientas: 400, quinientos: 500, quinientas: 500, seiscientos: 600, seiscientas: 600, setecientos: 700, setecientas: 700, ochocientos: 800, ochocientas: 800, novecientos: 900, novecientas: 900,
  one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19, twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90 };
const WORD = '(?:' + [...Object.keys(WORDS), 'mil', 'hundred', 'thousand'].sort((a, b) => b.length - a.length).join('|') + ')';
const COIN = '(?:olas?|bits?|mareas?|tides?|anclas?|anchors?|orsal(?:es|s)?)';
const numerals = text => fold(text).replace(/(?<!\d)(\d{1,3})[.,](\d{3})(?!\d)/gu, '$1$2').replace(new RegExp(`${B}(?:a (?=hundred|thousand))?(${WORD}(?:(?:[ -]| y | and )${WORD})*)(?= ${COIN}${E})`, 'gu'), (_, w) => {
  let sum = 0, part = 0;
  for (const x of w.split(/[ -]+/u)) if (x === 'hundred') part = (part || 1) * 100; else if (x === 'mil' || x === 'thousand') { sum += (part || 1) * 1000; part = 0; } else part += WORDS[x] || 0;
  return String(sum + part);
});

// { all, months, bits, bare } or null. `note`: written to the DM, where "you did not charge me the rent" asks for it.
export function rentIntent(text, { note = false, told = false, judge = () => null } = {}) {
  const t = numerals(text).replace(/[*“”«»"()¡]/gu, ' ').replace(/\s+/gu, ' ').trim();
  if (!t || t.length > 400 || MINE.test(t) || !DUE.test(t)) return null;
  const nudge = told || note && UNCHARGED.test(t);
  if (!nudge) {
    if (/[?¿]/u.test(text) || !PAY.test(t) || NOT.test(t.replace(/^(?:si|ya|no te preocupes|don't worry)[ ,]+/u, ''))) return null;
    const why = judge(text); if (why && !['speech', 'empty'].includes(why)) return null;
  }
  const more = t.match(new RegExp(`${B}${NUM} (?:mes(?:es)?|mensualidades?|months?)(?: de (?:renta|alquiler|arriendo))?(?: (?:mas|adicional(?:es)?|extras?|por adelantado|adelantad[oa]s?|more|extra|additional|ahead|in advance|up front))`, 'u')) || t.match(new RegExp(`${B}${NUM} (?:more|extra|additional) months?${E}`, 'u'));
  const plain = !more && t.match(new RegExp(`${B}${NUM} (?:mes(?:es)?|mensualidades?|months?)${E}`, 'u')), owed = OWED.test(t);
  const amounts = coinAmounts(t); if (amounts.length > 1) return null;
  return { bits: amounts[0] ?? null, months: count((more || (owed ? null : plain))?.[1]), all: owed, rent: !owed && !more && !plain, nudge, sure: re('rentas?|alquiler(?:es)?|arriendos?|mensualidad(?:es)?|deudas?|lo que (?:deben|debe|adeudan)|que (?:deben|debe)|rents?|debts?|arrears|what (?:they|she|he) owes?').test(t) };
}
const MONTHLY = re("al mes|por mes|mensual(?:es)?|cada mes|el mes|la mensualidad|a month|per month|monthly|each month|every month");
const TOTAL = re("en total|total|suman?|serian|todo junto|altogether|in all|comes to|adds up to");
const parts = s => numerals(s).split(/(?<=[.!?…;])["”»]?\s+|\n+/u).filter(Boolean);
// What the story has said, newest first: { month, owed, total }.
export function rentFigures(texts) {
  let month = null, owed = null, months = null, total = null;
  for (const [i, x] of [...texts].reverse().entries()) for (const p of parts(x)) {
    if (/(?<!\p{L})(?:bolsa|efectivo|banco|llevas|conservas|purse|carrying|your bank)(?!\p{L})/u.test(p)) continue;
    const spans = coinSpans(p); const n = p.match(new RegExp(`${B}${NUM} (?:mes(?:es)?|months?)${E}`, 'u'));
    for (const s of spans) {
      const around = p.slice(Math.max(0, s.start - 28), s.end + 22);
      if (MONTHLY.test(p.slice(s.end, s.end + 16)) || MONTHLY.test(around) && spans.length === 1 && !TOTAL.test(p)) month ??= s.bits;
      else if (/(?<!\p{L})(?:renta|alquiler|rent)(?!\p{L})/u.test(around) && !OWED.test(p) && !TOTAL.test(p) && !n) month ??= s.bits;
      else if (TOTAL.test(p)) { if (!i) total ??= s.bits; owed ??= s.bits; }
      else if (OWED.test(p) || re('deben|debe|owe|owes|behind').test(p)) owed ??= s.bits;
    }
    if (n && re('deben|debe|atras\\p{L}*|adeudan|owe|owes|behind|overdue|late').test(p)) months ??= count(n[1]);
  }
  return { month, owed: owed ?? (months && month ? months * month : null), total, months };
}
// The Bits this payment comes to, or null while a figure is missing.
export function rentTotal(want, f) {
  if (want.bits != null) return want.bits;
  if (want.all && want.months) return f.month && f.owed != null ? f.owed + want.months * f.month : null;
  if (want.all) return f.owed;
  if (want.months) return f.month ? want.months * f.month : null;
  return f.owed ?? f.month;
}
// "You did not charge me": what they had said they would pay, in their own words or as the DM noted it, newest first.
export function rentMeant(rows, { judge = () => null } = {}) {
  for (const x of [...rows].reverse()) { const w = x.text && rentIntent(x.text, { judge }); if (w && !w.nudge) return w; }
  for (const x of [...rows].reverse()) for (const p of parts(x.narration || '')) if (/(?<!\p{L})(?:pagar?|pago|pay\p{L}*|pendiente|pending)(?!\p{L})/u.test(p)) { const w = rentIntent(p, { told: true }); if (w && w.months && w.bits == null) return w; }
  return null;
}
export const rentName = (want, lang) => {
  const es = lang === 'es', m = want.months, more = m ? (es ? m + (m === 1 ? ' mes' : ' meses') : m + (m === 1 ? ' month' : ' months')) : '';
  return want.all ? (es ? 'renta atrasada' : 'back rent') + (m ? (es ? ' y ' + more + ' más' : ' and ' + more + ' more') : '') : m ? (es ? more + ' de renta' : more + ' of rent') : es ? 'renta' : 'rent';
};
