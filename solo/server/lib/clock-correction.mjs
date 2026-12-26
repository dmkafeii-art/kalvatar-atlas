// "(rewind the clock to 7 pm)": the player puts back a clock that ran too far. Decided here, without the narrator.
// Only backwards, only up to twelve hours, and only when a private note asks for it outright. Money, goods, health,
// people and the journal stay as they are; what was dated in the hours taken back is dated to the new time.
import { fold } from './continuity.mjs';

const DAY = 1440, OPENING = 480;
export const MAX_BACK = 720;
const WORDS = { una: 1, one: 1, dos: 2, two: 2, tres: 3, three: 3, cuatro: 4, four: 4, cinco: 5, five: 5, seis: 6, six: 6, siete: 7, seven: 7, ocho: 8, eight: 8, nueve: 9, nine: 9, diez: 10, ten: 10, once: 11, eleven: 11, doce: 12, twelve: 12, mediodia: 12, noon: 12 };
const NUM = '(\\d{1,2}|' + Object.keys(WORDS).join('|') + ')';
const VERB = /\b(?:atras[ae]\p{L}*|retroced\p{L}*|rebobin\p{L}*|devuelv\p{L}*|regres[ae]\p{L}*|corrig\p{L}*|correg\p{L}*|ajust[ae]\p{L}*|cambi[ae]\p{L}*|pon(?:er|lo|gan?|me)?|rewind|turn back|set|put|move back|fix|correct|change)(?![\p{L}])/u;
const CLOCK = /\b(?:reloj|hora|tiempo|clock|time)\b/u;
const SHOULD = /\b(?:deb(?:en|e|erian?|ian?)(?: de)? ser|tendrian? que ser|should be|must be|ought to be)\b/u;
const BACK = /\b(?:atras[ae]\p{L}*|retroced\p{L}*|rebobin\p{L}*|devuelv\p{L}*|rewind|turn back|move back)(?![\p{L}])/u;

// { minutes } to take off, { refused } when the request is clear but out of reach, or null when nothing was asked.
export function readClockCorrection(note, elapsed) {
  const f = fold(note).replace(/\s+/gu, ' '), now = OPENING + elapsed;
  const asked = VERB.test(f) && CLOCK.test(f), should = SHOULD.test(f);
  if ((!asked && !should) || /\b(?:no|don't|do not) (?:lo |la )?(?:atras|cambi|retroced|rewind|change)/u.test(f)) return null;
  const by = BACK.test(f) && f.match(new RegExp('(?<!\\b(?:las|la|to|at) )\\b' + NUM + ' (?:horas?|hours?)\\b', 'u'));
  let minutes = null;
  if (by) minutes = (WORDS[by[1]] ?? Number(by[1])) * 60;
  else {
    const at = f.match(new RegExp('\\b(?:a |sean |ser |son )?(?:las?|al?|to|at|be) (?:las? |around |about |como |tipo |eso de )*' + NUM + '(?::(\\d{2})| y (media))?\\s*(a\\.? ?m\\b|p\\.? ?m\\b|de la (?:noche|tarde|manana|madrugada)|in the (?:morning|afternoon|evening)|at night|o.?clock)?', 'u'))
      || f.match(new RegExp('\\b(?:ser|be) (?:tipo |como |around |about )?(?:las? )?' + NUM + '(?::(\\d{2})| y (media))?\\s*(a\\.? ?m\\b|p\\.? ?m\\b)', 'u'));
    if (!at) return null;
    let hour = WORDS[at[1]] ?? Number(at[1]); const min = at[3] ? 30 : Number(at[2] || 0), half = at[4] || '';
    if (hour > 23 || min > 59) return null;
    const pm = /^p|noche|tarde|afternoon|evening|night/u.test(half), am = /^a\.? ?m|manana|madrugada|morning/u.test(half);
    if (hour === 12 && (am || /noche|night/u.test(half))) hour = 0; else if (pm && hour < 12) hour += 12;
    // "at seven", with nothing else said, is the last seven o'clock that went by.
    const step = pm || am || hour > 12 || hour === 0 || /mediodia|noon/u.test(at[1]) ? DAY : 720;
    let target = Math.floor(now / DAY) * DAY + hour * 60 + min + DAY;
    while (target >= now) target -= step;
    minutes = now - target;
  }
  if (!Number.isInteger(minutes) || minutes <= 0) return null;
  return minutes > MAX_BACK || minutes > elapsed ? { refused: true } : { minutes };
}

export function rewindClock(state, minutes) {
  const now = state.time.elapsedMinutes -= minutes, day = Math.floor((OPENING + now) / DAY) + 1;
  const room = state.lodging;
  if (room && room.startAt > now) { room.startAt = now; room.expiresAt = now + DAY * (room.nights || 1); }
  if (room?.mealDay?.day > day) room.mealDay.day = day;
  for (const s of state.services || []) if (s.startAt > now) { s.startAt = now; s.expiresAt = now + s.days * DAY; }
  // A small opportunity that opened or closed in those hours has not happened yet.
  if (state.worldDirector) state.worldDirector = state.worldDirector.filter(e => e.openedAt <= now && (e.closedAt == null || e.closedAt <= now));
  // Once-a-day limits keep counting for the day they are moved to, so going back earns nothing twice.
  if (state.workDay?.day > day) state.workDay.day = day;
  if (state.lastWorkDay > day) state.lastWorkDay = day;
  for (const n of Object.values(state.npcs)) if (n.softDay > day) n.softDay = day;
  // What two people lived stays lived: only its date follows the corrected clock.
  for (const n of Object.values(state.npcs)) {
    if (n.bond?.lastDay > day) n.bond.lastDay = day;
    if (n.night?.day > day) n.night.day = day;
    for (const x of Object.values(n.said || {})) { if (x.first > day) x.first = day; if (x.last > day) x.last = day; if (x.days > x.last - x.first + 1) x.days = x.last - x.first + 1; }
  }
  for (const b of Object.values(state.socialContinuity?.bonds || {})) if (b.lastDay > day) b.lastDay = day;
  return state;
}
