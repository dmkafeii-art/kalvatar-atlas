// How long a written line takes. Words cost what the "talk" action costs; walking, dancing, eating, searching or
// letting time pass take longer, and only then may the narrator add minutes of its own.
import { fold } from './continuity.mjs';

const LONG = /\b(?:horas?|minutos?|(?:un|buen) rato|campanas?|esper\p{L}*|hasta|mas tarde|amanec\p{L}*|dorm\p{L}*|descans\p{L}*|camin\p{L}*|pase[aeo]\p{L}*|bail\p{L}*|cen(?:o|a|amos|ar|ando)|com(?:o|emos|er|iendo)|cocin\p{L}*|bebemos|busco|buscamos|registr\p{L}*|recorr\p{L}*|explor\p{L}*|entren\p{L}*|trabaj\p{L}*|viaj\p{L}*|bano|banarme|limpi\p{L}*|repar\p{L}*|le[eo]|leemos|estudi\p{L}*|hours?|minutes?|a while|wait\p{L}*|until|later|dawn|sleep\p{L}*|rest(?:ing)?|walk\p{L}*|stroll\p{L}*|danc\p{L}*|eat\p{L}*|dine|dining|cook\p{L}*|drink(?:ing)?|search\p{L}*|explor\p{L}*|train\p{L}*|work\p{L}*|travel\p{L}*|bath\p{L}*|clean\p{L}*|repair\p{L}*|read(?:ing)?|study\p{L}*)(?![\p{L}])/u;
// Only what is done counts, not what is said: "we will dance later" is a sentence.
// "Como", "hasta" or "busco su mirada" are not an hour of anything: only an activity that plainly fills time counts.
const ACTIVITY = /(?<!\p{L})(?:esper(?:o|amos|ar)|descans(?:o|amos|ar)|dorm(?:imos|ir|ito)|duermo|camin(?:o|amos|ar|ando)|pase(?:o|amos|ar|ando)|bail(?:o|amos|ar|ando)|cen(?:o|amos|ar|ando)|com(?:emos|er|iendo)|desayun(?:o|amos)|almorz\p{L}+|cocin(?:o|amos|ar)|bebemos|registr(?:o|amos|ar)|recorr(?:o|emos|er)|explor(?:o|amos|ar)|entren(?:o|amos|ar)|trabaj(?:o|amos|ar)|viaj(?:o|amos|ar)|me bano|nos banamos|banarme|limpi(?:o|amos|ar)|repar(?:o|amos|ar)|estudi(?:o|amos|ar)|leemos|jug(?:amos|ar)|juego|busc(?:o|amos) (?:por|en|entre)|(?:i|we) (?:wait|rest|sleep|walk|stroll|dance|eat|dine|cook|drink|search|explore|train|work|travel|clean|repair|study|read|bathe|play))(?!\p{L})(?! (?:hacia|hasta|a|to|toward|towards|over|up) (?:el|ella|ellos|ellas|ti|su|la (?:puerta|mesa|barra|ventana|cama)|al? mostrador|him|her|them|you|the (?:door|table|bar|window|bed|counter))(?!\p{L}))/u;
export const takesTime = text => ACTIVITY.test(fold(String(text || '').replace(/"[^"]*"|“[^”]*”|«[^»]*»/gu, ' ')));

// Time the player says goes by: "*bailamos una hora*", "*esperamos hasta el atardecer*", "*we walk for two hours*".
// Never a time in speech, one already gone, or one still to come. Minutes from now, or null.
const WORDS = { un: 1, una: 1, one: 1, an: 1, a: 1, dos: 2, two: 2, tres: 3, three: 3, cuatro: 4, four: 4, cinco: 5, five: 5, seis: 6, six: 6, siete: 7, seven: 7, ocho: 8, eight: 8, diez: 10, ten: 10, quince: 15, fifteen: 15, veinte: 20, twenty: 20, treinta: 30, thirty: 30 };
const SPENT = new RegExp('(?<before>[\\p{L}]+ (?:[\\p{L}]+ )?)?(?<!\\p{L})(?:(?<half>media hora|half an hour)|(?<n>\\d{1,2}|' + Object.keys(WORDS).join('|') + ')(?: \\p{L}+)? (?<unit>horas?|hours?|minutos?|minutes?)(?<more> y media| and a half)?|(?<while>(?:un )?(?:buen |largo )?rato|(?:for )?a (?:good |long )?while))(?!\\p{L})(?! (?:antes|despues|atras|tarde|ago|before|after|later|earlier))', 'u');
const NOT_NOW = /(?:^| )(?:hace|dentro de|en|desde|desde hace|cada|llevo|llevamos|faltan?|in|every|within|since|been|dentro|quedan?|left)(?: \p{L}+)? $/u;
const UNTIL = [
  [/(?<!\p{L})(?:hasta (?:despues|pasad[ao])(?: de)?(?: la campana)?(?: del?| el)? mediodia|until (?:after|past) (?:the )?(?:noon|midday)(?: bell)?)(?!\p{L})/u, 12 * 60 + 5],
  [/(?<!\p{L})(?:hasta (?:el |la campana del )?mediodia|until (?:noon|midday))(?!\p{L})/u, 12 * 60], [/(?<!\p{L})(?:hasta (?:el atardecer|que (?:se ponga|cae|caiga) el sol)|toda la tarde|until (?:sunset|dusk)|all afternoon)(?!\p{L})/u, 18 * 60],
  [/(?<!\p{L})(?:hasta (?:el anochecer|la noche|que (?:anochezca|caiga la noche))|todo el dia|until (?:nightfall|night|evening)|all day)(?!\p{L})/u, 19 * 60 + 30], [/(?<!\p{L})(?:hasta (?:la )?(?:medianoche|media noche)|until midnight)(?!\p{L})/u, 24 * 60],
  [/(?<!\p{L})(?:hasta (?:muy |bien )?tarde|until late|late into the night)(?!\p{L})/u, 23 * 60], [/(?<!\p{L})(?:hasta (?:el amanecer|que amanezca|el alba)|until (?:dawn|sunrise))(?!\p{L})/u, 30 * 60], [/(?<!\p{L})(?:toda la noche|all night(?: long)?)(?!\p{L})/u, 26 * 60],
];
// "I wait an hour. 'Ceryn, how did it go?'": the hour goes by first, and the line is said after it. Only what the player
// does themself: "I tell her I will wait an hour" is still only talk.
const TOLD = /(?<!\p{L})(?:dig\p{L}*|deci\p{L}*|cuent\p{L}*|explic\p{L}*|pregunt\p{L}*|pid\p{L}*|promet\p{L}*|propon\p{L}*|tell\p{L}*|say\p{L}*|ask\p{L}*|promis\p{L}*|offer\p{L}*|suggest\p{L}*)(?!\p{L})[^.;]*?(?<!\p{L})(?:que|si|esperar|that|if|to|i will|we will|i'll|we'll)(?!\p{L})/u;
export function minutesBeforeTalk(text, now) {
  const f = fold(String(text || '').replace(/"[^"]*"|“[^”]*”|«[^»]*»/gu, ' . '));
  return takesTime(text) && !TOLD.test(f) ? spentMinutes(text, now) : null;
}
export function spentMinutes(text, now) {
  const f = fold(String(text || '').replace(/"[^"]*"|“[^”]*”|«[^»]*»/gu, ' . ').replace(/[*_]/gu, ' ')).replace(/\s+/gu, ' ');
  if (!LONG.test(f) || /[?¿]/u.test(f)) return null;
  const m = SPENT.exec(f);
  if (m && !NOT_NOW.test(m.groups.before || '')) {
    const g = m.groups;
    if (g.half) return 30;
    if (g.while) return /buen|largo|good|long/u.test(g.while) ? 45 : 20;
    const n = Number(g.n) || WORDS[g.n] || 0, min = /^m/u.test(g.unit) ? n : n * 60 + (g.more ? 30 : 0);
    return min >= 1 && min <= 720 ? min : null;
  }
  for (const [re, at] of UNTIL) if (re.test(f)) {
    // The late hours belong to a night already begun; dawn is the next one.
    const t = at > 1440 && now < 6 * 60 ? at - 1440 : at, d = t - now;
    if (d >= 5 && d <= 720) return d;
  }
  return null;
}
