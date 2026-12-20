import assert from 'node:assert/strict';
import '../origins.js';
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
