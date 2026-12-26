// Real service + D1-compatible SQLite + mock narrator. No live account, model or charges.
import {makeService,signIn,client,CHARACTER,rid,makeCounter} from './server-helpers.mjs';
import {createMockNarrator} from '../server/lib/narrator/mock.mjs';
import {buildPrompt,BUDGET} from '../server/lib/narrator/prompt.mjs';
import {archiveMemory,archivedOutcome,recallArchived,legacyOutcome} from '../server/lib/living-memory.mjs';
const counter=makeCounter(),ok=counter.assert;
const npc='local:oswin',other='local:nell',secret='The player prefers a moonstone compass from Café Miramar.';
const mock=createMockNarrator();let interpreted, narrated;
const narrator={...mock,
 async interpret(ctx){interpreted=ctx;const a=ctx.affordances.find(x=>x.id==='talk:'+npc);if(a&&/oswin/i.test(ctx.input.inCharacter))return {proposal:{affordance:a.id,intent:'Discuss the subject',check:null},usage:{}};return mock.interpret(ctx)},
 async narrate(ctx){
   narrated=ctx;const r=await mock.narrate(ctx);
   if(ctx.input.inCharacter.includes('Café Miramar'))r.proposal.proposals.push({type:'npc_memory',npc,text:secret});
   if(/fishing marker \d+/i.test(ctx.input.inCharacter))r.proposal.proposals.push({type:'npc_memory',npc,text:ctx.input.inCharacter});
   return r;
 }};
const {db,service}=makeService({narrator,env:{SOLO_USER_TURNS_PER_MINUTE:'1000',SOLO_USER_DAILY_TURNS:'1000'}});
const A=client(service,signIn(db,{email:'memory-a@example.test'}).cookie),B=client(service,signIn(db,{email:'memory-b@example.test'}).cookie);
const create=await A.post('/api/solo/saves',{requestId:rid(),character:CHARACTER,startId:'goldwind',language:'en'});
ok(create.status===200||create.status===201,'created save');
const id=create.body.save.id,path='/api/solo/saves/'+id;let version=create.body.save.version;
async function play(action){
 const result=await A.post(path+'/turns',{turnId:rid('t'),expectedVersion:version,action});
 ok(result.status===200,'committed '+JSON.stringify(action)+' '+JSON.stringify(result.body.error));
 version=result.body.version;return result.body;
}
const free=text=>({type:'free',text});
const first=await play({type:'choice',choiceId:'beat:oswin-ask'});
ok(first.journal.confirmed?.turn===first.turn.turn&&first.journal.confirmed.text.en.includes('Quest:'),'journal has actual committed quest outcome');
const old=await play(free('I tell Oswin about my moonstone compass from Café Miramar.'));
ok(old.journal.memories?.some(m=>m.npc===npc&&m.text===secret),'archive created from committed NPC memory');
for(let i=0;i<42;i++)await play(free('I tell Oswin about fishing marker '+i+'.'));
let state=JSON.parse(db.sql.prepare('SELECT state FROM solo_saves WHERE id=?').get(id).state);
ok(!state.npcs[npc].memory.some(m=>m.text===secret)&&state.npcs[npc].memory.length===40,'old memory evicted from bounded hot state');
// Simulate the ledger rolling over, without inventing any historical journal entries.
state.history.outcomes=[];
db.sql.prepare('UPDATE solo_saves SET state=? WHERE id=?').run(JSON.stringify(state),id);
// The old conversation was with a different NPC; Oswin was a witness and owns his
// separate recorded recollection. Use the synthetic saved row to verify both kinds.
const sharedRow=db.sql.prepare(`SELECT turn_id,response FROM solo_turns WHERE save_id=? AND json_extract(response,'$.turn.turn')=?`).get(id,old.turn.turn);
const shared=JSON.parse(sharedRow.response);shared.turn.speaker={id:other,name:{en:'Nell',es:'Nell'}};shared.turn.speech=[{id:other,index:0,name:{en:'Nell',es:'Nell'}}];shared.turn.narration='“The moonstone compass is lovely,” says Nell.';
db.sql.prepare('UPDATE solo_turns SET response=? WHERE save_id=? AND turn_id=?').run(JSON.stringify(shared),id,sharedRow.turn_id);
await play(free('I ask Oswin about my moonstone compass.'));
ok(interpreted.journalRecall?.some(r=>r.kind==='npc-memory'&&r.memory===secret&&r.npc===npc),'old private memory recalled from archive');
ok(narrated.journalRecall?.some(r=>r.memory===secret),'memory reaches narrator for same present NPC');
ok(narrated.journalRecall?.some(r=>r.kind==='gm-dialogue'&&r.npc===other&&r.with.includes('Nell')),'cross-speaker GM dialogue survives and records who spoke');
ok(narrated.journalRecall.length<=3,'combined recall shares the three-slot cap');
const prompt=buildPrompt('narrate',narrated);
ok(prompt.turn.length<=BUDGET.narrate.turn&&JSON.parse(prompt.turn).state.journalRecall?.some(r=>r.memory===secret),'bounded prompt retains exact archive memory');
ok(JSON.parse(prompt.turn).state.journalRecall.some(r=>r.kind==='gm-dialogue'&&r.with.includes('Nell')),'reserved past packs both NPC archive and global dialogue');
await play(free('What do I know about the tally-satchel?'));
ok(interpreted.confirmedOutcomes.some(f=>f.turn===first.turn.turn&&f.text.includes('Quest:')),'old confirmed outcome retrieved independent of recent ledger');
ok(narrated.confirmedOutcomes.some(f=>f.turn===first.turn.turn),'confirmed outcome also reaches narration');
ok((await B.get(path+'/turns?search=miramar')).status===404,'archive stays private to save owner');
// A legacy journal row has no archive but its exact mechanical delta still exists.
const originalRow=db.sql.prepare('SELECT turn_id,response FROM solo_turns WHERE save_id=? ORDER BY base_version LIMIT 1').get(id);
const legacy=JSON.parse(originalRow.response);delete legacy.journal.confirmed;
db.sql.prepare('UPDATE solo_turns SET response=? WHERE save_id=? AND turn_id=?').run(JSON.stringify(legacy),id,originalRow.turn_id);
await play(free('What do I know about the tally-satchel?'));
ok(interpreted.confirmedOutcomes.some(f=>f.turn===first.turn.turn&&f.text.includes('tally-satchel')),'older save recalls deterministic original delta without inventing prose');
// Exact archived row must stop being evidence when marked retconned.
const oldRow=db.sql.prepare(`SELECT turn_id,response FROM solo_turns WHERE save_id=? AND json_extract(response,'$.turn.turn')=?`).get(id,old.turn.turn);
const undone=JSON.parse(oldRow.response);undone.retconned=true;
db.sql.prepare('UPDATE solo_turns SET response=? WHERE save_id=? AND turn_id=?').run(JSON.stringify(undone),id,oldRow.turn_id);
await play(free('I ask Oswin about the moonstone compass.'));
ok(!interpreted.journalRecall?.some(r=>r.memory===secret),'retconned archive row is not evidence');
db.sql.prepare('UPDATE solo_turns SET response=? WHERE save_id=? AND turn_id=?').run(oldRow.response,id,oldRow.turn_id);

