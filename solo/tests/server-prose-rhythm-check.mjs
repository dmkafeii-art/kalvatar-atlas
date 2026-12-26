import assert from 'node:assert/strict';
import {proseDirection} from '../server/lib/narrator/prose.mjs';
import {buildPrompt} from '../server/lib/narrator/prompt.mjs';

const ctx={action:{type:'free'},input:{inCharacter:'Aquí está.'},npcs:[{id:'a'}],resolution:{dialogue_director:{npc:'a'}}};
const cue=(...replies)=>proseDirection({...ctx,replies});
assert.equal(cue('Sonríe, sonríe.','Silencio.'),null);
assert.equal(cue('“She smiles.”','«Sonríe.»','—Sonríe.'),null);
assert.equal(cue('She nods.','She nods.','A.','B.','C.'),null);
assert.match(cue('Bajó la voz.','Baja la voz.'),/lowered voices/);
assert.match(cue('«¿Vienes?»','“Ready?”'),/closing question/);
assert.equal(cue('«¿Vienes?»','Aquí.'),null);
const repeated={...ctx,replies:['SECRET smiles.','SECRET smiled.']};
assert.doesNotMatch(proseDirection(repeated),/SECRET/);
for(const change of [{npcs:[]},{input:{inCharacter:'No, para.'}},{input:{outOfCharacter:['OOC']}},{action:{type:'direction'}}])
  assert.equal(proseDirection({...repeated,...change}),null);
for(const flag of ['check','signal','direction','oocOnly'])
  assert.equal(proseDirection({...repeated,resolution:{...ctx.resolution,[flag]:true}}),null);
for(const inCharacter of ['Me siento sola','I feel alone'])
  assert.match(proseDirection({...ctx,input:{inCharacter}}),/own words/);

const {labContext,LAB_STYLES}=await import('../server/lib/narrator/lab.mjs');
for(const lang of ['es','en'])for(const style of LAB_STYLES){
  const scene=labContext('prose-rhythm',lang,style);
  const p=buildPrompt('narrate',scene), plain=buildPrompt('narrate',{...scene,replies:[]});
  const packed=JSON.parse(p.turn), d=packed.state.resolution.dialogue_director;
  assert.match(d.rhythm,/smiles.*closing question/);
  assert.ok(p.estimate.inputTokens<7200);
  delete d.rhythm;
  assert.deepEqual(packed,JSON.parse(plain.turn));
  assert.equal(p.system,plain.system);
  assert.doesNotMatch(buildPrompt('interpret',scene).turn,/"rhythm":/);
}
console.log('Prose rhythm OK');
