// Professional leads must be local, player-specific and never grant employment automatically.
import {engine,CHARACTER,makeCounter} from './server-helpers.mjs';
import {epochAt} from '../server/lib/calendar.mjs';
import {diceRoller} from '../server/lib/rng.mjs';
import {createMockNarrator} from '../server/lib/narrator/mock.mjs';
const E=engine(),counter=makeCounter(),ok=counter.assert,narrator=createMockNarrator();
const start=(profession,language='en')=>E.createState({characterInput:{...CHARACTER,profession,customProfession:profession==='custom'?'Cartographer':''},origin:{},startId:'goldwind',language,epoch:epochAt(new Date('2026-12-14T15:00:00Z'))});
const act=(state,id)=>E.playTurn({state,action:{type:'choice',choiceId:id},narrator,dice:diceRoller([10])});
for(const [profession,site] of [['smuggler','sovereign-harbor'],['hunter','hunters-lodge'],['sailor','commons-harbor'],['scholar','sovereign-harbor'],['merchant','commons-harbor'],['guard','commons-harbor'],['healer','commons-harbor'],['artisan','commons-harbor'],['clerk','commons-harbor'],['custom','commons-harbor']]){
 let s=start(profession);
 if(s.location.siteId!==site)s=(await act(s,'move:'+site)).state;
 const id='profession:'+profession+':lead';
 ok(E.affordances(s).some(a=>a.id===id&&a.available),profession+' lead at appropriate site');
 const r=await act(s,id);
 ok(r.response.delta.bits===0&&Object.keys(r.state.quests).length===Object.keys(s.quests).length,'lead never grants money or quest');
}
let s=start('smuggler','es');
const r=await act(s,'work:profession-smuggler');
ok(r.response.delta.bits===1&&r.response.delta.minutes===60,'commission credits one Ola and consumes one hour');
ok(r.response.narration.includes('Ola'),'Spanish payout');
ok(!E.affordances(start('guard')).some(a=>a.id==='work:profession-smuggler'),'other profession cannot select specialized work');
console.log(counter.count+' professional origin assertions passed');
