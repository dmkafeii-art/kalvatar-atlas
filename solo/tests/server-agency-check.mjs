// Player agency and two-phase checks. No paid calls; server dice remain authoritative.
import {makeService,signIn,client,CHARACTER,rid,makeCounter,engine} from './server-helpers.mjs';
import {informationIntent} from '../server/lib/engine.mjs';
import {npcIdentity} from '../server/lib/living-world.mjs';
import {createMockNarrator} from '../server/lib/narrator/mock.mjs';
import {diceRoller,turnDice} from '../server/lib/rng.mjs';
import {epochAt} from '../server/lib/calendar.mjs';
import {buildPrompt,BUDGET} from '../server/lib/narrator/prompt.mjs';
const counter=makeCounter(),ok=counter.assert,E=engine(),mock=createMockNarrator();
const EN='I look around to see if I can find somewhere to eat.';
const ES='Quiero observar a mi alrededor a ver si puedo encontrar un lugar en donde comer algo.';
ok(informationIntent(EN)==='meal'&&informationIntent(ES)==='meal','food search recognized in both languages');
ok(informationIntent('How much does the room cost?')==='inquiry','price inquiry recognized');
ok(informationIntent('I buy a meal.')===null&&informationIntent('Compro una comida.')===null,'explicit orders not blocked');
const state=E.createState({characterInput:{...CHARACTER,ancestry:'Pride-kin',appearance:'Very tall Pride-kin with a halberd'},origin:{people:'pride-kin'},startId:'goldwind',language:'en',epoch:epochAt(new Date('2026-12-14T15:00:00Z'))});
let seen;
const pushy={...mock,async interpret(ctx){return {proposal:{affordance:ctx.affordances.find(a=>a.kind==='buy')?.id,check:null,intent:'buy food'},usage:{}}},async narrate(ctx){seen=ctx;return mock.narrate(ctx)}};
for(const language of ['en','es']){
 const from={...structuredClone(state),language};
 const result=await E.playTurn({state:from,action:{type:'free',text:language==='en'?EN:ES},narrator:pushy,dice:diceRoller([13])});
 ok(result.response.action.id==='look:meal'&&result.response.delta.bits===0&&result.state.purse.bits===from.purse.bits,'search no debit even if model picks buy '+language);
 ok(JSON.stringify(result.state.location)===JSON.stringify(from.location)&&JSON.stringify(result.state.inventory)===JSON.stringify(from.inventory),'no forced movement or item purchase '+language);
 const seller=Object.values(result.state.npcs).find(n=>n.id.startsWith('local:food:'));
 ok(seller?.saveLocal&&!seller.met&&E.affordances(result.state).some(a=>a.id==='meet:'+seller.id),'optional save-local seller, not automatically met '+language);
 ok(seen.resolution.information==='meal'&&seen.character.appearance.includes('halberd')&&seen.character.socialContext.people.id==='pride-kin','appearance, heritage and informational goal reach narrator '+language);
 const p=buildPrompt('narrate',seen);
 ok(p.system.length<=BUDGET.narrate.system&&p.system.includes('no purchase, entry, consumption or rest')&&p.system.includes('Distinct voices'),'agency and NPC rules in prompt');
}
ok(npcIdentity({entry:'emma-lindholm'},'en').portrayal.includes('joyful')&&npcIdentity({entry:'emma-lindholm'},'es').portrayal.includes('alegre'),'Emma explicitly warm in both languages');
ok(npcIdentity({id:'local:oswin',saveLocal:true},'en').portrayal!==npcIdentity({id:'local:nell',saveLocal:true},'en').portrayal,'distinct local NPC voices');

