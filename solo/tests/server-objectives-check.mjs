import assert from 'node:assert/strict';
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

const forbidden={id:'no-calls',interpret(){throw new Error('unexpected interpretation')},narrate(){throw new Error('unexpected narration')}};
const play=(state,text,n=narrator)=>E.playTurn({state,action:{type:'free',text},narrator:n,dice:diceRoller([10,10,10])});
const choose=(state,choiceId)=>E.playTurn({state,action:{type:'choice',choiceId},narrator,dice:diceRoller([10,10,10])});
for(const lang of ['en','es']){
 const start=()=>E.createState({characterInput,startId:'goldwind',language:lang,origin:{},epoch:epochAt(new Date('2026-12-19T15:00:00Z'))});
 let s=start();
 assert.equal(activeObjective(s),null,'legacy save requires no field');
 const initial=structuredClone(s);
 // An explicit command is private bookkeeping, even when its text contains parentheses.
 let r=await play(s,lang==='en'?'Goal: Find the market (today)':'Objetivo: Busca el market (hoy)',forbidden);
 s=r.state;assert.equal(activeObjective(s).attempts,0);
 assert.equal(r.record.calls.length,0);assert.equal(r.response.action.kind,'ooc');
 assert.equal(s.time.elapsedMinutes,initial.time.elapsedMinutes);assert.deepEqual(s.inventory,initial.inventory);assert.deepEqual(s.purse,initial.purse);
 const oldGoal=activeObjective(s).id;
 r=await play(s,lang==='en'?'Goal: pause':'Objetivo: pausar',forbidden);s=r.state;assert.equal(activeObjective(s),null);
 r=await play(s,lang==='en'?'Goal: resume':'Objetivo: reanudar',forbidden);s=r.state;assert.equal(activeObjective(s).id,oldGoal);
 r=await play(s,lang==='en'?'Goal: complete':'Objetivo: completar',forbidden);s=r.state;
 assert.equal(activeObjective(s),null);assert.equal(s.objectives[0].status,'completed');assert.equal(s.time.elapsedMinutes,initial.time.elapsedMinutes);
 // Affirmative search is captured; plain talk and OOC do not silently create a goal.
 s=start();assert.equal(autoObjective(s,'Where is the market?',1),null);assert.equal(autoObjective(s,'I do not want to find the market',1),null);assert.equal(autoObjective(s,'"I am looking for the market"',1),null);
 r=await play(s,'OOC: I am looking for the market');assert.equal(activeObjective(r.state),null);
 s=start();
 r=await play(s,lang==='en'?'I am looking for the Krystawrights Guild.':'Estoy buscando el gremio de Krysta.');
 s=r.state;assert.equal(activeObjective(s).kind,'krysta');assert.equal(activeObjective(s).milestones[0].kind,'contact');
 assert(s.npcs[KRYSTA_APPRAISER_ID].met);
 assert.equal(objectiveLead(W,s,E.affordances(s)),'talk:'+KRYSTA_APPRAISER_ID);
 assert(r.response.choices.some(a=>a.id==='talk:'+KRYSTA_APPRAISER_ID));
 r=await choose(s,'talk:'+KRYSTA_APPRAISER_ID);s=r.state;assert.equal(activeObjective(s).milestones.length,2);
 // Repeated contact without a new result counts as attempts, not progress.
 for(let n=0;n<3;n++)s=(await choose(s,'talk:'+KRYSTA_APPRAISER_ID)).state;
 assert.equal(activeObjective(s).milestones.length,2);assert.equal(activeObjective(s).attempts,3);
 const ctx=E.contextFor(s,{type:'free',text:lang==='en'?'Where do I go for the Krysta appraisal?':'¿Dónde puedo tasar la Krysta?'},E.affordances(s),[]);
 assert.equal(ctx.objective.stalled,true);assert.equal(ctx.pacing,'possible_stall');assert.equal(ctx.objective.lead,null);assert(ctx.objective.tried.includes('talk:'+KRYSTA_APPRAISER_ID));
 for(const kind of ['interpret','narrate']){
  const p=buildPrompt(kind,ctx);const g=JSON.parse(p.turn).state.objective;
  assert(g.stalled);assert(p.system.length<=BUDGET[kind].system&&p.turn.length<=BUDGET[kind].turn);
 }
 const quiet=E.contextFor(s,{type:'free',text:'I admire the view.'},E.affordances(s),[]);
 assert(!quiet.objective.engaged&&!quiet.objective.stalled);
 // History rolls off, but the tracker and validated contact are still there.
 for(let n=0;n<14;n++)s=(await play(s,lang==='en'?'I admire the view.':'Admiro el paisaje.')).state;
 assert.equal(activeObjective(s).milestones.length,2);
 assert.equal(activeObjective(s).attempts,3);
 assert(!s.history.recent.some(h=>h.turn===1));
 assert.equal(objectiveLead(W,s,E.affordances(s)),null,'a tried contact is not repeatedly recommended after stalling');
 validateState(s,W);
 // Pause removes automatic objective steering, while actual game actions are still available.
 s=(await play(s,'Goal: pause',forbidden)).state;assert.equal(objectiveLead(W,s,E.affordances(s)),null);
 s=(await play(s,'Goal: resume',forbidden)).state;assert.equal(activeObjective(s).milestones.length,2);
 s=(await play(s,'Goal: Find the market',forbidden)).state;
 assert.equal(s.objectives.find(g=>g.kind==='krysta').status,'paused');
 assert.equal(objectiveLead(W,s,E.affordances(s)),'move:market');
 s=(await choose(s,'move:market')).state;
 assert.equal(activeObjective(s).milestones[0].kind,'arrival');
 assert.equal(s.location.siteId,'market');
 assert.equal(activeObjective(s).status,'active','arrival does not automatically complete a personal objective');
 const corrupted=structuredClone(s);corrupted.objectives[0].attempts=-1;
 assert.throws(()=>validateState(corrupted,W),/objective/);
}
console.log('Persistent objectives: bilingual lifecycle, zero-model commands, real engine milestones, stale history, stall detection, optional steering and validation passed.');
