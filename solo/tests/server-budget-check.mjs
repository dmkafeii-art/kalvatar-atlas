// Cost controls: the kill switch, global and per-player ceilings, atomic reservations under concurrency,
// exactly-once settlement, expired holds, and a live-mode turn on a fake provider that is refused before any
// call when the money is gone. No network.
import { makeService, signIn, client, CHARACTER, rid, makeCounter, createD1 } from './server-helpers.mjs';
import { createBudget, limitsFrom, HOLD_TTL } from '../server/lib/budget.mjs';
import { createProviderNarrator } from '../server/lib/narrator/provider.mjs';
import { worstCaseTurn } from '../server/lib/narrator/index.mjs';

const counter = makeCounter(), ok = counter.assert;
let clock = Date.parse('2026-12-14T15:00:00Z');
const now = () => clock;
const db = createD1();
const user = (id) => { db.sql.prepare("INSERT OR IGNORE INTO users (id, name, email, created_at, updated_at) VALUES (?, ?, ?, 'x', 'x')").run(id, id, id + '@x'); return id; };
const limits = limitsFrom({ SOLO_GLOBAL_MONTHLY_MICROUSD: '10000', SOLO_USER_DAILY_MICROUSD: '3000', SOLO_USER_MONTHLY_MICROUSD: '5000' });
const budget = createBudget({ db, limits, now });
const scope = s => db.sql.prepare('SELECT held, spent FROM solo_budget WHERE scope = ?').get(s) || { held: 0, spent: 0 };
const month = '2026-12', day = '2026-12-14';

// More than the former 150-turn ceiling in one UTC day, with the old env flag set deliberately.
let trafficClock=clock;
const traffic=createBudget({db,limits:limitsFrom({SOLO_USER_DAILY_TURNS:'150',SOLO_USER_TURNS_PER_MINUTE:'8'}),now:()=>trafficClock});
const trafficUser=user('traffic');
let accepted=0;
for(let minute=0;minute<20;minute++){
  for(let i=0;i<8;i++)if((await traffic.admitTurn(trafficUser)).ok)accepted++;
  const blocked=await traffic.admitTurn(trafficUser);
  ok(!blocked.ok&&blocked.code==='rate_limited'&&blocked.retryAfter>0,'ninth turn in minute is blocked even without a daily cap');
  trafficClock+=60000;
}
ok(accepted===160,'160 turns in one UTC day are allowed without a daily ceiling');
ok(db.sql.prepare("SELECT count FROM solo_rate WHERE key=?").get('turn-day:'+trafficUser+':'+day).count===160,'internal count is telemetry only, not admission');
ok((await traffic.admitTurn(trafficUser,{continuation:true})).ok&&db.sql.prepare("SELECT count FROM solo_rate WHERE key=?").get('turn-day:'+trafficUser+':'+day).count===160,'roll continuation does not double count story turns');


// Kill switch first: off by default from the migration.
ok(db.sql.prepare("SELECT value FROM solo_settings WHERE key = 'ai_enabled'").get().value === '0', 'paid calls start disabled');
let r = await budget.reserve({ userId: user('u1'), saveId: 's', turnId: 't', amountMicro: 100 });
ok(!r.ok && r.code === 'ai_disabled', 'kill switch refuses reservations');
ok(scope(`global:${month}`).held === 0, 'nothing held while disabled');
db.sql.prepare("UPDATE solo_settings SET value = '1' WHERE key = 'ai_enabled'").run();

// Per-player daily ceiling.
const a = await budget.reserve({ userId: 'u1', saveId: 's', turnId: 't1', amountMicro: 2000 });
ok(a.ok && scope(`user:u1:${day}`).held === 2000 && scope(`global:${month}`).held === 2000, 'reservation held on every scope');
r = await budget.reserve({ userId: 'u1', saveId: 's', turnId: 't2', amountMicro: 1500 });
ok(!r.ok && r.code === 'user_budget_exhausted', 'daily ceiling counts held money');
ok(await budget.settle(a.id, 400), 'settle');
ok(!(await budget.settle(a.id, 400)), 'settle only once');
ok(scope(`user:u1:${day}`).held === 0 && scope(`user:u1:${day}`).spent === 400 && scope(`global:${month}`).spent === 400, 'held released, actual spent');
r = await budget.reserve({ userId: 'u1', saveId: 's', turnId: 't2', amountMicro: 1500 });
ok(r.ok, 'room again after settling at the real cost');
await budget.settle(r.id, 1500);

