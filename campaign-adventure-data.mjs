export const adventureLimits = {
  title: 150,
  session: 9999,
  premise: 4000,
  recap: 16000,
  detail: 6000,
  rows: 100,
  previously: 2000,
  document: 96000,
};

export const clueStatuses = ['open', 'solved', 'dropped'];

export function blankAdventure(title = '') {
  return {format: 'kalvatar-adventure', version: 1, title, session: null, premise: '', recap: '', sessions: [], npcs: [], clues: []};
}

export function publicAtlasEntry(value) {
  if (typeof value !== 'string') return '';
  return /^https:\/\/dmkafeii-art\.github\.io\/kalvatar-atlas\/#entry\/[a-z0-9-]+$/.test(value)
    ? value : '';
}

function invalid(code = 'invalid_adventure') {
  throw Object.assign(new TypeError(code), {code});
}

function text(value, max, required = false) {
  if (typeof value !== 'string' || value.length > max || (required && !value.trim())) invalid();
  return value.trim();
}

function number(value) {
  if (!Number.isInteger(value) || value < 1 || value > adventureLimits.session) invalid();
  return value;
}

function records(value, clean) {
  if (!Array.isArray(value) || value.length > adventureLimits.rows) invalid();
  return value.map(item => {
    if (!item || typeof item !== 'object' || Array.isArray(item)) invalid();
    return clean(item);
  });
}

export function normalizeAdventure(value) {
  if (!value || value.format !== 'kalvatar-adventure' || value.version !== 1) invalid();

  const title = text(value.title, adventureLimits.title, true);
  const sessions = records(value.sessions ?? [], item => ({
    number: number(item.number),
    title: text(item.title ?? '', adventureLimits.title),
    recap: text(item.recap, adventureLimits.detail, true),
  })).sort((a, b) => b.number - a.number);
  if (new Set(sessions.map(item => item.number)).size !== sessions.length) invalid('duplicate_session');

  const adventure = {
    ...blankAdventure(title),
    session: value.session == null ? null : number(value.session),
    premise: text(value.premise ?? '', adventureLimits.premise),
    recap: text(value.recap ?? '', adventureLimits.recap),
    sessions,
    npcs: records(value.npcs ?? [], item => {
      const atlasUrl = text(item.atlas_url ?? '', 300);
      if (atlasUrl && !publicAtlasEntry(atlasUrl)) invalid('invalid_atlas_url');
      return {
        name: text(item.name, adventureLimits.title, true),
        notes: text(item.notes ?? '', adventureLimits.detail),
        entry_id: text(item.entry_id ?? '', 160),
        atlas_url: atlasUrl,
      };
    }),
    clues: records(value.clues ?? [], item => {
      const status = item.status ?? 'open';
      if (!clueStatuses.includes(status)) invalid();
      return {
        title: text(item.title, adventureLimits.title, true),
        text: text(item.text, adventureLimits.detail, true),
        ...(status === 'open' ? {} : {status}),
      };
    }),
  };
  // Optional parts, stored only when used, so older adventures stay byte-for-byte the same.
  const previously = text(value.previously ?? '', adventureLimits.previously);
  if (previously) adventure.previously = previously;
  if (value.calendar != null) adventure.calendar = normalizeCalendar(value.calendar);
  if (value.language != null && !['en', 'es'].includes(value.language)) invalid();
  if (value.language === 'es') adventure.language = 'es';
  const translation = normalizeTranslation(value.translation);
  if (translation) adventure.translation = translation;
  if (JSON.stringify(adventure).length > adventureLimits.document) invalid('adventure_too_large');
  return adventure;
}

export function importAdventureText(source, current, jsonFile = false) {
  const text = source.replace(/^\uFEFF/, '').trim();
  if (!text) invalid();
  if (jsonFile || text.startsWith('{')) {
    let value;
    try {
      value = JSON.parse(text);
    } catch {
      if (jsonFile) invalid();
    }
    if (jsonFile || value?.format) return normalizeAdventure(value);
  }
  return normalizeAdventure({...current, recap: text});
}

function charterDate(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) invalid('invalid_calendar');
  const {year, month, day} = value;
  if (!Number.isInteger(year) || year < 1 || year > 9999) invalid('invalid_calendar');
  if (!Number.isInteger(month) || month < 1 || month > 11) invalid('invalid_calendar');
  if (!Number.isInteger(day) || day < 1 || day > (month === 11 ? 5 : 36)) invalid('invalid_calendar');
  return {year, month, day};
}

function normalizeCalendar(value) {
  const date = charterDate(value);
  return {...date, ciel_full: value.ciel_full == null ? null : charterDate(value.ciel_full)};
}

