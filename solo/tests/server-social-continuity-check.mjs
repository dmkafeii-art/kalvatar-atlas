import assert from 'node:assert/strict';
import {recordSocialTurn,validateSocialContinuity,socialContext,initiativeFor,tieMood,bondMood} from '../server/lib/social-continuity.mjs';
const npc=id=>({id,met:true,relationship:{trust:0,respect:0,affection:0}});
let state={history:{turns:0},npcs:{a:npc('a'),b:npc('b'),c:npc('c')},location:{placeId:'port',siteId:'dock'},party:{companions:[]},health:{conditions:[]}};
validateSocialContinuity(state);
const speak=[{index:0,npc:'a'},{index:1,npc:'b'}];
const warm={type:'npc_tie',a:'a',b:'b',tone:'warm'},tense={...warm,tone:'tense'};
function turn(args={},mutate=()=>{}){
 const next=structuredClone(state);next.history.turns++;mutate(next);
 recordSocialTurn(state,next,{turn:next.history.turns,day:1,present:['a','b'],beforePresent:['a','b'],afterPresent:['a','b'],...args});
 validateSocialContinuity(next);state=next;return next;
}
turn();assert.equal(state.socialContinuity,undefined,'co-presence alone creates no relations');
turn({spoken:speak,proposals:[warm,warm]});
assert.equal(state.socialContinuity.ties[0].rapport,1);
assert.equal(state.socialContinuity.ties[0].exchanges,1);
assert.equal(state.socialContinuity.bonds.a.interactions,1);
turn({spoken:speak,proposals:[warm]});assert.equal(state.socialContinuity.ties[0].rapport,1);
turn({day:2,spoken:speak,proposals:[{...warm,b:'c'},tense]});
assert.equal(state.socialContinuity.ties[0].rapport,0);
assert.equal(tieMood(state.socialContinuity.ties[0]),'exchange');
turn({day:3,spoken:[{index:0,npc:'a'},{index:2,npc:'b'}],proposals:[warm]});
assert.equal(state.socialContinuity.ties[0].rapport,0);
assert.equal(state.socialContinuity.ties[0].exchanges,3);
assert.equal(socialContext(state,['a'],'a').ties.length,0);
assert.equal(initiativeFor(state,'a',5),'catch-up');
turn({day:5,spoken:[{index:0,npc:'a'}]},s=>{s.npcs.a.relationship.trust=-2;s.party.companions=['a','b']});
assert.equal(bondMood(state.npcs.a),'wary');assert.equal(initiativeFor(state,'a',5),'reconcile');
assert.equal(state.socialContinuity.bonds.a.events.at(-1).delta.trust,-2);
turn({day:5},s=>{s.location.siteId='inn'});
assert.equal(state.socialContinuity.bonds.a.journeys,1);assert.equal(state.socialContinuity.ties[0].journeys,1);
turn({day:5,afterPresent:['a']},s=>{s.location.siteId='room'});
assert.equal(state.socialContinuity.bonds.a.journeys,2);assert.equal(state.socialContinuity.bonds.b.journeys,1);
assert.equal(state.socialContinuity.ties[0].journeys,1);
const bad=structuredClone(state);bad.socialContinuity.ties[0].rapport=99;assert.throws(()=>validateSocialContinuity(bad));
const unknown=structuredClone(state);unknown.socialContinuity.ties[0].b='ghost';assert.throws(()=>validateSocialContinuity(unknown));
console.log('social continuity: witnessed ties, cooldown, shared travel, standing, initiatives and validation passed');

{
 const base={history:{turns:2},npcs:{a:npc('a'),b:npc('b'),c:npc('c')},location:{placeId:'port',siteId:'dock'},party:{companions:[]},purse:{bits:50}};
 const effects=[{type:'bits',delta:-5,why:'tip'},{type:'npc_memory',npc:'a',text:'Received a voluntary tip of 5 Bits (turn 3).'}];
 const pay=(bits,inside=false)=>{
  const next=structuredClone(base);
  next.history.turns=3;next.purse.bits=bits;next.npcs.a.memory=[{turn:3,text:effects[1].text}];
  if(inside)next.personalPlaces=[{inside:true}];
  recordSocialTurn(base,next,{turn:3,day:1,selected:{outcome:{effects}},present:['a','b','c'],beforePresent:['a','b'],afterPresent:['a','b','c']});
  validateSocialContinuity(next);
  return next;
 };
 assert(!pay(50).socialContinuity?.bonds.b?.sawTip);
 assert(!pay(45,true).socialContinuity?.bonds.b?.sawTip);
 const tipped=pay(45);
 assert(tipped.socialContinuity.bonds.b.sawTip);
 assert(!tipped.socialContinuity.bonds.c);
 tipped.history.turns++;
 const remembers=()=>socialContext(tipped,['b'],'b').bonds[0].local;
 assert(remembers());tipped.location.siteId='elsewhere';assert(!remembers());
 tipped.location.siteId='dock';tipped.history.turns+=31;assert(!remembers());
}
