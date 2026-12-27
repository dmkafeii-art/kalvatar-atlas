import { archiveMemory, archivedOutcome, recallArchived } from './living-memory.mjs';
import { publicDiscoveries, reviewDiscoveries, captureDiscoveries, changeDiscovery } from './discoveries.mjs';
import { saveReport, listReports, resolveReport, dropReports, REPORT_LIMITS } from './reports.mjs';
import { normalizeCorrection } from './inventory-corrections.mjs';
// HTTP API of the solo Worker. Every route is private, no-store and JSON. Saves belong to one signed-in,
// invited account; any other account gets 404, never a hint that the save exists.
//
//   GET    /api/solo/session                 who is signed in, alpha access, narrator mode, quotas
//   GET    /api/solo/starts                  public start list (no sign-in needed, no AI)
//   GET    /api/solo/saves                   my saves
//   POST   /api/solo/saves                   { requestId, character, origin?, startId, language }   idempotent
//   GET    /api/solo/saves/:id               one save (player view)
//   DELETE /api/solo/saves/:id               delete a save and its turns
//   GET    /api/solo/saves/:id/turns         journal of committed turns (?before=<version>&limit=<n>)
//   POST   /api/solo/saves/:id/language      { expectedVersion, language: 'en'|'es' }
//   POST   /api/solo/saves/:id/retcon        { requestId, expectedVersion, reason? } (alpha, one committed turn)
//   POST   /api/solo/saves/:id/report        { turn, note? }  sends one committed turn to the owner; no story effect
//   GET    /api/solo/saves/:id/export        everything the player may see, as a download
//   POST   /api/solo/saves/:id/turns         { turnId, expectedVersion, action: { type: 'choice', choiceId } | { type: 'free', text } }
import { createCharacter, normalizeNarrative } from '../../character.mjs';
import { TurnError } from './engine.mjs';
import { ANCHOR_WORDS, ANCHOR_ROWS, MENTION_ROWS } from './continuity.mjs';
import { objectiveCommand } from './objectives.mjs';
import { epochAt } from './calendar.mjs';
import { RULES } from './working-account.mjs';
import { HOLDING_DICE } from './holdings.mjs';
import { DOWNTIME_DICE } from './downtime.mjs';
import { turnDice, diceRoller, newSeed, newId, sha256Hex, canonical } from './rng.mjs';
import { validateState, migrateState, newSecret, rebaseProfileHealth } from './state.mjs';
import { isOwner, normalizeEmail, OWNER_LIMITS, BUDGET_MODES, MODE_KEY, GLOBAL_KEY } from './budget.mjs';
import { PROVIDER_REFUSALS } from './narrator/provider.mjs';
import { editPersonalPlace, activePersonalPlace } from './personal-places.mjs';
import { editContact } from './contacts.mjs';
import { recallWords, addNote, closeNote, removeNote, NOTE_KINDS, NOTEBOOK_LIMITS } from './notebook.mjs';
import { editNote, editTie, editBondDate } from './secret-ties.mjs';
import { worstCaseTurn } from './narrator/index.mjs';
import { splitPlayerInput } from './narrator/prompt.mjs';
import {labOptions,labCatalog,labContext,labResult} from './narrator/lab.mjs';

const MAX_BODY = 16 * 1024;
// Short, and renewed while the turn is alive: a turn cut off by the platform frees the save in half a minute.
const LEASE_SECONDS = 30, LEASE_RENEW_MS = 10_000, LEASE_RENEWALS = 9;
const MAX_ACTION_TEXT = 500;
// Temporary alpha feature: disable here to hide the control and refuse writes.
const RETCON_ALPHA = true, MAX_RETCON_BYTES = 512 * 1024;
const liveTurnSql = "COALESCE(json_extract(response,'$.retconned'),0)=0";
const REQUEST_ID = /^[A-Za-z0-9_-]{8,64}$/;
const SAVE_PATH = /^\/api\/solo\/saves\/(s_[0-9a-f]{32})(\/turns|\/export|\/preferences|\/language|\/contacts|\/locations|\/profile|\/bookmarks|\/notebook|\/retcon|\/continuity|\/inventory|\/report)?$/;
const HEADERS = {
  'Content-Type': 'application/json; charset=utf-8',
  'Cache-Control': 'private, no-store',
  'Referrer-Policy': 'no-referrer',
  'X-Content-Type-Options': 'nosniff',
  'Cross-Origin-Resource-Policy': 'same-origin',
};

