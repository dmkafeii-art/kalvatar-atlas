import { romancePossible, youngHere } from './romance.mjs';
import { privateInterior } from './personal-places.mjs';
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
 return t.rapport>=2?'warm':t.rapport<=-2?'strained':t.rapport>0?'cordial':t.rapport<0?'tense':t.journeys?'travel':'exchange';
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
export function adjacentExchanges(s,speech,present){
 const visible=new Set(present),sorted=[...(speech||[])].filter(q=>known(s,q.npc)&&visible.has(q.npc)&&integer(q.index,0,100)).sort((a,b)=>a.index-b.index);
 const out=new Map();
 for(let i=1;i<sorted.length;i++){
  const a=sorted[i-1],b=sorted[i];
  if(b.index===a.index+1&&a.npc!==b.npc)out.set(pairKey(a.npc,b.npc),[a.npc,b.npc]);
 }
 return out;
}
export function recordSocialTurn(before,next,{turn,day,selected=null,spoken=[],present=[],beforePresent=[],afterPresent=[],proposals=[],addressed=null,questDone=false,allowTone=true,rejected=[]}){
 const visible=new Set(present),arrived=new Set(afterPresent),departed=new Set(beforePresent);
 const interacted=new Set(spoken.filter(q=>visible.has(q.npc)).map(q=>q.npc));
 if(selected?.npc&&['talk','social','quest','approach','recruit','dismiss','part'].includes(selected.kind)&&(visible.has(selected.npc)||departed.has(selected.npc)||arrived.has(selected.npc)))interacted.add(selected.npc);
 if(addressed&&visible.has(addressed))interacted.add(addressed);
 // A public gratuity can only be remembered by those present throughout.
 const effects=selected?.outcome?.effects||[], payment=effects.find(e=>e.type==='bits'&&e.why==='tip'&&e.delta<0);
 const payee=payment&&effects.find(e=>e.type==='npc_memory'&&e.text?.startsWith('Received a voluntary tip of '+(-payment.delta)+' Bits '))?.npc;
 const here=next.location;
 if(payee&&here.siteId&&here.placeId===before.location.placeId&&here.siteId===before.location.siteId&&
    !privateInterior(before)&&!privateInterior(next)&&!next.history.intimate&&
    before.purse?.bits-next.purse?.bits>=-payment.delta&&visible.has(payee)&&departed.has(payee)&&arrived.has(payee)&&
    next.npcs[payee]?.memory?.some(m=>m.turn===turn&&m.text.startsWith('Received a voluntary tip of '))){
   for(const id of visible)if(id!==payee&&known(before,id)&&known(next,id)&&departed.has(id)&&arrived.has(id)){
     bond(next,id,turn,day).sawTip={place:here.placeId,site:here.siteId,turn};
   }
 }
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
  const delta=Object.fromEntries(dims.map(k=>[k,(n.relationship?.[k]||0)-(old?.relationship?.[k]||0)]).filter(([,v])=>v!==0));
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
  if(Object.keys(delta).length)event(b,turn,'standing',delta);
 }
 // Joint travel and alternating validated spoken lines are observed togetherness, not automatic friendship.
 for(let i=0;i<travellers.length;i++)for(let j=i+1;j<travellers.length;j++) {
  const t=addTie(next,travellers[i],travellers[j],turn);t.journeys=inc(t.journeys);
 }
 const exchanges=adjacentExchanges(next,spoken,present);
 for(const [a,b] of exchanges.values()){const t=addTie(next,a,b,turn);t.exchanges=inc(t.exchanges);}
 let nudged=false;
 for(const p of proposals){
  if(!allowTone||nudged||!keys(p,['type','a','b','tone'])||p.type!=='npc_tie'||!known(next,p.a)||!known(next,p.b)||p.a===p.b||!['warm','tense'].includes(p.tone)||!exchanges.has(pairKey(p.a,p.b))){
   rejected.push({stage:'social',why:'NPC tone requires adjacent attributed dialogue between two known present NPCs'});continue;
  }
  const t=addTie(next,p.a,p.b,turn);
  if(t.lastToneDay===day){rejected.push({stage:'social',why:'NPC tie already nudged today'});continue;}
  t.rapport=clamp(t.rapport+(p.tone==='warm'?1:-1));t.lastToneDay=day;nudged=true;
 }
}
export function socialContext(s,present,focus){
 const visible=new Set(present),social=s.socialContinuity||{bonds:{},ties:[]};
 const bonds=Object.entries(social.bonds).filter(([id])=>visible.has(id)&&known(s,id)).sort(([a,x],[b,y])=>Number(b===focus)-Number(a===focus)||y.lastTurn-x.lastTurn).slice(0,3).map(([id,b])=>({id,mood:bondMood(s.npcs[id]),interactions:b.interactions,journeys:b.journeys,last:b.events.slice(-2).map(e=>e.kind)}));
 const recent=b=>b?.sawTip&&b.lastTurn<=b.sawTip.turn&&b.sawTip.place===s.location.placeId&&b.sawTip.site===s.location.siteId&&s.history.turns-b.sawTip.turn<=30;
 const witness=bonds.find(b=>b.id===focus&&recent(social.bonds[b.id]));
 if(witness&&s.history.turns>social.bonds[focus].sawTip.turn&&!privateInterior(s)&&!s.history.intimate)witness.local='Saw player tip here. May react warmly. No gossip, wealth or discount assumed.';
 const ties=social.ties.filter(t=>visible.has(t.a)&&visible.has(t.b)).sort((a,b)=>b.lastTurn-a.lastTurn).slice(0,3).map(t=>({a:t.a,b:t.b,tone:tieMood(t),journeys:t.journeys}));
 // Subtext only. Recheck preferences and cast each time, even for old notes.
 if(!s.history.intimate){
   const rules={interest:'Quiet mutual interest, not a couple. No escalation.',friends:'Private friendship.',rivals:'Private rivalry.'};
   for(const n of [...(s.history.notebook||[])].reverse()){
     if(!n.pair||n.done||n.by!=='player')continue;
     const [a,b,kind]=n.pair;
     if(![a,b].every(id=>visible.has(id)&&known(s,id)))continue;
     if(kind==='interest'&&(![a,b].every(id=>romancePossible(s,s.npcs[id]))||youngHere(s,present.map(id=>s.npcs[id]))))continue;
     const cue=kind==='interest'&&!s.preferences?.topics?.npcRomance?'No romantic initiative.':'Optional subtle gesture.';
     const other=ties.filter(t=>t.a!==a||t.b!==b);
     ties.splice(0,ties.length,{a,b,privateSubtext:rules[kind]+' Only these two know. '+cue+' Never reveal, recap or record it.'},...other.slice(0,2));
     break;
   }
 }
 return bonds.length||ties.length?{bonds,ties}:null;
}
// Existing saves have no ledger until a committed encounter, no fictional prior history is generated.
export function validateSocialContinuity(s){
 if(s.socialContinuity==null)return;
 const v=s.socialContinuity,fail=()=>{throw new TypeError('Invalid social continuity');},turn=s.history?.turns;
 if(!keys(v,['bonds','ties'])||!keys(v.bonds,Object.keys(s.npcs||{}))||Object.keys(v.bonds).length>MAX_BONDS||!Array.isArray(v.ties)||v.ties.length>MAX_TIES)fail();
 for(const [id,b] of Object.entries(v.bonds)){
  const w=b?.sawTip;
  if(w!==undefined&&(!keys(w,['place','site','turn'])||![w.place,w.site].every(x=>typeof x==='string'&&x.length>0&&x.length<=240)||!integer(w.turn,1,turn)))fail();
  if(!known(s,id)||!keys(b,['sawTip','firstTurn','lastTurn','lastDay','interactions','journeys','events'])||!integer(b.firstTurn,1,turn)||!integer(b.lastTurn,b.firstTurn,turn)||!integer(b.lastDay,1,1e7)||!integer(b.interactions,0,MAX_COUNT)||!integer(b.journeys,0,MAX_COUNT)||!Array.isArray(b.events)||b.events.length>MAX_EVENTS)fail();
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
  if(!keys(t,['a','b','firstTurn','lastTurn','exchanges','journeys','rapport','lastToneDay'])||!known(s,t.a)||!known(s,t.b)||!(t.a<t.b)||pairs.has(pairKey(t.a,t.b))||!integer(t.firstTurn,1,turn)||!integer(t.lastTurn,t.firstTurn,turn)||!integer(t.exchanges,0,MAX_COUNT)||!integer(t.journeys,0,MAX_COUNT)||!integer(t.rapport,-MAX_SCORE,MAX_SCORE)||!integer(t.lastToneDay,0,1e7)||!(t.exchanges||t.journeys))fail();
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
