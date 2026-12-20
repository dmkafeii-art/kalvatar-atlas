import assert from 'node:assert/strict';
import { krystaInquiry, activeKrystaInquiry, investigationTrail, krystaLead, krystaAppraiserAction, meetKrystaAppraiser, KRYSTA_APPRAISER_ID } from '../server/lib/investigation.mjs';
import { buildPrompt, BUDGET, worstCase } from '../server/lib/narrator/prompt.mjs';
const history={turns:10,recent:[{turn:4,action:'free',summary:'Asks about the Krystawrights Guild.'},{turn:5,action:'move:banking-quarter',summary:'Arrives in banking quarter.'},{turn:6,action:'free',summary:'Asks an appraiser.'},{turn:7,action:'move:market',summary:'Heads to market.'},{turn:8,action:'free',summary:'Asks for a valuation.'},{turn:9,action:'move:banking-quarter',summary:'Returns to banks.'},{turn:10,action:'ooc',summary:'Private GM note'}],outcomes:[{turn:5,placeId:'goldwind',siteId:'banking-quarter',text:{en:'Arrival: Goldwind / banking quarter'}},{turn:7,placeId:'goldwind',siteId:'market',text:{en:'Arrival: Goldwind / market'}},{turn:9,placeId:'goldwind',siteId:'banking-quarter',text:{en:'Arrival: Goldwind / banking quarter'}}]};
const state={history,location:{placeId:'goldwind',siteId:'banking-quarter'},npcs:{}};
const world={entry:id=>['krystawrights','mercantile-congress'].includes(id)?{id}:null,siteOf:(p,s)=>p==='goldwind'&&s==='banking-quarter'?{id:s}:null};
assert(krystaInquiry(history,'Le pregunto por apreciadores.'));
assert(krystaInquiry(history,'I am looking for the Krystawrights Guild.'));
assert(!krystaInquiry(history,'I do not want to go swimming.'));
assert(!krystaInquiry(history,'Ya no quiero buscar Krysta'));
assert(activeKrystaInquiry(history));
assert(investigationTrail(state,'¿Dónde encuentro un tasador?').revisited);
assert(!investigationTrail(state,'¿Dónde encuentro un tasador?').recent.some(t=>t.summary.includes('Private')));
assert.equal(krystaLead(world,state).route,'look:krysta-appraiser');
assert.equal(krystaLead(world,{...state,location:{placeId:'goldwind',siteId:'market'}}).route,'move:banking-quarter');
assert.equal(krystaAppraiserAction(world,{...state,location:{placeId:'goldwind',siteId:'market'}}),null);
assert.equal(krystaAppraiserAction(world,state,0),null);
const plan=krystaAppraiserAction(world,state);
assert.equal(plan.kind,'look');assert(!plan.price);assert.deepEqual(plan.outcome.effects,[{type:'discover',ref:'krystawrights#/summary',kind:'atlas'}]);
assert(meetKrystaAppraiser(state));assert(!meetKrystaAppraiser(state));assert(state.npcs[KRYSTA_APPRAISER_ID].saveLocal);
assert.equal(krystaLead(world,state).route,'talk:'+KRYSTA_APPRAISER_ID);
assert.equal(krystaAppraiserAction(world,state),null);
const ctx={language:'en',turn:11,localScene:{},place:{id:'goldwind'},npcs:[],strangers:[],conversation:{},companions:[],character:{name:'Test'},inventory:[],quests:[],recent:[],allowed:{},action:{type:'free',text:'Find an appraiser'},lore:[],affordances:[{id:'talk:'+KRYSTA_APPRAISER_ID,kind:'talk',label:'Talk with appraiser'}],investigation:investigationTrail(state,'Find the appraiser'),inquiryLead:'talk:'+KRYSTA_APPRAISER_ID,pacing:'possible_stall',resolution:{}};
for(const kind of ['interpret','narrate']){
 const prompt=buildPrompt(kind,ctx),parsed=JSON.parse(prompt.turn).state;
 assert(parsed.investigation.revisited);assert.equal(parsed.inquiryLead,'talk:'+KRYSTA_APPRAISER_ID);
 assert(prompt.system.length<=BUDGET[kind].system);
 assert(prompt.scene.length<=BUDGET[kind].scene);
 assert(prompt.turn.length<=BUDGET[kind].turn);
 assert(prompt.estimate.inputTokens<=worstCase(kind).inputTokens);
}
console.log('Investigation progression and bounded prompt checks passed.');

