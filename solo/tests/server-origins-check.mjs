import assert from 'node:assert/strict';
import '../../origins.js';
const {questions,derive}=globalThis.KalvatarOrigins;
const ctx={lang:'en',people:[{id:'humans',label:'Humans'},{id:'elves',label:'Elves'}],homes:[{id:'goldwind',label:'Goldwind',homeland:false},{id:'bonewilds',label:'The Bonewilds'}]};
const a={race:'humans',home:'goldwind',family:'unknown',guardian:'orphanage',childhood:'orphanage',talent:'quick',mentor:'artisan',event:'journey',profession:'hunter',ambition:'home'};
assert.equal(questions(a,ctx).length,10);
assert(!questions(a,ctx)[3].options.some(x=>x.id==='parents'));
assert(questions(a,ctx)[4].options.some(x=>x.id==='orphanage'));
assert(!questions({...a,guardian:'alone'},ctx)[4].options.some(x=>x.id==='orphanage'));
const r=derive(a,ctx);
assert.equal(r.peopleId,'humans');assert.equal(r.homelandId,null);assert.equal(r.background,'orphan');assert(r.bio.includes('Goldwind'));
assert.deepEqual(r.trained.slice(0,2),['awareness','survival']);
assert.equal(derive({...a,home:'bonewilds'},ctx).homelandId,'bonewilds');
assert.deepEqual(derive({...a,race:'elves'},ctx).attributes,r.attributes);
assert.deepEqual(derive(a,ctx),r);
let count=0;
for(const lang of ['en','es'])for(const family of questions(a,ctx)[2].options)for(const profession of questions(a,ctx)[8].options)for(const talent of questions(a,ctx)[5].options){
 const v=derive({...a,family:family.id,profession:profession.id,professionText:'Explorer',talent:talent.id},{...ctx,lang});
 assert.deepEqual(Object.values(v.attributes).sort((a,b)=>a-b),[-1,0,1,1,2,3]);
 assert.equal(v.trained.length,4);assert.equal(new Set(v.trained).size,4);assert(v.bio.length<=1600&&v.goal.length<=300);count++;
}
assert.equal(derive({...a,race:'custom',raceText:'Traveler',home:'custom',homeText:'A forgotten isle',ambition:'custom',ambitionText:'Find a friend'},ctx).goal,'Find a friend');
console.log(count+' bilingual life paths validated');
import {createCharacter,PROFESSIONS,SKILLS} from '../character.mjs';
import {validateAttributes} from '../rules.mjs';
for(const profession of questions(a,ctx)[8].options){
 const v=derive({...a,profession:profession.id,professionText:'Explorer'},ctx);
 validateAttributes(v.attributes);
 assert.deepEqual(v.trained.slice(0,PROFESSIONS[v.profession].trained.length),PROFESSIONS[v.profession].trained);
 assert(v.trained.every(k=>Object.hasOwn(SKILLS,k)));
 const character=createCharacter({name:'Origins Test',deathMode:'consequences',appearance:'',ancestry:v.race,profession:v.profession,customProfession:v.customProfession,background:v.background,bio:v.bio,goal:v.goal,attributes:v.attributes,electiveSkills:v.electiveSkills});
 assert.equal(character.trained.length,4);
}
console.log('All ten professions accepted by real character rules');
// Catalog browsing is deterministic, limited to six items, and accent insensitive.
const {catalogPage}=globalThis.KalvatarOrigins;
const entries=Array.from({length:15},(_,i)=>({id:String(i),label:{en:'Port '+i,es:'Puerto '+i},description:{en:'Northern sea',es:'Región marítima'}}));
assert.equal(catalogPage(entries,'',0,'en').items.length,6);
assert.equal(catalogPage(entries,'',1,'en').items[0].id,'6');
assert.equal(catalogPage(entries,'',999,'en').page,2);
assert.equal(catalogPage(entries,'',-3,'en').page,0);
assert.equal(catalogPage(entries,'region maritima',0,'es').total,15);
assert.equal(catalogPage(entries,'puerto 14',0,'es').items[0].id,'14');
assert.equal(catalogPage(entries,'nothing matches',0,'en').total,0);
console.log('7 catalog pagination and bilingual search checks passed');
