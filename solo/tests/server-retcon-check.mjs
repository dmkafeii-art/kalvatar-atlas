// Alpha Retcon: real service, D1 and mock narrator, no paid calls or real user saves.
import { makeService, signIn, client, CHARACTER, rid, makeCounter } from './server-helpers.mjs';
const {db,service}=makeService({env:{SOLO_USER_TURNS_PER_MINUTE:'1000',SOLO_USER_DAILY_TURNS:'1000'}});
const {cookie}=signIn(db,{email:'retcon@example.test'}), other=signIn(db,{email:'other@example.test'});
const A=client(service,cookie), B=client(service,other.cookie), counter=makeCounter(), ok=counter.assert;
const created=await A.post('/api/solo/saves',{requestId:rid(),character:CHARACTER,startId:'goldwind',language:'en'});
const id=created.body.save.id, path='/api/solo/saves/'+id;
let version=created.body.save.version;
const step=async (choiceId,turnId=rid('t'))=>{
 const r=await A.post(path+'/turns',{turnId,expectedVersion:version,action:{type:'choice',choiceId}});
 ok(r.status===200,'play '+choiceId);version=r.body.version;return r;
};
const row=()=>db.sql.prepare('SELECT * FROM solo_saves WHERE id=?').get(id);
ok(!created.body.save.retconAvailable,'no snapshot before first turn');
ok((await A.post(path+'/retcon',{expectedVersion:version,requestId:rid()})).body.error==='retcon_unavailable','no invented historical snapshot');
for(const action of ['beat:oswin-ask','move:sentinel-docks','beat:satchel-search','move:sovereign-harbor'])await step(action);
const before=row(), payVersion=version, payId=rid('t');
const paid=await step('beat:satchel-return',payId);
ok(paid.body.retconAvailable&&paid.body.turn.delta.bits===10,'reward committed, one-turn retcon available');
ok(!JSON.stringify(paid.body).includes('"seed"')&&!JSON.stringify(paid.body).includes('"undo"'),'snapshot and seed never exposed');
const request={expectedVersion:version,requestId:rid(),reason:'Synthetic continuity report'};
ok((await B.post(path+'/retcon',request)).status===404,'only owner can undo');
ok((await A.post(path+'/retcon',request,{Origin:'https://evil.example'})).status===403,'same-origin required');
ok((await A.post(path+'/retcon',{...request,expectedVersion:version-1})).body.error==='stale_version','stale version refused');
const quota=(await A.get('/api/solo/session')).body.quotas;
const result=await A.post(path+'/retcon',request);
ok(result.status===200&&result.body.save.version===version+1&&!result.body.save.retconAvailable,'undo advances version, unavailable until new turn');
version=result.body.save.version;
const restored=row();
ok(JSON.stringify(JSON.parse(restored.state))===JSON.stringify(JSON.parse(before.state)),'complete pre-turn state restored');
ok(restored.checkpoint_state===before.checkpoint_state&&restored.checkpoint_version===before.checkpoint_version&&restored.checkpoint_reason===before.checkpoint_reason&&restored.checkpoint_at===before.checkpoint_at,'checkpoint restored exactly');
ok(JSON.parse(restored.secret).retconDiceBasis===payVersion,'retry uses same dice basis');
ok((await A.post(path+'/retcon',request)).body.replayed,'same retcon id replays without another undo');
ok((await A.post(path+'/retcon',{expectedVersion:version,requestId:rid()})).body.error==='retcon_unavailable','no multi-turn rewind');
ok((await A.post(path+'/turns',{turnId:payId,expectedVersion:payVersion,action:{type:'choice',choiceId:'beat:satchel-return'}})).body.error==='turn_retconned','discarded turn cannot replay');
ok((await A.get(path+'/turns')).body.turns.every(t=>t.version!==paid.body.version),'discarded turn gone from journal');
const exported=await A.get(path+'/export');
ok(exported.body.turns.every(t=>t.version!==paid.body.version)&&!JSON.stringify(exported.body).includes('Synthetic continuity report'),'discarded turn/reason excluded from active export');
ok((await A.get('/api/solo/session')).body.quotas.turnsToday===quota.turnsToday,'no extra turn charge or quota refund');
const again=await step('beat:satchel-return');
ok(again.body.turn.delta.bits===10&&again.body.view.purse.bits===paid.body.view.purse.bits,'reward reacquired exactly once');
ok(JSON.parse(row().secret).undo.basis===payVersion,'same dice basis retained on immediate retry');
const lang=await A.post(path+'/language',{expectedVersion:version,language:'es'});
ok(lang.status===200&&!lang.body.save.retconAvailable,'later non-turn edit invalidates undo');

// Repair a pre-fix save: accepted private guest, missing party registration.
// Synthetic state only; the real service must require confirmation and enforce ownership/version.
version=lang.body.save.version;
const legacy=JSON.parse(row().state),nell=legacy.npcs['local:nell'];
Object.assign(nell,{met:true,status:'present',placeId:legacy.location.placeId,siteId:legacy.location.siteId});
nell.relationship.trust=0;
legacy.history.sceneApart=[];
legacy.lodging={placeId:legacy.location.placeId,siteId:legacy.location.siteId,paidBits:10,startAt:legacy.time.elapsedMinutes,expiresAt:legacy.time.elapsedMinutes+1440,inside:true,guestId:nell.id,invitedId:null};
db.sql.prepare('UPDATE solo_saves SET state=? WHERE id=?').run(JSON.stringify(legacy),id);
const fix={requestId:rid(),expectedVersion:version,npcId:nell.id,confirmed:true,repairKind:'party'};
ok((await A.get(path)).body.view.companionRepairCandidates.some(n=>n.id===nell.id),'legacy registered guest exposed as repairable');
ok((await A.post(path+'/continuity',{...fix,confirmed:false})).body.error==='invalid_continuity','repair requires explicit attestation');
ok((await A.post(path+'/continuity',{...fix,repairKind:'presence'})).body.error==='continuity_unavailable','present guest requires distinct party confirmation');
ok((await B.post(path+'/continuity',fix)).status===404,'other account cannot repair guest');
ok((await A.post(path+'/continuity',{...fix,expectedVersion:version-1})).body.error==='stale_version','repair rejects stale save version');
const beforeQuota=(await A.get('/api/solo/session')).body.quotas;
const fixed=await A.post(path+'/continuity',fix);
ok(fixed.status===200&&fixed.body.view.party.companions.filter(n=>n===nell.id).length===1&&fixed.body.view.lodging.guestId===nell.id,'service registers existing guest as party, preserves room');
ok(fixed.body.view.time.elapsedMinutes===legacy.time.elapsedMinutes&&fixed.body.view.purse.bits===legacy.purse.bits&&fixed.body.view.npcs[nell.id].relationship.trust===0,'service preserves time, money, trust');
ok((await A.get('/api/solo/session')).body.quotas.turnsToday===beforeQuota.turnsToday,'repair does not use turn quota');
ok((await A.post(path+'/continuity',fix)).body.replayed,'repair replays idempotently');
ok((await A.post(path+'/continuity',{...fix,requestId:rid(),expectedVersion:fixed.body.save.version})).body.error==='continuity_unavailable','cannot repeat repair after joining');

console.log(`${counter.count} Retcon assertions passed`);
