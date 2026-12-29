import { labContext } from '../server/lib/narrator/lab.mjs';
import { personalDirection } from '../server/lib/narrative-director.mjs';
import { asksToResume, rememberSaid, validateSaid } from '../server/lib/intimate-voice.mjs';
import { validateState } from '../server/lib/state.mjs';
import { engine, CHARACTER, makeCounter, atHome } from './server-helpers.mjs';
import { buildPrompt, BUDGET } from '../server/lib/narrator/prompt.mjs';
import { epochAt } from '../server/lib/calendar.mjs';
import { normalizeNarrative } from '../character.mjs';
import { diceRoller } from '../server/lib/rng.mjs';
const E=engine(),counter=makeCounter(),ok=counter.assert,NELL='local:nell',OSWIN='local:oswin';
const PRIVATE=normalizeNarrative({rating:'mature',romance:'private',adultPlayer:true,adultCharacter:true,topics:{npcRomance:true}});
const t=(l,en,es)=>l==='es'?es:en;
const legacy={saveLocal:true,said:{love:{first:1,last:5}}};
validateSaid(legacy,()=>ok(false,'legacy'));
rememberSaid(legacy,['love','love'],5);
ok(legacy.said.love.days===2,'only known days for old saves');
for(const bad of [{days:0},{days:8},{paused:true},{text:'private'}]){
 let failed=false;validateSaid({saveLocal:true,said:{love:{first:1,last:2,...bad}}},()=>{failed=true});ok(failed,'invalid memory');
}
for(const x of ['Sí','Yes','Hold me','Abrázame','I love you','¿Retomemos la intimidad?','No quiero intimar contigo','I want to be intimate with you tomorrow'])ok(!asksToResume(x),x);
const style={nature:'shy',mood:'neutral',kinds:[],day:7};
ok(new Set(['bold','teasing','shy','tender','reserved','proud','intense','playful'].map(nature=>personalDirection({...style,nature}))).size===8,'eight distinct aims');
ok(personalDirection({...style,journeys:2}).includes('Travel together'),'companions');
ok(personalDirection({...style,mood:'wary',said:legacy.said}).includes('cautious'),'wariness');
ok(personalDirection({...style,said:{sorry:{last:5}}}).includes('forgiveness open'),'apology is not forgiveness');
ok(personalDirection({...style,said:{confidence:{last:8}}})===personalDirection(style),'no future memory');
let seen=null,reply={};
const narrator={id:'director-test',live:false,
 async interpret(){return {proposal:{affordance:null,intent:'conversation',check:null},usage:{}}},
 async narrate(ctx){seen=ctx;return {proposal:{speaker:null,choices:[],proposals:[],summary:'A conversation.',narration:'A conversation.',...reply},usage:{}}}
};
const play=async(state,text)=>{seen=null;return E.playTurn({state:structuredClone(state),action:{type:'free',text},narrator,dice:diceRoller([10,10,10])})};
for(const lang of ['en','es']){
 const fresh=()=>{const s=E.createState({characterInput:CHARACTER,startId:'goldwind',language:lang,origin:{},epoch:epochAt(new Date('2026-12-19T15:00:00Z'))});const n=s.npcs[NELL];s.location={placeId:n.placeId,siteId:n.siteId};n.met=true;s.history.focus=NELL;s.preferences=PRIVATE;n.bond={stage:'together',since:1,moments:0};return s;};
 const lab=labContext('relationship-trust',lang,'cinematic');
 ok(JSON.parse(buildPrompt('narrate',lab).turn).state.resolution.dialogue_director.motive.includes('different days'),lang+' Lab');
 const base=fresh();
 reply={speaker:NELL,narration:t(lang,'"I hear you," Nell says.','«Te escucho», dice Nell.'),speech:[{index:0,npc:NELL}]};
 const words=t(lang,'"I am nervous. I am scared. I feel alone."','«Estoy nerviosa. Tengo miedo. Me siento sola.»');
 let x=(await play(base,words)).state;
 ok(x.npcs[NELL].said?.confidence?.days===1,lang+' confidence');
 x=(await play(x,words)).state;
 ok(x.npcs[NELL].said.confidence.days===1,lang+' once per day');
 x.time.elapsedMinutes+=1440;
 x=(await play(x,words)).state;
 ok(x.npcs[NELL].said.confidence.days===2,lang+' separate days');
 // A private, ordinary conversation the next day. Hold the existing
 // romantic first step on cooldown to exercise the ordinary initiative slot.
 const room=structuredClone(x);
 room.time.elapsedMinutes+=1440;
 const startAt=room.time.elapsedMinutes;
 room.lodging={...room.location,paidBits:5,startAt,expiresAt:startAt+1440,inside:true,guestId:NELL};
 let offered=false;
 for(let i=0;i<4&&!offered;i++){
   const test=structuredClone(room);
   test.history.turns+=i;
   test.history.desire={npc:NELL,turn:test.history.turns};
   reply.interlude='privacy';
   const result=await play(test,t(lang,'"The morning is quiet."','«La mañana está tranquila.»'));
   if(seen?.resolution.unasked?.includes('Keep the confidence private')){
     offered=true;
     ok(result.state.npcs[NELL].said.confidence.offered&&!result.state.history.intimate,lang+' private follow-up cannot open intimacy');
     validateState(JSON.parse(JSON.stringify(result.state)),E.world);
   }
 }
 delete reply.interlude;
 ok(offered,lang+' private opportunity');
 const ask=t(lang,'"What are you thinking?"','«¿Qué estás pensando?»');
 await play(x,ask);
 const prompt=buildPrompt('narrate',seen),director=JSON.parse(prompt.turn).state.resolution.dialogue_director;
 ok(director.motive.includes('different days')&&!seen.resolution.unasked,lang+' prior trust shapes answer');
 ok(prompt.turn.length<=BUDGET.narrate.turn&&!director.motive.includes(words),lang+' bounded');
 const other=structuredClone(x),o=other.npcs[OSWIN];Object.assign(o,other.location,{met:true,status:'present'});
 reply={speaker:null,narration:'The harbor is quiet.',speech:[]};
 await play(other,t(lang,'"Oswin, what do you think?"','«Oswin, ¿qué opinas?»'));
 ok(seen.resolution.dialogue_director?.npc===OSWIN&&!seen.resolution.dialogue_director.motive.includes('different days'),lang+' owner only');
 reply={speaker:NELL,narration:t(lang,'"Come here," Nell says.','«Ven aquí», dice Nell.'),speech:[{index:0,npc:NELL}],interlude:'privacy'};
 let start=(await play(atHome(structuredClone(base),NELL),t(lang,'*I kiss her*','*la beso*'))).state;
 ok(start.history.intimate,lang+' setup');
 const unbonded=structuredClone(start);delete unbonded.npcs[NELL].bond;
 const declined=(await play(unbonded,'No.')).state;
 ok(!declined.history.intimate&&declined.npcs[NELL].said?.refusal?.paused&&!declined.npcs[NELL].bond,lang+' a first private scene can also be stopped');
 let stop=(await play(start,'No.')).state;
 ok(!stop.history.intimate&&stop.npcs[NELL].said?.refusal?.paused,lang+' bare no closes');
 delete stop.history.desire;stop.time.elapsedMinutes+=1440*3;
 for(const line of [ask,t(lang,'Hold me','Abrázame'),t(lang,'I love you','Te amo')]){
   stop=(await play(stop,line)).state;
   ok(!stop.history.intimate&&stop.npcs[NELL].said.refusal.paused,lang+' unsolicited interlude rejected '+line);
 }
 const invite=t(lang,'I want to be intimate with you','Quiero retomar la intimidad');
 const again=(await play(stop,invite)).state;
 ok(again.history.intimate&&!again.npcs[NELL].said.refusal.paused,lang+' explicit return with mutual response');
 reply.interlude=undefined;
 const pending=(await play(stop,invite)).state;
 ok(!pending.history.intimate&&pending.npcs[NELL].said.refusal.paused,lang+' invitation alone cannot resume');
 validateState(JSON.parse(JSON.stringify(pending)),E.world);
}
console.log(counter.count+' psychology checks passed');
