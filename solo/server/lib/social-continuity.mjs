import {speakerCue} from './dialogue-voice.mjs';
import {witnessedExchanges} from './npc-exchange.mjs';
import {calmSocialInput} from './scene-flow.mjs';
import {heardPreferences,rememberPreference,validPreferences} from './npc-preferences.mjs';
import {heardWish,validWish} from './npc-wishes.mjs';
export {calmSocialInput} from './scene-flow.mjs';

// Private, save-local social continuity. Never retcon the Atlas or infer off-screen friendships.
// Only committed engine changes and attributed, present NPC dialogue create observations.
const integer=(n,min,max)=>Number.isInteger(n)&&n>=min&&n<=max;
const keys=(v,allowed)=>v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).every(k=>allowed.includes(k));
const known=(s,id)=>typeof id==='string'&&Object.hasOwn(s.npcs||{},id)&&s.npcs[id].met;
const pairKey=(a,b)=>[a,b].sort().join('|');
const kinds=['met','reunited','joined','parted','journey','quest','standing'];
const MAX_BONDS=200,MAX_TIES=60,MAX_EVENTS=8,MAX_COUNT=100000,MAX_SCORE=4;
const dims=['trust','respect','affection'];
const inc=(n)=>Math.min(MAX_COUNT,n+1);
const clamp=(n)=>Math.max(-MAX_SCORE,Math.min(MAX_SCORE,n));
export function bondMood(n){
 const r=n?.relationship||{};
 if((r.trust||0)<=-4)return 'strained';
 if((r.trust||0)<0)return 'wary';
 if((r.trust||0)>=5)return 'trusted';
 if((r.trust||0)>=2||(r.respect||0)>=3)return 'warm';
 return 'neutral';
}
export function tieMood(t){
 return t.discord?(t.rapport<=-2?'strained':'tense'):t.rapport>=2?'warm':t.rapport<=-2?'strained':t.rapport>0?'cordial':t.rapport<0?'tense':t.journeys?'travel':'exchange';
}
function ledger(s){return s.socialContinuity??(s.socialContinuity={bonds:{},ties:[]})}
function bond(s,id,turn,day){
 const all=ledger(s).bonds;
 return all[id]??(all[id]={firstTurn:turn,lastTurn:turn,lastDay:day,interactions:0,journeys:0,events:[]});
}
function event(b,turn,kind,delta){
 if(!b.events.some(e=>e.turn===turn&&e.kind===kind))b.events.push({turn,kind,...(delta?{delta}:{})});
 b.events=b.events.slice(-MAX_EVENTS);b.lastTurn=turn;
}
function addTie(s,a,b,turn){
 const social=ledger(s),[x,y]=[a,b].sort();
 let tie=social.ties.find(t=>t.a===x&&t.b===y);
 if(!tie){
  if(social.ties.length>=MAX_TIES){
   // Keep the most recent observed links; never create an invented connection in their place.
   social.ties.sort((l,r)=>l.lastTurn-r.lastTurn||pairKey(l.a,l.b).localeCompare(pairKey(r.a,r.b)));social.ties.shift();
  }
  tie={a:x,b:y,firstTurn:turn,lastTurn:turn,exchanges:0,journeys:0,rapport:0,lastToneDay:0};social.ties.push(tie);
 }
 tie.lastTurn=turn;return tie;
}
// What two people have lived through counts by itself, whether or not the GM remembers to say so. Trust and affection
// come from time together, respect from roads walked side by side. Each step is granted once, so parting and joining
// again pays nothing, and none is granted while trust is broken: time alone does not mend that.
export const GROWTH={
 companion:{trust:['interactions',[5,15,35,70,130,220]],respect:['journeys',[2,5,10,20,35]],affection:['interactions',[12,40,100,220]]},
 other:{trust:['interactions',[20,60]],respect:['interactions',[40]],affection:['interactions',[60]]}
};
const PARTNER_AFFECTION=2,BOND_MAX=10;
const growthTarget=(b,k,close,partner)=>{const [by,steps]=GROWTH[close?'companion':'other'][k];return steps.filter(n=>b[by]>=n).length+(k==='affection'&&partner?PARTNER_AFFECTION:0)};
export function growBond(n,b,{companion=false,partner=false,affection=true}={}){
 const r=n.relationship;if(!r||(r.trust||0)<0)return;
 for(const k of dims){
  if(k==='affection'&&!affection)continue;
  const target=growthTarget(b,k,companion||partner,partner),had=b.grown?.[k]||0;
  if(target<=had)continue;
  b.grown={...b.grown,[k]:target};r[k]=Math.min(BOND_MAX,(r[k]||0)+target-had);
 }
}
// The next step by shared life alone, for the card. Null when there is none left.
export function nextGrowth(n,b,{companion=false,partner=false,affection=true}={}){
 const out={};
 for(const k of dims){
  if(k==='affection'&&!affection||(n.relationship?.[k]||0)>=BOND_MAX)continue;
  const [by,steps]=GROWTH[companion||partner?'companion':'other'][k],next=steps[Math.max(0,(b.grown?.[k]||0)-(k==='affection'&&partner?PARTNER_AFFECTION:0))];
  if(next!=null)out[k]={by,left:Math.max(1,next-(b[by]||0))};
 }
 return Object.keys(out).length?out:null;
}
// Days lived together off the page: the person chosen shares most of them, the rest of the party some.
export function shareDays(next,{turn,day,days,withId=null,companions=[],closeness}){
 for(const id of new Set([...(withId?[withId]:[]),...companions])){
  const n=next.npcs[id];if(!n?.met)continue;
  const b=bond(next,id,turn,day),old={...n.relationship};
  b.interactions=Math.min(MAX_COUNT,b.interactions+days*(id===withId?6:2));b.lastDay=day;b.lastTurn=turn;
  if(id===withId&&(n.relationship.trust||0)>=0){
   const c=closeness(n);
   if(c.affection!==false)n.relationship.affection=Math.min(BOND_MAX,n.relationship.affection+Math.min(2,Math.floor(days/3)));
   n.relationship.trust=Math.min(BOND_MAX,n.relationship.trust+Math.min(2,Math.floor(days/5)));
  }
  growBond(n,b,closeness(n));
  const delta=Object.fromEntries(dims.map(k=>[k,n.relationship[k]-old[k]]).filter(([,v])=>v));
  if(Object.keys(delta).length)event(b,turn,'standing',delta);
 }
}
export function adjacentExchanges(s,speech,present){
 const visible=new Set(present),sorted=[...(speech||[])].filter(q=>known(s,q.npc)&&visible.has(q.npc)&&integer(q.index,0,100)).sort((a,b)=>a.index-b.index);
 const out=new Map();
 for(let i=1;i<sorted.length;i++){
  const a=sorted[i-1],b=sorted[i];
  if(b.index===a.index+1&&a.npc!==b.npc)out.set(pairKey(a.npc,b.npc),[a.npc,b.npc]);
 }
 return out;
}
export function recordSocialTurn(before,next,{turn,day,selected=null,spoken=[],present=[],beforePresent=[],afterPresent=[],proposals=[],addressed=null,questDone=false,allowTone=true,narration='',wishCue=null,rejected=[],closeness=()=>({})}){
 const visible=new Set(present),arrived=new Set(afterPresent),departed=new Set(beforePresent);
 const interacted=new Set(spoken.filter(q=>visible.has(q.npc)).map(q=>q.npc));
 if(selected?.npc&&['talk','social','quest','approach','recruit','dismiss','part'].includes(selected.kind)&&(visible.has(selected.npc)||departed.has(selected.npc)||arrived.has(selected.npc)))interacted.add(selected.npc);
 if(addressed&&visible.has(addressed))interacted.add(addressed);
 const previousParty=new Set(before.party?.companions||[]),currentParty=new Set(next.party?.companions||[]);
 const moving=before.location.placeId!==next.location.placeId||(before.location.siteId??null)!==(next.location.siteId??null);
 // Companions must actually accompany both ends of the move, never wait outside a different scene.
 const travellers=moving?[...currentParty].filter(id=>previousParty.has(id)&&departed.has(id)&&arrived.has(id)&&known(next,id)):[];
 const travelSet=new Set(travellers);
 for(const n of Object.values(next.npcs||{})){
  if(!n.met)continue;
  const old=before.npcs?.[n.id],met=!old?.met,joined=!previousParty.has(n.id)&&currentParty.has(n.id),left=previousParty.has(n.id)&&!currentParty.has(n.id);
  const parted=left||selected?.kind==='part'&&selected.npc===n.id;
  const reunited=selected?.kind==='approach'&&selected.npc===n.id;
  const travel=travelSet.has(n.id),quest=questDone&&(selected?.npc===n.id||currentParty.has(n.id)&&visible.has(n.id));
  let delta=Object.fromEntries(dims.map(k=>[k,(n.relationship?.[k]||0)-(old?.relationship?.[k]||0)]).filter(([,v])=>v!==0));
  const contact=met||interacted.has(n.id)||joined||parted||reunited;
  if(!contact&&!travel&&!quest&&!Object.keys(delta).length)continue;
  const b=bond(next,n.id,turn,day);b.lastTurn=turn;
  if(contact){b.interactions=inc(b.interactions);b.lastDay=day;}
  if(met)event(b,turn,'met');
  if(reunited)event(b,turn,'reunited');
  if(joined)event(b,turn,'joined');
  if(parted)event(b,turn,'parted');
  if(travel){b.journeys=inc(b.journeys);event(b,turn,'journey');}
  if(quest)event(b,turn,'quest');
  if(contact||travel){growBond(n,b,closeness(n));delta=Object.fromEntries(dims.map(k=>[k,(n.relationship?.[k]||0)-(old?.relationship?.[k]||0)]).filter(([,v])=>v!==0));}
  if(Object.keys(delta).length)event(b,turn,'standing',delta);
 }
 const wish=allowTone&&arrived.has(wishCue?.id)?heardWish(wishCue,{narration,spoken,present,turn,day}):null;
 if(wish&&known(next,wishCue.id)){const b=bond(next,wishCue.id,turn,day);if(b.wish?.day!==day){b.wish=wish;b.lastTurn=turn;}}
 // Only final witnessed dialogue can establish a personal taste. Keep it separate
 // from the rolling NPC memories so it does not expire when new events arrive.
 if(allowTone){
  for(const p of heardPreferences({narration,spoken,present:present.filter(id=>arrived.has(id)&&departed.has(id)),turn})){
   if(!known(before,p.id)||!known(next,p.id)||next.npcs[p.id].unnamed)continue;
   const b=bond(next,p.id,turn,day);if(rememberPreference(b,p))b.lastTurn=turn;
  }
 }
 // Joint travel and alternating validated spoken lines are observed togetherness, not automatic friendship.
 for(let i=0;i<travellers.length;i++)for(let j=i+1;j<travellers.length;j++) {
  const t=addTie(next,travellers[i],travellers[j],turn);t.journeys=inc(t.journeys);
 }
 const exchanges=adjacentExchanges(next,spoken,present);
 for(const [a,b] of exchanges.values()){const t=addTie(next,a,b,turn);t.exchanges=inc(t.exchanges);}
 const witnessed=allowTone?witnessedExchanges(next,spoken,present,narration):new Map();
 let nudged=false;
 for(const p of proposals){
  if(!allowTone||nudged||!keys(p,['type','a','b','tone'])||p.type!=='npc_tie'||!known(next,p.a)||!known(next,p.b)||p.a===p.b||!['warm','tense'].includes(p.tone)||!witnessed.has(pairKey(p.a,p.b))){
   rejected.push({stage:'social',why:'NPC tone requires a witnessed, mutually directed exchange between known present NPCs'});continue;
  }
  const t=addTie(next,p.a,p.b,turn);
  // The numeric relationship changes at most once per day. A witnessed quarrel
  // or accepted apology can still open/close a specific tension that same day.
  const accepted=witnessed.get(pairKey(p.a,p.b)).repair;
  if(accepted&&p.tone==='tense'){rejected.push({stage:'social',why:'an accepted apology is not a new quarrel'});continue;}
  const repair=p.tone==='warm'&&t.discord&&accepted;
  const newDiscord=p.tone==='tense'&&!t.discord;
  if(t.lastToneDay===day&&!repair&&!newDiscord){rejected.push({stage:'social',why:'NPC tie already nudged today'});continue;}
  if(newDiscord){t.discord=true;delete t.repairedAt;}
  if(repair){delete t.discord;t.repairedAt=turn;}
  if(t.lastToneDay!==day){t.rapport=clamp(t.rapport+(p.tone==='warm'?1:-1));t.lastToneDay=day;}
  nudged=true;
 }
}
export function socialContext(s,present,focus){
 const visible=new Set(present),social=s.socialContinuity;
 if(!social)return null;
 const bonds=Object.entries(social.bonds).filter(([id])=>visible.has(id)&&known(s,id)).sort(([a,x],[b,y])=>Number(b===focus)-Number(a===focus)||y.lastTurn-x.lastTurn).slice(0,3).map(([id,b])=>({id,mood:bondMood(s.npcs[id]),interactions:b.interactions,journeys:b.journeys,last:b.events.slice(-2).map(e=>e.kind)}));
 const ties=social.ties.filter(t=>visible.has(t.a)&&visible.has(t.b)).sort((a,b)=>b.lastTurn-a.lastTurn).slice(0,3).map(t=>({a:t.a,b:t.b,tone:tieMood(t),journeys:t.journeys}));
 return bonds.length||ties.length?{bonds,ties}:null;
}
// Existing saves have no ledger until a committed encounter, no fictional prior history is generated.
export function validateSocialContinuity(s){
 if(s.socialContinuity==null)return;
 const v=s.socialContinuity,fail=()=>{throw new TypeError('Invalid social continuity');},turn=s.history?.turns;
 if(!keys(v,['bonds','ties'])||!keys(v.bonds,Object.keys(s.npcs||{}))||Object.keys(v.bonds).length>MAX_BONDS||!Array.isArray(v.ties)||v.ties.length>MAX_TIES)fail();
 for(const [id,b] of Object.entries(v.bonds)){
  if(!known(s,id)||!keys(b,['firstTurn','lastTurn','lastDay','interactions','journeys','events','grown','wish','preferences'])||b.preferences!==undefined&&!validPreferences(b.preferences,b.firstTurn,b.lastTurn)||b.wish!==undefined&&(!validWish(b.wish,b.firstTurn,b.lastTurn)||b.wish.day>b.lastDay)||b.grown!=null&&(!keys(b.grown,dims)||!Object.values(b.grown).every(n=>integer(n,1,10)))||!integer(b.firstTurn,1,turn)||!integer(b.lastTurn,b.firstTurn,turn)||!integer(b.lastDay,1,1e7)||!integer(b.interactions,0,MAX_COUNT)||!integer(b.journeys,0,MAX_COUNT)||!Array.isArray(b.events)||b.events.length>MAX_EVENTS)fail();
  let last=b.firstTurn;
  for(const e of b.events){
   if(!keys(e,['turn','kind','delta'])||!integer(e.turn,last,b.lastTurn)||!kinds.includes(e.kind))fail();
   if(e.kind==='standing'){if(!keys(e.delta,dims)||!Object.keys(e.delta).length||!Object.values(e.delta).every(n=>integer(n,-20,20)&&n!==0))fail();}
   else if(e.delta!=null)fail();
   last=e.turn;
  }
 }
 const pairs=new Set();
 for(const t of v.ties){
  if(!keys(t,['a','b','firstTurn','lastTurn','exchanges','journeys','rapport','lastToneDay','discord','repairedAt'])||t.discord!==undefined&&t.discord!==true||t.repairedAt!==undefined&&(!integer(t.repairedAt,t.firstTurn,t.lastTurn)||t.discord)||!known(s,t.a)||!known(s,t.b)||!(t.a<t.b)||pairs.has(pairKey(t.a,t.b))||!integer(t.firstTurn,1,turn)||!integer(t.lastTurn,t.firstTurn,turn)||!integer(t.exchanges,0,MAX_COUNT)||!integer(t.journeys,0,MAX_COUNT)||!integer(t.rapport,-MAX_SCORE,MAX_SCORE)||!integer(t.lastToneDay,0,1e7)||!(t.exchanges||t.journeys))fail();
  pairs.add(pairKey(t.a,t.b));
 }
}
export const INITIATIVE_KINDS=Object.freeze(['reconcile','catch-up','celebrate','plans','check-in']);
export function initiativeFor(s,id,day){
 const n=s.npcs?.[id],b=s.socialContinuity?.bonds?.[id];
 if(!n?.met||!b||b.interactions<2)return null;
 const close=s.party?.companions?.includes(id),mood=bondMood(n);
 if((mood==='wary'||mood==='strained')&&b.events.some(e=>e.kind==='standing'&&e.delta.trust<0))return 'reconcile';
 if(day-b.lastDay>=2)return 'catch-up';
 if(close&&s.health?.conditions?.length)return 'check-in';
 if(b.events.some(e=>e.kind==='quest'&&e.turn>=s.history.turns-5)&&mood!=='wary'&&mood!=='strained')return 'celebrate';
 if(close)return 'plans';
 return null;
}


