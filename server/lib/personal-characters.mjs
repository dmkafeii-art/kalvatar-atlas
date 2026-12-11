// Personal sheets are private to their owner, including from campaign DMs.
export function personalCharacters({db,bucket,one,all,run,stmt,sheet,campaignSheet,body,readLimited,verifyFile,fail,json,str,num,id,now,parse}){
 const row=c=>({...c,sheet:parse(c.sheet,{})});
 const get=async(cid,uid)=>{const c=await one('SELECT * FROM personal_characters WHERE id=? AND owner_id=?',[cid,uid]);if(!c)fail(404,'character_not_found');return c};
 const meta=f=>({id:f.id,name:f.name,content_type:f.content_type,size:f.size,created_at:f.created_at,url:'/api/my-characters/'+f.character_id+'/files/'+f.id});
 async function create(uid,name,value,portraitSource){
  const count=await one('SELECT count(*) AS n FROM personal_characters WHERE owner_id=?',[uid]);if(count.n>=200)fail(400,'character_limit');
  const cid=id('personal'),t=now(),clean=sheet(value),statements=[stmt('INSERT INTO personal_characters (id,owner_id,name,sheet,created_at,updated_at) VALUES (?,?,?,?,?,?)',[cid,uid,str(name,100,true),JSON.stringify(clean),t,t])];let key;
  if(portraitSource){if(!bucket)fail(503,'files_unavailable');const source=await bucket.get(portraitSource.object_key);if(source){const fid=id('portrait');key='personal/'+uid+'/'+fid;await bucket.put(key,source.body,{httpMetadata:{contentType:portraitSource.content_type}});statements.push(stmt('INSERT INTO personal_character_files (id,character_id,owner_id,object_key,name,content_type,size,created_at) VALUES (?,?,?,?,?,?,?,?)',[fid,cid,uid,key,portraitSource.name,portraitSource.content_type,portraitSource.size,t]),stmt('UPDATE personal_characters SET portrait_id=? WHERE id=?',[fid,cid]))}}
  try{await db.batch(statements)}catch(e){if(key)await bucket.delete(key);throw e}return {id:cid};
 }
 async function route(request,parts,uid){
  if(parts[0]!=='my-characters')return null;
  const target=parts[1],method=request.method;
  if(!target){if(method==='GET')return json({characters:(await all('SELECT * FROM personal_characters WHERE owner_id=? ORDER BY archived,updated_at DESC',[uid])).map(row)});if(method==='POST'){const b=await body(request);return json(await create(uid,b.name,b.sheet),201)}fail(405,'method_not_allowed')}
  if(target==='from-campaign'&&method==='POST'){
   const b=await body(request);
   const ch=await one(`SELECT ch.* FROM characters ch WHERE ch.id=? AND ch.campaign_id=? AND ch.owner_id=?
    AND (EXISTS(SELECT 1 FROM members m WHERE m.campaign_id=ch.campaign_id AND m.user_id=? AND m.active=1)
      OR EXISTS(SELECT 1 FROM campaign_dm d WHERE d.slot=1 AND d.user_id=?))`,
    [str(b.character_id,100,true),str(b.campaign_id,100,true),uid,uid,uid]);
   if(!ch)fail(404,'character_not_found');
   const portrait=ch.portrait_id?await one("SELECT * FROM files WHERE id=? AND campaign_id=? AND parent_type='character' AND parent_id=?",[ch.portrait_id,ch.campaign_id,ch.id]):null;return json(await create(uid,ch.name,parse(ch.sheet,{}),portrait),201);
  }
  const ch=await get(target,uid);
  if(parts[2]==='history'&&method==='GET')return json({revisions:(await all('SELECT version,snapshot,created_at FROM personal_character_revisions WHERE character_id=? AND owner_id=? ORDER BY version DESC LIMIT 100',[target,uid])).map(r=>({...r,snapshot:parse(r.snapshot,{})}))});
  if(parts[2]==='files'){
   if(method==='GET'&&parts[3]){const f=await one('SELECT * FROM personal_character_files WHERE id=? AND character_id=? AND owner_id=?',[parts[3],target,uid]);if(!f)fail(404,'not_found');if(!bucket)fail(503,'files_unavailable');const stored=await bucket.get(f.object_key);if(!stored)fail(404,'not_found');return new Response(stored.body,{headers:{'content-type':f.content_type,'content-length':String(f.size),'cache-control':'private, no-store','x-content-type-options':'nosniff','content-security-policy':"default-src 'none'; sandbox"}})}
   if(method!=='POST'||parts.length!==3)fail(405,'method_not_allowed');if(!bucket)fail(503,'files_unavailable');const mime=request.headers.get('content-type')?.split(';')[0];if(!['image/png','image/jpeg','image/webp'].includes(mime))fail(400,'unsupported_file');const bytes=await readLimited(request,5*1024*1024);if(!verifyFile(bytes,mime))fail(400,'unsupported_file');const count=await one('SELECT count(*) AS n FROM personal_character_files WHERE owner_id=?',[uid]);if(count.n>=500)fail(400,'file_limit');let name;try{name=decodeURIComponent(request.headers.get('x-file-name')||'portrait')}catch{fail(400,'invalid_fields')}name=str(name.replace(/[\x00-\x1f/\\]/g,'_'),180,true);const fid=id('portrait'),key='personal/'+uid+'/'+fid,t=now();await bucket.put(key,bytes,{httpMetadata:{contentType:mime}});try{await run('INSERT INTO personal_character_files (id,character_id,owner_id,object_key,name,content_type,size,created_at) VALUES (?,?,?,?,?,?,?,?)',[fid,target,uid,key,name,mime,bytes.byteLength,t])}catch(e){await bucket.delete(key);throw e}return json({file:meta({id:fid,character_id:target,name,content_type:mime,size:bytes.byteLength,created_at:t})},201);
  }
  if(parts.length!==2)fail(404,'not_found');
  if(method==='GET')return json({character:{...row(ch),can_edit:true},files:(await all('SELECT * FROM personal_character_files WHERE character_id=? AND owner_id=?',[target,uid])).map(meta)});
  if(method==='PATCH'){
   const b=await body(request),version=num(b.version,1,100000000);let portrait=ch.portrait_id;if(b.portrait_id!==undefined){portrait=b.portrait_id;if(portrait!==null&&!await one('SELECT id FROM personal_character_files WHERE id=? AND character_id=? AND owner_id=?',[portrait,target,uid]))fail(400,'invalid_fields')}
   const name=b.name===undefined?ch.name:str(b.name,100,true),value=b.sheet===undefined?ch.sheet:JSON.stringify(sheet(b.sheet)),archived=b.archived===undefined?ch.archived:num(b.archived,0,1),t=now();
   const result=await db.batch([stmt('INSERT OR IGNORE INTO personal_character_revisions (id,character_id,owner_id,version,snapshot,created_at) SELECT ?,id,owner_id,version,?,? FROM personal_characters WHERE id=? AND owner_id=? AND version=?',[id('prev'),JSON.stringify(ch),t,target,uid,version]),stmt('UPDATE personal_characters SET name=?,sheet=?,portrait_id=?,archived=?,version=version+1,updated_at=? WHERE id=? AND owner_id=? AND version=? RETURNING *',[name,value,portrait,archived,t,target,uid,version])]);if(!result[1].results?.length)fail(409,'edit_conflict');return json({character:row(result[1].results[0])});
  }
  fail(405,'method_not_allowed');
 }
 async function toCampaign(request,c,uid){
  const b=await body(request),personal=await get(str(b.personal_id,100,true),uid);if(personal.archived)fail(400,'character_archived');
  const existing=await one('SELECT id FROM characters WHERE campaign_id=? AND owner_id=? AND source_personal_id=?',[c,uid,personal.id]);if(existing)return json({id:existing.id,existing:true});
  const count=await one('SELECT count(*) AS n FROM characters WHERE campaign_id=?',[c]);if(count.n>=500)fail(400,'character_limit');
  const cid=id('char'),t=now(),statements=[stmt('INSERT INTO characters (id,campaign_id,owner_id,name,sheet,source_personal_id,created_at,updated_at) VALUES (?,?,?,?,?,?,?,?)',[cid,c,uid,personal.name,JSON.stringify(campaignSheet(parse(personal.sheet,{}))),personal.id,t,t])];let key;
  if(personal.portrait_id){const f=await one('SELECT * FROM personal_character_files WHERE id=? AND character_id=? AND owner_id=?',[personal.portrait_id,personal.id,uid]);if(f){if(!bucket)fail(503,'files_unavailable');const object=await bucket.get(f.object_key);if(object){const fid=id('file');key=c+'/'+fid;await bucket.put(key,object.body,{httpMetadata:{contentType:f.content_type}});statements.push(stmt("INSERT INTO files (id,campaign_id,owner_id,parent_type,parent_id,object_key,name,content_type,size,created_at) VALUES (?,?,?,'character',?,?,?,?,?,?)",[fid,c,uid,cid,key,f.name,f.content_type,f.size,t]),stmt('UPDATE characters SET portrait_id=? WHERE id=?',[fid,cid]))}}}
  try{await db.batch(statements)}catch(e){if(key)await bucket.delete(key);const prior=await one('SELECT id FROM characters WHERE campaign_id=? AND owner_id=? AND source_personal_id=?',[c,uid,personal.id]);if(prior)return json({id:prior.id,existing:true});throw e}return json({id:cid,existing:false},201);
 }
 return {route,toCampaign};
}