// Shopping is committed by the engine, not by a narrator asserting that it happened.
const clothes=E.world.marketAt('goldwind').find(i=>i.name.en.startsWith('Working clothes'));
ok(Boolean(clothes),'Goldwind has a canonical complete outfit');
const act=(s,text)=>E.playTurn({state:s,action:{type:'free',text},narrator:pushy,dice:diceRoller([13])});
for(const language of ['en','es']){
 const wet={...structuredClone(state),language};wet.health.conditions.push('soaked');
 const bought=await act(wet,language==='en'?'I buy new clothes.':'Compro ropa nueva.');
 ok(bought.state.purse.bits===wet.purse.bits-clothes.price&&bought.state.inventory.some(i=>i.itemId===clothes.id),'typed purchase debits and adds item '+language);
 ok(bought.state.health.conditions.includes('soaked'),'buying clothes is not changing clothes '+language);
 const changed=await act(bought.state,language==='en'?'I change into dry clothes.':'Me cambio de ropa.');
 ok(!changed.state.health.conditions.includes('soaked')&&changed.state.outfit.worn===clothes.id&&seen.character.conditions.every(c=>c!=='soaked'),'change makes real condition dry '+language);
 const combined=await act(wet,language==='en'?'I buy new clothes and change into them.':'Compro ropa nueva y me cambio.');
 ok(combined.response.delta.bits===-clothes.price&&!combined.state.health.conditions.includes('soaked'),'combined purchase and change '+language);
 const quote=await act(wet,language==='en'?'How much are new clothes?':'¿Cuánto cuesta la ropa nueva?');
 ok(quote.state.purse.bits===wet.purse.bits&&quote.state.history.purchaseOffer?.items[0].id===clothes.id,'quote is free and records exact terms '+language);
 const accepted=await act(quote.state,language==='en'?"Yes, I'll take them.":"Sí, compro eso.");
 ok(accepted.response.delta.bits===-clothes.price&&accepted.state.inventory.some(i=>i.itemId===clothes.id),'acceptance commits quoted purchase '+language);
 const poor=structuredClone(wet);poor.purse.bits=0;
 const denied=await act(poor,language==='en'?'I buy new clothes.':'Compro ropa nueva.');
 ok(denied.response.delta.bits===0&&denied.state.inventory.length===poor.inventory.length&&denied.state.health.conditions.includes('soaked'),'unaffordable sale changes nothing '+language);
 const ambiguous=await act(wet,language==='en'?'I buy something.':'Compro algo.');
 ok(ambiguous.response.delta.bits===0&&ambiguous.state.inventory.length===wet.inventory.length,'unknown goods do not create phantom transactions '+language);
}
const {db,service}=makeService({env:{SOLO_USER_TURNS_PER_MINUTE:'1000',SOLO_USER_DAILY_TURNS:'1000'}});
const A=client(service,signIn(db,{email:'agency-a@example.test'}).cookie),B=client(service,signIn(db,{email:'agency-b@example.test'}).cookie);
const created=await A.post('/api/solo/saves',{requestId:rid(),character:CHARACTER,startId:'goldwind',language:'en'});
const id=created.body.save.id,path='/api/solo/saves/'+id;
const request=(v,action,turnId=rid('t'))=>({turnId,expectedVersion:v,action,interactiveChecks:true});
const post=(r,who=A)=>who.post(path+'/turns',r);
await post(request(1,{type:'choice',choiceId:'beat:oswin-ask'}));
await post(request(2,{type:'choice',choiceId:'move:sentinel-docks'}));
const before=(await A.get(path)).body,req=request(3,{type:'choice',choiceId:'beat:satchel-search'});
const prepared=await post(req);
ok(prepared.status===200&&prepared.body.pendingRoll===true&&prepared.body.version===4&&!prepared.body.turn,'first phase persists without result');
const pv=prepared.body.view;
ok(pv.pendingCheck?.skill==='investigation'&&!('dice' in pv.pendingCheck)&&!('action' in pv.pendingCheck),'only safe public check descriptor');
ok(pv.history.turns===before.view.history.turns&&pv.purse.bits===before.view.purse.bits&&JSON.stringify(pv.inventory)===JSON.stringify(before.view.inventory)&&JSON.stringify(pv.time)===JSON.stringify(before.view.time),'no game effects before roll');
ok((await A.get(path+'/turns')).body.turns.length===2,'no pending stage in journal');
ok((await A.get(path)).body.view.pendingCheck.skill==='investigation','pending check survives reload');
ok((await post(req)).body.replayed===true,'lost prepare response is idempotent');
ok((await post({...req,action:{type:'choice',choiceId:'look'}})).body.error==='turn_id_reused','modified prepare request refused');
ok((await post(request(4,{type:'choice',choiceId:'look'}))).body.error==='roll_required','no other game action while pending');
ok((await A.post(path+'/language',{expectedVersion:4,language:'es'})).body.error==='roll_required','metadata cannot alter pending dice basis');
ok((await A.post(path+'/profile',{expectedVersion:4,profile:{bio:'new'}})).body.error==='roll_required','profile cannot invalidate a pending roll');
ok((await post(request(4,{type:'roll'}),B)).status===404,'other player cannot roll');
const row=db.sql.prepare('SELECT secret FROM solo_saves WHERE id=?').get(id);
const expected=(await turnDice(JSON.parse(row.secret).seed,id,3))[0];
const roll=request(4,{type:'roll',die:20,modifier:999});
const result=await post(roll);
ok(result.status===200&&result.body.version===5&&result.body.turn.check.die===expected,'roll uses original server dice basis, ignores client manipulation');
ok(result.body.view.pendingCheck===null&&result.body.view.history.turns===before.view.history.turns+1,'one story turn committed, plan cleared');
ok((await A.get(path+'/turns')).body.turns.length===3,'one new journal row');
ok((await post(roll)).body.replayed===true,'retry same roll returns original result');
ok((await post(request(5,{type:'roll'}))).body.error==='no_pending_roll','no reroll after commitment');
const count=db.sql.prepare("SELECT count FROM solo_rate WHERE key LIKE 'turn-day:%'").get().count;
ok(count===3,'roll continuation does not double count daily story turns');
const profile={bio:'A veteran of many adventures.',goal:'Visit the Harbor',appearance:'A seasoned fighter',adventure:{class:'fighter',level:6,capabilities:'Halberd, trained martial combat'}};
ok((await B.post(path+'/profile',{expectedVersion:5,profile})).status===404,'other account cannot edit profile');
ok((await A.post(path+'/profile',{expectedVersion:4,profile})).body.error==='stale_version','stale profile refused');
ok((await A.post(path+'/profile',{expectedVersion:5,profile:{attributes:{might:99}}})).status===422,'arbitrary stats not writable through profile');
const edited=await A.post(path+'/profile',{expectedVersion:5,profile});
ok(edited.status===200&&edited.body.view.character.adventure.level===6&&edited.body.view.character.bio===profile.bio,'profile editable for existing save');
ok(edited.body.view.history.turns===result.body.view.history.turns&&edited.body.view.purse.bits===result.body.view.purse.bits&&JSON.stringify(edited.body.view.character.attributes)===JSON.stringify(result.body.view.character.attributes),'profile editing does not advance or change mechanics');
const ec=E.contextFor(edited.body.view,{type:'free',text:'I lift the crate.'},E.affordances(edited.body.view),[]);
ok(ec.character.adventure.class==='fighter'&&ec.character.adventure.level===6,'DM receives class and level');


