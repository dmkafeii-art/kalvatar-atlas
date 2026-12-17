// Regression for explicit per-save language. No paid calls.
import {makeService,signIn,client,CHARACTER,rid,makeCounter,engine} from './server-helpers.mjs';
import {buildPrompt,BUDGET} from '../server/lib/narrator/prompt.mjs';
const counter=makeCounter(),ok=counter.assert;
const {db,service}=makeService({env:{SOLO_USER_TURNS_PER_MINUTE:'1000',SOLO_USER_DAILY_TURNS:'1000'}});
const A=client(service,signIn(db,{email:'language-owner@example.test'}).cookie);
const B=client(service,signIn(db,{email:'language-other@example.test'}).cookie);
const created=await A.post('/api/solo/saves',{requestId:rid(),character:{...CHARACTER,deathMode:'checkpoint'},startId:'goldwind',language:'en'});
ok(created.status===201&&created.body.view.language==='en','English save');
const id=created.body.save.id,path='/api/solo/saves/'+id;
const setLang=(who,version,language,headers)=>who.post(path+'/language',{expectedVersion:version,language},headers);
ok((await setLang(B,1,'es')).status===404,'owner only');
ok((await setLang(A,1,'es',{Origin:'https://evil.test'})).status===403,'same origin only');
ok((await setLang(A,1,'fr')).status===400,'only supported languages');
const changed=await setLang(A,1,'es');
ok(changed.status===200&&changed.body.save.version===2&&changed.body.view.language==='es','Spanish persisted');
ok(changed.body.view.history.turns===0&&JSON.stringify(changed.body.view.inventory)===JSON.stringify(created.body.view.inventory),'no turn, inventory movement or model call');
ok((await A.get(path+'/turns')).body.turns.length===0,'no added journal');
ok((await setLang(A,1,'en')).status===409,'stale write refused');
ok((await setLang(A,2,'es')).body.save.version===2,'same-language write is idempotent');
ok((await A.get(path)).body.view.language==='es','reload keeps save language');
const E=engine(),state=JSON.parse(db.sql.prepare('SELECT state FROM solo_saves WHERE id=?').get(id).state);
const ctx=E.contextFor(state,{type:'free',text:'I look around.'},E.affordances(state),[]);
for(const kind of ['interpret','narrate']){const p=buildPrompt(kind,ctx);ok(p.system.includes('OUTPUT LANGUAGE LOCK: Spanish (es).'),'system language lock '+kind);ok(JSON.parse(p.turn).state.language==='es','turn language survives compression '+kind);ok(p.system.length<=BUDGET[kind].system,'unchanged system budget '+kind)}
const played=await A.post(path+'/turns',{turnId:rid('t'),expectedVersion:2,action:{type:'choice',choiceId:'look'}});
ok(played.status===200&&played.body.turn.language==='es'&&played.body.view.language==='es','turn language stable');
const switched=await setLang(A,3,'en');
ok(switched.status===200&&switched.body.view.language==='en','English selected midgame');
const previous=(await A.get(path+'/turns')).body.turns[0].turn;
ok(previous.language==='es'&&previous.narration===played.body.turn.narration,'prior journal left unchanged');
const defeated=JSON.parse(db.sql.prepare('SELECT state FROM solo_saves WHERE id=?').get(id).state);
defeated.status='defeated';defeated.health.current=0;
// Explicitly select Spanish after the English checkpoint was created.
const again=await setLang(A,4,'es');
ok(again.status===200,'language changed before checkpoint');
defeated.language='es';db.sql.prepare("UPDATE solo_saves SET state=?,status='defeated' WHERE id=?").run(JSON.stringify(defeated),id);
const restored=await A.post(path+'/turns',{turnId:rid('t'),expectedVersion:5,action:{type:'choice',choiceId:'restore'}});
ok(restored.status===200&&restored.body.view.status==='active'&&restored.body.view.language==='es','checkpoint never restores outdated language');
console.log(counter.count+' save-language assertions passed');
