import {engine,CHARACTER,makeCounter} from './server-helpers.mjs';
import {registerPerson} from '../server/lib/continuity.mjs';
import {wishOpportunity,heardWish,validWish} from '../server/lib/npc-wishes.mjs';
import {withoutFalseClaims} from '../server/lib/gate.mjs';
import {partsInProse} from '../server/lib/presence.mjs';
import {sceneKey} from '../server/lib/scene-flow.mjs';
import {buildPrompt,BUDGET} from '../server/lib/narrator/prompt.mjs';
import {epochAt} from '../server/lib/calendar.mjs';
import {diceRoller} from '../server/lib/rng.mjs';
const E=engine(),counter=makeCounter(),ok=counter.assert;
const n=(id,name,role='Companion',status='companion')=>({id,name:{en:name,es:name},role:{en:role,es:role},met:true,status});
const a=n('a','Valen','Guide'),b=n('b','Orrin'),mother=n('m','Serwen',"Valen's mother",'present');
const s={npcs:{a,b,m:mother},party:{companions:['a','b']},socialContinuity:{bonds:{a:{events:[{kind:'quest',turn:2}]}},ties:[{a:'a',b:'b',rapport:2}]}};
const ctx={npcs:[a,b],input:{inCharacter:'I listen.'},resolution:{},conversation:{}};
const opportunities=(state=s,c=ctx,day=1)=>Array.from({length:60},(_,i)=>wishOpportunity(state,c,{turn:(i+1)*5,day,nature:()=> 'playful'})).filter(Boolean);
const all=opportunities();
ok(new Set(all.map(x=>x.id)).size===2,'companions rotate');
for(const kind of ['family','gift','practice','celebrate','game','outing','rest'])ok(all.some(x=>x.kind===kind),'grounded kind '+kind);
ok(!opportunities({...s,npcs:{a,b}},ctx).some(x=>x.kind==='family'),'no invented family');
ok(!opportunities({...s,npcs:{...s.npcs,m:{...mother,status:'gone'}}},ctx).some(x=>x.kind==='family'),'gone relative not targeted');
ok(!opportunities({...s,npcs:{...s.npcs,c:n('c','Valen Other')}},ctx).some(x=>x.kind==='family'),'ambiguous relative not targeted');
ok(!opportunities({...s,secretTies:[{a:'a',b:'b'}]},ctx).some(x=>x.kind==='gift'),'no secret tie leak');
ok(!opportunities({...s,socialContinuity:{...s.socialContinuity,ties:[{a:'a',b:'b',rapport:2,discord:true}]}},ctx).some(x=>x.kind==='gift'),'no gift wish over unresolved disagreement');
for(const extra of [{resolution:{unasked:'existing'}},{resolution:{scene_director:{}}},{romanceRule:'private'},{conversation:{addressed:{id:'a'}}},{conversation:{absentAddressee:true}},{npcs:[]}])ok(!wishOpportunity(s,{...ctx,...extra},{turn:5,day:1}),'other priority');
for(const input of ['I want a cake','Quiero comprar un regalo','Sonrío y la beso','¿Qué quieren hacer?','I listen?'])ok(!wishOpportunity(s,{...ctx,input:{inCharacter:input}},{turn:5,day:1}),'no interference '+input);
const lines={family:['I would like to visit my mother.','Me gustaría visitar a mi madre.'],gift:['I would like to choose a gift.','Me gustaría elegir un regalo.'],practice:['I want to practice navigation.','Quisiera practicar navegación.'],celebrate:['I would like to celebrate our success.','Quisiera celebrar nuestro éxito.'],game:['I want to play a game.','Me gustaría jugar una partida.'],outing:['I would like to take a walk.','Me gustaría dar un paseo.'],rest:['I would like to rest.','Me gustaría descansar.']};
const quote=(text,npc='a',present=['a','b'])=>({narration:'«'+text+'»',spoken:[{index:0,npc}],present,turn:5,day:1});
for(const [kind,pair] of Object.entries(lines))for(const line of pair){
 const w=heardWish({id:'a',kind},quote(line));ok(w?.text===line&&validWish(w,1,5),'witnessed '+line);
}
for(const line of ['I would like to visit the shop.','I do not want to visit my mother.','Would you like to visit my mother?','I already visited my mother.','I would like to visit my mother, but not today.'])ok(!heardWish({id:'a',kind:'family'},quote(line)),'do not infer '+line);
ok(!heardWish({id:'a',kind:'family'},quote(lines.family[0],'b')),'wrong actor');
ok(!heardWish({id:'a',kind:'family'},quote(lines.family[0],'a',['b'])),'absent');
ok(!heardWish({id:'a',kind:'family'},{...quote(lines.family[0]),spoken:[{index:0,npc:'a'},{index:0,npc:'b'}]}),'ambiguous attribution');
ok(!validWish({kind:'family',text:'Invented',turn:5,day:1},1,5),'invalid old save wish');
const facts={language:'en',said:'I listen.',wishCast:[a],here:[],elsewhere:[],minutes:0,spent:0,gained:0,owned:[]};
for(const text of ['Valen smiles. Valen goes home.','Valen smiles. He heads home.','“I would like to rest,” Valen says and goes home.']){
 const cut=withoutFalseClaims(text,facts);ok(cut.removed.includes('departure')&&!partsInProse(cut.text,[a]).length,'wish cannot authorize departure '+text);
}
ok(!withoutFalseClaims('“I would like to go home,” Valen says.',facts).removed.length,'quoted wish is not departure');
ok(partsInProse('Valen heads home.',[a]).length===1&&!withoutFalseClaims('Valen heads home.',{...facts,wishCast:null}).removed.length,'ordinary departure path unchanged');
let seen,narrations=0,mode='wish';
for(const lang of ['en','es']){
 const state=E.createState({characterInput:CHARACTER,startId:'goldwind',language:lang,origin:{},epoch:epochAt(new Date('2026-12-19T15:00:00Z'))});
 const mate=registerPerson(state,{name:'Valen',...state.location,turn:0,limit:120,status:'companion'});mate.met=true;state.party.companions.push(mate.id);
 state.history.focus=null;state.history.turns=4;state.history.sceneFlow={key:sceneKey(state),started:1,turn:4,beats:4,progress:null,replies:0};
 const findKind=r=>Object.keys(lines).find(k=>r?.includes({family:'visit their known',gift:'choose a thoughtful',practice:'practice a skill',celebrate:'celebrate the recent',game:'play a friendly',outing:'take a leisurely',rest:'quiet time or rest'}[k]));
 const narrator={id:'wish-test',live:false,async interpret(){return {proposal:{affordance:null,intent:'conversation',check:null},usage:{}}},async narrate(c){seen=c;narrations++;const kind=findKind(c.resolution.scene_pulse),line=kind&&mode!=='ignore'?lines[kind][lang==='es'?1:0]:lang==='es'?'El viento sopla.':'The wind blows.';
 const narration=kind&&mode!=='ignore'?'«'+line+'» '+(mode==='leave'?(lang==='es'?'Valen se marcha a casa.':'Valen heads home.'):''):line;
 return {proposal:{speaker:kind&&mode!=='ignore'?mate.id:null,speech:kind&&mode!=='ignore'?[{index:0,npc:mate.id}]:[],narration,summary:'A quiet moment.',choices:[],proposals:[]},usage:{}}}};
 const input=lang==='es'?'Miro el mar.':'I look at the sea.';
 const play=async(text=input)=>E.playTurn({state:structuredClone(state),action:{type:'free',text},narrator,dice:diceRoller([10,10])});
 let count=narrations;mode='wish';const result=await play();const kind=findKind(seen.resolution.scene_pulse),w=result.state.socialContinuity?.bonds?.[mate.id]?.wish;
 ok(kind&&w?.kind===kind,lang+' actual remembered desire');ok(narrations===count+1,lang+' one narration');
 const prompt=buildPrompt('narrate',seen);ok(JSON.parse(prompt.turn).state.resolution.scene_pulse===seen.resolution.scene_pulse&&prompt.turn.length<=BUDGET.narrate.turn,lang+' prompt budget');
 ok(result.state.purse.bits===state.purse.bits&&JSON.stringify(result.state.location)===JSON.stringify(state.location)&&!result.state.npcs[mate.id].offDuty,lang+' wish no transaction or travel');
 ok(!wishOpportunity(result.state,{npcs:[mate],input:{inCharacter:input},resolution:{},conversation:{}},{turn:10,day:1}),lang+' same day no repeat');
 mode='ignore';const ignored=await play();ok(!ignored.state.socialContinuity?.bonds?.[mate.id]?.wish,lang+' unused cue not a memory');
 mode='leave';const cut=await play();ok(!cut.state.npcs[mate.id].offDuty&&!cut.state.socialContinuity?.bonds?.[mate.id]?.wish,lang+' unsafe departure cut; no fabricated wish');
 ok(!partsInProse(cut.response.narration,[mate]).length,lang+' departure not narrated');
 mode='wish';await play(lang==='es'?'Quiero comprar una tarta.':'I want to buy a cake.');ok(!findKind(seen.resolution.scene_pulse),lang+' concrete request wins');
}
console.log(counter.count+' NPC wishes checks passed');
