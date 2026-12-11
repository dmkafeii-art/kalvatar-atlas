// Shared service for the authenticated API and permission tests. Identity is supplied only by the server route.
import { createRules } from '../../character-rules.mjs';
import rulesData from '../../rules/srd2014.json' with {type:'json'};
import { personalCharacters } from './personal-characters.mjs';
import { createCampaignSessions } from './campaign-sessions.mjs';
import { createPublicCampaigns } from './public-campaigns.mjs';
import { createCampaignStanding } from './campaign-standing.mjs';
import modernRulesData from '../../rules/srd2024.json' with {type:'json'};
import dndOptions from '../../rules/dnd-options.json' with {type:'json'};
import fullLegacy from '../../rules/full2014.json' with {type:'json'};
import fullModern from '../../rules/full2024.json' with {type:'json'};
import {normalizePlay} from '../../character-play.mjs';
import {normalizeManualSheet} from '../../character-manual.mjs';
import {normalizeAdventure} from '../../campaign-adventure-data.mjs';
import {parseGuide} from '../../campaign-guide-data.mjs';
const characterRules=createRules(rulesData,modernRulesData,dndOptions,{'2014':fullLegacy,'2024':fullModern});
const extraOrigins=new Map(dndOptions.origins.map(o=>[o.id,o.name]));
import { campaignZip } from './campaign-zip.mjs';
export class ApiError extends Error {constructor(status,code,details={}){super(code);this.status=status;this.code=code;this.details=details}}
const fail=(status,code,details)=>{throw new ApiError(status,code,details)};
const now=()=>new Date().toISOString();
const id=prefix=>prefix+'_'+crypto.randomUUID().replaceAll('-','');
const parse=(s,f=[])=>{try{return JSON.parse(s)}catch{return f}};
const publicHeaders={'content-type':'application/json; charset=utf-8','cache-control':'private, no-store','vary':'Cookie','x-content-type-options':'nosniff'};
export const json=(v,status=200)=>new Response(JSON.stringify(v),{status,headers:publicHeaders});
const str=(v,max,required=false)=>{if(typeof v!=='string'||v.length>max||(required&&!v.trim()))fail(400,'invalid_fields');return v.trim()};
const num=(v,min,max)=>{if(!Number.isInteger(v)||v<min||v>max)fail(400,'invalid_fields');return v};
const hash=async text=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(text)))).map(x=>x.toString(16).padStart(2,'0')).join('');
const token=()=>Array.from(crypto.getRandomValues(new Uint8Array(24))).map(x=>x.toString(16).padStart(2,'0')).join('');
const fold=s=>String(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/^the /,'').trim();
const presenceLifetime=75000;
const plain=s=>String(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
// Words from the DM's private list that appear in text meant for the players (accent- and case-blind; a word also catches its plurals).
export function spoilerHits(words,texts){
 const hay=' '+texts.filter(t=>typeof t==='string').map(plain).join(' \n ')+' ';
 return words.filter(word=>{const needle=plain(word).trim();if(!needle)return false;
  return new RegExp('(?<![\\p{L}\\p{N}])'+needle.replace(/[.*+?^${}()|[\]\\]/g,'\\$&').replace(/\s+/g,'\\s+'),'u').test(hay)});
}
const allText=value=>typeof value==='string'?[value]:Array.isArray(value)?value.flatMap(allText):value&&typeof value==='object'?Object.values(value).flatMap(allText):[];
const keyPattern=/^kvk_[a-f0-9]{48}$/;
function canSee(row,userId,role){
 if(row.visibility==='dm')return role==='dm';
 if(parseGuide(row.body)&&role!=='dm')return false;
 return row.author_id===userId||row.owner_id===userId||row.visibility==='shared'||(role==='dm'&&row.visibility==='player-dm');
}
function withoutPdfSource(value){
 const copy={...value};
 delete copy.import_text;
 delete copy.import_filename;
 return copy;
}
const userName=u=>u.fullName||u.email?.split('@')[0]||'Traveler';
const normalizeEmail=email=>email.trim().toLowerCase();
const musicUrl=value=>{let url;try{url=new URL(str(value,2000,true))}catch{fail(400,'invalid_music_url')}if(url.protocol!=='https:'||url.username||url.password)fail(400,'invalid_music_url');const host=url.hostname.toLowerCase();const provider=host==='open.spotify.com'?'Spotify':['youtube.com','www.youtube.com','music.youtube.com','youtu.be'].includes(host)?'YouTube':host==='music.apple.com'?'Apple Music':host==='soundcloud.com'||host==='www.soundcloud.com'?'SoundCloud':host==='bandcamp.com'||host.endsWith('.bandcamp.com')?'Bandcamp':null;if(!provider)fail(400,'invalid_music_url');return {url:url.href,provider}};
async function readLimited(request,max){if(Number(request.headers.get('content-length'))>max)fail(413,'file_too_large');if(!request.body)return new Uint8Array();const reader=request.body.getReader(),chunks=[];let size=0;try{while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>max){await reader.cancel();fail(413,'file_too_large')}chunks.push(value)}}finally{reader.releaseLock()}const bytes=new Uint8Array(size);let offset=0;for(const chunk of chunks){bytes.set(chunk,offset);offset+=chunk.length}return bytes}
export function createCampaignService({db,bucket,index=[],dmEmail=''}){
 const managerEmail=normalizeEmail(dmEmail);
 const byId=new Map(index.map(e=>[e.id,e]));const names=new Map(index.flatMap(e=>[e.title,...(e.aliases||[])].map(n=>[fold(n),e.id])));
 const stmt=(sql,args=[])=>db.prepare(sql).bind(...args);
 const one=(sql,args=[])=>stmt(sql,args).first();
 const all=async(sql,args=[])=>((await stmt(sql,args).all()).results||[]);
 const run=(sql,args=[])=>stmt(sql,args).run();
 const refs=body=>[...new Set([...body.matchAll(/\[\[([^\]\n]{1,200})\]\]/g)].map(m=>{const key=m[1].split('|')[0];return key.startsWith('entry:')?key.slice(6):names.get(fold(key))}).filter(k=>byId.has(k)))];
 const unlocks=value=>{if(!Array.isArray(value)||value.length>index.length||value.some(x=>typeof x!=='string'||!byId.has(x)))fail(400,'invalid_entries');return JSON.stringify([...new Set(value)])};
 const ensureUser=async u=>{const t=now();await run('INSERT INTO users (id,name,email,created_at,updated_at) VALUES (?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET email=excluded.email',[u.userId,userName(u),u.email,t,t]);return one('SELECT id,name,email FROM users WHERE id=?',[u.userId])};
 const assignedDm=()=>one(`SELECT d.user_id,u.name FROM campaign_dm d JOIN users u ON u.id=d.user_id WHERE d.slot=1`);
 async function resolveDm(user){
  const current=await assignedDm();
  if(current||!managerEmail||!user?.email||normalizeEmail(user.email)!==managerEmail)return current;
  await ensureUser(user);
  await run('INSERT INTO campaign_dm (slot,user_id,assigned_at) VALUES (1,?,?) ON CONFLICT(slot) DO NOTHING',
   [user.userId,now()]);
  return assignedDm();
 }
 async function membership(c,uid,isManager){
  const campaign=await one(`SELECT c.* FROM campaigns c WHERE c.id=? AND (? OR EXISTS(
   SELECT 1 FROM members m WHERE m.campaign_id=c.id AND m.user_id=? AND m.active=1))`,[c,Number(isManager),uid]);
  if(!campaign)fail(404,'campaign_not_found');
  return {...campaign,campaign_id:campaign.id,role:isManager?'dm':'player'};
 }
 const campaignMembers=c=>all(`
  SELECT m.user_id,'player' AS role,m.joined_at,u.name
  FROM members m JOIN users u ON u.id=m.user_id
  WHERE m.campaign_id=? AND m.active=1
   AND NOT EXISTS (SELECT 1 FROM campaign_dm d WHERE d.slot=1 AND d.user_id=m.user_id)
  UNION ALL
  SELECT d.user_id,'dm',COALESCE(m.joined_at,d.assigned_at),u.name
  FROM campaign_dm d JOIN users u ON u.id=d.user_id
  LEFT JOIN members m ON m.user_id=d.user_id AND m.campaign_id=? AND m.active=1
  WHERE d.slot=1
  ORDER BY role,name`,[c,c]);
 const dm=m=>{if(m.role!=='dm')fail(403,'dm_only')};
 const spoilerList=value=>{if(!Array.isArray(value)||value.length>200)fail(400,'invalid_fields');return JSON.stringify([...new Set(value.map(w=>str(w,80)).filter(Boolean))])};
 async function saveAdventure(c,m,body){
   if(typeof body.publish!=='boolean')fail(400,'invalid_fields');
   const expected=num(body.revision,0,100000000);
   let adventure;
   try{adventure=normalizeAdventure(body.adventure)}catch(e){fail(400,e.code||'invalid_adventure')}
   if(adventure.npcs.some(npc=>npc.entry_id&&!byId.has(npc.entry_id)))fail(400,'invalid_entries');
    if(body.publish)await guardSpoilers(c,allText(adventure),body.confirm_spoilers);
   const content=JSON.stringify(adventure),published=body.publish?content:null,publishedAt=body.publish?now():null;
   const row=expected===0
    ?await one(`INSERT INTO campaign_adventures (campaign_id,draft,published,published_at)
      SELECT ?,?,?,? WHERE EXISTS(SELECT 1 FROM campaigns WHERE id=? AND archived=0)
      ON CONFLICT(campaign_id) DO NOTHING RETURNING *`,[c,content,published,publishedAt,c])
    :await one(`UPDATE campaign_adventures SET draft=?,published=COALESCE(?,published),
      published_at=COALESCE(?,published_at),revision=revision+1
      WHERE campaign_id=? AND revision=? AND EXISTS(SELECT 1 FROM campaigns WHERE id=? AND archived=0)
      RETURNING *`,[content,published,publishedAt,c,expected,c]);
   if(!row)fail(409,'edit_conflict');
   return json(adventureView(row,m.role));
 }
 async function guardSpoilers(c,texts,confirmed){
  if(confirmed===true)return;
  const row=await one('SELECT spoiler_words FROM campaigns WHERE id=?',[c]);
  const hits=spoilerHits(parse(row?.spoiler_words,[]),texts);
  if(hits.length)fail(409,'spoiler_warning',{words:hits});
 }
 const adventureView=(row,role)=>{
  const view={adventure:parse(row?.published,null),published_at:row?.published_at??null};
  return role==='dm'?{...view,draft:parse(row?.draft,null),revision:row?.revision??0}:view;
 };
 const readAdventure=async(c,role)=>adventureView(await one(role==='dm'
  ?'SELECT draft,published,revision,published_at FROM campaign_adventures WHERE campaign_id=?'
  :'SELECT published,published_at FROM campaign_adventures WHERE campaign_id=?',[c]),role);
 const topic=async(c,t,u,m)=>{const v=await one('SELECT t.*,u.name AS author_name,(SELECT count(*) FROM replies p WHERE p.topic_id=t.id AND p.archived=0) AS reply_count FROM topics t JOIN users u ON u.id=t.author_id WHERE t.id=? AND t.campaign_id=?',[t,c]);if(!v||!canSee(v,u,m.role))fail(404,'topic_not_found');return v};
 const character=async(c,t)=>{const v=await one('SELECT c.*,u.name AS owner_name FROM characters c JOIN users u ON u.id=c.owner_id WHERE c.id=? AND c.campaign_id=?',[t,c]);if(!v)fail(404,'character_not_found');return v};
 const editTopic=(t,u,m)=>{if(t.author_id!==u&&!(m.role==='dm'&&t.visibility!=='private'))fail(403,'author_only')};
 const editCharacter=(c,u,m)=>{if(c.owner_id!==u&&m.role!=='dm')fail(403,'author_only')};
 const rowTopic=t=>({...t,entry_refs:parse(t.entry_refs),is_guide:Boolean(parseGuide(t.body)),can_edit:undefined});
 const rowCharacter=c=>({...c,sheet:withoutPdfSource(parse(c.sheet,{}))});
 const fileMeta=f=>({id:f.id,name:f.name,content_type:f.content_type,size:f.size,owner_id:f.owner_id,created_at:f.created_at,url:'/api/campaigns/'+f.campaign_id+'/files/'+f.id});
 async function boundedJson(req){const body=new TextDecoder().decode(await readLimited(req,400000));try{const obj=JSON.parse(body);if(!obj||Array.isArray(obj)||typeof obj!=='object')throw Error();return obj}catch{fail(400,'invalid_json')}}
 const sessions=createCampaignSessions({one,all,readAdventure,readBody:boundedJson,dm,fail,json,parse,id,now,byId,guard:guardSpoilers});
 const publicCampaigns=createPublicCampaigns({all,one,readAdventure,sessions,json,fail});
 const standing=createCampaignStanding({one,all,dm,fail,json,readBody:boundedJson,str,num,now});
 const sheet=value=>{
  if(!value||Array.isArray(value)||typeof value!=='object')fail(400,'invalid_character');
  if(value.ruleset&&!['2014','2024'].includes(value.ruleset))fail(400,'invalid_character');
  if(value.manual){
   if(typeof value.manual!=='object'||Array.isArray(value.manual))fail(400,'invalid_character');
   const clean=normalizeManualSheet(value);
   if(clean.people&&clean.people!=='custom-ancestry'&&!extraOrigins.has(clean.people)&&(!byId.has(clean.people)||byId.get(clean.people).category!=='people'||clean.people==='florians'))fail(400,'invalid_character');
   return clean;
  }
  const playState=value.play;
  if(value.builder){if(value.builder.ruleset&&!['2014','2024'].includes(value.builder.ruleset))fail(400,'invalid_character');if(typeof value.builder!=='object'||Array.isArray(value.builder))fail(400,'invalid_character');value=characterRules.sheet(value.builder)}
  const fields=['people','class','background','heritage','pronouns','appearance','story','goals','traits','abilities','combat','skills','equipment','features','spells','languages','currency'];
  const clean={};for(const f of fields)clean[f]=str(value[f]??'',f==='people'?100:10000);
  if(clean.people&&clean.people!=='custom-ancestry'&&!extraOrigins.has(clean.people)&&(!byId.has(clean.people)||byId.get(clean.people).category!=='people'||clean.people==='florians'))fail(400,'invalid_character');clean.ruleset=value.ruleset||'2014';if(extraOrigins.has(clean.people))clean.ancestry_name=extraOrigins.get(clean.people);clean.level=num(value.level??1,1,30);if(value.ancestry_name)clean.ancestry_name=str(value.ancestry_name,120);if(value.builder){clean.builder=value.builder;clean.builderReview=value.builderReview;clean.metrics=value.metrics;clean.play=normalizePlay(playState,value.metrics)}return clean;
 };
 const campaignSheet=value=>withoutPdfSource(sheet(value));
 const visibility=(v,kind,m)=>{if(kind==='thread'){if(v!=='shared')fail(400,'invalid_visibility');return v}if(!['private','player-dm','dm'].includes(v)||(v==='dm'&&m.role!=='dm'))fail(400,'invalid_visibility');return v};
 function requirePrivateGuide(body,previous,kind,scope,member){
  if(!parseGuide(body)&&!parseGuide(previous))return;
  dm(member);
  if(kind!=='note'||!['private','dm'].includes(scope))fail(400,'private_guide_only');
 }
 async function mutate(table,type,entity,userId,expected,changes,vis,owner){
  num(expected,1,100000000);const t=now(),cols=Object.keys(changes);const result=await db.batch([
   stmt(`INSERT INTO revisions (id,campaign_id,entity_type,entity_id,author_id,version,visibility,owner_id,snapshot,created_at) SELECT ?,?,?,?,?,?,?,?,?,? FROM ${table} WHERE id=? AND version=?`,[id('rev'),entity.campaign_id,type,entity.id,userId,entity.version,vis,owner,JSON.stringify(entity),t,entity.id,expected]),
   stmt(`UPDATE ${table} SET ${cols.map(k=>k+'=?').join(',')},version=version+1,updated_at=? WHERE id=? AND version=? RETURNING *`,[...cols.map(k=>changes[k]),t,entity.id,expected])
  ]);const updated=result[1].results?.[0];if(!updated)fail(409,'edit_conflict',{version:(await one(`SELECT version FROM ${table} WHERE id=?`,[entity.id]))?.version});return updated;
 }
 function readableRevisions(rows,uid,role){
  const visible=[];
  for(const row of rows){
   const snapshot=parse(row.snapshot,{});
   if(!canSee({author_id:row.owner_id,visibility:row.visibility,body:snapshot.body},uid,role))continue;
   if(row.entity_type==='character')snapshot.sheet=JSON.stringify(withoutPdfSource(parse(snapshot.sheet,{})));
   visible.push({...row,snapshot});
  }
  return visible;
 }
 async function history(type,entity,user,m){const rows=await all('SELECT r.*,u.name AS editor_name FROM revisions r JOIN users u ON u.id=r.author_id WHERE r.entity_type=? AND r.entity_id=? ORDER BY r.version DESC LIMIT 100',[type,entity.id]);return readableRevisions(rows,user,m.role).map(({version,created_at,editor_name,snapshot})=>({version,created_at,editor_name,snapshot}))}
 async function parent(c,type,parentId,u,m,edit=false){if(type==='topic'){const t=await topic(c,parentId,u,m);if(edit)editTopic(t,u,m);return t}if(type==='reply'){const r=await one('SELECT * FROM replies WHERE id=? AND campaign_id=?',[parentId,c]);if(!r)fail(404,'not_found');await topic(c,r.topic_id,u,m);if(edit&&r.author_id!==u&&m.role!=='dm')fail(403,'author_only');return r}if(type==='character'){const ch=await character(c,parentId);if(edit)editCharacter(ch,u,m);return ch}fail(400,'invalid_fields')}
 function verifyFile(bytes,mime){const a=new Uint8Array(bytes),s=String.fromCharCode(...a.slice(0,12));return mime==='image/png'?a[0]===137&&s.slice(1,4)==='PNG':mime==='image/jpeg'?a[0]===255&&a[1]===216&&a[2]===255:mime==='image/webp'?s.startsWith('RIFF')&&s.slice(8)==='WEBP':mime==='application/pdf'?s.startsWith('%PDF-'):false}
 const personal=personalCharacters({db,bucket,one,all,run,stmt,sheet,campaignSheet,body:boundedJson,readLimited,verifyFile,fail,json,str,num,id,now,parse});
 async function route(request,user,authLinks){
  const url=new URL(request.url),parts=url.pathname.replace(/^\/api\/?/,'').split('/').filter(Boolean),method=request.method;
  if(method!=='GET'){
   if(request.headers.get('x-kalvatar-request')!=='campaign-v1')fail(403,'invalid_origin');
   const origin=request.headers.get('origin');if(origin&&origin!==url.origin)fail(403,'invalid_origin');
  }
  if(parts[0]==='session'&&method==='GET'){
   const current=user&&db?await ensureUser(user):null;
   const manager=current?await resolveDm(user):null;
   return json({user:current,can_manage_campaigns:!!current&&manager?.user_id===current.id,
    auth_provider:authLinks.provider||'chatgpt',sign_in:authLinks.signIn,sign_out:authLinks.signOut,storage_ready:!!db,files_ready:!!bucket});
  }
  if(!db)fail(503,'storage_unavailable');
  if(parts[0]==='public-campaigns')return publicCampaigns.route(method,parts.slice(1));
  if(parts[0]==='invitations'&&parts[1]){
   const raw=parts[1];if(!/^[a-f0-9]{48}$/.test(raw))fail(404,'invitation_invalid');
   const inv=await one('SELECT i.*,c.name,c.description,c.archived,u.name AS dm_name FROM invitations i JOIN campaigns c ON c.id=i.campaign_id JOIN users u ON u.id=c.owner_id WHERE i.token_hash=?',[await hash(raw)]);
   if(!inv)fail(404,'invitation_invalid');
   if(inv.revoked||inv.archived)fail(410,'invitation_closed');
   if(inv.expires_at<=now())fail(410,'invitation_expired');
   if(!['GET','POST'].includes(method))fail(405,'method_not_allowed');
   if(method==='POST'&&!user)fail(401,'sign_in_required');
   const email=user?normalizeEmail(user.email):null;
   const details={expires_at:inv.expires_at,available:inv.uses<inv.max_uses,sign_in:authLinks.signIn};
   if(inv.recipient_email){
    if(!user)return json({...details,restricted:true});
    if(inv.recipient_email!==email)fail(403,'invitation_account_mismatch');
   }
   const isMember=async()=>!!(await one('SELECT active FROM members WHERE campaign_id=? AND user_id=? AND active=1',[inv.campaign_id,user.userId]));
   const manager=await resolveDm(user);
   const joined=!!user&&(manager?.user_id===user.userId||await isMember());
   if(method==='GET')return json({...details,name:inv.name,description:inv.description,dm_name:manager?.name??inv.dm_name,joined,...(joined?{campaign_id:inv.campaign_id}:{})});
   if(joined)return json({campaign_id:inv.campaign_id});
   await ensureUser(user);
   const claim=id('claim'),t=now();const r=await db.batch([
    stmt(`INSERT OR IGNORE INTO invitation_claims (id,invitation_id,user_id,created_at)
     SELECT ?,id,?,? FROM invitations WHERE id=? AND revoked=0 AND expires_at>? AND uses<max_uses
     AND (recipient_email IS NULL OR recipient_email=?)
     AND EXISTS (SELECT 1 FROM campaigns WHERE id=invitations.campaign_id AND archived=0)
     AND NOT EXISTS (SELECT 1 FROM members WHERE campaign_id=invitations.campaign_id AND user_id=? AND active=1)`,[claim,user.userId,t,inv.id,t,email,user.userId]),
    stmt('UPDATE invitations SET uses=uses+1 WHERE id=? AND EXISTS(SELECT 1 FROM invitation_claims WHERE id=?)',[inv.id,claim]),
    stmt("INSERT INTO members (campaign_id,user_id,role,active,joined_at) SELECT ?,?,'player',1,? WHERE EXISTS(SELECT 1 FROM invitation_claims WHERE id=?) ON CONFLICT(campaign_id,user_id) DO UPDATE SET active=1,role='player',joined_at=excluded.joined_at",[inv.campaign_id,user.userId,t,claim])
   ]);
   if(r[0].meta.changes)return json({campaign_id:inv.campaign_id},201);
   if(await isMember())return json({campaign_id:inv.campaign_id});
   fail(409,'invitation_full');
  }
  const bearer=/^Bearer[ \t]+(\S+)$/i.exec(request.headers.get('authorization')||'')?.[1];
  if(bearer&&!user){
   if(!keyPattern.test(bearer))fail(401,'key_invalid');
   const key=await one('SELECT * FROM campaign_keys WHERE token_hash=? AND revoked_at IS NULL',[await hash(bearer)]);
   if(!key)fail(401,'key_invalid');
   return keyRoute(request,url,parts,method,key);
  }
  if(!user)fail(401,'sign_in_required');
  const uid=user.userId;
  const pollingCampaign=parts[0]==='campaigns'&&(parts[2]==='presence'||(parts[2]==='sessions'&&method==='GET'));
  if(!pollingCampaign)await ensureUser(user);
  if(parts[0]==='profile'&&method==='PATCH'){const body=await boundedJson(request);await run('UPDATE users SET name=?,updated_at=? WHERE id=?',[str(body.name,80,true),now(),uid]);return json(await one('SELECT id,name,email FROM users WHERE id=?',[uid]))}
  const personalResponse=await personal.route(request,parts,uid);if(personalResponse)return personalResponse;
  if(parts[0]!=='campaigns')fail(404,'not_found');
  const manager=await resolveDm(user),isManager=manager?.user_id===uid;
  if(parts.length===1){
   if(method==='GET')return json({campaigns:await all(`
    SELECT c.*,? AS role,json_extract(a.published,'$.session') AS adventure_session,
     (SELECT count(*) FROM members mm WHERE mm.campaign_id=c.id AND mm.active=1)
      + (SELECT count(*) FROM campaign_dm d WHERE d.slot=1 AND NOT EXISTS(
         SELECT 1 FROM members mm WHERE mm.campaign_id=c.id AND mm.user_id=d.user_id AND mm.active=1)) AS member_count
    FROM campaigns c
    LEFT JOIN campaign_adventures a ON a.campaign_id=c.id
    WHERE ? OR EXISTS (SELECT 1 FROM members m WHERE m.campaign_id=c.id AND m.user_id=? AND m.active=1)
    ORDER BY c.archived,c.updated_at DESC`,[isManager?'dm':'player',Number(isManager),uid])});
   if(method!=='POST')fail(405,'method_not_allowed');
   if(!isManager)fail(403,'dm_only');
   const body=await boundedJson(request),c=id('table'),t=now();
   const count=await one('SELECT count(*) AS n FROM campaigns WHERE owner_id=?',[uid]);if(count.n>=50)fail(400,'campaign_limit');
   const initial=body.unlocked||['kalvatar','goldwind','heartland','humans','travel','calendar','coinage','hunters','companions','hospitality'].filter(x=>byId.has(x));
   await db.batch([stmt("INSERT INTO campaigns (id,name,description,owner_id,unlocked,readers,created_at,updated_at) VALUES (?,?,?,?,?,'table',?,?)",[c,str(body.name,100,true),str(body.description??'',3000),uid,unlocks(initial),t,t]),stmt("INSERT INTO members (campaign_id,user_id,role,active,joined_at) VALUES (?,?,'dm',1,?)",[c,uid,t])]);return json({id:c},201);
  }
  const c=parts[1],m=await membership(c,uid,isManager),section=parts[2],target=parts[3];
  if(m.archived&&method!=='GET'&&!(parts.length===2&&method==='PATCH')&&!(section==='members'&&target===uid))fail(409,'campaign_archived');
  if(section==='standing'&&parts.length<=4)return standing.route(request,{...m,user_id:uid},target??null);
  if(section==='sessions')return sessions.route(request,parts.slice(3),m,number=>upload(request,user,m,'session',{id:String(number)}));
  if(!section){
   if(method==='GET')return json({campaign:{id:c,name:m.name,description:m.description,owner_id:m.owner_id,unlocked:parse(m.unlocked),version:m.version,archived:m.archived,role:m.role,readers:m.readers,...(m.role==='dm'?{spoiler_words:parse(m.spoiler_words)}:{}),created_at:m.created_at,updated_at:m.updated_at},featured_music:await one('SELECT id,title,url,provider,scene FROM campaign_music WHERE campaign_id=? AND featured=1 AND archived=0 ORDER BY updated_at DESC LIMIT 1',[c]),members:await campaignMembers(c)});
   if(method==='PATCH'){dm(m);const body=await boundedJson(request);const changes={name:body.name===undefined?m.name:str(body.name,100,true),description:body.description===undefined?m.description:str(body.description,3000),unlocked:body.unlocked===undefined?m.unlocked:unlocks(body.unlocked),archived:body.archived===undefined?m.archived:num(body.archived,0,1),readers:body.readers===undefined?m.readers:(['public','table'].includes(body.readers)?body.readers:fail(400,'invalid_fields')),spoiler_words:body.spoiler_words===undefined?m.spoiler_words:spoilerList(body.spoiler_words)};const t=now();const result=await stmt('UPDATE campaigns SET name=?,description=?,unlocked=?,archived=?,readers=?,spoiler_words=?,version=version+1,updated_at=? WHERE id=? AND version=? RETURNING version',[changes.name,changes.description,changes.unlocked,changes.archived,changes.readers,changes.spoiler_words,t,c,num(body.version,1,100000000)]).all();if(!result.results?.length)fail(409,'edit_conflict');return json({ok:true,version:result.results[0].version})}
  }
  if(section==='adventure'&&!target){
   if(method==='GET')return json(await readAdventure(c,url.searchParams.get('view')==='player'?'player':m.role));
   if(method!=='PATCH')fail(405,'method_not_allowed');
   dm(m);
   return saveAdventure(c,m,await boundedJson(request));
  }
  if(section==='keys'){
   dm(m);
   if(!target&&method==='GET')return json({keys:await all('SELECT id,label,created_at,last_used_at,revoked_at FROM campaign_keys WHERE campaign_id=? ORDER BY created_at DESC',[c])});
   if(!target&&method==='POST'){
    const b=await boundedJson(request),label=str(b.label??'Flare',60,true);
    const active=await one('SELECT count(*) AS n FROM campaign_keys WHERE campaign_id=? AND revoked_at IS NULL',[c]);if(active.n>=10)fail(400,'key_limit');
    const kid=id('key'),keyUser='agent_'+kid.slice(4),raw='kvk_'+token(),t=now();
    await db.batch([
     stmt('INSERT INTO users (id,name,email,created_at,updated_at) VALUES (?,?,?,?,?)',[keyUser,label,'',t,t]),
     stmt('INSERT INTO campaign_keys (id,campaign_id,user_id,label,token_hash,created_by,created_at) VALUES (?,?,?,?,?,?,?)',[kid,c,keyUser,label,await hash(raw),uid,t]),
    ]);
    return json({id:kid,label,token:raw},201);
   }
   if(target&&!parts[4]&&method==='DELETE'){
    const r=await run('UPDATE campaign_keys SET revoked_at=? WHERE id=? AND campaign_id=? AND revoked_at IS NULL',[now(),target,c]);
    if(!r.meta.changes)fail(404,'not_found');return json({ok:true});
   }
   fail(405,'method_not_allowed');
  }
  if(section==='presence'&&!target){
   const time=Date.now(),cutoff=time-presenceLifetime;
   if(method==='GET'){
    dm(m);
    const viewers=await all(`SELECT u.name FROM campaign_presence p
     JOIN members m ON m.campaign_id=p.campaign_id AND m.user_id=p.user_id AND m.active=1
     JOIN users u ON u.id=p.user_id
     WHERE p.campaign_id=? AND p.seen_at>=? AND p.user_id<>? ORDER BY u.name COLLATE NOCASE`,[c,cutoff,uid]);
    return json({viewers});
   }
   if(method==='POST'){
    if(m.role!=='player')fail(403,'invalid_presence');
    await db.batch([
     stmt('DELETE FROM campaign_presence WHERE campaign_id=? AND seen_at<?',[c,cutoff]),
     stmt(`INSERT INTO campaign_presence (campaign_id,user_id,seen_at)
      SELECT campaign_id,user_id,? FROM members WHERE campaign_id=? AND user_id=? AND active=1
      ON CONFLICT(campaign_id,user_id) DO UPDATE SET seen_at=excluded.seen_at
      WHERE campaign_presence.seen_at<excluded.seen_at-10000`,[time,c,uid]),
    ]);
    return json({ok:true});
   }
   fail(405,'method_not_allowed');
  }
  if(section==='invitations'){
   dm(m);
   if(method==='GET')return json({invitations:await all('SELECT id,expires_at,max_uses,uses,revoked,created_at,recipient_email FROM invitations WHERE campaign_id=? ORDER BY created_at DESC LIMIT 100',[c])});
   if(method==='POST'){
    const body=await boundedJson(request),raw=token(),i=id('invite');
    const recipient=normalizeEmail(str(body.recipient_email??'',254));
    if(recipient&&!/^[^\s@]+@[^\s@]+$/.test(recipient))fail(400,'invalid_email');
    const expires=new Date(Date.now()+num(body.days??7,1,30)*86400000).toISOString();
    const maxUses=recipient?1:num(body.max_uses??1,1,100);
    await run('INSERT INTO invitations (id,campaign_id,token_hash,expires_at,max_uses,created_at,recipient_email) VALUES (?,?,?,?,?,?,?)',[i,c,await hash(raw),expires,maxUses,now(),recipient||null]);
    return json({id:i,token:raw,expires_at:expires,max_uses:maxUses,uses:0,revoked:0,recipient_email:recipient||null},201);
   }
   if(method==='PATCH'&&target){const res=await run('UPDATE invitations SET revoked=1 WHERE id=? AND campaign_id=?',[target,c]);if(!res.meta.changes)fail(404,'not_found');return json({ok:true})}
  }
  if(section==='members'&&method==='PATCH'&&target){
   const body=await boundedJson(request);
   if(target!==uid)dm(m);
   if(target===manager?.user_id)fail(400,'owner_cannot_leave');
   const active=num(body.active,0,1);
   if(m.role!=='dm'&&active!==0)fail(403,'dm_only');
   const write=stmt('UPDATE members SET active=? WHERE campaign_id=? AND user_id=?',[active,c,target]);
   if(active)await write.run();
   else await db.batch([write,stmt('DELETE FROM campaign_presence WHERE campaign_id=? AND user_id=?',[c,target])]);
   return json({ok:true});
  }
  if(section==='music'){
   if(!target){if(method==='GET')return json({music:await all('SELECT s.*,u.name AS author_name FROM campaign_music s JOIN users u ON u.id=s.author_id WHERE s.campaign_id=? ORDER BY s.archived,s.featured DESC,s.updated_at DESC LIMIT 500',[c])});if(method==='POST'){const b=await boundedJson(request),link=musicUrl(b.url),tid=id('music'),t=now(),count=await one('SELECT count(*) AS n FROM campaign_music WHERE campaign_id=?',[c]);if(count.n>=500)fail(400,'music_limit');await run('INSERT INTO campaign_music (id,campaign_id,author_id,title,url,provider,scene,created_at,updated_at) VALUES (?,?,?,?,?,?,?,?,?)',[tid,c,uid,str(b.title,160,true),link.url,link.provider,str(b.scene??'',120),t,t]);return json({id:tid},201)}}
   if(target&&method==='PATCH'){const song=await one('SELECT * FROM campaign_music WHERE id=? AND campaign_id=?',[target,c]);if(!song)fail(404,'not_found');const b=await boundedJson(request);if(song.author_id!==uid&&m.role!=='dm')fail(403,'author_only');if(b.featured!==undefined)dm(m);const version=num(b.version,1,100000000),link=b.url===undefined?{url:song.url,provider:song.provider}:musicUrl(b.url),archived=b.archived===undefined?song.archived:num(b.archived,0,1),featured=archived?0:b.featured===undefined?song.featured:num(b.featured,0,1);const statements=[];if(featured)statements.push(stmt('UPDATE campaign_music SET featured=0 WHERE campaign_id=? AND id<>? AND EXISTS(SELECT 1 FROM campaign_music WHERE id=? AND version=?)',[c,target,target,version]));statements.push(stmt('UPDATE campaign_music SET title=?,url=?,provider=?,scene=?,featured=?,archived=?,version=version+1,updated_at=? WHERE id=? AND version=? RETURNING *',[b.title===undefined?song.title:str(b.title,160,true),link.url,link.provider,b.scene===undefined?song.scene:str(b.scene,120),featured,archived,now(),target,version]));const result=await db.batch(statements);if(!result.at(-1).results?.length)fail(409,'edit_conflict');return json({music:result.at(-1).results[0]})}
  }
  if(section==='topics'){
   if(!target){
    if(method==='GET'){const rows=await all('SELECT t.*,u.name AS author_name,(SELECT count(*) FROM replies p WHERE p.topic_id=t.id AND p.archived=0) AS reply_count FROM topics t JOIN users u ON u.id=t.author_id WHERE t.campaign_id=? ORDER BY t.pinned DESC,t.updated_at DESC LIMIT 2000',[c]);return json({topics:rows.filter(t=>canSee(t,uid,m.role)).map(rowTopic)})}
    if(method==='POST'){const b=await boundedJson(request),k=b.kind==='thread'?'thread':'note',v=visibility(b.visibility,k,m),body=str(b.body??'',50000),t=now(),tid=id('topic');if(v==='shared'&&m.role==='dm')await guardSpoilers(c,[b.title,body],b.confirm_spoilers);requirePrivateGuide(body,null,k,v,m);await run('INSERT INTO topics (id,campaign_id,author_id,kind,visibility,title,body,entry_refs,session,created_at,updated_at) VALUES (?,?,?,?,?,?,?,?,?,?,?)',[tid,c,uid,k,v,str(b.title,160,true),body,JSON.stringify(refs(body)),str(b.session??'',80),t,t]);return json({id:tid},201)}
   }
   const t=await topic(c,target,uid,m);
   if(parts[4]==='history'&&method==='GET')return json({revisions:await history('topic',t,uid,m)});
   if(parts[4]==='replies'&&method==='POST'){
    if(t.archived)fail(409,'topic_archived');const b=await boundedJson(request),body=str(b.body,20000,true),rid=id('reply'),ts=now();if(t.visibility==='shared'&&m.role==='dm')await guardSpoilers(c,[body],b.confirm_spoilers);await db.batch([stmt('INSERT INTO replies (id,topic_id,campaign_id,author_id,body,entry_refs,created_at,updated_at) VALUES (?,?,?,?,?,?,?,?)',[rid,t.id,c,uid,body,JSON.stringify(refs(body)),ts,ts]),stmt('UPDATE topics SET updated_at=? WHERE id=?',[ts,t.id])]);return json({id:rid},201);
   }
   if(parts[4]==='files')return upload(request,user,m,'topic',t);
   if(parts.length===4&&method==='GET'){const posts=await all('SELECT p.*,u.name AS author_name FROM replies p JOIN users u ON u.id=p.author_id WHERE p.topic_id=? ORDER BY p.created_at LIMIT 2000',[t.id]);const attachments=await all("SELECT * FROM files WHERE campaign_id=? AND (parent_type='topic' AND parent_id=? OR parent_type='reply' AND parent_id IN (SELECT id FROM replies WHERE topic_id=?))",[c,t.id,t.id]);return json({topic:{...rowTopic(t),can_edit:t.author_id===uid||(m.role==='dm'&&t.visibility!=='private')},replies:posts.map(p=>({...p,entry_refs:parse(p.entry_refs),can_edit:p.author_id===uid||m.role==='dm',files:attachments.filter(f=>f.parent_type==='reply'&&f.parent_id===p.id).map(fileMeta)})),files:attachments.filter(f=>f.parent_type==='topic').map(fileMeta)})}
   if(parts.length===4&&method==='PATCH'){editTopic(t,uid,m);const b=await boundedJson(request);const vis=b.visibility===undefined?t.visibility:visibility(b.visibility,t.kind,m);if(t.author_id!==uid&&vis!==t.visibility)fail(403,'author_only');const body=b.body===undefined?t.body:str(b.body,50000);requirePrivateGuide(body,t.body,t.kind,vis,m);if(vis==='shared'&&m.role==='dm')await guardSpoilers(c,[b.title??t.title,body],b.confirm_spoilers);if(b.pinned!==undefined)dm(m);const updated=await mutate('topics','topic',t,uid,b.version,{title:b.title===undefined?t.title:str(b.title,160,true),body,entry_refs:JSON.stringify(refs(body)),session:b.session===undefined?t.session:str(b.session,80),visibility:vis,pinned:b.pinned===undefined?t.pinned:num(b.pinned,0,1),archived:b.archived===undefined?t.archived:num(b.archived,0,1)},t.visibility,t.author_id);return json({topic:rowTopic(updated)})}
  }
  if(section==='replies'&&target){const p=await one('SELECT * FROM replies WHERE id=? AND campaign_id=?',[target,c]);if(!p)fail(404,'not_found');const t=await topic(c,p.topic_id,uid,m);if(parts[4]==='files')return upload(request,user,m,'reply',p);if(parts[4]==='history'&&method==='GET'){const records=await history('reply',{...p,author_id:p.author_id},uid,m);return json({revisions:records})}if(method==='PATCH'){if(p.author_id!==uid&&m.role!=='dm')fail(403,'author_only');const b=await boundedJson(request),body=b.body===undefined?p.body:str(b.body,20000,true);const updated=await mutate('replies','reply',p,uid,b.version,{body,entry_refs:JSON.stringify(refs(body)),archived:b.archived===undefined?p.archived:num(b.archived,0,1)},t.visibility,t.author_id);return json({reply:updated})}}
  if(section==='characters'){
   if(target==='from-library'&&method==='POST')return personal.toCampaign(request,c,uid);
   if(!target){
    if(method==='GET')return json({characters:(await all('SELECT c.*,u.name AS owner_name FROM characters c JOIN users u ON u.id=c.owner_id WHERE c.campaign_id=? ORDER BY c.archived,c.name',[c])).map(rowCharacter)});
    if(method==='POST'){
     const b=await boundedJson(request),cid=id('char'),t=now();
     const count=await one('SELECT count(*) AS n FROM characters WHERE campaign_id=?',[c]);
     if(count.n>=500)fail(400,'character_limit');
     await run('INSERT INTO characters (id,campaign_id,owner_id,name,sheet,created_at,updated_at) VALUES (?,?,?,?,?,?,?)',[cid,c,uid,str(b.name,100,true),JSON.stringify(campaignSheet(b.sheet)),t,t]);
     return json({id:cid},201);
    }
   }
   const ch=await character(c,target);
   if(parts[4]==='files')return upload(request,user,m,'character',ch);
   if(parts[4]==='history'&&method==='GET')return json({revisions:await history('character',ch,uid,m)});
   if(method==='GET')return json({character:{...rowCharacter(ch),can_edit:ch.owner_id===uid||m.role==='dm'},files:(await all("SELECT * FROM files WHERE campaign_id=? AND parent_type='character' AND parent_id=?",[c,ch.id])).map(fileMeta)});
   if(method==='PATCH'){editCharacter(ch,uid,m);const b=await boundedJson(request);let portrait=ch.portrait_id;if(b.portrait_id!==undefined){if(b.portrait_id!==null){const f=await one("SELECT id,content_type FROM files WHERE id=? AND campaign_id=? AND parent_type='character' AND parent_id=?",[b.portrait_id,c,ch.id]);if(!f||!f.content_type.startsWith('image/'))fail(400,'invalid_fields')}portrait=b.portrait_id}const updated=await mutate('characters','character',ch,uid,b.version,{name:b.name===undefined?ch.name:str(b.name,100,true),sheet:b.sheet===undefined?ch.sheet:JSON.stringify(campaignSheet(b.sheet)),portrait_id:portrait,archived:b.archived===undefined?ch.archived:num(b.archived,0,1)},'shared',ch.owner_id);return json({character:rowCharacter(updated)})}
  }
  if(section==='files'&&target&&method==='GET'){
   const f=await one('SELECT * FROM files WHERE id=? AND campaign_id=?',[target,c]);if(!f)fail(404,'not_found');
   if(f.parent_type==='session')await sessions.requireImageAccess(c,f,m.role);
   else await parent(c,f.parent_type,f.parent_id,uid,m);
   if(!bucket)fail(503,'files_unavailable');const object=await bucket.get(f.object_key);if(!object)fail(404,'not_found');return new Response(object.body,{headers:{'content-type':f.content_type,'content-length':String(f.size),'content-disposition':(f.content_type.startsWith('image/')?'inline':'attachment')+`; filename*=UTF-8''${encodeURIComponent(f.name)}`,'cache-control':'private, no-store','x-content-type-options':'nosniff','content-security-policy':"default-src 'none'; sandbox"}})
  }
  if(section==='entry-notes'&&target&&method==='GET'){if(!byId.has(target))fail(404,'not_found');const rows=await all('SELECT t.*,u.name AS author_name FROM topics t JOIN users u ON u.id=t.author_id WHERE t.campaign_id=? AND t.archived=0 AND (t.entry_refs LIKE ? OR EXISTS(SELECT 1 FROM replies r WHERE r.topic_id=t.id AND r.archived=0 AND r.entry_refs LIKE ?)) ORDER BY t.updated_at DESC LIMIT 100',[c,'%"'+target+'"%','%"'+target+'"%']);return json({topics:rows.filter(t=>canSee(t,uid,m.role)).map(rowTopic)})}
  if(section==='export-archive'&&method==='GET'){
   const data=await (await route(new Request(url.origin+'/api/campaigns/'+c+'/export'),user,authLinks)).json();
   async function* exported(){yield {name:'campaign.json',body:new TextEncoder().encode(JSON.stringify(data,null,2))};for(const f of data.files){if(!bucket)fail(503,'files_unavailable');const stored=await one('SELECT object_key FROM files WHERE id=? AND campaign_id=?',[f.id,c]);if(!stored)continue;const object=await bucket.get(stored.object_key);if(object)yield {name:'attachments/'+f.id+'-'+f.name.replace(/[\x00-\x1f/\\]/g,'_'),body:object.body}}}
   return new Response(campaignZip(exported()),{headers:{'content-type':'application/zip','content-disposition':'attachment; filename="kalvatar-campaign.zip"','cache-control':'private, no-store','x-content-type-options':'nosniff'}});
  }
  if(section==='export'&&method==='GET'){
   const ts=(await all('SELECT t.*,u.name AS author_name FROM topics t JOIN users u ON u.id=t.author_id WHERE t.campaign_id=?',[c])).filter(t=>canSee(t,uid,m.role)),topicIds=new Set(ts.map(t=>t.id));const replyRows=(await all('SELECT r.*,u.name AS author_name FROM replies r JOIN users u ON u.id=r.author_id WHERE r.campaign_id=?',[c])).filter(r=>topicIds.has(r.topic_id));const chars=(await all('SELECT c.*,u.name AS owner_name FROM characters c JOIN users u ON u.id=c.owner_id WHERE c.campaign_id=?',[c])).map(rowCharacter);const visibleEntities=new Set([...topicIds,...replyRows.map(r=>r.id),...chars.map(ch=>ch.id)]);const revisions=readableRevisions((await all('SELECT * FROM revisions WHERE campaign_id=?',[c])).filter(r=>visibleEntities.has(r.entity_id)),uid,m.role);const sessionViews=await sessions.snapshot(c,m.role);
   const sessionFiles=new Set(sessionViews.flatMap(view=>[...view.cards,...(view.draft?.cards??[])].map(card=>card.image_id).filter(Boolean)));
   const f=(await all('SELECT * FROM files WHERE campaign_id=?',[c])).filter(f=>
    f.parent_type==='session'?sessionFiles.has(f.id):f.parent_type==='character'||topicIds.has(f.parent_id)||replyRows.some(r=>r.id===f.parent_id)).map(fileMeta);
   return json({format:'kalvatar-campaign',version:1,exported_at:now(),campaign:{name:m.name,description:m.description,unlocked:parse(m.unlocked)},members:(await campaignMembers(c)).map(({name,role})=>({name,role})),topics:ts.map(rowTopic),replies:replyRows,characters:chars,adventure:await readAdventure(c,m.role),sessions:sessionViews,standing:await standing.snapshot(c),music:await all('SELECT s.*,u.name AS author_name FROM campaign_music s JOIN users u ON u.id=s.author_id WHERE s.campaign_id=?',[c]),revisions,files:f})
  }
  fail(404,'not_found');
 }
 // A campaign key may read the campaign and write drafts and DM-only notes. It never publishes, reveals,
 // invites, uploads or changes settings, and it sees no notes that players keep for themselves or send to the DM.
 async function keyRoute(request,url,parts,method,key){
  const [root,c,section,target,sub]=parts;
  if(root!=='campaigns'||c!==key.campaign_id)fail(403,'key_scope');
  const campaign=await one('SELECT * FROM campaigns WHERE id=?',[c]);
  if(!campaign)fail(404,'campaign_not_found');
  if(campaign.archived&&method!=='GET')fail(409,'campaign_archived');
  await run('UPDATE campaign_keys SET last_used_at=? WHERE id=?',[now(),key.id]);
  const m={...campaign,campaign_id:c,role:'dm'},uid=key.user_id;
  if(!section&&method==='GET')return json({campaign:{id:c,name:m.name,description:m.description,unlocked:parse(m.unlocked),readers:m.readers,spoiler_words:parse(m.spoiler_words),version:m.version,archived:m.archived,role:'key'}});
  if(section==='adventure'&&!target){
   if(method==='GET')return json(await readAdventure(c,'dm'));
   if(method==='PATCH'){const body=await boundedJson(request);if(body.publish!==false)fail(403,'key_cannot_publish');return saveAdventure(c,m,body)}
  }
  if(section==='sessions'&&sub!=='image'){
   if(method==='PATCH'){const b=await request.clone().json().catch(()=>({}));if(!['save','import','card-save','plan-save'].includes(b.action))fail(403,'key_cannot_publish')}
   if(['GET','POST','PATCH'].includes(method))return sessions.route(request,parts.slice(3),m,()=>fail(403,'key_scope'));
  }
  if(section==='topics'&&!sub){
   const readable=t=>t.visibility==='dm'||t.visibility==='shared';
   if(!target&&method==='GET')return json({topics:(await all('SELECT t.*,u.name AS author_name FROM topics t JOIN users u ON u.id=t.author_id WHERE t.campaign_id=? ORDER BY t.updated_at DESC LIMIT 2000',[c])).filter(readable).map(rowTopic)});
   if(!target&&method==='POST'){
    const b=await boundedJson(request);if(b.kind==='thread'||b.visibility!=='dm')fail(403,'key_dm_notes_only');
    const body=str(b.body??'',50000),t=now(),tid=id('topic');requirePrivateGuide(body,null,'note','dm',m);
    await run('INSERT INTO topics (id,campaign_id,author_id,kind,visibility,title,body,entry_refs,session,created_at,updated_at) VALUES (?,?,?,?,?,?,?,?,?,?,?)',[tid,c,uid,'note','dm',str(b.title,160,true),body,JSON.stringify(refs(body)),str(b.session??'',80),t,t]);
    return json({id:tid},201);
   }
   if(target){
    const t=await one('SELECT t.*,u.name AS author_name FROM topics t JOIN users u ON u.id=t.author_id WHERE t.id=? AND t.campaign_id=?',[target,c]);
    if(!t||!readable(t))fail(404,'topic_not_found');
    if(method==='GET')return json({topic:rowTopic(t)});
    if(method==='PATCH'){
     if(t.author_id!==uid||t.visibility!=='dm')fail(403,'author_only');
     const b=await boundedJson(request);if(b.visibility!==undefined&&b.visibility!=='dm')fail(403,'key_dm_notes_only');
     const body=b.body===undefined?t.body:str(b.body,50000);
     const updated=await mutate('topics','topic',t,uid,b.version,{title:b.title===undefined?t.title:str(b.title,160,true),body,entry_refs:JSON.stringify(refs(body)),session:b.session===undefined?t.session:str(b.session,80),archived:b.archived===undefined?t.archived:num(b.archived,0,1)},'dm',t.author_id);
     return json({topic:rowTopic(updated)});
    }
   }
  }
  fail(403,'key_scope');
 }
 async function upload(request,user,m,type,entity){
  if(request.method!=='POST')fail(405,'method_not_allowed');if(!bucket)fail(503,'files_unavailable');
  if(type==='session')dm(m);
  else await parent(m.campaign_id,type,entity.id,user.userId,m,true);
  const mime=request.headers.get('content-type')?.split(';')[0];if(!['image/jpeg','image/png','image/webp','application/pdf'].includes(mime))fail(400,'unsupported_file');if((type==='character'||type==='session')&&!mime.startsWith('image/'))fail(400,'unsupported_file');const max=mime==='application/pdf'?10*1024*1024:5*1024*1024;if(Number(request.headers.get('content-length'))>max)fail(413,'file_too_large');const bytes=await readLimited(request,max);if(bytes.byteLength>max||!verifyFile(bytes,mime))fail(400,'unsupported_file');const count=await one('SELECT count(*) AS n FROM files WHERE campaign_id=?',[m.campaign_id]);if(count.n>=1000)fail(400,'file_limit');const fid=id('file'),key=m.campaign_id+'/'+fid;let name;try{name=decodeURIComponent(request.headers.get('x-file-name')||'attachment')}catch{fail(400,'invalid_fields')}name=str(name.replace(/[\x00-\x1f/\\]/g,'_'),180,true);const created=now();await bucket.put(key,bytes,{httpMetadata:{contentType:mime}});try{await run('INSERT INTO files (id,campaign_id,owner_id,parent_type,parent_id,object_key,name,content_type,size,created_at) VALUES (?,?,?,?,?,?,?,?,?,?)',[fid,m.campaign_id,user.userId,type,entity.id,key,name,mime,bytes.byteLength,created])}catch(e){await bucket.delete(key);throw e}return json({file:{id:fid,name,content_type:mime,size:bytes.byteLength,created_at:created,url:'/api/campaigns/'+m.campaign_id+'/files/'+fid}},201);
 }
 return {async handle(request,user,authLinks={signIn:'/signin-with-chatgpt',signOut:'/signout-with-chatgpt'}){try{return await route(request,user,authLinks)}catch(e){if(e instanceof ApiError)return json({error:e.code,...e.details},e.status);console.error('Campaign API failure:',e.message);return json({error:'server_error'},500)}},canSee,refs};
}