const json = (status, body, extra = {}) => new Response(body === null ? null : JSON.stringify(body), { status, headers: { ...HEADERS, ...extra } });
const error = (status, code, extra = {}, headers = {}) => json(status, { error: code, ...extra }, headers);
const foldJournal = text => String(text||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
const actualInput = row => row.journal?.input||row.playtest?.input||null;
const shown = (value, lang='en') => typeof value==='string'?value:value?.[lang]||value?.en||value?.es||'';
const safeExcerpt = (value, limit) => String(value||'').slice(0,limit);
const isUniqueViolation = e => /UNIQUE constraint failed|SQLITE_CONSTRAINT/i.test(String(e?.message || e));

export function createSoloService({ db, engine, auth, origin, narrator, pricing = null, limits, budget, ownerEmail = '', now = () => Date.now() }) {
  const stmt = (sql, ...args) => db.prepare(sql).bind(...args);
  const iso = () => new Date(now()).toISOString();
  const secs = () => Math.floor(now() / 1000);
  const catalogCache=new Map();
  const catalogFor=placeId=>{if(!catalogCache.has(placeId))catalogCache.set(placeId,publicDiscoveries(db,placeId).catch(()=>[]));return catalogCache.get(placeId);};
  const view=async state=>engine.playerView(state,await catalogFor(state.location.placeId));

  async function invited(user) {
    if (!user?.email) return false;
    return Boolean(await stmt('SELECT 1 AS ok FROM solo_invites WHERE email = ? AND revoked_at IS NULL', user.email.toLowerCase()).first());
  }

  async function readBody(request) {
    if (!(request.headers.get('Content-Type') || '').toLowerCase().startsWith('application/json')) throw new TurnError('unsupported_media_type', null, 415);
    const declared = Number(request.headers.get('Content-Length') || 0);
    if (declared > MAX_BODY) throw new TurnError('body_too_large', null, 413);
    const text = await request.text();
    if (text.length > MAX_BODY) throw new TurnError('body_too_large', null, 413);
    try { return JSON.parse(text); } catch { throw new TurnError('invalid_json', null, 400); }
  }

  async function loadSave(id, userId) {
    const row = await stmt('SELECT * FROM solo_saves WHERE id = ? AND owner_id = ?', id, userId).first();
    if (!row) return null;
    const state = await upToDate(id, validateState(migrateState(JSON.parse(row.state)), engine.world));
    return { row, state, secret: JSON.parse(row.secret) };
  }

  // The confirmed journal as evidence of people and agreements: this save only, never undone (Retcon) turns
  // or other timelines, only the fields needed, always bounded.
  const inputSql = `COALESCE(json_extract(response,'$.journal.input.text'),json_extract(response,'$.playtest.input.text'),'')`;
  const narrationSql = `COALESCE(json_extract(response,'$.turn.narration'),'')`, turnSql = `json_extract(response,'$.turn.turn')`;
  const lowerAscii = v => String(v).replace(/[A-Z]/g, c => c.toLowerCase()); // as SQLite's lower()
  const thisTimeline = `save_id=? AND ${liveTurnSql} AND COALESCE(json_extract(response,'$.journal.era'),0)=? AND ${turnSql}>? AND ${turnSql}<=?`;
  async function confirmedTurns(id, state, { after = 0, name = null, ranges = null }) {
    const only = name ? `(instr(lower(${narrationSql}),?)>0 OR instr(lower(${inputSql}),?)>0)` : `(${ranges.map(() => `${turnSql} BETWEEN ? AND ?`).join(' OR ')})`;
    const rows = (await stmt(`SELECT ${turnSql} AS turn, json_extract(response,'$.turn.action.kind') AS kind, json_extract(response,'$.turn.action.id') AS actionId, json_extract(response,'$.turn.delta.bits') AS bits, ${inputSql} AS text, ${narrationSql} AS narration,
        COALESCE(json_extract(response,'$.journal.end.placeId'),json_extract(response,'$.turn.delta.location.placeId')) AS placeId,
        COALESCE(json_extract(response,'$.journal.end.siteId'),json_extract(response,'$.turn.delta.location.siteId')) AS siteId
      FROM solo_turns WHERE ${thisTimeline} AND ${only} ORDER BY base_version DESC LIMIT ?`, id, state.history.restores || 0, after, state.history.turns,
      ...(name ? [lowerAscii(name), lowerAscii(name)] : ranges.flat()), MENTION_ROWS * 2).all()).results || [];
    return rows.reverse().map(({ placeId, siteId, ...t }) => ({ ...t, end: placeId ? { placeId, siteId: siteId ?? null } : null }));
  }
  // Audit only on explicit request. Keep the save, timeline and retcon
  // filters used for continuity. Never use model narration as a receipt.
  async function tableJournal(id,state){
    const rows=(await stmt(`SELECT ${turnSql} AS turn,
        json_extract(response,'$.turn.action.id') AS actionId,
        json_extract(response,'$.turn.action.kind') AS kind,
        json_extract(response,'$.turn.delta.bits') AS bits,
        json_extract(response,'$.journal.confirmed.text.en') AS fact,
        json_extract(response,'$.journal.end.placeId') AS placeId,
        json_extract(response,'$.journal.end.siteId') AS siteId,
        json_extract(response,'$.journal.end.interior') AS interior,
        ${inputSql} AS input
      FROM solo_turns WHERE ${thisTimeline} ORDER BY base_version DESC LIMIT 160`,
      id,state.history.restores||0,Math.max(0,state.history.turns-160),state.history.turns).all()).results||[];
    return rows.map(r=>({...r,interior:typeof r.interior==='string'&&r.interior.startsWith('{')?JSON.parse(r.interior):r.interior}));
  }
  // An older save catches up with its own story when it is read. Nothing is written here: the next turn
  // commits it. If the journal cannot be read or does not fit, the save is used exactly as it was.
  async function upToDate(id, state) {
    if (!engine.continuityBehind?.(state)) return state;
    try {
      const after = state.history.continuity ?? 0, has = (sql, words) => words.map(() => `instr(lower(${sql}),?)>0`).join(' OR ');
      const anchors = (await stmt(`SELECT ${turnSql} AS turn, ${inputSql} AS text, (${has(narrationSql, ANCHOR_WORDS.narration)}) AS slip FROM solo_turns
        WHERE ${thisTimeline} AND (${has(inputSql, ANCHOR_WORDS.input)} OR ${has(narrationSql, ANCHOR_WORDS.narration)}) ORDER BY base_version DESC LIMIT ?`,
        ...ANCHOR_WORDS.narration, id, state.history.restores || 0, after, state.history.turns, ...ANCHOR_WORDS.input, ...ANCHOR_WORDS.narration, ANCHOR_ROWS).all()).results || [];
      const ranges = engine.agreementScenes(anchors);
      if (!ranges.length) return engine.reconcile(state, []);
      const scenes = await confirmedTurns(id, state, { after, ranges }), first = engine.reconcile(state, scenes);
      // Whoever comes back into the party may have left it many turns later: read what the story said of them.
      const names = first.party.companions.filter(x => !state.party.companions.includes(x)).map(x => first.npcs[x]).filter(n => !n.unnamed).map(n => n.name.en).slice(0, 3);
      if (!names.length) return first;
      const known = new Map(scenes.map(t => [t.turn, t]));
      for (const name of names) for (const t of await confirmedTurns(id, state, { after, name })) if (!known.has(t.turn)) known.set(t.turn, t);
      return engine.reconcile(state, [...known.values()]);
    } catch { return state; }
  }

  const canRetcon=(row,secrets)=>RETCON_ALPHA&&Boolean(secrets?.undo?.targetVersion===row.version&&secrets.undo.turnId);
  const rowRetcon=row=>row.secret?canRetcon(row,JSON.parse(row.secret)):false;
  const meta = row => ({ retconAvailable:rowRetcon(row), id: row.id, title: row.title, startId: row.start_id, status: row.status, version: row.version, worldVersion: row.world_version, createdAt: row.created_at, updatedAt: row.updated_at,
    checkpoint: row.checkpoint_version ? { version: row.checkpoint_version, reason: row.checkpoint_reason, at: row.checkpoint_at } : null });

  // Owner-only administration. Emails and quotas are never public and never passed to the narrator.
  async function adminOverview() {
    const month = iso().slice(0,7), day = iso().slice(0,10);
    const rows = (await stmt(`SELECT i.email, i.invited_at, i.revoked_at, u.id AS userId,
      d.value AS daily, m.value AS monthly,
      COALESCE(bd.spent,0) AS spentTodayMicro, COALESCE(bd.held,0) AS heldTodayMicro,
      COALESCE(bm.spent,0) AS spentMonthMicro, COALESCE(bm.held,0) AS heldMonthMicro,
      COALESCE((SELECT SUM(b.spent) FROM solo_budget b WHERE b.scope>='user:'||u.id||':' AND b.scope<'user:'||u.id||';' AND length(b.scope)=length('user:'||u.id||':')+7),0) AS spentTotalMicro
      FROM solo_invites i LEFT JOIN users u ON lower(u.email)=i.email
      LEFT JOIN solo_settings d ON d.key='budget.daily:'||i.email
      LEFT JOIN solo_settings m ON m.key='budget.monthly:'||i.email
      LEFT JOIN solo_budget bd ON bd.scope='user:'||u.id||':'||?
      LEFT JOIN solo_budget bm ON bm.scope='user:'||u.id||':'||?
      ORDER BY i.revoked_at IS NOT NULL, i.email LIMIT 200`,day,month).all()).results || [];
    const players = rows.map(({daily,monthly,userId,...row}) => {
      const owner=isOwner(row,ownerEmail);
      return {...row,owner,registered:!!userId,dailyMicro:daily==null?(owner?OWNER_LIMITS.dailyMicro:limits.userDailyMicro):Number(daily),monthlyMicro:monthly==null?(owner?OWNER_LIMITS.monthlyMicro:limits.userMonthlyMicro):Number(monthly)};
    });
    const global = await stmt('SELECT held, spent FROM solo_budget WHERE scope=?','global:'+month).first();
    const monthStart=Math.floor(Date.parse(month+'-01T00:00:00Z')/1000), rule=await budget.policy();
    const games = (await stmt(`SELECT x.save_id AS saveId, u.email, SUM(x.cost_micro) AS costMicro, COUNT(*) AS calls,
      COUNT(DISTINCT x.turn_id) AS turns FROM solo_usage x JOIN users u ON u.id=x.user_id
      WHERE x.created_at>=? AND x.purpose!='refused' GROUP BY x.save_id,u.email ORDER BY costMicro DESC LIMIT 100`,
      monthStart).all()).results || [];
    // The ledger by month and by model. It is written the same way with or without limits.
    const months = (await stmt("SELECT substr(scope,8) AS month, spent AS spentMicro FROM solo_budget WHERE scope>='global:' AND scope<'global;' ORDER BY scope DESC LIMIT 60").all()).results || [];
    const today = await stmt("SELECT COALESCE(SUM(spent),0) AS spent FROM solo_budget WHERE scope>='user:' AND scope<'user;' AND substr(scope,-11)=?",':'+day).first();
    const models = (await stmt(`SELECT provider, model, SUM(attempts) AS calls, SUM(cost_micro) AS costMicro, SUM(input_tokens) AS inputTokens, SUM(cached_input_tokens) AS cachedInputTokens, SUM(output_tokens) AS outputTokens,
      SUM(CASE WHEN created_at>=? THEN attempts ELSE 0 END) AS monthCalls, SUM(CASE WHEN created_at>=? THEN cost_micro ELSE 0 END) AS monthCostMicro
      FROM solo_usage WHERE purpose!='refused' GROUP BY provider, model ORDER BY monthCostMicro DESC, costMicro DESC LIMIT 30`,monthStart,monthStart).all()).results || [];
    const failures = (await stmt(`SELECT outcome AS code, COUNT(DISTINCT turn_id) AS count, MAX(created_at) AS lastAt FROM solo_usage
      WHERE created_at>=? AND (outcome LIKE 'narrator_%' OR outcome IN ('error','commit_error')) GROUP BY outcome ORDER BY lastAt DESC LIMIT 12`,monthStart).all()).results || [];
    return json(200,{providerError:await lastProviderError(),players,games,models,months,failures,month,global:{mode:rule.unlimited?'unlimited':'limited',capMicro:rule.globalMonthlyMicro,spentMicro:global?.spent||0,heldMicro:global?.held||0,spentTodayMicro:today?.spent||0,spentTotalMicro:months.reduce((sum,m)=>sum+m.spentMicro,0)},defaults:{dailyMicro:limits.userDailyMicro,monthlyMicro:limits.userMonthlyMicro},ownerDefaults:OWNER_LIMITS});
  }
  // The last thing the provider refused, kept for the owner until the next refusal. Never shown to other players.
  const PROVIDER_KEY='provider.last_error';
  async function noteProvider(e){
    if(!e?.provider)return;
    const row={...e.provider,kind:e.code,at:secs()};
    console.error('solo provider error',JSON.stringify(row));
    await stmt('INSERT INTO solo_settings (key,value) VALUES (?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value',PROVIDER_KEY,JSON.stringify(row)).run().catch(()=>{});
  }
  async function lastProviderError(){
    try{const row=await stmt('SELECT value FROM solo_settings WHERE key=?',PROVIDER_KEY).first();return row?JSON.parse(row.value):null;}catch{return null;}
  }
  // Asked for by the owner, one small request per model, outside every save. It changes no switch and no limit.
  async function providerCheck(user){
    if(!narrator.live)return error(409,'narrator_not_live');
    if((await stmt("SELECT value FROM solo_settings WHERE key='ai_enabled'").first())?.value!=='1')return error(503,'ai_disabled');
    const t=secs(),minute=Math.floor(t/60),rate=await stmt('INSERT INTO solo_rate(key,count,expires_at) VALUES (?,1,?) ON CONFLICT(key) DO UPDATE SET count=count+1 WHERE count<3','provider-check:'+user.userId+':'+minute,(minute+2)*60).run();
    if(!rate.meta.changes)return error(429,'rate_limited',{retryAfter:(minute+1)*60-t});
    const checks=[],turnId='check-'+crypto.randomUUID();
    for(const runner of (narrator.labRunners||[{runner:narrator}]).map(x=>x.runner)){
      const reservation=await budget.reserve({userId:user.userId,saveId:'dm-check',turnId,amountMicro:10_000});
      if(!reservation.ok)return error(reservation.code==='ai_disabled'?503:429,reservation.code,{period:reservation.period});
      const r=await runner.probe();
      await budget.settle(reservation.id,r.costMicro);
      await budget.recordUsage([{purpose:r.ok?'check':'refused',provider:'openai',model:r.model,inputTokens:r.inputTokens,outputTokens:r.outputTokens,costMicro:r.costMicro,latencyMs:r.latencyMs,userId:user.userId,saveId:'dm-check',turnId,outcome:r.ok?'ok':'check_'+r.code}]);
      if(!r.ok)await noteProvider({code:r.code,provider:r.provider});
      checks.push(r);
    }
    return json(200,{checks,at:secs()});
  }
  async function adminChange(request,user) {
    const body=await readBody(request),email=normalizeEmail(body?.email);
    if(body?.action==='provider_check')return providerCheck(user);
    const put='INSERT INTO solo_settings (key,value) VALUES (?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value';
    if(body?.action==='budget_mode'){
      if(!BUDGET_MODES.includes(body.mode))return error(422,'invalid_budget');
      await stmt(put,MODE_KEY,body.mode).run();
      return adminOverview();
    }
    if(body?.action==='global_budget'){
      if(!Number.isSafeInteger(body.monthlyMicro)||body.monthlyMicro<0||body.monthlyMicro>10_000_000_000)return error(422,'invalid_budget');
      await stmt(put,GLOBAL_KEY,String(body.monthlyMicro)).run();
      return adminOverview();
    }
    if(!email)return error(422,'invalid_email');
    if(body.action==='invite'){
      await stmt('INSERT INTO solo_invites (email,invited_at) VALUES (?,?) ON CONFLICT(email) DO UPDATE SET revoked_at=NULL',email,iso()).run();
    }else if(body.action==='revoke'){
      if(isOwner({email},ownerEmail))return error(422,'cannot_revoke_owner');
      await stmt('UPDATE solo_invites SET revoked_at=? WHERE email=?',iso(),email).run();
    }else if(body.action==='budget'||body.action==='reset_budget'){
      if(!(await stmt('SELECT 1 AS ok FROM solo_invites WHERE email=?',email).first()))return error(404,'not_found');
      const daily='budget.daily:'+email,monthly='budget.monthly:'+email;
      if(body.action==='reset_budget'){
        await db.batch([stmt('DELETE FROM solo_settings WHERE key=?',daily),stmt('DELETE FROM solo_settings WHERE key=?',monthly)]);
      }else{
        if(![body.dailyMicro,body.monthlyMicro].every(v=>Number.isSafeInteger(v)&&v>=0&&v<=100_000_000)||body.dailyMicro>body.monthlyMicro)return error(422,'invalid_budget');
        await db.batch([stmt(put,daily,String(body.dailyMicro)),stmt(put,monthly,String(body.monthlyMicro))]);
      }
    }else return error(422,'invalid_admin_action');
    return adminOverview();
  }

  // Owner-only, bounded fixture runs. Never call playTurn or read/write a real save.
  async function runLab(request,user){
    const body=await readBody(request);
    if(!body||typeof body!=='object'||Array.isArray(body)||Object.keys(body).some(k=>!['requestId','scenario','language','style','model','maxMicro'].includes(k))||!REQUEST_ID.test(body.requestId||''))return error(422,'invalid_lab_request');
    let ctx;try{ctx=labContext(body.scenario,body.language,body.style)}catch{return error(422,'invalid_lab_request')}
    const selected=labOptions(narrator,pricing).find(m=>m.id===body.model);
    if(!selected||body.maxMicro!==selected.maxMicro)return error(409,'lab_quote_changed');
    const t=secs(),minute=Math.floor(t/60),requestKey='lab-request:'+user.userId+':'+body.requestId;
    const [,claim]=await db.batch([stmt('DELETE FROM solo_rate WHERE expires_at<=?',t),stmt('INSERT INTO solo_rate(key,count,expires_at) VALUES (?,1,?) ON CONFLICT(key) DO NOTHING',requestKey,t+86400)]);
    if(!claim.meta.changes)return error(409,'lab_duplicate');
    const rate=await stmt('INSERT INTO solo_rate(key,count,expires_at) VALUES (?,1,?) ON CONFLICT(key) DO UPDATE SET count=count+1 WHERE count<4','lab-minute:'+user.userId+':'+minute,(minute+2)*60).run();
    if(!rate.meta.changes)return error(429,'rate_limited');
    const saveId='dm-lab',turnId='lab-'+body.requestId;
    let reservation=null;
    if(selected.live){
      reservation=await budget.reserve({userId:user.userId,saveId,turnId,amountMicro:selected.maxMicro});
      if(!reservation.ok)return error(reservation.code==='ai_disabled'?503:429,reservation.code,{period:reservation.period,quotas:await budget.status(user.userId)});
    }
    const started=now();let result,usages=[],outcome='ok';
    try{
      const reply=await selected.runner.narrate(ctx);
      if(reply.usage)usages.push(reply.usage);
      result=labResult(ctx,reply.proposal,body.scenario);
      if(result.status!=='ok')outcome='lab_invalid';
    }catch(e){
      usages=Array.isArray(e?.usages)?e.usages:[];outcome=e?.code?.startsWith?.('narrator_')?e.code:'lab_error';
      result={status:'unavailable',code:outcome,checks:{contract:false},warnings:[]};
    }
    // Unknown paid telemetry is pessimistically charged at the reserved ceiling;
    // a crash leaves the ordinary hold to expire. No extra allowance or game turn.
    const refused=PROVIDER_REFUSALS.includes(outcome)||outcome==='narrator_rate_limited';
    if(selected.live&&!usages.length)usages.push(refused?{provider:'openai',model:selected.model,costMicro:0,latencyMs:Math.max(0,now()-started)}:{provider:'unknown',model:selected.model,attempts:1,costMicro:selected.maxMicro,estimated:true,latencyMs:Math.max(0,now()-started)});
    const costMicro=usages.reduce((sum,u)=>sum+(u.costMicro||0),0);
    if(reservation?.ok)await budget.settle(reservation.id,costMicro);
    await budget.recordUsage(usages.map(u=>({...u,purpose:refused&&!u.costMicro?'refused':'lab_narrate',userId:user.userId,saveId,turnId,outcome})));
    return json(200,{scenario:body.scenario,language:body.language,style:body.style,model:selected.model,mode:selected.live?'live':'mock',...result,costMicro,estimated:usages.some(u=>u.estimated),latencyMs:Math.max(0,now()-started),quotas:await budget.status(user.userId)});
  }

  // ---------------------------------------------------------------- saves

  async function listSaves(user) {
    const rows = (await stmt('SELECT id, title, start_id, status, version, world_version, created_at, updated_at, checkpoint_version, checkpoint_reason, checkpoint_at FROM solo_saves WHERE owner_id = ? ORDER BY updated_at DESC LIMIT 50', user.userId).all()).results || [];
    return json(200, { saves: rows.map(meta) });
  }

  async function createSave(request, user) {
    const body = await readBody(request);
    if (!REQUEST_ID.test(body?.requestId || '')) return error(400, 'invalid_request_id');
    const existing = await stmt('SELECT * FROM solo_saves WHERE owner_id = ? AND create_request_id = ?', user.userId, body.requestId).first();
    if (existing) return json(200, { save: meta(existing), view: await view(JSON.parse(existing.state)), replayed: true });
    let state;
    try {
      state = engine.createState({ characterInput: body.character, preferences: body.preferences, origin: body.origin || {}, startId: body.startId, language: body.language, epoch: epochAt(new Date(now())) });
    } catch (e) {
      if (e instanceof TurnError) return error(e.status, e.code);
      return error(422, 'invalid_character', { detail: String(e.message).slice(0, 160) });
    }
    const id = 's_' + newId();
    const stamp = iso();
    try {
      const res = await stmt(
        `INSERT INTO solo_saves (id, owner_id, create_request_id, title, start_id, schema_version, world_version, rules_version, status, version, state, secret, created_at, updated_at,
           checkpoint_state, checkpoint_version, checkpoint_reason, checkpoint_at)
         SELECT ?, ?, ?, ?, ?, ?, ?, ?, 'active', 1, ?, ?, ?, ?, ?, 1, 'start', ?
         WHERE (SELECT COUNT(*) FROM solo_saves WHERE owner_id = ?) < ?`,
        id, user.userId, body.requestId, state.character.name, state.start.id, state.schemaVersion, state.worldVersion, state.rulesVersion,
        JSON.stringify(state), JSON.stringify(newSecret(newSeed())), stamp, stamp, JSON.stringify(state), stamp, user.userId, limits.savesPerUser,
      ).run();
      if (!res.meta.changes) return error(409, 'save_limit', { limit: limits.savesPerUser });
    } catch (e) {
      if (!isUniqueViolation(e)) throw e;
      const row = await stmt('SELECT * FROM solo_saves WHERE owner_id = ? AND create_request_id = ?', user.userId, body.requestId).first();
      return json(200, { save: meta(row), view: await view(JSON.parse(row.state)), replayed: true });
    }
    const row = await stmt('SELECT * FROM solo_saves WHERE id = ?', id).first();
    return json(201, { save: meta(row), view: await view(state) });
  }

  async function getSave(id, user) {
    const s = await loadSave(id, user.userId);
    if (!s) return error(404, 'not_found');
    return json(200, { save: meta(s.row), view: await view(s.state) });
  }

  // Preferences are an owner-only, versioned write: no turn, no narrator call, no charge.
  async function updatePreferences(request,id,user) {
    const body=await readBody(request);
    if(!Number.isInteger(body?.expectedVersion)||body.expectedVersion<1||!body.preferences)return error(400,'invalid_preferences');
    const s=await loadSave(id,user.userId);
    if(!s)return error(404,'not_found');
    if(s.row.version!==body.expectedVersion)return error(409,'stale_version',{currentVersion:s.row.version});
    if(s.state.pendingCheck)return error(409,'roll_required');
    try{s.state.preferences=normalizeNarrative(body.preferences)}catch{return error(422,'invalid_preferences')}
    const changed=await stmt(`UPDATE solo_saves SET state=?, version=version+1, updated_at=?, lease_token=NULL, lease_until=NULL
       WHERE id=? AND owner_id=? AND version=? AND (lease_token IS NULL OR lease_until < ?)`,
      JSON.stringify(s.state),iso(),id,user.userId,body.expectedVersion,secs()).run();
    if(!changed.meta.changes)return error(409,'stale_version');
    const row=await stmt('SELECT * FROM solo_saves WHERE id=? AND owner_id=?',id,user.userId).first();
    return json(200,{save:meta(row),view:await view(JSON.parse(row.state))});
  }

  // Narrator language is chosen by the owner of this save, never by the model or the browser locale.
  // Changing it does not call the narrator, consume a turn, rewrite history or change the checkpoint.
  async function updateLanguage(request,id,user) {
    const body=await readBody(request);
    if(!Number.isInteger(body?.expectedVersion)||body.expectedVersion<1||!['en','es'].includes(body.language))return error(400,'invalid_language');
    const s=await loadSave(id,user.userId);
    if(!s)return error(404,'not_found');
    if(s.row.version!==body.expectedVersion)return error(409,'stale_version',{currentVersion:s.row.version});
    if(s.state.pendingCheck)return error(409,'roll_required');
    if(s.state.language===body.language)return json(200,{save:meta(s.row),view:await view(s.state)});
    s.state.language=body.language;
    const changed=await stmt(`UPDATE solo_saves SET state=?, version=version+1, updated_at=?, lease_token=NULL, lease_until=NULL
       WHERE id=? AND owner_id=? AND version=? AND (lease_token IS NULL OR lease_until < ?)`,
      JSON.stringify(s.state),iso(),id,user.userId,body.expectedVersion,secs()).run();
    if(!changed.meta.changes)return error(409,'stale_version');
    const row=await stmt('SELECT * FROM solo_saves WHERE id=? AND owner_id=?',id,user.userId).first();
    return json(200,{save:meta(row),view:await view(JSON.parse(row.state))});
  }

  // Owner-only connection registration/edit; no gameplay turn, model call or new database table.
  async function updateContact(request,id,user) {
    const body=await readBody(request);
    if(!Number.isInteger(body?.expectedVersion)||body.expectedVersion<1||[body.contact,body.note,body.tie,body.bondDate].filter(Boolean).length!==1)return error(400,'invalid_contact');
    const s=await loadSave(id,user.userId);
    if(!s)return error(404,'not_found');
    if(s.row.version!==body.expectedVersion)return error(409,'stale_version',{currentVersion:s.row.version});
    if(s.state.pendingCheck)return error(409,'roll_required');
    if(s.state.status!=='active')return error(409,'save_ended');
    try{if(body.bondDate)editBondDate(s.state,body.bondDate,engine.dayOf(s.state));else if(body.note)editNote(s.state,body.note);else if(body.tie)editTie(s.state,body.tie,{day:engine.dayOf(s.state)});else editContact(s.state,engine.world,body.contact);validateState(s.state,engine.world)}catch(e){return error(422,/^contact_[a-z]+$/u.test(e?.code||'')?e.code:body.contact?'invalid_contact':'invalid_note')}
    const changed=await stmt(`UPDATE solo_saves SET state=?, version=version+1, updated_at=?, lease_token=NULL, lease_until=NULL
       WHERE id=? AND owner_id=? AND version=? AND (lease_token IS NULL OR lease_until < ?)`,
      JSON.stringify(s.state),iso(),id,user.userId,body.expectedVersion,secs()).run();
    if(!changed.meta.changes)return error(409,'stale_version');
    const row=await stmt('SELECT * FROM solo_saves WHERE id=? AND owner_id=?',id,user.userId).first();
    return json(200,{save:meta(row),view:await view(JSON.parse(row.state))});
  }

  async function updatePersonalPlace(request,id,user) {
    const body=await readBody(request);
    if(!Number.isInteger(body?.expectedVersion)||body.expectedVersion<1||!body.location)return error(400,'invalid_location');
    const s=await loadSave(id,user.userId);
    if(!s)return error(404,'not_found');
    if(s.row.version!==body.expectedVersion)return error(409,'stale_version',{currentVersion:s.row.version});
    if(s.state.pendingCheck)return error(409,'roll_required');
    if(s.state.status!=='active')return error(409,'save_ended');
    try{editPersonalPlace(s.state,engine.world,body.location);validateState(s.state,engine.world)}catch{return error(422,'invalid_location')}
    const changed=await stmt(`UPDATE solo_saves SET state=?, version=version+1, updated_at=?, lease_token=NULL, lease_until=NULL
       WHERE id=? AND owner_id=? AND version=? AND (lease_token IS NULL OR lease_until < ?)`,
      JSON.stringify(s.state),iso(),id,user.userId,body.expectedVersion,secs()).run();
    if(!changed.meta.changes)return error(409,'stale_version');
    const row=await stmt('SELECT * FROM solo_saves WHERE id=? AND owner_id=?',id,user.userId).first();
    return json(200,{save:meta(row),view:await view(JSON.parse(row.state))});
  }

  async function updateProfile(request,id,user) {
    const body=await readBody(request);
    if(!Number.isInteger(body?.expectedVersion)||body.expectedVersion<1||!body.profile)return error(400,'invalid_profile');
    const s=await loadSave(id,user.userId);
    if(!s)return error(404,'not_found');
    if(s.row.version!==body.expectedVersion)return error(409,'stale_version',{currentVersion:s.row.version});
    if(s.state.pendingCheck)return error(409,'roll_required');
    if(s.state.status!=='active')return error(409,'save_ended');
    try{
      const profile=body.profile;
      if(typeof profile!=='object'||Array.isArray(profile)||Object.keys(profile).some(k=>!['bio','goal','appearance','adventure','electiveSkills','sheetReference','advanced'].includes(k)))throw new TypeError('Invalid profile');
      const current=s.state.character;
      s.state.character={...createCharacter({...current,...profile}),origin:current.origin};
      if(current.advanced||s.state.character.advanced)rebaseProfileHealth(s.state);
      validateState(s.state,engine.world);
    }catch{return error(422,'invalid_profile')}
    const changed=await stmt(`UPDATE solo_saves SET state=?, version=version+1, updated_at=?, lease_token=NULL, lease_until=NULL
       WHERE id=? AND owner_id=? AND version=? AND (lease_token IS NULL OR lease_until < ?)`,
      JSON.stringify(s.state),iso(),id,user.userId,body.expectedVersion,secs()).run();
    if(!changed.meta.changes)return error(409,'stale_version');
    const row=await stmt('SELECT * FROM solo_saves WHERE id=? AND owner_id=?',id,user.userId).first();
    return json(200,{save:meta(row),view:await view(JSON.parse(row.state))});
  }

  async function deleteSave(request, id, user) {
    const [, , gone] = await db.batch([
      dropReports(db, id, user.userId),
      stmt('DELETE FROM solo_turns WHERE save_id IN (SELECT id FROM solo_saves WHERE id = ? AND owner_id = ?)', id, user.userId),
      stmt('DELETE FROM solo_saves WHERE id = ? AND owner_id = ?', id, user.userId),
    ]);
    return gone.meta.changes ? json(204, null) : error(404, 'not_found');
  }

  // Journal data is distinct from optional internal-model diagnostics. New entries are
  // private, committed once, and preserve the original action even when a roll was staged.
  function journalEntry(before, result, action) {
    const q=result.response,lang=q.language||before.language,after=result.state;
    const location=state=>{
      const loc=state.location,home=activePersonalPlace(state);
      const town=engine.world.entry(loc.placeId),site=loc.siteId?engine.world.siteOf(loc.placeId,loc.siteId):null;
      const here=n=>n&&n.placeId===loc.placeId&&(n.siteId??null)===(loc.siteId??null);
      const keeper=[state.history.clothingShop,state.history.publicInn,state.history.armory].map(id=>state.npcs[id]).find(n=>here(n)&&n.status==='present');
      const story=state.history.storyPlace;
      const interior=home?{en:home.name,es:home.name}:state.lodging?.inside?{en:'Private rented room',es:'Habitación privada alquilada'}:keeper?(keeper.venueName||keeper.name):here(story)?story.name:null;
      return {placeId:loc.placeId,siteId:loc.siteId??null,place:town?.title||loc.placeId,site:site?.name||site?.label||null,interior};
    };
    const start=location(before),end=location(after);
    const participants=[...new Set([q.speaker?.id,...(q.speech||[]).map(x=>x.id)].filter(Boolean))];
    const input=action.type==='correction'?{type:'correction',label:shown(q.action?.label,lang)}:(action.type==='direction'||q.action?.kind==='direction')?{type:'direction',text:action.text??before.history.castOffer?.note??''}:action.type==='free'?{type:'free',text:action.text}:{type:'choice',choiceId:action.choiceId,label:shown(q.action?.label,lang)||action.choiceId};
    const parsed=splitPlayerInput(input.type==='free'?input.text:'');
    const summary=after.history.held?.turn===q.turn?'':after.history.recent.at(-1)?.summary||'';
    const names=[q.speaker?.name,...(q.speech||[]).map(x=>x.name)].flatMap(n=>[shown(n,'en'),shown(n,'es')]);
    // Fold both languages for accent-insensitive search. No hidden audit data is indexed.
    const hasOoc=parsed.outOfCharacter.length>0;
    const memories=archiveMemory(before,after,q,hasOoc),confirmed=archivedOutcome(after,q,start,end);
    const search=foldJournal([input.text,input.label,q.narration,summary,confirmed?.search,...memories.flatMap(m=>[m.text,shown(m.name,'en'),shown(m.name,'es')]),...names,shown(start.place,'en'),shown(start.place,'es'),shown(start.site,'en'),shown(start.site,'es'),shown(end.place,'en'),shown(end.place,'es'),shown(end.site,'en'),shown(end.site,'es'),shown(start.interior,'en'),shown(start.interior,'es'),shown(end.interior,'en'),shown(end.interior,'es')].filter(Boolean).join(' '));
    return {input,start,end,participants,summary,era:after.history.restores||0,hasOoc,search,...(memories.length?{memories}:{}),...(confirmed?{confirmed}:{})};
  }

  const journalSearchSql = `COALESCE(json_extract(response,'$.journal.search'),lower(
    COALESCE(json_extract(response,'$.turn.narration'),'')||' '||
    COALESCE(json_extract(response,'$.playtest.input.text'),'')||' '||
    COALESCE(json_extract(response,'$.turn.speaker.name.en'),'')||' '||
    COALESCE(json_extract(response,'$.turn.speaker.name.es'),'')||' '||
    COALESCE(json_extract(response,'$.turn.action.label.en'),'')||' '||
    COALESCE(json_extract(response,'$.turn.action.label.es'),'')||' '||
    COALESCE(json_extract(response,'$.turn.speech'),'')||
    COALESCE(json_extract(response,'$.turn.delta.location.placeId'),'')
  ))`;
  const participantSql = `(json_extract(response,'$.turn.speaker.id')=? OR EXISTS (SELECT 1 FROM json_each(response,'$.turn.speech') AS line WHERE json_extract(line.value,'$.id')=?))`;

  async function listTurns(url, id, user) {
    const own = await stmt('SELECT version,state FROM solo_saves WHERE id = ? AND owner_id = ?', id, user.userId).first();
    if (!own) return error(404, 'not_found');
    const before = Math.max(1, Math.min(Math.trunc(Number(url.searchParams.get('before'))) || own.version, own.version));
    const limit = Math.max(1, Math.min(Math.trunc(Number(url.searchParams.get('limit'))) || 20, 50));
    const raw=(url.searchParams.get('search')||'').trim(),npc=url.searchParams.get('npc')||'',place=url.searchParams.get('place')||'';
    if(raw.length>120||npc.length>96||place.length>96)return error(400,'invalid_journal_filter');
    const where=['save_id = ?','base_version < ?',liveTurnSql],args=[id,before];
    if(raw){where.push(`(instr(${journalSearchSql},?)>0 OR instr(${journalSearchSql},?)>0)`);args.push(foldJournal(raw),raw.toLowerCase())}
    if(npc){where.push(`(${participantSql} OR EXISTS (SELECT 1 FROM json_each(response,'$.journal.memories') AS mem WHERE json_extract(mem.value,'$.npc')=?))`);args.push(npc,npc,npc)}
    if(place){where.push(`(json_extract(response,'$.journal.start.placeId')=? OR json_extract(response,'$.journal.end.placeId')=? OR json_extract(response,'$.turn.delta.location.placeId')=?)`);args.push(place,place,place)}
    if(url.searchParams.get('marked')==='1'){where.push(`json_extract(response,'$.turn.turn') IN (SELECT value FROM json_each(?))`);args.push(JSON.stringify(JSON.parse(own.state).history.bookmarks||[]))}
    // Stable cursor is the database version, not the story turn; profile edits and rolls can leave gaps.
    const rows = (await stmt(`SELECT base_version, response FROM solo_turns WHERE ${where.join(' AND ')} ORDER BY base_version DESC LIMIT ?`,...args,limit+1).all()).results || [];
    const page=rows.slice(0,limit);
    return json(200, { turns: page.map(r => JSON.parse(r.response)), next: rows.length>limit ? page.at(-1).base_version : null });
  }

  async function reportTurn(request,id,user){
    const body=await readBody(request);
    if(!Number.isInteger(body?.turn)||body.turn<1||(body.note!==undefined&&(typeof body.note!=='string'||body.note.length>REPORT_LIMITS.note)))return error(400,'invalid_report');
    if(!await stmt('SELECT 1 AS ok FROM solo_saves WHERE id=? AND owner_id=?',id,user.userId).first())return error(404,'not_found');
    const row=await stmt(`SELECT turn_id,response,record FROM solo_turns WHERE save_id=? AND json_extract(response,'$.turn.turn')=? AND ${liveTurnSql} ORDER BY base_version DESC LIMIT 1`,id,body.turn).first();
    if(!row)return error(404,'turn_not_found');
    return await saveReport(db,user.userId,id,row,body.note||'',iso())?json(200,{reported:body.turn}):error(422,'report_limit');
  }

  async function bookmarkTurn(request,id,user){
    const body=await readBody(request);
    if(!Number.isInteger(body?.expectedVersion)||body.expectedVersion<1||!Number.isInteger(body.turn)||body.turn<1||typeof body.marked!=='boolean')return error(400,'invalid_bookmark');
    const s=await loadSave(id,user.userId);
    if(!s)return error(404,'not_found');
    if(s.row.version!==body.expectedVersion)return error(409,'stale_version',{currentVersion:s.row.version});
    if(s.state.pendingCheck)return error(409,'roll_required');
    if(!await stmt(`SELECT 1 AS ok FROM solo_turns WHERE save_id=? AND json_extract(response,'$.turn.turn')=? AND ${liveTurnSql}`,id,body.turn).first())return error(404,'turn_not_found');
    const marks=new Set(s.state.history.bookmarks||[]);
    if(body.marked)marks.add(body.turn);else marks.delete(body.turn);
    if(marks.size>200)return error(422,'bookmark_limit',{limit:200});
    s.state.history.bookmarks=[...marks].sort((a,b)=>a-b);
    validateState(s.state,engine.world);
    const changed=await stmt(`UPDATE solo_saves SET state=?, version=version+1, updated_at=?, lease_token=NULL, lease_until=NULL
      WHERE id=? AND owner_id=? AND version=? AND (lease_token IS NULL OR lease_until < ?)`,
      JSON.stringify(s.state),iso(),id,user.userId,body.expectedVersion,secs()).run();
    if(!changed.meta.changes)return error(409,'stale_version');
    const row=await stmt('SELECT * FROM solo_saves WHERE id=? AND owner_id=?',id,user.userId).first();
    return json(200,{save:meta(row),view:await view(JSON.parse(row.state))});
  }

  // Older moments of this save the player's words are about, as private GM recall and never a new world fact. Anybody
  // may have been there: `with` says who spoke. Same timeline only, never asides, notes to the GM or private scenes.
  async function recallJournal(id,state,ctx){
    if(state.history.turns<5||ctx.input.oocOnly||ctx.input.outOfCharacter.length)return [];
    const npc=ctx.conversation.addressed?.id||ctx.conversation.visit?.id||(!ctx.conversation.newAddressee?ctx.conversation.focus?.id:ctx.conversation.roleTarget)||null;
    const present=new Set(ctx.npcs.flatMap(n=>[...recallWords(n.name)]));
    // The names of those present are in every other turn: they say nothing about which moment is meant.
    const terms=[...recallWords(ctx.input.inCharacter)].filter(t=>!present.has(t)).sort((a,b)=>b.length-a.length).slice(0,6);
    if(!terms.length)return [];
    const hits=terms.map(()=>`(instr(s,?)>0)`).join('+');
    const rows=(await stmt(`SELECT response, ${hits} AS hits FROM (SELECT response, base_version, ${journalSearchSql} AS s FROM solo_turns WHERE save_id=? AND base_version>=?
      AND ${liveTurnSql} AND json_extract(response,'$.turn.turn') BETWEEN ? AND ? AND COALESCE(json_extract(response,'$.journal.era'),0)=?
      AND COALESCE(json_extract(response,'$.turn.action.kind'),'') NOT IN ('ooc','direction','held')
      AND COALESCE(json_extract(response,'$.journal.hasOoc'),0)=0
      AND json_extract(response,'$.turn.interlude') IS NULL) WHERE hits>0 ORDER BY hits DESC, base_version DESC LIMIT 24`,
      ...terms,id,Math.max(1,state.history.turns-2500),Math.max(1,state.history.turns-2500),Math.max(0,state.history.turns-6),state.history.restores||0).all()).results||[];
    const candidates=rows.map(r=>JSON.parse(r.response));
    const owner=npc&&state.npcs[npc]?.met&&ctx.npcs.some(n=>n.id===npc)?npc:null;
    const options={npc:owner,terms,lang:state.language,knownMemory:ctx.npcs.find(n=>n.id===owner)?.memory||[],knownTurns:(ctx.confirmedOutcomes||[]).map(f=>f.turn)};
    const recovered=recallArchived(candidates,options);
    if(owner&&!recovered.memories.length){
      const match=terms.map(()=>"instr(json_extract(mem.value,'$.search'),?)>0").join(' OR ');
      const stored=(await stmt(`SELECT response FROM solo_turns WHERE save_id=? AND base_version>=? AND ${liveTurnSql}
        AND json_extract(response,'$.turn.turn') BETWEEN ? AND ? AND COALESCE(json_extract(response,'$.journal.era'),0)=?
        AND COALESCE(json_extract(response,'$.turn.action.kind'),'') NOT IN ('ooc','direction','held')
        AND COALESCE(json_extract(response,'$.journal.hasOoc'),0)=0 AND json_extract(response,'$.turn.interlude') IS NULL
        AND EXISTS (SELECT 1 FROM json_each(response,'$.journal.memories') AS mem WHERE json_extract(mem.value,'$.npc')=? AND (${match}))
        ORDER BY base_version DESC LIMIT 12`,id,Math.max(1,state.history.turns-2500),Math.max(1,state.history.turns-2500),Math.max(0,state.history.turns-6),state.history.restores||0,owner,...terms).all()).results||[];
      recovered.memories=recallArchived(stored.map(r=>JSON.parse(r.response)),options).memories;
    }
    const found=candidates.filter(r=>{
      const input=actualInput(r);
      return input&&(input.type==='choice'||input.type==='free'&&!splitPlayerInput(input.text).outOfCharacter.length);
    }).map(r=>{
      const q=r.turn,input=actualInput(r),player=input.text||input.label||'',search=r.journal?.search||foldJournal(player+' '+q.narration);
      return {turn:q.turn,r,q,player,has:terms.filter(t=>search.includes(t))};
    });
    // A word that is in every moment found weighs less than the one that names this one.
    const weight=Object.fromEntries(terms.map(t=>[t,1/(1+found.filter(x=>x.has.includes(t)).length)]));
    const dialogue=found.map(x=>{
      const people=[x.q.speaker,...(x.q.speech||[])].filter(p=>p?.id),here=npc&&people.some(p=>p.id===npc);
      return {turn:x.turn,day:x.q.clock?.dayOfStory,npc:here?npc:x.q.speaker?.id||null,with:[...new Set(people.map(p=>shown(p.name,state.language)).filter(Boolean))].slice(0,4),player:safeExcerpt(x.player,140),reply:around(x.q.narration,x.has,300),score:x.has.reduce((n,t)=>n+weight[t],0)*(here?1.5:1)};
    }).sort((a,b)=>b.score-a.score||b.turn-a.turn).slice(0,3).map(({score,...x})=>({...x,kind:'gm-dialogue'}));
    const memories=recovered.memories;
    // A scoped memory is useful even in the one-slot interpreter. In narration, reserve
    // one of the three slots for the best global dialogue whenever both types exist.
    const recall=memories.length?[memories[0],...dialogue.slice(0,1),...memories.slice(1),...dialogue.slice(1)].slice(0,3):dialogue;
    return [...recovered.facts.map(f=>({...f,kind:'confirmed-outcome'})),...recall];
  }
  // The part of an old reply that has the words asked about, not just its beginning.
  function around(text,terms,max){
    const t=String(text||'').replace(/\s+/gu,' ').trim();
    if(t.length<=max)return safeExcerpt(t,max);
    const parts=t.split(/(?<=[.!?…]["”»]?) /u),score=parts.map(p=>{const f=foldJournal(p);return terms.filter(w=>f.includes(w)).length});
    let from=score.indexOf(Math.max(...score)),to=from,size=parts[from].length;
    for(;;){if(to+1<parts.length&&size+parts[to+1].length+1<=max)size+=parts[++to].length+1;else if(from>0&&size+parts[from-1].length+1<=max)size+=parts[--from].length+1;else break;}
    return safeExcerpt((from?'… ':'')+parts.slice(from,to+1).join(' ')+(to+1<parts.length?' …':''),max+6);
  }

  // The GM's notebook, as the player sees and corrects it. No story turn and no model call.
  async function updateNotebook(request,id,user){
    const body=await readBody(request);
    if(!Number.isInteger(body?.expectedVersion)||body.expectedVersion<1||!['add','done','open','remove'].includes(body.op)||(body.op==='add'?typeof body.text!=='string'||body.text.length>NOTEBOOK_LIMITS.text:!Number.isInteger(body.id)))return error(400,'invalid_note');
    const s=await loadSave(id,user.userId);
    if(!s)return error(404,'not_found');
    if(s.row.version!==body.expectedVersion)return error(409,'stale_version',{currentVersion:s.row.version});
    if(s.state.pendingCheck)return error(409,'roll_required');
    if(s.state.status!=='active')return error(409,'save_ended');
    try{
      const done=body.op==='add'?addNote(s.state,{kind:NOTE_KINDS.includes(body.kind)?body.kind:'fact',text:body.text,by:'player',day:engine.dayOf(s.state)})||'same':body.op==='remove'?removeNote(s.state,body.id):closeNote(s.state,body.id,body.op==='done');
      if(!done)return error(404,'note_not_found');
      validateState(s.state,engine.world);
    }catch(e){return error(422,e?.code==='notebook_full'?'notebook_full':'invalid_note')}
    const changed=await stmt(`UPDATE solo_saves SET state=?, version=version+1, updated_at=?, lease_token=NULL, lease_until=NULL
      WHERE id=? AND owner_id=? AND version=? AND (lease_token IS NULL OR lease_until < ?)`,
      JSON.stringify(s.state),iso(),id,user.userId,body.expectedVersion,secs()).run();
    if(!changed.meta.changes)return error(409,'stale_version');
    const row=await stmt('SELECT * FROM solo_saves WHERE id=? AND owner_id=?',id,user.userId).first();
    return json(200,{save:meta(row),view:await view(JSON.parse(row.state))});
  }

  async function exportSave(id, user, url) {
    const s = await loadSave(id, user.userId);
    if (!s) return error(404, 'not_found');
    const rows = (await stmt(`SELECT response FROM solo_turns WHERE save_id = ? AND ${liveTurnSql} ORDER BY base_version`, id).all()).results || [];
    const entries=rows.map(r=>JSON.parse(r.response));
    if(url?.searchParams.get('format')==='text'){
      const lang=s.state.language,es=lang==='es',marks=new Set(s.state.history.bookmarks||[]);
      const lines=[s.state.character.name+' — Kalvatar: Tales of the Isles',es?'Diario privado de campaña':'Private campaign journal',''];
      for(const r of entries){
        const q=r.turn,input=actualInput(r),j=r.journal,clock=q.clock;
        lines.push((marks.has(q.turn)?'★ ':'')+(es?'Turno ':'Turn ')+q.turn+(clock?.dayOfStory?' · '+(es?'Día ':'Day ')+clock.dayOfStory:'')+(j?.start?' · '+[shown(j.start.place,q.language),shown(j.start.site,q.language),shown(j.start.interior,q.language)].filter(Boolean).join(' / '):'')); 
        if(q.action?.kind==='continuity')lines.push(es?'Corrección de continuidad (sin coste)':'Continuity correction (no cost)');
        if(q.restored)lines.push((es?'Checkpoint restaurado: turno ':'Checkpoint restored: turn ')+q.restored.turn);
        lines.push((input?.type==='direction'?(es?'Sugerencia privada al DM: ':'Private GM suggestion: '):(es?'Tú: ':'You: '))+(['free','direction'].includes(input?.type)?input.text:input?.label||shown(q.action?.label,q.language)||(es?'Texto original no registrado.':'Original input not recorded.')));
        lines.push('DM: '+q.narration);
        if(j?.confirmed?.text)lines.push((es?'Hechos confirmados: ':'Confirmed outcomes: ')+shown(j.confirmed.text,q.language));
        if(j?.end&&JSON.stringify(j.start)!==JSON.stringify(j.end))lines.push((es?'Destino: ':'Destination: ')+[shown(j.end.place,q.language),shown(j.end.site,q.language),shown(j.end.interior,q.language)].filter(Boolean).join(' / '));
        if(q.check)lines.push(q.check.skill+' · '+q.check.total+' / DC '+q.check.dc+' · '+(q.check.success?(es?'Éxito':'Success'):(es?'Fallo':'Failure')));
        if(q.delta?.bank&&!q.restored)lines.push((es?'Saldo de ahorro en los Tesoreros: ':'Reckoners savings balance: ')+q.delta.bank.balanceBits+' Bits');
        if(q.delta?.bits&&!q.restored)lines.push((es?'Bolsa: ':'Purse: ')+(q.delta.bits>0?'+':'')+q.delta.bits+' Bits');
        if(q.interlude&&s.state.preferences?.romance==='private')lines.push(q.interlude,q.aftermath||'');
        lines.push('');
      }
      return new Response(lines.join('\n'),{status:200,headers:{...HEADERS,'Content-Type':'text/plain; charset=utf-8','Content-Disposition':`attachment; filename="kalvatar-${id}.txt"`}});
    }
    return json(200, { format: 'kalvatar-solo-export/1', exportedAt: iso(), save: meta(s.row), state: s.state.pendingCheck?{...s.state,pendingCheck:engine.playerView(s.state).pendingCheck}:s.state, turns: entries },
      { 'Content-Disposition': `attachment; filename="kalvatar-${id}.json"` });
  }

  // One-turn undo is private server metadata, separate from player state/export and
  // existing checkpoint. Keep only one bounded snapshot; no new schema or ledger changes.
  function nextSecretForTurn(save,version,turnId,action,basis,before){
    const secret={...save.secret};
    delete secret.undo;delete secret.lastRetcon;delete secret.retconDiceBasis;
    if(!RETCON_ALPHA)return secret;
    secret.undo={targetVersion:version,turnId,basis,action,
      state:before,checkpointState:save.row.checkpoint_state??null,
      checkpointVersion:save.row.checkpoint_version??null,
      checkpointReason:save.row.checkpoint_reason??null,checkpointAt:save.row.checkpoint_at??null};
    // Never turn an unusually large save into an uncommittable turn.
    if(new TextEncoder().encode(JSON.stringify(secret)).length>MAX_RETCON_BYTES)delete secret.undo;
    return secret;
  }

  async function retconTurn(request,id,user){
    if(!RETCON_ALPHA)return error(403,'retcon_disabled');
    const body=await readBody(request);
    if(!REQUEST_ID.test(body?.requestId||'')||!Number.isInteger(body?.expectedVersion)||body.expectedVersion<1||
       (body.reason!==undefined&&(typeof body.reason!=='string'||body.reason.length>MAX_ACTION_TEXT)))return error(400,'invalid_retcon');
    const reason=(body.reason||'').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g,'').trim();
    const s=await loadSave(id,user.userId);
    if(!s)return error(404,'not_found');
    const receipt=s.secret.lastRetcon,undo=s.secret.undo;
    if(receipt?.requestId===body.requestId){
      if(receipt.fromVersion!==body.expectedVersion||receipt.reason!==reason)return error(409,'retcon_id_reused');
      if(receipt.resultVersion!==s.row.version)return error(409,'stale_version',{currentVersion:s.row.version});
      return json(200,{save:meta(s.row),view:await view(s.state),retryText:receipt.retryText,replayed:true});
    }
    if(s.row.version!==body.expectedVersion)return error(409,'stale_version',{currentVersion:s.row.version});
    if(s.state.pendingCheck)return error(409,'roll_required');
    if(!canRetcon(s.row,s.secret))return error(409,'retcon_unavailable');
    const original=await stmt(`SELECT 1 AS ok FROM solo_turns WHERE save_id=? AND turn_id=? AND base_version=? AND ${liveTurnSql}`,id,undo.turnId,body.expectedVersion-1).first();
    if(!original)return error(409,'retcon_unavailable');
    const state=validateState(migrateState(structuredClone(undo.state)),engine.world);
    const retryText=undo.action?.type==='free'?undo.action.text:null;
    const secret={...s.secret,retconDiceBasis:undo.basis,lastRetcon:{requestId:body.requestId,fromVersion:body.expectedVersion,resultVersion:body.expectedVersion+1,reason,retryText}};
    delete secret.undo;
    const [updated,marked]=await db.batch([
      stmt(`UPDATE solo_saves SET state=?,secret=?,status=?,version=version+1,updated_at=?,lease_token=NULL,lease_until=NULL,
        checkpoint_state=?,checkpoint_version=?,checkpoint_reason=?,checkpoint_at=?
        WHERE id=? AND owner_id=? AND version=? AND (lease_token IS NULL OR lease_until < ?)
        AND EXISTS(SELECT 1 FROM solo_turns WHERE save_id=? AND turn_id=? AND base_version=? AND ${liveTurnSql})`,
        JSON.stringify(state),JSON.stringify(secret),state.status,iso(),undo.checkpointState,undo.checkpointVersion,undo.checkpointReason,undo.checkpointAt,
        id,user.userId,body.expectedVersion,secs(),id,undo.turnId,body.expectedVersion-1),
      stmt(`UPDATE solo_turns SET response=json_set(response,'$.retconned',json('true'),'$.retconReason',?)
        WHERE save_id=? AND turn_id=? AND base_version=? AND ${liveTurnSql}
        AND EXISTS(SELECT 1 FROM solo_saves WHERE id=? AND owner_id=? AND version=? AND json_extract(secret,'$.lastRetcon.requestId')=?)`,
        reason,id,undo.turnId,body.expectedVersion-1,id,user.userId,body.expectedVersion+1,body.requestId),
    ]);
    if(!updated.meta.changes)return error(409,'stale_version');
    if(!marked.meta.changes)throw new Error('retcon journal marker missing');
    const row=await stmt('SELECT * FROM solo_saves WHERE id=? AND owner_id=?',id,user.userId).first();
    return json(200,{save:meta(row),view:await view(await upToDate(id,state)),retryText,replayed:false});
  }

  // Versioned zero-cost repair for already-met room companions. The request cannot
  // create an NPC or grant any other authority. Append an explicit correction to
  // the private chronicle instead of pretending an old snapshot exists.
  async function repairContinuity(request,id,user){
    if(!RETCON_ALPHA)return error(403,'continuity_disabled');
    const b=await readBody(request);
    if(!REQUEST_ID.test(b?.requestId||'')||!Number.isInteger(b.expectedVersion)||b.expectedVersion<1||
       typeof b.npcId!=='string'||b.npcId.length>120||b.confirmed!==true||(b.repairKind!==undefined&&!['party','presence'].includes(b.repairKind)))return error(400,'invalid_continuity');
    const action={type:'correction',npcId:b.npcId,...(b.repairKind?{repairKind:b.repairKind}:{})};
    return commitCorrection(id,user,b,action,s=>engine.repairRoomGuest(s.state,b.npcId,b.repairKind));
  }
  async function repairInventory(request,id,user){
    if(!RETCON_ALPHA)return error(403,'inventory_disabled');
    const b=await readBody(request),correction=normalizeCorrection(b?.correction);
    if(!b||!REQUEST_ID.test(b.requestId||'')||!Number.isInteger(b.expectedVersion)||b.expectedVersion<1||b.confirmed!==true||!correction||
       typeof b.reason!=='string'||!b.reason.trim()||b.reason.length>240||Object.keys(b).some(k=>!['requestId','expectedVersion','confirmed','reason','correction'].includes(k)))return error(400,'invalid_inventory_correction');
    const action={type:'correction',correction,reason:b.reason.trim()};
    return commitCorrection(id,user,b,action,s=>engine.repairInventory(s.state,correction,action.reason));
  }
  async function commitCorrection(id,user,b,action,resolve){
    const s=await loadSave(id,user.userId);
    if(!s)return error(404,'not_found');
    const requestHash=await sha256Hex(canonical({expectedVersion:b.expectedVersion,action}));
    const prior=await stmt('SELECT request_hash,response FROM solo_turns WHERE save_id=? AND turn_id=?',id,b.requestId).first();
    if(prior){
      if(prior.request_hash!==requestHash)return error(409,'turn_id_reused');
      const stored=JSON.parse(prior.response);
      if(stored.retconned||stored.version!==s.row.version)return error(409,'stale_version',{currentVersion:s.row.version});
      return json(200,{...stored,save:meta(s.row),view:await view(s.state),replayed:true});
    }
    if(s.row.version!==b.expectedVersion)return error(409,'stale_version',{currentVersion:s.row.version});
    if(s.state.pendingCheck)return error(409,'roll_required');
    const result=resolve(s);
    const version=b.expectedVersion+1,stored={saveId:id,version,turn:result.response,journal:journalEntry(s.state,result,action)};
    const secret=nextSecretForTurn(s,version,b.requestId,action,s.secret.retconDiceBasis??b.expectedVersion,s.state);
    try{
      const [inserted,updated]=await db.batch([
        stmt(`INSERT INTO solo_turns (save_id,turn_id,base_version,request_hash,response,record,created_at)
              SELECT ?,?,?,?,?,?,? WHERE EXISTS (SELECT 1 FROM solo_saves WHERE id=? AND owner_id=? AND version=? AND (lease_token IS NULL OR lease_until < ?))`,
          id,b.requestId,b.expectedVersion,requestHash,JSON.stringify(stored),JSON.stringify(result.record),iso(),id,user.userId,b.expectedVersion,secs()),
        stmt(`UPDATE solo_saves SET state=?,secret=?,version=version+1,updated_at=?,lease_token=NULL,lease_until=NULL
              WHERE id=? AND owner_id=? AND version=? AND (lease_token IS NULL OR lease_until < ?)
              AND EXISTS (SELECT 1 FROM solo_turns WHERE save_id=? AND turn_id=? AND base_version=? AND request_hash=?)`,
          JSON.stringify(result.state),JSON.stringify(secret),iso(),id,user.userId,b.expectedVersion,secs(),id,b.requestId,b.expectedVersion,requestHash),
      ]);
      if(inserted.meta.changes!==1||updated.meta.changes!==1)return error(409,'stale_version');
    }catch(e){if(isUniqueViolation(e))return error(409,'stale_version');throw e}
    const row=await stmt('SELECT * FROM solo_saves WHERE id=? AND owner_id=?',id,user.userId).first();
    return json(200,{...stored,save:meta(row),view:await view(result.state),replayed:false});
  }

  // ---------------------------------------------------------------- turns

  function readAction(a) {
    if (!a || typeof a !== 'object') return null;
    if (a.type === 'roll') return {type:'roll'};
    if (a.type === 'choice' && typeof a.choiceId === 'string' && a.choiceId.length <= 120) return { type: 'choice', choiceId: a.choiceId };
    if (a.type === 'direction' && typeof a.text === 'string' && a.text.length <= 500) {const text=a.text.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g,'').trim();return text?{type:'direction',text}:null;}
    if (a.type === 'free' && typeof a.text === 'string' && a.text.trim() && a.text.length <= MAX_ACTION_TEXT) return { type: 'free', text: a.text.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').trim() };
    return null;
  }

  async function playTurn(request, id, user) {
    const body = await readBody(request);
    if (!REQUEST_ID.test(body?.turnId || '')) return error(400, 'invalid_turn_id');
    if (!Number.isInteger(body.expectedVersion) || body.expectedVersion < 1) return error(400, 'invalid_expected_version');
    const action = readAction(body.action);
    if (!action) return error(400, 'invalid_action', { maxText: MAX_ACTION_TEXT });
    if(body.diagnostics!==undefined&&typeof body.diagnostics!=='boolean')return error(400,'invalid_diagnostics');
    if(body.interactiveChecks!==undefined&&typeof body.interactiveChecks!=='boolean')return error(400,'invalid_interactive_checks');
    const diagnostics=body.diagnostics===true,interactiveChecks=body.interactiveChecks===true;
    const requestHash = await sha256Hex(canonical({ expectedVersion: body.expectedVersion, action, ...(diagnostics?{diagnostics:true}:{}), ...(interactiveChecks?{interactiveChecks:true}:{}) }));

    const save = await loadSave(id, user.userId);
    if (!save) return error(404, 'not_found');

    // A retried request gets the answer it already got. A different request under the same id is refused.
    const prior = await stmt('SELECT request_hash, response FROM solo_turns WHERE save_id = ? AND turn_id = ?', id, body.turnId).first();
    if (prior) {
      if (prior.request_hash !== requestHash) return error(409, 'turn_id_reused');
      const saved=JSON.parse(prior.response);
      if(saved.retconned)return error(409,'turn_retconned',{currentVersion:save.row.version});
      return json(200, { ...saved, retconAvailable:canRetcon(save.row,save.secret), replayed: true, view: await view(save.state), currentVersion: save.row.version });
    }
    const plan=save.state.pendingCheck;
    // Lost response to the initial check request: replay exactly the same pending stage.
    if(plan?.requestId===body.turnId){
      if(plan.requestHash!==requestHash)return error(409,'turn_id_reused');
      return json(200,{saveId:id,version:save.row.version,pendingRoll:true,retconAvailable:false,replayed:true,view:await view(save.state)});
    }
    if (save.row.version !== body.expectedVersion) return error(409, 'stale_version', { currentVersion: save.row.version });
    // Another request holds the turn: say how long it can still take. Asking costs no turn and no quota.
    const held = save.row.lease_token ? save.row.lease_until - secs() : 0;
    if (held >= 0 && save.row.lease_token) return error(409, 'turn_in_progress', { retryAfter: Math.max(1, held) }, { 'Retry-After': String(Math.max(1, held)) });
    // "Did my turn arrive?": answered above when it did. This never plays, charges or calls a model.
    if (body.checkOnly === true) return error(409, 'turn_not_saved', { notCommitted: true });
    if(plan&&action.type!=='roll')return error(409,'roll_required');
    if(!plan&&action.type==='roll')return error(409,'no_pending_roll');
    if (save.state.status === 'ended') return error(409, 'save_ended');

    const admitted = await budget.admitTurn(user.userId,{continuation:action.type==='roll'});
    if (!admitted.ok) return error(429, admitted.code, { retryAfter: admitted.retryAfter }, { 'Retry-After': String(admitted.retryAfter) });

    // Lease the save for this turn so two requests never spend on the same version at once.
    const lease = newId('l_');
    const leased = await stmt(
      `UPDATE solo_saves SET lease_token = ?, lease_until = ? WHERE id = ? AND owner_id = ? AND version = ?
       AND status IN ('active', 'defeated') AND (lease_token IS NULL OR lease_until < ?)`,
      lease, secs() + LEASE_SECONDS, id, user.userId, body.expectedVersion, secs(),
    ).run();
    if (!leased.meta.changes) {
      const cur = await stmt('SELECT version FROM solo_saves WHERE id = ? AND owner_id = ?', id, user.userId).first();
      if (!cur) return error(404, 'not_found');
      if (cur.version !== body.expectedVersion) return error(409, 'stale_version', { currentVersion: cur.version });
      return error(409, 'turn_in_progress', { retryAfter: LEASE_SECONDS }, { 'Retry-After': String(LEASE_SECONDS) });
    }
    const release = () => stmt('UPDATE solo_saves SET lease_token = NULL, lease_until = NULL WHERE id = ? AND lease_token = ?', id, lease).run();
    let renewals = 0, settle = null;
    const beat = setInterval(() => {
      if (++renewals > LEASE_RENEWALS) return clearInterval(beat);
      stmt('UPDATE solo_saves SET lease_until = ? WHERE id = ? AND lease_token = ?', secs() + LEASE_SECONDS, id, lease).run().catch(() => {});
    }, LEASE_RENEW_MS);
    beat.unref?.();
    // Whatever fails below, the save is never left held.
    try {

    // Objective bookkeeping is private, local and zero-model. Keep the same lease, version,
    // idempotency and minute guard; refuse any unexpected model call on this path.
    const localObjective=save.state.status==='active'&&action.type==='free'&&Boolean(objectiveCommand(action.text));
    const localAppraisal=!plan&&engine.isLocalAppraisal?.(save.state,action);
    const localCatalog=await catalogFor(save.state.location.placeId);
    const localOnly=localObjective||localAppraisal||!plan&&(engine.isMealReview?.(save.state,action)||engine.isLocalClock?.(save.state,action)||engine.isLocalBroker?.(save.state,action)||engine.isLocalBanking?.(save.state,action)||engine.isLocalDowntime?.(save.state,action)||engine.isLocalMarket?.(save.state,action,localCatalog)||engine.isLocalDeal?.(save.state,action,localCatalog));
    // Money first: a live narrator needs a reservation for the worst case of this turn.
    let reservation = null, turnNarrator=narrator;
    const fund = async () => {
      if (!narrator.live || reservation?.ok) return true;
      const reserveFor=n=>budget.reserve({userId:user.userId,saveId:id,turnId:body.turnId,amountMicro:Math.max(1,worstCaseTurn(pricing,action.type==='roll'?'choice':action.type==='direction'?'free':action.type,n.plan).micro)});
      reservation = await reserveFor(turnNarrator);
      // If an expensive model's retry allowance does not fit, a single-attempt turn can still run.
      // The second reservation is independently atomic. The kill switch is never bypassed.
      if(!reservation.ok&&['global_budget_exhausted','user_budget_exhausted'].includes(reservation.code)&&narrator.plan?.flexible&&narrator.plan.attempts>1&&typeof narrator.withAttempts==='function'){
        turnNarrator=narrator.withAttempts(1);
        reservation=await reserveFor(turnNarrator);
      }
      return reservation.ok;
    };
    const refused = async () => { await release(); return error(reservation.code === 'ai_disabled' ? 503 : 429, reservation.code, { period: reservation.period, quotas: await budget.status(user.userId) }); };
    if (!localOnly && !await fund()) return refused();
    // A turn foreseen as plain bookkeeping that turns out to need the DM is an ordinary turn: its money is reserved
    // now, before the call, and the player never sees the difference.
    const late = async () => { if (!localOnly || reservation?.ok) return; if (!await fund()) throw new TurnError(reservation.code, 'No budget for this turn', reservation.code === 'ai_disabled' ? 503 : 429); };

    const usages = [];
    const withCatalog=async ctx=>({...ctx,localDiscoveries:(await catalogFor(ctx.place?.id)).slice(0,8)});
    const tracked = {
      id: narrator.id, live: narrator.live,
      interpret: async ctx => { await late(); try { const r = await turnNarrator.interpret(await withCatalog(ctx)); usages.push(r.usage); return r; } catch (e) { usages.push(...(e.usages || [])); throw e; } },
      narrate: async ctx => { await late(); try { const r = await turnNarrator.narrate(await withCatalog(ctx)); usages.push(r.usage); return r; } catch (e) { usages.push(...(e.usages || [])); throw e; } },
    };
    let settled = false;
    const finish = settle = async outcome => {
      if (settled) return; settled = true;
      const actual = usages.reduce((t, u) => t + (u.costMicro || 0), 0);
      if (reservation?.ok) await budget.settle(reservation.id, actual);
      await budget.recordUsage(usages.map(u => ({ ...u, userId: user.userId, saveId: id, turnId: body.turnId, outcome })));
    };

    let result;
    const before=structuredClone(save.state);delete before.pendingCheck;
    const basis=save.secret.retconDiceBasis??plan?.baseVersion??body.expectedVersion;
    try {
      const dice = diceRoller(await turnDice(save.secret.seed, id, basis));
      const checkpoint = save.state.status === 'defeated' && save.row.checkpoint_state ? JSON.parse(save.row.checkpoint_state) : null;
      result = await engine.playTurn({ fate: save.state.reckonersInvestmentAccount?.books ? await turnDice(save.secret.seed, 'reckoners:'+id, basis, RULES.dice) : [], luck: save.state.holdings?.list?.length ? await turnDice(save.secret.seed, 'holdings:'+id, basis, HOLDING_DICE) : [], chance: await turnDice(save.secret.seed, 'days:'+id, basis, DOWNTIME_DICE), catalog:localCatalog, state: save.state, action, narrator: tracked, dice, checkpoint, deferChecks:interactiveChecks, resume:plan||null, recallJournal:ctx=>recallJournal(id,save.state,ctx), recallTable:()=>tableJournal(id,save.state), recallPerson:name=>confirmedTurns(id,save.state,{name}) });
    } catch (e) {
      await release();
      // A refusal at the provider's door has no usage of its own. Leave a zero-cost mark for the owner's panel.
      if(narrator.live&&!usages.length&&e?.code?.startsWith?.('narrator_'))usages.push({purpose:'refused',provider:'provider',model:narrator.model,costMicro:0});
      await finish(e.code || 'error');
      await noteProvider(e);
      // Validation failed before the save write. Keep the original 502 and
      // allow the same draft recovery as for a rejected provider request.
      if(e instanceof TurnError&&e.code==='narrator_invalid')return error(e.status,e.code,{notCommitted:true,quotas:await budget.status(user.userId)});
      if (e instanceof TurnError) return error(e.status, e.code);
      if (e?.code?.startsWith?.('narrator_')) {
        // The lease has been released and usage settled; this request did not
        // commit. Return only safe structured metadata, never provider bodies.
        const retryAfter=e.code==='narrator_rate_limited'&&Number.isSafeInteger(e.retryAfter)&&e.retryAfter>0?e.retryAfter:null;
        return error(503,e.code,{notCommitted:true,...(e.provider&&isOwner(user,ownerEmail)?{provider:e.provider}:{}),...(retryAfter!=null?{retryAfter}:{}),quotas:await budget.status(user.userId)},retryAfter!=null?{'Retry-After':String(retryAfter)}:{});
      }
      throw e;
    }

    const version = body.expectedVersion + 1;
    if(result.pending){
      // Stage the approved check without a journal entry or effects. Exactly one versioned write
      // persists the original action, the approved plan and the dice basis; retries do not re-interpret.
      const pendingState={...save.state,pendingCheck:{...result.pending,baseVersion:body.expectedVersion,
        requestId:body.turnId,requestHash,diagnostics}};
      let changed;
      try{
        validateState(pendingState,engine.world);
        changed=await stmt(`UPDATE solo_saves SET state=?, version=version+1, updated_at=?, lease_token=NULL, lease_until=NULL
          WHERE id=? AND owner_id=? AND version=? AND lease_token=?`,
          JSON.stringify(pendingState),iso(),id,user.userId,body.expectedVersion,lease).run();
      }catch(e){await release();await finish('commit_error');throw e}
      await finish(changed.meta.changes?'pending_roll':'not_committed');
      if(!changed.meta.changes){await release();return error(409,'stale_version')}
      return json(200,{saveId:id,version,pendingRoll:true,retconAvailable:false,replayed:false,view:await view(pendingState),quotas:await budget.status(user.userId)});
    }
    // Private campaign transcript; optional playtest diagnostics remain a separate opt-in.
    const stored = { saveId: id, version, turn: result.response, journal:journalEntry(save.state,result,plan?.action||action), ...((plan?plan.diagnostics:diagnostics)?{playtest:{
      input: plan?.action||action, interpretation: result.record.interpretation || null,
      resolvedAction: result.record.affordance || null,
      usage: usages.filter(Boolean).map(u=>({purpose:u.purpose,model:u.model,inputTokens:u.inputTokens,outputTokens:u.outputTokens,cachedInputTokens:u.cachedInputTokens,costMicro:u.costMicro,latencyMs:u.latencyMs})),
      rejectedCount:result.record.rejected.length,
      review:(result.record.review||[]).map(f=>f.code)
    }}:{}) };
    const record = JSON.stringify({ ...result.record, usage: usages }).slice(0, 16_000);
    const stateJson = JSON.stringify(result.state), cp = result.checkpoint ? 1 : 0;
    const nextSecret=nextSecretForTurn(save,version,body.turnId,plan?.action||action,basis,before);
    let committed;
    try {
      const [, update] = await db.batch([
        stmt(`INSERT INTO solo_turns (save_id, turn_id, base_version, request_hash, response, record, created_at)
              SELECT ?, ?, ?, ?, ?, ?, ? WHERE EXISTS (SELECT 1 FROM solo_saves WHERE id = ? AND owner_id = ? AND version = ? AND lease_token = ?)`,
        id, body.turnId, body.expectedVersion, requestHash, JSON.stringify(stored), record, iso(), id, user.userId, body.expectedVersion, lease),
        // The new checkpoint, if this turn made one, is written by the same statement as the turn.
        stmt(`UPDATE solo_saves SET state = ?, secret = ?, status = ?, version = version + 1, lease_token = NULL, lease_until = NULL, updated_at = ?,
                checkpoint_state = CASE WHEN ? = 1 THEN ? ELSE checkpoint_state END,
                checkpoint_version = CASE WHEN ? = 1 THEN version + 1 ELSE checkpoint_version END,
                checkpoint_reason = CASE WHEN ? = 1 THEN ? ELSE checkpoint_reason END,
                checkpoint_at = CASE WHEN ? = 1 THEN ? ELSE checkpoint_at END
              WHERE id = ? AND owner_id = ? AND version = ? AND lease_token = ?
              AND EXISTS (SELECT 1 FROM solo_turns WHERE save_id = ? AND turn_id = ? AND base_version = ?)`,
        stateJson, JSON.stringify(nextSecret), result.state.status, iso(), cp, cp ? stateJson : null, cp, cp, result.checkpoint?.reason ?? null, cp, iso(),
        id, user.userId, body.expectedVersion, lease, id, body.turnId, body.expectedVersion),
      ]);
      committed = update.meta.changes === 1;
    } catch (e) {
      if (!isUniqueViolation(e)) { await release(); await finish('commit_error'); throw e; }
      committed = false;
    }
    await finish(committed ? 'ok' : 'not_committed');
    if (!committed) {
      await release();
      const cur = await stmt('SELECT version FROM solo_saves WHERE id = ? AND owner_id = ?', id, user.userId).first();
      return error(409, 'stale_version', { currentVersion: cur?.version ?? null });
    }
    if(isOwner(user,ownerEmail)){try{await captureDiscoveries(db,engine.world,result.state,iso());}catch{/* Optional catalog must never block a committed turn. */}}
    return json(200, { ...stored, retconAvailable:Boolean(nextSecret.undo), replayed: false, view: await view(result.state), quotas: await budget.status(user.userId) });
    } catch (e) {
      await release().catch(() => {});
      await settle?.('error').catch(() => {});
      throw e;
    } finally { clearInterval(beat); }
  }

  // ---------------------------------------------------------------- routing

  return {
    async handle(request) {
      const url = new URL(request.url);
      const path = url.pathname, method = request.method;
      try {
        if (path === '/api/solo/starts' && method === 'GET') {
          return json(200, { worldVersion: engine.world.worldVersion, starts: engine.startable().map(s => ({ id: s.id, name: s.name, region: s.region, status: s.status, note: s.note, port: s.port, image: s.image, sites: s.sites, scenario: s.scenario, ...(s.verified ? { verified: s.verified, missing: s.missing } : {}) })), blocked: engine.world.lore.starts.filter(s => s.status === 'blocked') });
        }
        if(path==='/api/solo/discoveries'&&method==='GET'){
          const place=url.searchParams.get('place')||'';
          if(!engine.world.isPlace(place))return error(400,'invalid_place');
          const entries=(await publicDiscoveries(db,place)).map(v=>({...v,district:v.siteId?(engine.world.siteOf(place,v.siteId)?.name||engine.world.siteOf(place,v.siteId)?.label||null):null}));
          return json(200,{entries},{'Access-Control-Allow-Origin':'*','Cross-Origin-Resource-Policy':'cross-origin','Cache-Control':'public, max-age=60'});
        }
        const user = await auth.user(request);
        if (path === '/api/solo/session' && method === 'GET') {
          const alpha = await invited(user);
          return json(200, {
            signedIn: Boolean(user), alpha, features:{retcon:RETCON_ALPHA&&alpha,continuityRepair:RETCON_ALPHA&&alpha,inventoryCorrection:RETCON_ALPHA&&alpha,report:alpha}, admin: alpha && isOwner(user,ownerEmail), user: user ? { name: user.displayName } : null, links: auth.links('/#solo'),
            narrator: { mode: narrator.live ? 'live' : 'mock', ...(narrator.live&&narrator.model?{model:narrator.model,...(narrator.interpretModel?{interpretModel:narrator.interpretModel}:{})}:{}) }, quotas: user && alpha ? await budget.status(user.userId) : null,
          });
        }
        if (!path.startsWith('/api/solo/')) return error(404, 'not_found');
        if (!user) return error(401, 'sign_in_required');
        if (!(await invited(user))) return error(403, 'alpha_invite_required');
        if (method !== 'GET' && request.headers.get('Origin') !== origin) return error(403, 'bad_origin');

        if(path==='/api/solo/admin/discoveries'){
          if(!isOwner(user,ownerEmail))return error(403,'owner_required');
          if(method==='GET'){
            const status=url.searchParams.get('status')||'draft',offset=Math.max(0,Math.min(1000,Number(url.searchParams.get('offset'))||0));
            if(!Number.isInteger(offset)||!['draft','published','rejected'].includes(status))return error(422,'invalid_discovery');
            return json(200,{entries:await reviewDiscoveries(db,status,offset)});
          }
          if(method==='POST'){
            const result=await changeDiscovery(db,engine.world,await readBody(request),iso());
            return result.error?error(result.status,result.error):json(200,result);
          }
          return error(405,'method_not_allowed');
        }
        if (path === '/api/solo/admin/reports') {
          if(!isOwner(user,ownerEmail))return error(403,'owner_required');
          if(method==='GET'){
            const status=url.searchParams.get('status')||'open',offset=Number(url.searchParams.get('offset')||0);
            if(!['open','done'].includes(status)||!Number.isInteger(offset)||offset<0||offset>REPORT_LIMITS.total)return error(422,'invalid_report');
            return json(200,{reports:await listReports(db,status,offset)});
          }
          if(method==='POST'){
            const body=await readBody(request);
            if(!/^[a-f0-9]{32}$/.test(body?.id||'')||!['open','done'].includes(body.status))return error(422,'invalid_report');
            return await resolveReport(db,body.id,body.status)?json(200,{id:body.id,status:body.status}):error(404,'not_found');
          }
          return error(405,'method_not_allowed');
        }
        if (path === '/api/solo/admin/lab') {
          if(!isOwner(user,ownerEmail))return error(403,'owner_required');
          if(method==='GET')return json(200,labCatalog(labOptions(narrator,pricing)));
          if(method==='POST')return await runLab(request,user);
          return error(405,'method_not_allowed');
        }
        if (path === '/api/solo/admin') {
          if(!isOwner(user,ownerEmail))return error(403,'owner_required');
          if(method==='GET')return await adminOverview();
          if(method==='POST')return await adminChange(request,user);
          return error(405,'method_not_allowed');
        }
        if (path === '/api/solo/saves') {
          if (method === 'GET') return await listSaves(user);
          if (method === 'POST') return await createSave(request, user);
          return error(405, 'method_not_allowed', {}, { Allow: 'GET, POST' });
        }
        const m = path.match(SAVE_PATH);
        if (!m) return error(404, 'not_found');
        const [, id, sub] = m;
        if (!sub && method === 'GET') return await getSave(id, user);
        if (!sub && method === 'DELETE') return await deleteSave(request, id, user);
        if (sub === '/inventory' && method === 'POST') return await repairInventory(request,id,user);
        if (sub === '/continuity' && method === 'POST') return await repairContinuity(request,id,user);
        if (sub === '/retcon' && method === 'POST') return await retconTurn(request,id,user);
        if (sub === '/preferences' && method === 'POST') return await updatePreferences(request,id,user);
        if (sub === '/language' && method === 'POST') return await updateLanguage(request,id,user);
        if (sub === '/report' && method === 'POST') return await reportTurn(request,id,user);
        if (sub === '/bookmarks' && method === 'POST') return await bookmarkTurn(request,id,user);
        if (sub === '/notebook' && method === 'POST') return await updateNotebook(request,id,user);
        if (sub === '/profile' && method === 'POST') return await updateProfile(request,id,user);
        if (sub === '/locations' && method === 'POST') return await updatePersonalPlace(request,id,user);
        if (sub === '/contacts' && method === 'POST') return await updateContact(request,id,user);
        if (sub === '/turns' && method === 'POST') return await playTurn(request, id, user);
        if (sub === '/turns' && method === 'GET') return await listTurns(url, id, user);
        if (sub === '/export' && method === 'GET') return await exportSave(id, user, url);
        return error(405, 'method_not_allowed');
      } catch (e) {
        if (e instanceof TurnError) return error(e.status, e.code);
        console.error('solo api error', e?.message);
        return error(500, 'internal_error');
      }
    },
  };
}


