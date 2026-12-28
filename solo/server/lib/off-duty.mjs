// Somebody hired who goes home for the night: they leave the scene, keep the job, and come back at the hour agreed
// (or next morning). A guide told "see you tomorrow" used to stay at the table until dawn. Only people with an
// agreement are ever sent home by words; a friend or a partner who travels along is not.
import { fold } from './continuity.mjs';

const DAY = 1440, OPENING = 480;
const GOING = /(?:^ ?|, ?|\b(?:y|and|o|or|pero|but) )(?:hasta manana|ven (?:pasado )?manana|vuelve manana|come (?:back )?tomorrow|go home|go (?:get some|and) (?:rest|sleep))\b|\b(?:me despido|nos despedimos|(?:say|saying|said) goodbye|part ways|vete a (?:tu )?casa|vete a (?:descansar|dormir)|ve a (?:tu casa|descansar|dormir)|vaya a (?:descansar|su casa)|puedes irte(?: a (?:tu )?casa|$)|puedes ir a (?:casa|descansar|dormir)|(?:nos vemos|te veo|mejor ven) (?:pasado )?manana|you (?:can|should|may) go(?: home| now)?$|you (?:can|should|may) go home|see you (?:tomorrow|in the morning))\b/u;
const GONE = /\b(?:(?:debi[ao]|deberia|tenia que|tendria que) (?:haberse ido|estar en su casa|ir(?:se)? a (?:su |la )?casa|irse)|se (?:fue|habia ido|marcho)|ya (?:se fue|no esta)|no (?:esta|deberia estar) (?:aqui|con nosotros|ahi)|(?:esta|estaba) en su casa|(?:should have|had|has|already) (?:gone|went|left)(?: home)?|went home|is at home|(?:is|should) not (?:be )?here|isn.?t here|shouldn.?t be here)\b(?! (?:her|his|the|a|my|su|la|el)\b)/u;
const NOT = /\b(?:no te (?:vayas|despid)|no me despido|don't go|do not go|sin despedir|without saying)\b/u;
const named = (n, f) => Object.values(n.name || {}).some(v => { const full = fold(v), first = full.split(/\s+/u)[0]; return [full, first].some(x => x.length > 1 && new RegExp('(?:^|[^\\p{L}])' + x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(?![\\p{L}])', 'u').test(f)); });
// "Me despido de Didi y salgo con Nell a esperar a Merit": one goodbye, and it is not for whoever is waited for or comes along.
const awaited = (n, f) => Object.values(n.name || {}).some(v => { const x = fold(v).split(/\s+/u)[0].replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); return new RegExp('(?<!\\p{L})(?:esper\\p{L}*(?: (?:afuera|fuera|aqui))? a(?: que (?:salga|venga|llegue))?|wait(?:ing)?(?: outside| here)? for|(?:salgo|salimos|voy|vamos|me voy|nos vamos|sigo|seguimos|go|leave|walk|step|head)(?: \\p{L}+){0,4} (?:con|with)) ' + x + '(?![\\p{L}])', 'u').test(f); });
export const isOff = n => Boolean(n?.offDuty);

// Hired people this line sends home. `note` reads a correction written beside the story ("Didi went home already").
export function sentHome(text, people, focus, { note = false } = {}) {
  const f = fold(text).replace(/\s+/gu, ' ');
  const hired = people.filter(n => n.service && n.status === 'companion' && !n.offDuty);
  if (!hired.length || NOT.test(f)) return [];
  // "Where is she?" or "why is she not here?" asks; only "she should have gone home!?" corrects.
  const said = note ? f.replace(/[^.!?¿¡;\n]*\?/gu, q => /\b(?:deb|deberia|tenia que|should)/u.test(q) && !/\b(?:por que|donde|why|where)\b/u.test(q) ? q : ' ') : f;
  const parts = said.split(/[.!?¿¡;\n"“”«»*]+/u).filter(p => (note ? GONE.test(p) || GOING.test(p) : GOING.test(p)));
  if (!parts.length) return [];
  const byName = hired.filter(n => parts.some(p => named(n, p) && !awaited(n, p)));
  if (byName.length) return byName;
  if (note) { const all = hired.filter(n => named(n, said)); return all.length === 1 ? all : []; }
  // Said to the person in front: only when nobody else is named beside the goodbye.
  const here = hired.find(n => n.id === focus);
  return here && !people.some(n => n !== here && parts.some(p => named(n, p))) ? [here] : [];
}
// When they come back: the hour said in the line, else eight in the morning; never sooner than three hours.
export function returnAt(text, elapsed) {
  const f = fold(text), hour = /\b(?:despues del? medio ?dia|mediodia|medio dia|noon|midday)\b/u.test(f) ? 12 : /\b(?:por la tarde|en la tarde|(?:in the )?afternoon)\b/u.test(f) ? 14 : 8;
  // "See you in an hour" is an hour.
  const span = f.match(/(?<!\p{L})(?:en|dentro de|in) (media hora|half an hour|una?|an?|one|dos|two|tres|three|cuatro|four|\d{1,2})(?: (?:horas?|hours?))?(?!\p{L})/u), n = span && (/^(?:media|half)/u.test(span[1]) ? 0.5 : /^(?:una?|an?|one)$/u.test(span[1]) ? 1 : { dos: 2, two: 2, tres: 3, three: 3, cuatro: 4, four: 4 }[span[1]] || Number(span[1]));
  if (n && n <= 12 && /(?:hora|hour)/u.test(span[0])) return elapsed + Math.round(n * 60);
  const now = OPENING + elapsed, target = Math.floor(now / DAY) * DAY + hour * 60;
  let at = target; while (at < now + 180) at += DAY;
  return at - OPENING;
}
// A meeting tonight is a lower bound, not permission to teleport on entering the inn.
// "Free afternoon" is treated as until the start of evening, unless called sooner.
export function eveningMeeting(text, elapsed) {
  const f=fold(text).replace(/\s+/gu,' ');
  const cue=/(?<!\p{L})(?:esta noche|a la noche|por la noche|tonight|this evening|the evening)(?!\p{L})/u;
  const meet=/(?<!\p{L})(?:nos vemos|nos encontramos|nos reunimos|reunir\p{L}*|(?:se )?(?:venia|venian|viene|vienen|vendra|vendran|llega|llegan|llegara|llegaran|regresa|regresan|regresara|regresaran|volvia|volvian|vuelve|vuelven|volvera|volveran)|quedamos|cita|meet|see you|rejoin|(?:they )?(?:returns?|comes? back|arrives?))(?!\p{L})/u;
  if(/(?<!\p{L})(?:tomorrow|manana)(?!\p{L})/u.test(f)||/(?<!\p{L})(?:no (?:nos vemos|vienen|vuelven|regresan)|not (?:coming|returning))(?!\p{L})/u.test(f)&&!/\b(?:hasta|until)\b/u.test(f))return null;
  if(!(cue.test(f)&&(meet.test(f)||/\b(?:esta noche en|tonight at|this evening at)\b/u.test(f)))&&!/(?<!\p{L})(?:tarde libre|afternoon off|free afternoon)(?!\p{L})/u.test(f))return null;
  const now=OPENING+elapsed;
  // An explicit evening hour wins over the default. 8 tonight is 20:00.
  const at=cue.test(f)&&f.match(/\b(?:a las?|at) (\d{1,2})(?::([0-5]\d))?(?![\d:])/u);
  let hour=at?Number(at[1]):18;if(hour>=1&&hour<=11)hour+=12;
  const minute=at&&hour>=12&&hour<=23?Number(at[2]||0):0;
  if(hour<12||hour>23)hour=18;
  return Math.max(elapsed,Math.floor(now/DAY)*DAY+hour*60+minute-OPENING);
}
export function sendHome(state, ids, text) {
  for (const id of ids) state.npcs[id].offDuty = { until: returnAt(text, state.time.elapsedMinutes), placeId: state.location.placeId };
  if (ids.includes(state.history.focus)) { state.history.focus = null; state.history.lastExchange = null; }
}
// Whoever is due joins the player again, in the town where they said goodbye; they do not cross the sea alone. Returns them, so the scene can show it.
export function backOnDuty(state) {
  const back = Object.values(state.npcs).filter(n => n.offDuty && (n.status !== 'companion' || !n.offDuty.stays && state.time.elapsedMinutes >= n.offDuty.until && n.offDuty.placeId === state.location.placeId));
  for (const n of back) delete n.offDuty;
  return back.filter(n => n.status === 'companion');
}
