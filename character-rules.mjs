// Shared browser/server rules. Missing editions remain Legacy (2014).
import {createProgressionEngine} from './character-progression.mjs?v=21';
export const ABILITIES=['str','dex','con','int','wis','cha'];
export const STANDARD=[15,14,13,12,10,8];
export const POINT_COST={8:0,9:1,10:2,11:3,12:4,13:5,14:7,15:9};
export const modifier=value=>Math.floor((value-10)/2);
export const signed=value=>(value>=0?'+':'')+value;
export function prepareCatalog(base,supplement){
 if(!supplement)return base;const modern=base.edition==='2024';
 const added=supplement.legacyProfiles.filter(r=>!modern||r.race!=='goliath').map(r=>({...r,id:modern?'compat2024-'+r.id:r.id,bonuses:modern?{}:r.bonuses,compatibleLegacy:modern}));
 return {...base,edition:modern?'2024':'2014',races:[...base.races,...added],origins:supplement.origins,spells:[...base.spells,...supplement.racialSpells.filter(s=>!base.spells.some(x=>x.index===s.index))]};
}
export function createRules(legacy,modern=null,supplement=null,full=null){
 const catalogs={'2014':prepareCatalog(legacy,supplement)};if(modern)catalogs['2024']=prepareCatalog(modern,supplement);
 const engines=Object.fromEntries(Object.entries(catalogs).map(([k,v])=>[k,full?.[k]?createProgressionEngine(v,full[k],createEditionRules):createEditionRules(v)]));
 const edition=raw=>raw?.ruleset==='2024'?'2024':'2014';const choose=raw=>{const e=engines[edition(raw)];if(!e)throw Error('unsupported_ruleset');return e};
 return {normalize:raw=>choose(raw).normalize(raw),derive:raw=>choose(raw).derive(raw),sheet:raw=>choose(raw).sheet(raw),getCatalog:raw=>{const key=typeof raw==='string'?raw:edition(raw);return engines[key].catalog?engines[key].catalog(typeof raw==='object'?raw:{}):catalogs[key]},styles:engines['2014'].styles};
}
function createEditionRules(data){
 const modern=data.edition==='2024';
 const classes=new Map(data.classes.map(c=>[c.id,c])),races=new Map(data.races.map(r=>[r.id,r])),spells=new Map(data.spells.map(s=>[s.index,s]));
 const texts=(value,max=10000)=>typeof value==='string'?value.slice(0,max).trim():'';
 const ids=(value,allowed,max=40)=>Array.isArray(value)?[...new Set(value.filter(x=>typeof x==='string'&&allowed.includes(x)))].slice(0,max):[];
 const skillIds=data.skills.map(s=>s.id),profTools=['thieves-tools',...skillIds];
 const casterAbility={bard:'cha',cleric:'wis',druid:'wis',sorcerer:'cha',warlock:'cha',wizard:'int'};
 const styles=modern?['archery','defense','great-weapon-fighting','two-weapon-fighting']:['archery','defense','dueling','great-weapon-fighting','protection','two-weapon-fighting'];
 function normalize(raw={}){
  const c=classes.get(raw.classId)||data.classes[0],r=races.get(raw.profile),b={version:1,ruleset:modern?'2024':'2014',catalog:data.version,people:texts(raw.people,100),profile:r?.id||'custom',classId:c.id,background:modern?(data.backgrounds.some(x=>x.id===raw.background)?raw.background:'custom'):(raw.background==='acolyte'?'acolyte':'custom'),backgroundName:texts(raw.backgroundName,100),method:['array','point-buy','rolled'].includes(raw.method)?raw.method:'array',base:{},custom:{bonuses:{},speed:30,size:'Medium',traits:'',source:''},halfElfBonuses:ids(raw.halfElfBonuses,ABILITIES.filter(x=>x!=='cha'),2),classSkills:ids(raw.classSkills,c.skillChoices.options),backgroundSkills:ids(raw.backgroundSkills,skillIds,2),racialSkills:ids(raw.racialSkills,skillIds,2),expertise:ids(raw.expertise,modern?skillIds:profTools,2),equipmentChoices:[],armor:texts(raw.armor,100),shield:raw.shield===true,weapon:texts(raw.weapon,100),cantrips:ids(raw.cantrips,[...spells.keys()]),known:ids(raw.known,[...spells.keys()]),prepared:ids(raw.prepared,[...spells.keys()]),racialCantrip:texts(raw.racialCantrip,100),extraLanguages:texts(raw.extraLanguages,500),backgroundTools:texts(raw.backgroundTools,500),racialTool:texts(raw.racialTool,100),classTools:texts(raw.classTools,500),featureChoice:texts(raw.featureChoice,1000),style:styles.includes(raw.style)?raw.style:'',story:texts(raw.story),appearance:texts(raw.appearance),pronouns:texts(raw.pronouns,100),goals:texts(raw.goals),backgroundFeature:texts(raw.backgroundFeature,3000),backgroundBonuses:{},backgroundEquipment:0,originFeat:texts(raw.originFeat,100),humanFeat:texts(raw.humanFeat,100),featSkills:ids(raw.featSkills,skillIds,3),racialCasting:['int','wis','cha'].includes(raw.racialCasting)?raw.racialCasting:'int',speciesSize:raw.speciesSize==='Small'?'Small':'Medium',order:texts(raw.order,100),invocation:texts(raw.invocation,100),pactWeapon:texts(raw.pactWeapon,100),masteries:ids(raw.masteries,Object.keys(data.equipment),3),tomeCantrips:ids(raw.tomeCantrips,[...spells.keys()],3),tomeRituals:ids(raw.tomeRituals,[...spells.keys()],2)};
  for(const kind of ['Background','Human']){b['mi'+kind+'List']=['cleric','druid','wizard'].includes(raw['mi'+kind+'List'])?raw['mi'+kind+'List']:'wizard';b['mi'+kind+'Ability']=['int','wis','cha'].includes(raw['mi'+kind+'Ability'])?raw['mi'+kind+'Ability']:'int';b['mi'+kind+'Cantrips']=ids(raw['mi'+kind+'Cantrips'],[...spells.keys()],2);b['mi'+kind+'Spell']=texts(raw['mi'+kind+'Spell'],100)}
  for(const a of ABILITIES){const n=raw.backgroundBonuses?.[a];b.backgroundBonuses[a]=Number.isInteger(n)&&n>=0&&n<=2?n:0}
  if(modern){b.order=c.id==='cleric'&&['protector','thaumaturge'].includes(b.order)||c.id==='druid'&&['warden','magician'].includes(b.order)?b.order:'';b.invocation=c.id==='warlock'&&['eldritch-mind','pact-of-the-blade','pact-of-the-chain','pact-of-the-tome'].includes(b.invocation)?b.invocation:''}
  const bg=modern?data.backgrounds.find(x=>x.id===b.background):null;
  if(bg){b.originFeat=bg.feat;b.miBackgroundList=bg.magicList||b.miBackgroundList;b.backgroundEquipment=Number.isInteger(raw.backgroundEquipment)&&bg.equipmentChoices[0].options[raw.backgroundEquipment]?raw.backgroundEquipment:0} ;
  for(const [i,a] of ABILITIES.entries()){const value=raw.base?.[a];b.base[a]=Number.isInteger(value)&&value>=3&&value<=18?value:STANDARD[i];const bonus=raw.custom?.bonuses?.[a];b.custom.bonuses[a]=Number.isInteger(bonus)&&bonus>=-2&&bonus<=4?bonus:0}
  b.custom.speed=Number.isInteger(raw.custom?.speed)&&raw.custom.speed>=5&&raw.custom.speed<=60?raw.custom.speed:30;b.custom.size=raw.custom?.size==='Small'?'Small':'Medium';b.custom.traits=texts(raw.custom?.traits);b.custom.source=texts(raw.custom?.source,500);
  b.equipmentChoices=c.equipmentChoices.map((g,i)=>Number.isInteger(raw.equipmentChoices?.[i])&&g.options[raw.equipmentChoices[i]]?raw.equipmentChoices[i]:0);
  // A race's lore and mechanical profile must match. Custom rules are explicitly recorded as manual.
  if(r&&r.people!==b.people)b.profile='custom';
  return b;
 }
 function derive(raw){
  const b=normalize(raw),c=classes.get(b.classId),r=races.get(b.profile),background=modern?data.backgrounds.find(x=>x.id===b.background):null,bonuses=modern?{...b.backgroundBonuses}:{...b.custom.bonuses};
  if(r&&!modern){for(const a of ABILITIES)bonuses[a]=r.bonuses[a]||0;if(r.race==='half-elf')for(const a of b.halfElfBonuses)bonuses[a]++}
  const scores=Object.fromEntries(ABILITIES.map(a=>[a,b.base[a]+bonuses[a]])),mods=Object.fromEntries(ABILITIES.map(a=>[a,modifier(scores[a])]));
  const bg=modern?(background?.skills||b.backgroundSkills):(b.background==='acolyte'?['insight','religion']:b.backgroundSkills);
  const originFeats=modern?[b.originFeat,...(r?.race==='human'?[b.humanFeat]:[])].filter(Boolean):[];
  if(modern&&r?.race==='elf')b.racialSkills=b.racialSkills.filter(x=>['insight','perception','survival'].includes(x));
  const racial=modern?(r?.race==='elf'||r?.race==='human'?b.racialSkills:r?.skills||[]):r?.skills||(r?.race==='elf'?['perception']:r?.race==='half-orc'?['intimidation']:r?.race==='half-elf'?b.racialSkills:[]);
  const skills=[...new Set([...racial,...bg,...b.classSkills,...(originFeats.includes('skilled')?b.featSkills:[])])],expertise=c.id==='rogue'?b.expertise.filter(x=>skills.includes(x)||(!modern&&x==='thieves-tools')):[];
  const inventory=[...c.equipment,...c.equipmentChoices.flatMap((g,i)=>g.options[b.equipmentChoices[i]]?.items||[])];
  if(modern&&background)inventory.push(...background.equipmentChoices[0].options[b.backgroundEquipment].items);
  if(modern&&c.id==='warlock'&&b.invocation==='pact-of-the-blade'&&data.equipment[b.pactWeapon]?.weapon_range==='Melee')inventory.push({id:b.pactWeapon,quantity:1});
  if(!modern&&b.background==='acolyte')inventory.push({id:'clothes-common',quantity:1},{id:'pouch',quantity:1},{id:'amulet',quantity:1},{id:'block-of-incense',quantity:5},{id:'vestments',quantity:1});
  const quantities=new Map();for(const item of inventory)quantities.set(item.id,(quantities.get(item.id)||0)+item.quantity);
  const items=[...quantities].map(([id,quantity])=>({id,quantity,...data.equipment[id]}));
  const availableArmors=items.filter(x=>x.armor_class&&!x.armor_category?.toLowerCase().includes('shield')&&x.index!=='shield');
  const armor=availableArmors.find(x=>x.id===b.armor)||null;
  const hasShield=b.shield&&quantities.has('shield'),canShield=c.proficiencies.includes('Shields');
  const classProficiencies=[...c.proficiencies,...(c.id==='cleric'&&((!modern&&!data.customSubclass)||b.order==='protector')?['Heavy Armor',...(modern?['Martial Weapons']:[])]:modern&&c.id==='druid'&&b.order==='warden'?['Medium Armor','Martial Weapons']:[])];
  const armorProficient=!armor||classProficiencies.includes('All armor')||classProficiencies.some(p=>p.toLowerCase()===armor.armor_category?.toLowerCase()+' armor');
  let ac=10+mods.dex;
  if(c.id==='barbarian')ac=Math.max(ac,10+mods.dex+mods.con);
  if(c.id==='monk'&&!hasShield)ac=Math.max(ac,10+mods.dex+mods.wis);
  if(!modern&&!data.customSubclass&&c.id==='sorcerer')ac=Math.max(ac,13+mods.dex);
  if(armor)ac=armor.armor_class.base+(armor.armor_class.dex_bonus?Math.min(mods.dex,armor.armor_class.max_bonus??Infinity):0);
  if(hasShield)ac+=2;if(c.id==='fighter'&&b.style==='defense'&&armor)ac++;
  let speed=r?.speed||b.custom.speed;if(armor?.str_minimum>scores.str&&(modern||r?.race!=='dwarf'))speed=Math.max(0,speed-10);
  const hp=Math.max(1,c.hitDie+mods.con+(r?.id==='hill-dwarf'||modern&&r?.race==='dwarf'?1:0)+(!modern&&!data.customSubclass&&c.id==='sorcerer'?1:0));
  const skillBonuses=Object.fromEntries(data.skills.map(s=>[s.id,mods[s.ability]+(skills.includes(s.id)?2:0)+(expertise.includes(s.id)?2:0)]));
  if(modern&&['thaumaturge','magician'].includes(b.order))for(const skill of ['arcana',c.id==='cleric'?'religion':'nature'])skillBonuses[skill]+=Math.max(1,mods.wis);
  const saves=Object.fromEntries(ABILITIES.map(a=>[a,mods[a]+(c.saves.includes(a)?2:0)]));
  const weaponProficient=weapon=>classProficiencies.some(p=>p.toLowerCase()===weapon.weapon_category?.toLowerCase()+' weapons'||p.toLowerCase().replace(/s(?=,|$)/g,'')===weapon.name?.toLowerCase())||(!modern&&r?.race==='elf'&&['longsword','shortsword','shortbow','longbow'].includes(weapon.id))||(!modern&&r?.race==='dwarf'&&['battleaxe','handaxe','light-hammer','warhammer'].includes(weapon.id))||(modern&&c.id==='warlock'&&b.invocation==='pact-of-the-blade'&&weapon.id===b.pactWeapon);
  const weapon=items.find(x=>x.id===b.weapon&&x.damage)||null;
  let attack=null;if(weapon){const properties=weapon.properties?.map(x=>x.index)||[],ranged=weapon.weapon_range==='Ranged',ability=modern&&c.id==='warlock'&&b.invocation==='pact-of-the-blade'&&weapon.id===b.pactWeapon?'cha':ranged?'dex':properties.includes('finesse')&&mods.dex>mods.str?'dex':'str';attack={name:weapon.name,ability,proficient:weaponProficient(weapon),bonus:mods[ability]+(weaponProficient(weapon)?2:0)+(c.id==='fighter'&&b.style==='archery'&&ranged?2:0),damage:weapon.damage.damage_dice+signed(mods[ability]+(c.id==='fighter'&&b.style==='dueling'&&!ranged&&!properties.includes('two-handed')?2:0)),type:weapon.damage.damage_type.name,properties:properties.join(', ')}}
  const ability=modern?({...casterAbility,paladin:'cha',ranger:'wis'})[c.id]:casterAbility[c.id],limits=c.spellcasting,spellAbility=ability?mods[ability]:0,preparedCount=modern?(limits.prepared_spells||0):['cleric','druid','wizard'].includes(c.id)?Math.max(1,1+spellAbility):0;
  const cantripCount=(limits.cantrips_known||0)+(modern&&((c.id==='cleric'&&b.order==='thaumaturge')||(c.id==='druid'&&b.order==='magician'))?1:0);
  const allowed=level=>data.spells.filter(s=>s.level===level&&(s.classes.includes(c.id)||(!modern&&c.id==='warlock'&&['burning-hands','command'].includes(s.index))));
  const cantrips=b.cantrips.filter(id=>allowed(0).some(s=>s.index===id));
  const known=b.known.filter(id=>allowed(1).some(s=>s.index===id));
  const alwaysPrepared=modern?(c.id==='ranger'?['hunters-mark']:c.id==='druid'?['speak-with-animals']:[]):c.id==='cleric'?['bless','cure-wounds']:[];
  const prepared=b.prepared.filter(id=>(c.id==='wizard'?known:allowed(1).map(s=>s.index)).includes(id)&&!alwaysPrepared.includes(id));
  const activeSpells=[...new Set([...cantrips,...(modern||['cleric','druid','wizard'].includes(c.id)?prepared:known),...alwaysPrepared])];
  const racialSpells=[...(r?.magic||[])];if(!modern&&r?.race==='tiefling')racialSpells.push('thaumaturgy');if(r?.id==='high-elf'&&spells.get(b.racialCantrip)?.level===0&&spells.get(b.racialCantrip).classes.includes('wizard'))racialSpells.push(b.racialCantrip);
  if(modern&&r?.id==='2024-elven-lineage-high-elf'&&spells.get(b.racialCantrip)?.level===0&&spells.get(b.racialCantrip).classes.includes('wizard'))racialSpells.splice(racialSpells.indexOf('prestidigitation'),1,b.racialCantrip);
  const racialCastingAbility=r?.castingAbility||(!modern&&r?.race==='tiefling'?'cha':modern?b.racialCasting:'int');
  const featMagic=[];if(modern)for(const [kind,feat] of [['Background',b.originFeat],['Human',r?.race==='human'?b.humanFeat:'']])if(feat==='magic-initiate'){
   const list=b['mi'+kind+'List'],ability=b['mi'+kind+'Ability'],cantrips=b['mi'+kind+'Cantrips'].filter(id=>spells.get(id)?.level===0&&spells.get(id).classes.includes(list)),spell=spells.get(b['mi'+kind+'Spell']);featMagic.push({kind,list,ability,cantrips,spell:spell?.level===1&&spell.classes.includes(list)?spell.index:''});
  }
  const tomeCantrips=modern&&b.invocation==='pact-of-the-tome'?b.tomeCantrips.filter(id=>spells.get(id)?.level===0&&spells.get(id).classes.length):[];
  const tomeRituals=modern&&b.invocation==='pact-of-the-tome'?b.tomeRituals.filter(id=>spells.get(id)?.level===1&&spells.get(id).ritual):[];
  const masteryOptions=modern?Object.values(data.equipment).filter(w=>w.mastery&&weaponProficient({...w,id:w.index})).map(w=>w.index):[];
  const masteries=modern?b.masteries.filter(id=>data.equipment[id]?.mastery&&weaponProficient({...data.equipment[id],id})):[];
  const features=[...c.features,...(!modern&&c.id==='cleric'?['bonus-proficiency','disciple-of-life']:!modern&&c.id==='sorcerer'?['dragon-ancestor','draconic-resilience']:!modern&&c.id==='warlock'?['dark-ones-blessing']:[])].map(id=>data.features[id]).filter(Boolean);
  if(modern){for(const feat of originFeats)if(data.feats[feat])features.push(data.feats[feat]);
   if(c.id==='fighter'&&data.feats[b.style])features.push(data.feats[b.style]);
   if(b.order)features.push({name:'Order: '+b.order,description:'Applied to armor training, cantrips and relevant Intelligence checks.'});
   if(masteries.length)features.push({name:'Weapon Mastery',description:masteries.map(id=>data.equipment[id].name+': '+data.equipment[id].mastery.name).join('; ')});
   const inv={'eldritch-mind':'Advantage on Constitution saves to maintain Concentration.','pact-of-the-blade':'Conjure and bond with a melee weapon; use Charisma for its attacks.','pact-of-the-chain':'Find Familiar as a Magic action without a slot.','pact-of-the-tome':'Book of Shadows: three cantrips and two level-one Ritual spells, using Charisma.'};if(b.invocation)features.push({name:b.invocation,description:inv[b.invocation]});
  }
  const traits=r?[...r.traits.map(id=>data.traits[id]).filter(Boolean),...(r.notes||[]).map(description=>({name:r.name,description}))]:[{name:'Manual traits',description:b.custom.traits}];
  const issues=[];const issue=(step,code)=>issues.push({step,code});
  if(!b.people||b.people==='florians')issue(0,'people');
  if(b.profile==='custom'&&(!b.custom.source||!b.custom.traits))issue(0,'custom-rules');
  if(!modern&&r?.race==='half-elf'&&b.halfElfBonuses.length!==2)issue(0,'half-elf-bonuses');
  if(modern){
   const allowed=background?.abilities||ABILITIES,values=Object.values(b.backgroundBonuses),positive=values.filter(n=>n>0).sort((a,z)=>a-z);
   if(values.reduce((n,x)=>n+x,0)!==3||!['1,2','1,1,1'].includes(positive.join())||ABILITIES.some(a=>b.backgroundBonuses[a]&&!allowed.includes(a)))issue(2,'background-bonuses');
   if(data.feats[b.originFeat]?.type!=='origin')issue(1,'origin-feat');
   if(r?.race==='human'&&data.feats[b.humanFeat]?.type!=='origin')issue(3,'human-feat');
   if(r?.race==='human'&&b.humanFeat===b.originFeat&&(b.humanFeat!=='magic-initiate'||b.miHumanList===b.miBackgroundList))issue(3,'repeat-feat');
   if(originFeats.includes('skilled')&&b.featSkills.length!==3)issue(3,'feat-skills');
   if(['elf','human'].includes(r?.race)&&b.racialSkills.length!==1)issue(3,'racial-skills-2024');
   if(['cleric','druid'].includes(c.id)&&!b.order)issue(3,'order');
   if(c.id==='warlock'&&!b.invocation)issue(3,'invocation');
   if(b.invocation==='pact-of-the-blade'&&data.equipment[b.pactWeapon]?.weapon_range!=='Melee')issue(3,'pact-weapon');
   if(masteries.length!==(c.masteryCount||0))issue(3,'masteries');
   for(const f of featMagic)if(f.cantrips.length!==2||!f.spell)issue(5,'feat-magic');
   if(b.invocation==='pact-of-the-tome'&&(tomeCantrips.length!==3||tomeRituals.length!==2))issue(5,'tome-magic');
  }
  if(b.method==='array'&&Object.values(b.base).sort((a,z)=>a-z).join()!==[...STANDARD].sort((a,z)=>a-z).join())issue(2,'array');
  const pointTotal=Object.values(b.base).reduce((n,x)=>n+(POINT_COST[x]??100),0);
  if(b.method==='point-buy'&&pointTotal!==27)issue(2,'point-buy');
  if(ABILITIES.some(a=>scores[a]>20||scores[a]<1))issue(2,'score-range');
  if(b.background==='custom'&&(!b.backgroundName||bg.length!==2||(!modern&&!b.backgroundFeature)))issue(1,'background');
  if(b.classSkills.length!==c.skillChoices.count)issue(3,'class-skills');
  const allChosen=[...racial,...bg,...b.classSkills,...(originFeats.includes('skilled')?b.featSkills:[])];if(new Set(allChosen).size!==allChosen.length)issue(3,'duplicate-skills');
  if(!modern&&r?.race==='half-elf'&&b.racialSkills.length!==2)issue(3,'racial-skills');
  if(c.id==='rogue'&&expertise.length!==2)issue(3,'expertise');
  if(c.id==='fighter'&&!b.style)issue(3,'style');
  if(!modern&&['ranger','sorcerer'].includes(c.id)&&!b.featureChoice)issue(3,'feature-choice');
  if(!modern&&(r?.race==='dwarf')&&!b.racialTool)issue(3,'racial-tool');
  if(['bard','monk'].includes(c.id)&&!b.classTools)issue(3,'class-tools');
  if((modern||['human','half-elf'].includes(r?.race)||r?.id==='high-elf'||b.background==='acolyte')&&!b.extraLanguages)issue(3,'languages');
  if(b.background==='custom'&&!b.backgroundTools)issue(3,'background-tools');
  if(r?.id==='high-elf'&&!racialSpells.length)issue(5,'racial-cantrip');
  if(cantrips.length!==cantripCount)issue(5,'cantrips');
  const knownCount=c.id==='wizard'?6:modern?0:limits.spells_known||0;
  if(known.length!==knownCount)issue(5,'known');
  if(prepared.length!==preparedCount)issue(5,'prepared');
  if(!armorProficient||(hasShield&&!canShield))issue(4,'armor-proficiency');
  const languages=[...(modern?['Common']:(r?.languages||['The Island tongue'])),...(c.id==='druid'?['Druidic']:c.id==='rogue'?["Thieves’ Cant"]:!modern&&c.id==='sorcerer'?['Draconic']:[])];
  return {builder:b,class:c,race:r,background,modern,originFeats,featMagic,tomeCantrips,tomeRituals,masteries,masteryOptions,racialCastingAbility,swim:r?.swim||0,fly:r?.fly&&(!r.flightArmorRestriction||!['Medium','Heavy'].includes(armor?.armor_category))?r.fly:0,bonuses,scores,mods,hp,ac,speed,size:r?.sizeChoices?.includes(b.speciesSize)?b.speciesSize:r?.size||b.custom.size,proficiency:2,initiative:mods.dex+(originFeats.includes('alert')?2:0),saves,skills:skillBonuses,proficientSkills:skills,expertise,passivePerception:10+skillBonuses.perception,items,availableArmors,armor,hasShield,attack,features,traits,languages,cantrips,known,prepared,alwaysPrepared,activeSpells,racialSpells,casting:ability?{ability,dc:10+spellAbility,attack:2+spellAbility,slots:limits.spell_slots_level_1||0,cantripCount,knownCount,preparedCount}:null,pointTotal,issues,review:b.profile==='custom'?'manual-review':issues.length?'incomplete':'ready',subclass:modern?'':c.id==='cleric'?'Life Domain':c.id==='sorcerer'?'Draconic Bloodline':c.id==='warlock'?'The Fiend':''};
 }
 function sheet(raw){const d=derive(raw),b=d.builder;return {people:b.people,ancestry_name:data.origins?.find(o=>o.id===b.people)?.name||'',ruleset:b.ruleset,level:1,class:d.class.name+(d.subclass?' · '+d.subclass:''),background:d.background?.name||(b.background==='acolyte'?'Acolyte':b.backgroundName),heritage:d.race?.name||'Manual Kalvatar rules',pronouns:b.pronouns,appearance:b.appearance,story:b.story,goals:b.goals,traits:d.traits.map(t=>t.name+'\n'+t.description).join('\n\n'),abilities:ABILITIES.map(a=>a.toUpperCase()+' '+d.scores[a]+' ('+signed(d.mods[a])+')').join(' · '),combat:'HP '+d.hp+' · AC '+d.ac+' · Initiative '+signed(d.initiative)+' · Speed '+d.speed+' ft'+(d.swim?' · Swim '+d.swim+' ft':'')+(d.fly?' · Fly '+d.fly+' ft':'')+' · Proficiency +2\nSaves: '+ABILITIES.map(a=>a.toUpperCase()+' '+signed(d.saves[a])).join(', ')+(d.attack?'\n'+d.attack.name+': '+signed(d.attack.bonus)+' to hit; '+d.attack.damage+' '+d.attack.type:''),skills:data.skills.map(s=>s.name+' '+signed(d.skills[s.id])+(d.proficientSkills.includes(s.id)?' (proficient)':'')).join('\n')+'\nPassive Perception '+d.passivePerception,equipment:d.items.map(i=>i.quantity+' × '+i.name).join('\n')+(!modern&&b.background==='acolyte'?'\n1 × prayer book or prayer wheel':''),features:d.features.map(f=>f.name+'\n'+f.description).join('\n\n')+(b.featureChoice?'\n\nChoices: '+b.featureChoice:'')+(b.style?'\nFighting style: '+b.style:'')+(b.backgroundFeature?'\n\nBackground: '+b.backgroundFeature:'')+(b.backgroundTools?'\nBackground tools / languages: '+b.backgroundTools:'')+(b.classTools?'\nClass tools / instruments: '+b.classTools:'')+(b.racialTool?'\nRacial tools: '+b.racialTool:''),spells:(d.casting?'Spell DC '+d.casting.dc+' · Spell attack '+signed(d.casting.attack)+' · Level 1 slots '+d.casting.slots+'\n':'')+[...new Set([...d.activeSpells,...d.racialSpells])].map(id=>spells.get(id)?.name||id).join(', ')+(d.racialSpells.length?'\nRacial casting: '+d.racialCastingAbility.toUpperCase()+' · DC '+(10+d.mods[d.racialCastingAbility])+' · attack '+signed(2+d.mods[d.racialCastingAbility]):'')+d.featMagic.map(f=>'\nMagic Initiate ('+f.list+', '+f.ability.toUpperCase()+'): '+[...f.cantrips,f.spell].filter(Boolean).map(id=>spells.get(id)?.name).join(', ')+'; level-one spell: 1 free casting / long rest; DC '+(10+d.mods[f.ability])).join('')+(b.invocation==='pact-of-the-chain'?'\nPact of the Chain: Find Familiar, free Magic-action casting':'')+(d.tomeCantrips.length?'\nBook of Shadows: '+[...d.tomeCantrips,...d.tomeRituals].map(id=>spells.get(id)?.name).join(', '):'')+(d.class.id==='wizard'?'\nSpellbook: '+d.known.map(id=>spells.get(id)?.name).join(', '):''),languages:d.languages.join(', ')+(b.extraLanguages?'\n'+b.extraLanguages:''),currency:modern?((d.items.filter(i=>i.coin).reduce((n,i)=>n+i.quantity,0))+' Anchors'):b.background==='acolyte'?'15 Anchors':'',builder:b,builderReview:d.review};}
 return {normalize,derive,sheet,styles};
}
