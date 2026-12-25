import assert from 'node:assert/strict';
import { createWorld } from '../server/lib/world.mjs';
import { createEngine } from '../server/lib/engine.mjs';
import { epochAt } from '../server/lib/calendar.mjs';
import { diceRoller } from '../server/lib/rng.mjs';
import { createMockNarrator } from '../server/lib/narrator/mock.mjs';
import { validateState } from '../server/lib/state.mjs';
import { buildPrompt, BUDGET } from '../server/lib/narrator/prompt.mjs';
import { advanceDirector, directorActions, expireDirector, validateDirector } from '../server/lib/world-director.mjs';
const pair=(en,es=en)=>({en,es});
const sites=['commons-harbor','market','sentinel-docks','hunters-lodge'].map(id=>({id,kind:id==='hunters-lodge'?'venue':'district',...(id==='hunters-lodge'?{entry:'hunters-citadel'}:{}),name:pair(id),label:pair(id)}));
const entry=(id,title,category='factions')=>({id,title:pair(title),category,summary:pair(title+' public summary'),facts:[],sections:[],related:[],aliases:{en:[title],es:[title]},region:'heartland'});
const rumor={ref:'rumors.json#rumor-1',entries:['goldwind'],heardAt:pair('Docks','Muelles'),text:pair('A sailor claims to have seen a strange light.','Un marinero dice haber visto una luz extraña.')};
const projection={schema:'kalvatar-solo-lore/1',worldVersion:'synthetic',entries:[entry('goldwind','Goldwind','place'),entry('jobs-and-wages','Jobs and wages'),entry('hunters','Hunters'),entry('hunters-citadel','Hunters Citadel')],places:[{id:'goldwind',sites,region:'heartland'}],starts:[{id:'goldwind',status:'ready',sites:[{id:'commons-harbor'}]}],economy:{priceList:[]},travel:{modes:[],legs:[],routes:[]},factions:[],rumors:[rumor],homelands:[],peoples:[]};
const W=createWorld(projection),E=createEngine({world:W}),mock=createMockNarrator();
const characterInput={name:'Idem Test',ancestry:'Human',pronouns:'he/him',appearance:'Salt-stiff coat',profession:'scholar',customProfession:'',background:'traveler',customBackground:'',bio:'Came to read old charts.',goal:'Visit the archives.',deathMode:'consequences',attributes:{might:0,finesse:1,endurance:1,intellect:3,insight:2,presence:-1}};
const start=language=>E.createState({characterInput,startId:'goldwind',language,origin:{},epoch:epochAt(new Date('2026-12-19T15:00:00Z'))});
const choose=(state,choiceId,narrator=mock)=>E.playTurn({state,action:{type:'choice',choiceId},narrator,dice:diceRoller([10,10,10])});
const free=(state,text,narrator=mock)=>E.playTurn({state,action:{type:'free',text},narrator,dice:diceRoller([10,10,10])});
for(const lang of ['en','es']){
 let s=start(lang);s.location.siteId='commons-harbor';
 assert.deepEqual(E.playerView(s).worldOpportunities,[]);assert(!s.worldDirector);
 let observed;
 const spy={...mock,narrate(ctx){observed=ctx;return mock.narrate(ctx)}};
 let r=await choose(s,'wait',spy);s=r.state;
 assert.equal(s.worldDirector[0].kind,'dock-tally');
 const id=E.playerView(s).worldOpportunities[0].actionId;
 assert.equal(r.response.delta.director[0].status,'open');
 assert.equal(observed.directorOffer.actionId,id);
 for(const kind of ['interpret','narrate']){
  const p=buildPrompt(kind,observed);assert(p.system.length<=BUDGET[kind].system&&p.turn.length<=BUDGET[kind].turn);
 }
 const snapshot=JSON.parse(JSON.stringify(s));validateState(snapshot,W);
 const before=s.purse.bits;
 r=await free(snapshot,lang==='en'?'I accept the tally job':'Acepto el trabajo de conteo');s=r.state;
 assert.equal(s.purse.bits,before+1);assert.equal(s.workDay.minutes,60);
 assert.equal(s.worldDirector[0].status,'resolved');
 assert.equal(r.response.delta.director[0].status,'resolved');
 assert.equal(E.playerView(s).worldOpportunities.length,0);
 await assert.rejects(()=>choose(s,id),/choice/i);
 // Declining or ignoring does not collect a wage; no hidden action in interpret context.
 const blocked={...mock,interpret(ctx){assert(!ctx.affordances.some(a=>a.id===id));return mock.interpret(ctx)}};
 const notAccepted=await free(snapshot,'I admire the view.',blocked);
 assert.equal(notAccepted.state.purse.bits,before);
 assert.equal(notAccepted.state.worldDirector[0].status,'open');
 r=await choose(snapshot,'move:market');assert.equal(E.playerView(r.state).worldOpportunities.length,0);
 r=await choose(r.state,'move:commons-harbor');assert.equal(E.playerView(r.state).worldOpportunities[0].actionId,id);
 r=await choose(r.state,'wait');r=await choose(r.state,'wait');assert.equal(r.state.worldDirector.find(e=>e.actionId===id||e.id===id.split(':').at(-1)).status,'expired');
 assert(!E.affordances(r.state).some(a=>a.id===id));
 // Cooldown and daily availability: the local public rumor is a genuine, unverified Atlas ref.
 s=start(lang);s.location.siteId='market';r=await choose(s,'wait');s=r.state;
 assert.equal(s.worldDirector[0].kind,'local-rumor');
 r=await choose(s,E.playerView(s).worldOpportunities[0].actionId);s=r.state;
 assert(s.discovered.some(d=>d.ref===rumor.ref&&d.kind==='rumor'));
 assert.equal(s.worldDirector[0].status,'resolved');
 // Lodge notices use the existing legal board, not an invented contract or rank.
 s=start(lang);s.location.siteId='hunters-lodge';r=await choose(s,'wait');s=r.state;
 assert.equal(s.worldDirector[0].kind,'lodge-notice');
 r=await choose(s,E.playerView(s).worldOpportunities[0].actionId);s=r.state;
 assert(s.discovered.some(d=>d.ref==='hunters#/summary'));
 assert.equal(s.worldDirector[0].status,'resolved');assert.deepEqual(s.quests,{});
 // No opportunity on OOC, no advancement from reading a save.
 s=start(lang);s.location.siteId='commons-harbor';s.time.elapsedMinutes=61;
 r=await free(s,'OOC: What time is it?');assert(!r.state.worldDirector);
 const goal=await free(s,'Goal: Find the market');assert(!goal.state.worldDirector);
 // The same scheduling rule is independently safe for private scenes.
 assert.equal(advanceDirector(W,s,{clock:E.playerView(s).clock,turn:1,present:[],offered:E.affordances(s),advanced:true,privateScene:true}),null);
 assert.equal(advanceDirector(W,s,{clock:E.playerView(s).clock,turn:1,present:[],offered:E.affordances(s),advanced:true,pursuing:true}),null);
 // Companion event is only actionable while the actual companion is present.
 s=start(lang);s.location.siteId='market';s.time.elapsedMinutes=61;
 const npc='local:test';s.npcs[npc]={id:npc,entry:null,saveLocal:true,name:pair('Test companion'),role:pair('Companion'),placeId:'goldwind',siteId:'market',status:'companion',met:true,relationship:{trust:0,respect:0,affection:0,grievances:[]},memory:[]};s.party.companions.push(npc);
 const event=advanceDirector(W,s,{clock:E.playerView(s).clock,turn:1,present:[npc],offered:[],advanced:true});s.history.turns=1;
 assert.equal(event.kind,'companion-plan');validateDirector(s,W);
 assert.equal(directorActions(W,s,[],[]).length,0);
 assert.equal(directorActions(W,s,[],[npc])[0].npc,npc);
 s.time.elapsedMinutes=event.expiresAt;expireDirector(s);assert.equal(event.status,'expired');
 const bad=structuredClone(s);bad.worldDirector[0].expiresAt++;assert.throws(()=>validateDirector(bad,W),/director/);
}
console.log('Living World Director: bilingual paid work, explicit acceptance, cooldown, scoped visibility, expiration, rumor evidence, companion presence, OOC, private/objective suppression, validation and prompt limits passed.');
