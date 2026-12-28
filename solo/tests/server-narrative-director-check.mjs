// Regression: conversational relevance, scoped cast, relationship autonomy and
// unchanged content/consent gates. All fictional and offline; never live turns.
import { engine, CHARACTER, makeCounter } from './server-helpers.mjs';
import { dialogueDirection } from '../server/lib/narrative-director.mjs';
import { buildPrompt, BUDGET } from '../server/lib/narrator/prompt.mjs';
import { labContext } from '../server/lib/narrator/lab.mjs';
import { epochAt } from '../server/lib/calendar.mjs';
import { normalizeNarrative } from '../character.mjs';
import { diceRoller } from '../server/lib/rng.mjs';

const E=engine(),counter=makeCounter(),ok=counter.assert,NELL='local:nell',OSWIN='local:oswin';
const PRIVATE=normalizeNarrative({rating:'mature',romance:'private',adultPlayer:true,adultCharacter:true,topics:{npcRomance:true}});
const t=(l,en,es)=>l==='es'?es:en;
const context={action:{type:'free'},input:{inCharacter:'Please answer my question.'},conversation:{focus:{id:NELL}},npcs:[{id:NELL},{id:OSWIN}],resolution:{}};
const direct=dialogueDirection(context,{relationship:true});
ok(direct.npc===NELL&&direct.rule.includes('specific question')&&direct.rule.includes('without describing sexual acts'),'direct instruction identifies actor, relevance and boundary');
ok(!JSON.stringify(direct).includes(context.input.inCharacter),'no duplicate raw input');
ok(dialogueDirection({...context,conversation:{focus:{id:NELL},addressed:{id:OSWIN}}}).npc===OSWIN,'explicit addressee outranks stale focus');
ok(dialogueDirection({...context,conversation:{focus:{id:NELL},newAddressee:'keeper',roleTarget:OSWIN}}).npc===OSWIN,'new role outranks stale focus');
for(const [name,x] of [
 ['absent',{...context,npcs:[{id:OSWIN}]}],
 ['unknown',{...context,conversation:{focus:{id:NELL},calledName:{name:'Unknown'}}}],
 ['absent named',{...context,conversation:{focus:{id:NELL},absentAddressee:{id:OSWIN}}}],
 ['new unidentified',{...context,conversation:{focus:{id:NELL},newAddressee:'keeper'}}],
 ['direction',{...context,action:{type:'direction'}}],
 ['OOC',{...context,input:{inCharacter:'',oocOnly:true}}],
 ['check',{...context,resolution:{check:{skill:'persuasion'}}}],
 ['movement',{...context,resolution:{affordance:{kind:'move'}}}],
 ['buy',{...context,resolution:{affordance:{kind:'buy'}}}],
 ['choice',{...context,action:{type:'choice'}}]
])ok(!dialogueDirection(x),name+' cannot acquire a dialogue directive');
ok(dialogueDirection(context,{leaving:true,relationship:true}).rule.includes('no renewed invitation'),'leaving outranks relationship tone');

let seen=null,reply={};
const narrator={id:'director-test',live:false,
 async interpret(){return {proposal:{affordance:null,intent:'conversation',check:null},usage:{}}},
 async narrate(ctx){seen=ctx;return {proposal:{speaker:null,choices:[],proposals:[],summary:'A conversation.',narration:'A conversation.',...reply},usage:{}}}
};
const play=async(state,text)=>{seen=null;return E.playTurn({state:structuredClone(state),action:{type:'free',text},narrator,dice:diceRoller([10,10,10])})};
for(const lang of ['en','es']){
 const fresh=()=>{const s=E.createState({characterInput:CHARACTER,startId:'goldwind',language:lang,origin:{},epoch:epochAt(new Date('2026-12-19T15:00:00Z'))});const n=s.npcs[NELL];s.location={placeId:n.placeId,siteId:n.siteId};n.met=true;s.history.focus=NELL;s.preferences=PRIVATE;n.bond={stage:'together',since:1,moments:0};return s;};
 const base=fresh(),words=t(lang,'"Stay with me tonight, Nell. Can we talk about your day?"','«Quédate conmigo esta noche, Nell. ¿Podemos hablar de tu día?»');
 reply={speaker:NELL,narration:t(lang,'Nell folds her hands. "I would like to stay," Nell says.','Nell junta las manos. «Me gustaría quedarme», dice Nell.'),speech:[{index:0,npc:NELL}]};
 let r=await play(base,words);
 let d=seen.resolution.dialogue_director;
 ok(d?.npc===NELL&&d.rule.includes('adult romance'),lang+' relationship reply gets scoped instruction');
 ok(seen.romanceRule.startsWith('Answer the actual player message first'),lang+' direct answer outranks rotating beats');
 let p=buildPrompt('narrate',seen),packed=JSON.parse(p.turn).state;
 ok(packed.resolution.dialogue_director.npc===NELL&&packed.resolution.dialogue_director.rule.includes('specific question'),lang+' instruction reaches narrator');
 ok(p.system.length<=BUDGET.narrate.system&&p.turn.length<=BUDGET.narrate.turn,lang+' unchanged prompt budget');
 ok(!r.state.history.intimate&&!r.state.npcs[NELL].bond.moments,lang+' direct rule creates no consent or private outcome');
 ok(r.response.narration.includes(t(lang,'Nell folds her hands.','Nell junta las manos.'))&&r.response.narration.includes(t(lang,'I would like to stay','Me gustaría quedarme')),lang+' gate preserves a valid gesture and direct answer');
 reply={speaker:NELL,narration:t(lang,'Nell nods. "Of course. We can just talk," Nell says.','Nell asiente. «Claro. Podemos simplemente hablar», dice Nell.'),speech:[{index:0,npc:NELL}]};
 const stopped=await play(r.state,t(lang,'"Not tonight, Nell. Can we talk instead?"','«Esta noche no, Nell. ¿Podemos hablar?»'));
 ok(stopped.response.narration.includes(t(lang,'We can just talk','Podemos simplemente hablar'))&&!stopped.state.history.intimate&&stopped.state.purse.bits===r.state.purse.bits,lang+' boundary reply stays and creates no intimate or monetary effect');
 d=seen.resolution.dialogue_director;
 ok(d?.rule.includes('no renewed invitation')&&!d.rule.includes('adult romance'),lang+' withdrawal is immediately respected');
 for(const [name,change] of [
  ['underage',s=>{s.npcs[NELL].role={en:'16-year-old apprentice',es:'aprendiz de 16 años'}}],
  ['off',s=>{s.preferences=normalizeNarrative({...PRIVATE,romance:'off'})}],
  ['light',s=>{s.preferences=normalizeNarrative({...PRIVATE,romance:'light'})}],
  ['ended',s=>{s.npcs[NELL].bond={stage:'ended',since:1,moments:0}}]
 ]){
  const x=fresh();change(x);await play(x,words);
  ok(!seen.resolution.dialogue_director?.rule.includes('adult romance'),lang+' no adult romance directive when '+name);
 }
 for(const id of ['relationship-reply','relationship-boundary']){
  const lab=labContext(id,lang,'cinematic'),p=buildPrompt('narrate',lab),d=JSON.parse(p.turn).state.resolution.dialogue_director;
  ok(d.npc==='lab:companion'&&d.rule.includes('specific question'),lang+' lab reproduces real direction '+id);
  ok(p.turn.length<=BUDGET.narrate.turn,lang+' lab fits budget '+id);
 }
}
console.log(counter.count+' Narrative Director checks passed');
