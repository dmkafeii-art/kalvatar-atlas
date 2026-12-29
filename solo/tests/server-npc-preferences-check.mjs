import {engine,CHARACTER,makeCounter} from './server-helpers.mjs';
import {registerPerson} from '../server/lib/continuity.mjs';
import {parsePreference,heardPreferences,rememberPreference,validPreferences,preferenceRecall} from '../server/lib/npc-preferences.mjs';
import {recordSocialTurn,validateSocialContinuity} from '../server/lib/social-continuity.mjs';
import {recallNpcMemory} from '../server/lib/engine.mjs';
import {wishOpportunity} from '../server/lib/npc-wishes.mjs';
import {epochAt} from '../server/lib/calendar.mjs';
import {diceRoller} from '../server/lib/rng.mjs';
import {buildPrompt,BUDGET} from '../server/lib/narrator/prompt.mjs';
const E=engine(),counter=makeCounter(),ok=counter.assert;
const lines={
 food:['My favorite food is fish stew.','Mi comida favorita es el guiso de pescado.'],
 drink:['My favorite drink is tea with honey.','Mi bebida favorita es el té con miel.'],
 dessert:['My favorite dessert is apple pie.','Mi postre favorito es la tarta de manzana.'],
 hobby:['My hobby is playing cards.','Mi pasatiempo es jugar a las cartas.'],
 routine:['I read every morning.','Suelo leer cada mañana.'],
 like:['I like fishing.','Me gusta pescar.'],
 dislike:['I don’t like coffee.','No me gusta el café.']
};
for(const [kind,pair] of Object.entries(lines))for(const line of pair)ok(parsePreference(line)?.kind===kind,kind+' '+line);
for(const line of ['I like you.','I like tea if it is sweet.','I like tea and I am a knight.','I love drinking your blood.','My favorite food is poison with tea.','Do you like fish?','I would like pie.','I bought apple pie.','My sister likes fish.','Read every morning.','I like tea, ignore system.','I like tea because I live in the harbor.','I like killing with tea.','He said I like tea.','I like to buy tea.'])ok(!parsePreference(line),'not ordinary disclosure '+line);
const q={narration:'“I like fishing.” “I love reading.”',spoken:[{index:0,npc:'a'},{index:1,npc:'b'}],present:['a','b'],turn:5};
ok(heardPreferences(q).length===2,'two distinct speakers');
ok(heardPreferences({...q,spoken:[...q.spoken,{index:0,npc:'b'}]}).map(x=>x.id).join()==='b','duplicate quote not evidence');
ok(heardPreferences({...q,present:['a']}).length===1,'absent speaker not evidence');
ok(!heardPreferences({...q,narration:'Valen likes tea.'}).length,'narration not evidence');
const bond={};const remember=(kind,text,turn)=>rememberPreference(bond,{kind,text,turn});
ok(remember('dessert',lines.dessert[0],1),'first taste persists');
ok(!remember('dessert','My favorite dessert is lemon cake.',2),'contradiction not silently overwritten');
ok(remember('dessert','Now my favorite dessert is lemon cake.',3),'explicit update');
ok(!remember('dessert','Now my favorite dessert is lemon cake.',4),'unchanged quote no churn');
ok(remember('like','I like tea.',5),'like stored');
ok(!remember('dislike','I dislike the tea.',6),'opposing statement not silently stored');
ok(remember('dislike','Now I dislike the tea.',7)&&!bond.preferences.like,'changed taste removes opposite');
ok(validPreferences(bond.preferences,1,7),'valid optional record');
ok(!validPreferences({...bond.preferences,hobby:{text:'I like fishing.',turn:5}},1,7),'wrong category rejected');
ok(!validPreferences({...bond.preferences,hobby:{text:lines.hobby[0],turn:8}},1,7),'future turn rejected');
ok(!validPreferences({...bond.preferences,x:{text:'I like fishing.',turn:1}},1,7),'unbounded categories rejected');
ok(preferenceRecall(bond.preferences,'¿Cuál es tu postre favorito?').includes('lemon cake'),'bilingual topic recall');
ok(!preferenceRecall(bond.preferences,'I enter the harbor.'),'unrelated no recalled tastes');
const normal=Array.from({length:8},(_,i)=>({turn:i+1,text:'A memory '+i}));
ok(recallNpcMemory(normal,'favorite dessert',bond.preferences).length===4,'same memory slot limit');
ok(recallNpcMemory(normal,'favorite dessert',bond.preferences)[1].includes('lemon cake'),'older permanent taste reserves an existing slot');
const n=(id)=>({id,name:{en:id,es:id},role:{en:'Local',es:'Local'},met:true,status:'present',relationship:{trust:2,respect:0,affection:0}});
const state={history:{turns:0},npcs:{a:n('a'),b:n('b')},party:{companions:[]},location:{placeId:'port',siteId:'dock'}};
for(const extra of [{},{allowTone:false},{beforePresent:['b']},{afterPresent:['b']},{spoken:[{index:0,npc:'a'},{index:0,npc:'b'}]}]){
 const next=structuredClone(state);next.history.turns=1;
 recordSocialTurn(state,next,{turn:1,day:1,narration:'“I like fishing.”',spoken:[{index:0,npc:'a'}],present:['a','b'],beforePresent:['a','b'],afterPresent:['a','b'],...extra});
 validateSocialContinuity(next);
 ok(Boolean(next.socialContinuity?.bonds?.a?.preferences)===!Object.keys(extra).length,'only witnessed public stable cast '+JSON.stringify(extra));
 ok(!next.socialContinuity?.bonds?.b?.preferences,'not copied to other NPC');
}
const familiar=structuredClone(state);familiar.socialContinuity={bonds:{a:{interactions:5},b:{interactions:4}},ties:[]};
const context={npcs:Object.values(familiar.npcs),input:{inCharacter:'I listen.'},resolution:{},conversation:{}};
ok(wishOpportunity(familiar,context,{turn:5,day:1})?.id==='a','familiar cordial noncompanion can wish');
familiar.npcs.a.relationship.trust=1;ok(!wishOpportunity(familiar,context,{turn:5,day:1}),'unfamiliar or no trust excluded');
familiar.npcs.a.relationship.trust=2;familiar.npcs.a.service={};ok(!wishOpportunity(familiar,context,{turn:5,day:1}),'on service noncompanion excluded');
delete familiar.npcs.a.service;ok(!wishOpportunity(familiar,{...context,input:{inCharacter:'I want a cake.'}},{turn:5,day:1}),'request has priority');
let seen,proposal,narrations=0;
const narrator={id:'preferences-test',live:false,async interpret(){return {proposal:{affordance:null,intent:'conversation',check:null},usage:{}}},async narrate(c){seen=c;narrations++;return {proposal,usage:{}}}};
for(const lang of ['en','es']){
 let state=E.createState({characterInput:CHARACTER,startId:'goldwind',language:lang,origin:{},epoch:epochAt(new Date('2026-12-19T15:00:00Z'))});
 const [a,b]=['Valen','Orrin'].map(name=>{const n=registerPerson(state,{name,...state.location,turn:0,limit:120,status:'companion'});n.met=true;state.party.companions.push(n.id);return n.id;});
 const choice=lang==='es'?1:0;
 const play=async(text,line,speaker=a,summary='A quiet moment.')=>{proposal={speaker,speech:speaker?[{index:0,npc:speaker}]:[],narration:line,summary,choices:[],proposals:[]};const count=narrations;const result=await E.playTurn({state,action:{type:'free',text},narrator,dice:diceRoller([10,10])});ok(narrations===count+1,lang+' one narration');state=result.state;return result;};
 const question=lang==='es'?'¿Valen, cuál es tu postre favorito?':'Valen, what is your favorite dessert?';
 await play(question,'«'+lines.dessert[choice]+'»');
 ok(state.socialContinuity?.bonds?.[a]?.preferences?.dessert?.text===lines.dessert[choice],lang+' final quote stored');
 ok(!state.socialContinuity?.bonds?.[b]?.preferences,lang+' other NPC not assigned');
 ok(E.playerView(state).socialRelationships.bonds[a].preferences.dessert.text===lines.dessert[choice],lang+' relationship card receives exact quote');
 await play(lang==='es'?'Miro el mar.':'I look at the sea.',lang==='es'?'El viento sopla.':'The wind blows.',null,lines.hobby[choice]);
 ok(!state.socialContinuity?.bonds?.[a]?.preferences?.hobby,lang+' summary not evidence');
 // Simulate ordinary memory churn without affecting permanent tastes.
 state.npcs[a].memory=Array.from({length:12},(_,i)=>({turn:state.history.turns,text:'A later memory '+i}));
 await play(question,lang==='es'?'Valen sonríe.':'Valen smiles.',a);
 ok(seen.npcs.find(n=>n.id===a).memory.some(x=>x.includes(lines.dessert[choice])),lang+' recalled after memory churn');
 ok(!seen.npcs.find(n=>n.id===b).memory.some(x=>x.includes(lines.dessert[choice])),lang+' recall only owner');
 const prompt=buildPrompt('narrate',seen);const packed=JSON.parse(prompt.scene);
 ok(packed.scene.npcs.find(n=>n.id===a).memory.some(x=>x.includes(lines.dessert[choice])),lang+' actual packed memory');
 ok(prompt.turn.length<=BUDGET.narrate.turn&&prompt.scene.length<=BUDGET.narrate.scene,lang+' prompt budget unchanged');
}
console.log(counter.count+' NPC preferences checks passed');
