// Owner-approved personalities: registry, actual narrator context and save-local identity boundaries.
import assert from 'node:assert/strict';
import {npcPersonality,NPC_PERSONALITY_IDS} from '../server/lib/npc-personalities.mjs';
import {npcIdentity} from '../server/lib/living-world.mjs';
import {contactPortrayal} from '../server/lib/contacts.mjs';
import {buildPrompt,BUDGET} from '../server/lib/narrator/prompt.mjs';
import {readFileSync} from 'node:fs';
const atlas=JSON.parse(readFileSync(new URL('../../entries.json',import.meta.url),'utf8'));
assert.equal(NPC_PERSONALITY_IDS.length,49);
for(const id of NPC_PERSONALITY_IDS){
 assert(atlas.some(e=>e.id===id&&['folk','outlaws'].includes(e.category)),id+' references actual Atlas named character');
 const npc={id:'canon:'+id,entry:id,saveLocal:false};
 for(const lang of ['en','es']){
   const profile=npcPersonality(id,lang);
   assert(profile&&profile.length<600&&npcIdentity(npc,lang).portrayal===profile);
   assert.equal(npcIdentity(npc,lang).romanceAllowed,false);
 }
 assert.notEqual(npcPersonality(id,'en'),npcPersonality(id,'es'));
}
assert.match(npcPersonality('captain-bramgard'),/Drunk almost all the time since the Kraken's Maw/);
assert.match(npcPersonality('albion-tempest'),/terrifying, exceptional sight/);
assert.match(npcPersonality('titania-and-the-iron-swan'),/mundane city errands/);
assert.match(npcPersonality('johann-faust'),/Jovial, gallant and roguish/);
assert.match(npcPersonality('johann-faust','es'),/Jovial, galante y pícaro/);
assert.match(npcPersonality('johann-faust'),/disciplined when duty calls/);
assert.match(npcPersonality('radan-sunmere'),/Luck sometimes fails him/);
assert.match(npcPersonality('lysandra-vellune'),/Do not announce feelings/);
assert.match(npcPersonality('horace-goldspire'),/allow players to draw their own conclusions/);
assert.match(npcPersonality('khaz-aimar-maa-iq'),/gives his word it is sacred/);
assert.match(npcPersonality('renna-quill'),/private joke/);
assert.match(npcPersonality('julian-fell'),/brave when it counts/);
assert.match(npcPersonality('kalivos-durant'),/Imposing without theatrics/);
assert.equal(npcPersonality('house-vanris'),null);
assert.match(npcPersonality('noel'),/comforts others even when she herself is hurting/);
assert.match(npcPersonality('ninthalarion'),/humor is largely accidental/);
assert.match(npcPersonality('augustin-fell'),/Never lies/);
assert.match(npcPersonality('odessa-braith'),/genuine Hunter talent/);
assert.match(npcPersonality('zophiel'),/professional loyalty to Kalivos Durant/);
assert.equal(npcPersonality('constructor'),null);
assert.equal(npcIdentity({id:'local:other',entry:'dante',saveLocal:true}),null);
assert.equal(npcIdentity({id:'canon:andy-lodge-clerk',entry:'andy-lodge-clerk',saveLocal:false}).age,15);
const contact={id:'local:contact:1',atlasId:'dante',kind:'other',stage:'met',notes:'Fixture: existing personal acquaintance.'};
for(const language of ['en','es']){
 const state={language,personalContacts:[contact]};
 const identity=contactPortrayal(state,contact.id);
 assert.equal(identity.portrayal,npcPersonality('dante',language));
 assert.equal(identity.contactNotes,contact.notes);
 assert.equal(identity.saveLocal,true);
 assert(!('romanceAllowed' in identity));
 assert.equal(contactPortrayal({...state,personalContacts:[{...contact,stage:'lead'}]},contact.id),null);
 const unlinked=contactPortrayal({...state,personalContacts:[{...contact,atlasId:null}]},contact.id);
 assert.equal(unlinked.portrayal,contact.notes);
 assert(!('atlasRef' in unlinked));
 const ctx={language,npcs:[{id:contact.id,name:'Dante',role:'Hunter',identity,companion:false,relationship:{trust:0,respect:0,affection:0},memory:[]}],strangers:[],place:{id:'goldwind'},localScene:{},conversation:{focus:{id:contact.id}},lore:[],quests:[],action:{type:'choice',choiceId:'talk:'+contact.id},recent:[],allowed:{},affordances:[],inventory:[],resolution:{}};
 for(const kind of ['interpret','narrate']){
  const p=buildPrompt(kind,ctx);
  const packed=JSON.parse(p.scene).scene;
  assert.equal(packed.npcs[0].identity.portrayal,identity.portrayal);
  assert(!p.scene.includes(npcPersonality('titania-and-the-iron-swan',language)));
  assert(p.system.length<=BUDGET[kind].system&&p.scene.length<=BUDGET[kind].scene&&p.turn.length<=BUDGET[kind].turn);
 }
}
console.log('49 bilingual NPC profiles, canonical references, scene prompt scope and save-local contact checks passed.');