// Per-player monthly ceiling across days.
clock += 86400_000;
r = await budget.reserve({ userId: 'u1', saveId: 's', turnId: 't3', amountMicro: 2500 });
ok(r.ok, 'new day, new daily room');
await budget.settle(r.id, 2500);
clock += 86400_000;
r = await budget.reserve({ userId: 'u1', saveId: 's', turnId: 't4', amountMicro: 1000 });
ok(!r.ok && r.code === 'user_budget_exhausted', 'monthly ceiling (4400 spent of 5000)');

// Global ceiling under concurrency: many players at once never exceed it.
const players = Array.from({ length: 30 }, (_, i) => user('p' + i));
const results = await Promise.all(players.map(p => budget.reserve({ userId: p, saveId: 's', turnId: 't', amountMicro: 700 })));
const g = scope(`global:${month}`);
ok(g.held + g.spent <= 10000, `global ceiling holds (${g.held + g.spent})`);
ok(results.filter(x => x.ok).length === Math.floor((10000 - 4400) / 700), 'exactly as many as fit');
ok(results.filter(x => !x.ok).every(x => x.code === 'global_budget_exhausted'), 'the rest told why');

// A hold that is never settled expires and is charged in full.
clock += (HOLD_TTL + 1) * 1000;
await budget.expireHolds();
const g2 = scope(`global:${month}`);
ok(g2.held === 0 && g2.spent === g.held + g.spent, 'expired holds charged in full, never forgotten');
ok(db.sql.prepare("SELECT COUNT(*) AS n FROM solo_reservations WHERE status = 'held'").get().n === 0, 'no holds left');
ok(db.sql.prepare("SELECT COUNT(*) AS n FROM solo_reservations WHERE status = 'expired'").get().n === results.filter(x => x.ok).length, 'expired holds recorded');

// Next month starts fresh for the global scope.
clock = Date.parse('2027-01-01T15:00:00Z');
ok((await budget.reserve({ userId: 'p0', saveId: 's', turnId: 't', amountMicro: 700 })).ok, 'a new month has a new global budget');

// Changing the deployed ceiling must retain the previous monthly spend and all personal limits.
const pilotDb = createD1();
pilotDb.sql.prepare("UPDATE solo_settings SET value='1' WHERE key='ai_enabled'").run();
pilotDb.sql.prepare("INSERT INTO users (id,name,email,created_at,updated_at) VALUES ('tester','Tester','tester@example.test','x','x')").run();
pilotDb.sql.prepare("INSERT INTO solo_budget(scope,held,spent) VALUES ('global:2026-12',0,979000)").run();
const pilotNow=()=>Date.parse('2026-12-17T05:30:00Z');
const pilotLimits=cap=>limitsFrom({SOLO_GLOBAL_MONTHLY_MICROUSD:String(cap),SOLO_USER_DAILY_MICROUSD:'500000',SOLO_USER_MONTHLY_MICROUSD:'3000000'});
const oldPilot=createBudget({db:pilotDb,limits:pilotLimits(1000000),now:pilotNow});
const pilotRequest={userId:'tester',saveId:'s',turnId:'t',amountMicro:30000};
ok((await oldPilot.status('tester')).globalRemainingMicro===21000,'old ceiling has $0.021 remaining');
ok((await oldPilot.reserve(pilotRequest)).code==='global_budget_exhausted','old ceiling denies larger hold');
const raisedPilot=createBudget({db:pilotDb,limits:pilotLimits(5000000),now:pilotNow});
const raisedStatus=await raisedPilot.status('tester');
ok(raisedStatus.globalRemainingMicro===4021000,'new ceiling retains the $0.979 already spent');
ok(raisedStatus.dailyMicro===500000&&raisedStatus.monthlyMicro===3000000,'personal limits unchanged after redeploy');
const newHold=await raisedPilot.reserve(pilotRequest);
ok(newHold.ok,'next eligible turn can reserve under raised ceiling');
await raisedPilot.settle(newHold.id,5000);
ok((await raisedPilot.status('tester')).globalRemainingMicro===4016000,'settlement still debits the same monthly ledger');
pilotDb.sql.prepare("UPDATE solo_settings SET value='0' WHERE key='ai_enabled'").run();
ok((await raisedPilot.reserve({...pilotRequest,turnId:'t2'})).code==='ai_disabled','kill switch remains authoritative');

