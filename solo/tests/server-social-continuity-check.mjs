import assert from 'node:assert/strict';
import {personalDetail,socialBeat,recordSocialTurn,validateSocialContinuity,socialContext,initiativeFor,tieMood,bondMood} from '../server/lib/social-continuity.mjs';
const npc=id=>({id,name:{en:({a:'Valen',b:'Orrin',c:'Serwen'})[id]},met:true,relationship:{trust:0,respect:0,affection:0}});
let state={history:{turns:0},npcs:{a:npc('a'),b:npc('b'),c:npc('c')},location:{placeId:'port',siteId:'dock'},party:{companions:[]},health:{conditions:[]}};
validateSocialContinuity(state);
const speak=[{index:0,npc:'a'},{index:1,npc:'b'}];
const warm={type:'npc_tie',a:'a',b:'b',tone:'warm'},tense={...warm,tone:'tense'};
function turn(args={},mutate=()=>{}){
 const next=structuredClone(state);next.history.turns++;mutate(next);
 recordSocialTurn(state,next,{turn:next.history.turns,day:1,narration:'“Orrin, good to see you.” “Valen, likewise.”',present:['a','b'],beforePresent:['a','b'],afterPresent:['a','b'],...args});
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
assert.equal(tieMood(state.socialContinuity.ties[0]),'tense');
assert.equal(state.socialContinuity.ties[0].discord,true);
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

for(const line of ['Llámame Capitán','Call me Captain','Mi comida favorita es el pescado','My favorite dish is rice','Te prometo que volveré','I promise to return','Nuestra broma interna es el pulpo','Our inside joke is the squid']){
 const detail=personalDetail(line);assert.ok(detail,line);
 const scene=structuredClone(state);
 scene.npcs.a.relationship.trust=2;
 scene.npcs.a.memory=[{turn:7,text:detail.text}];
 scene.party.companions=[];
 assert.ok(socialBeat(scene,'a',['a'],5,11).includes(line));
 assert.equal(socialBeat(scene,'a',['a'],5,8),null);
 assert.equal(socialBeat(scene,'b',['b'],5,11),null);
 assert.equal(socialBeat(scene,'a',['b'],5,11),null);
 const pair=scene.socialContinuity.ties[0];delete pair.discord;pair.rapport=2;
 const warmBeat=socialBeat(scene,'a',['a','b'],5,11);
 assert.ok(warmBeat.includes('anticipate')&&!warmBeat.includes(line));
 pair.rapport=-2;
 assert.match(socialBeat(scene,'a',['a','b'],5,11),/difference of opinion/);
 scene.secretTies=[{a:'b',b:'a'}];
 assert.equal(socialBeat(scene,'a',['a','b'],5,11),null);
}
for(const line of ['¿Me gusta el arroz?','I love you','*me gusta el pan*','Me gusta el arroz (solo DM)','Call me if you need help','Dice que me gusta el arroz'])assert.equal(personalDetail(line),null,line);
