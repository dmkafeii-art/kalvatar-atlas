export const adventureLimits = {
  title: 150,
  session: 9999,
  premise: 4000,
  recap: 16000,
  detail: 6000,
  rows: 100,
  document: 72000,
};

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
    clues: records(value.clues ?? [], item => ({
      title: text(item.title, adventureLimits.title, true),
      text: text(item.text, adventureLimits.detail, true),
    })),
  };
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
