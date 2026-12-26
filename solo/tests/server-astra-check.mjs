// Owner-approved Astra alpha: request shape, output/price reservation and fallback under an unchanged ceiling.
// Fake provider only; no API key, real network, or billable requests.
import {createProviderNarrator,costMicro} from '../server/lib/narrator/provider.mjs';
import {createNarrator,narratorConfig,worstCaseTurn} from '../server/lib/narrator/index.mjs';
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
 const narrate=JSON.stringify(req.messages[0].content).includes('Task: narrate');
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
const submit=version=>api.post('/api/solo/saves/'+id+'/turns',{turnId:rid('t'),expectedVersion:version,action:{type:'free',text:'I study the harbor crowd'}});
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


// Production hybrid: actions use Sol, visible story uses Astra; prices and retries follow the phase.
const hybridEnv={...env,SOLO_GLOBAL_MONTHLY_MICROUSD:'20000000',SOLO_USER_DAILY_MICROUSD:'3000000',SOLO_USER_MONTHLY_MICROUSD:'6000000',
  SOLO_INTERPRET_MODEL:'gpt-6.2-sol',SOLO_INTERPRET_PRICE_INPUT_PER_MTOK:'2',SOLO_INTERPRET_PRICE_OUTPUT_PER_MTOK:'10',
  SOLO_INTERPRET_PRICE_CACHED_INPUT_PER_MTOK:'0.10',SOLO_INTERPRET_PRICE_CACHE_WRITE_PER_MTOK:'2.50'};
const hc=narratorConfig(hybridEnv);
ok(hc.live&&hc.model==='gpt-6.3-astra'&&hc.interpretModel==='gpt-6.2-sol'&&hc.interpretPricing.cacheWriteInputPerMTok===2.5,'hybrid configuration separates models and prices');
ok(!narratorConfig({...hybridEnv,SOLO_INTERPRET_PRICE_CACHE_WRITE_PER_MTOK:''}).live&&!narratorConfig({...hybridEnv,SOLO_INTERPRET_MODEL:''}).live,'incomplete hybrid cannot silently use Astra or mix prices');
const h=createNarrator(hybridEnv,{fetchImpl:fake});
let start=calls.length;
const hi=await h.interpret(ctx),hn=await h.narrate({...ctx,resolution:{}});
ok(calls[start].model==='gpt-6.2-sol'&&calls[start+1].model==='gpt-6.3-astra'&&calls.slice(start).every(c=>c.reasoning_effort==='low'&&c.store===false),'each phase requests its own reasoning model');
ok(hi.usage.model==='gpt-6.2-sol'&&hi.usage.costMicro===5350&&hn.usage.model==='gpt-6.3-astra'&&hn.usage.costMicro===21400,'measured phases settle at their own exact rates');
const hTwo=worstCaseTurn(hc.pricing,'free',h.plan),hOne=worstCaseTurn(hc.pricing,'free',h.withAttempts(1).plan);
ok(hTwo.micro===2*hOne.micro&&hTwo.micro<two.micro&&hTwo.calls===4&&hOne.calls===2,'hybrid reserves less than full Astra, including permitted repair attempts');
ok(worstCaseTurn(hc.pricing,'choice',h.plan).micro===worstCaseTurn(pricing,'choice',n.plan).micro,'chosen actions reserve only Astra, not Sol');
ok(hTwo.micro===2*hOne.micro&&hOne.micro>165000&&hOne.micro<175000,'conservative mixed phase reserves at configured rates');
let retries=[];
const hRetry=createNarrator(hybridEnv,{fetchImpl:async(u,init)=>{
 const req=JSON.parse(init.body);retries.push(req.model);
 if(retries.length===1||retries.length===3)return new Response('{}',{status:503});
 return fake(u,init);
}});
const hri=await hRetry.interpret(ctx),hrn=await hRetry.narrate({...ctx,resolution:{}});
ok(retries.join(',')==='gpt-6.2-sol,gpt-6.2-sol,gpt-6.3-astra,gpt-6.3-astra'&&hri.usage.estimated&&hrn.usage.estimated&&hri.usage.costMicro+hrn.usage.costMicro<=hTwo.micro,'repair retries and estimated errors stay with original model and fit reserve');
const hs=makeService({narrator:h,pricing:hc.pricing,env:{...hybridEnv,SOLO_GLOBAL_MONTHLY_MICROUSD:String(hOne.micro+10000)},now:()=>at,sharedEngine:E});
const hUser=signIn(hs.db,{email:'hybrid-fixture@example.test'}),ha=client(hs.service,hUser.cookie);
const hId=(await ha.post('/api/solo/saves',{requestId:rid(),character:CHARACTER,startId:'goldwind',language:'en'})).body.save.id;
const hSubmit=version=>ha.post('/api/solo/saves/'+hId+'/turns',{turnId:rid('t'),expectedVersion:version,action:{type:'free',text:'I study the harbor crowd'}});
start=calls.length;
ok((await hSubmit(1)).body.error==='ai_disabled'&&calls.length===start,'hybrid honors the same D1 kill switch');
hs.db.sql.prepare("UPDATE solo_settings SET value='1' WHERE key='ai_enabled'").run();
const hResult=await hSubmit(1);
ok(hResult.status===200&&calls.length===start+2&&calls[start].model==='gpt-6.2-sol'&&calls[start+1].model==='gpt-6.3-astra','under lower headroom the real service reserves a single-attempt hybrid turn');
const hUsage=hs.db.sql.prepare("SELECT purpose,model,cost_micro FROM solo_usage ORDER BY purpose").all();
ok(hUsage.length===2&&hUsage[0].model==='gpt-6.2-sol'&&hUsage[0].cost_micro===5350&&hUsage[1].model==='gpt-6.3-astra'&&hUsage[1].cost_micro===21400,'D1 preserves per-phase model and costs');
const hBill=hs.db.sql.prepare("SELECT spent,held FROM solo_budget WHERE scope LIKE 'global:%'").get();
ok(hBill.spent===26750&&hBill.held===0,'measured hybrid spend, no stranded hold');
start=calls.length;
ok((await hSubmit(hResult.body.version)).body.error==='global_budget_exhausted'&&calls.length===start,'cannot exceed global budget by routing different models');
const hSession=await ha.get('/api/solo/session');
ok(hSession.body.narrator.model==='gpt-6.3-astra'&&hSession.body.narrator.interpretModel==='gpt-6.2-sol','session reports configured hybrid model pair');
console.log('Astra / Sol hybrid checks:',counter.count, 'conservative free-turn reserves:',hTwo.micro,hOne.micro);