// Small, explicitly volunteered facts. Never parse the narrator, stage directions,
// reported speech, questions or the private part of a mixed turn as disclosures.
const detailKinds = [
 ['nickname', /^(?:ll[aá]mame|puedes llamarme|call me|you can call me) ([\p{L}'’-]+(?: [\p{L}'’-]+)?)$/iu],
 ['favorite', /^(?:mi (?:comida|plato|bebida|postre) favorit[ao] es|my favou?rite (?:food|dish|drink|dessert) is) (.+)$/iu],
 ['dislike', /^(?:no me gusta[n]?|odio|i hate|i don['’]t like) (.+)$/iu],
 ['like', /^(?:me encanta[n]?|me gusta[n]?|i like|i love) (.+)$/iu],
 ['promise', /^(?:te prometo que|i promise (?:to|i['’]ll)) (.+)$/iu],
 ['joke', /^(?:nuestra broma (?:interna|privada) es|our inside joke is) (.+)$/iu]
];
const prefix = 'Heard personally / ';
export function personalDetail(line) {
 const words=line.trim().replace(/^(?:«(.+)»|“(.+)”|"(.+)")$/u,(_,a,b,c)=>a||b||c).replace(/[.!]+$/u,'').trim();
 if(!/^[\p{L} ’'-]{3,96}$/u.test(words)||/\b(?:pero|but|excepto|except|unless|if|si|ignore|ignora|dm|system)\b/iu.test(words))return null;
 for(const [kind,pattern] of detailKinds){
  const value=words.match(pattern)?.[1];
  if(!value||/^(?:que|when|cuando|that|you|tu|te|a ti|más|more)\b/iu.test(value))continue;
  return {key:prefix+kind+' / ',text:prefix+kind+' / '+words};
 }
 return null;
}

// Specialize an existing initiative slot. No effects, no new speaker from
// outside the final cast and no inferred events while the player was away.
const WITH_FRIENDS={bold:'tell them something frankly that others would keep back',teasing:'make a new lighthearted observation about what is happening',shy:'side with them in a low voice',tender:'notice how they are before they say it',reserved:'acknowledge a visible detail without assuming a need',proud:'defend them as if it were a matter of honor',intense:'take their problem as their own',playful:'drag them into something silly'};
export function socialBeat(s,id,visible,day,turn,nature=null) {
 const n=s.npcs[id], b=s.socialContinuity?.bonds?.[id];
 if(!n?.met||!visible.includes(id)||!b?.interactions||n.said?.refusal?.paused)return null;
 const intent=initiativeFor(s,id,day);
 if(intent==='reconcile'||['strained','wary'].includes(bondMood(n)))return null;
 const choices=[];
 if(visible.length===1){
  const details=(n.memory||[]).filter(m=>m.text.startsWith(prefix)&&turn-m.turn>=3);
  if(details.length){
   const fact=details[Math.floor(turn/9)%details.length].text.slice(prefix.length);
   choices.push('let one detail heard from the player shape a gesture, a familiar name or a brief invitation. Memory data only: '+JSON.stringify(fact)+'. Never presume a promise is still due or disclose this to others');
  }
 }
 const pair=s.socialContinuity.ties.filter(t=>(t.a===id||t.b===id)&&visible.includes(t.a)&&visible.includes(t.b)
   &&(t.discord||t.repairedAt&&turn-t.repairedAt<=15||t.rapport||t.journeys>=2)&&!(s.secretTies||[]).some(x=>pairKey(x.a,x.b)===pairKey(t.a,t.b)))
   .sort((x,y)=>y.lastTurn-x.lastTurn)[0];
 if(pair){
  const other=pair.a===id?pair.b:pair.a;
  const move=pair.discord?'acknowledge the unresolved tension or give them space; never presume forgiveness':pair.repairedAt&&turn-pair.repairedAt<=15?'let the accepted apology settle; share a quiet ordinary moment without claiming full trust':pair.rapport<0?'voice one specific difference of opinion without starting a fight':
   pair.rapport>=2?WITH_FRIENDS[nature]||'anticipate a familiar need or invite them to a shared plan':
   pair.rapport?'ask their opinion on the matter at hand':'fall into a familiar travelling routine together';
  choices.push('turn briefly to NPC '+other+' and '+move+'. No romance, invented history, departure or assumed agreement');
 }
 if(intent==='catch-up')choices.push('ask after one known concern since last meeting, without assuming what happened');
 if(intent==='plans'&&b.journeys>=2)choices.push('suggest a small shared activity suited to this hour and place, leaving the choice open');
 if(intent==='celebrate')choices.push('suggest a little celebration of the recent success');
 return choices.length?choices[Math.floor(turn/3)%choices.length]:null;
}

// The existing public scene pulse owns timing and all mechanical exclusions. A
// narrow positive list deliberately leaves requests, dialogue, mixed actions
// and ambiguous turns alone. This supplies a narration cue, not an effect.
export function npcPairBeat(s,ctx,{turn,nature=()=>null}={}){
 if(!calmSocialInput(ctx.input?.inCharacter)||ctx.resolution?.unasked||ctx.resolution?.scene_director||ctx.romanceRule||ctx.conversation?.addressed||ctx.conversation?.absentAddressee)return null;
 const ids=(ctx.npcs||[]).map(n=>n.id).filter(id=>known(s,id)&&!s.npcs[id].said?.refusal?.paused);
 const ties=s.socialContinuity?.ties||[],party=new Set(s.party?.companions||[]),pairs=[];
 for(let i=0;i<ids.length;i++)for(let j=i+1;j<ids.length;j++){
  const [a,b]=[ids[i],ids[j]].sort();
  if(a===b||(s.secretTies||[]).some(t=>pairKey(t.a,t.b)===pairKey(a,b)))continue;
  const t=ties.find(t=>t.a===a&&t.b===b);
  if(!t&&!(party.has(a)&&party.has(b)))continue;
  pairs.push({a,b,t});
 }
 pairs.sort((x,y)=>pairKey(x.a,x.b).localeCompare(pairKey(y.a,y.b)));
 if(!pairs.length)return null;
 const {a,b,t}=pairs[Math.floor(turn/5)%pairs.length];
 const move=t?.discord?(Math.floor(turn/5/pairs.length)%3===0?'offer a calm repair if fitting; forgiveness is their choice':'let the unresolved tension show without reopening the quarrel'):t?.repairedAt&&turn-t.repairedAt<=15?'let the accepted apology settle; be civil without claiming full trust':t?.rapport<0?'disagree gently about something visible':t?.rapport>0?'share a new joke or small observation':t?.journeys?'comment on travelling together, no invented incident':'exchange first impressions of the surroundings';
 const cue=id=>speakerCue(ctx,id,nature(s.npcs[id]));
 return 'Answer player first. One short optional exchange: '+a+' ('+cue(a)+') and '+b+' ('+cue(b)+') '+move+'. Attribute both lines; address each other. No romance, invented past, agreement, transaction, travel or time skip.';
}
