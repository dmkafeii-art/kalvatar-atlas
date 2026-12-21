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
import {createCharacter,PROFESSIONS,SKILLS,LIFE_PATH_CHOICES,normalizeLifePath} from '../character.mjs';
import {validateAttributes} from '../rules.mjs';
for(const profession of questions(a,ctx)[8].options){
 const v=derive({...a,profession:profession.id,professionText:'Explorer'},ctx);
 validateAttributes(v.attributes);
 assert.deepEqual(v.trained.slice(0,PROFESSIONS[v.profession].trained.length),PROFESSIONS[v.profession].trained);
 assert(v.trained.every(k=>Object.hasOwn(SKILLS,k)));
 const character=createCharacter({name:'Origins Test',deathMode:'consequences',appearance:'',ancestry:v.race,profession:v.profession,customProfession:v.customProfession,background:v.background,bio:v.bio,goal:v.goal,attributes:v.attributes,electiveSkills:v.electiveSkills,lifePath:v.lifePath});
 assert.deepEqual(character.lifePath,v.lifePath);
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

// Every choice is accepted by the server and no untrusted keys can grant benefits.
const allQuestions=questions({...a,family:'trade'},ctx);
for(const [key,ids] of Object.entries(LIFE_PATH_CHOICES)){
 assert.deepEqual(new Set(ids),new Set(allQuestions.find(q=>q.id===key).options.map(o=>o.id)));
}
assert.deepEqual(normalizeLifePath(r.lifePath),r.lifePath);
assert.equal(normalizeLifePath(undefined),null);
assert.throws(()=>normalizeLifePath({...r.lifePath,wealth:10000}));
assert.throws(()=>normalizeLifePath({...r.lifePath,mentor:'emma-lindholm'}));
assert.throws(()=>normalizeLifePath({...r.lifePath,guardian:'alone'}));
const {livingProfile,originActions}=globalThis.KalvatarOrigins;
assert.equal(livingProfile(null,'en'),null);
assert.equal(livingProfile(r.lifePath,'es').ties[0].kind,'friend');
assert.equal(livingProfile({...r.lifePath,mentor:'self'},'en').ties.length,2);
assert(livingProfile(r.lifePath,'es').memories.some(m=>m.label==='Un maestro artesano'));
const actions=[{id:'work:hour',available:true},{id:'lodge:board',available:true},{id:'move:commons-harbor',available:false},{id:'buy:fake',available:true}];
assert.deepEqual(originActions(r.lifePath,'hunter',actions).map(x=>x.id),['work:hour','lodge:board']);
assert.deepEqual(originActions(null,'hunter',actions),[]);
// Repeated identical requests are advisory and clear on actual progress or other action.
import {requestSignature,repeatedRequest,updateRequestStall} from '../server/lib/request-stall.mjs';
const cast={history:{},location:{placeId:'goldwind',siteId:'commons-harbor'}};
const action={type:'free'},input={inCharacter:'I ask for the written appraisal.',outOfCharacter:[]};
assert.equal(requestSignature('¡Pido la tasación!'),requestSignature('pido la tasacion'));
assert.equal(requestSignature('Good morning'),null);
let next=structuredClone(cast);
updateRequestStall(cast,next,input,action);
assert.equal(next.history.requestStall.count,1);
assert.equal(repeatedRequest(next,input,action).count,2);
let again=structuredClone(next);
updateRequestStall(next,again,input,action);
assert.equal(again.history.requestStall.count,2);
assert.equal(repeatedRequest(again,{...input,outOfCharacter:['OOC']},action),null);
assert.equal(repeatedRequest(again,input,{type:'choice'}),null);
let resolved=structuredClone(again);updateRequestStall(again,resolved,input,action,{resolved:true});assert.equal(resolved.history.requestStall,undefined);
let changed=structuredClone(again);changed.location.siteId='hunters-lodge';updateRequestStall(again,changed,input,action);assert.equal(changed.history.requestStall,undefined);
// The director prefers a real, registered personal lead when one exists and does not create a contact.
import {advanceDirector,directorActions,directorView,validateDirector,resolveDirector} from '../server/lib/world-director.mjs';
const directorWorld={lore:{rumors:[]},entry:()=>null,isPlace:x=>x==='goldwind',siteOf:()=>({})};
const base={status:'active',health:{current:10},time:{elapsedMinutes:60},location:{placeId:'goldwind',siteId:'commons-harbor'},history:{turns:3},character:{lifePath:r.lifePath},party:{companions:[]},npcs:{},discovered:[],personalContacts:[{id:'local:contact:1',kind:'mentor',placeId:'goldwind',stage:'unsearched'}]};
const search={id:'search:local:contact:1',kind:'contact',contactId:'local:contact:1',contactSite:'hunters-lodge',available:true,minutes:15,label:{en:'Ask around',es:'Pregunta'},outcome:{effects:[]}};
const args={clock:{dayOfStory:1},turn:3,offered:[search],advanced:true};
const noProfile=structuredClone(base);delete noProfile.character.lifePath;assert.equal(advanceDirector(directorWorld,noProfile,args),null);
const noAction=structuredClone(base);assert.equal(advanceDirector(directorWorld,noAction,{...args,offered:[]}),null);
const offer=advanceDirector(directorWorld,base,args);assert.equal(offer.kind,'origin-contact');assert.equal(base.personalContacts[0].stage,'unsearched');validateDirector(base,directorWorld);
const suggested=directorActions(directorWorld,base,[search],[]);assert.equal(suggested.length,1);assert.equal(suggested[0].contactId,search.contactId);assert.equal(directorView(base,suggested)[0].kind,'origin-contact');
resolveDirector(base,suggested[0]);assert.equal(offer.status,'resolved');validateDirector(base,directorWorld);
console.log('Life-path validation, real action filters, request stall, and personal opportunity regressions passed');
