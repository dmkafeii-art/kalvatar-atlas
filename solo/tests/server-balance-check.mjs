// Check guidance, real engine-owned odds and zero-chance handling. No live narrator calls.
import assert from 'node:assert/strict';
import { createEngine } from '../server/lib/engine.mjs';
import { world, CHARACTER } from './server-helpers.mjs';
import scenario from '../server/fixtures/goldwind-alpha.mjs';
import { epochAt } from '../server/lib/calendar.mjs';
import { diceRoller } from '../server/lib/rng.mjs';
import { createMockNarrator } from '../server/lib/narrator/mock.mjs';
import { resolveCheck, checkProbability, DIFFICULTIES } from '../rules.mjs';
import { validateInterpretation } from '../server/lib/narrator/contract.mjs';
let count=0;
for(const attribute of [-1,0,1,2,3])for(const trained of [false,true])for(const dc of DIFFICULTIES)for(const mode of ['normal','advantage','disadvantage']){
 let wins=0,tries=0;
 for(let a=1;a<=20;a++)for(let b=1;b<=(mode==='normal'?1:20);b++){
   let i=0;const r=resolveCheck({attribute,trained,dc,mode,rollD20:()=>[a,b][i++]});tries++;wins+=Number(r.success);
 }
 assert.equal(checkProbability(attribute+(trained?2:0),dc,mode),wins/tries);count++;
}
const custom=structuredClone(scenario);
custom.beats.push({id:'beat:impossible-test',kind:'quest',minutes:1,at:{placeId:'goldwind',siteId:'sovereign-harbor'},label:{en:'Lift the impossible weight',es:'Levanta el peso imposible'},check:{skill:'athletics',dc:22},success:{text:{en:'Lifted',es:'Levantado'},effects:[]},failure:{text:{en:'The weight stays put.',es:'El peso no se mueve.'},effects:[]}});
const E=createEngine({world:world(),scenarios:[custom]});
const mock=createMockNarrator();
let narrations=0;
const narrator={...mock,async interpret(){return {proposal:{affordance:null,intent:'test a weight',check:{skill:'athletics',dc:22,mode:'normal',stakes:'harm',reason:'too heavy'}},usage:{}}},async narrate(ctx){narrations++;return mock.narrate(ctx)}};
for(const language of ['en','es']){
 const state=E.createState({characterInput:CHARACTER,origin:{},startId:'goldwind',language,epoch:epochAt(new Date('2026-12-14T15:00:00Z'))});
 const action={type:'free',text:language==='en'?'I try to lift the weight.':'Intento levantar el peso.'};
 const view=E.playerView(state),choice=view.actions.find(a=>a.id==='beat:impossible-test');
 assert.ok(choice&&!choice.available&&choice.reason==='impossible_check'&&choice.check.probability===0);
 assert.ok(!view.choices.some(a=>a.id===choice.id));
 const ctx=E.contextFor(state,action,E.affordances(state),[]);
 assert.equal(ctx.allowed.maxDCBySkill.athletics,19);
 const normal=validateInterpretation({check:{skill:'athletics',dc:13,mode:'advantage',stakes:'harm'}},ctx);
 assert.equal(normal.value.check.mode,'normal');
 for(const resume of [null,{action,selected:null,check:{skill:'athletics',dc:22,mode:'normal',stakes:'harm'}}]){
  const r=await E.playTurn({state,action,narrator,dice:diceRoller([20]),deferChecks:true,resume});
  assert.ok(!r.pending&&r.response.check===null&&r.record.dice.length===0);
  assert.equal(r.response.delta.minutes,0);assert.deepEqual(r.state.health,state.health);
  assert.equal(r.state.purse.bits,state.purse.bits);assert.equal(r.response.speaker,null);
  assert.ok(r.response.narration.includes(language==='en'?'beyond what you can accomplish':'fuera de tu alcance'));
 }
 const expert=E.createState({characterInput:{...CHARACTER,attributes:{...CHARACTER.attributes,might:2,insight:0}},origin:{},startId:'goldwind',language,epoch:epochAt(new Date('2026-12-14T15:00:00Z'))});
 const staged=await E.playTurn({state:expert,action,narrator,dice:diceRoller([20]),deferChecks:true});
 assert.ok(staged.pending&&staged.pending.check.dc===22&&staged.pending.modifier===2);
 const r=await E.playTurn({state:expert,action,narrator,dice:diceRoller([20]),resume:staged.pending});
 assert.equal(r.response.check.total,22);assert.equal(r.response.check.success,true);
}
assert.equal(narrations,2,'Only actual rolled checks invoke narration');
console.log(count+' exact probability combinations and bilingual impossible-check scenarios passed.');
