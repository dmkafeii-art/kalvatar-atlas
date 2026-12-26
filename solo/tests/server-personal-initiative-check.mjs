import assert from 'node:assert/strict';
import {personalInitiative, noteOpportunity} from '../server/lib/personal-initiative.mjs';
import {rememberSaid,validateSaid} from '../server/lib/intimate-voice.mjs';
const n={id:'a',saveLocal:true}, opts={day:3,alone:true,partner:true};
const ctx={preferences:{romance:'private'},action:{type:'free'},input:{inCharacter:'Buenos días.'},
  resolution:{unasked:'existing slot',dialogue_director:{npc:n.id}},npcs:[n]};
const ask=(patch={},changes={})=>personalInitiative({...ctx,...patch},n,{...opts,...changes});
rememberSaid(n,['confidence'],2);
assert.match(ask().rule,/confidence/);
for(const patch of [{npcs:[]},{npcs:[n,{}]},{preferences:{romance:'off'}},{action:{type:'choice'}},
  {resolution:{...ctx.resolution,dialogue_director:{npc:'b'}}},{resolution:{...ctx.resolution,scene_director:{}}},
  ...['No.','Espera','¿Vamos?','I love you','I feel alone','Stop.'].map(inCharacter=>({input:{inCharacter}}))])
  assert.equal(ask(patch),null);
for(const patch of [{day:2},{day:6},{alone:false},{partner:false},{quiet:true}])assert.equal(ask({},patch),null);
assert.match(ask({},{mood:'wary'}).rule,/need/);
const cue=ask();
noteOpportunity(n,cue);
assert.equal(ask(),null);
const valid=x=>validateSaid(x,()=>{throw Error('invalid')});
valid(JSON.parse(JSON.stringify(n)));
assert.throws(()=>valid({...n,said:{confidence:{first:2,last:2,offered:'yes'}}}));
rememberSaid(n,['confidence'],3);
noteOpportunity(n,cue);
assert.ok(ask({},{day:4}));
rememberSaid(n,['sorry'],3);
assert.equal(ask({},{day:4}),null);
rememberSaid(n,['sorry'],4);
assert.match(ask({},{day:5}).rule,/forgiveness/);
rememberSaid(n,['love'],5);
assert.match(ask({},{day:6}).rule,/reciprocity/);
rememberSaid(n,['refusal'],5);
assert.equal(ask({},{day:6}),null);
console.log('Personal initiative OK');
