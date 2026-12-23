import assert from 'node:assert/strict';
import { coinTotal, changeCoins, coinsForBits } from '../server/lib/banking.mjs';
import { krystaAppraisalLore } from '../server/lib/krysta-appraisal.mjs';
import { normalizeCorrection } from '../server/lib/inventory-corrections.mjs';
import { activeObjective, objectiveCommand, objectiveContext, autoObjective, objectiveEngaged, objectiveLead, recordObjective, validateObjectives } from '../server/lib/objectives.mjs';
import { skillBonus, skillCheck, createCharacter, effectiveAttributes, proficiencyBonus } from '../character.mjs';
import { checkProbability } from '../rules.mjs';
import { validateState, rebaseProfileHealth } from '../server/lib/state.mjs';
import { buildPrompt, BUDGET } from '../server/lib/narrator/prompt.mjs';
import { KRYSTA_APPRAISER_ID } from '../server/lib/investigation.mjs';
import { createWorld } from '../server/lib/world.mjs';
import { createEngine } from '../server/lib/engine.mjs';
import { epochAt } from '../server/lib/calendar.mjs';
import { diceRoller } from '../server/lib/rng.mjs';
import { createMockNarrator } from '../server/lib/narrator/mock.mjs';
const pair=(en,es=en)=>({en,es});
const sites=['banking-quarter','market','sovereign-harbor'].map(id=>({id,kind:'district',name:pair(id),label:pair(id)}));
const entry=(id,title,category='factions')=>({id,title:pair(title),category,summary:pair(title+' public summary'),facts:[],sections:[],related:[],aliases:{en:[title],es:[title]},region:'heartland'});
const projection={schema:'kalvatar-solo-lore/1',worldVersion:'synthetic',entries:[entry('goldwind','Goldwind','place'),entry('krystawrights','Krystawrights'),entry('guilds-of-the-congress','Guilds of the Congress'),entry('mercantile-congress','Mercantile Congress'),entry('krysta','Krysta')],places:[{id:'goldwind',sites,region:'heartland'}],starts:[{id:'goldwind',status:'ready',sites:[{id:'banking-quarter'}]}],economy:{priceList:[]},travel:{modes:[],legs:[],routes:[]},factions:[],rumors:[],homelands:[],peoples:[]};
const crystal=projection.entries.find(e=>e.id==='krysta');
crystal.facts=[{label:pair('Finest unimbued grade','Pureza máxima'),value:pair('Completely clear','Totalmente transparente')}];
crystal.sections=[
 {ref:'krysta#/sections/1',title:pair('Focus and battery','Foco y batería'),text:pair('Size and workmanship are different.','El tamaño y el oficio son distintos.')},
 {ref:'krysta#/sections/6',title:pair('In the islands','En las islas'),text:pair('Purity is separate.\nDark glass is unregistered.','La pureza es distinta.\nEl vidrio oscuro no está registrado.')},
];
const priceEntry=entry('price-list','The Price List');
priceEntry.facts=[{label:pair('In Goldwind','En Ventoro'),value:pair('a third higher','un tercio más')}];
priceEntry.sections=[{ref:'price-list#/sections/11',title:pair("Magic, Krysta, and the Registry's tenth","Magia, Krysta y el diezmo del Registro"),text:pair('Every legal sale carries a tenth.','Toda venta legal lleva un diezmo.')}];
projection.entries.push(priceEntry,entry('reckoners-hall','The Reckoners’ Hall'));
for(const [index,name] of ['A thumb of raw Krysta','A small refined battery','A worked battery','A refined focus','A masterpiece stone'].entries()){
 projection.economy.priceList.push({id:'pl-11-'+index,ref:'price-list#/sections/11/table/rows/'+index,section:pair('Magic, Krysta','Magia, Krysta'),item:pair(name),price:pair(index===0?'2 to 10 Anchors':'7 Anchors',index===0?'2 a 10 Anclas':'7 Anclas'),bits:index===0?[[200,1000]]:[[700,700]]});
}
const W=createWorld(projection),E=createEngine({world:W}),narrator=createMockNarrator();
const characterInput={name:'Ilse Varrow',ancestry:'Human',pronouns:'she/her',appearance:'Salt-stiff coat',profession:'scholar',customProfession:'',background:'traveler',customBackground:'',bio:'Came to read old charts.',goal:'Visit the archives.',deathMode:'consequences',attributes:{might:0,finesse:1,endurance:1,intellect:3,insight:2,presence:-1}};


