// Dependency-free regression test for the public local RPG, not the private Worker.
// Uses the actual inline game script with a minimal DOM, storage and deterministic d20.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const html=readFileSync(new URL('../tales-playtest.html',import.meta.url),'utf8');
const script=html.match(/<script>([\s\S]*?)<\/script>/)[1];
const ids=new Set([...html.matchAll(/\bid="([^"]+)"/g)].map(x=>x[1]));
const refs=[...script.matchAll(/\$\('([^']+)'\)|set\('([^']+)'/g)].map(x=>x[1]||x[2]);
assert.ok(refs.every(id=>ids.has(id)),'missing DOM ID');
function harness(death='consequences',language='es',reducedMotion=false,starterDice=[],sex='unspecified',profession='artisan'){
 class Node{constructor(){this.children=[];this.value='';this.textContent='';this.hidden=false;this.disabled=false;this.dataset={};this.attributes={};this.classList={toggle(){}}}append(...v){this.children.push(...v)}replaceChildren(...v){this.children=v}setAttribute(k,v){this.attributes[k]=v}focus(options){this.focusOptions=options}reset(){}}
 const nodes=new Map([...ids].map(id=>[id,new Node()]));
 const events={},scrolls=[];const doc={getElementById:id=>nodes.get(id),createElement:()=>new Node(),addEventListener:(name,fn)=>{events[name]=fn}};
 const data={};const storage={getItem:k=>data[k]??null,setItem:(k,v)=>data[k]=v};
 let queue=starterDice.slice();const rng={getRandomValues:a=>{a[0]=(queue.length?queue.shift():20)-1;return a}};
 const api=new Function('document','localStorage','window','crypto','confirm','location',script+`\nreturn {state:()=>state,actions:()=>available().map(a=>a.id),details:()=>available().map(({id,label,dice})=>({id,label,dice})),act:id=>{const a=available().find(x=>x.id===id);if(!a)throw Error('missing '+id);runAction(a)},setState:v=>{state=checkSave(JSON.parse(JSON.stringify(v)));render()},load,checkSave,roll};`)(doc,storage,{scrollTo:(...args)=>scrolls.push(args),matchMedia:()=>({matches:reducedMotion})},rng,()=>true,{search:'?lang='+language});
 for(const [id,value] of Object.entries({name:'Tester',ancestry:'Humano',profession,sex,background:'Viajero',death}))nodes.get(id).value=value;
 nodes.get('form').onsubmit({preventDefault(){}});
 return {...api,nodes,scrolls,events,dice:v=>queue=v.slice(),choice:id=>nodes.get('choices').children.flatMap(group=>group.children).find(b=>b.dataset.action===id)};
}
let count=0;function ok(x,message){assert.ok(x,message);count++}
const a=harness();
ok(a.state().checkpoint.hp===10,'initial safe point');
for(const id of ['ask','move:docks','search','help','nell:story','nell:plans','recruit','move:harbor','return'])a.act(id);
ok(a.state().adventure.xp===24,'milestone XP');a.act('talent:duelist');
ok(!a.actions().some(x=>x.startsWith('talent:')),'talent budget');
a.act('gear:knife');ok(a.state().bits===68&&a.state().adventure.weapon==='knife','knife');
a.act('move:docks');a.act('encounter:spar');ok(a.actions().every(x=>x.startsWith('fight:')),'combat lock');
a.act('fight:help');ok(!a.actions().includes('fight:help'),'one assist');
a.act('fight:attack');ok(a.state().adventure.combat.hp===4,'practice ignores weapons');
a.act('fight:attack');a.act('fight:attack');ok(a.state().adventure.spar==='won'&&a.state().adventure.xp===34,'practice win');
for(const id of ['move:harbor','rest','travel','encounter:road','fight:attack','fight:attack','fight:attack'])a.act(id);
ok(a.state().adventure.road==='won'&&a.state().adventure.xp===54,'road win');
a.act('talent:guarded');ok(JSON.stringify(a.load())===JSON.stringify(a.state()),'save reload');
const b=harness();b.act('travel');b.act('encounter:road');b.act('fight:talk');
ok(b.state().adventure.road==='peace'&&b.state().adventure.xp===20&&b.state().bits===63,'peace');
ok(!b.actions().includes('encounter:road'),'one-time encounter');b.act('talent:diplomat');ok(b.roll('persuasion').mod===0,'talent bonus');
const c=harness();c.act('travel');c.act('encounter:road');c.act('fight:flee');
ok(c.state().adventure.road==='escaped'&&c.state().adventure.xp===0,'retreat');
for(const mode of ['consequences','checkpoint','permanent']){
 const d=harness(mode);d.act('travel');const before=JSON.parse(JSON.stringify(d.state()));d.act('encounter:road');
 for(let i=0;i<5&&d.state().adventure.combat;i++){d.dice([1,20]);d.act('fight:attack')}
 ok(d.state().hp===0,'defeat '+mode);ok(JSON.stringify(d.load())===JSON.stringify(d.state()),'defeat reload '+mode);
 if(mode==='permanent')ok(d.state().adventure.ended&&d.actions().length===0,'ended');
 else if(mode==='checkpoint'){d.act('recover:checkpoint');ok(d.state().hp===before.hp&&d.state().bits===before.bits&&d.state().minutes===before.minutes&&d.state().adventure.road==='none','restore');ok(d.state().journal.length>before.journal.length,'history retained')}
 else{d.act('recover:consequences');ok(d.state().hp===1&&d.state().bits===before.bits-5&&!d.state().adventure.defeated,'recovery')}
}
const e=harness();e.act('move:docks');e.act('encounter:spar');
for(let i=0;i<8&&e.state().adventure.combat;i++){e.dice([1,20]);e.act('fight:attack')}
ok(e.state().hp===1&&e.state().adventure.spar==='lost'&&!e.state().adventure.defeated,'nonlethal sparring');
const legacy=JSON.parse(JSON.stringify(a.state()));delete legacy.adventure;delete legacy.checkpoint;
ok(a.checkSave(legacy).adventure.xp===24,'legacy migration');
const z=harness();z.act('travel');z.act('encounter:road');z.dice([20]);z.act('fight:defend');ok(z.state().hp===8,'guard');
z.dice([20,1]);z.act('fight:feint');ok(z.state().adventure.combat.feint,'feint');z.dice([20,1]);z.act('fight:attack');ok(z.state().check.mod===3&&!z.state().adventure.combat.feint,'feint consumed');
const coat=harness();coat.act('buy');coat.act('ask');coat.act('move:docks');coat.dice([1]);coat.act('search');ok(!coat.state().conditions.includes('Empapado'),'oilskin protects');

const faces=harness();
faces.act('move:bank');faces.act('ery:meet');ok(faces.state().faces.folio==='active','scholar encounter');
faces.act('folio:decline');ok(faces.state().faces.folio==='declined','decline optional');
faces.act('folio:accept');faces.act('move:old');faces.act('folio:read');
ok(faces.state().faces.method==='read'&&faces.state().faces.ery.respect===1,'scholar clue');
faces.act('move:bank');faces.act('folio:return');
ok(faces.state().bits===68&&faces.state().adventure.xp===14&&faces.state().faces.ery.trust===2,'folio reward');
ok(!faces.actions().includes('folio:return'),'no duplicate reward');
faces.act('ery:curiosity');ok(faces.state().faces.ery.affection===1&&!faces.actions().includes('ery:profit'),'exclusive answer');
faces.act('ery:recruit');ok(faces.state().faces.ery.joined&&faces.state().adventure.xp===20,'recruit');
faces.act('ery:dismiss');ok(!faces.state().faces.ery.joined,'dismiss');
faces.act('ery:recruit');ok(faces.state().adventure.xp===20,'recruit XP once');
for(const id of ['move:docks','help','nell:story','nell:freedom','recruit','nell:bond'])faces.act(id);
ok(faces.state().companion&&faces.state().faces.ery.joined,'two companions');
ok(faces.state().faces.nell.affection===3&&faces.state().faces.nell.respect===1,'Nell bond');
ok(!faces.actions().includes('nell:home')&&!faces.actions().includes('nell:bond'),'exclusive Nell answer');
faces.act('party:talk');ok(!faces.actions().includes('party:talk'),'group scene once');
faces.act('move:bank');faces.act('purse:find');faces.act('purse:keep');ok(faces.state().faces.nell.tension===2,'Nell disapproval');
faces.act('move:harbor');faces.act('travel');faces.act('boat:ask');
ok(faces.actions().includes('boat:scholar')&&!faces.actions().includes('boat:rope'),'scholar unlocks alternative');
faces.act('boat:scholar');ok(faces.state().extra.boat==='done'&&faces.state().check===null&&faces.state().faces.ery.respect===2,'scholar solution');
faces.act('encounter:road');faces.dice([1]);faces.act('fight:counsel');ok(!faces.actions().includes('fight:counsel')&&faces.state().adventure.combat.counsel,'once per encounter counsel');
faces.dice([12]);faces.act('fight:talk');ok(faces.state().adventure.road==='peace','counsel bonus resolves negotiation');
ok(JSON.stringify(faces.load())===JSON.stringify(faces.state()),'faces save reload');
for(const [method,skill] of [['ask','persuasion'],['trade','trade']]){const f=harness();f.act('move:bank');f.act('ery:meet');f.act('move:old');f.dice([1]);f.act('folio:'+method);ok(f.state().faces.folio==='clue'&&f.state().check.skill===skill&&!f.state().check.ok,'alternative failed roll still finds folio');f.act('move:bank');f.act('folio:return');ok(f.state().bits===68,'alternate reward')}
const prior=JSON.parse(JSON.stringify(a.state()));delete prior.faces;
ok(a.checkSave(prior).faces.nell.respect===1&&a.checkSave(prior).faces.nell.affection===1,'01.3 migration');
let rejected=false;try{faces.checkSave({...faces.state(),faces:{...faces.state().faces,ery:{...faces.state().faces.ery,trust:99}}})}catch{rejected=true}ok(rejected,'invalid relationship rejected');


const diceTest=harness();
ok(diceTest.details().every(a=>!a.dice),'initial non-random actions unmarked');
diceTest.act('ask');diceTest.act('move:docks');
ok(diceTest.details().find(a=>a.id==='search').dice.skill==='investigation','search check shown');
ok(diceTest.details().find(a=>a.id==='help').dice.skill==='athletics','Nell check shown');
ok(diceTest.details().find(a=>a.id==='work').dice.skill==='athletics','job check shown');
diceTest.act('encounter:spar');
ok(diceTest.details().find(a=>a.id==='fight:attack').dice.dc===10,'sparring DC shown');
ok(diceTest.details().find(a=>a.id==='fight:defend').dice.enemy===true,'defending enemy roll shown');
ok(!diceTest.details().find(a=>a.id==='fight:flee').dice,'retreat is not a check');
const en=harness('consequences','en'),es=harness('consequences','es');
ok(en.nodes.get('story').textContent.startsWith('The second bell'),'English opening');
ok(es.nodes.get('story').textContent.startsWith('La segunda campana'),'Spanish opening unchanged');
for(const id of ['ask','move:docks','search','help','nell:story','nell:plans','recruit','move:harbor','return','gear:knife','move:docks','encounter:spar','fight:help','fight:attack','fight:attack','fight:attack']){
 en.act(id);es.act(id);ok(JSON.stringify(en.state())===JSON.stringify(es.state()),'same mechanics and save '+id);
}
ok(en.nodes.get('story').textContent.includes('instructor raises a hand'),'English combat result');
ok(en.nodes.get('dice').textContent.includes('SUCCESS'),'English dice result');
ok(en.nodes.get('saveStatus').textContent==='Saved in this browser.','English save status');
const en2=harness('consequences','en');en2.act('move:bank');en2.act('ery:meet');en2.act('move:old');en2.act('folio:read');ok(en2.nodes.get('story').textContent.includes('copyist'),'English folio quest');
en2.act('move:bank');en2.act('folio:return');en2.act('ery:recruit');en2.act('move:harbor');en2.act('travel');en2.act('boat:ask');ok(!en2.details().find(a=>a.id==='boat:scholar').dice,'scholar bypass has no roll');en2.act('boat:scholar');ok(en2.nodes.get('story').textContent.includes('His knowledge avoided a risky roll'),'English scholar outcome');


const tap=harness(),beforeTap=JSON.stringify(tap.state()),beforeScroll=tap.scrolls.length;
const askButton=tap.choice('ask'),lookButton=tap.choice('look');
askButton.onclick();ok(JSON.stringify(tap.state())===beforeTap&&tap.scrolls.length===beforeScroll,'first tap does not act or scroll');
ok(askButton.dataset.selected==='true'&&askButton.attributes['aria-pressed']==='true'&&!askButton.children.at(-1).hidden,'first tap marks choice and shows confirmation');
lookButton.onclick();ok(askButton.dataset.selected==='false'&&lookButton.dataset.selected==='true'&&JSON.stringify(tap.state())===beforeTap,'different choice only changes selection');
tap.events.keydown({key:'Escape',preventDefault(){}});
ok(lookButton.dataset.selected==='false'&&JSON.stringify(tap.state())===beforeTap,'escape cancels');
askButton.onclick();tap.nodes.get('free').onfocus();ok(askButton.dataset.selected==='false','typing cancels pending choice');
askButton.onclick();askButton.onclick();
ok(tap.state().quest==='search'&&tap.state().journal.length===1,'second tap executes exactly once');
ok(tap.scrolls.length===beforeScroll+1&&tap.scrolls.at(-1)[0].top===0&&tap.scrolls.at(-1)[0].behavior==='smooth','confirmed turn scrolls to top');
ok(tap.nodes.get('story').focusOptions.preventScroll===true,'new narrative receives focus');
askButton.onclick();lookButton.onclick();ok(tap.state().journal.length===1,'stale buttons cannot execute another turn');
const newLook=tap.choice('look');newLook.onclick();ok(tap.state().journal.length===1,'fresh turn requires confirmation again');newLook.onclick();ok(tap.state().journal.length===2,'fresh confirmation succeeds');
const englishTap=harness('consequences','en',true);const englishAsk=englishTap.choice('ask');englishAsk.onclick();
ok(englishAsk.children.at(-1).textContent==='Tap again to confirm'&&englishTap.nodes.get('choiceStatus').textContent.startsWith('Choice selected.'),'English confirmation');
englishAsk.onclick();ok(englishTap.scrolls.at(-1)[0].behavior==='instant','reduced motion returns immediately');
const typed=harness();typed.choice('ask').onclick();typed.nodes.get('free').value='observar';typed.nodes.get('freeForm').onsubmit({preventDefault(){}});
ok(typed.state().quest==='none'&&typed.state().journal.length===1&&typed.scrolls.at(-1)[0].top===0,'explicit typed action executes and scrolls');


const ambient=harness(),original=JSON.stringify(ambient.state()),move=ambient.choice('move:bazaar');
ambient.dice([1,8]);move.onclick();ok(JSON.stringify(ambient.state())===original,'unconfirmed move does not trigger random encounter');
move.onclick();ok(ambient.state().wander.pending==='basket'&&ambient.state().minutes===30,'contextual crowd encounter on confirmed move');
ok(ambient.actions().every(id=>id.startsWith('ambient:')),'resolve encounter before other actions');
ok(ambient.details().find(a=>a.id==='ambient:notice').dice.dc===12,'perception DC disclosed');
ok(!ambient.nodes.get('ambientBanner').hidden,'ambient banner visible');
ok(JSON.stringify(ambient.load())===JSON.stringify(ambient.state()),'pending encounter saved');
ambient.dice([1]);ambient.act('ambient:notice');ok(ambient.state().wander.pending==='spill'&&!ambient.state().check.ok,'failed perception creates follow-up');
ok(ambient.state().story.includes('frutas caen'),'failure prose');
ambient.act('ambient:pick');ok(ambient.state().wander.pending===null&&ambient.state().extra.standing===1,'apology resolves scene');
ok(ambient.actions().includes('move:old')&&ambient.nodes.get('ambientBanner').hidden,'normal exploration restored');
ambient.dice([1]);ambient.act('move:docks');ok(ambient.state().wander.pending===null,'one uninterrupted movement after event');
ambient.dice([1]);ambient.act('move:harbor');ok(ambient.state().wander.pending==='barrel','port event on next eligible movement');
ambient.act('ambient:warn');ok(ambient.state().wander.pending===null,'safe option needs no check');
ambient.dice([20]);ambient.act('move:old');ok(ambient.state().wander.pending===null,'ordinary movement can be uneventful');
const night=harness();let nightSave=JSON.parse(JSON.stringify(night.state()));nightSave.minutes=720;night.setState(nightSave);night.dice([1]);night.act('move:bank');ok(night.state().wander.pending==='lantern','night selects night event');
ok(!night.actions().includes('ambient:light'),'lantern solution gated');night.act('ambient:slow');ok(night.state().wander.pending===null,'safe night resolution');
const lamp=harness();lamp.act('market:lantern');let lampSave=JSON.parse(JSON.stringify(lamp.state()));lampSave.minutes=720;lamp.setState(lampSave);lamp.dice([1]);lamp.act('move:bank');ok(lamp.actions().includes('ambient:light'),'equipment unlocks safe light choice');lamp.act('ambient:light');ok(lamp.state().check===null,'equipment avoids roll');
const fen=harness();fen.act('travel');fen.dice([1,1]);fen.act('walk:fen');ok(fen.state().wander.pending==='animal','animal only on fen walk');fen.act('ambient:avoid');ok(fen.state().place==='duskmire'&&fen.state().wander.pending===null,'returns to port');fen.act('walk:fen');fen.dice([1]);fen.act('walk:fen');ok(fen.state().wander.pending==='mud','different fen event after cooldown');fen.dice([1]);fen.act('ambient:track');ok(fen.state().conditions.includes('Empapado'),'terrain failure condition');
fen.dice([1,1]);fen.act('walk:fen');fen.act('walk:fen');ok(fen.state().wander.pending===null,'exhausted table never repeats');
const esEvent=harness('consequences','es'),enEvent=harness('consequences','en');
for(const g of [esEvent,enEvent]){g.dice([1,1]);g.act('move:bank');g.dice([20]);g.act('ambient:guide')}
ok(JSON.stringify(esEvent.state())===JSON.stringify(enEvent.state()),'same ambient save across languages');
ok(enEvent.nodes.get('story').textContent.includes('You recognize a landmark')&&enEvent.nodes.get('story').textContent.includes('After the encounter'),'English encounter resolution');
const oldSave=JSON.parse(JSON.stringify(esEvent.state()));delete oldSave.wander;ok(esEvent.checkSave(oldSave).wander.seen.length===0,'legacy migration');
let badWander=false;try{esEvent.checkSave({...esEvent.state(),wander:{moves:2,last:1,seen:['animal'],pending:'animal'}})}catch{badWander=true}ok(badWander,'reject wrong terrain pending');


const life=harness('consequences','es',false,[1,1],'female','sailor');
ok(life.state().character.sex==='female'&&life.state().inventory.includes('Botas de puerto')&&life.state().inventory.includes('Trozo de cabo'),'sex and contextual starter pack');
ok(life.state().inventory.includes('Daga')&&life.state().inventory.includes('Cuchara de madera')&&life.state().life.rations===2,'starter dagger and two rations');
ok(life.state().adventure.weapon==='dagger','starter dagger equipped');
const other=harness('consequences','en',false,[20,20],'male','scholar');
ok(other.state().inventory.includes('Sandalias resistentes')&&other.state().inventory.includes('Ficha de madera')&&other.state().inventory.includes('Cuaderno de notas'),'different random starter objects');
ok(other.nodes.get('info').textContent.includes('Male'),'English sex label');
ok(JSON.stringify(life.load())===JSON.stringify(life.state()),'starter gear not rerolled');
const drop=(g,part)=>g.nodes.get('inventory').children.find(r=>r.children[0].textContent.includes(part)).children[1];
const dagger=drop(life,'Daga'),start=JSON.stringify(life.state());dagger.onclick();
ok(JSON.stringify(life.state())===start&&dagger.dataset.selected==='true','discard first tap safe');
dagger.onclick();ok(!life.state().inventory.includes('Daga')&&life.state().adventure.weapon==='unarmed'&&life.state().minutes===0,'discard unequips and costs no time');
dagger.onclick();ok(life.state().journal.length===1,'discard stale button rejected');
life.act('life:eat');ok(life.state().life.rations===1&&life.state().life.lastMeal===20,'eat ration');
life.act('life:buy');ok(life.state().life.rations===2&&life.state().bits===58,'buy ration at canon price');
const ration=drop(life,'Raciones');ration.onclick();ration.onclick();ok(life.state().life.rations===1,'discard one ration');
for(let i=0;i<8;i++)life.act('life:wait');
ok(life.nodes.get('foodState').textContent==='Con hambre','hunger based on elapsed time');
ok(life.nodes.get('clock').textContent.includes('16:30'),'clock advances in minutes');
life.act('life:eat');ok(life.nodes.get('foodState').textContent==='Satisfecho'&&life.state().life.rations===0,'food restores satiety');
const beforeRest=life.state().minutes;life.act('rest');ok(life.state().minutes===beforeRest+480&&life.state().life.lastSleep===life.state().minutes,'eight hour sleep');
ok(life.nodes.get('sleepState').textContent==='Descansado','rested');
ok(life.state().life.day===1&&life.state().life.actions===1,'new day counter reset');
const daily=harness();for(let i=0;i<30;i++)daily.act('life:pause');
ok(daily.state().minutes===900&&daily.state().life.actions===30&&daily.nodes.get('clock').textContent.includes('23:00'),'thirty half-hour actions span fifteen hours');
daily.act('life:wait');ok(daily.state().life.day===1&&daily.state().life.actions===1,'midnight rollover');
const dateSave=JSON.parse(JSON.stringify(daily.state()));dateSave.minutes=13*1440;daily.setState(dateSave);ok(daily.nodes.get('clock').textContent.includes('Día quieto 1'),'still days');
dateSave.minutes=18*1440;daily.setState(dateSave);ok(daily.nodes.get('clock').textContent.includes('1 de Eo · 176 EC'),'new year');
const oldLife=JSON.parse(JSON.stringify(life.state()));delete oldLife.life;delete oldLife.character.sex;
const migratedLife=life.checkSave(oldLife);ok(migratedLife.life.rations===0&&migratedLife.character.sex==='unspecified'&&JSON.stringify(migratedLife.inventory)===JSON.stringify(oldLife.inventory),'legacy gear unchanged');
const questGear=harness();questGear.act('ask');questGear.act('move:docks');questGear.act('search');
const questRow=questGear.nodes.get('inventory').children.find(r=>r.children[0].textContent.includes('Cartera de cuentas'));
ok(questRow.children.length===1,'active quest item protected');
const unsafe=harness();unsafe.act('move:docks');unsafe.act('encounter:spar');ok(unsafe.nodes.get('inventory').children.every(r=>r.children.length===1),'no discard during combat');
const dry=harness();dry.act('ask');dry.act('move:docks');dry.dice([1]);dry.act('search');ok(dry.state().conditions.includes('Empapado'),'wet before drying');dry.act('life:dry');ok(!dry.state().conditions.includes('Empapado'),'drying removes wet condition');
let invalidLife=false;try{life.checkSave({...life.state(),life:{...life.state().life,rations:-1}})}catch{invalidLife=true}ok(invalidLife,'invalid ration count refused');

console.log(count+' local RPG regression checks passed');
