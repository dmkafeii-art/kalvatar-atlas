import {publicAtlasEntry} from './campaign-adventure-data.mjs?v=2';

export const sessionFormat = 'kalvatar-session';
export const sessionLimits = {number: 9999, title: 150, recap: 16000, notes: 12000, detail: 4000, cards: 80, steps: 40, document: 130000};
export const cardKinds = ['clue', 'npc', 'place', 'map'];

export function invalidSession(code = 'invalid_session') {
  throw Object.assign(new TypeError(code), {code});
}

function object(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) invalidSession();
  return value;
}

function text(value, max, required = false) {
  if (typeof value !== 'string' || value.length > max || (required && !value.trim())) invalidSession();
  return value.trim();
}

export function sessionNumber(value) {
  if (!Number.isInteger(value) || value < 1 || value > sessionLimits.number) invalidSession();
  return value;
}

export function normalizeSessionDetails(input) {
  const value = object(input);
  const date = text(value.date ?? '', 10);
  if (date) {
    const stamp = new Date(date + 'T00:00:00Z');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(stamp.valueOf()) || stamp.toISOString().slice(0,10) !== date) invalidSession();
  }
  return {
    title: text(value.title ?? '', sessionLimits.title),
    date,
    recap: text(value.recap ?? '', sessionLimits.recap),
    preparation: text(value.preparation ?? '', sessionLimits.notes),
  };
}

export function normalizeSessionPlan(input = {}) {
  const value = object(input);
  const steps = value.steps ?? [];
  if (!Array.isArray(steps) || steps.length > sessionLimits.steps) invalidSession('session_too_large');
  return {
    title: text(value.title ?? '', sessionLimits.title),
    intro: text(value.intro ?? '', sessionLimits.notes),
    steps: steps.map(step => {
      const item = object(step);
      if (item.done !== undefined && typeof item.done !== 'boolean') invalidSession();
      return {
        title: text(item.title, sessionLimits.title, true),
        text: text(item.text ?? '', sessionLimits.detail),
        done: item.done ?? false,
      };
    }),
  };
}

export function hasSessionPlan(plan) {
  return Boolean(plan?.title || plan?.intro || plan?.steps?.length);
}

export function normalizeSessionCard(input) {
  const value = object(input);
  const {kind} = value;
  if (!cardKinds.includes(kind)) invalidSession();
  const atlas_url = text(value.atlas_url ?? '', 300);
  const image_id = text(value.image_id ?? '', 100);
  if (atlas_url && !publicAtlasEntry(atlas_url)) invalidSession('invalid_session_atlas_url');
  if (image_id && !/^file_[a-f0-9]{32}$/.test(image_id)) invalidSession('invalid_session_image');
  return {
    kind, title: text(value.title, sessionLimits.title, true),
    text: text(value.text ?? '', sessionLimits.detail),
    preparation: text(value.preparation ?? '', sessionLimits.detail),
    entry_id: text(value.entry_id ?? '', 160),
    atlas_url, image_id,
  };
}

export function checkSessionSize(draft) {
  if (draft.cards.length > sessionLimits.cards || JSON.stringify(draft).length > sessionLimits.document) {
    invalidSession('session_too_large');
  }
}

export function normalizeSessionPackage(input) {
  const value = object(input);
  if (value.format !== sessionFormat || value.version !== 1) invalidSession();
  const cards = value.cards ?? [];
  if (!Array.isArray(cards) || cards.length > sessionLimits.cards) invalidSession('session_too_large');
  const result = {
    format: sessionFormat, version: 1,
    number: sessionNumber(value.number),
    ...normalizeSessionDetails(value),
    cards: cards.map(normalizeSessionCard),
  };
  const plan = normalizeSessionPlan(value.plan);
  if (hasSessionPlan(plan)) result.plan = plan;
  checkSessionSize(result);
  return result;
}

export function parseSessionPackage(source) {
  if (source.length > sessionLimits.document) invalidSession('session_too_large');
  let value;
  try {
    value = JSON.parse(source.replace(/^\uFEFF/, ''));
  } catch {
    invalidSession();
  }
  return normalizeSessionPackage(value);
}

export function publicSessionDetails(draft, stamp) {
  const {title,date,recap} = draft;
  return {title,date,recap,published_at:stamp};
}

export function revealedSessionCard(card, stamp) {
  const {id,kind,title,text,entry_id,atlas_url,image_id} = card;
  return {id,kind,title,text,entry_id,atlas_url,image_id,revealed_at:stamp};
}

export function publicSessionCard({id,kind,title,text,entry_id,atlas_url,revealed_at}) {
  return {id,kind,title,text,entry_id,atlas_url,revealed_at};
}

export function sessionCardKey(card) {
  return card.kind+'|'+card.title.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/\s+/g,' ').trim();
}
