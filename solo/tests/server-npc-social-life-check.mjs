import {engine,CHARACTER,makeCounter} from './server-helpers.mjs';
import {registerPerson} from '../server/lib/continuity.mjs';
import {npcPairBeat,calmSocialInput} from '../server/lib/social-continuity.mjs';
import {voiceDirection,speakerCue} from '../server/lib/dialogue-voice.mjs';
import {sceneKey} from '../server/lib/scene-flow.mjs';
import {buildPrompt,BUDGET} from '../server/lib/narrator/prompt.mjs';
import {epochAt} from '../server/lib/calendar.mjs';
import {diceRoller} from '../server/lib/rng.mjs';
const E=engine(),counter=makeCounter(),ok=counter.assert;
const sample={npcs:{a:{id:'a',met:true},b:{id:'b',met:true},c:{id:'c',met:true}},party:{companions:['a','b','c']}};
const ctx={npcs:Object.values(sample.npcs),input:{inCharacter:'I listen.'},resolution:{},conversation:{}};
const pair=(s=sample,c=ctx,turn=5)=>npcPairBeat(s,c,{turn,nature:()=> 'reserved'});
ok(speakerCue(ctx,'a','reserved')!==speakerCue(ctx,'b','reserved'),'same nature, distinct delivery');
ok(voiceDirection(ctx,'a','reserved')!==voiceDirection(ctx,'b','reserved'),'individual voice even when temperament matches');
ok(voiceDirection(ctx,'a','reserved')===voiceDirection(ctx,'a','reserved'),'stable voice');
ok(pair().includes('first impressions'),'new companions do not invent familiarity');
ok(pair(sample,ctx,5)!==pair(sample,ctx,10),'pairs rotate');
ok(!sample.socialContinuity,'narration opportunity never creates a tie');
for(const line of ['I listen.','*Sonrío.*','Los escucho','Miro el mar.'])ok(calmSocialInput(line),line);
for(const line of ['I want a gift.','Quiero una tarta','I smile, then buy a gift','I listen?','"I listen"','Sonrío y la beso','¿Qué quieren hacer?','Llévame a casa','I look around and ask for a price'])ok(!calmSocialInput(line),line);
for(const extra of [{resolution:{unasked:'existing'}},{resolution:{scene_director:{}}},{romanceRule:'private'},{conversation:{addressed:{id:'a'}}},{conversation:{absentAddressee:true}},{npcs:[sample.npcs.a]}])ok(!pair(sample,{...ctx,...extra}),'respects other direction/cast');
const two={...ctx,npcs:[sample.npcs.a,sample.npcs.b]};
ok(!pair({...sample,secretTies:[{a:'b',b:'a'}]},two),'leave secret ties alone');
ok(!pair({...sample,party:{companions:[]}},two),'unrelated strangers do not get familiar exchanges');
for(const [rapport,journeys,words] of [[-1,0,'disagree'],[2,0,'new joke'],[0,2,'no invented incident']]){
 const s={...sample,socialContinuity:{ties:[{a:'a',b:'b',rapport,journeys}]}};
 ok(pair(s,two).includes(words),'grounded pair tone '+words);
}
let seen,interprets=0,narrates=0;
const narrator={id:'social-life-test',live:false,async interpret(){interprets++;return {proposal:{affordance:null,intent:'conversation',check:null},usage:{}}},
 async narrate(c){seen=c;narrates++;return {proposal:{speaker:null,speech:[],choices:[],proposals:[],summary:'Quiet.',narration:c.language==='es'?'Una gaviota vuela sobre los tejados.':'A gull flies over the rooftops.'},usage:{}}}};
for(const lang of ['en','es']){
 const s=E.createState({characterInput:CHARACTER,startId:'goldwind',language:lang,origin:{},epoch:epochAt(new Date('2026-12-19T15:00:00Z'))});
 s.history.focus=null;
 const mates=['Valen','Orrin'].map(name=>{const n=registerPerson(s,{name,...s.location,turn:0,limit:120,status:'companion'});n.met=true;s.party.companions.push(n.id);return n;});
 s.history.turns=4;s.history.sceneFlow={key:sceneKey(s),started:1,turn:4,beats:4,progress:null,replies:0};
 const play=async(text,state=s)=>{seen=null;return E.playTurn({state:structuredClone(state),action:{type:'free',text},narrator,dice:diceRoller([10,10])})};
 const input=lang==='es'?'Miro el mar.':'I look at the sea.';
 const priorN=narrates,priorI=interprets;
 const result=await play(input);
 const rule=seen.resolution.scene_pulse;
 ok(rule?.includes('Attribute both lines')&&mates.every(n=>rule.includes(n.id)),lang+' actual public pulse with both companions independently of focus');
 const prompt=buildPrompt('narrate',seen);
 ok(JSON.parse(prompt.turn).state.resolution.scene_pulse===rule&&prompt.turn.length<=BUDGET.narrate.turn,lang+' existing pulse reaches DM within budget');
 ok(narrates===priorN+1&&interprets<=priorI+1,lang+' existing provider calls only');
 ok(!result.state.socialContinuity?.ties?.length,lang+' no dialogue means no tie');
 await play(lang==='es'?'Quiero comprar un regalo.':'I want to buy a gift.');
 ok(!seen.resolution.scene_pulse?.includes('Attribute both lines'),lang+' concrete request takes precedence');
 const early=structuredClone(s);early.history.sceneFlow.beats=3;await play(input,early);
 ok(!seen.resolution.scene_pulse?.includes('Attribute both lines'),lang+' no premature pulse');
}
console.log(counter.count+' NPC social life checks passed');
