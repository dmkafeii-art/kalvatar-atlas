import {engine,CHARACTER,makeCounter} from './server-helpers.mjs';
import {registerPerson} from '../server/lib/continuity.mjs';
import {witnessedExchanges} from '../server/lib/npc-exchange.mjs';
import {npcPairBeat,recordSocialTurn,tieMood,validateSocialContinuity} from '../server/lib/social-continuity.mjs';
import {epochAt} from '../server/lib/calendar.mjs';
import {diceRoller} from '../server/lib/rng.mjs';
const E=engine(),counter=makeCounter(),ok=counter.assert;
const person=(id,name)=>({id,name:{en:name,es:name},met:true,relationship:{trust:0,respect:0,affection:0}});
const initial={history:{turns:0},character:{name:'Player'},location:{placeId:'port',siteId:'dock'},party:{companions:['a','b']},npcs:{a:person('a','Valen Vale'),b:person('b','Orrin'),c:person('c','Serwen')}};
const speech=[{index:0,npc:'a'},{index:1,npc:'b'}],present=['a','b','c'];
const witness=(line,s=initial,sp=speech,here=present)=>witnessedExchanges(s,sp,here,line).get('a|b');
for(const line of ['“Orrin, I disagree.” “Valen, so do I.”','«Orrin, no estoy de acuerdo». «Valen, yo tampoco».','“I disagree,” Valen Vale says to Orrin. “Fair enough,” Orrin replies to Valen Vale.','Valen se vuelve hacia Orrin. «No estoy de acuerdo». Orrin le responde a Valen: «Lo entiendo».']){
 ok(witness(line),line);
}
for(const line of ['“I like fish.” “I like fish too.”','“Orrin is nice.” “Valen is nice.”','“Orrin, hello.” “Hello, player.”','“Orrin, hello.” “Hello.”','“Does Orrin know Valen?” “Perhaps.”','“Good morning.” “Good evening.”']){
 ok(!witness(line),'not mutual: '+line);
}
const apology='“Orrin, I am sorry.” “Valen, I forgive you.”',repairEs='«Orrin, lo siento». «Valen, te perdono».';
ok(witness(apology)?.repair&&witness(repairEs)?.repair,'explicit accepted apology EN/ES');
for(const line of ['“Orrin, I am sorry.” “Valen, I need time.”','“Orrin, I am sorry but you started it.” “Valen, I forgive you.”','“Orrin, I am sorry.” “Valen, I do not forgive you.”','“Orrin, I am sorry.” “Valen, maybe later.”','“Orrin, I am sorry.” “Valen, I forgive you?”'])ok(witness(line)&&!witness(line).repair,'no assumed forgiveness '+line);
ok(!witness(apology,initial,speech,['a']),'absent');
ok(!witness(apology,initial,[...speech,{index:1,npc:'c'}]),'duplicate attribution');
ok(!witness(apology,{...initial,npcs:{...initial.npcs,c:person('c','Orrin Jones')}}),'ambiguous name');
ok(!witness(apology,{...initial,character:{name:'Valen'}}),'player namesake');
ok(!witness('“Orrin, sorry.” “Hi.” “Valen, I forgive you.”',initial,[{index:0,npc:'a'},{index:2,npc:'b'}]),'nonadjacent');
let s=structuredClone(initial);
const warm={type:'npc_tie',a:'a',b:'b',tone:'warm'},tense={...warm,tone:'tense'};
function turn(line,proposal,day=1,extra={}){
 const next=structuredClone(s);next.history.turns++;
 const rejected=[];
 recordSocialTurn(s,next,{turn:next.history.turns,day,narration:line,spoken:speech,present,beforePresent:present,afterPresent:present,proposals:[proposal],rejected,...extra});
 validateSocialContinuity(next);s=next;return {tie:s.socialContinuity.ties[0],rejected};
}
let r=turn('“Good day.” “Good day.”',warm);ok(r.tie.rapport===0&&r.rejected.length===1,'independent answers no affection');
r=turn('“Orrin, nice to see you.” “Valen, likewise.”',warm);ok(r.tie.rapport===1,'witnessed warm');
r=turn('“Orrin, I disagree.” “Valen, you are wrong.”',tense);ok(r.tie.discord===true&&r.tie.rapport===1&&tieMood(r.tie)==='tense','same day tension preserved without score farming');
r=turn('“Orrin, good morning.” “Valen, good morning.”',warm,2);ok(r.tie.discord&&r.tie.rapport===2&&tieMood(r.tie)==='tense','warmth does not erase conflict');
r=turn('“Orrin, I am sorry.” “Valen, not yet.”',warm,2);ok(r.tie.discord,'refused apology keeps tension');
const ctx={npcs:[s.npcs.a,s.npcs.b],input:{inCharacter:'I listen.'},resolution:{},conversation:{}};
ok(npcPairBeat(s,ctx,{turn:15}).includes('forgiveness is their choice'),'repair cue at calm pulse');
ok(npcPairBeat(s,ctx,{turn:20}).includes('unresolved tension'),'space rather than repeated apology');
r=turn(apology,warm,2,{allowTone:false});ok(r.tie.discord,'private/cut unavailable tone');
r=turn(apology,warm,2);ok(!r.tie.discord&&r.tie.repairedAt===s.history.turns&&r.tie.rapport===2&&tieMood(r.tie)==='warm','explicit repair same day without score gain');
ok(npcPairBeat(s,ctx,{turn:s.history.turns+5}).includes('let the accepted apology settle'),'aftermath does not restart quarrel');
ok(!npcPairBeat(s,ctx,{turn:s.history.turns+20}).includes('accepted apology'),'aftermath expires');
r=turn(apology,warm,2);ok(r.tie.rapport===2&&r.rejected.length===1,'no repeated score farming');
r=turn(apology,tense,3);ok(!r.tie.discord&&r.rejected.length===1,'accepted apology cannot be classified as new quarrel');
ok(s.npcs.a.relationship.trust===0&&s.npcs.b.relationship.affection===0,'independent of player stats');
const invalid=structuredClone(s);invalid.socialContinuity.ties[0].discord='true';let threw=false;try{validateSocialContinuity(invalid)}catch{threw=true}ok(threw,'invalid discord rejected');
// Actual engine path with a final attributed exchange, not a summary.
let proposal,seen,narrations=0;
const narrator={id:'emotion-test',live:false,async interpret(){return {proposal:{affordance:null,intent:'conversation',check:null},usage:{}}},async narrate(ctx){seen=ctx;narrations++;return {proposal,usage:{}}}};
for(const lang of ['en','es']){
 let state=E.createState({characterInput:CHARACTER,startId:'goldwind',language:lang,origin:{},epoch:epochAt(new Date('2026-12-19T15:00:00Z'))});
 const [a,b]=['Valen','Orrin'].map(name=>{const n=registerPerson(state,{name,...state.location,turn:0,limit:120,status:'companion'});n.met=true;state.party.companions.push(n.id);return n.id;});
 const input=lang==='es'?'Miro el mar.':'I look at the sea.';
 const play=async(line,tone)=>{proposal={narration:line,speaker:a,speech:[{index:0,npc:a},{index:1,npc:b}],summary:'They talk.',choices:[],proposals:[{type:'npc_tie',a,b,tone}]};const count=narrations;const result=await E.playTurn({state,action:{type:'free',text:input},narrator,dice:diceRoller([10,10])});state=result.state;ok(narrations===count+1,lang+' one narration');return state.socialContinuity?.ties.find(t=>[t.a,t.b].includes(a)&&[t.a,t.b].includes(b));};
 let tie=await play(lang==='es'?'«Buenos días». «Hola».':'“Good morning.” “Hello.”','warm');
 ok(tie?.rapport===0,lang+' parallel replies no relationship gain');
 tie=await play(lang==='es'?'«Orrin, no estoy de acuerdo». «Valen, te equivocas».':'“Orrin, I disagree.” “Valen, you are wrong.”','tense');
 ok(tie?.discord&&tie.rapport===-1,lang+' actual witnessed discord');
 tie=await play(lang==='es'?repairEs:apology,'warm');
 ok(!tie?.discord&&tie?.rapport===-1,lang+' actual witnessed repair without extra score');
 ok(seen.npcs.some(n=>n.id===a)&&seen.npcs.some(n=>n.id===b),lang+' both actually present');
}
console.log(counter.count+' NPC emotional life checks passed');