// The approved $20 -> $30 live ceiling retains spend and personal caps in the same database.
const thirtyDb=createD1(), thirtyNow=()=>Date.parse('2026-12-19T22:00:00Z');
const thirtyUser=signIn(thirtyDb,{email:'cap-tester@example.test'});
thirtyDb.sql.prepare("UPDATE solo_settings SET value='1' WHERE key='ai_enabled'").run();
thirtyDb.sql.prepare("INSERT INTO solo_budget(scope,held,spent) VALUES ('global:2026-12',0,19900000)").run();
const thirtyEnv={SOLO_USER_DAILY_MICROUSD:'3000000',SOLO_USER_MONTHLY_MICROUSD:'6000000'};
const twentyCap=createBudget({db:thirtyDb,limits:limitsFrom({...thirtyEnv,SOLO_GLOBAL_MONTHLY_MICROUSD:'20000000'}),now:thirtyNow});
const thirtyRequest={userId:thirtyUser.userId,saveId:'s',turnId:'next',amountMicro:150000};
ok((await twentyCap.reserve(thirtyRequest)).code==='global_budget_exhausted','twenty-dollar shared cap blocks a reservation above remaining headroom');
const thirtyCap=createBudget({db:thirtyDb,limits:limitsFrom({...thirtyEnv,SOLO_GLOBAL_MONTHLY_MICROUSD:'30000000'}),now:thirtyNow});
const thirtyStatus=await thirtyCap.status(thirtyUser.userId);
ok(thirtyStatus.globalRemainingMicro===10100000&&thirtyStatus.dailyMicro===3000000&&thirtyStatus.monthlyMicro===6000000,'thirty-dollar cap retains past consumption and personal caps');
const thirtyHold=await thirtyCap.reserve(thirtyRequest);
ok(thirtyHold.ok,'an eligible turn may reserve under the increased cap');
await thirtyCap.settle(thirtyHold.id,50000);
ok((await thirtyCap.status(thirtyUser.userId)).globalRemainingMicro===10050000,'actual settlement uses the existing shared ledger');

// Owner-approved three-dollar daily defaults; already-spent money and monthly limits remain intact.
const dailyDb=createD1(), dailyNow=()=>Date.parse('2026-12-17T05:30:00Z');
const dPlayer=signIn(dailyDb,{email:'daily-tester@example.test'}), dOwner=signIn(dailyDb,{email:'daily-owner@example.test'});
dailyDb.sql.prepare("UPDATE solo_settings SET value='1' WHERE key='ai_enabled'").run();
const dailyEnv={SOLO_GLOBAL_MONTHLY_MICROUSD:'20000000',SOLO_USER_MONTHLY_MICROUSD:'6000000'};
const priorDaily=createBudget({db:dailyDb,limits:limitsFrom({...dailyEnv,SOLO_USER_DAILY_MICROUSD:'1000000'}),ownerEmail:'daily-owner@example.test',now:dailyNow});
const beforeDaily=await priorDaily.reserve({userId:dPlayer.userId,saveId:'s',turnId:'before',amountMicro:800000});
ok(beforeDaily.ok,'prior daily spend can be recorded');
await priorDaily.settle(beforeDaily.id,800000);
const nextDaily=createBudget({db:dailyDb,limits:limitsFrom({...dailyEnv,SOLO_USER_DAILY_MICROUSD:'3000000'}),ownerEmail:'daily-owner@example.test',now:dailyNow});
const ds=await nextDaily.status(dPlayer.userId), os=await nextDaily.status(dOwner.userId);
ok(ds.dailyMicro===3000000&&ds.monthlyMicro===6000000&&ds.spentTodayMicro===800000&&ds.spentMonthMicro===800000&&ds.globalRemainingMicro===19200000,'tester quota grows without resetting spending');
ok(os.dailyMicro===3000000&&os.monthlyMicro===10000000,'owner daily default grows, owner monthly unchanged');
const dailyHold=await nextDaily.reserve({userId:dPlayer.userId,saveId:'s',turnId:'at-limit',amountMicro:2200000});
ok(dailyHold.ok,'remaining daily quota can be held');
ok((await nextDaily.reserve({userId:dPlayer.userId,saveId:'s',turnId:'over-limit',amountMicro:1})).code==='user_budget_exhausted','new daily limit stops further reservations');
const ownerDailyHold=await nextDaily.reserve({userId:dOwner.userId,saveId:'s',turnId:'owner-3',amountMicro:3000000});
ok(ownerDailyHold.ok&&!(await nextDaily.reserve({userId:dOwner.userId,saveId:'s',turnId:'owner-over',amountMicro:1})).ok,'owner held daily ceiling is also three dollars');
await nextDaily.settle(dailyHold.id,2200000);
await nextDaily.settle(ownerDailyHold.id,3000000);
ok((await nextDaily.status(dPlayer.userId)).globalRemainingMicro===14000000,'same shared twenty-dollar ceiling still applies');

