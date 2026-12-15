// Dependency-free regression test for the public local RPG, not the private Worker.
// Uses the actual inline game script with a minimal DOM, storage and deterministic d20.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const html=readFileSync(new URL('../tales-playtest.html',import.meta.url),'utf8');
const script=html.match(/<script>([\s\S]*?)<\/script>/)[1];
const ids=new Set([...html.matchAll(/\bid="([^"]+)"/g)].map(x=>x[1]));
const refs=[...script.matchAll(/\$\('([^']+)'\)|set\('([^']+)'/g)].map(x=>x[1]||x[2]);
assert.ok(refs.every(id=>ids.has(id)),'missing DOM ID');
function harness(death='consequences'){
 class Node{constructor(){this.children=[];this.value='';this.textContent='';this.hidden=false;this.disabled=false;this.dataset={};this.classList={toggle(){}}}append(...v){this.children.push(...v)}replaceChildren(...v){this.children=v}setAttribute(){}reset(){}}
 const nodes=new Map([...ids].map(id=>[id,new Node()]));
 const doc={getElementById:id=>nodes.get(id),createElement:()=>new Node()};
 const data={};const storage={getItem:k=>data[k]??null,setItem:(k,v)=>data[k]=v};
 let queue=[];const rng={getRandomValues:a=>{a[0]=(queue.length?queue.shift():20)-1;return a}};
 const api=new Function('document','localStorage','window','crypto','confirm',script+`\nreturn {state:()=>state,actions:()=>available().map(a=>a.id),act:id=>{const a=available().find(x=>x.id===id);if(!a)throw Error('missing '+id);runAction(a)},setState:v=>{state=checkSave(JSON.parse(JSON.stringify(v)));render()},load,checkSave,roll};`)(doc,storage,{scrollTo(){}},rng,()=>true);
 for(const [id,value] of Object.entries({name:'Tester',ancestry:'Humano',profession:'artisan',background:'Viajero',death}))nodes.get(id).value=value;
 nodes.get('form').onsubmit({preventDefault(){}});
 return {...api,nodes,dice:v=>queue=v.slice()};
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
console.log(count+' local RPG regression checks passed');