const draft={op:'add',name:pair('Large unimbued Krysta crystal','Cristal grande de Krysta sin imbuir'),qty:1,details:{kind:'krysta',description:'Transparent, approximately two fists',origin:'Prior mine',acquisition:'Payment before arrival',documentation:'A signed record',assessment:''}};
for(const language of ['en','es']){
 let s=E.createState({characterInput,startId:'goldwind',language,origin:{},epoch:epochAt(new Date('2026-12-19T15:00:00Z'))});
 const before=structuredClone(s);
 const fake={...narrator,narrate(ctx){assert(ctx.inventoryCorrectionRequest);const p=buildPrompt('narrate',ctx);assert(p.turn.includes('inventoryCorrectionRequest'));assert(p.turn.length<=BUDGET.narrate.turn);return {proposal:{narration:'Review this draft.',speaker:null,choices:[],proposals:[],summary:'Draft',inventoryCorrection:draft},usage:null}}};
 let r=await E.playTurn({state:s,action:{type:'free',text:language==='en'?'OOC: Inventory correction: missing crystal':'OOC: Corrección de inventario: falta cristal'},narrator:fake,dice:diceRoller([10])});
 assert.deepEqual(r.response.inventoryCorrection,draft);assert.deepEqual(r.state.inventory,before.inventory);assert.deepEqual(r.state.purse,before.purse);assert.equal(r.state.time.elapsedMinutes,before.time.elapsedMinutes);
 s=E.repairInventory(r.state,normalizeCorrection(draft),'Already established').state;
 const i=s.inventory.find(x=>x.details?.kind==='krysta');assert(i&&i.qty===1);assert.deepEqual(i.details,draft.details);assert.equal(s.time.elapsedMinutes,before.time.elapsedMinutes);
 assert.throws(()=>E.repairInventory(s,draft,'Duplicate'),/Inventory correction refused/);
 const changed=E.repairInventory(s,{op:'edit',id:i.id,name:i.name,qty:1,details:{...i.details,assessment:'Not yet appraised'}},'Correct notes').state;
 assert.equal(changed.inventory.find(x=>x.id===i.id).details.assessment,'Not yet appraised');
 s=changed;
 const ctx=E.contextFor(s,{type:'free',text:'I want to appraise the Krysta crystal'},E.affordances(s),[]);assert(ctx.customInventory[0].attested.origin==='Prior mine');
 const p=buildPrompt('interpret',ctx);assert(p.turn.includes('customInventory'));assert(p.turn.length<=BUDGET.interpret.turn);
 s.location.siteId='banking-quarter';r=await E.playTurn({state:s,action:{type:'choice',choiceId:'look:krysta-appraiser'},narrator,dice:diceRoller([10])});s=r.state;
 const examine=E.affordances(s).find(a=>a.id==='appraise:'+i.id);assert(examine?.available);
 const cash=s.purse.bits;
 const noCalls={id:'no-calls',interpret(){throw Error('unexpected interpretation')},narrate(){throw Error('unexpected narration')}};
 const legacy=structuredClone(s);legacy.inventory.find(x=>x.id===i.id).examination={status:'examined',turn:legacy.history.turns};
 const first=await E.playTurn({state:legacy,action:{type:'choice',choiceId:'review-appraisal:'+i.id},narrator:noCalls,dice:diceRoller([10])});
 assert.equal(first.response.delta.minutes,0);assert.equal(first.response.delta.appraised[0].appraisal.valueBits,80000);
 assert.equal(first.response.delta.bits,0);assert.equal(first.record.calls.length,0);
 r=await E.playTurn({state:s,action:{type:'choice',choiceId:examine.id},narrator:noCalls,dice:diceRoller([10])});s=r.state;
 const quote=structuredClone(s.inventory.find(x=>x.id===i.id).examination.appraisal);
 assert.equal(quote.valueBits,80000);assert.equal(quote.units,75);assert.equal(quote.rateBits,800);assert.equal(r.response.delta.minutes,10);
 assert(r.response.narration.includes(language==='en'?'800 Anchors':'800 anclas'));assert.equal(r.response.delta.examined[0].id,i.id);assert.equal(r.response.delta.appraised[0].id,i.id);
 assert.equal(r.record.calls.length,0);assert.equal(r.response.delta.appraisalDocuments[0].id,i.id);assert(s.inventory.find(x=>x.id===i.id).examination.writtenAppraisal);
 for(let n=0;n<7;n++){
   const action=n===0?{type:'choice',choiceId:'review-appraisal:'+i.id}:{type:'free',text:language==='en'?'How much is my crystal worth?':'¿Cuánto vale mi cristal?'};
   assert(E.isLocalAppraisal(s,action));
   r=await E.playTurn({state:s,action,narrator:noCalls,dice:diceRoller([10])});s=r.state;
   assert.equal(r.record.calls.length,0);assert.equal(r.response.delta.minutes,0);assert(!r.response.delta.examined&&!r.response.delta.appraised);
   assert.deepEqual(s.inventory.find(x=>x.id===i.id).examination.appraisal,quote);
   assert.equal(s.purse.bits,cash);assert(r.response.narration.includes(language==='en'?'800 Anchors':'800 anclas'));
 }
 assert(!E.isLocalAppraisal(s,{type:'free',text:language==='en'?"I don't want to appraise my crystal":"No quiero tasar mi cristal"}));
 const elsewhere={...s,history:{...s.history,focus:null},location:{...s.location,siteId:'market'}};
 const remote=await E.playTurn({state:elsewhere,action:{type:'free',text:'Appraise my crystal'},narrator:noCalls,dice:diceRoller([10])});assert.equal(remote.response.delta.minutes,0);assert.deepEqual(remote.state.inventory,elsewhere.inventory);assert(remote.response.narration.includes(language==='en'?'banking quarter':'barrio bancario'));
 assert.equal(quote.lowBits,60000);assert.equal(quote.highBits,100000);
 // A v52 save has the price but not the actual paper. Explicit handover is
 // local, creates exactly one attached document, and is never paid narration.
 const noPaper=structuredClone(s);delete noPaper.inventory.find(x=>x.id===i.id).examination.writtenAppraisal;
 validateState(noPaper,W);
 assert(E.affordances(noPaper).find(a=>a.id==='review-appraisal:'+i.id).label[language].includes(language==='en'?'Collect the written appraisal':'Recoge la tasación escrita'));
 let paperState=noPaper,document=null;
 const requests=language==='en'?['Give me the paper','Please hand me the written appraisal','I take the paper','Can I have the appraisal document?','(DM, give me the appraisal paper.)','I need it in writing.']:['Dame el papel','Entrégame la tasación escrita','Recojo el papel','¿Me das el documento de la tasación?','(DM, dame el papel de la tasación.)','Necesito la tasación por escrito.'];
 for(const [n,text] of requests.entries()){
   const action={type:'free',text};
   assert(E.isLocalAppraisal(paperState,action),text);
   const result=await E.playTurn({state:paperState,action,narrator:noCalls,dice:diceRoller([10])});
   paperState=result.state;const stored=paperState.inventory.find(x=>x.id===i.id).examination;
   assert.deepEqual(stored.appraisal,quote);assert.equal(result.record.calls.length,0);assert.equal(result.response.delta.minutes,0);assert.equal(result.response.delta.bits,0);
   assert.equal(result.response.delta.appraisalDocuments?.length||0,n===0?1:0);
   if(n===0){document=structuredClone(stored.writtenAppraisal);assert.equal(document.turn,paperState.history.turns);assert.equal(document.quoteTurn,quote.turn);assert(result.response.narration.includes(language==='en'?'hands you the written appraisal':'te entrega la tasación por escrito'));}
   else assert.deepEqual(stored.writtenAppraisal,document);
   assert.deepEqual(paperState.inventory.map(x=>x.id),s.inventory.map(x=>x.id));
   validateState(paperState,W);
 }
 // Existing saves can walk directly from the written appraisal to a persistent
 // buyer quote and then one explicit sale, with no model calls or invented payment.
 const quoteAction={type:'choice',choiceId:'krysta-quote:'+i.id};
 const run=(state,action,model=noCalls)=>E.playTurn({state,action,narrator:model,dice:diceRoller([10])});
 assert(!E.isLocalBroker(noPaper,quoteAction));
 assert(!E.isLocalBroker(elsewhere,quoteAction));
 assert(E.isLocalBroker(paperState,quoteAction));
 let broker=await run(paperState,quoteAction);
 assert.equal(broker.response.delta.minutes,0);
 assert.equal(broker.response.delta.bits,0);
 assert.deepEqual(broker.state.inventory,paperState.inventory);
 assert(broker.state.npcs['local:goldwind-krysta-broker'].met);
 const rejectedSale=broker.state.history.krystaBrokerQuote;
 assert.equal(rejectedSale.gross,80000);assert.equal(rejectedSale.tax,8000);assert.equal(rejectedSale.net,72000);
 const findAccept=state=>E.playerView(state).actions.find(a=>a.id.startsWith('krysta-sell:'));
 const acceptBefore=findAccept(broker.state);assert(acceptBefore?.available);
 assert.equal(findAccept(JSON.parse(JSON.stringify(broker.state))).id,acceptBefore.id);
 broker=await run(broker.state,quoteAction);
 const accept=findAccept(broker.state);assert(accept?.available&&accept.id!==acceptBefore.id);
 await assert.rejects(run(broker.state,{type:'choice',choiceId:acceptBefore.id}),/choice is not available/i);
 assert(!E.isLocalBroker({...broker.state,location:{placeId:'goldwind',siteId:'market'}},{type:'choice',choiceId:accept.id}));
 const cannotSellViaText={id:'cant-select-sale',interpret(ctx){assert(!ctx.affordances.some(a=>a.id===accept.id));return narrator.interpret(ctx)},narrate:ctx=>narrator.narrate(ctx)};
 const proseOnly=await run(broker.state,{type:'free',text:language==='en'?'I accept the offer':'Acepto la oferta'},cannotSellViaText);
 assert.equal(proseOnly.state.purse.bits,cash);assert(proseOnly.state.inventory.some(x=>x.id===i.id));
 const issued=JSON.parse(JSON.stringify(broker.state)),saleAction={type:'choice',choiceId:accept.id};
 assert(E.isLocalBroker(issued,saleAction));assert(!E.isLocalBroker({...issued,purse:{bits:1e9}},saleAction));
 const sold=await run(issued,saleAction);
 assert.equal(sold.state.purse.bits,cash+72000);assert.equal(sold.response.delta.items.find(x=>x.id===i.id)?.qty,-1);
 assert(!sold.state.inventory.some(x=>x.id===i.id));assert(!sold.state.history.krystaBrokerQuote);
 assert.equal(sold.response.delta.minutes,0);assert.equal(sold.record.calls.length,0);
 assert(!findAccept(sold.state));await assert.rejects(run(sold.state,saleAction),/choice is not available/i);
 const invalidPaper=structuredClone(paperState);invalidPaper.inventory.find(x=>x.id===i.id).examination.writtenAppraisal.turn=999999;
 assert.throws(()=>validateState(invalidPaper,W),/written appraisal/);
 const noRemotePaper={...noPaper,history:{...noPaper.history,focus:null},location:{...noPaper.location,siteId:'market'}};
 const blockedPaper=await E.playTurn({state:noRemotePaper,action:{type:'free',text:language==='en'?'Give me the Krysta appraisal document':'Dame el documento de tasación de Krysta'},narrator:noCalls,dice:diceRoller([10])});
 assert(!blockedPaper.state.inventory.find(x=>x.id===i.id).examination.writtenAppraisal);
 assert(!E.isLocalAppraisal(noRemotePaper,{type:'free',text:'Give me the paper'}));
 assert(!E.isLocalAppraisal(paperState,{type:'free',text:language==='en'?"Don't give me the paper":"No quiero el papel"}));
 assert(!E.isLocalAppraisal(paperState,{type:'free',text:language==='en'?'I hand him the appraisal paper':'Le entrego el papel de tasación'}));
 assert(E.isLocalAppraisal(paperState,{type:'free',text:language==='en'?'The paper, please.':'El papel, por favor.'}));
 assert(E.isLocalAppraisal(paperState,{type:'free',text:language==='en'?'Give me the appraisal paper so I can sell it':'Dame el papel de tasación para poder venderlo'}));
 assert(!E.isLocalAppraisal(paperState,{type:'free',text:language==='en'?'Give me the paper and then sell the crystal':'Dame el papel y luego vende el cristal'}));


 // Existing v51 quote parses, but is replaced once (no new time or charge).
 const stale=structuredClone(s);
 delete stale.inventory.find(x=>x.id===i.id).examination.writtenAppraisal;
 stale.inventory.find(x=>x.id===i.id).examination.appraisal={turn:quote.turn,ref:quote.ref,size:'twoFists',units:12,quality:'clear',minBits:200,maxBits:1000,rateBits:800,n:4,d:3,lowBits:3200,highBits:16000,valueBits:12800};
 validateState(stale,W);
 const upgraded=await E.playTurn({state:stale,action:{type:'choice',choiceId:'review-appraisal:'+i.id},narrator:noCalls,dice:diceRoller([10])});
 assert.equal(upgraded.response.delta.minutes,0);assert.equal(upgraded.response.delta.appraised[0].appraisal.valueBits,80000);assert.equal(upgraded.state.purse.bits,cash);
 // A mixed IC action with a GM note now completes the existing appraisal.
 const mixed=await E.playTurn({state:legacy,action:{type:'free',text:language==='en'?'How much is my crystal worth? (It is about 75 thumb portions.)':'¿Cuánto vale mi cristal? (Tiene unos 75 pulgares de volumen.)'},narrator:noCalls,dice:diceRoller([10])});
 assert.equal(mixed.response.delta.appraised[0].appraisal.valueBits,80000);
 const command=await E.playTurn({state:legacy,action:{type:'free',text:language==='en'?'(Please finish the appraisal of my crystal.)':'(Por favor completa la tasación de mi cristal.)'},narrator:noCalls,dice:diceRoller([10])});
 assert.equal(command.response.delta.appraised[0].appraisal.valueBits,80000);
 assert(!E.isLocalAppraisal(s,{type:'free',text:'(What is the value per thumb of Krysta?)'}));
 assert(!E.isLocalAppraisal(elsewhere,{type:'free',text:'I examine a stone in the street'}));
 // Legacy misclassified crystal and an appraiser only present in narrative:
 // the local action establishes the physical encounter and corrects the kind.
 const missing=structuredClone(legacy);delete missing.npcs[KRYSTA_APPRAISER_ID];missing.history.focus=null;
 const misfiled=missing.inventory.find(x=>x.id===i.id);delete misfiled.examination;misfiled.details.kind='other';
 const found=await E.playTurn({state:missing,action:{type:'free',text:language==='en'?'Appraise my crystal':'Tasa mi cristal'},narrator:noCalls,dice:diceRoller([10])});
 assert(found.state.npcs[KRYSTA_APPRAISER_ID]?.met);assert.equal(found.response.delta.minutes,20);assert.equal(found.state.inventory.find(x=>x.id===i.id).details.kind,'krysta');assert.equal(found.response.delta.appraised[0].appraisal.valueBits,80000);
 const apart=structuredClone(legacy);apart.history.sceneApart=[KRYSTA_APPRAISER_ID];apart.history.focus=null;
 const rejoined=await E.playTurn({state:apart,action:{type:'free',text:'Appraise my crystal'},narrator:noCalls,dice:diceRoller([10])});
 assert.equal(rejoined.response.delta.minutes,2);assert.equal(rejoined.response.delta.appraised[0].appraisal.valueBits,80000);assert(!rejoined.state.history.sceneApart.includes(KRYSTA_APPRAISER_ID));
 const bad=structuredClone(s);bad.inventory.find(x=>x.id===i.id).examination.appraisal.valueBits=9;
 assert.throws(()=>validateState(bad,W),/inventory examination/);
 assert.equal((await krystaAppraisalLore(W,language,'goldwind')).comparables.length,5);

 assert.equal(s.purse.bits,cash);assert.equal(s.inventory.find(x=>x.id===i.id).examination.status,'examined');
 assert(!E.affordances(s).some(a=>a.id===examine.id));assert.deepEqual(s.quests,before.quests);
 validateState(s,W);
 const coin=E.repairInventory(s,{op:'coins',bits:777},'Attested balance');assert.equal(coin.state.purse.bits,777);assert.equal(coin.response.delta.bits,777-cash);
 assert.throws(()=>E.repairInventory(coin.state,{op:'remove',id:'gear:clothes'},'invalid'),/Inventory correction refused/);
 const removed=E.repairInventory(s,{op:'remove',id:i.id},'Not owned');assert(!removed.state.inventory.some(x=>x.id===i.id));
}
console.log('Inventory corrections: bilingual draft without effects, confirmed unique items, duplicate protection, prompt context, grounded examination, money and removal passed.');

