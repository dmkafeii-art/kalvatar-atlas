import {lineHolds} from '../intimate-voice.mjs';
// These are delivery hints. Count recurring narration across separate replies
// in the current scene. Only fixed labels can leave this module.
const beats = [
  ['smiles', /\b(?:smiles?|smiled|smiling|grins?|grinned|sonrie|sonrio|sonriendo|sonrisa)\b/u],
  ['nods', /\b(?:nods?|nodded|nodding|asiente|asintio|asintiendo)\b/u],
  ['held gazes', /\b(?:(?:meets?|holds?|held|met) (?:your|their|his|her) (?:eyes|gaze)|(?:sostiene|sostuvo|mantiene|mantuvo) (?:tu|la|su) mirada)\b/u],
  ['lowered voices', /\b(?:(?:lowers?|lowered) (?:his|her|their) voice|(?:baja|bajo) la voz|en voz baja)\b/u],
  ['pauses', /\b(?:for a (?:moment|beat)|for a long moment|por un momento|durante un instante|por un instante|un segundo de silencio)\b/u],
  ['comparisons', /\b(?:as if|as though|como si)\b/u]
];
function outsideSpeech(text) {
  return text.replace(/“[^”]*(?:”|$)|«[^»]*(?:»|$)|"[^"]*(?:"|$)|^[ \t]*—.*$/gmu,' ')
    .normalize('NFD').replace(/\p{M}/gu,'').toLowerCase();
}
export function proseDirection(ctx) {
  const r=ctx.resolution, d=r?.dialogue_director;
  if(!d || ctx.action?.type!=='free' || r.check || r.direction || r.signal || r.oocOnly ||
     ctx.input?.oocOnly || ctx.input?.outOfCharacter?.length ||
     !ctx.npcs?.some(n=>n.id===d.npc)) return null;
  // Conservatively omit optional advice on possible stops and pace changes.
  const line=ctx.input?.inCharacter||'';
  const kinds=lineHolds(line,{going:true});
  if(kinds.includes('refusal') || kinds.includes('pace') || /^\s*no,\s*(para|stop)\b/iu.test(line))return null;
  const personal=kinds.some(k=>['love','confidence','sorry'].includes(k));
  const recent=(Array.isArray(ctx.replies)?ctx.replies:[]).slice(-4).filter(x=>typeof x==='string' && x.trim()).map(x=>x.slice(0,600).trim());
  if(recent.length<2&&!personal)return null;
  const prose=recent.map(outsideSpeech);
  const repeated=beats.filter(([,re])=>prose.filter(s=>re.test(s)).length>=2).map(([label])=>label).slice(0,2);
  const questions=recent.length>=2&&recent.slice(-2).every(s=>/\?[\s"'”’»)*]*$/u.test(s));
  if(!repeated.length&&!questions&&!personal)return null;
  return [
    personal?'Answer plainly in their own words. Let one telling choice of words carry the emotion. Leave the player’s reaction open.':'',
    repeated.length?'Vary the recurring '+repeated.join(' and ')+(personal?'.':'. Let one established detail carry the feeling. Skip the explanation afterward.'):'',
    questions?'Let the answer stand without another closing question unless clarification or consent requires one.':''
  ].filter(Boolean).join(' ');
}
