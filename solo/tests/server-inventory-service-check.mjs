// Real D1-compatible API: owner/version/origin, idempotent commit, audit, quota and Retcon.
import assert from 'node:assert/strict';
import {makeService,signIn,client,CHARACTER,rid} from './server-helpers.mjs';
let testClock=Date.now();
const now=()=>testClock;
const {db,service}=makeService({now});
const cookie=signIn(db,{email:'inventory@example.test'}).cookie;
const a=client(service,cookie),b=client(service,signIn(db,{email:'other-inventory@example.test'}).cookie);
const created=await a.post('/api/solo/saves',{requestId:rid(),character:CHARACTER,startId:'goldwind',language:'en'});
assert.equal(created.status,201);
const path='/api/solo/saves/'+created.body.save.id,initial=created.body.view;
const version=created.body.save.version,quota=(await a.get('/api/solo/session')).body.quotas;
assert((await a.get('/api/solo/session')).body.features.inventoryCorrection);
const correction={op:'add',name:{en:'Synthetic crystal',es:'Cristal de prueba'},qty:1,details:{kind:'krysta',description:'Transparent',origin:'Unknown',acquisition:'Attested prior possession',documentation:'',assessment:''}};
const req={requestId:rid(),expectedVersion:version,confirmed:true,reason:'Synthetic history correction',correction};
assert.equal((await b.post(path+'/inventory',req)).status,404);
assert.equal((await a.post(path+'/inventory',req,{Origin:'https://evil.example'})).status,403);
assert.equal((await a.post(path+'/inventory',{...req,confirmed:false})).status,400);
assert.equal((await a.post(path+'/inventory',{...req,expectedVersion:version+1})).status,409);
let r=await a.post(path+'/inventory',req);assert.equal(r.status,200);
assert.equal(r.body.turn.action.kind,'inventory-correction');
assert(r.body.save.retconAvailable);assert.equal(r.body.view.inventory.length,initial.inventory.length+1);
assert.equal(r.body.view.clock.time.hour,initial.clock.time.hour);assert.equal(r.body.view.purse.bits,initial.purse.bits);
assert.equal((await a.get('/api/solo/session')).body.quotas.turnsToday,quota.turnsToday);
assert((await a.post(path+'/inventory',req)).body.replayed);
assert.equal((await a.post(path+'/inventory',{...req,reason:'different'})).status,409);
assert.equal((await a.post(path+'/inventory',{...req,requestId:rid(),expectedVersion:r.body.version})).body.error,'inventory_duplicate');
const journal=await a.get(path+'/turns');assert.equal(journal.body.turns[0].turn.action.kind,'inventory-correction');
const item=r.body.view.inventory.find(i=>i.details?.kind==='krysta');assert(item.details.description==='Transparent');
assert((await a.get(path)).body.view.inventory.some(i=>i.id===item.id));
let undo=await a.post(path+'/retcon',{requestId:rid(),expectedVersion:r.body.version,reason:'Undo correction'});
assert.equal(undo.status,200);assert(!undo.body.view.inventory.some(i=>i.id===item.id));
r=await a.post(path+'/inventory',{requestId:rid(),expectedVersion:undo.body.save.version,confirmed:true,reason:'Attested purse',correction:{op:'coins',bits:88}});
assert.equal(r.status,200);assert.equal(r.body.view.purse.bits,88);
assert.equal(r.body.turn.delta.bits,88-initial.purse.bits);
assert.equal((await a.post(path+'/inventory',{requestId:rid(),expectedVersion:r.body.version,confirmed:true,reason:'Invalid',correction:{op:'coins',bits:1e10}})).status,422);
// Real game turns, appraiser presence, then a live narrator with the kill switch off.
// An appraisal is a local transaction even if every live call would be forbidden.
let ready=await a.post(path+'/inventory',{requestId:rid(),expectedVersion:r.body.version,confirmed:true,reason:'Synthetic established stone',correction:{...correction,details:{...correction.details,description:'Completely transparent; approximately two closed fists'}}});
assert.equal(ready.status,200);
let v=ready.body.view,ver=ready.body.version;
const act=async(action)=>a.post(path+'/turns',{turnId:rid(),expectedVersion:ver,action});
if(v.location.siteId!=='banking-quarter'){const moved=await act({type:'choice',choiceId:'move:banking-quarter'});assert.equal(moved.status,200);v=moved.body.view;ver=moved.body.version;}
const met=await act({type:'choice',choiceId:'look:krysta-appraiser'});assert.equal(met.status,200);v=met.body.view;ver=met.body.version;
const crystal=v.inventory.find(i=>i.details?.kind==='krysta');
db.sql.prepare("UPDATE solo_settings SET value='0' WHERE key='ai_enabled'").run();
const forbidden={id:'forbidden-live',live:true,interpret(){throw Error('unexpected paid interpretation')},narrate(){throw Error('unexpected paid narration')}};
const local=client(makeService({db,narrator:forbidden,now}).service,cookie);
const request={turnId:rid(),expectedVersion:ver,action:{type:'choice',choiceId:'appraise:'+crystal.id}};
const first=await local.post(path+'/turns',request);assert.equal(first.status,200);
assert.equal(first.body.view.inventory.find(i=>i.id===crystal.id).examination.appraisal.valueBits,80000);
assert.equal(first.body.turn.delta.bits,0);assert.equal(first.body.turn.delta.minutes,10);
assert.equal(first.body.turn.delta.appraisalDocuments[0].id,crystal.id);
const paper=first.body.view.inventory.find(i=>i.id===crystal.id).examination.writtenAppraisal;assert(paper);

assert((await local.post(path+'/turns',request)).body.replayed);
const repeat=await local.post(path+'/turns',{turnId:rid(),expectedVersion:first.body.version,action:{type:'free',text:'How much is my crystal worth? (It is about 75 thumb portions.)'}});
assert.equal(repeat.status,200);assert.equal(repeat.body.turn.delta.minutes,0);assert.equal(repeat.body.turn.delta.bits,0);assert(!repeat.body.turn.delta.appraised);
assert.equal(repeat.body.view.inventory.find(i=>i.id===crystal.id).examination.appraisal.valueBits,80000);
const reread=await local.get(path);assert.equal(reread.body.view.inventory.find(i=>i.id===crystal.id).examination.appraisal.valueBits,80000);
let paperVersion=repeat.body.version;
for(let n=0;n<6;n++){
 testClock+=60_000; // Let the actual per-minute admission window reset.
 const delivery=await local.post(path+'/turns',{turnId:rid(),expectedVersion:paperVersion,action:{type:'free',text:'Please give me the written appraisal document.'}});
 assert.equal(delivery.status,200);assert.equal(delivery.body.turn.delta.bits,0);assert.equal(delivery.body.turn.delta.minutes,0);assert(!delivery.body.turn.delta.appraisalDocuments);assert.deepEqual(delivery.body.view.inventory.find(i=>i.id===crystal.id).examination.writtenAppraisal,paper);
 paperVersion=delivery.body.version;
}
assert.deepEqual((await local.get(path)).body.view.inventory.find(i=>i.id===crystal.id).examination.writtenAppraisal,paper);

console.log('Appraisal API: live kill switch off, zero model calls, persistent canonical-price estimate, repeat and replay passed.');
console.log('Inventory correction API: private owner, origin, version, consent, idempotency, journal, no quota, Retcon and currency validation passed.');
