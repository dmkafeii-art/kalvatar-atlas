import {voiceDirection} from '../server/lib/dialogue-voice.mjs';
import {LAB_STYLES} from '../server/lib/narrator/lab.mjs';
import { engine, CHARACTER, makeCounter } from './server-helpers.mjs';
import { buildPrompt, BUDGET } from '../server/lib/narrator/prompt.mjs';
import { labContext } from '../server/lib/narrator/lab.mjs';
import { epochAt } from '../server/lib/calendar.mjs';
import { normalizeNarrative } from '../character.mjs';
import { diceRoller } from '../server/lib/rng.mjs';

const E=engine(),counter=makeCounter(),ok=counter.assert,NELL='local:nell',OSWIN='local:oswin';
const PRIVATE=normalizeNarrative({rating:'mature',romance:'private',adultPlayer:true,adultCharacter:true,topics:{npcRomance:true}});
const t=(l,en,es)=>l==='es'?es:en;
let seen=null,reply={};
const narrator={id:'director-test',live:false,
 async interpret(){return {proposal:{affordance:null,intent:'conversation',check:null},usage:{}}},
 async narrate(ctx){seen=ctx;return {proposal:{speaker:null,choices:[],proposals:[],summary:'A conversation.',narration:'A conversation.',...reply},usage:{}}}
};
const play=async(state,text)=>{seen=null;return E.playTurn({state:structuredClone(state),action:{type:'free',text},narrator,dice:diceRoller([10,10,10])})};
for(const lang of ['en','es']){
 const fresh=()=>{const s=E.createState({characterInput:CHARACTER,startId:'goldwind',language:lang,origin:{},epoch:epochAt(new Date('2026-12-19T15:00:00Z'))});const n=s.npcs[NELL];s.location={placeId:n.placeId,siteId:n.siteId};n.met=true;s.history.focus=NELL;s.preferences=PRIVATE;n.bond={stage:'together',since:1,moments:0};return s;};
 const base=fresh();
 const words=t(lang,'"Nell, do you want to wait here?"','«Nell, ¿quieres esperar aquí?»');
 reply={speaker:NELL,narration:t(lang,'"Here," Nell says.','«Aquí», dice Nell.'),speech:[{index:0,npc:NELL}]};
 await play(base,words);
 const d=seen.resolution.dialogue_director;
 ok(d.voice.includes('Brisk')&&d.npc===NELL,'Nell delivery');
 const original=buildPrompt('narrate',seen);
 ok(JSON.parse(original.turn).state.resolution.dialogue_director.voice===d.voice,'voice reaches narrator');
 const compressed=structuredClone(seen);compressed.resolution.dialogue_director.voice='x'.repeat(13000);
 const light=structuredClone(seen);delete light.resolution.dialogue_director.voice;
 ok(buildPrompt('narrate',compressed).turn===buildPrompt('narrate',light).turn,'optional voice cannot displace anything');
 ok(original.system===buildPrompt('narrate',light).system,'same system');
 await play(base,t(lang,'"Nell, I feel alone."','«Nell, me siento sola.»'));
 ok(seen.resolution.dialogue_director.voice.includes('frankly'),'confidence changes delivery');
 await play(base,t(lang,'"Not tonight."','«Esta noche no.»'));
 ok(!seen.resolution.dialogue_director?.voice,'no override of stop');
 const contact={id:'local:contact:1',name:'Dante',identity:{atlasRef:'dante'}};
 const ctx={npcs:[contact,{id:OSWIN}],preferences:{narrator:'grim'}};
 const banter=voiceDirection(ctx,contact.id,'reserved',['question']);
 ok(banter.includes('playful challenge')&&!banter.includes('Dante'),'contact voice by reference');
 ok(voiceDirection(ctx,contact.id,'reserved',['confidence']).includes('Drop the banter'),'serious Dante');
 ok(voiceDirection(ctx,OSWIN,'bold').includes('Measured clauses'),'Oswin');
 ok(!voiceDirection(ctx,'absent','bold'),'absent');
 delete contact.identity.atlasRef;
 ok(voiceDirection(ctx,contact.id,'reserved')!==banter,'namesake');
 for(const style of LAB_STYLES){
   const pair=['voice-reserved','voice-playful'].map(id=>labContext(id,lang,style));
   const [a,b]=pair.map(c=>JSON.parse(buildPrompt('narrate',c).turn));
   ok(a.state.resolution.dialogue_director.voice!==b.state.resolution.dialogue_director.voice,'different cues');
   for(const turn of [a,b])delete turn.state.resolution.dialogue_director.voice;
   ok(JSON.stringify(a)===JSON.stringify(b),'identical facts and input');
   ok(pair.every(c=>buildPrompt('narrate',c).turn.length<=BUDGET.narrate.turn),'budget');
 }
}
console.log(counter.count+' dialogue voice checks passed');
