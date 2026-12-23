// How long a written line takes. Words cost what the "talk" action costs; walking, dancing, eating, searching or
// letting time pass take longer, and only then may the narrator add minutes of its own.
import { fold } from './continuity.mjs';

const LONG = /\b(?:horas?|minutos?|(?:un|buen) rato|campanas?|esper\p{L}*|hasta|mas tarde|amanec\p{L}*|dorm\p{L}*|descans\p{L}*|camin\p{L}*|pase[aeo]\p{L}*|bail\p{L}*|cen(?:o|a|amos|ar|ando)|com(?:o|emos|er|iendo)|cocin\p{L}*|bebemos|busco|buscamos|registr\p{L}*|recorr\p{L}*|explor\p{L}*|entren\p{L}*|trabaj\p{L}*|viaj\p{L}*|bano|banarme|limpi\p{L}*|repar\p{L}*|le[eo]|leemos|estudi\p{L}*|hours?|minutes?|a while|wait\p{L}*|until|later|dawn|sleep\p{L}*|rest(?:ing)?|walk\p{L}*|stroll\p{L}*|danc\p{L}*|eat\p{L}*|dine|dining|cook\p{L}*|drink(?:ing)?|search\p{L}*|explor\p{L}*|train\p{L}*|work\p{L}*|travel\p{L}*|bath\p{L}*|clean\p{L}*|repair\p{L}*|read(?:ing)?|study\p{L}*)(?![\p{L}])/u;
// Only what is done counts, not what is said: "we will dance later" is a sentence.
export const takesTime = text => LONG.test(fold(String(text || '').replace(/"[^"]*"|“[^”]*”|«[^»]*»/gu, ' ')));
