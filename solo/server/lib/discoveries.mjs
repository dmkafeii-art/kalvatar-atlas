// Approved public local lore and private owner review. No transcript, account, save ID,
// player character, personal contact or relationship is ever copied. Reuse the existing
// private settings table with a disjoint namespace: no D1 migration or deployment race.
import { sha256Hex } from './rng.mjs';
import { canonIdentity, foldNpcName } from './npc-names.mjs';

const PREFIX='atlas.discovery:', LIMIT=50;
const key=id=>PREFIX+id;
const pair=(en='',es='')=>({en,es});
const fields={name:100,description:500,keeper:120,owner:200,staff:300,specialty:240,quote:300};
const clean=(v,n)=>typeof v==='string'?v.replace(/[\u0000-\u001f\u007f]/g,' ').trim().slice(0,n):'';
const bilingual=(v,n)=>pair(clean(v?.en,n),clean(v?.es,n));
const placePattern=/^[a-z0-9-]{1,100}$/;
const idPattern=/^[a-f0-9]{32}$/;
const visible=r=>({id:r.id,kind:r.kind,placeId:r.placeId,siteId:r.siteId,role:r.role,...Object.fromEntries(Object.keys(fields).map(f=>[f,r[f]]))});
const parse=r=>{try{return JSON.parse(r.value)}catch{return null}};
const list=(db,sql,...args)=>db.prepare(sql).bind(...args).all().then(x=>(x.results||[]).map(parse).filter(Boolean));
const scope="key>=? AND key<?";
const args=[PREFIX,PREFIX+'~'];
export async function publicDiscoveries(db,placeId,offset=0){
 if(!placePattern.test(placeId||''))return [];
 const rows=await list(db,"SELECT value FROM solo_settings WHERE "+scope+" AND json_extract(value,'$.status')='published' AND json_extract(value,'$.placeId')=? ORDER BY key LIMIT ? OFFSET ?",...args,placeId,LIMIT,offset);
 return rows.map(visible);
}
export async function reviewDiscoveries(db,status='draft',offset=0){
 if(!['draft','published','rejected'].includes(status))return [];
 return list(db,"SELECT value FROM solo_settings WHERE "+scope+" AND json_extract(value,'$.status')=? ORDER BY json_extract(value,'$.updatedAt') DESC,key LIMIT ? OFFSET ?",...args,status,LIMIT,offset);
}
function samePerson(a,b){return foldNpcName(a)===foldNpcName(b)}
function privateScene(s){return s.lodging?.inside||(s.personalPlaces||[]).some(p=>p.inside)}
// Only owner playtest is harvested. Public scene, actual engine NPCs, no inferred owner,
// written transcript, or generated shop name. A shopkeeper's identity anchors its draft.
export async function captureDiscoveries(db,world,state,now){
 if(state.status!=='active'||privateScene(state))return 0;
 const loc=state.location, contacts=(state.personalContacts||[]).map(c=>c.name);
 if(!world.isPlace(loc.placeId))return 0;
 const eligible=Object.values(state.npcs||{}).filter(n=>n.saveLocal&&!n.entry&&!n.unnamed&&n.met&&n.status==='present'&&n.placeId===loc.placeId&&(n.siteId??null)===(loc.siteId??null)&&n.name?.en&&n.name?.es&&!canonIdentity(world,n.name.en)&&!canonIdentity(world,n.name.es)&&!samePerson(n.name.en,state.character?.name)&&!contacts.some(c=>samePerson(c?.en||c,n.name.en)||samePerson(c?.es||c,n.name.es)));
 const candidates=eligible.filter(n=>n.shopKind?n.id===(n.shopKind==='inn'?state.history.publicInn:state.history.clothingShop):!state.history.publicInn&&!state.history.clothingShop&&!state.history.armory&&n.id.startsWith('local:scene:')).slice(0,8);
 let n=0;
 for(const person of candidates){
  const kind=person.shopKind||'npc', who=bilingual(person.name,120);
  if(!['inn','clothing','npc'].includes(kind)||!who.en||!who.es)continue;
  const id=(await sha256Hex([kind,loc.placeId,kind==='npc'?'':loc.siteId||'',foldNpcName(who.en)].join('|'))).slice(0,32);
  const role=bilingual(person.role,120),venueType=kind==='inn'?pair('Inn / tavern','Posada / taberna'):pair('Clothing shop','Tienda de ropa');
  const r={id,kind,placeId:loc.placeId,siteId:loc.siteId??null,status:'draft',revision:1,updatedAt:now,role,
   ...Object.fromEntries(Object.keys(fields).map(f=>[f,pair()])),
   // A descriptive working heading, not an invented official business name.
   ...(kind==='npc'?{name:who,description:pair(role.en||'A local person.',role.es||'Una persona local.')}:{keeper:who,name:pair(clean(venueType.en+' — '+who.en,100),clean(venueType.es+' — '+who.es,100)),description:pair(venueType.en+' with '+who.en+' attending the premises.',venueType.es+' atendida por '+who.es+'.')})};
  // Never allow repeat encounters or Retcon to overwrite an edited/rejected/published record.
  const res=await db.prepare("INSERT INTO solo_settings(key,value) SELECT ?,? WHERE (SELECT count(*) FROM solo_settings WHERE "+scope+" AND json_extract(value,'$.status')='draft')<1000 ON CONFLICT(key) DO NOTHING").bind(key(id),JSON.stringify(r),...args).run();
  n+=res.meta.changes||0;
 }
 return n;
}
export async function changeDiscovery(db,world,body,now){
 if(!idPattern.test(body?.id||'')||!Number.isInteger(body.revision)||!['save','publish','reject'].includes(body.action))return {error:'invalid_discovery',status:422};
 const row=await db.prepare('SELECT value FROM solo_settings WHERE key=?').bind(key(body.id)).first(),r=row&&parse(row);
 if(!r)return {error:'not_found',status:404};
 if(r.revision!==body.revision)return {error:'stale_discovery',status:409};
 const next={...r,revision:r.revision+1,updatedAt:now};
 if(body.action!=='reject'){
  for(const [f,max] of Object.entries(fields))if(f!=='keeper'&&Object.hasOwn(body.fields||{},f))next[f]=bilingual(body.fields[f],max);
 }
 next.status=body.action==='reject'?'rejected':body.action==='publish'?'published':r.status==='rejected'?'draft':r.status;
 if(next.status==='published'){
  if(!next.name.en||!next.name.es||!next.description.en||!next.description.es||!world.isPlace(next.placeId)||next.siteId&&!world.siteOf(next.placeId,next.siteId))return {error:'discovery_requires_bilingual_name_description',status:422};
  // No collision with an existing canonical entry or identity. The keeper is
  // fixed to the encountered person; owner/clerks are editorial notes only.
  const names=[next.name.en,next.name.es].map(foldNpcName);
  next.nameKeys=names;
  if([...world.entries.values()].some(e=>[e.title?.en,e.title?.es,...(Array.isArray(e.aliases)?e.aliases:[...(e.aliases?.en||[]),...(e.aliases?.es||[])])].some(x=>names.includes(foldNpcName(x))))||next.kind==='npc'&&names.some(x=>canonIdentity(world,x)))return {error:'discovery_canon_conflict',status:409};
  if(next.kind!=='npc'&&(!next.keeper.en||!next.keeper.es))return {error:'invalid_discovery',status:422};
  const existing=await list(db,"SELECT value FROM solo_settings WHERE "+scope+" AND json_extract(value,'$.status')='published' AND json_extract(value,'$.placeId')=?",...args,next.placeId);
  if(existing.some(x=>x.id!==next.id&&[x.name.en,x.name.es].some(v=>names.includes(foldNpcName(v)))))return {error:'discovery_name_conflict',status:409};
  if(existing.length>=LIMIT&&r.status!=='published')return {error:'discovery_city_full',status:409};
 }
 // Optimistic write: stale reviewer tabs cannot overwrite any edit.
 const result=next.status==='published'?await db.prepare("UPDATE solo_settings SET value=? WHERE key=? AND value=? AND NOT EXISTS (SELECT 1 FROM solo_settings AS other WHERE other.key>=? AND other.key<? AND other.key<>? AND json_extract(other.value,'$.status')='published' AND json_extract(other.value,'$.placeId')=? AND (json_extract(other.value,'$.nameKeys[0]') IN (?,?) OR json_extract(other.value,'$.nameKeys[1]') IN (?,?)))").bind(JSON.stringify(next),key(r.id),row.value,...args,key(r.id),next.placeId,...next.nameKeys,...next.nameKeys).run():await db.prepare('UPDATE solo_settings SET value=? WHERE key=? AND value=?').bind(JSON.stringify(next),key(r.id),row.value).run();
 return result.meta.changes===1?{record:next}:{error:'stale_discovery',status:409};
}
