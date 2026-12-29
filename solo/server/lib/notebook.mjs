// The GM's notebook: promises, plans, clues, people and facts of this save that must outlive the last few turns.
// The GM writes in it after a turn, the player reads and corrects it in the Journal, and it stays in this save only.
// It is narrative memory: it never holds money, items, places or anything else the engine owns.
import { fold } from './continuity.mjs';

export const NOTE_KINDS = Object.freeze(['promise', 'plan', 'clue', 'person', 'place', 'fact']);
export const NOTEBOOK_LIMITS = Object.freeze({ total: 160, player: 100, text: 220, perTurn: 2 });
const KEPT = ['promise', 'plan'];
// A personal promise belongs to the two people who exchanged it. Existing notes
// remain unscoped. No relationship, debt, quest or inventory is changed by a note.
const validPersonal = n => n.personal === undefined ? n.dueDay === undefined :
  n.kind === 'promise' && n.personal && typeof n.personal === 'object' &&
  Object.keys(n.personal).length === 2 && typeof n.personal.npc === 'string' &&
  /^[a-zA-Z0-9:_-]{1,120}$/u.test(n.personal.npc) && ['player','npc'].includes(n.personal.from) &&
  (n.dueDay === undefined || Number.isInteger(n.dueDay) && n.dueDay === n.day + 1);
const sameScope = (a,b) => !a && !b || a && b && a.npc === b.npc && a.from === b.from;
const STOP = new Set('that this there where when with from have your they them their want would could should does what about tell talk remember please again people then been were into some very just like will said says para como cuando donde entonces este esta estos estas sobre quiero puedes podria deberia recuerda recuerdas recordar habla hablo hablar dijo dice tiene tenia porque antes despues gracias quien algo algun alguna todo toda todos nada ella ellos usted nosotros digo pregunto miro bien aqui ahora'.split(' '));
// Word beginnings, so "promised", "promise" and "prometí", "prometiste" find each other.
export const stem = w => w.length >= 8 ? w.slice(0, 6) : w.length > 4 ? w.replace(/(?:es|s)$/u, '') : w;
export const recallWords = text => new Set((fold(text).match(/[\p{L}\p{N}]{4,}/gu) || []).filter(w => !STOP.has(w)).map(stem));
const overlap = (a, b) => { const small = Math.min(a.size, b.size); return small ? [...a].filter(w => b.has(w)).length / small : 0; };
const clean = text => String(text ?? '').replace(/[\u0000-\u001f\u007f]+/gu, ' ').replace(/\s+/gu, ' ').trim();

export function validNotebook(list, turns) {
  if (list == null) return true;
  return Array.isArray(list) && list.length <= NOTEBOOK_LIMITS.total && new Set(list.map(n => n?.id)).size === list.length && list.every(n =>
    n && typeof n === 'object' && Number.isInteger(n.id) && n.id > 0 && n.id < 1e7 && NOTE_KINDS.includes(n.kind) && typeof n.text === 'string' && n.text.trim() && n.text.length <= NOTEBOOK_LIMITS.text
    && ['gm', 'player'].includes(n.by) && Number.isInteger(n.turn) && n.turn >= 0 && n.turn <= turns && Number.isInteger(n.day) && n.day >= 0 && (n.done === undefined || n.done === true) && validPersonal(n));
}
const refuse = code => { throw Object.assign(new TypeError('Note refused: ' + code), { code }); };

