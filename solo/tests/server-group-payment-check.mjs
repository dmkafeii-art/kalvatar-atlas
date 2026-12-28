// Named multi-recipient payments: no live provider and no production saves.
import assert from 'node:assert/strict';
import {engine,CHARACTER} from './server-helpers.mjs';
import {groupPaymentIntent,registerPerson} from '../server/lib/continuity.mjs';
import {notAnAct} from '../server/lib/engine.mjs';
import {epochAt} from '../server/lib/calendar.mjs';
import {diceRoller} from '../server/lib/rng.mjs';
const E=engine(),parse=s=>groupPaymentIntent(s,{judge:notAnAct});
const es='*le pago 10 tides a Didi y 10 tides a Merit* "tengan, oficialmente son mias" *digo en broma* "mi amor... hace cuanto que no saben nada de ti?"';
const en='*I pay Didi 10 tides and Merit 10 tides* "Here you go!" "How long has it been?"';
for(const line of [es,en,'Le pago 1 Ancla a Didi y 1 Ancla a Merit.','I pay 10 tides to Didi and 10 tides to Merit.'])assert.deepEqual(parse(line),[{name:'didi',bits:100},{name:'merit',bits:100}],line);
for(const line of ['"Le pago 10 tides a Didi y 10 tides a Merit"','¿Le pago 10 tides a Didi y 10 tides a Merit?','Mañana le pago 10 tides a Didi y 10 tides a Merit','No le pago 10 tides a Didi y 10 tides a Merit','Le pago 10 tides a Didi y Merit','Si le pago 10 tides a Didi y 10 tides a Merit'])assert.equal(parse(line),null,line);
let seen;
const dm={id:'group-pay-test',live:false,async interpret(){return {proposal:{affordance:null,intent:'talk',check:null},usage:{}}},async narrate(ctx){seen=ctx;return {proposal:{speaker:null,speech:[],choices:[],proposals:[],summary:'A brief response.',narration:'The conversation continues around the table.'},usage:{}}}};
const play=(s,text)=>E.playTurn({state:structuredClone(s),action:{type:'free',text},narrator:dm,dice:diceRoller([10])});
for(const lang of ['es','en']){
  const s=E.createState({characterInput:CHARACTER,startId:'goldwind',language:lang,origin:{},epoch:epochAt(new Date('2026-12-19T15:00:00Z'))});
  s.purse.bits=500;delete s.purse.coins;
  const add=name=>{let n=registerPerson(s,{name,role:{en:'Companion',es:'Acompañante'},...s.location,turn:0,limit:100,status:'companion'});s.party.companions.push(n.id);return n.id};
  const didi=add('Didi'),merit=add('Merit');
  s.history.focus=didi;
  let r=await play(s,lang==='es'?es:en);
  assert.equal(r.state.purse.bits,300,lang+' debit exactly 200');
  assert.equal(r.response.delta.bits,-200);
  assert.equal(r.response.action.id,'pay:group');
  assert.ok(seen.resolution.groupPayment.done);
  for(const id of [didi,merit])assert.ok(r.state.npcs[id].memory.some(m=>m.text==='Received 100 Bits from the player.'));
  assert.ok(r.response.narration.includes('Didi')&&r.response.narration.includes('Merit'));
  const short=structuredClone(s);short.purse.bits=150;
  r=await play(short,lang==='es'?es:en);assert.equal(r.state.purse.bits,150);assert.equal(seen.resolution.groupPayment.done,false);
  const absent=structuredClone(s);absent.party.companions=absent.party.companions.filter(id=>id!==merit);absent.npcs[merit].status='gone';
  r=await play(absent,lang==='es'?es:en);assert.equal(r.state.purse.bits,500);assert.equal(seen.resolution.groupPayment.done,false);
  r=await play(s,lang==='es'?'Le pago 10 mareas a Didi y 10 mareas a Didi.':'I pay 10 tides to Didi and 10 tides to Didi.');assert.equal(r.state.purse.bits,500);
}
console.log('Group payment checks passed in both languages.');