// The adventure in the reader's other language. Sessions match by number; NPCs and clues by position.
function normalizeTranslation(value) {
  if (value == null) return null;
  if (typeof value !== 'object' || Array.isArray(value)) invalid();
  const out = {};
  for (const [key, max] of [['title', adventureLimits.title], ['premise', adventureLimits.premise], ['recap', adventureLimits.recap], ['previously', adventureLimits.previously]]) {
    const field = text(value[key] ?? '', max);
    if (field) out[key] = field;
  }
  const sessions = records(value.sessions ?? [], item => ({number: number(item.number), title: text(item.title ?? '', adventureLimits.title), recap: text(item.recap ?? '', adventureLimits.detail)}));
  const npcs = records(value.npcs ?? [], item => ({name: text(item.name ?? '', adventureLimits.title), notes: text(item.notes ?? '', adventureLimits.detail)}));
  const clues = records(value.clues ?? [], item => ({title: text(item.title ?? '', adventureLimits.title), text: text(item.text ?? '', adventureLimits.detail)}));
  if (sessions.length) out.sessions = sessions;
  if (npcs.length) out.npcs = npcs;
  if (clues.length) out.clues = clues;
  return Object.keys(out).length ? out : null;
}

// What a reader sees in their language: the translation fills in whatever it has.
export function localizedAdventure(adventure, language) {
  if (!adventure?.translation || language === (adventure.language || 'en')) return adventure;
  const t = adventure.translation, pick = (a, b) => a || b;
  return {
    ...adventure,
    title: pick(t.title, adventure.title), premise: pick(t.premise, adventure.premise),
    recap: pick(t.recap, adventure.recap), previously: pick(t.previously, adventure.previously),
    sessions: adventure.sessions.map(item => {
      const other = t.sessions?.find(row => row.number === item.number);
      return other ? {...item, title: pick(other.title, item.title), recap: pick(other.recap, item.recap)} : item;
    }),
    npcs: adventure.npcs.map((item, i) => ({...item, name: pick(t.npcs?.[i]?.name, item.name), notes: pick(t.npcs?.[i]?.notes, item.notes)})),
    clues: adventure.clues.map((item, i) => ({...item, title: pick(t.clues?.[i]?.title, item.title), text: pick(t.clues?.[i]?.text, item.text)})),
  };
}

// The Charter calendar (calendar.json): ten months of 36 days, then five Still Days; Eo 1st, 175 EC, is a Sunsdawn.
export const charterMonths = ['Eo', 'Eliol', 'Ezra', 'Liora', 'Rhor', 'Idel', 'Veriden', 'Halvenir', 'Memnara', 'Okram'];
export const cycleDays = {
  en: ['Sunsdawn', 'Tideturn', 'Hearthday', 'Forgeday', 'Wardsday', 'Greenday', 'Graveday', 'Windsday', 'Coinsday', 'Restday'],
  es: ['Albasol', 'Vuelvemarea', 'Hogardía', 'Forjadía', 'Guardadía', 'Verdedía', 'Tumbadía', 'Vientodía', 'Monedía', 'Reposadía'],
};
const phaseNames = {
  en: ['full', 'waning gibbous', 'last quarter', 'waning crescent', 'new', 'waxing crescent', 'first quarter', 'waxing gibbous'],
  es: ['llena', 'menguante gibosa', 'cuarto menguante', 'menguante', 'nueva', 'creciente', 'cuarto creciente', 'creciente gibosa'],
};
export function charterIndex({year, month, day}) {
  return (year - 175) * 365 + (month === 11 ? 360 : (month - 1) * 36) + (day - 1);
}
export function fromCharterIndex(index) {
  const year = 175 + Math.floor(index / 365), rest = ((index % 365) + 365) % 365;
  return rest >= 360 ? {year, month: 11, day: rest - 359} : {year, month: Math.floor(rest / 36) + 1, day: rest % 36 + 1};
}
const phase = (age, period, language) => phaseNames[language][Math.round(age / period * 8) % 8];
// Valtaire's turn is the month and it comes full on the 18th; Ciel (57 days) is placed by the DM's last full Ciel.
export function charterDay(calendar, language = 'en') {
  if (!calendar) return null;
  const lang = language === 'es' ? 'es' : 'en', index = charterIndex(calendar);
  const dayOfTurn = calendar.month === 11 ? 36 + calendar.day : calendar.day;
  const cielAge = calendar.ciel_full ? ((index - charterIndex(calendar.ciel_full)) % 57 + 57) % 57 : null;
  const ordinal = n => lang === 'es' ? String(n) : n + (n % 10 === 1 && n !== 11 ? 'st' : n % 10 === 2 && n !== 12 ? 'nd' : n % 10 === 3 && n !== 13 ? 'rd' : 'th');
  const date = calendar.month === 11
    ? (lang === 'es' ? 'Día Quieto ' + calendar.day : 'Still Day ' + calendar.day)
    : (lang === 'es' ? calendar.day + ' de ' + charterMonths[calendar.month - 1] : charterMonths[calendar.month - 1] + ' ' + ordinal(calendar.day));
  return {
    weekday: cycleDays[lang][((index % 10) + 10) % 10],
    date: date + ', ' + calendar.year + ' EC',
    valtaire: phase(((dayOfTurn - 18) % 36 + 36) % 36, 36, lang),
    ciel: cielAge == null ? null : phase(cielAge, 57, lang),
  };
}
