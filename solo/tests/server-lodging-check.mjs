// A private room is a durable, paid location, independent of sleep and narrative memory.
import { engine, CHARACTER, makeCounter } from './server-helpers.mjs';
import { createMockNarrator } from '../server/lib/narrator/mock.mjs';
import { createProviderNarrator } from '../server/lib/narrator/provider.mjs';
import { epochAt } from '../server/lib/calendar.mjs';
import { diceRoller } from '../server/lib/rng.mjs';
import { editContact } from '../server/lib/contacts.mjs';
import { validateState } from '../server/lib/state.mjs';
import { buildPrompt } from '../server/lib/narrator/prompt.mjs';
const E=engine(),mock=createMockNarrator(),counter=makeCounter(),ok=counter.assert;
const base=lang=>E.createState({characterInput:CHARACTER,startId:'goldwind',language:lang,epoch:epochAt(new Date('2026-12-14T15:00:00Z'))});
const play=(state,action,narrator=mock)=>E.playTurn({state,action:typeof action==='string'?{type:'choice',choiceId:action}:action,narrator,dice:diceRoller([10])});
const free=text=>({type:'free',text});
let s=base('en');s.health.current-=2;
const initial=s.purse.bits,site=s.location.siteId;
editContact(s,E.world,{name:'Test Friend',kind:'friend',role:'Traveler',notes:'An old acquaintance',lead:''});
const rented=await play(s,free('I rent a private room'));
s=rented.state;
ok(s.lodging?.inside&&s.lodging.paidBits===10&&s.purse.bits===initial-10,'private room is priced from the Atlas range and persisted');
ok(s.health.current===s.health.max-2&&rented.response.delta.minutes===5&&!rented.checkpoint,'renting is not sleeping or healing');
ok(!E.affordances(s).some(a=>a.id.startsWith('buy:')||a.id==='rest:inn'||a.id.startsWith('move:')),'private interior has no market or street actions');
ok(E.playerView(s).lodging.inside,'owner sees room in player view');
s=(await play(s,'lodging:leave')).state;
const search='search:local:contact:1';
s=(await play(s,search)).state;
const lead=s.personalContacts[0].siteId;
if(lead!==s.location.siteId)s=(await play(s,'move:'+lead)).state;
s=(await play(s,search)).state;
const guest=s.personalContacts[0].id;
ok(s.npcs[guest].met&&s.lodging.siteId===site&&!s.lodging.inside,'leaving and finding a contact preserves rented district');
const wrong={...mock,async interpret(){return {proposal:{affordance:'rest:inn',intent:'rest',check:null},usage:{}}}};
const prior=await play(s,free('I already have a room at the inn'),wrong);
s=prior.state;ok(s.purse.bits===initial-10&&!s.lodging.inside&&prior.response.action.id!=='rest:inn','mentioning booked room never pays again or sleeps');
const ctx=E.contextFor(s,free('I have a room'),E.affordances(s),[]);
const prompt=JSON.parse(buildPrompt('interpret',ctx).turn);
ok(prompt.state.lodging.paid&&prompt.state.lodging.minutesLeft>0,'room fact remains in bounded prompt');
const rejection={...mock,async narrate(c){const out=await mock.narrate(c);out.proposal.proposals=[];return out;}};
let rejected=(await play(s,'lodging:invite:'+guest,rejection)).state;
ok(!rejected.lodging.invitedId&&!E.affordances(rejected).some(a=>a.id==='lodging:return:'+guest),'no agreement without acceptance');
s=(await play(s,'lodging:invite:'+guest)).state;
ok(s.lodging.invitedId===guest&&!s.lodging.inside,'accepted invitation is stored, movement still up to player');
s=(await play(s,'lodging:return:'+guest)).state;
ok(s.lodging.inside&&s.lodging.guestId===guest&&s.location.siteId===site&&s.purse.bits===initial-10,'return with consenting contact costs nothing');
ok(E.contextFor(s,free('Hello'),E.affordances(s),[]).npcs.map(n=>n.id).join()===guest&&E.playerView(s).localScene.spatialFacts.includes('private inn room'),'only invited NPC is present in room');
validateState(JSON.parse(JSON.stringify(s)),E.world);
s=(await play(s,'talk:'+guest)).state;
s=(await play(s,'lodging:leave')).state;
s=(await play(s,free('I return to my room'))).state;
ok(s.lodging.inside&&!s.lodging.guestId&&s.purse.bits===initial-10,'can return alone without recharging');
const expired={...s,time:{...s.time,elapsedMinutes:s.lodging.expiresAt-1}};
s=(await play(expired,'wait')).state;
ok(!s.lodging&&!E.playerView(s).lodging,'room expires after paid duration');
let es=(await play(base('es'),free('Alquilo un cuarto en la posada'))).state;
ok(es.lodging?.inside&&es.language==='es','Spanish direct booking works');
es=(await play(es,free('Salgo de mi cuarto'))).state;
ok(!es.lodging.inside,'Spanish exit works');
es=(await play(es,free('Regreso a mi cuarto'))).state;
ok(es.lodging?.inside,'Spanish return works');
let calls=0;
const provider=createProviderNarrator({format:'openai',model:'test',apiKey:'test',pricing:{inputPerMTok:1,outputPerMTok:1},fetchImpl:async()=>++calls===1?new Response(null,{status:503}):new Response(JSON.stringify({choices:[{message:{content:'{"affordance":null}'}}],usage:{prompt_tokens:10,completion_tokens:5}}),{status:200})});
await provider.interpret(ctx);ok(calls===2,'transient 503 gets one retry');

