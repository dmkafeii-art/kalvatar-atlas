// Save-local names never enter the Atlas. Reserve public identity names (including aliases,
// house members and gods) and every name already used in this save, including absent people.
const GIVEN = 'Aderic Aevren Ailwen Anveth Arlune Auvik Bairen Belvara Brennic Cadrin Caelith Calven Ceryn Daevin Darreth Delsa Dovren Eirwen Elveth Embric Envara Eravin Faelor Felwen Feryn Fivren Galwen Grevyn Hadrin Hailen Halveth Iarven Ildren Ilyra Irveth Jorven Kaelren Karvyn Kelvara Kethren Laevin Larwen Levrin Lirwen Lorveth Maevrin Malven Marveth Mervik Nairen Nethra Nivren Olvara Orenvik Orlith Osveth Paelwen Pelvyn Quenric Raevik Ralwen Raveth Relvin Rhiwen Saelric Selvara Serwen Sivren Talveth Tarven Tervik Thalwen Torveth Ulveth Vaelric Valwen Velrith Verrin Veylith Vireth Wairen Wethric Yarven Yelvara Zairen Zorveth'.split(' ');
const FAMILY = 'Alderwake Amberquay Ashmere Baymarsh Bellgrove Brinewick Brookfen Caskshore Cinderwell Cliffmere Cloudhaven Copperfen Deepwold Driftmere Duskwake Elmquay Emberbrook Fernshore Flintwick Frostmere Glassfen Gullsward Hearthbay Hillmere Ironfern Kestrelwake Larkhaven Leafquay Marshwick Mistgrove Moonfen Mossquay Oarwick Oakmere Pearlbrook Pinewake Rainmere Reedshore Rimewell Rookfen Saltgrove Sandmere Shellwick Silverfern Siltwake Slatebay Snowreed Sparrowfen Starquay Stonefen Sunmere Thornwick Tidegrove Valequay Wakerill Westrill Wheatfen Windmere Wrenwick'.split(' ');
export const NAME_ROLES=Object.freeze({
 local:{en:'Local resident',es:'Habitante local'},
 worker:{en:'Worker',es:'Trabajador local'},
 merchant:{en:'Merchant',es:'Comerciante'},
 sailor:{en:'Sailor',es:'Marinero'},
 traveler:{en:'Traveler',es:'Viajero'},
 innkeeper:{en:'Innkeeper',es:'Posadero'},
 artisan:{en:'Artisan',es:'Artesano'},
 guard:{en:'Guard',es:'Guardia'},
});
export const foldNpcName = v => String(v??'').normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();
// These exact lexical fragments are not personal names. A role such as "man"
 // remains legal for a genuinely unnamed actor; it is never a proper-name candidate.
