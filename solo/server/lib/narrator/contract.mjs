import { approvedIntroduction } from '../npc-names.mjs';
import { correctionDraft } from '../inventory-corrections.mjs';
// The narrator contract. Any narrator (the mock, or a model behind the provider adapter) returns plain JSON
// that this module checks before the engine reads it. A proposal is advice: the engine decides.
//
// interpret(ctx) → { "affordance": "<an id from ctx.affordances>" | null,
//                    "intent": "<what the player is trying to do, one line>",
//                    "check": null | { "skill", "dc", "mode", "stakes", "reason" } }
// narrate(ctx)   → { "narration": "<text in ctx.language>",
//                    "speaker": "<id of an NPC in ctx.npcs>" | null,
//                    "choices": [ { "id": "<an id from ctx.affordances>", "label": "<short>" } ],
//                    "proposals": [ soft effects, see engine.mjs SOFT_EFFECTS ],
//                    "summary": "<one line for the turn history>" }
export const LIMITS = Object.freeze({ intent: 200, reason: 160, narration: 2400, label: 90, summary: 200, choices: 6, proposals: 8 });

// Control characters out (newlines and tabs stay); the interface still renders everything as text.
export const cleanText = (s, max) => String(s).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F‪-‮⁦-⁩]/g, '').trim().slice(0, max);
const isObj = v => v && typeof v === 'object' && !Array.isArray(v);

export function validateInterpretation(obj, ctx) {
  const errors = [];
  if (!isObj(obj)) return { ok: false, value: null, errors: ['not an object'] };
  for (const k of Object.keys(obj)) if (!['affordance', 'intent', 'check', 'deal'].includes(k)) errors.push('unknown field ' + k.slice(0, 40));
  const value = { affordance: null, intent: '', check: null };
  if (obj.affordance != null) {
    if (typeof obj.affordance === 'string' && ctx.affordances.some(a => a.id === obj.affordance)) value.affordance = obj.affordance;
    else errors.push('affordance not offered');
  }
  // A reading of the wish, never a price or a payment: the engine sets both.
  if (value.affordance === 'deal:propose') {
    const d = obj.deal;
    if (isObj(d) && Number.isInteger(d.days) && d.days >= 1 && d.days <= 60) value.deal = { days: d.days, meals: [...new Set(Array.isArray(d.meals) ? d.meals.filter(m => ['breakfast', 'lunch', 'dinner'].includes(m)) : [])], companions: d.companions === true };
    else errors.push('stay without a valid number of days');
  }
  if (obj.intent != null) value.intent = typeof obj.intent === 'string' ? cleanText(obj.intent, LIMITS.intent) : '';
  if (obj.check != null) {
    const c = obj.check, a = ctx.allowed;
    const mode = c?.mode ?? 'normal', stakes = c?.stakes ?? 'none';
    if (isObj(c) && a.skills.includes(c.skill) && a.dcs.includes(c.dc) && a.modes.includes(mode) && a.stakes.includes(stakes)) {
      const reason=typeof c.reason==='string'?cleanText(c.reason,LIMITS.reason):'';
      // Non-normal modes need an explained fictional circumstance. The narrator assesses the scene;
      // an unexplained bonus or penalty cannot silently change the odds.
      if(mode!=='normal'&&!reason)errors.push('check mode needs a concrete reason; using normal');
      value.check = { skill: c.skill, dc: c.dc, mode:mode!=='normal'&&!reason?'normal':mode, stakes, reason };
    } else errors.push('check outside the rules');
  }
  return { ok: true, value, errors };
}

