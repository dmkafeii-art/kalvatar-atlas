// Private Personal Connections: owner-only metadata and persistent encounters. No paid calls.
import {makeService,signIn,client,CHARACTER,rid,makeCounter,engine} from './server-helpers.mjs';
import {createMockNarrator} from '../server/lib/narrator/mock.mjs';
import {buildPrompt,BUDGET} from '../server/lib/narrator/prompt.mjs';
const counter=makeCounter(),ok=counter.assert,mock=createMockNarrator();
let calls=0,seen;const narrator={...mock,async interpret(x){calls++;return mock.interpret(x)},async narrate(x){calls++;seen=x;return mock.narrate(x)}};
const {db,service}=makeService({narrator,env:{SOLO_USER_TURNS_PER_MINUTE:'1000',SOLO_USER_DAILY_TURNS:'1000'}});
const A=client(service,signIn(db,{email:'connections-owner@example.test'}).cookie);
const B=client(service,signIn(db,{email:'connections-other@example.test'}).cookie);
const created=await A.post('/api/solo/saves',{requestId:rid(),character:{...CHARACTER,deathMode:'checkpoint'},startId:'goldwind',language:'en'});
ok(created.status===201,'old character flow unchanged');
const id=created.body.save.id,path='/api/solo/saves/'+id;
const contact={name:'Eren Testwick',kind:'partner',role:'Traveling cartographer',notes:'An adult, independent and fond of the player. Restless, witty. They have an adult romantic history but disagree about settling down.',lead:'A letter requested a meeting in this town.'};
const register=(who,v,c=contact,h)=>who.post(path+'/contacts',{expectedVersion:v,contact:c},h);
ok((await register(B,1)).status===404,'other player cannot register');
ok((await register(A,1,contact,{Origin:'https://evil.test'})).status===403,'same origin required');
ok((await register(A,1,{...contact,notes:'x'.repeat(801)})).status===422,'bounded notes');
ok((await register(A,1,{...contact,name:'Emma Lindholm'})).status===422,'cannot replace scheduled canon character');
const reg=await register(A,1);
ok(reg.status===200&&reg.body.save.version===2,'registration succeeds in existing save');
ok(reg.body.view.history.turns===0&&calls===0&&reg.body.view.purse.bits===created.body.view.purse.bits,'no story turn, model call or money to register');
const c=reg.body.view.personalConnections[0],cid=c.id,search='search:'+cid;
ok(c.stage==='unsearched'&&!reg.body.view.npcs[cid]&&reg.body.view.actions.some(a=>a.id===search),'known contact not physically present yet');
ok((await register(A,1)).status===409,'stale edit blocked');
ok((await register(A,2)).status===422,'duplicate contact blocked');
ok((await A.get(path)).body.view.personalConnections[0].notes===contact.notes,'private context survives reload');
ok((await B.get(path)).status===404&&(await B.get(path+'/export')).status===404,'contact not shared across owners');
const play=(v,choiceId)=>A.post(path+'/turns',{turnId:rid('t'),expectedVersion:v,action:{type:'choice',choiceId}});
const first=await A.post(path+'/turns',{turnId:rid('t'),expectedVersion:2,action:{type:'free',text:'I look for '+contact.name+'.'}});ok(first.status===200,'search action');
const lead=first.body.view.personalConnections[0];
ok(lead.stage==='lead'&&!first.body.view.npcs[cid]&&first.body.turn.delta.bits===0,'first search yields a real clue, not teleport or payment');
ok(seen.personalContact.stage==='lead'&&seen.resolution.authored.includes(contact.name),'correct private context and authored clue');
let v=first.body.version,current=first.body.view;
if(lead.siteId!==current.location.siteId){
 ok(!current.actions.some(a=>a.id===search),'cannot meet before moving to lead district');
 const moved=await play(v,'move:'+lead.siteId);ok(moved.status===200,'move to actual district');v=moved.body.version;current=moved.body.view;
}
const meet=await play(v,search);ok(meet.status===200,'reunion action');
v=meet.body.version;
const npc=meet.body.view.npcs[cid];
ok(npc?.met&&npc.saveLocal&&npc.entry===null&&meet.body.view.personalConnections[0].stage==='met','persistent save-local NPC materialized once');
ok(meet.body.view.conversationFocus===cid&&meet.body.view.actions.some(a=>a.id==='talk:'+cid)&&!meet.body.view.actions.some(a=>a.id===search),'reunion initializes conversation and does not repeat');
ok(seen.npcs.some(n=>n.id===cid&&n.identity.personalConnection)&&seen.personalContact.notes===contact.notes,'narrator sees personality and existing history on reunion');
for(const language of ['en','es'])for(const kind of ['interpret','narrate']){
 const p=buildPrompt(kind,{...seen,language}),t=JSON.parse(p.turn);
 ok(p.system.length<=BUDGET[kind].system&&t.state.personalContact.name===contact.name&&p.system.includes('private history'),'bounded private context '+kind+' '+language);
}
const talk=await play(v,'talk:'+cid);ok(talk.status===200&&talk.body.view.npcs[cid].memory.length>0,'ordinary conversation stores memories');
v=talk.body.version;
const edited=await register(A,v,{...contact,id:cid,notes:contact.notes+' Likes bad jokes.'});
ok(edited.status===200&&edited.body.view.npcs[cid].memory.length===talk.body.view.npcs[cid].memory.length,'editing notes preserves NPC memory');
ok((await A.get(path)).body.view.personalConnections[0].notes.endsWith('Likes bad jokes.'),'edited notes reload');
v=edited.body.save.version;
const raw=JSON.parse(db.sql.prepare('SELECT state FROM solo_saves WHERE id=?').get(id).state);
raw.status='defeated';raw.health.current=0;db.sql.prepare("UPDATE solo_saves SET state=?,status='defeated' WHERE id=?").run(JSON.stringify(raw),id);
const restore=await play(v,'restore');
ok(restore.status===200&&restore.body.view.personalConnections[0].stage==='unsearched'&&restore.body.view.personalConnections[0].notes.endsWith('Likes bad jokes.')&&!restore.body.view.npcs[cid],'checkpoint rewinds encounter but retains owner-edited history');
console.log(counter.count+' private connection assertions passed');