for(const language of ['en','es']){
 const state=E.createState({characterInput,startId:'goldwind',language,origin:{},epoch:epochAt(new Date('2026-12-19T15:00:00Z'))});
 state.location={placeId:'goldwind',siteId:'banking-quarter'};state.purse.bits=72004;
 const noCalls={id:'must-not-call',interpret(){throw new Error('bank called interpretation')},narrate(){throw new Error('bank called narration')}};
 const settle=(s,id)=>E.playTurn({state:s,action:{type:'choice',choiceId:id},narrator:noCalls,dice:diceRoller([10])});
 assert(E.playerView(state).banking.available);
 let deposited=await settle(state,'bank:deposit:60000');
 assert.equal(deposited.state.purse.bits,12004);assert.equal(deposited.state.reckonersAccount.balanceBits,60000);
 assert.equal(deposited.response.delta.bank.deltaBits,60000);assert.equal(deposited.response.delta.minutes,0);assert.equal(deposited.record.calls.length,0);
 assert.deepEqual(deposited.state.party,state.party);assert.equal(deposited.state.time.elapsedMinutes,state.time.elapsedMinutes);
 assert.equal(coinTotal(deposited.state.purse.coins),12004);validateState(deposited.state,W);
 await assert.rejects(settle(deposited.state,'bank:deposit:60000'),/Reckoners transaction refused/);
 const remote=structuredClone(deposited.state);remote.location.siteId='market';
 assert(!E.playerView(remote).banking.available);await assert.rejects(settle(remote,'bank:withdraw:1000'),/Reckoners transaction refused/);
 await assert.rejects(settle(deposited.state,'bank:change:4:77:20:50'),/Reckoners transaction refused/);
 const changed=await settle(deposited.state,'bank:change:4:77:25:54');
 assert.deepEqual(changed.state.purse.coins,{orsals:4,anchors:77,tides:25,bits:54});assert.equal(changed.state.purse.bits,12004);
 assert.equal(changed.state.reckonersAccount.balanceBits,60000);assert.equal(changed.response.delta.bits,0);assert.equal(changed.record.calls.length,0);
 const corrected=E.repairInventory(changed.state,{op:'coins',bits:12001},'Synthetic spending test');
 assert.equal(corrected.state.purse.coins.bits,51);assert.equal(coinTotal(corrected.state.purse.coins),12001);assert.equal(corrected.state.reckonersAccount.balanceBits,60000);
 const withdrawn=await settle(changed.state,'bank:withdraw:1000');
 assert.equal(withdrawn.state.purse.bits,13004);assert.equal(withdrawn.state.reckonersAccount.balanceBits,59000);assert.equal(coinTotal(withdrawn.state.purse.coins),13004);
 const corrupt=structuredClone(changed.state);corrupt.purse.coins.bits+=1;assert.throws(()=>validateState(corrupt,W),/purse coin denominations/);
 assert.equal(E.playerView(changed.state).banking.balanceBits,60000);
 const registered=await settle(changed.state,'bank:investment:register');
 assert.equal(registered.state.reckonersInvestmentAccount.institution,'reckoners-hall');
 assert.equal(registered.state.reckonersInvestmentAccount.registeredTurn,registered.state.history.turns);
 assert.deepEqual(registered.state.reckonersAccount,changed.state.reckonersAccount);
 assert.deepEqual(registered.state.purse,changed.state.purse);
 assert.deepEqual(registered.state.party,changed.state.party);
 assert.equal(registered.response.delta.minutes,0);assert.equal(registered.record.calls.length,0);
 assert.deepEqual(E.playerView(registered.state).banking.investment,{registered:true,investedBits:0,subscriptionsAvailable:false});
 validateState(registered.state,W);
 await assert.rejects(settle(registered.state,'bank:investment:register'),/Reckoners transaction refused/);
 for(const action of ['bank:investment:buy:60000','bank:investment:redeem:1','bank:investment:profit:10'])await assert.rejects(settle(registered.state,action),/Reckoners transaction refused/);
 const badInvestment=structuredClone(registered.state);badInvestment.reckonersInvestmentAccount.balanceBits=60000;
 assert.throws(()=>validateState(badInvestment,W),/investment registration/);
 const remoteInvestment=structuredClone(changed.state);remoteInvestment.location.siteId='market';
 await assert.rejects(settle(remoteInvestment,'bank:investment:register'),/Reckoners transaction refused/);
 const subsequent=await settle(registered.state,'bank:withdraw:1000');
 assert.deepEqual(subsequent.state.reckonersInvestmentAccount,registered.state.reckonersInvestmentAccount);
}
for(let n=0;n<10000;n+=43){const c=coinsForBits(n);for(const d of [-n,-Math.floor(n/3),0,101,1000])assert.equal(coinTotal(changeCoins(c,d)),n+d);}
console.log('Reckoners banking: bilingual zero-model transfers, exact cash exchange, saved account, remote guard, insufficient funds and subsequent purse reconciliation passed.');

