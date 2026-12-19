import assert from 'node:assert/strict';
import { rememberNpcFact, responseEndsQuestion, dialogueMomentum, NPC_MEMORY_KINDS } from '../server/lib/conversation-memory.mjs';
import { buildPrompt, BUDGET, worstCase } from '../server/lib/narrator/prompt.mjs';
let checks=0;
function ok(v,why){assert.ok(v,why);checks++;}
const mem=[];
rememberNpcFact(mem,{turn:1,text:'We agreed to visit the bakery tomorrow.',kind:'plan'});
rememberNpcFact(mem,{turn:2,text:'The traveler grew up inland.',kind:'personal'});
for(let i=3;i<105;i++)rememberNpcFact(mem,{turn:i,text:'Ordinary new topic '+i});
ok(mem.length===20,'fixed size after 100 turns');
ok(mem.some(m=>m.turn===1)&&mem.some(m=>m.turn===2),'old plans and personal disclosures resist chatter');
ok(mem.at(-1).turn===104,'newest ordinary fact survives');
ok(!rememberNpcFact(mem,{turn:105,text:'  WE AGREED TO VISIT THE BAKERY TOMORROW.  ',kind:'plan'}),'duplicate does not fill memory');
for(let i=105;i<130;i++)rememberNpcFact(mem,{turn:i,text:'Explicit personal fact '+i,kind:'personal'});
ok(mem.length===20&&mem.filter(m=>NPC_MEMORY_KINDS.includes(m.kind)).length===8,'eight durable anchors maximum');
ok(mem.filter(m=>!m.kind).length===12,'space remains for fresh ordinary memories');
const legacy=[{turn:1,text:'Legacy knowledge'}];
ok(rememberNpcFact(legacy,{turn:2,text:'Legacy knowledge',kind:'personal'})&&legacy[0].kind==='personal'&&legacy.length===1,'legacy entry can acquire anchor without duplication');
rememberNpcFact(legacy,{turn:3,text:'Another fact',kind:'invalid'});
ok(!legacy[1].kind,'unknown tag never persisted');
ok(responseEndsQuestion('“Will you come?”'),'quoted final question');
ok(responseEndsQuestion('¿Vienes mañana?»'),'ES final question');
ok(!responseEndsQuestion('“Will you come?” She waits.'),'not a question ending when prose follows');
ok(!responseEndsQuestion('She sets down the cup.'),'statement is not question');
const d=(npc,question)=>({action:'free',dialogue:{npc,question}});
const history=[d('local:one',true),d('local:one',true),{action:'ooc'},d('local:one',true)];
let momentum=dialogueMomentum(history,'local:one');
ok(momentum.turns===3&&momentum.questionRun===3,'tracks question loop across private aside');
ok(dialogueMomentum([...history,d('local:one',false)],'local:one').questionRun===0,'statement breaks question streak');
ok(dialogueMomentum([...history,{action:'move:other'}],'local:one')===null,'movement breaks loop');
ok(dialogueMomentum([...history,{action:'direction'}],'local:one')===null,'director turn breaks loop');
ok(dialogueMomentum([...history,d('local:two',true)],'local:one')===null,'speaker switch breaks loop');
ok(dialogueMomentum([{action:'free',summary:'legacy'}],'local:one')===null,'legacy history compatible');
ok(dialogueMomentum(history,null)===null,'no focus no pressure');
const ctx={language:'en',localScene:{present:[]},place:{id:'town'},npcs:[{id:'local:one',name:'Traveler',role:'A baker',relationship:{trust:0},memory:['Future bakery visit.']}],strangers:[],conversation:{focus:{id:'local:one'},momentum},preferences:{romance:'off'},clock:{},character:{name:'Player'},purse:3,inventory:[],quests:[],summary:'',recent:[],allowed:{},affordances:[],lore:[],action:{type:'free',text:'Hello'},resolution:{delta:{bits:0}}};
for(const lang of ['en','es'])for(const kind of ['interpret','narrate']){
 const p=buildPrompt(kind,{...ctx,language:lang});
 ok(p.system.length<=BUDGET[kind].system&&p.scene.length<=BUDGET[kind].scene&&p.turn.length<=BUDGET[kind].turn,'same prompt caps '+kind+' '+lang);
 ok(p.estimate.inputTokens<=worstCase(kind).inputTokens,'worst-case ceiling');
 ok(JSON.parse(p.turn).state.conversation.momentum.questionRun===3,'momentum available in bounded context');
 if(kind==='narrate'){
  ok(p.system.includes('momentum.questionRun >= 2')&&p.system.includes('personal=explicit')&&p.system.includes('plan=confirmed'),'specific pacing and memory guidance');
  ok(p.system.includes('honor boundaries/refusal')&&p.system.includes('fade before intimacy'),'adult romance bounds remain');
 }
}
console.log(checks+' conversation assertions passed');