// Returns the entry, or null when the notebook already says it.
export function addNote(state, { kind = 'fact', text, by, day, personal, dueDay }) {
  const line = clean(text);
  if (!line || line.length > NOTEBOOK_LIMITS.text || !NOTE_KINDS.includes(kind)) refuse('invalid_note');
  if (!validPersonal({kind,day,personal,dueDay}) || personal && !Object.hasOwn(state.npcs || {},personal.npc)) refuse('invalid_note');
  let list = [...(state.history.notebook || [])];
  const words = recallWords(line), same = list.find(n => sameScope(n.personal, personal) && (personal ? !n.done && fold(n.text) === fold(line) : fold(n.text) === fold(line) || !n.done && words.size >= 3 && overlap(words, recallWords(n.text)) >= 0.8));
  if (same) {
    // The player's own wording wins over what the GM had written about the same thing.
    if (by === 'player' && same.by === 'gm') { state.history.notebook = list.map(n => n === same ? { ...n, text: line, by } : n); return { ...same, text: line, by }; }
    // What the player says now replaces what they said before about the same thing.
    if (by === 'player' && same.by === 'player' && fold(same.text) !== fold(line)) { state.history.notebook = list.map(n => n === same ? { ...n, text: line } : n); return { ...same, text: line }; }
    return null;
  }
  if (by === 'player' && list.filter(n => n.by === 'player').length >= NOTEBOOK_LIMITS.player) refuse('notebook_full');
  while (list.length >= NOTEBOOK_LIMITS.total) {
    const out = list.find(n => n.done) || list.find(n => n.by === 'gm' && !KEPT.includes(n.kind)) || list.find(n => n.by === 'gm') || list[0];
    list = list.filter(n => n !== out);
  }
  const note = { id: Math.max(0, ...list.map(n => n.id)) + 1, turn: state.history.turns, day, kind, text: line, by, ...(personal ? {personal} : {}), ...(dueDay !== undefined ? {dueDay} : {}) };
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
    if (p.closes != null) {
      // Free-form prose cannot certify that a personal commitment was fulfilled.
      if (state.history.notebook?.some(n => n.id === p.closes && n.personal)) rejected.push({ proposal: p, why: 'personal promise needs owner confirmation' });
      else if (!closeNote(state, p.closes)) rejected.push({ proposal: p, why: 'no such note' });
    }
    if (p.text == null) continue;
    // Avoid an unscoped duplicate of a promise captured from actual words this turn.
    if(p.kind==='promise'&&state.history.notebook?.some(n=>n.personal&&n.turn===state.history.turns))continue;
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
export function notesFor(state, text, max = 14, {listener = null, day = 0} = {}) {
  const list = state.history.notebook || [], query = recallWords(text);
  const score = n => { const near = [...recallWords(n.text)].filter(w => query.has(w)).length; return n.done && !near ? -1 : near * 6 + (n.done ? 0 : (KEPT.includes(n.kind) ? 3 : 0) + (n.by === 'player' ? 4 : 0)); };
  return list.filter(n => !n.personal || n.personal.npc === listener)
    .map((n, i) => ({ n, i, s: score(n) + (!n.done && n.personal ? 12 + (n.dueDay !== undefined && n.dueDay <= day ? 4 : 0) : 0) })).filter(x => x.s >= 0).sort((a, b) => b.s - a.s || b.i - a.i).slice(0, max)
    .map(({ n }) => ({ id: n.id, kind: n.kind, day: n.day, text: n.text, ...(n.by === 'player' ? { by: 'player' } : {}), ...(n.done ? { done: true } : {}), ...(n.personal ? {personal:n.personal} : {}),
      ...(n.dueDay !== undefined ? {dueDay:n.dueDay} : {}) }));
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

// Deliberately narrow: explicit first-person, non-conditional ordinary-life
// promises only. A request, intention, reported line or bargain is not one.
// Tomorrow is the only date inferred, relative to the committed story clock.
export function personalPromise(raw, name='') {
  const unquote = x => x.trim().replace(/^(?:«([^»]+)»|“([^”]+)”|"([^"]+)")$/u,(_,a,b,c)=>a||b||c).trim();
  let line=unquote(String(raw || ''));
  const direct=line.match(/^([^,]+),\s*(.+)$/u);
  if(direct&&name&&[fold(name),fold(name).split(' ')[0]].includes(fold(direct[1])))line=unquote(direct[2]);
  line=line.replace(/[.!]+$/u,'').trim();
  if(line.length>140 || !/^[\p{L}][\p{L} ’'\-]+$/u.test(line))return null;
  const f=fold(line);
  if(/\b(?:if|unless|but|maybe|perhaps|not|never|no|nunca|jamas|si|pero|quizas|quiza|tal vez|cuando|when|until|hasta|pay|money|coins?|bits?|anchors?|olas?|mareas?|anclas?|orsales?|pagar|pagare|comprar|comprare|cobrar|cobro|sex|sexo|cama|bed|marry|casar|casarme|casarnos|ignore|ignora|system|sistema)\b/u.test(f))return null;
  const en=/^i promise (?:(?:you )?that )?(?:to |i(?:'ll|’ll| will) )(?:return|come back|visit|meet|help|bring|write|send|train|practice|practise|wait|accompany|look for|listen|keep in touch)\b/u;
  const es=/^te prometo (?:que )?(?:volvere|regresare|visitare|ire a verte|te visitare|te ayudare|ayudarte|ayudare|traere|te traere|escribire|te escribire|enviare|te enviare|entrenare|practicare|esperare|te esperare|acompanare|te acompanare|buscare|escuchare)\b/u;
  if(!en.test(f)&&!es.test(f))return null;
  return {line,tomorrow:/\b(?:tomorrow|manana)$/u.test(f)&&!/\b(?:la|esta|una) manana$/u.test(f)};
}
// The engine supplies only a real listener and committed, attributed speech.
// For NPC promises the entire actual encounter must be one-on-one, since
// speech attribution identifies the speaker, not the intended recipient.
export function rememberPersonalPromises(state,{listener,alone,playerLine,narration,speech,day,language,name,soften=x=>x}) {
  if(!listener||!Object.hasOwn(state.npcs||{},listener)||!state.npcs[listener].met)return [];
  const kept=[];
  const remember=(from,raw)=>{
    const p=personalPromise(raw,from==='player'?name:''); if(!p)return;
    const label=language==='es'?(from==='player'?'Promesa tuya a '+name:'Promesa de '+name+' a ti'):(from==='player'?'Your promise to '+name:name+'’s promise to you');
    const text=soften(label+': '+p.line);
    try {
      const note=addNote(state,{kind:'promise',text,by:'gm',day,personal:{npc:listener,from},...(p.tomorrow?{dueDay:day+1}:{})});
      if(note)kept.push(note);
    } catch {} // Bounded notebook; never lose a game turn over a note.
  };
  remember('player',playerLine);
  if(alone){
    const quotes=[...String(narration||'').matchAll(/"[^"\r\n]+"|“[^”\r\n]+”|«[^»\r\n]+»/gu)];
    for(const q of (speech||[]).filter(q=>q.npc===listener)){
      if(quotes[q.index]&&personalPromise(quotes[q.index][0])){remember('npc',quotes[q.index][0]);break;}
    }
  }
  return kept;
}
