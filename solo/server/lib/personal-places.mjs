// Owner-confirmed, save-local access. These are not Atlas places or purchases.
export const PLACE_LIMIT=6;
const kinds=['home','room','refuge','other'];
const fold=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
const clean=(value,max)=>{if(typeof value!=='string'||!value.trim()||value.length>max||/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(value))throw new TypeError('Invalid location text');return value.replace(/\s+/g,' ').trim()};
export const activePersonalPlace=s=>(s.personalPlaces||[]).find(p=>p.inside)||null;
export const privateInterior=s=>activePersonalPlace(s)||(s.lodging?.inside&&s.time.elapsedMinutes<s.lodging.expiresAt?s.lodging:null);
export function placeSites(world,placeId){
 const sites=(world.place(placeId)?.sites||[]).filter(s=>s.kind!=='venue');
 return sites.map(s=>({id:s.id,name:s.name||s.label}));
}
export function validatePersonalPlaces(state,world){
 const list=state.personalPlaces;if(list==null)return;
 if(!Array.isArray(list)||list.length>PLACE_LIMIT)throw new TypeError('Invalid locations');
 const names=new Set(),ids=new Set();let inside=Number(Boolean(state.lodging?.inside));
 for(const p of list){
  if(!p||!/^local:place:[1-6]$/.test(p.id)||ids.has(p.id)||names.has(fold(p.name))||!kinds.includes(p.kind)||!world.isPlace(p.placeId))throw new TypeError('Invalid location identity');
  clean(p.name,60);clean(p.terms,300);
  const sites=placeSites(world,p.placeId);
  if(sites.length?!sites.some(s=>s.id===p.siteId):p.siteId!==null)throw new TypeError('Invalid location district');
  if(typeof p.inside!=='boolean'||typeof p.guestsAllowed!=='boolean')throw new TypeError('Invalid location access');
  if(p.inside&&(++inside>1||state.location.placeId!==p.placeId||state.location.siteId!==p.siteId))throw new TypeError('Invalid interior');
  for(const [id,isGuest] of [[p.guestId,true],[p.invitedId,false]]){
   if(id==null)continue;
   const n=state.npcs[id];
   if(!p.guestsAllowed||!n?.met||!n.saveLocal||!['present','companion'].includes(n.status)||p.inside!==isGuest||n.placeId!==state.location.placeId||n.siteId!==state.location.siteId||n.status==='companion'&&!state.party.companions.includes(id))throw new TypeError('Invalid location guest');
  }
  ids.add(p.id);names.add(fold(p.name));
 }
}
export function editPersonalPlace(state,world,input){
 if(!input||typeof input!=='object'||Array.isArray(input)||Object.keys(input).some(k=>!['id','name','kind','siteId','terms','guestsAllowed','confirmed'].includes(k))||input.confirmed!==true||typeof input.guestsAllowed!=='boolean'||!kinds.includes(input.kind))throw new TypeError('Confirm established access');
 const list=state.personalPlaces??(state.personalPlaces=[]),existing=input.id==null?null:list.find(p=>p.id===input.id);
 if(input.id!=null&&!existing||existing?.inside)throw new TypeError('Unknown or occupied location');
 const name=clean(input.name,60),terms=clean(input.terms,300),placeId=existing?.placeId||state.location.placeId,siteId=input.siteId??null;
 if(placeId!==state.location.placeId||list.some(p=>p!==existing&&fold(p.name)===fold(name))||!existing&&list.length>=PLACE_LIMIT)throw new TypeError('Duplicate, distant or too many locations');
 const data={name,kind:input.kind,placeId,siteId,terms,guestsAllowed:input.guestsAllowed,inside:false,guestId:null,invitedId:null};
 if(existing)Object.assign(existing,data);else list.push({id:'local:place:'+Array.from({length:PLACE_LIMIT},(_,i)=>i+1).find(i=>!list.some(p=>p.id==='local:place:'+i)),...data});
 validatePersonalPlaces(state,world);
}
export function clearPrivateGuest(s,id){
 for(const p of [s.lodging,...(s.personalPlaces||[])].filter(Boolean)){if(p.guestId===id)p.guestId=null;if(p.invitedId===id)p.invitedId=null;}
}
// Owner registrations survive checkpoint restoration; occupancy rewinds, never teleports.
export function restorePersonalPlaces(target,current){
 if(!current.personalPlaces)return;
 const old=new Map((target.personalPlaces||[]).map(p=>[p.id,p]));
 target.personalPlaces=current.personalPlaces.map(p=>{
  const previous=old.get(p.id),same=previous&&previous.placeId===p.placeId&&previous.siteId===p.siteId;
  const inside=Boolean(same&&previous.inside&&!target.lodging?.inside&&target.location.placeId===p.placeId&&target.location.siteId===p.siteId);
  const guest=inside&&p.guestsAllowed?target.npcs[previous.guestId]:null;
  return {...p,inside,guestId:guest?.met&&guest.saveLocal&&['present','companion'].includes(guest.status)&&guest.placeId===p.placeId&&guest.siteId===p.siteId?guest.id:null,invitedId:null};
 });
}
export function directPersonalPlace(text,state,offered){
 if(/[?¿"“”«»]/u.test(text))return null;
 const t=fold(text).replace(/^\*+|[.!*]+$/gu,'').replace(/^(?:i want to |i |quiero |yo )/u,'').trim();
 const here=(state.personalPlaces||[]).filter(p=>p.placeId===state.location.placeId);
 const home=here.filter(p=>p.kind==='home'),generic=home.length===1?home[0]:here.length===1?here[0]:null;
 const action=(p,verb,npc=null)=>offered.find(a=>a.available&&a.id==='home:'+verb+':'+p.id+(npc?':'+npc:''))||null;
 if(/^(?:go home|return home|go back home|voy a casa|regreso a casa|vuelvo a casa)$/u.test(t)&&generic)return action(generic,'enter');
 if(!state.lodging&&generic&&/^(?:go to my room|return to my room|voy a mi cuarto|regreso a mi cuarto|voy a mi habitacion)$/u.test(t))return action(generic,'enter');
 if(generic)for(const n of Object.values(state.npcs)){const nn=fold(n.name.en);if(t==='go home with '+nn||t==='voy a casa con '+nn)return action(generic,'enter',n.id)||action(generic,'invite',n.id);}
 if(/^(?:leave home|salgo de casa|salir de casa)$/u.test(t)&&activePersonalPlace(state))return action(activePersonalPlace(state),'leave');
 for(const p of here){
  const name=fold(p.name);
  if(['go to ','return to ','go back to ','enter ','voy a ','regreso a ','vuelvo a ','entro en ','entro a '].some(v=>t===v+name))return action(p,'enter');
  if(['leave ','exit ','salgo de '].some(v=>t===v+name))return action(p,'leave');
  for(const n of Object.values(state.npcs)){
   if(!n.met)continue;const nn=fold(n.name.en);
   if(t==='invite '+nn+' to '+name||t==='invito a '+nn+' a '+name)return action(p,'invite',n.id);
   if(t==='go to '+name+' with '+nn||t==='voy a '+name+' con '+nn)return action(p,'enter',n.id)||action(p,'invite',n.id);
  }
 }
 return null;
}
