// What stays after a private moment between two adults: what was said afterwards, and how each one meets the next day.
// The words are the ones the player already read when the scene closed; the act itself is never kept or retold.
import { recallWords } from './notebook.mjs';
import { bluntWords, unwillingWords, modest } from './romance.mjs';
import { natureOf } from './heart.mjs';
const fold = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/gu, '').toLowerCase();
export const NIGHT_TEXT = 420;
const ACT = /(?<!\p{L})(?:sex|sexo|sexual\p{L}*|naked|desnud[oa]s?)(?!\p{L})/u;
const SPEAKS_OF_IT = /(?<!\p{L})(?:anoche|la otra noche|aquella noche|esa noche|esta mañana|esta manana|lo que (?:me )?dijiste|te acuerdas|recuerdas|last night|the other night|that night|this morning|what you (?:said|told me)|do you remember|remember when)(?!\p{L})/u;

export function rememberNight(n, day, text) {
  // Whole sentences, and none that names the act.
  const said = modest(text).split(/(?<=[.!?…]["”»]?)\s+/u).filter(s => !ACT.test(fold(s)) && !unwillingWords(s)).reduce((a, s) => (a + ' ' + s).trim().length <= NIGHT_TEXT ? (a + ' ' + s).trim() : a, '');
  n.night = { day, ...(said && !bluntWords(said) ? { text: said } : {}) };
}
// The player brings that night up: it is answered, and no gesture of their own takes its place.
export const speaksOfNight = (n, text) => Boolean(n?.night) && SPEAKS_OF_IT.test(fold(text));
const MORNING = {
  bold: 'greets the player as if the whole harbor could know, and asks plainly how they slept',
  teasing: 'pretends nothing happened, badly, until the player has to laugh',
  shy: 'says good morning to the player’s collar, spills something, and stays close anyway',
  tender: 'has seen to some small comfort before the player asked, and watches whether they are all right',
  reserved: 'says little, and has already done one thing for the player; that is the declaration',
  proud: 'is a touch too formal, and cannot keep it up past the second sentence',
  intense: 'looks at the player first and at the world after, and wants to know if it meant the same to both',
  playful: 'has invented a preposterous version of who stole the blanket, and defends it',
};
// null when there is nothing to say of it now. `alone`: nobody else is listening.
export function nightRule(state, n, { day, hour, text = '', alone = false }) {
  const x = n?.night;
  if (!x || day < x.day) return null;
  const words = recallWords(x.text || ''), asked = SPEAKS_OF_IT.test(fold(text)) || [...recallWords(text)].filter(w => words.has(w)).length >= 2;
  const morning = !x.met && day > x.day && day - x.day <= 3 && hour >= 5, after = !x.met && !morning && day - x.day <= 1;
  if (!asked && !morning && !after) return null;
  const what = x.text ? 'After their last private moment, this is what passed between them, and the player read it: “' + x.text + '” It happened: a plan or a promise in it stands, a confidence stays between the two. Never retell the act.' : '';
  const line = [
    what,
    morning ? 'This is the first time they face each other since then. Answer the player first; then, by who they are, this person ' + MORNING[natureOf(state, n)] + '. One small thing, and ordinary life goes on around it: no speech about the night, no demand.' : '',
    asked ? 'The player is speaking of it: answer that, with what this person took away from it.' : '',
    alone ? '' : 'Others can hear: nothing of it is said aloud.',
  ].filter(Boolean).join(' ');
  return what || morning || asked ? { line, morning } : null;
}
export const metAfter = n => { if (n.night) n.night = { ...n.night, met: true }; };
export function validateNight(n, fail) {
  const x = n.night;
  if (x == null) return;
  if (typeof x !== 'object' || Array.isArray(x) || !n.saveLocal || Object.keys(x).some(k => !['day', 'text', 'met'].includes(k)) || !Number.isInteger(x.day) || x.day < 1 || x.day > 1e7
    || 'text' in x && (typeof x.text !== 'string' || !x.text.trim() || x.text.length > NIGHT_TEXT) || 'met' in x && x.met !== true) fail('npc night');
}