// Old memories from a different checkpoint timeline cannot leak back into active play.
state=JSON.parse(db.sql.prepare('SELECT state FROM solo_saves WHERE id=?').get(id).state);state.history.restores=1;
db.sql.prepare('UPDATE solo_saves SET state=? WHERE id=?').run(JSON.stringify(state),id);
await play(free('I ask Oswin about the moonstone compass.'));
ok(!interpreted.journalRecall?.some(r=>r.memory===secret),'discarded timeline memory never recalled');
const records=[{turn:{turn:5},journal:{memories:[{npc,text:secret},{npc:other,text:'moonstone belongs to Nell'}]}}];
const filtered=recallArchived(records,{npc,terms:['moonstone'],lang:'en'});
ok(filtered.memories.length===1&&filtered.memories[0].memory===secret,'memory recall isolates persistent NPC IDs');
ok(!recallArchived(records,{npc,terms:['moonstone'],lang:'en',knownMemory:[secret]}).memories.length,'hot memory not duplicated');
const before={npcs:{[npc]:{met:true,memory:[]}},history:{}},after={npcs:{[npc]:{met:true,memory:[{turn:5,text:secret}]}},history:{}};
ok(archiveMemory(before,after,{turn:5,action:{kind:'free'}},false).length===1,'newly committed memory archived');
ok(!archiveMemory(before,after,{turn:5,action:{kind:'free'}},true).length,'private mixed OOC not archived');
ok(!archiveMemory(before,after,{turn:5,action:{kind:'direction'}},false).length,'private direction not archived');
ok(!archiveMemory(before,after,{turn:5,action:{kind:'restore'},restored:{turn:1}},false).length,'restore does not re-archive old memories');
const facts=archivedOutcome({history:{outcomes:[]},location:{placeId:'goldwind',siteId:'lower-harbor'}},{turn:5,action:{kind:'free'}},{placeId:'goldwind',siteId:'lower-harbor',place:'Goldwind',site:'Lower Harbor',interior:null},{placeId:'goldwind',siteId:'lower-harbor',place:'Goldwind',site:'Lower Harbor',interior:"Didi's home"});
ok(facts.text.en.includes("Didi's home")&&facts.siteId==='lower-harbor','same-district interior arrival is a confirmed fact');
ok(!legacyOutcome({turn:{turn:5,narration:'You paid a million Bits',delta:{bits:0}}}),'an invented payment in prose is not a legacy outcome');
console.log(counter.count+' Living Memory archived evidence, NPC privacy and two-phase retrieval checks passed');
