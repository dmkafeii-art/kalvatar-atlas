// Owner-approved Astra alpha: request shape, output/price reservation and fallback under an unchanged ceiling.
// Fake provider only; no API key, real network, or billable requests.
import {createProviderNarrator,costMicro} from '../server/lib/narrator/provider.mjs';
import {narratorConfig,worstCaseTurn} from '../server/lib/narrator/index.mjs';
import {makeService,signIn,client,CHARACTER,rid,makeCounter,engine} from './server-helpers.mjs';
import {epochAt} from '../server/lib/calendar.mjs';
const counter=makeCounter(),ok=counter.assert;
const pricing={inputPerMTok:8,outputPerMTok:40,cachedInputPerMTok:0.4,cacheWriteInputPerMTok:10};
const env={SOLO_AI_MODE:'live',SOLO_AI_FORMAT:'openai',SOLO_AI_MODEL:'gpt-6.3-astra',SOLO_AI_KEY:'fake-key',SOLO_PRICE_INPUT_PER_MTOK:'8',SOLO_PRICE_OUTPUT_PER_MTOK:'40',SOLO_PRICE_CACHED_INPUT_PER_MTOK:'0.4',SOLO_PRICE_CACHE_WRITE_PER_MTOK:'10',SOLO_GLOBAL_MONTHLY_MICROUSD:'5000000'};
ok(narratorConfig(env).live&&narratorConfig(env).pricing.cacheWriteInputPerMTok===10,'Astra rates explicitly configured');
ok(!narratorConfig({...env,SOLO_PRICE_CACHE_WRITE_PER_MTOK:''}).live,'Astra fails closed without cache write rate');
const calls=[];
const fake=async(url,init)=>{
 const req=JSON.parse(init.body);calls.push(req);
 const narrate=req.messages[0].content.includes('Task: narrate');
 const data=narrate?{narration:'The quiet harbor smells of wood and salt.',choices:[],proposals:[],summary:'Looked around'}:{affordance:'look',intent:'Look'};
 return new Response(JSON.stringify({choices:[{message:{content:JSON.stringify(data)}}],usage:{prompt_tokens:2500,prompt_tokens_details:{cached_tokens:1000,cache_write_tokens:500},completion_tokens:200,completion_tokens_details:{reasoning_tokens:100}}}),{status:200});
};
const make=(fetchImpl=fake)=>createProviderNarrator({format:'openai',model:'gpt-6.3-astra',apiKey:'fake-key',pricing,fetchImpl});
const n=make(), E=engine(),s=E.createState({characterInput:CHARACTER,startId:'goldwind',language:'en',epoch:epochAt(new Date('2026-12-17T12:00:00Z'))});
const ctx=E.contextFor(s,{type:'free',text:'I look'},E.affordances(s),[]);
const i=await n.interpret(ctx),r=await n.narrate({...ctx,resolution:{}});
ok(calls[0].model==='gpt-6.3-astra'&&calls[0].reasoning_effort==='low'&&calls[0].service_tier==='default'&&calls[0].store===false,'standard, low-effort flagship request, no storage request');
ok(calls[0].max_completion_tokens===800&&calls[1].max_completion_tokens===1800&&calls.every(c=>c.response_format.type==='json_object'),'output caps include reasoning with JSON mode intact');
ok(i.usage.costMicro===21400&&r.usage.costMicro===21400&&i.usage.outputTokens===200,'ordinary, read, write and all completion tokens counted exactly');
ok(costMicro(pricing,{inputTokens:2500,cachedInputTokens:1000,outputTokens:200})===23400,'missing cache-write count conservatively estimates noncached input');
const two=worstCaseTurn(pricing,'free',n.plan),one=worstCaseTurn(pricing,'free',n.withAttempts(1).plan);
ok(two.calls===4&&one.calls===2&&two.micro===2*one.micro&&two.micro<500000,'full retry hold fits existing daily ceiling and single attempt is correctly bounded');
ok(two.outputTokens===5200&&worstCaseTurn(pricing,'choice',n.plan).outputTokens===3600,'reservation uses same combined output caps as requests');
let failed=0;
const timeout=make(async()=>{failed++;throw new Error('test timeout')});
let error;try{await timeout.withAttempts(1).interpret(ctx)}catch(e){error=e}
ok(failed===1&&error?.code==='narrator_unreachable'&&error.usages[0].estimated&&error.usages[0].costMicro>0,'uncertain timeout estimated once within reservation');
let broken=0;
const bad=make(async()=>{broken++;return new Response(JSON.stringify({choices:[{message:{content:''}}],usage:{prompt_tokens:2500,prompt_tokens_details:{cached_tokens:0,cache_write_tokens:0},completion_tokens:800}}),{status:200})});
error=null;try{await bad.withAttempts(1).interpret(ctx)}catch(e){error=e}
ok(broken===1&&error?.code==='narrator_invalid'&&error.usages.length===1,'single attempt never retries even malformed or exhausted JSON');
const at=Date.parse('2026-12-17T15:00:00Z');
const svc=makeService({narrator:n,pricing,env:{SOLO_GLOBAL_MONTHLY_MICROUSD:String(one.micro+10000),SOLO_USER_DAILY_MICROUSD:'500000',SOLO_USER_MONTHLY_MICROUSD:'3000000'},now:()=>at});
const user=signIn(svc.db,{email:'astra-fixture@example.test'}),api=client(svc.service,user.cookie);
const id=(await api.post('/api/solo/saves',{requestId:rid(),character:CHARACTER,startId:'goldwind',language:'en'})).body.save.id;
const submit=version=>api.post('/api/solo/saves/'+id+'/turns',{turnId:rid('t'),expectedVersion:version,action:{type:'free',text:'I look around the harbor'}});
let count=calls.length;
ok((await submit(1)).body.error==='ai_disabled'&&calls.length===count,'existing kill switch prevents all paid calls');
svc.db.sql.prepare("UPDATE solo_settings SET value='1' WHERE key='ai_enabled'").run();
const result=await submit(1);
ok(result.status===200&&calls.length===count+2,'when full hold cannot fit a separately reserved single-attempt turn succeeds');
const bill=svc.db.sql.prepare("SELECT spent,held FROM solo_budget WHERE scope LIKE 'global:%'").get();
ok(bill.spent===42800&&bill.held===0,'settles measured usage and releases unused hold');
count=calls.length;
ok((await submit(result.body.version)).body.error==='global_budget_exhausted'&&calls.length===count,'global cutoff still refuses before provider call');
const session=await api.get('/api/solo/session');ok(session.body.narrator.model==='gpt-6.3-astra','configured model exposed for deployment verification');
console.log('Astra checks:',counter.count, 'conservative free-turn reserves:',two.micro,one.micro);