// ---------------------------------------------------------------- owner panel, per-account ceilings and security
const adminSvc = makeService({env:{SOLO_OWNER_EMAIL:'owner@example.test',SOLO_GLOBAL_MONTHLY_MICROUSD:'1000000'},now:()=>Date.parse('2026-12-15T15:00:00Z')});
const owner=signIn(adminSvc.db,{email:'owner@example.test'}),player=signIn(adminSvc.db,{email:'player@example.test'});
const O=client(adminSvc.service,owner.cookie), Q=client(adminSvc.service,player.cookie), nobody=client(adminSvc.service,null);
const adminPath='/api/solo/admin';
ok((await nobody.get(adminPath)).status===401,'anonymous admin denied');
ok((await Q.get(adminPath)).status===403,'player admin denied');
ok((await Q.post(adminPath,{action:'budget',email:'player@example.test',dailyMicro:100000000,monthlyMicro:100000000})).status===403,'player cannot self-increase budget');
ok((await O.get('/api/solo/session')).body.admin===true && (await Q.get('/api/solo/session')).body.admin===false,'owner flag from server identity');
ok((await O.get(adminPath)).body.players.some(p=>p.owner&&p.dailyMicro===3000000&&p.monthlyMicro===10000000),'owner default caps');
ok((await Q.get('/api/solo/session')).body.quotas.dailyMicro===500000,'player 50 cents daily default');
ok((await O.post(adminPath,{action:'budget',email:'player@example.test',dailyMicro:1000,monthlyMicro:2000},{Origin:'https://evil.example.test'})).status===403,'cross-origin write denied');
ok((await O.post(adminPath,{action:'budget',email:'player@example.test',dailyMicro:3000,monthlyMicro:2000})).status===422,'daily cannot exceed monthly');
ok((await O.post(adminPath,{action:'budget',email:'player@example.test',dailyMicro:1000,monthlyMicro:2000})).status===200,'owner sets override');
ok((await Q.get('/api/solo/session')).body.quotas.dailyMicro===1000,'override appears in quota');
adminSvc.db.sql.prepare("UPDATE solo_settings SET value='1' WHERE key='ai_enabled'").run();
const denied=await adminSvc.budget.reserve({userId:player.userId,saveId:'s',turnId:'t',amountMicro:1001});
ok(!denied.ok&&denied.code==='user_budget_exhausted'&&denied.period==='daily','override enforced at reservation');
const ownHold=await adminSvc.budget.reserve({userId:owner.userId,saveId:'s',turnId:'t',amountMicro:900000});
ok(ownHold.ok,'owner can exceed ordinary player cap');
const globalDenied=await adminSvc.budget.reserve({userId:owner.userId,saveId:'s',turnId:'t2',amountMicro:100001});
ok(!globalDenied.ok&&globalDenied.code==='global_budget_exhausted','owner cannot exceed global cap');
await adminSvc.budget.settle(ownHold.id,500);
ok((await O.post(adminPath,{action:'reset_budget',email:'player@example.test'})).status===200,'owner restores defaults');
ok((await Q.get('/api/solo/session')).body.quotas.dailyMicro===500000,'default restored');
ok((await O.post(adminPath,{action:'invite',email:'new@example.test'})).body.players.some(p=>p.email==='new@example.test'),'invite before sign-in');
ok((await O.post(adminPath,{action:'revoke',email:'owner@example.test'})).status===422,'cannot revoke owner');
ok((await O.post(adminPath,{action:'revoke',email:'player@example.test'})).status===200,'owner revokes player');
ok((await Q.get('/api/solo/session')).body.alpha===false,'revoked player loses access');