for(const language of ['en','es']){
 const state=E.createState({characterInput,startId:'goldwind',language,origin:{},epoch:epochAt(new Date('2026-12-19T15:00:00Z'))});
 const before=structuredClone(state);
 const profile={adventure:{class:'fighter',level:7,capabilities:'Reviewed character training'},advanced:{scores:{might:18,finesse:16,endurance:14,intellect:12,insight:14,presence:16},maxHp:51,trained:['athletics','medicine','intimidation','stealth'],subclass:'Tactician'}};
 state.character={...createCharacter({...state.character,...profile}),origin:state.character.origin};
 rebaseProfileHealth(state);validateState(state,W);
 assert.equal(state.health.max,51);assert.equal(state.health.current,51);
 assert.deepEqual(state.inventory,before.inventory);assert.deepEqual(state.party,before.party);assert.deepEqual(state.purse,before.purse);assert.deepEqual(state.history,before.history);
 assert.equal(proficiencyBonus(state.character),3);
 assert.equal(skillBonus(state.character,'athletics').modifier,7);assert.equal(skillBonus(state.character,'intimidation').modifier,6);
 assert.equal(skillBonus(state.character,'medicine').modifier,5);assert.equal(skillBonus(state.character,'medicine').attribute,'insight');
 const rolled=skillCheck(state.character,'athletics',{dc:16,rollD20:()=>9});assert.equal(rolled.modifier,7);assert.equal(rolled.total,16);assert.equal(rolled.success,true);assert.equal(checkProbability(7,16,'normal',true),.6);
 assert.throws(()=>checkProbability(7,16),/Invalid check/);
 state.health.current=25;state.character.advanced.maxHp=102;rebaseProfileHealth(state);assert.equal(state.health.current,50);assert.equal(state.health.max,102);
 validateState(state,W);
 const invalid=structuredClone(state);invalid.character.advanced.trained=['athletics','athletics'];assert.throws(()=>validateState(invalid,W),/advanced/);
}
console.log('Advanced sheet: original ability scores, derived proficiency, exact d20 totals, health resizing without healing, legacy guard and unchanged existing possessions/history passed.');

