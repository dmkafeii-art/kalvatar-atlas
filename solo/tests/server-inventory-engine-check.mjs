import assert from 'node:assert/strict';
import { normalizeCorrection } from '../server/lib/inventory-corrections.mjs';
import { activeObjective, objectiveCommand, objectiveContext, autoObjective, objectiveEngaged, objectiveLead, recordObjective, validateObjectives } from '../server/lib/objectives.mjs';
import { validateState } from '../server/lib/state.mjs';
import { buildPrompt, BUDGET } from '../server/lib/narrator/prompt.mjs';
import { KRYSTA_APPRAISER_ID } from '../server/lib/investigation.mjs';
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


const draft={op:'add',name:pair('Large unimbued Krysta crystal','Cristal grande de Krysta sin imbuir'),qty:1,details:{kind:'krysta',description:'Transparent, approximately two fists',origin:'Prior mine',acquisition:'Payment before arrival',documentation:'A signed record',assessment:''}};
for(const language of ['en','es']){
 let s=E.createState({characterInput,startId:'goldwind',language,origin:{},epoch:epochAt(new Date('2026-12-19T15:00:00Z'))});
 const before=structuredClone(s);
 const fake={...narrator,narrate(ctx){assert(ctx.inventoryCorrectionRequest);const p=buildPrompt('narrate',ctx);assert(p.turn.includes('inventoryCorrectionRequest'));assert(p.turn.length<=BUDGET.narrate.turn);return {proposal:{narration:'Review this draft.',speaker:null,choices:[],proposals:[],summary:'Draft',inventoryCorrection:draft},usage:null}}};
 let r=await E.playTurn({state:s,action:{type:'free',text:language==='en'?'OOC: Inventory correction: missing crystal':'OOC: Corrección de inventario: falta cristal'},narrator:fake,dice:diceRoller([10])});
 assert.deepEqual(r.response.inventoryCorrection,draft);assert.deepEqual(r.state.inventory,before.inventory);assert.deepEqual(r.state.purse,before.purse);assert.equal(r.state.time.elapsedMinutes,before.time.elapsedMinutes);
 s=E.repairInventory(r.state,normalizeCorrection(draft),'Already established').state;
 const i=s.inventory.find(x=>x.details?.kind==='krysta');assert(i&&i.qty===1);assert.deepEqual(i.details,draft.details);assert.equal(s.time.elapsedMinutes,before.time.elapsedMinutes);
 assert.throws(()=>E.repairInventory(s,draft,'Duplicate'),/Inventory correction refused/);
 const changed=E.repairInventory(s,{op:'edit',id:i.id,name:i.name,qty:1,details:{...i.details,assessment:'Not yet appraised'}},'Correct notes').state;
 assert.equal(changed.inventory.find(x=>x.id===i.id).details.assessment,'Not yet appraised');
 s=changed;
 const ctx=E.contextFor(s,{type:'free',text:'I want to appraise the Krysta crystal'},E.affordances(s),[]);assert(ctx.customInventory[0].attested.origin==='Prior mine');
 const p=buildPrompt('interpret',ctx);assert(p.turn.includes('customInventory'));assert(p.turn.length<=BUDGET.interpret.turn);
 s.location.siteId='banking-quarter';r=await E.playTurn({state:s,action:{type:'choice',choiceId:'look:krysta-appraiser'},narrator,dice:diceRoller([10])});s=r.state;
 const examine=E.affordances(s).find(a=>a.id==='appraise:'+i.id);assert(examine?.available);
 const cash=s.purse.bits;r=await E.playTurn({state:s,action:{type:'choice',choiceId:examine.id},narrator,dice:diceRoller([10])});s=r.state;
 assert.equal(s.purse.bits,cash);assert.equal(s.inventory.find(x=>x.id===i.id).examination.status,'examined');assert.equal(r.response.delta.examined[0].id,i.id);
 assert(!E.affordances(s).some(a=>a.id===examine.id));assert.deepEqual(s.quests,before.quests);
 validateState(s,W);
 const coin=E.repairInventory(s,{op:'coins',bits:777},'Attested balance');assert.equal(coin.state.purse.bits,777);assert.equal(coin.response.delta.bits,777-cash);
 assert.throws(()=>E.repairInventory(coin.state,{op:'remove',id:'gear:clothes'},'invalid'),/Inventory correction refused/);
 const removed=E.repairInventory(s,{op:'remove',id:i.id},'Not owned');assert(!removed.state.inventory.some(x=>x.id===i.id));
}
console.log('Inventory corrections: bilingual draft without effects, confirmed unique items, duplicate protection, prompt context, grounded examination, money and removal passed.');