// A model-proposed check is also staged; no repeated interpretation on Roll.
let interpretCalls=0,narrationCalls=0;
const dynamic={...mock,async interpret(){interpretCalls++;return {proposal:{affordance:null,intent:'test a difficult climb',check:{skill:'athletics',dc:13,mode:'advantage',stakes:'harm',reason:'uncertain footing'}},usage:{}}},async narrate(ctx){narrationCalls++;return mock.narrate(ctx)}};
const D=makeService({narrator:dynamic,env:{SOLO_USER_TURNS_PER_MINUTE:'1000'}});
const C=client(D.service,signIn(D.db,{email:'agency-c@example.test'}).cookie);
const cs=await C.post('/api/solo/saves',{requestId:rid(),character:CHARACTER,startId:'goldwind',language:'en'}),cp='/api/solo/saves/'+cs.body.save.id+'/turns';
const prep=await C.post(cp,request(1,{type:'free',text:'I try to climb the wall.'}));
ok(prep.body.pendingRoll&&prep.body.view.pendingCheck.mode==='advantage'&&interpretCalls===1&&narrationCalls===0,'model check staged, no narration before roll');
const confirmed=await C.post(cp,request(2,{type:'roll'}));
ok(confirmed.body.turn.check.dice.length===2&&interpretCalls===1&&narrationCalls===1,'roll resumes exact plan and narrates once');
console.log(counter.count+' player agency and interactive check assertions passed');

