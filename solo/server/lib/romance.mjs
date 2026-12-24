// Romance between adults: who it is possible with, what the save remembers of it, and how the GM is asked
// to tell it. Never explicit, never decided by dice, never for anyone who is not clearly an adult.
import { normalizeNarrative } from '../../character.mjs';

export const BOND_STAGES = Object.freeze(['interest', 'together', 'ended']);
export const PRIVATE_MINUTES = 60;
// Accents go, ñ stays: "niña" must not turn into another word.
const fold = s => String(s || '').normalize('NFD').replace(/[\u0300-\u0302\u0304-\u036f]|(?<!n)\u0303/giu, '').normalize('NFC').toLowerCase();
const both = v => typeof v === 'string' ? v : [v?.en, v?.es].filter(Boolean).join(' | ');

// A role is a short label, so one word is enough. Notes tell a life ("we met as children"), so there only a
// present age or a plain statement counts. When in doubt about a present age, the answer is no.
const YOUNG_ROLE = /(?<!\p{L})(?:child|kid|boy|girl|teen(?:ager|aged)?|minor(?=\s*(?:[,.;|]|$))|infant|toddler|schoolboy|schoolgirl|niñ[oa]|chic[oa] joven|chiquill[oa]|muchachit[oa]|adolescente|menor de edad|bebe|colegial[a]?|crio|cria|mocos[oa])(?!\p{L})/u;
const YOUNG_NOTE = /(?<!\p{L})(?:is|es|sigue siendo|still)(?: just| only| solo| apenas| todavia| aun)?(?: an?| una?)?(?: \p{L}+)? (?:child|kid|teen(?:ager)?|minor|schoolgirl|schoolboy|niñ[oa]|adolescente|menor de edad)(?!\p{L})|(?<!\p{L})(?:underage|menor de edad|teenage)(?!\p{L})/u;
const AGES = [
  /(?<!\p{L})(?:tiene|cumplio|acaba de cumplir|edad(?: de)?:?|age:?|aged|turned|is|she's|he's|they're|es de|esta por cumplir)(?: just| only| solo| apenas| ahora)? (\d{1,2})(?!\d)(?! ?(?:%|(?:years?|años?) (?:of|de) (?!edad|age)|(?:years|años) (?:my|mayor|older|younger|menor|con|with|in|en)))(?=\s*(?:years? old(?!\p{L})|años?|[.,;)]|$))/gu,
  /(?<!\p{L}|\d)(\d{1,2})[- ]years?[- ]old(?!\p{L})/gu,
  /(?<!hace )(?<!\d)(\d{1,2}) años de edad/gu,
];
const AGE_WORDS = /(?<!\p{L})(?:tiene|cumplio|es de|edad(?: de)?:?|age:?|aged|turned|is|she's|he's|they're)(?: just| only| apenas| solo)? (?:ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|diez|once|doce|trece|catorce|quince|dieciseis|diecisiete)(?=\s*(?:years? old(?!\p{L})|años?(?! (?:de (?!edad)|mayor|menor|con|en))|[.,;)]|$))/u;
export function readsYoung(role, notes = '') {
  const r = fold(role), n = fold(notes);
  if (YOUNG_ROLE.test(r) || YOUNG_NOTE.test(n) || AGE_WORDS.test(n)) return true;
  if ([...r.matchAll(/(?<!\d)(\d{1,2})(?:[- ]years?| años)/gu)].some(m => Number(m[1]) < 18)) return true;
  return AGES.some(re => [...n.matchAll(re)].some(m => Number(m[1]) < 18 && !/(?:when|cuando|was|were|since|desde que|at)[^.;]{0,24}$/u.test(n.slice(0, m.index))));
}

const contactOf = (state, id) => (state.personalContacts || []).find(c => c.id === id);
// Whether this person could ever be a romance in this save. Being possible is not being willing.
export function romanceLocked(state, n) {
  if (!n?.saveLocal) return true;
  const c = contactOf(state, n.id);
  if (c?.kind === 'family') return true;
  return readsYoung(both(n.role), [c?.role, c?.notes, c?.lead, ...(n.memory || []).map(m => m.text)].filter(Boolean).join(' . '));
}
export function romancePossible(state, n) {
  const p = normalizeNarrative(state.preferences);
  const c = state.character || {};
  if (readsYoung('', [c.bio, c.appearance].filter(Boolean).join(' . '))) return false;
  return p.romance !== 'off' && p.adultCharacter === true && Boolean(n?.met) && n.status !== 'gone' && !romanceLocked(state, n);
}
export function bondOf(state, n) {
  if (!romancePossible(state, n)) return null;
  if (n.bond) return n.bond;
  return contactOf(state, n.id)?.kind === 'partner' ? { stage: 'together', since: null, moments: 0 } : null;
}

export function setBond(state, n, stage, day) {
  const had = bondOf(state, n);
  if (!BOND_STAGES.includes(stage) || had?.stage === stage || (stage === 'interest' && had?.stage === 'together') || (stage === 'ended' && !had)) return false;
  n.bond = { ...(had || { moments: 0 }), stage, since: day };
  return true;
}
// The person a private moment is with: whoever answered or was being spoken to, never a guess among a crowd.
export function privatePartner(state, present, ids) {
  const p = normalizeNarrative(state.preferences);
  if (p.romance !== 'private') return null;
  const id = ids.find(Boolean), n = id && present.find(x => x.id === id);
  return n && romancePossible(state, n) && bondOf(state, n)?.stage !== 'ended' ? n : null;
}
export function recordPrivate(state, n, day) {
  const b = bondOf(state, n) || { stage: 'interest', since: day, moments: 0 };
  n.bond = { ...b, moments: Math.min(999, b.moments + 1), lastDay: day };
}

export function bondContext(state, n, day) {
  const b = bondOf(state, n);
  if (!b) return null;
  const ago = b.lastDay == null ? null : day - b.lastDay;
  return { stage: b.stage, ...(b.since != null ? { sinceDay: b.since } : {}), ...(ago != null && ago >= 0 ? { lastPrivateMoment: ago === 0 ? 'today' : ago === 1 ? 'yesterday' : ago + ' days ago' } : {}) };
}

const CUE = /(?<!\p{L})(?:kiss\p{L}*|bes(?:o|os|a|ar|arte|arla|arlo|ame|amos)|embrac\p{L}*|hug\p{L}*|abraz\p{L}*|caress\p{L}*|caric\p{L}*|flirt\p{L}*|coquet\p{L}*|te amo|te quiero|i love you|in love|enamorad\p{L}*|my love|mi amor|cariño|darling|dear|dance with|bail(?:a|ar|amos|emos|ando)\p{L}*|her hand|his hand|their hand|(?:su|tu) mano|la mano|her waist|his waist|cintura|be with you|estar contigo|pareja|novi[oa]|girlfriend|boyfriend|partner|cita|date|mejilla|cheek|labios|lips)(?!\p{L})/u;
export function romanceRule(state, focus, text, day, alone = false) {
  if (!focus || !romancePossible(state, focus)) return null;
  const p = normalizeNarrative(state.preferences), b = bondOf(state, focus);
  const recent = b?.lastDay != null && day - b.lastDay <= 1 && day >= b.lastDay;
  if (!CUE.test(fold(text)) && !(b && b.stage !== 'ended' && (alone || recent))) return null;
  return [
    'This person has wants, moods and a past with the player: ' + (p.topics.npcRomance || b?.stage === 'together' ? 'they may begin, tease, hesitate or decline.' : 'they answer interest in their own way, and may decline.') + ' Show it in one specific gesture, not a list of praise. One beat, then leave the answer to the player.',
    p.romance === 'private'
      ? 'Once both, clear-headed, have plainly agreed and are somewhere private, close on a small image and use interlude. aftermath: 2–4 sentences of later closeness made of their own details (a joke, a confidence, a plan), never the act. In public, look for privacy first.'
      : 'Tenderness and a kiss at most; the scene ends there.',
    ...(recent ? ['Their last private moment is fresh: it shows in small ways between them. Do not retell it or let others know.'] : []),
    'If in this reply both plainly say what they are to each other: {"type":"bond","npc":id,"stage":"interest"|"together"|"ended"}. Never assume it.',
  ].join(' ');
}

export function validateBond(n, fail) {
  const b = n.bond;
  if (b == null) return;
  const day = v => v == null || Number.isInteger(v) && v >= 1 && v <= 1e7;
  if (typeof b !== 'object' || !n.saveLocal || !BOND_STAGES.includes(b.stage) || !day(b.since) || !day(b.lastDay) || !Number.isInteger(b.moments) || b.moments < 0 || b.moments > 999 || Object.keys(b).some(k => !['stage', 'since', 'moments', 'lastDay'].includes(k))) fail('npc bond');
}
