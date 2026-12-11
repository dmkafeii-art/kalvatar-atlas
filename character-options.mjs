// Declarative table options. No executable effects, HTML, remote imports or built-in overrides.
const abilities=['str','dex','con','int','wis','cha'];
const types=['ancestry','background','feat','subclass','spell'];
const text=(v,n)=>typeof v==='string'?v.trim().slice(0,n):'';
const integer=(v,min,max,fallback)=>Number.isInteger(v)&&v>=min&&v<=max?v:fallback;
const list=(v,allowed,n=20)=>Array.isArray(v)?[...new Set(v.filter(x=>typeof x==='string'&&allowed.includes(x)))].slice(0,n):[];
export function normalizeOptions(value){
 if(!Array.isArray(value))return [];
 const out=[],seen=new Set();let bytes=0;
 for(const raw of value.slice(0,60)){
  if(!raw||typeof raw!=='object'||!types.includes(raw.type)||!['2014','2024'].includes(raw.edition))continue;
  const id=text(raw.id,90);if(!/^table-[a-z0-9-]{1,80}$/.test(id)||seen.has(id))continue;
  const d={id,type:raw.type,edition:raw.edition,name:text(raw.name,120),source:text(raw.source,500),description:text(raw.description,5000),manual:true};
  if(!d.name||!d.source||!d.description)continue;
  if(d.type==='ancestry')Object.assign(d,{people:text(raw.people,100)||'custom-ancestry',size:raw.size==='Small'?'Small':'Medium',speed:integer(raw.speed,5,120,30),swim:integer(raw.swim,0,120,0),fly:integer(raw.fly,0,120,0),bonuses:Object.fromEntries(abilities.map(a=>[a,integer(raw.bonuses?.[a],-2,4,0)]))});
  if(d.type==='background')Object.assign(d,{skills:list(raw.skills,['acrobatics','animal-handling','arcana','athletics','deception','history','insight','intimidation','investigation','medicine','nature','perception','performance','persuasion','religion','sleight-of-hand','stealth','survival'],2),abilities:list(raw.abilities,abilities,6),feat:text(raw.feat,90),tools:text(raw.tools,500)});
  if(d.type==='feat')Object.assign(d,{category:['origin','general','epic-boon','fighting-style'].includes(raw.category)?raw.category:'general',minimumLevel:integer(raw.minimumLevel,1,20,raw.category==='origin'?1:4),repeatable:raw.repeatable===true,abilityPoints:integer(raw.abilityPoints,0,2,0),hpPerLevel:integer(raw.hpPerLevel,0,3,0),speedBonus:integer(raw.speedBonus,0,30,0),prerequisite:text(raw.prerequisite,1000)});
  if(d.type==='subclass')Object.assign(d,{classId:text(raw.classId,30),start:integer(raw.start,1,3,3),features:(Array.isArray(raw.features)?raw.features:[]).slice(0,24).map((f,i)=>({id:id+'-'+i,name:text(f.name,120),level:integer(f.level,1,20,3),description:text(f.description,3000)})).filter(f=>f.name&&f.description)});
  if(d.type==='spell')Object.assign(d,{level:integer(raw.level,0,9,1),classes:list(raw.classes,['bard','cleric','druid','paladin','ranger','sorcerer','warlock','wizard'],8),casting_time:text(raw.casting_time,120)||'Action',range:text(raw.range,120),duration:text(raw.duration,120),components:list(raw.components,['V','S','M'],3),material:text(raw.material,500),concentration:raw.concentration===true,ritual:raw.ritual===true});
  const length=JSON.stringify(d).length;if(bytes+length>120000)break;bytes+=length;seen.add(id);out.push(d);
 }
 return out;
}
export function readOptionPack(pack){
 if(pack?.format!=='kalvatar-options'||pack.version!==1||!Array.isArray(pack.options))throw Error('invalid_option_pack');
 const clean=normalizeOptions(pack.options);if(clean.length!==pack.options.length)throw Error('invalid_option_pack');return clean;
}
export function optionPack(options){return {format:'kalvatar-options',version:1,options:normalizeOptions(options)}};
export function mergeOptions(data,full,raw){
 const options=normalizeOptions(raw?.options),selected=options.filter(x=>x.edition===data.edition),catalog={...data,subclasses:[...full.subclasses],levels:full.levels,features:{...data.features,...full.features},feats:{...data.feats,...full.feats},spells:[...full.spells,...data.spells.filter(s=>!full.spells.some(x=>x.index===s.index)).map(s=>({...s,source:'Elemental Evil Player’s Companion (2015)'}))],races:[...data.races],backgrounds:[...(data.backgrounds||[])],traits:{...data.traits},options,fullSource:full.source};
 for(const d of selected){
  if(d.type==='ancestry'){
   catalog.traits[d.id]={name:d.name,description:d.description+'\nSource: '+d.source};
   catalog.races.push({...d,race:d.id,traits:[d.id],languages:[],bonuses:data.edition==='2024'?{}:d.bonuses});
  }
  if(d.type==='feat')catalog.feats[d.id]={...d,type:d.category,prerequisites:{minimum_level:d.minimumLevel}};
  if(d.type==='subclass'&&catalog.classes.some(c=>c.id===d.classId))catalog.subclasses.push(d);
  if(d.type==='spell')catalog.spells.push({...d,index:d.id,desc:[d.description],higher_level:[]});
 }
 return catalog;
}
