import {lineHolds} from './intimate-voice.mjs';

// A cue is a chance to speak, never evidence of what anyone said in return.
const topics = {
  confidence: 'Offer a little of their own vulnerability or quiet company. Keep the confidence private.',
  sorry: 'Say what would matter to them now. Assume neither a lingering quarrel nor forgiveness.',
  love: 'Share a wish of their own for ordinary time together. No assumed reciprocity or commitment.'
};
export function personalInitiative(ctx, person, {day, alone, partner, quiet, mood}) {
  const r=ctx.resolution, id=person?.id, said=person?.said;
  if(!said || !alone || !partner || quiet || said.refusal?.paused ||
     ctx.preferences?.romance!=='private' || ctx.action?.type!=='free' ||
     !r?.unasked || r.dialogue_director?.npc!==id || ctx.npcs?.length!==1 || ctx.npcs[0].id!==id ||
     r.check || r.signal || r.direction || r.onward || r.oocOnly || r.scene_director ||
     ctx.input?.outOfCharacter?.length || ctx.input?.oocOnly) return null;
  const line=ctx.input?.inCharacter?.trim();
  if(!line || /[?¿]/u.test(line) || lineHolds(line,{going:true}).length) return null;
  const keys=Object.keys(topics).filter(k=>said[k]).sort((a,b)=>said[b].last-said[a].last);
  const key=keys[0], last=said[key]?.last;
  // Days have no finer order. Never guess between two topics or cycle back
  // through older ones after using the most recent opportunity.
  if(!key || said[key].offered || last>=day || day-last>3 ||
     said[keys[1]]?.last===last || said.refusal?.last>=last) return null;
  const cautious=mood==='strained'||mood==='wary';
  const wish=cautious?'Name one personal need without pressure or blame.':topics[key];
  return {id,key,last,rule:'Answer first. Optional if relevant. '+wish+' Follow their motive. No invented history, escalation or effects.'};
}
export function noteOpportunity(n, cue) {
  if(n?.id!==cue?.id || !cue || n.said?.[cue.key]?.last!==cue.last)return;
  n.said={...n.said,[cue.key]:{...n.said[cue.key],offered:true}};
}