// ---------------------------------------------------------------- a live turn on a fake provider
const pricing = { inputPerMTok: 1, outputPerMTok: 5 };
let providerCalls = 0;
const reply = text => ({ choices: [{ message: { content: text } }], usage: { prompt_tokens: 2500, completion_tokens: 200 } });
const fakeFetch = async (url, init) => {
  providerCalls++;
  const body = JSON.parse(init.body);
  const narrate = body.messages[0].content.includes('Task: narrate');
  const turnSeg = JSON.parse(body.messages[2].content);
  const out = narrate ? { narration: 'The harbor smells of tar.', choices: turnSeg.offered.slice(0, 3).map(o => ({ id: o.id, label: o.label })), proposals: [], summary: 'looked' } : { affordance: 'look', intent: 'look' };
  return new Response(JSON.stringify(reply(JSON.stringify(out))), { status: 200 });
};
const live = createProviderNarrator({ format: 'openai', model: 'fake', apiKey: 'sk-never-shown', pricing, fetchImpl: fakeFetch });
const perTurn = worstCaseTurn(pricing, 'free').micro;
const env = { SOLO_USER_TURNS_PER_MINUTE: '1000', SOLO_USER_DAILY_TURNS: '1000', SOLO_GLOBAL_MONTHLY_MICROUSD: String(perTurn * 3), SOLO_USER_DAILY_MICROUSD: String(perTurn * 10), SOLO_USER_MONTHLY_MICROUSD: String(perTurn * 10) };
let t = Date.parse('2026-12-14T15:00:00Z');
const svc = makeService({ env, narrator: live, pricing, now: () => t });
const pl = signIn(svc.db, { email: 'live@example.test' });
const P = client(svc.service, pl.cookie);
const sid = (await P.post('/api/solo/saves', { requestId: rid(), character: CHARACTER, startId: 'goldwind', language: 'en' })).body.save.id;
const off = await P.post(`/api/solo/saves/${sid}/turns`, { turnId: rid('t'), expectedVersion: 1, action: { type: 'free', text: 'look around' } });
ok(off.status === 503 && off.body.error === 'ai_disabled' && providerCalls === 0, 'live mode with the switch off: refused before any call');
ok(svc.db.sql.prepare('SELECT lease_token FROM solo_saves WHERE id = ?').get(sid).lease_token === null, 'lease released when refused');
svc.db.sql.prepare("UPDATE solo_settings SET value = '1' WHERE key = 'ai_enabled'").run();
let v = 1, okTurns = 0, last;
for (let i = 0; i < 40; i++) {
  last = await P.post(`/api/solo/saves/${sid}/turns`, { turnId: rid('t'), expectedVersion: v, action: { type: 'free', text: 'I study the harbor crowd' } });
  if (last.status !== 200) break;
  v = last.body.version; okTurns++;
}
ok(okTurns >= 3, `turns run while money lasts (${okTurns})`);
ok(last.status === 429 && last.body.error === 'global_budget_exhausted', 'global cutoff stops play ' + last.status + ' ' + JSON.stringify(last.body).slice(0, 200));
const callsAtCutoff = providerCalls;
const refused = await P.post(`/api/solo/saves/${sid}/turns`, { turnId: rid('t'), expectedVersion: v, action: { type: 'free', text: 'look' } });
ok(refused.status === 429 && providerCalls === callsAtCutoff, 'no provider call once the budget is gone');
ok((await P.get(`/api/solo/saves/${sid}`)).body.save.version === v, 'refused turns change nothing');
const usage = svc.db.sql.prepare('SELECT COUNT(*) AS n, SUM(cost_micro) AS cost, SUM(input_tokens) AS input, MIN(estimated) AS est FROM solo_usage').get();
ok(usage.n === okTurns * 2 && usage.cost === okTurns * 2 * (2500 + 1000) && usage.est === 0, 'every call recorded with its real cost');
const spent = svc.db.sql.prepare("SELECT SUM(spent) AS s, SUM(held) AS h FROM solo_budget WHERE scope LIKE 'global:%'").get();
ok(spent.s === usage.cost && spent.h === 0, 'budget spent equals measured cost; nothing left held');
const everything = JSON.stringify([off.body, last.body, refused.body, (await P.get(`/api/solo/saves/${sid}/export`)).body]) + JSON.stringify(svc.db.sql.prepare('SELECT * FROM solo_turns').all()) + JSON.stringify(svc.db.sql.prepare('SELECT * FROM solo_usage').all());
ok(!everything.includes('sk-never-shown'), 'the API key appears in no response, turn record or usage row');