const FRAGMENTS = new Set('te se todavia aun hombre mujer man woman he she they you me him her them it still yet entonces luego despues ahora then now'.split(' '));
export const invalidParsedNpcName = name => FRAGMENTS.has(foldNpcName(name));
const variants=v=> typeof v==='string'?[v]:Array.isArray(v)?v.flatMap(variants):v&&typeof v==='object'?[...variants(v.en),...variants(v.es)]:[];
function add(set,v){for(const name of variants(v)){const f=foldNpcName(name);if(f){set.add(f);for(const part of f.split(' '))set.add(part);}}}
const canonCache=new WeakMap();
function canonicalNames(world){
 if(canonCache.has(world))return canonCache.get(world);
 const names=new Set();
 for(const e of world.entries.values())if(['folk','outlaws','gods','houses'].includes(e.category)){add(names,e.title);add(names,e.aliases);}
 for(const n of world.lore?.npcs||[]){add(names,n.name);add(names,n.title);add(names,n.aliases);}
 canonCache.set(world,names);return names;
}
// Whether a name is a published figure: the full title or an alias, or the given name they go by.
// A family name or an epithet shared with canon is not an identity.
const identityCache=new WeakMap();
export function canonIdentity(world,name){
 let ids=identityCache.get(world);
 if(!ids){
  ids=new Set();
  const people=['folk','outlaws','gods'];
  for(const e of world.entries.values())for(const v of [...variants(e.title),...variants(e.aliases)]){const f=foldNpcName(v);if(!f)continue;ids.add(f);if(people.includes(e.category)&&f.split(' ')[0].length>=3&&!['the','los','las','captain','capitan'].includes(f.split(' ')[0]))ids.add(f.split(' ')[0]);}
  for(const n of world.lore?.npcs||[])for(const v of [...variants(n.name),...variants(n.title),...variants(n.aliases)]){const f=foldNpcName(v);if(f){ids.add(f);if(f.split(' ')[0].length>=3)ids.add(f.split(' ')[0]);}}
  identityCache.set(world,ids);
 }
 return ids.has(foldNpcName(name));
}
export function reservedNpcNames(world,state,publicNames=[]){
 const names=new Set(canonicalNames(world));
 for(const name of publicNames)add(names,name);
 for(const n of Object.values(state.npcs||{}))add(names,n.name);
 for(const n of state.personalContacts||[])add(names,n.name);
 add(names,state.character?.name);
 return names;
}
const hash=s=>{let h=2166136261;for(const c of String(s)){h=Math.imul(h^c.codePointAt(0),16777619);}return h>>>0;};
// No randomness, new AI calls or extra save schema. One unique first name per candidate;
// after names are used they remain reserved for the lifetime of the save.
export function npcNameCandidates(world,state,limit=200,publicNames=[]){
 const used=reservedNpcNames(world,state,publicNames), left=limit-Object.keys(state.npcs||{}).length;
 if(left<=0)return [];
 const seed=hash([state.character?.name,state.history?.turns,state.location?.placeId,state.location?.siteId].join('|'));
 const out=[];
 const given=GIVEN.filter(n=>!used.has(foldNpcName(n))), family=FAMILY.filter(n=>!used.has(foldNpcName(n)));
 if(!given.length||!family.length)return out;
 // When the first-name pool is exhausted, anonymity is preferable to collisions.
 for(let offset=0;offset<given.length&&out.length<Math.min(4,left,family.length);offset++){
  const first=given[(seed+offset)%given.length],last=family[(Math.floor(seed/97)+offset)%family.length];
  const name=first+' '+last,id='local:scene:'+Array.from({length:limit},(_,i)=>i+1).find(i=>!state.npcs?.['local:scene:'+i]&&!out.some(n=>n.id==='local:scene:'+i));
  if(!used.has(foldNpcName(name))){out.push({id,name});add(used,name);}
 }
 return out;
}
export function mentionsNpcName(text,name){return (' '+foldNpcName(text)+' ').includes(' '+foldNpcName(name)+' ');}
export function approvedIntroduction(obj,ctx,narration){
 if(!obj||typeof obj!=='object'||ctx.resolution?.oocOnly||ctx.input?.oocOnly||ctx.resolution?.direction)return null;
 const candidate=ctx.nameCandidates?.find(n=>n.id===obj.id);
 return candidate&&Object.hasOwn(NAME_ROLES,obj.role)&&mentionsNpcName(narration,candidate.name)?{...candidate,role:obj.role}:null;
}
// Only explicit naming formulas are guarded in prose; references to known Atlas
// figures in ordinary dialogue/lore must remain possible. No generic word replacement.
export function conflictingIntroduction(text,ctx,reserved,intro){
 const known=[...(ctx.npcs||[]),...(ctx.strangers||[])].map(n=>n.name).filter(Boolean);
 if(intro)known.push(intro.name);
 const allowed=new Set(known.flatMap(n=>[foldNpcName(n),foldNpcName(n).split(' ')[0]]));
 const cues=/(?:\b(?:named|introduces (?:himself|herself|themselves) as|my name is|me llamo|mi nombre es|se presenta como|de nombre|llamad[oa])\s+)[“«"']?([\p{Lu}][\p{L}'’-]*(?:\s+[\p{Lu}][\p{L}'’-]*){0,2})/gu;
 for(const m of String(text).matchAll(cues)){
  const f=foldNpcName(m[1]);if(allowed.has(f))continue;
  if(reserved.has(f)||reserved.has(f.split(' ')[0])||ctx.nameCandidates?.some(n=>mentionsNpcName(m[1],n.name)))return m[1];
 }
 return null;
}
