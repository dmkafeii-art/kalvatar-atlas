// Being paid for work done in the story: "Oswin, my four Bits", "(no me pagó)". The GM says what was agreed and earned;
// the engine moves the coins, once. The player's own word never sets a figure: it has to have been said by the GM.
import { fold, coinSpans, coinAmounts } from './continuity.mjs';

export const WAGE = Object.freeze({ most: 500, day: 500, small: 10, aside: 100, kept: 20, back: 60 });
const w = s => new RegExp('(?<!\\p{L})(?:' + s + ')(?!\\p{L})', 'u');
const PAYWORD = w("pay(?:s|ment|ments|ing)?|paid|wages?|earnings?|salary|owes?|owed|pag(?:o|a|as|ue|uen|ues|ar|ame|uenme|ueme|aste|aron|ado|ada)|cobr(?:o|ar|e|amos)|jornal|sueldo|salario|debes?|deben");
const COLLECT = w([
  "(?:i|we) (?:\\p{L}+ )?(?:collect|take|get|receive|want|ask (?:\\p{L}+ )?for|hold out (?:my|a) hand for|am waiting for|accept|pocket) (?:my|our|the|what)(?: \\p{L}+){0,3}", "(?:\\p{L}+ )?(?:pays?|gives?|hands?|give) (?:me|us)", "pay (?:me|us|up)", "where(?:'s| is| are) (?:my|our) (?:\\p{L}+ )?(?:pay|payment|money|wages?|coins|bits)", "(?:have|has|had)n'?t (?:been )?(?:paid|given)(?: me)?", "(?:did not|didn'?t|never|not) (?:\\p{L}+ )?(?:pay|paid|get paid|give me|receive|credit\\p{L}*)", "(?:i was|i am|i'm) (?:never|not) paid", "you(?:'re| are)? (?:still )?owe me", "owes me", "my (?:[\\p{L}\\d]+ )?(?:pay|payment|wages?|bits|coins|earnings)",
  "cobro|cobramos|(?:quiero|vengo a|voy a) cobrar", "(?:me|nos) (?:paga|pagas|pague|pagues|pagan|da|das|den|de|entrega|entregas|debe|debes|deben)", "pagame|paganos|paguenme|pagueme|dame|deme", "(?:recibo|tomo|acepto|pido|reclamo|espero) (?:mi|el|la|los|las|mis)(?: \\p{L}+){0,2}", "(?:mi|mis) (?:\\d+ )?(?:paga|pago|jornal|sueldo|salario|dinero|olas|monedas)", "no (?:me|nos) (?:ha|han|has|pagaron|pago|pagaste|dio|dieron|pagan|paga|estan pagando|llego|acreditaron)(?: \\p{L}+)?",
].join('|'));
const DONE = w("(?:i|we)(?:'ve| have)? (?:just )?(?:finish|finished|complete|completed|did|done)|(?:the )?(?:work|job|task|delivery|errand) is (?:done|finished|complete)|done|terminad[oa]|termin(?:e|o|amos)|acab(?:e|o|amos)|cumpl(?:i|imos)|complet(?:e|amos)|hice (?:el|lo|mi)|list[oa]|ya esta (?:hecho|terminado)");
const NOT_THIS = w("(?:i|we) (?:pay|give|owe)|le (?:pago|doy|debo)|te (?:pago|doy|debo)|if|si (?:me|nos) pag\\p{L}+|cuando me pag\\p{L}+|tomorrow|manana|refund|reembolso|rent|renta|debt|deuda|loan|prestamo|bank|banco|savings|ahorros|kiss|beso");
// { amounts, done } when the player is asking for their pay, or null.
export function wageIntent(text, { note = false } = {}) {
  const t = fold(text).replace(/’/gu, "'").replace(/[*“”«»"()¡!]/gu, ' ').replace(/\s+/gu, ' ').trim();
  if (!t || t.length > 400 || NOT_THIS.test(t)) return null;
  const amounts = coinAmounts(numerals(t));
  // The work itself is in this message, with its hours: whoever tells the scene tells the work and pays for it.
  if (!note && LASTS.test(t)) return null;
  if (!COLLECT.test(t) || !(PAYWORD.test(t) || amounts.length || /(?<!\p{L})(?:money|dinero|bits|olas|coins|monedas)(?!\p{L})/u.test(t))) return null;
  if (/(?:how much|cuanto|cuanta)/u.test(t)) return null;
  return { amounts, done: note || DONE.test(t) };
}
const LASTS = w("(?:hasta|until|till) (?:el|la|que|the|noon|midday|dusk|sundown|dark|nightfall|\\p{L}+ (?:bell|campana))|(?:durante|for|por) (?:\\p{L}+ ){0,2}(?:horas?|hours?|manana|morning|tarde|afternoon|dia|day)|tod[oa] (?:el|la) (?:dia|manana|tarde|noche)|all (?:day|morning|afternoon|night)");
// Who works for whom. "De acuerdo", said to somebody who has just offered five Olas for a job, is the player taking the
// job: they are the one who gets paid. Read the other way round it hired the employer and charged the worker.
const MINE = w("(?:mi|mis|my|our|nuestr[oa]s?) (?:[\\p{L}\\d]+ ){0,2}?(?:olas?|bits?|mareas?|tides?|anclas?|anchors?|paga|jornal|sueldo|salario|pay|wages?|payment|coins?|monedas)|pagame|pagueme|paguenme|me (?:pagas?|pagan|pague)|pay me|cobro|cobrar");
const FOR_YOU = w("(?:son|seran|es|sera) tuy[oa]s?|(?:te|le) (?:pago|pagare|pagaremos|pagamos|doy|dare|daremos|daria|ofrezco|ofrecemos)|(?:is|are|will be) yours|(?:i|we|he|she|they)(?:'ll| will| would| can)? (?:pay|give|offer) you|you(?:'ll| will)? (?:get|earn|have)|ganas|ganaras|cobras|cobraras");
const SEEKS = w("(?:busco|necesito|quiero|quisiera|me hace falta|me interesa) (?:un |el |este |ese )?(?:trabajo|empleo|encargo|jornal)|(?:trabajo|trabajar|trabajare) para (?:ti|usted|ustedes)|(?:me|nos) pagas?|(?:looking for|need|want|take) (?:the |a |some )?(?:work|job)|work for you|(?:would|will|can) you pay me");
// "Mis 5 Olas, por favor": their own coins, asked for.
export const claimsPay = text => MINE.test(numerals(fold(text).replace(/’/gu, "'")).replace(/[*“”«»"()¡!]/gu, ' '));
export function worksForThem(text, before) {
  const t = numerals(fold(text).replace(/’/gu, "'")).replace(/[*“”«»"()¡!]/gu, ' ').replace(/\s+/gu, ' ');
  if (/(?<!\p{L})(?:te|lo|la|le|los|las) contrat|(?<!\p{L})(?:contrato|hire|te pago|le pago|i(?:'ll| will)? pay you)(?!\p{L})/u.test(t)) return false;
  if (MINE.test(t)) return true;
  const said = numerals(fold(before?.reply || '').replace(/’/gu, "'")), asked = fold(before?.player || '');
  return parts(said).some(p => FOR_YOU.test(p) && coinSpans(p).length > 0) || SEEKS.test(asked) && coinSpans(said).length > 0;
}
const COUNT = { un: 1, una: 1, one: 1, a: 1, dos: 2, two: 2, tres: 3, three: 3, cuatro: 4, four: 4, cinco: 5, five: 5, seis: 6, six: 6, siete: 7, seven: 7, ocho: 8, eight: 8, nueve: 9, nine: 9, diez: 10, ten: 10, doce: 12, twelve: 12, quince: 15, fifteen: 15, veinte: 20, twenty: 20, treinta: 30, thirty: 30, cincuenta: 50, fifty: 50 };
const COIN = '(?:olas?|bits?|mareas?|tides?|anclas?|anchors?|orsal(?:es|s)?)';
const numerals = t => fold(t).replace(new RegExp('(?<!\\p{L})(' + Object.keys(COUNT).join('|') + ') (?=' + COIN + '(?!\\p{L}))', 'gu'), (_, x) => COUNT[x] + ' ');
const EARNED = w("(?:has |have |had |you'?ve |'ve )?(?:earned|earns)|you(?:'re| are) owed|(?:i|he|she|they|we) (?:still )?owes? (?:you|her|him)|owes? \\p{L}+|(?:here (?:is|are)|take) (?:your|the|these|them)|your (?:pay|wages?|payment|earnings|fee|coins?)|for your (?:work|help|trouble|time|labor|labour)|as (?:promised|agreed)|well earned|has(?:n'?t| not) (?:credited|paid)|(?:te |se |has |ha )?(?:ganaste|gan(?:o|ado|aste)|mereces)|te debo|te debe[ns]?|se (?:te|le) debe[ns]?|(?:aqui (?:tienes|estan|van)|toma)|(?:tu|su) (?:paga|pago|jornal|salario|sueldo)|por (?:tu|el|su) (?:trabajo|ayuda|tiempo|faena)|como (?:te )?(?:prometi|acordamos|quedamos)|no (?:ha|se ha) (?:acreditado|pagado)");
const OFFER = w("(?:i(?:'ll| will|'d| can)?|we(?:'ll| will)?|he|she|they) (?:pays?|gives?|offers?)|(?:it |that |the (?:job|work) )?pays|(?:te|les|os) (?:pago|pagare|pagamos|doy|dare|ofrezco|daria)|paga(?:n|mos)?|ofrece[ns]?|for the (?:job|work|day|lot|delivery)|por (?:el|la) (?:trabajo|dia|jornada|entrega|encargo)|(?:is|are) yours|son tuy[oa]s");
const ELSE = w("balance|purse|carry(?:ing)?|savings|bank|saldo|bolsa|llevas|ahorros|banco|costs?|price|cuesta[ns]?|precio|you (?:pay|owe)|le (?:pagas|debes)|pagas|debes|fare|rent|renta|pasaje|room|cuarto");
const parts = s => String(s || '').split(/(?<=[.!?…;])["”»]?\s+|\n+/u).filter(Boolean);
// What the GM has said, newest text first: { earned, offer } in Bits.
export function wageFigures(texts) {
  let earned = null, offer = null;
  for (const x of texts) for (const p of parts(numerals(x)).reverse()) {
    const spans = coinSpans(p); if (spans.length !== 1 || ELSE.test(p)) continue;
    const bits = spans[0].bits; if (!(bits >= 1 && bits <= WAGE.most)) continue;
    if (EARNED.test(p)) earned ??= bits; else if (OFFER.test(p)) offer ??= bits;
  }
  return { earned, offer };
}
export const saidByGm = (bits, texts) => texts.some(x => coinAmounts(numerals(x)).includes(bits));

const WORK = w("work\\p{L}*|jobs?|tasks?|chores?|errands?|deliver\\p{L}*|pay|paid|payment|wages?|earn\\p{L}*|owes?|trabaj\\p{L}*|tareas?|encargos?|faenas?|jornal(?:es)?|entreg\\p{L}*|pag(?:a|o|as|ue|ame|ar)|cobr\\p{L}*|recados?|sueldo");
export const mayWage = (...texts) => texts.some(x => WORK.test(fold(x)));
export const wageRule = said => ({
  use: 'If somebody here agreed to pay the player and that work is done, they pay in THIS reply: add ONE proposal {"type":"wage","bits":integer,"npc":id}. Allowed even when oocOnly. The engine moves the coins; without the proposal no coin moves, so never tell it as paid. Never delay, renegotiate or excuse a pay that was earned, and never say you cannot pay. Pay what was agreed; not for talk, for work still to do, or twice.',
  usual: 'a day of plain labor 3-5 Bits, skilled 6-15; more only if it was agreed before', ...(said ? { agreed: said } : {}),
});
export const wageOutcome = (n, bits, money) => {
  const who = l => n ? n.name[l] : null;
  return { en: (who('en') ? who('en') + ' pays you ' : 'You are paid ') + money(bits, 'en') + ' for the work. It is settled.', es: (who('es') ? who('es') + ' te paga ' : 'Cobras ') + money(bits, 'es') + ' por el trabajo. Queda saldado.' };
};
export const paidToday = (state, day) => (state.history.wages || []).filter(x => x.day === day).reduce((n, x) => n + x.bits, 0);
export function noteWage(state, { bits, npc }, turn, day) { state.history.wages = [...(state.history.wages || []), { turn, day, bits, npc: npc ?? null }].slice(-WAGE.kept); }
export function validateWages(state, fail) {
  const list = state.history?.wages, int = (n, a, b) => Number.isSafeInteger(n) && n >= a && n <= b;
  if (state.history?.gained != null && !int(state.history.gained, 0, state.history.turns)) fail('history gained');
  if (list == null) return;
  if (!Array.isArray(list) || list.length > WAGE.kept || list.some(x => !x || Object.keys(x).length !== 4 || !int(x.turn, 1, state.history.turns) || !int(x.day, 1, 1e7) || !int(x.bits, 1, WAGE.most) || x.npc !== null && typeof x.npc !== 'string')) fail('history wages');
}