export function validateNarration(obj, ctx) {
  const errors = [];
  if (!isObj(obj)) return { ok: false, value: null, errors: ['not an object'] };
  if (typeof obj.narration !== 'string' || !obj.narration.trim()) return { ok: false, value: null, errors: ['missing narration'] };
  for (const k of Object.keys(obj)) if (!['narration', 'speaker', 'choices', 'proposals', 'summary', 'interlude', 'aftermath', 'speech', 'inventoryCorrection', 'newNpc', 'aside'].includes(k)) errors.push('unknown field ' + k.slice(0, 40));
  const value = { narration: cleanText(obj.narration, LIMITS.narration), speaker: null, choices: [], proposals: [], summary: '' };
  if (obj.narration.length > LIMITS.narration) errors.push('narration truncated');
  if (obj.newNpc != null) {
    const intro=approvedIntroduction(obj.newNpc,ctx,value.narration);
    if(intro)value.newNpc=intro;
    else errors.push('unapproved new NPC identity');
  }
  const present=id=>ctx.npcs.some(n=>n.id===id)||value.newNpc?.id===id;
  if (obj.speaker != null) {
    if (typeof obj.speaker === 'string' && present(obj.speaker)) value.speaker = obj.speaker;
    else errors.push('speaker not present');
  }
  // Optional attribution: index into complete quoted spans, in reading order (including labels).
  // Never expose strangers' identities or attribute table talk to an NPC.
  if (obj.speech != null) {
    const quotes = [...value.narration.matchAll(/"[^"\r\n]+"|“[^”\r\n]+”|«[^»\r\n]+»/gu)];
    value.speech = [];
    if (Array.isArray(obj.speech) && !ctx.resolution?.oocOnly && !ctx.input?.oocOnly) {
      const seen = new Set(), duplicates = new Set();
      for (const item of obj.speech.slice(0, 12)) {
        if (!isObj(item) || !Number.isInteger(item.index) || item.index < 0 || item.index >= quotes.length || typeof item.npc !== 'string' || !present(item.npc)) { errors.push('invalid speech attribution'); continue; }
        if (seen.has(item.index)) { duplicates.add(item.index); errors.push('duplicate speech attribution'); continue; }
        seen.add(item.index); value.speech.push({ index: item.index, npc: item.npc });
      }
      value.speech = value.speech.filter(item => !duplicates.has(item.index));
    } else if (!Array.isArray(obj.speech)) errors.push('speech is not a list');
  }
  if (Array.isArray(obj.choices)) {
    for (const c of obj.choices.slice(0, LIMITS.choices)) {
      if (isObj(c) && typeof c.id === 'string' && typeof c.label === 'string' && c.label.trim()) value.choices.push({ id: c.id.slice(0, 120), label: cleanText(c.label, LIMITS.label) });
      else errors.push('invalid choice');
    }
  } else if (obj.choices != null) errors.push('choices is not a list');
  if (Array.isArray(obj.proposals)) {
    if (obj.proposals.length > LIMITS.proposals) errors.push('too many proposals');
    value.proposals = obj.proposals.slice(0, LIMITS.proposals).filter(isObj);
  } else if (obj.proposals != null) errors.push('proposals is not a list');
  // A presentation cue, not a game effect. Only permitted by the active Session Zero settings.
  if(obj.interlude === 'privacy' && ctx.preferences?.romance === 'private' &&
     ctx.preferences?.adultPlayer === true && ctx.preferences?.adultCharacter === true &&
     typeof obj.aftermath === 'string' && obj.aftermath.trim()){
    value.interlude='privacy';value.aftermath=cleanText(obj.aftermath,800);
  } else if(obj.interlude != null) errors.push('private interlude not allowed');
  if(obj.inventoryCorrection!=null){
    const draft=ctx.inventoryCorrectionRequest&&ctx.resolution?.oocOnly?correctionDraft(obj.inventoryCorrection):null;
    if(draft)value.inventoryCorrection=draft;
    else errors.push('inventory correction is not an authorized OOC draft');
  }
  if (typeof obj.summary === 'string') value.summary = cleanText(obj.summary, LIMITS.summary);
  return { ok: true, value, errors };
}

// Models sometimes wrap JSON in prose or code fences: take the first balanced object, nothing else.
export function extractJSON(text) {
  if (typeof text !== 'string') return null;
  const start = text.indexOf('{');
  if (start < 0) return null;
  let depth = 0, inString = false, escaped = false;
  for (let i = start; i < text.length; i++) {
    const ch = text[i];
    if (inString) { if (escaped) escaped = false; else if (ch === '\\') escaped = true; else if (ch === '"') inString = false; continue; }
    if (ch === '"') inString = true;
    else if (ch === '{') depth++;
    else if (ch === '}' && --depth === 0) { try { return JSON.parse(text.slice(start, i + 1)); } catch { return null; } }
  }
  return null;
}