// Authored companions and personal contacts share the same invitation path, including private interiors.
for(const lang of ['en','es']){
  const id='local:nell',invite='recruit:'+id;
  let state=base(lang);
  if(state.location.siteId!=='sentinel-docks')state=(await play(state,'move:sentinel-docks')).state;
  // Reproduce a legacy save where Nell is known and already trusts the player.
  Object.assign(state.npcs[id],{met:true,status:'present',placeId:state.location.placeId,siteId:state.location.siteId});
  state.npcs[id].relationship.trust=3;
  let together=(await play(state,invite)).state;
  ok(together.party.companions.includes(id),'Nell can join in public '+lang);
  const relation=JSON.stringify(together.npcs[id].relationship),memory=JSON.stringify(together.npcs[id].memory);
  let apart=(await play(together,'dismiss:'+id)).state;
  ok(apart.history.sceneApart.includes(id)&&!apart.party.companions.includes(id),'dismissal is recorded '+lang);
  ok(E.affordances(apart).some(a=>a.id===invite&&a.available),'reachable former companion can be re-invited '+lang);
  const ask=lang==='es'?'Nell, ¿quieres unirte a mi grupo de nuevo?':'Nell, would you join my party again?';
  const rejoined=await play(JSON.parse(JSON.stringify(apart)),free(ask));
  together=rejoined.state;
  ok(rejoined.response.action?.id===invite&&together.party.companions.filter(n=>n===id).length===1&&!together.history.sceneApart.includes(id),'typed re-invitation restores party once '+lang);
  ok(JSON.stringify(together.npcs[id].relationship)===relation&&JSON.stringify(together.npcs[id].memory)===memory,'rejoining preserves relationship and memory '+lang);
  ok(E.contextFor(together,free('Hello'),E.affordances(together),[]).npcs.some(n=>n.id===id&&n.companion),'GM sees rejoined companion '+lang);
  let away=(await play(together,'dismiss:'+id)).state;
  away.location.siteId='sovereign-harbor';
  ok(!E.affordances(away).some(a=>a.id===invite),'cannot recruit from another district '+lang);
  let low=structuredClone(apart);low.npcs[id].relationship.trust=0;
  ok(E.affordances(low).find(a=>a.id===invite)?.reason==='not_enough_trust','trust gate remains '+lang);
  low=(await play(low,free(ask))).state;
  ok(!low.party.companions.includes(id),'typed invitation cannot bypass trust '+lang);

  const full=structuredClone(apart);
  for(let i=1;i<=3;i++){
    const other='local:rejoin-test-'+i;
    full.npcs[other]={...structuredClone(full.npcs[id]),id:other,name:{en:'Other '+i,es:'Otro '+i},status:'companion'};
    full.party.companions.push(other);
  }
  ok(E.affordances(full).find(a=>a.id===invite)?.reason==='party_full','capacity gate remains '+lang);
  const uncertain=await play(apart,free(lang==='es'?'Quizás Nell se una algún día.':'Maybe Nell will join someday.'));
  ok(!uncertain.state.party.companions.includes(id),'speculation is not a re-invitation '+lang);

  // Explicitly invite the known, non-party NPC into a paid room first, then recruit within it.
  state=apart;
  state=(await play(state,'approach:'+id)).state;
  state=(await play(state,'lodging:rent')).state;
  ok(state.lodging.inside&&!E.affordances(state).some(a=>a.id===invite),'no recruitment of absent guest in private room '+lang);
  state=(await play(state,'lodging:leave')).state;
  state=(await play(state,'lodging:invite:'+id)).state;
  state=(await play(state,'lodging:return:'+id)).state;
  ok(state.lodging.guestId===id&&!state.party.companions.includes(id),'known guest is present but not a companion '+lang);
  ok(E.affordances(state).some(a=>a.id===invite&&a.available),'private guest has same recruit option '+lang);
  const result=await play(state,free(ask));
  ok(result.state.party.companions.includes(id)&&result.state.lodging.guestId===id&&result.state.lodging.inside,'private recruitment does not leave or clear room '+lang);
  ok(result.state.purse.bits===state.purse.bits&&!result.response.check,'joining neither pays nor rolls '+lang);
  validateState(JSON.parse(JSON.stringify(result.state)),E.world);
  // Legacy story agreement was accepted, but the party mutation was never committed.
  // The explicit continuity repair must work even if historic trust is below the recruit threshold.
  const legacy=structuredClone(state);
  legacy.npcs[id].relationship.trust=0;
  const beforeRepair=JSON.stringify({relationship:legacy.npcs[id].relationship,memory:legacy.npcs[id].memory,room:legacy.lodging,purse:legacy.purse,time:legacy.time});
  ok(E.playerView(legacy).companionRepairCandidates.some(n=>n.id===id),'registered Nell guest has explicit party repair '+lang);
  ok(E.affordances(legacy).find(a=>a.id===invite)?.reason==='not_enough_trust','ordinary recruitment still gated '+lang);
  const repair=E.repairRoomGuest(JSON.parse(JSON.stringify(legacy)),id,'party');
  const fixed=repair.state;
  ok(fixed.party.companions.filter(n=>n===id).length===1&&fixed.npcs[id].status==='companion'&&repair.response.action.id==='continuity:companion:'+id,'repair registers party instead of merely presence '+lang);
  ok(JSON.stringify({relationship:fixed.npcs[id].relationship,memory:fixed.npcs[id].memory,room:fixed.lodging,purse:fixed.purse,time:fixed.time})===beforeRepair,'repair preserves relationship, room, money and clock '+lang);
  ok(repair.record.calls.length===0&&repair.response.delta.minutes===0&&!repair.response.check,'no AI, elapsed time or dice '+lang);
  ok(!E.playerView(fixed).companionRepairCandidates.some(n=>n.id===id),'cannot duplicate companion repair '+lang);
  const gone=structuredClone(legacy);gone.npcs[id].status='away';
  ok(!E.playerView(gone).companionRepairCandidates.some(n=>n.id===id),'away guest cannot be added remotely '+lang);
  const separated=structuredClone(legacy);separated.history.sceneApart=[id];separated.npcs[id].companionSeparated=true;
  ok(!E.playerView(separated).companionRepairCandidates.some(n=>n.id===id),'explicit separation cannot be overwritten '+lang);
  const fullRoom=structuredClone(legacy);for(const other of full.party.companions){fullRoom.npcs[other]=structuredClone(full.npcs[other]);fullRoom.party.companions.push(other);}
  ok(!E.playerView(fullRoom).companionRepairCandidates.some(n=>n.id===id),'repair respects party capacity '+lang);
  validateState(JSON.parse(JSON.stringify(fixed)),E.world);

  // A guest, whether a traveling companion or not, no longer makes the paid bed unusable.
  const night=structuredClone(state);
  night.time.elapsedMinutes=13*60; // 21:00, nine hours until first bell
  night.health.current=Math.max(1,night.health.max-2);
  night.health.conditions.push('exhausted');
  const roomBefore=JSON.stringify(night.lodging),purseBefore=night.purse.bits;
  ok(E.affordances(night).some(a=>a.id==='lodging:rest'&&a.available),'eight-hour sleep offered with registered guest '+lang);
  ok(E.affordances(night).find(a=>a.id==='lodging:morning')?.minutes===540,'exact dawn option with guest '+lang);
  const talkOnly=await play(night,free(lang==='es'?'OOC: Quiero que ya sea mañana':'OOC: I want to sleep until morning'));
  ok(talkOnly.state.time.elapsedMinutes===night.time.elapsedMinutes,'OOC cannot skip time '+lang);
  const morning=await play(night,free(lang==='es'?'Quiero que ya sea mañana':'We sleep until morning'));
  ok(morning.response.action?.id==='lodging:morning'&&morning.response.delta.minutes===540&&morning.response.clock.time.hour===6&&morning.response.clock.time.minute===0,'typed dawn advances to exactly 06:00 next day '+lang);
  ok(morning.state.health.current===night.health.max&&!morning.state.health.conditions.includes('exhausted')&&morning.checkpoint?.reason==='rest','nine-hour sleep grants full rest '+lang);
  ok(JSON.stringify(morning.state.lodging)===roomBefore&&morning.state.purse.bits===purseBefore&&!morning.state.party.companions.includes(id),'guest remains, no double payment or unrequested recruitment '+lang);
  const late=structuredClone(result.state);
  late.time.elapsedMinutes=18*60; // 02:00, four hours until dawn
  late.health.current=Math.max(1,late.health.max-2);
  late.health.conditions.push('exhausted');
  const short=await play(late,'lodging:morning');
  ok(short.response.delta.minutes===240&&short.response.clock.time.hour===6&&short.response.clock.time.minute===0,'late-night sleep ends at dawn '+lang);
  ok(short.state.health.current===late.health.current&&short.state.health.conditions.includes('exhausted')&&!short.checkpoint,'short sleep does not grant full recovery or checkpoint '+lang);
  ok(short.state.lodging.guestId===id&&short.state.party.companions.includes(id)&&short.state.purse.bits===late.purse.bits,'companion stays through morning '+lang);
  const eight=await play(night,free(lang==='es'?'Dormimos 8 horas':'We sleep for 8 hours'));
  ok(eight.response.action.id==='lodging:rest'&&eight.response.delta.minutes===480&&eight.state.lodging.guestId===id,'explicit eight-hour shared sleep still works '+lang);
  const nearExpiry=structuredClone(night);nearExpiry.time.elapsedMinutes=nearExpiry.lodging.expiresAt-30;
  const blocked=await play(nearExpiry,free(lang==='es'?'Duermo hasta el amanecer':'Sleep until morning'));
  ok(blocked.response.delta.minutes===0&&blocked.state.purse.bits===nearExpiry.purse.bits&&blocked.state.lodging.guestId===id,'insufficient room time does not wait or charge '+lang);
}

console.log('Lodging checks:',counter.count);