import { createWorld } from '../server/lib/world.mjs';
import { createEngine } from '../server/lib/engine.mjs';
import { epochAt } from '../server/lib/calendar.mjs';
import { diceRoller } from '../server/lib/rng.mjs';
import { createMockNarrator } from '../server/lib/narrator/mock.mjs';
const pair=(en,es=en)=>({en,es});
const sites=['banking-quarter','market','sovereign-harbor'].map(id=>({id,kind:'district',name:pair(id),label:pair(id)}));
const entry=(id,title,category='factions')=>({id,title:pair(title),category,summary:pair(title+' public summary'),facts:[],sections:[],related:[],aliases:{en:[title],es:[title]},region:'heartland'});
const projection={schema:'kalvatar-solo-lore/1',worldVersion:'synthetic',entries:[entry('goldwind','Goldwind','place'),entry('krystawrights','Krystawrights'),entry('guilds-of-the-congress','Guilds of the Congress'),entry('mercantile-congress','Mercantile Congress'),entry('krysta','Krysta')],places:[{id:'goldwind',sites,region:'heartland'}],starts:[{id:'goldwind',status:'ready',sites:[{id:'banking-quarter'}]}],economy:{priceList:[]},travel:{modes:[],legs:[],routes:[]},factions:[],rumors:[],homelands:[],peoples:[]};
const W=createWorld(projection),E=createEngine({world:W}),narrator=createMockNarrator();
const characterInput={name:'Ilse Varrow',ancestry:'Human',pronouns:'she/her',appearance:'Salt-stiff coat',profession:'scholar',customProfession:'',background:'traveler',customBackground:'',bio:'Came to read old charts.',goal:'Visit the archives.',deathMode:'consequences',attributes:{might:0,finesse:1,endurance:1,intellect:3,insight:2,presence:-1}};
for(const lang of ['en','es']){
 let s=E.createState({characterInput,startId:'goldwind',language:lang,origin:{},epoch:epochAt(new Date('2026-12-19T15:00:00Z'))});
 const choice=E.affordances(s).find(a=>a.id==='look:krysta-appraiser');assert(choice&&choice.available);
 const before=JSON.stringify(s.inventory),coins=s.purse.bits;
 const r=await E.playTurn({state:s,action:{type:'free',text:lang==='en'?'I am looking for the Krystawrights Guild.':'Estoy buscando el gremio de Krysta.'},narrator,dice:diceRoller([10,10,10])});
 assert.equal(r.record.affordance,'look:krysta-appraiser');
 assert(r.state.npcs[KRYSTA_APPRAISER_ID].met);
 assert.equal(JSON.stringify(r.state.inventory),before);assert.equal(r.state.purse.bits,coins);
 assert.equal(r.state.location.siteId,'banking-quarter');
 assert(E.affordances(r.state).some(a=>a.id==='talk:'+KRYSTA_APPRAISER_ID));
 assert(!E.affordances(r.state).some(a=>a.id==='look:krysta-appraiser'));
 assert(r.response.choices.some(a=>a.id==='talk:'+KRYSTA_APPRAISER_ID));
 assert(!activeKrystaInquiry(history,'I kiss my companion.'));
}
console.log('Real engine EN/ES: one free inquiry resolves to a persistent contact without item, money or location changes.');
