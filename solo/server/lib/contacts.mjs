// Private, bounded personal connections. Never write player-provided data to Atlas or canon.
// A contact is registered by the save owner and is only materialized through an in-world search.
import { npcPersonality } from './npc-personalities.mjs';
export const CONTACT_LIMIT=6;
export const CONTACT_KINDS=Object.freeze(['friend','family','mentor','rival','partner','other']);
const types={friend:{en:'Friend',es:'Amistad'},family:{en:'Family',es:'Familiar'},mentor:{en:'Mentor',es:'Mentor'},rival:{en:'Rival',es:'Rival'},partner:{en:'Romantic connection',es:'Vínculo romántico'},other:{en:'Personal connection',es:'Vínculo personal'}};
const pair=s=>({en:s,es:s});
const fold=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
const title=(v,lang)=>typeof v==='string'?v:v?.[lang]||v?.en||'';
const clean=(x,max,required=false)=>{if(typeof x!=='string'||x.length>max||required&&!x.trim()||/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(x))throw new TypeError('Invalid contact field');return x.trim()};
const validId=id=>/^local:contact:[1-6]$/.test(id);
const rosterEntries=new Set(['emma-lindholm','andy-lodge-clerk','avalan-grant','lucy-grant','brag']);
export function validateContacts(state,world){
 const entries=state.personalContacts;
 if(entries==null)return;
 if(!Array.isArray(entries)||entries.length>CONTACT_LIMIT)throw new TypeError('Invalid connections');
 const seen=new Set(),names=new Set();
 for(const c of entries){
  if(!c||!validId(c.id)||seen.has(c.id)||names.has(fold(c.name))||!CONTACT_KINDS.includes(c.kind))throw new TypeError('Invalid connection identity');
  seen.add(c.id);names.add(fold(c.name));clean(c.name,60,true);clean(c.role,100);clean(c.notes,800,true);clean(c.lead,300);
  if(c.atlasId!=null&&(typeof c.atlasId!=='string'||(!/^[a-z0-9-]+$/.test(c.atlasId)||(world.entry(c.atlasId)&&world.entry(c.atlasId).category!=='folk'))||rosterEntries.has(c.atlasId)))throw new TypeError('Invalid connection reference');
  if(!world.isPlace(c.placeId)||!['unsearched','lead','met'].includes(c.stage)||c.siteId!=null&&!world.siteOf(c.placeId,c.siteId)||c.stage==='unsearched'&&c.siteId!==null)throw new TypeError('Invalid connection whereabouts');
  const npc=state.npcs[c.id];
  if(c.stage==='met'&&(!npc?.saveLocal||!npc.met||npc.entry!==null||npc.placeId!==c.placeId||npc.siteId!==c.siteId||npc.name.en!==c.name)||c.stage!=='met'&&npc)throw new TypeError('Invalid connection encounter');
 }
}
const roleFor=c=>c.role?pair(c.role):types[c.kind];
export function editContact(state,world,input){
 if(!input||typeof input!=='object'||Array.isArray(input))throw new TypeError('Invalid contact');
 const list=state.personalContacts??(state.personalContacts=[]);
 const existing=input.id==null?null:list.find(c=>c.id===input.id);
 if(input.id!=null&&!existing)throw new TypeError('Unknown contact');
 const name=clean(input.name,60,true),role=clean(input.role??'',100),notes=clean(input.notes,800,true),lead=clean(input.lead??'',300),kind=input.kind;
 if(!CONTACT_KINDS.includes(kind))throw new TypeError('Invalid relationship');
 if(existing){
  if(name!==existing.name||kind!==existing.kind)throw new TypeError('Contact identity is fixed');
  Object.assign(existing,{role,notes,lead});
  if(state.npcs[existing.id])state.npcs[existing.id].role=roleFor(existing);
  return validateContacts(state,world);
 }
 const refuse=code=>{throw Object.assign(new TypeError('Contact refused: '+code),{code})};
 if(list.some(c=>fold(c.name)===fold(name)))refuse('contact_exists');
 if(Object.values(state.npcs).some(n=>fold(n.name?.en)===fold(name)||fold(n.name?.es)===fold(name)))refuse('contact_known');
 if(list.length>=CONTACT_LIMIT)refuse('contact_full');
 // Exact public title match is context only, not permission to replace an Atlas roster person.
 const matches=[...world.entries.values()].filter(e=>e.category==='folk'&&(fold(title(e.title,'en'))===fold(name)||fold(title(e.title,'es'))===fold(name)||[...(e.aliases?.en||[]),...(e.aliases?.es||[])].some(a=>fold(a)===fold(name))));
 if(matches.some(e=>rosterEntries.has(e.id))||matches.length>1)refuse('contact_atlas');
 const id='local:contact:'+Array.from({length:CONTACT_LIMIT},(_,i)=>i+1).find(i=>!list.some(c=>c.id==='local:contact:'+i));
 list.push({id,name,role,notes,lead,kind,atlasId:matches[0]?.id||null,placeId:state.location.placeId,siteId:null,stage:'unsearched'});
 validateContacts(state,world);
}
// Where to look for them first: the district their own notes name, then the one the Atlas ties them to. A contact of the
// Lower Harbor is not found on the far side of town.
// The Commons' own harbor is on the chart as a venue, and open to everybody.
const districts=(world,placeId)=>(world.place(placeId)?.sites||[]).filter(s=>s.kind!=='venue'||s.id==='commons-harbor');
export function likelyDistrict(world,c){
 const flat=v=>' '+fold(v).replace(/[^\p{L}\p{N}]+/gu,' ')+' ',names=s=>[s.name?.en||s.label?.en,s.name?.es||s.label?.es].filter(Boolean).flatMap(n=>n.split('·')).map(n=>flat(n).trim().replace(/^(?:the|el|la|los|las) /u,'')).filter(n=>n.length>=5);
 const e=c.atlasId?world.entry(c.atlasId):null,related=(e?.related||[]).map(id=>world.entry(id)?.title).filter(Boolean).flatMap(t=>[t.en,t.es]);
 const texts=[flat([c.lead,c.notes].join(' . ')),e?flat([...related,...(e.facts||[]).flatMap(f=>[f.value?.en,f.value?.es]),e.summary?.en,e.summary?.es].join(' . ')):''];
 for(const text of texts){const hit=districts(world,c.placeId).filter(s=>names(s).some(n=>text.includes(' '+n+' ')));if(hit.length===1)return hit[0].id;if(hit.length)return hit.map(s=>({id:s.id,at:Math.min(...names(s).map(n=>text.indexOf(' '+n+' ')).filter(i=>i>=0))})).sort((a,b)=>a.at-b.at)[0].id;}
 return null;
}
export function contactsHere(state,world,maxNpcs=200){
 if(state.status!=='active')return [];
 const loc=state.location;
 return (state.personalContacts||[]).filter(c=>c.placeId===loc.placeId&&c.stage!=='met'&&(c.stage==='unsearched'||c.siteId===loc.siteId)&&Object.keys(state.npcs).length<maxNpcs).map(c=>{
  const first=c.stage==='unsearched';
  // Use a real district (not a restricted venue); no teleportation, forced payment or invented geography.
  const siteId=first?likelyDistrict(world,c)??(world.place(c.placeId)?.sites||[]).find(s=>s.kind!=='venue'&&s.id!==loc.siteId)?.id??loc.siteId:c.siteId;
  const area=siteId?world.siteOf(c.placeId,siteId):world.entry(c.placeId);
  const areaName=siteId?(area?.name||area?.label):area?.title;
  const en=first?'Ask around for '+c.name:'Follow the lead for '+c.name,es=first?'Pregunta por '+c.name:'Sigue la pista de '+c.name;
  const outcome=first?{en:'Your inquiries yield a lead: look for '+c.name+' in '+title(areaName,'en')+'. You have not met this person yet.',es:'Tus preguntas dan una pista: busca a '+c.name+' en '+title(areaName,'es')+'. Todavía no te has encontrado con esta persona.'}:{en:'You find '+c.name+' here and recognize a person you already know. This is a reunion, not a first introduction. What happens next is up to the two of you.',es:'Encuentras aquí a '+c.name+' y reconoces a alguien que ya conoces. Es un reencuentro, no una presentación. Lo que sucede después depende de ustedes.'};
  return {id:'search:'+c.id,kind:'contact',contactId:c.id,contactSite:siteId,minutes:15,label:{en,es},keywords:[c.name],outcome:{text:outcome,effects:[]}};
 });
}
// A confirmed continuity repair is not a search or a new relationship.
export function restoreContactHere(state,world,id){
 const c=(state.personalContacts||[]).find(x=>x.id===id);
 if(!c||c.placeId!==state.location.placeId)throw new TypeError('Contact is not in this town');
 const old=state.npcs[id];
 if(old&&(!old.saveLocal||old.status!=='present'||old.companionSeparated||(state.history.sceneApart||[]).includes(id)))throw new TypeError('Contact cannot be restored');
 c.stage='met';c.siteId=state.location.siteId??null;
 if(old){old.met=true;old.siteId=c.siteId;}
 else state.npcs[id]={id,entry:null,saveLocal:true,name:pair(c.name),role:roleFor(c),placeId:c.placeId,siteId:c.siteId,status:'present',met:true,relationship:{trust:0,respect:0,affection:0,grievances:[]},memory:[]};
 validateContacts(state,world);
 return state.npcs[id];
}
export function advanceContact(state,action){
 if(action?.kind!=='contact')return null;
 const c=state.personalContacts.find(x=>x.id===action.contactId);
 if(c.stage==='unsearched'){c.stage='lead';c.siteId=action.contactSite;return null}
 if(c.stage!=='lead'||c.siteId!==state.location.siteId||c.placeId!==state.location.placeId||state.npcs[c.id])throw new TypeError('Invalid contact encounter');
 c.stage='met';
 state.npcs[c.id]={id:c.id,entry:null,saveLocal:true,name:pair(c.name),role:roleFor(c),placeId:c.placeId,siteId:c.siteId,status:'present',met:true,relationship:{trust:0,respect:0,affection:0,grievances:[]},memory:[]};
 return c.id;
}
// Conservative exact natural-language requests, never a question that might imply movement or payment.
export function directContactSearch(text,offered){
 const t=fold(text).replace(/[.!?]+$/,'').trim();
 const prefix=/^(?:(?:i )?(?:look for|search for|ask around for)|(?:yo )?(?:busco a|pregunto por|quiero buscar a))\s+(.+)$/u.exec(t);
 if(!prefix)return null;
 return offered.find(a=>a.kind==='contact'&&a.available&&fold(a.keywords?.[0])===prefix[1])||null;
}
export function contactContext(state,action,focus=null,world=null){
 const text=fold(action?.text);
 const list=state.personalContacts||[], c=list.find(c=>action?.choiceId==='search:'+c.id||action?.choiceId==='talk:'+c.id||text&&(' '+text.replace(/[^\p{L}\p{N} ]/gu,' ')+' ').includes(' '+fold(c.name)+' '))||list.find(c=>focus===c.id);
 return c?{id:c.id,name:c.name,kind:c.kind,role:c.role,notes:c.notes,lead:c.lead,stage:c.stage,atlasId:c.atlasId,...(world?{lastKnownTown:title(world.entry(c.placeId)?.title,state.language),leadDistrict:c.stage==='lead'&&c.siteId?title(world.siteOf(c.placeId,c.siteId)?.name||world.siteOf(c.placeId,c.siteId)?.label,state.language):null}:{})}:null;
}
export function contactPortrayal(state,npcId){
 const c=(state.personalContacts||[]).find(x=>x.id===npcId&&x.stage==='met');
 if(!c)return null;
 const approved=npcPersonality(c.atlasId,state.language);
 return {saveLocal:true,personalConnection:true,kind:c.kind,portrayal:approved||c.notes.slice(0,320),...(approved?{contactNotes:c.notes.slice(0,320)}:{}),...(c.atlasId?{atlasRef:c.atlasId}:{})};
}
// Preserve owner-authored registrations and edits on rewind, but rewind the actual encounter.
export function restoreContacts(target,current){
 if(!current.personalContacts)return;
 const previous=new Map((target.personalContacts||[]).map(c=>[c.id,c]));
 target.personalContacts=current.personalContacts.map(c=>{
  const old=previous.get(c.id),next={...c,stage:old?.stage||'unsearched',placeId:old?.placeId||c.placeId,siteId:old?.siteId??null};
  if(next.stage==='met'&&target.npcs[c.id])target.npcs[c.id].role=roleFor(next);
  return next;
 });
}