// Local objective management stays available at the AI cutoff without bypassing paid admission.
const localBefore=(await P.get(`/api/solo/saves/${sid}`)).body;
const goalBody={turnId:rid('t'),expectedVersion:v,action:{type:'free',text:'Goal: Find the missing chart (private)'}};
const goalResult=await P.post(`/api/solo/saves/${sid}/turns`,goalBody);
ok(goalResult.status===200&&goalResult.body.view.objectives[0].title==='Find the missing chart (private)','local objective can be set at exhausted AI budget');
ok(providerCalls===callsAtCutoff,'local goal never calls paid narrator');
ok(JSON.stringify(goalResult.body.view.time)===JSON.stringify(localBefore.view.time)&&goalResult.body.view.purse.bits===localBefore.view.purse.bits,'local goal does not advance time or change currency');
const replayGoal=await P.post(`/api/solo/saves/${sid}/turns`,goalBody);
ok(replayGoal.status===200&&replayGoal.body.replayed&&replayGoal.body.view.objectives.length===1,'local objective command is idempotent');
ok(svc.db.sql.prepare('SELECT COUNT(*) AS n FROM solo_usage').get().n===usage.n,'local objective writes no AI usage');

// Mock telemetry: what live play would have cost, measured on a mock playthrough.
const mock = makeService({ env: { SOLO_USER_TURNS_PER_MINUTE: '1000' } });
const mu = signIn(mock.db, { email: 'mock@example.test' });
const M = client(mock.service, mu.cookie);
const mid = (await M.post('/api/solo/saves', { requestId: rid(), character: CHARACTER, startId: 'goldwind', language: 'es' })).body.save.id;
let mv = 1;
for (const action of [{ type: 'free', text: 'miro el puerto' }, { type: 'choice', choiceId: 'beat:oswin-ask' }, { type: 'free', text: 'voy a los muelles del centinela' }]) {
  const res = await M.post(`/api/solo/saves/${mid}/turns`, { turnId: rid('t'), expectedVersion: mv, action });
  ok(res.status === 200, 'mock turn');
  mv = res.body.version;
}
const est = mock.db.sql.prepare('SELECT COUNT(*) AS n, SUM(cost_micro) AS cost, AVG(input_tokens) AS avgIn, MAX(input_tokens) AS maxIn, MIN(estimated) AS est FROM solo_usage').get();
// The walk to the docks resolves in the engine: no interpretation call (2 + 1 + 1).
ok(est.n === 4 && est.cost === 0 && est.est === 1 && est.maxIn < 7200, `mock calls recorded with estimated tokens (avg ${Math.round(est.avgIn)}, max ${est.maxIn})`);

console.log(`${counter.count} budget assertions passed (worst case per free turn ${perTurn} micro-USD at USD 1/5 per million tokens)`);