// P0 Sovereign Harbor: valid Atlas-priced everyday and elegant clothes must not
// vanish from the market merely because the source price is a range.
{
 const {registerPerson}=await import('../server/lib/continuity.mjs');
 const local=structuredClone(projection);
 local.places[0].port='great';
 const rows=[
  ['Working clothes in oat-and-blue (shirt, trousers, jerkin)','Ropa de trabajo de avena y azul (camisa, pantalón, jubón)',[[5,5]]],
  ['An oilskin coat','Un abrigo de lona encerada',[[30,30]]],
  ['Good boots','Botas buenas',[[10,10],[100,100]]],
  ['Clothes fit for the Turning','Ropa digna de la Vuelta',[[200,1500]]],
  ['A reefpurple sash','Una banda de púrpura de arrecife',[[5000,5000]]],
  ['A kin-knit sweater','Un suéter de tejido de la familia',[]]
 ];
 for(const [i,[en,es,bits]] of rows.entries())local.economy.priceList.push({id:'pl-6-'+i,section:pair('Clothing','Ropa'),item:pair(en,es),price:pair('Atlas price'),bits,ref:'price-list#/sections/6/table/rows/'+i});
 local.economy.priceList.push({id:'pl-inn-room',section:pair('Lodging and rent','Alojamiento y alquiler'),item:pair('A private room at a decent inn','Un cuarto privado en una posada decente'),price:pair('2 Anchors'),bits:[[200,200]],ref:'price-list#/sections/7/table/rows/0'});
 local.economy.priceList.push({id:'pl-inn-meal',section:pair('Food and drink','Comida y bebida'),item:pair('A common-table meal at a tavern','Una comida de mesa común en una taberna'),price:pair('1 Tide'),bits:[[10,10]],ref:'price-list#/sections/5/table/rows/0'});
 const world=createWorld(local),engine=createEngine({world});
 assert.deepEqual(world.marketAt('goldwind').filter(x=>x.section.en==='Clothing').map(x=>[x.id,x.price]),[['pl-6-0',5],['pl-6-1',30],['pl-6-2',100],['pl-6-3',200]]);
 const noCalls={id:'no-calls',interpret(){throw Error('unexpected interpretation')},narrate(){throw Error('unexpected narration')}};
 for(const language of ['en','es']){
  const en=language==='en';
  let state=engine.createState({characterInput,startId:'goldwind',language,origin:{},epoch:epochAt(new Date('2026-12-19T15:00:00Z'))});
  state.location.siteId='sovereign-harbor';state.purse.bits=1000;state.purse.coins=coinsForBits(1000);
  const person=registerPerson(state,{name:'Didi',role:pair('Guide','Guía'),placeId:'goldwind',siteId:'sovereign-harbor',turn:0,limit:30,status:'companion'});
  state.party.companions=[person.id];state.history.focus=person.id;
  const run=(state,text,n=noCalls)=>engine.playTurn({state,action:typeof text==='string'?{type:'free',text}:text,narrator:n,dice:diceRoller([10])});
  const buy=engine.affordances(state).find(a=>a.id==='buy:pl-6-3');assert(buy?.available);
  const ctx=engine.contextFor(state,{type:'free',text:en?'Didi, can we find fine clothes?':'Didi, ¿dónde compramos ropa elegante?'},engine.affordances(state),[]);
  assert(ctx.clothingMarket.some(a=>a.id==='buy:pl-6-3'));
  const browse=await run(state,en?'Didi, where can we buy fine clothes?':'Didi, ¿dónde compramos ropa elegante?');
  assert.equal(browse.response.delta.bits,0);assert.equal(browse.response.delta.minutes,0);assert.deepEqual(browse.state.party,state.party);
  assert(browse.response.choices.some(a=>a.id.startsWith('buy:pl-6-')));
  assert(browse.response.choices.some(a=>a.id==='shop:clothing'));
  const visit=await run(state,en?'Didi, let us find a tailor and buy a black shirt with trousers.':'Didi, vamos a buscar un sastre para comprar una camisa negra con pantalones.');
  const keeper=visit.state.history.clothingShop;
  assert(keeper&&keeper!==person.id);assert.equal(visit.state.history.focus,keeper);
  assert.equal(visit.response.delta.minutes,5);assert.equal(visit.response.delta.bits,0);assert.deepEqual(visit.state.inventory,state.inventory);assert.deepEqual(visit.state.party,state.party);
  assert.equal(visit.response.speaker?.id,keeper);assert(visit.response.choices.some(a=>a.id==='talk:'+keeper));
  const saved=JSON.parse(JSON.stringify(visit.state));validateState(saved,world);
  const shopCtx=engine.contextFor(saved,{type:'free',text:en?'Good morning. What fabrics do you have?':'Buenos días. ¿Qué telas tiene?'},engine.affordances(saved),[]);
  assert.equal(shopCtx.conversation.focus.id,keeper);assert.equal(shopCtx.clothingShop.keeper,keeper);
  assert(shopCtx.npcs.some(n=>n.id===person.id));assert(shopCtx.npcs.some(n=>n.id===keeper));for(const id of ['pl-6-0','pl-6-1','pl-6-2','pl-6-3'])assert(shopCtx.clothingMarket.some(a=>a.id==='buy:'+id));
  assert(buildPrompt('narrate',shopCtx).turn.includes('clothingShop'));
  const talker={...createMockNarrator(),narrate(ctx){assert.equal(ctx.clothingShop.keeper,keeper);assert(ctx.npcs.some(n=>n.id===keeper));return {proposal:{narration:en?'“Have a look at the cloth here.”':'“Mira las telas de aquí.”',speaker:keeper,speech:[{index:0,npc:keeper}],choices:[],proposals:[],summary:'Conversation with shopkeeper'},usage:null};}};
  const talk=await run(saved,en?'Good morning, what fabrics do you have?':'Buenos días, ¿qué telas tiene?',talker);
  assert.equal(talk.response.speaker?.id,keeper);assert.equal(talk.state.history.focus,keeper);assert.equal(talk.response.delta.bits,0);
  const named=saved.npcs[keeper].name[language];
  const inShopQuote=await run(talk.state,en?named+', how much are fine clothes?':named+', ¿cuánto cuesta la ropa elegante?');
  assert.equal(inShopQuote.response.speaker?.id,keeper);assert.equal(inShopQuote.response.delta.bits,0);assert(inShopQuote.state.history.purchaseOffer);
  const inspect=await run(inShopQuote.state,en?'May I inspect the stitching?':'¿Puedo mirar las costuras?',talker);
  assert(inspect.state.history.purchaseOffer?.explicitOnly);assert.equal(inspect.response.delta.bits,0);
  const casual=await run(inspect.state,en?'Yes':'Sí',talker);
  assert.equal(casual.response.delta.bits,0);assert(casual.state.history.purchaseOffer?.explicitOnly);
  const inShopBuy=await run(casual.state,en?"I'll take it":'Me lo llevo');
  assert.equal(inShopBuy.response.speaker?.id,keeper);assert.equal(inShopBuy.response.delta.bits,-200);assert.equal(inShopBuy.state.inventory.find(x=>x.itemId==='pl-6-3').qty,1);
  // Owner's exact checkout command, in either interface language, after
  // conversation has marked the saved quote explicit-only.
  for(const phrase of ['le pago','I pay her','I pay','pago',named+', le pago','Le pago a '+named,'I pay '+named,'I pay the bill','le pago todo']){
    assert(engine.isLocalMarket(casual.state,{type:'free',text:phrase}),phrase);
    const paid=await run(casual.state,phrase);
    assert.equal(paid.response.delta.bits,-200,phrase);
    assert.equal(paid.state.inventory.find(x=>x.itemId==='pl-6-3').qty,1);
    assert.equal(paid.response.speaker?.id,keeper);
    assert.deepEqual(paid.state.party,state.party);
    assert.equal(paid.record.calls.length,0);
    assert(!paid.state.history.purchaseOffer);
    const repeated=await run(paid.state,phrase);
    assert.equal(repeated.response.delta.bits,0);
    assert.deepEqual(repeated.state.inventory,paid.state.inventory);
  }
  const reopened=JSON.parse(JSON.stringify(casual.state));
  assert(engine.playerView(reopened).choices[0].id.startsWith('buy:confirm:'));
  const wrongAmount=await run(reopened,'Le pago 1 ancla');
  assert.equal(wrongAmount.response.delta.bits,0);assert(wrongAmount.state.history.purchaseOffer);
  const exactAmount=await run(wrongAmount.state,'Le pago 2 anclas');
  assert.equal(exactAmount.response.delta.bits,-200);
  for(const phrase of ['¿Le pago?','No le pago','If I pay','Pagaría mañana','si le pago','DM: le pago',person.name.en+', le pago']){
    assert(!engine.isLocalMarket(casual.state,{type:'free',text:phrase}),phrase);
  }
  const away=structuredClone(casual.state);away.location.siteId='market';
  assert(!engine.isLocalMarket(away,{type:'free',text:'le pago'}));
  const differentRecipient=structuredClone(casual.state);differentRecipient.history.focus=person.id;
  assert(!engine.isLocalMarket(differentRecipient,{type:'free',text:'le pago'}));
  assert(engine.isLocalMarket(differentRecipient,{type:'free',text:named+', le pago'}));
  assert(engine.isLocalMarket(differentRecipient,{type:'free',text:'Le pago a '+named}));
  const bundle=await run(talk.state,en?'I buy three fine outfits':'Compro tres conjuntos elegantes');
  assert.equal(bundle.response.delta.bits,0);assert.equal(bundle.state.history.purchaseOffer.items[0].qty,3);
  const sum=await run(bundle.state,en?'I pay for all three':'Le pago los tres');
  assert.equal(sum.response.delta.bits,-600);assert.equal(sum.state.inventory.find(x=>x.itemId==='pl-6-3').qty,3);
  assert.equal(sum.record.calls.length,0);assert.deepEqual(sum.state.party,state.party);
  // Compound checkout: the same action pays the bill and an exact voluntary
  // gratuity. Neither can settle without the other, and the item count remains
  // that of the agreed basket, not the number of denominations mentioned.
  for(const phrase of ['le pago 6 anclas y dejo 2 tides de propina','I pay her 6 anchors and leave 2 tides as a tip','le pago y le dejo dos mareas de propina','I pay the bill and tip her 2 tides','I pay 6 anchors, leave 2 tides as a tip','le pago 6 anclas y 2 tides de propina','le pago, y dejo 2 tides de propina','le pago 10 tides y 5 anclas y dejo 2 tides de propina']){
    assert(engine.isLocalMarket(bundle.state,{type:'free',text:phrase}),phrase);
    const paid=await run(bundle.state,phrase);
    assert.equal(paid.response.delta.bits,-620,phrase);
    assert.equal(paid.state.inventory.find(x=>x.itemId==='pl-6-3').qty,3);
    assert.equal(paid.state.purse.bits,380);
    assert.equal(coinTotal(paid.state.purse.coins),380);
    assert.deepEqual(paid.response.action.steps.map(x=>[x.kind,x.bits]),[['buy',-600],['tip',-20]]);
    assert(paid.state.npcs[keeper].memory.some(x=>String(x.text||x).includes('20 Bits')));
    assert.equal(paid.record.calls.length,0);
    assert.deepEqual(paid.state.party,state.party);
    assert(!paid.state.history.purchaseOffer);
    const repeated=await run(paid.state,phrase);
    assert.equal(repeated.response.delta.bits,0);
    assert.deepEqual(repeated.state.inventory,paid.state.inventory);
  }
  for(const phrase of ['le pago 5 anclas y dejo 2 tides de propina','I pay 6 anchors and leave a tip','I pay 6 anchors and leave 2 tides as a tip for Didi','le pago 6 anclas y dejo 2.5 tides de propina']){
    assert(engine.isLocalMarket(bundle.state,{type:'free',text:phrase}),phrase);
    const refused=await run(bundle.state,phrase);
    assert.equal(refused.response.delta.bits,0,phrase);
    assert(refused.state.history.purchaseOffer);
    assert.deepEqual(refused.state.inventory,bundle.state.inventory);
  }
  const short=structuredClone(bundle.state);short.purse.bits=610;delete short.purse.coins;
  const tipBlocked=await run(short,'le pago 6 anclas y dejo 2 tides de propina');
  assert.equal(tipBlocked.response.delta.bits,0);assert(tipBlocked.state.history.purchaseOffer);
  assert.deepEqual(tipBlocked.state.inventory,short.inventory);
  const sequence=await run(bundle.state,en?'I pay 6 anchors and leave 2 tides as a tip, put it on and leave the shop':'Le pago 6 anclas y dejo 2 tides de propina, me lo pongo y salgo de la tienda');
  assert.equal(sequence.response.delta.bits,-620);
  assert.equal(sequence.state.inventory.find(x=>x.itemId==='pl-6-3').qty,3);
  assert.equal(sequence.state.outfit.worn,'pl-6-3');assert(!sequence.state.history.clothingShop);
  assert.deepEqual(sequence.response.action.steps.map(x=>x.kind),['buy','tip','change','look']);
  assert.equal(sequence.record.calls.length,0);
  assert.deepEqual(sequence.state.party,state.party);
  const badSequence=await run(bundle.state,'I pay 6 anchors and leave 2 tides as a tip and go to Atlantis');
  assert.equal(badSequence.response.delta.bits,0);assert(badSequence.state.history.purchaseOffer);
  assert.deepEqual(badSequence.state.inventory,bundle.state.inventory);
  // Legacy save: prepared parcels and a canonical quote in current-scene
  // prose, but no authoritative order. Requote first, then settle once.
  const legacy=structuredClone(talk.state);
  delete legacy.history.purchaseOffer;
  legacy.history.lastExchange={placeId:'goldwind',siteId:'sovereign-harbor',player:en?'I pay her':'Le pago',
    reply:en?'The keeper straightens the three parcels on the counter. “Clothes fit for the Turning are two Anchors an outfit. Shall we start with yours?” The payment is still pending. Your purse remains untouched.':'El encargado acomoda los tres paquetes en el mostrador. «Ropa digna de la Vuelta cuesta dos anclas por conjunto. ¿Empezamos por el tuyo?» El pago sigue pendiente.'};
  validateState(legacy,world);
  const recover=await run(legacy,'le pago');
  assert.equal(recover.response.delta.bits,0);assert.deepEqual(recover.state.inventory,legacy.inventory);
  assert.equal(recover.state.history.purchaseOffer.items[0].qty,3);
  const proposed=recover.response.choices.find(a=>a.id.startsWith('buy:confirm:'));assert(proposed);
  assert.equal(recover.record.calls.length,0);
  const recoveredTip=await run(legacy,'le pago 6 anclas y dejo 2 tides de propina');
  assert.equal(recoveredTip.response.delta.bits,0);assert.deepEqual(recoveredTip.state.history.purchaseOffer.tip,{bits:20,npc:keeper});
  const reloadedTip=JSON.parse(JSON.stringify(recoveredTip.state));validateState(reloadedTip,world);
  const tipChoice=engine.playerView(reloadedTip).choices.find(a=>a.id.startsWith('buy:confirm:'));assert(tipChoice);
  for(const phrase of ['le pago',{type:'choice',choiceId:tipChoice.id}]){
    const paid=await run(reloadedTip,phrase);
    assert.equal(paid.response.delta.bits,-620);assert.equal(paid.state.inventory.find(x=>x.itemId==='pl-6-3').qty,3);
    assert.deepEqual(paid.response.action.steps.map(x=>x.bits),[-600,-20]);
  }
  const noTip=await run(reloadedTip,'le pago 6 anclas sin propina');
  assert.equal(noTip.response.delta.bits,-600);
  const recoveredPayment=await run(JSON.parse(JSON.stringify(recover.state)),'le pago');
  assert.equal(recoveredPayment.response.delta.bits,-600);assert.equal(recoveredPayment.state.inventory.find(x=>x.itemId==='pl-6-3').qty,3);
  assert.equal(recoveredPayment.record.calls.length,0);
  await assert.rejects(run(recoveredPayment.state,{type:'choice',choiceId:proposed.id}),/not available/);
  const legacyWrong=structuredClone(legacy);legacyWrong.history.lastExchange.reply=en?'Three parcels. Clothes fit for the Turning are six Anchors an outfit. Payment is still pending.':'Tres paquetes. Ropa digna de la Vuelta cuesta seis anclas por conjunto. El pago sigue pendiente.';
  const uncertain=await run(legacyWrong,'le pago');
  assert.equal(uncertain.response.delta.bits,0);assert(!uncertain.state.history.purchaseOffer);assert.deepEqual(uncertain.state.inventory,legacyWrong.inventory);
  // Insufficient money never discards the unpaid basket or partially buys it.
  const notEnough=structuredClone(recover.state);notEnough.purse.bits=50;delete notEnough.purse.coins;
  const blocked=await run(notEnough,'le pago');
  assert.equal(blocked.response.delta.bits,0);assert.equal(blocked.state.history.purchaseOffer.items[0].qty,3);
  assert.deepEqual(blocked.state.inventory,notEnough.inventory);
  const leave=await run(inShopBuy.state,en?'I leave the shop':'Salgo de la tienda');
  assert(!leave.state.history.clothingShop);assert(!engine.contextFor(leave.state,{type:'free',text:'hello'},engine.affordances(leave.state),[]).npcs.some(n=>n.id===keeper));
  // Reproduce the owner's real loop: the purchase is final; a natural goodbye
  // and exit close the interior, then the hired companion leads the party to
  // a different public interior. Same district does not mean same scene.
  const withNell=structuredClone(inShopBuy.state);
  const nell=registerPerson(withNell,{name:'Nell',role:pair('Companion','Compañera'),placeId:'goldwind',siteId:'sovereign-harbor',turn:withNell.history.turns,limit:30,status:'companion'});
  withNell.party.companions.push(nell.id);
  const farewell=await run(withNell,en?'I thank '+named+' and we leave the shop':'Nos despedimos de '+named+' y salimos del local');
  assert(!farewell.state.history.clothingShop);assert.equal(farewell.response.delta.interior,null);assert.equal(farewell.record.calls.length,0);
  assert(!engine.playerView(farewell.state).localPeople.some(n=>n.id===keeper));
  for(const phrase of ['Didi, llévanos a la posada','Didi vamos a la posada','Didi, a la posada','Le digo a Didi que nos lleve a la posada','Didi, ¿puedes llevarnos a la posada?','Didi, take us to the inn','Didi, can you take us to the tavern?','I ask Didi to take us to the inn','Vamos a la posada']){
    assert(engine.isLocalMarket(farewell.state,{type:'free',text:phrase}),phrase);
    const arrived=await run(farewell.state,phrase);
    assert(arrived.state.history.publicInn,phrase);assert(!arrived.state.history.clothingShop,phrase);
    const host=arrived.state.history.publicInn;
    assert.notEqual(host,keeper);assert.equal(arrived.state.npcs[host].shopKind,'inn');
    assert.equal(arrived.response.speaker?.id,host);assert.equal(arrived.state.history.focus,host);
    assert.equal(arrived.response.delta.bits,0);assert.equal(arrived.record.calls.length,0);
    assert.deepEqual(arrived.state.inventory,withNell.inventory);assert.deepEqual(arrived.state.party,withNell.party);
    assert(!arrived.state.lodging);assert(arrived.response.delta.interior);
    const reloaded=JSON.parse(JSON.stringify(arrived.state));validateState(reloaded,world);
    const view=engine.playerView(reloaded);
    assert(view.place.interior);assert(view.localPeople.some(n=>n.id===host));assert(!view.localPeople.some(n=>n.id===keeper));
    assert(view.companionPresence.every(c=>c.present));
    assert(!view.actions.some(a=>a.id==='buy:pl-6-3'));
    const ctx=engine.contextFor(reloaded,{type:'free',text:'Hello'},engine.affordances(reloaded),[]);
    assert(ctx.publicInn);assert(!ctx.clothingShop);assert(!ctx.npcs.some(n=>n.id===keeper));assert(ctx.npcs.some(n=>n.id===host));
    assert(buildPrompt('narrate',ctx).turn.includes('publicInn'));
    const repeat=await run(reloaded,'Didi, take us to the inn');
    assert.equal(repeat.response.delta.minutes,0);assert.equal(repeat.state.history.publicInn,host);assert.equal(Object.keys(repeat.state.npcs).length,Object.keys(reloaded.npcs).length);
    // An inn is not a paid room. Explicit rental remains separate, and exiting
    // the rental returns to the same common room and the same innkeeper.
    const rented=await run(reloaded,{type:'choice',choiceId:'lodging:rent'},createMockNarrator());
    assert.equal(rented.state.lodging.innId,host);assert(!rented.state.history.publicInn);assert.equal(rented.response.delta.bits,-200);
    const downstairs=await run(rented.state,{type:'choice',choiceId:'lodging:leave'},createMockNarrator());
    assert.equal(downstairs.state.history.publicInn,host);assert(!downstairs.state.lodging.inside);
    const out=await run(reloaded,en?'We walk outside':'Salimos a la calle');
    assert(!out.state.history.publicInn);assert(!out.state.history.clothingShop);
  }
  // Even if the previous DM said you left but kept the shop open in the save,
  // the next unambiguous guide request exits it and arrives in one turn.
  const stale=await run(withNell,'Didi, take us to the inn');
  assert(stale.state.history.publicInn&&!stale.state.history.clothingShop);assert.deepEqual(stale.state.party,withNell.party);assert.equal(stale.response.delta.bits,0);
  const wrongKeeper={...createMockNarrator(),narrate(ctx){assert(!ctx.npcs.some(n=>n.id===keeper));assert(ctx.publicInn);return {proposal:{narration:named+' says, “What about these clothes?”',speaker:keeper,speech:[{index:0,npc:keeper}],choices:[],proposals:[],summary:'Wrong shopkeeper'},usage:null}}};
  const wrong=await run(stale.state,'Didi, what do you think of this place?',wrongKeeper);
  assert(!wrong.state.history.clothingShop);assert.equal(wrong.state.history.publicInn,stale.state.history.publicInn);assert.notEqual(wrong.response.speaker?.id,keeper);assert(!wrong.response.narration.includes('What about these clothes?'));
  const sameDistrict=await run(withNell,'Didi, take us to sovereign harbor');
  assert(!sameDistrict.state.history.clothingShop);assert.equal(sameDistrict.state.location.siteId,'sovereign-harbor');
  const vague=await run(farewell.state,'Didi, llévanos a la otra tienda');
  assert(!vague.state.history.clothingShop);assert(!vague.state.history.publicInn);assert(vague.response.choices.some(a=>a.id==='shop:inn'));
  const lead=structuredClone(farewell.state);lead.npcs[person.id].lastExchange={player:'Where next?',reply:'I can take you to an inn.'};
  const referred=await run(lead,'Didi, take us to the next place');
  assert(referred.state.history.publicInn&&!referred.state.history.clothingShop);
  // Approved local directory: same keeper across saves, authoritative district move,
  // two establishments in one district, no surprise charge or re-entry.
  const catalog=[
   {id:'1'.repeat(32),kind:'inn',placeId:'goldwind',siteId:'market',name:pair('The Lantern Bench','El Banco del Farol'),keeper:pair('Test Keeper One'),description:pair('A quiet inn','Una posada tranquila')},
   {id:'2'.repeat(32),kind:'inn',placeId:'goldwind',siteId:'market',name:pair('The Copper Door','La Puerta de Cobre'),keeper:pair('Test Keeper Two'),description:pair('An old inn','Una posada antigua')}
  ];
  const catRun=(s,action)=>engine.playTurn({state:s,action,narrator:noCalls,dice:diceRoller([10]),catalog});
  const catalogChoice='shop:catalog:'+catalog[0].id;
  assert(engine.playerView(withNell,catalog).actions.some(a=>a.id===catalogChoice));
  assert(engine.isLocalMarket(withNell,{type:'choice',choiceId:catalogChoice},catalog));
  const phrase=en?'Didi, take us to The Lantern Bench':'Didi, llévanos a El Banco del Farol';
  assert(engine.isLocalMarket(withNell,{type:'free',text:phrase},catalog));
  const namedInn=await catRun(withNell,{type:'free',text:phrase});
  const hostId=namedInn.state.history.publicInn;
  assert(hostId&&!namedInn.state.history.clothingShop);
  assert.equal(namedInn.state.location.siteId,'market');
  assert.equal(namedInn.state.npcs[hostId].name.en,'Test Keeper One');
  assert.equal(engine.playerView(namedInn.state,catalog).place.interior.en,'The Lantern Bench');
  assert.equal(namedInn.response.delta.bits,0);
  assert.deepEqual(namedInn.state.inventory,withNell.inventory);
  assert.deepEqual(namedInn.state.party,withNell.party);
  assert(namedInn.state.party.companions.every(id=>namedInn.state.npcs[id].siteId==='market'));
  const different=await catRun(namedInn.state,{type:'choice',choiceId:'shop:catalog:'+catalog[1].id});
  assert.notEqual(different.state.history.publicInn,hostId);
  assert.equal(engine.playerView(different.state,catalog).place.interior.en,'The Copper Door');
  assert(!engine.playerView(different.state,catalog).localPeople.some(n=>n.id===hostId));
  const back=await catRun(different.state,{type:'choice',choiceId:catalogChoice});
  assert.equal(back.state.history.publicInn,hostId);assert.equal(Object.keys(back.state.npcs).length,Object.keys(different.state.npcs).length);
  assert(!engine.isLocalMarket(withNell,{type:'free',text:en?'Where is The Lantern Bench?':'¿Dónde queda El Banco del Farol?'},catalog));
  assert(!engine.playerView(withNell,[]).actions.some(a=>a.id===catalogChoice));
  validateState(back.state,world);
  // A named district gets a real move, not a repetition of a walk.
  const guidedMove=await run(withNell,'Didi, take us to the market');
  assert.equal(guidedMove.state.location.siteId,'market');assert(!guidedMove.state.history.clothingShop);
  assert(guidedMove.state.party.companions.every(id=>guidedMove.state.npcs[id].siteId==='market'));
  assert(!engine.isLocalMarket(withNell,{type:'free',text:'Didi, where is the inn?'}));
  assert(!engine.isLocalMarket(withNell,{type:'free',text:'Didi, take us to the inn tomorrow'}));
  const again=await run(leave.state,en?'I return to the clothing shop':'Regreso a la tienda de ropa');
  assert.equal(again.state.history.clothingShop,keeper);assert.equal(Object.keys(again.state.npcs).length,Object.keys(visit.state.npcs).length);
  const move=await run(again.state,{type:'choice',choiceId:'move:market'},createMockNarrator());
  assert(!move.state.history.clothingShop);assert.deepEqual(move.state.party,state.party);
  const descriptive=await run(state,en?'I buy a black tailored outfit':'Compro un conjunto negro elegante');
  assert.equal(descriptive.response.delta.bits,0); assert.equal(descriptive.state.history.purchaseOffer.items[0].id,'pl-6-3');
  assert(descriptive.response.choices.some(a=>a.id.startsWith('buy:confirm:')));
  const ooc=await run(state,en?'(DM, I want to buy fine clothes.)':'(DM, quiero comprar ropa elegante.)');
  assert.equal(ooc.response.delta.bits,0);assert(ooc.response.choices.some(a=>a.id.startsWith('buy:pl-6-')));
  let result=await run(state,en?'I buy fine clothes':'Compro ropa elegante');
  assert.equal(result.response.delta.bits,0);assert.equal(result.state.history.purchaseOffer.items[0].price,200);
  const confirm=result.response.choices.find(a=>a.id.startsWith('buy:confirm:'));assert(confirm);
  assert(engine.isLocalMarket(result.state,{type:'choice',choiceId:confirm.id}));
  const accepted=await run(result.state,en?"I'll take it":'Me lo llevo');
  assert.equal(accepted.response.delta.bits,-200);assert.equal(accepted.state.inventory.find(x=>x.itemId==='pl-6-3').qty,1);
  assert.deepEqual(accepted.state.party,state.party);assert.equal(accepted.record.calls.length,0);
  assert(!accepted.state.history.purchaseOffer);assert(!engine.isLocalMarket(accepted.state,{type:'choice',choiceId:confirm.id}));
  await assert.rejects(run(accepted.state,{type:'choice',choiceId:confirm.id}),/not available/);
  const clicked=await run(result.state,{type:'choice',choiceId:confirm.id});
  assert.equal(clicked.state.purse.bits,800);assert.equal(clicked.state.inventory.find(x=>x.itemId==='pl-6-3').qty,1);
  const change=engine.affordances(accepted.state).find(a=>a.id==='change:pl-6-3');assert(change?.available);
  const poor=structuredClone(state);poor.purse.bits=10;poor.purse.coins=coinsForBits(10);
  const poorQuote=await run(poor,en?'How much are fine clothes?':'¿Cuánto cuesta la ropa elegante?');
  assert(!poorQuote.response.choices.some(a=>a.id.startsWith('buy:confirm:')));
  const denied=await run(poorQuote.state,en?"I'll take it":'Me lo llevo');
  assert.equal(denied.response.delta.bits,0);assert.deepEqual(denied.state.inventory,poor.inventory);
  const simple=await run(state,en?'I buy working clothes':'Compro ropa de trabajo');
  assert.equal(simple.response.delta.bits,-5);assert.equal(simple.state.inventory.find(x=>x.itemId==='pl-6-0').qty,1);
  assert.equal(simple.record.calls.length,0);
  const inquiry=await run(state,en?'Do you have fine clothes to buy?':'¿Tienen ropa elegante para comprar?');
  assert.equal(inquiry.response.delta.bits,0);
  const remote=structuredClone(result.state);remote.location.siteId='market';remote.npcs[person.id].siteId='market';
  assert(!engine.affordances(remote).some(a=>a.id.startsWith('buy:confirm:')));
 }
 console.log('P0 clothing market: persistent shopkeeper, exact bilingual conversational payment, atomic mixed-currency tip and routine checkout, plural/multi-outfit basket, legacy quote recovery, repeat-safe settlement, named recipients, insufficient funds, no model calls, no duplicate debits, persisted quote prioritization, guide-led inn arrival, public interior exits and wrong-keeper suppression passed (EN/ES).');
}
