// Time for the solo game, from the Atlas's own public rules:
// - calendar.json site_rule: the real day of the year (Panama time) maps onto the Charter year; ten months of 36 days,
//   then five Still Days; the year shown is 175 EC; Eo 1st is a Sunsdawn (site convention) and the Cycle runs on.
// - bells-and-watches: seven day bells two hours apart from 6 to 18 (noon is the fourth), halves between them;
//   three night watches (lamp 18-22, deep 22-2, grey 2-6) of four one-hour glasses each.
// A save records the Atlas date at its creation and counts minutes from there. Later dates are save-local.

export const ATLAS_YEAR = 175;
export const ERA = 'EC';
export const DAYS_IN_YEAR = 365;
export const MONTH_LENGTH = 36;
export const MONTHS = 10;
export const CYCLE_LENGTH = 10;
export const MINUTES_PER_DAY = 1440;
// Draft (game design, not canon): a new story opens at the second bell. Nova may change it.
export const OPENING_MINUTE = 8 * 60;

const TIME_ZONE = 'America/Panama';
let formatter; // building an Intl formatter is the slow part; one per isolate

// Same mapping as charterDate() in pack2.js, so the game and the Atlas show the same "today".
export function charterDate(date = new Date()) {
  formatter ||= new Intl.DateTimeFormat('en-US', { timeZone: TIME_ZONE, year: 'numeric', month: 'numeric', day: 'numeric' });
  const parts = Object.fromEntries(formatter
    .formatToParts(date).filter(x => x.type !== 'literal').map(x => [x.type, Number(x.value)]));
  const realDay = Math.floor((Date.UTC(parts.year, parts.month - 1, parts.day) - Date.UTC(parts.year, 0, 1)) / 86400000) + 1;
  const ordinal = Math.min(DAYS_IN_YEAR, realDay);
  return {
    ordinal, realDay,
    month: ordinal <= 360 ? Math.floor((ordinal - 1) / MONTH_LENGTH) : null,
    day: ordinal <= 360 ? (ordinal - 1) % MONTH_LENGTH + 1 : ordinal - 360,
    cycle: (ordinal - 1) % CYCLE_LENGTH,
    realDate: `${parts.year}-${String(parts.month).padStart(2, '0')}-${String(parts.day).padStart(2, '0')}`,
  };
}

// The epoch a new save starts from: the Atlas's public "today", year 175 EC.
export function epochAt(date = new Date()) {
  const d = charterDate(date);
  return { year: ATLAS_YEAR, era: ERA, ordinal: d.ordinal, realDate: d.realDate, source: 'calendar.json#site_rule' };
}

function dateFromOrdinal(year, ordinal) {
  return {
    year, ordinal,
    month: ordinal <= 360 ? Math.floor((ordinal - 1) / MONTH_LENGTH) : null,
    day: ordinal <= 360 ? (ordinal - 1) % MONTH_LENGTH + 1 : ordinal - 360,
    stillDay: ordinal > 360,
  };
}

// Bells and watches as codes; the interface words them from the Atlas entry in the reader's language.
export function timeOfDay(minuteOfDay) {
  const m = ((minuteOfDay % MINUTES_PER_DAY) + MINUTES_PER_DAY) % MINUTES_PER_DAY;
  const hour = Math.floor(m / 60);
  if (hour >= 6 && hour < 18) {
    const bell = Math.floor((hour - 6) / 2) + 1;
    return { phase: 'day', bell, half: (hour - 6) % 2 === 1, noon: bell === 4, hour, minute: m % 60 };
  }
  const nightHour = (hour + 6) % 24; // 18 → 0 … 5 → 11
  const watch = nightHour < 4 ? 'lamp' : nightHour < 8 ? 'deep' : 'grey';
  const glass = (nightHour % 4) + 1;
  return { phase: 'night', watch, glass, deepStroke: hour === 0, hour, minute: m % 60 };
}

// The clock of a save: epoch plus elapsed minutes. The Cycle runs on from the site convention.
export function clockAt(epoch, elapsedMinutes) {
  if (!epoch || !Number.isInteger(epoch.ordinal) || !Number.isInteger(elapsedMinutes) || elapsedMinutes < 0) throw new TypeError('Invalid clock');
  const absolute = OPENING_MINUTE + elapsedMinutes;
  const dayOffset = Math.floor(absolute / MINUTES_PER_DAY);
  let year = epoch.year, ordinal = epoch.ordinal + dayOffset;
  while (ordinal > DAYS_IN_YEAR) { ordinal -= DAYS_IN_YEAR; year += 1; }
  // Cycle index: Eo 1st of 175 EC is Sunsdawn (index 0); the Cycle never restarts.
  const daysSinceConvention = (year - ATLAS_YEAR) * DAYS_IN_YEAR + (ordinal - 1);
  const cycle = ((daysSinceConvention % CYCLE_LENGTH) + CYCLE_LENGTH) % CYCLE_LENGTH;
  return { ...dateFromOrdinal(year, ordinal), era: ERA, cycle, dayOfStory: dayOffset + 1, time: timeOfDay(absolute % MINUTES_PER_DAY), saveLocal: year !== ATLAS_YEAR || dayOffset > 0 };
}
