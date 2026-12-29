// Fictional state only: setting scope is not consent and never changes a save.
import { engine, CHARACTER, makeCounter } from './server-helpers.mjs';
import { epochAt } from '../server/lib/calendar.mjs';
import { normalizeNarrative } from '../character.mjs';
import { relationshipSetting } from '../server/lib/scene-boundaries.mjs';
import { buildPrompt, BUDGET } from '../server/lib/narrator/prompt.mjs';
import { labContext, labResult } from '../server/lib/narrator/lab.mjs';
import { diceRoller } from '../server/lib/rng.mjs';
const E=engine(),counter=makeCounter(),ok=counter.assert,NELL='local:nell';
const PRIVATE=normalizeNarrative({rating:'mature',romance:'private',adultPlayer:true,adultCharacter:true,topics:{npcRomance:true}});
const fixtures={'public-date':'public','shared-room':'private-company','family-company':'family','private-conversation':'private-two','afterward':'private-two','tone-off':'platonic','relationship-boundary':'private-two','privacy':'private-two'};
let told;
const narrator={id:'scene-boundary-test',live:false,async interpret(){return {proposal:{affordance:null,intent:'conversation',check:null},usage:{}}},async narrate(ctx){told=ctx;return {proposal:{narration:'A quiet moment.',summary:'A quiet moment.',choices:[],proposals:[],speaker:null},usage:{}}}};
for(const lang of ['en','es']){
 const s=E.createState({characterInput:CHARACTER,startId:'goldwind',language:lang,epoch:epochAt(new Date('2026-12-19T15:00:00Z'))});
 const n=s.npcs[NELL];n.met=true;s.location={placeId:n.placeId,siteId:n.siteId};s.history.focus=n.id;s.preferences=PRIVATE;n.bond={stage:'together',since:1,moments:0};
 const adult={...n,id:'local:test-adult',name:{en:'Maren',es:'Maren'},role:{en:'Adult sailor',es:'Marinera adulta'},bond:undefined};
 const young={...adult,id:'local:test-young',role:{en:'12-year-old relative',es:'Familiar de 12 años'}};
 const init=JSON.stringify(s);
 for(const [cast,inside,expected] of [[[n],false,'public'],[[n],true,'private-two'],[[],true,'private-company'],[[n,adult],true,'private-company'],[[n,young],false,'family'],[[n,young],true,'family']]){
  ok(relationshipSetting(s,cast,inside)===expected,lang+' '+expected);
 }
 ok(JSON.stringify(s)===init,lang+' scope is read-only');
 ok(relationshipSetting({...s,preferences:{...PRIVATE,romance:'off'}},[n],true)==='platonic',lang+' disabled romance');
 ok(relationshipSetting({...s,character:{...s.character,bio:'I am 16 years old.'}},[n],true)==='platonic',lang+' young player');
 const action={type:'free',text:lang==='es'?'¿Bailamos?':'Shall we dance?'};
 const c=E.contextFor(s,action,E.affordances(s),[]);
 ok(c.localScene.relationshipSetting==='public',lang+' public scene not treated as private');
 const r=await E.playTurn({state:structuredClone(s),action,narrator,dice:diceRoller([10,10])});
 ok(told.localScene.relationshipSetting==='public'&&!r.state.history.intimate&&!r.response.interlude,lang+' reaches real turn without new state');
 const room=structuredClone(s);
 room.personalPlaces=[{id:'local:place:1',name:'Cottage',kind:'home',placeId:s.location.placeId,siteId:s.location.siteId,terms:'Established access',guestsAllowed:true,inside:true,guestId:NELL,invitedId:null}];
 ok(E.contextFor(room,action,E.affordances(room),[]).localScene.relationshipSetting==='private-two',lang+' actual private interior and guest');
 room.personalPlaces[0].guestId=null;
 ok(E.contextFor(room,action,E.affordances(room),[]).localScene.relationshipSetting==='private-company',lang+' being alone is not being with a partner');
 for(const [id,expected] of Object.entries(fixtures)){
   const lab=labContext(id,lang,'cinematic'),p=buildPrompt('narrate',lab);
   ok(JSON.parse(p.scene).scene.localScene.relationshipSetting===expected,lang+' packed '+id);
   ok(p.system.includes('private-two does not imply consent')&&p.system.includes('aftermath only on an authorized player fade'),lang+' explicit limits '+id);
   ok(p.system.length<=BUDGET.narrate.system&&p.scene.length<=BUDGET.narrate.scene&&p.turn.length<=BUDGET.narrate.turn,lang+' budget '+id);
   const prop={narration:'A quiet word.',interlude:'privacy',aftermath:'Later, a quiet conversation.',choices:[],proposals:[]};
   const result=labResult(lab,prop,id);
   ok(id==='privacy'?!!result.interlude&&result.checks.expectedInterlude:!result.interlude&&!result.aftermath&&!result.checks.expectedInterlude,lang+' lab rejects unrelated fade '+id);
   if(id==='privacy'){
     const publicAttempt=labResult({...lab,localScene:{...lab.localScene,relationshipSetting:'public'}},prop,id);
     const noChoice=labResult({...lab,action:{type:'free',text:'Hello'}},prop,id);
     ok(!publicAttempt.interlude&&!publicAttempt.checks.expectedInterlude,lang+' even privacy fixture needs private setting');
     ok(!noChoice.interlude&&!noChoice.checks.expectedInterlude,lang+' even privacy fixture needs explicit fade choice');
   }else{
     const cue=labResult(lab,{...prop,aftermath:undefined},id);
     ok(!cue.interlude&&!cue.checks.expectedInterlude,lang+' bare cue is unexpected '+id);
   }
 }
}
console.log(counter.count+' scene boundary assertions passed');
