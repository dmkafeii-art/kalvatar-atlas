// The GM's notebook: promises, plans, clues, people and facts of this save that must outlive the last few turns.
// The GM writes in it after a turn, the player reads and corrects it in the Journal, and it stays in this save only.
// It is narrative memory: it never holds money, items, places or anything else the engine owns.
import { romancePossible } from './romance.mjs';
import { fold } from './continuity.mjs';

export const NOTE_KINDS = Object.freeze(['promise', 'plan', 'clue', 'person', 'place', 'fact']);
export const NOTEBOOK_LIMITS = Object.freeze({ total: 80, player: 40, text: 220, perTurn: 2 });
const KEPT = ['promise', 'plan'];
const STOP = new Set('that this there where when with from have your they them their want would could should does what about tell talk remember please again people then been were into some very just like will said says para como cuando donde entonces este esta estos estas sobre quiero puedes podria deberia recuerda recuerdas recordar habla hablo hablar dijo dice tiene tenia porque antes despues gracias quien algo algun alguna todo toda todos nada ella ellos usted nosotros digo pregunto miro bien aqui ahora'.split(' '));
// Word beginnings, so "promised", "promise" and "prometí", "prometiste" find each other.
export const stem = w => w.length >= 8 ? w.slice(0, 6) : w.length > 4 ? w.replace(/(?:es|s)$/u, '') : w;
export const recallWords = text => new Set((fold(text).match(/[\p{L}\p{N}]{4,}/gu) || []).filter(w => !STOP.has(w)).map(stem));
const overlap = (a, b) => { const small = Math.min(a.size, b.size); return small ? [...a].filter(w => b.has(w)).length / small : 0; };
const clean = text => String(text ?? '').replace(/[\u0000-\u001f\u007f]+/gu, ' ').replace(/\s+/gu, ' ').trim();

// Only the player can set a private pair. Keep its IDs out of generic recall.
const pairKinds=['interest','friends','rivals'];
const validPair=p=>Array.isArray(p)&&p.length===3&&pairKinds.includes(p[2])&&p.slice(0,2).every(id=>typeof id==='string'&&id.length>0&&id.length<=160)&&p[0]<p[1];
export function setPrivatePair(state,pair,day){
  if(!Array.isArray(pair)||pair.length!==3)refuse('invalid_note');
  const [a,b]=pair.slice(0,2).sort(),kind=pair[2],link=[a,b,kind];
  if(!validPair(link)||![a,b].every(id=>Object.hasOwn(state.npcs,id)&&state.npcs[id].met&&state.npcs[id].status!=='gone'&&(kind!=='interest'||romancePossible(state,state.npcs[id]))))refuse('invalid_note');
  return addNote(state,{kind:'person',text:'Private NPC link',by:'player',day},link);
}

export function validNotebook(list, turns) {
  if (list == null) return true;
  return Array.isArray(list) && list.length <= NOTEBOOK_LIMITS.total && new Set(list.map(n => n?.id)).size === list.length && list.every(n =>
    n && typeof n === 'object' && Number.isInteger(n.id) && n.id > 0 && n.id < 1e7 && NOTE_KINDS.includes(n.kind) && typeof n.text === 'string' && n.text.trim() && n.text.length <= NOTEBOOK_LIMITS.text
    && (n.pair===undefined||n.by==='player'&&n.kind==='person'&&validPair(n.pair)) && ['gm', 'player'].includes(n.by) && Number.isInteger(n.turn) && n.turn >= 0 && n.turn <= turns && Number.isInteger(n.day) && n.day >= 0 && (n.done === undefined || n.done === true));
}
const refuse = code => { throw Object.assign(new TypeError('Note refused: ' + code), { code }); };

