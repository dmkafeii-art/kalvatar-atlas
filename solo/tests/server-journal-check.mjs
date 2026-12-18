// Private player-owned campaign journal, no live narrator, no AI charges.
import {makeService,signIn,client,CHARACTER,rid,makeCounter,ORIGIN} from './server-helpers.mjs';
import {createMockNarrator} from '../server/lib/narrator/mock.mjs';
import {buildPrompt,BUDGET} from '../server/lib/narrator/prompt.mjs';
const counter=makeCounter(),ok=counter.assert,mock=createMockNarrator();
let seen=null,interpreted=null;
const narrator={...mock,async interpret(ctx){interpreted=ctx;const a=ctx.affordances.find(x=>x.id==='talk:local:oswin');if(a&&/oswin/i.test(ctx.input.inCharacter))return {proposal:{affordance:a.id,intent:'Discuss the subject',check:null},usage:{}};return mock.interpret(ctx)},async narrate(ctx){seen=ctx;return mock.narrate(ctx)}};
const {db,service}=makeService({narrator,env:{SOLO_USER_TURNS_PER_MINUTE:'1000',SOLO_USER_DAILY_TURNS:'1000'}});
const user=signIn(db,{email:'journal-a@example.test'}),A=client(service,user.cookie),B=client(service,signIn(db,{email:'journal-b@example.test'}).cookie);
const created=await A.post('/api/solo/saves',{requestId:rid(),character:CHARACTER,startId:'goldwind',language:'en'});
const id=created.body.save.id,path='/api/solo/saves/'+id;
let version=1;
async function play(action,extra={}){
 const body={turnId:rid('t'),expectedVersion:version,action,...extra},r=await A.post(path+'/turns',body);
 ok(r.status===200,'turn committed: '+JSON.stringify(r.body.error||action));version=r.body.version;return {body,r};
}
const choice=choiceId=>({type:'choice',choiceId});
const free=text=>({type:'free',text});
await play(choice('beat:oswin-ask'));
const original='I tell Oswin about the moonstone compass from Café Miramar.';
const past=await play(free(original));
ok(past.r.body.journal.input.text===original&&!past.r.body.playtest,'private transcript captures exact text without diagnostics');
ok(past.r.body.journal.start.placeId==='goldwind'&&past.r.body.journal.participants.includes('local:oswin'),'record actual location and speaker');
ok((await A.post(path+'/turns',past.body)).body.replayed,'replay preserves one transcript');
// Repeated conversations with the same NPC on unrelated topics must not crowd out a specific older fact.
for(let i=0;i<14;i++)await play(free('I ask Oswin about local fishing.'));
const query=await A.get(path+'/turns?search=cafe&npc=local%3Aoswin&place=goldwind');
ok(query.status===200&&query.body.turns.length===1&&query.body.turns[0].journal.input.text===original,'search all committed turns with folded accents, speaker and place');
const no=await A.get(path+'/turns?search=cafe&npc=local%3Anell');
ok(no.body.turns.length===0,'speaker filter does not confuse NPCs');
ok((await B.get(path+'/turns?search=cafe')).status===404,'search is owner-only');
const firstPage=await A.get(path+'/turns?limit=2');
const secondPage=await A.get(path+'/turns?limit=2&before='+firstPage.body.next);
ok(firstPage.body.turns.length===2&&secondPage.body.turns.length===2&&!secondPage.body.turns.some(x=>firstPage.body.turns.some(y=>y.version===x.version)),'stable pages');
const asked=await play(free('I ask Oswin about the moonstone compass again.'));
ok(interpreted.journalRecall?.some(x=>x.player===original)&&seen.journalRecall?.some(x=>x.npc==='local:oswin'),'older relevant dialogue reaches both phases for its speaker');
for(const kind of ['interpret','narrate']){
 const prompt=buildPrompt(kind,kind==='interpret'?interpreted:seen);
 ok(prompt.system.length<=BUDGET[kind].system&&prompt.turn.length<=BUDGET[kind].turn&&JSON.parse(prompt.turn).state.journalRecall.length>0,'recall stays in prompt budget '+kind);
}
const turn=past.r.body.turn.turn;
ok((await B.post(path+'/bookmarks',{expectedVersion:version,turn,marked:true})).status===404,'other player cannot bookmark');
ok((await A.post(path+'/bookmarks',{expectedVersion:version-1,turn,marked:true})).status===409,'stale bookmark rejected');
const mark=await A.post(path+'/bookmarks',{expectedVersion:version,turn,marked:true});
ok(mark.status===200&&mark.body.view.history.bookmarks.includes(turn)&&mark.body.view.history.turns===asked.r.body.view.history.turns,'bookmark is persistent without a new story turn');version=mark.body.save.version;
const marked=await A.get(path+'/turns?marked=1');
ok(marked.body.turns.length===1&&marked.body.turns[0].turn.turn===turn,'bookmarks filter server-side');
const text=await service.handle(new Request(ORIGIN+path+'/export?format=text',{headers:{Cookie:user.cookie}}));
const transcript=await text.text();
ok(text.status===200&&text.headers.get('content-type').includes('text/plain')&&transcript.includes(original)&&transcript.includes('★ Turn '+turn),'readable export with bookmark and player text');
ok((await B.get(path+'/export')).status===404,'export owner-only');
const unmark=await A.post(path+'/bookmarks',{expectedVersion:version,turn,marked:false});version=unmark.body.save.version;
ok(unmark.status===200&&(await A.get(path+'/turns?marked=1')).body.turns.length===0,'unbookmark persists');
// An older response predating the journal stays discoverable by narration/diagnostic text, never reconstructed.
const row=db.sql.prepare('SELECT response,turn_id FROM solo_turns WHERE save_id=? ORDER BY base_version LIMIT 1').get(id);
const legacy=JSON.parse(row.response);delete legacy.journal;
db.sql.prepare('UPDATE solo_turns SET response=? WHERE save_id=? AND turn_id=?').run(JSON.stringify(legacy),id,row.turn_id);
const all=(await A.get(path+'/turns?limit=50')).body.turns;
ok(all.some(x=>x.turn.turn===1&&!x.journal),'legacy row stays readable');
const before=db.sql.prepare('SELECT state FROM solo_saves WHERE id=?').get(id),newTimeline=JSON.parse(before.state);newTimeline.history.restores=1;
db.sql.prepare('UPDATE solo_saves SET state=? WHERE id=?').run(JSON.stringify(newTimeline),id);
await play(free('I ask Oswin about the moonstone compass again.'));
ok(!interpreted.journalRecall?.length,'abandoned timeline dialogue cannot be recalled');
console.log(counter.count+' private campaign journal assertions passed');