// Returns the entry, or null when the notebook already says it.
export function addNote(state, { kind = 'fact', text, by, day },pair=null) {
  const line = clean(text);
  if (!line || line.length > NOTEBOOK_LIMITS.text || !NOTE_KINDS.includes(kind)) refuse('invalid_note');
  let list = [...(state.history.notebook || [])];
  const nextId=Math.max(0,...list.map(n=>n.id))+1;
  if(pair)list=list.filter(n=>n.pair?.[0]!==pair[0]||n.pair[1]!==pair[1]);
  const words = recallWords(line), same = !pair&&list.filter(n=>!n.pair).find(n => fold(n.text) === fold(line) || !n.done && words.size >= 3 && overlap(words, recallWords(n.text)) >= 0.8);
  if (same) {
    // The player's own wording wins over what the GM had written about the same thing.
    if (by === 'player' && same.by === 'gm') { state.history.notebook = list.map(n => n === same ? { ...n, text: line, by } : n); return { ...same, text: line, by }; }
    return null;
  }
  if (by === 'player' && list.filter(n => n.by === 'player').length >= NOTEBOOK_LIMITS.player) refuse('notebook_full');
  while (list.length >= NOTEBOOK_LIMITS.total) {
    const out = list.find(n => n.done) || list.find(n => n.by === 'gm' && !KEPT.includes(n.kind)) || list.find(n => n.by === 'gm') || list[0];
    list = list.filter(n => n !== out);
  }
  const note = { id: nextId, ...(pair?{pair}:{}), turn: state.history.turns, day, kind, text: line, by };
  state.history.notebook = [...list, note];
  return note;
}
export function closeNote(state, id, done = true) {
  const list = state.history.notebook || [];
  if (!list.some(n => n.id === id)) return false;
  state.history.notebook = list.map(n => { if (n.id !== id) return n; const { done: _, ...rest } = n; return done ? { ...rest, done: true } : rest; });
  return true;
}
export function removeNote(state, id) {
  const list = state.history.notebook || [], left = list.filter(n => n.id !== id);
  if (left.length === list.length) return false;
  if (left.length) state.history.notebook = left; else delete state.history.notebook;
  return true;
}
// What the GM asked to write down after telling a turn.
export function takeNotes(state, proposals, { day, soften = x => x }) {
  const rejected = []; let used = 0;
  for (const p of proposals) {
    if (++used > NOTEBOOK_LIMITS.perTurn) { rejected.push({ proposal: p, why: 'too many notes' }); continue; }
    if (p.closes != null && ((state.history.notebook||[]).some(n=>n.id===p.closes&&n.pair) || !closeNote(state, p.closes))) rejected.push({ proposal: p, why: 'no such note' });
    if (p.text == null) continue;
    try { addNote(state, { kind: NOTE_KINDS.includes(p.kind) ? p.kind : 'fact', text: soften(clean(p.text)).slice(0, NOTEBOOK_LIMITS.text), by: 'gm', day }); }
    catch { rejected.push({ proposal: p, why: 'note invalid' }); }
  }
  return rejected;
}
// "(recuerda que Tomás es alérgico al marisco)", "OOC: don't forget that…": the player dictates a note.
export function dictatedNote(asides) {
  for (const raw of asides || []) {
    const m = String(raw).trim().match(/^(?:(?:flare|dm|gm|por favor|porfa|please|oye|hey)[,:]? +)*(?:recuerda|acu[eé]rdate(?: de)?|no (?:te )?olvides|anota|apunta|remember|don['’]t forget|do not forget|note|write down)(?: que| that|:) +(.{4,})$/isu);
    if (m && !/\?\s*$/u.test(m[1])) { const line = clean(m[1]); return line.length > NOTEBOOK_LIMITS.text ? line.slice(0, NOTEBOOK_LIMITS.text - 1) + '…' : line; }
  }
  return null;
}
// Promises and plans still open and what the player dictated come first, then what this turn is about, then the newest.
export function notesFor(state, text, max = 14) {
  const list = (state.history.notebook || []).filter(n=>!n.pair), query = recallWords(text);
  const score = n => { const near = [...recallWords(n.text)].filter(w => query.has(w)).length; return n.done && !near ? -1 : near * 6 + (n.done ? 0 : (KEPT.includes(n.kind) ? 3 : 0) + (n.by === 'player' ? 4 : 0)); };
  return list.map((n, i) => ({ n, i, s: score(n) })).filter(x => x.s >= 0).sort((a, b) => b.s - a.s || b.i - a.i).slice(0, max)
    .map(({ n }) => ({ id: n.id, kind: n.kind, day: n.day, text: n.text, ...(n.by === 'player' ? { by: 'player' } : {}), ...(n.done ? { done: true } : {}) }));
}
// Older recap lines ("[12] …") that this turn is about.
export function oldRecaps(summary, text, max = 4) {
  const query = recallWords(text);
  if (!query.size) return [];
  return String(summary || '').split(/ (?=\[\d+\] )/u).filter(l => /^\[\d+\] /u.test(l)).map((l, i) => ({ l, i, s: [...recallWords(l)].filter(w => query.has(w)).length }))
    .filter(x => x.s).sort((a, b) => b.s - a.s || b.i - a.i).slice(0, max).sort((a, b) => a.i - b.i).map(x => x.l);
}
// An NPC's own memories: business goes before what was lived with the player.
const BUSINESS = /^(?:Received |The player (?:paid|bought me|gave me|bought)|El jugador me compr|Sent word|Talked with|Went out with)/u;
export function trimMemories(list, max) {
  while (list.length > max) { const i = list.slice(0, -1).findIndex(m => BUSINESS.test(m.text)); list.splice(i < 0 ? 0 : i, 1); }
}
