import {mergeOptions,normalizeOptions} from './character-options.mjs?v=21';
const AB=['str','dex','con','int','wis','cha'],mod=n=>Math.floor((n-10)/2),sign=n=>(n>=0?'+':'')+n;
const text=(v,n=5000)=>typeof v==='string'?v.trim().slice(0,n):'';
const integer=(n,min,max,fallback)=>Number.isInteger(Number(n))&&Number(n)>=min&&Number(n)<=max?Number(n):fallback;
const unique=a=>[...new Set(a)];
const selected=(v,allowed,max=100)=>Array.isArray(v)?unique(v.filter(x=>typeof x==='string'&&allowed.includes(x))).slice(0,max):[];
export const advancementLevels=(id,modern)=>[4,8,12,16,19,...(id==='fighter'?[6,14]:id==='rogue'?[10]:[])].sort((a,b)=>a-b);
export function createProgressionEngine(base,full,makeBase){
 const modern=base.edition==='2024';
 const catalog=raw=>mergeOptions(base,full,raw);
 function context(raw={}){
  const data=catalog(raw),customBackground=data.options.find(x=>x.edition===data.edition&&x.type==='background'&&x.id===raw.background);
  const input=customBackground?{...raw,background:'custom',backgroundName:customBackground.name,backgroundSkills:customBackground.skills,backgroundFeature:customBackground.description,backgroundTools:customBackground.tools,originFeat:customBackground.feat||raw.originFeat}:raw;
  const c=data.classes.find(x=>x.id===input.classId)||data.classes[0],level=integer(input.level,1,20,1);
  const subclasses=data.subclasses.filter(s=>s.classId===c.id),start=modern?3:subclasses[0]?.start||3;
  const subclass=level>=start?(subclasses.find(s=>s.id===input.subclassId)||(!input.subclassId?subclasses.find(s=>!s.manual):null)):null;
  const extraEquipment=(Array.isArray(raw.extraEquipment)?raw.extraEquipment:[]).filter(i=>i&&data.equipment[i.id]).slice(0,60).map(i=>({id:i.id,quantity:integer(i.quantity,1,999,1)}));
  data.classes=data.classes.map(x=>x.id===c.id?{...x,equipment:[...x.equipment,...extraEquipment]}:x);
  // Original exports used these three SRD subclasses implicitly at level one.
  const core=makeBase({...data,customSubclass:subclass?.manual===true});
  const b=core.normalize(input);
  Object.assign(b,{version:2,extraEquipment,inventoryPick:data.equipment[raw.inventoryPick]?raw.inventoryPick:'',inventoryQuantity:integer(raw.inventoryQuantity,1,999,1),currencyNotes:text(raw.currencyNotes,1000),catalog:full.version,level,subclassId:subclass?.id||'',options:normalizeOptions(raw.options),landType:['arid','polar','temperate','tropical'].includes(raw.landType)?raw.landType:'temperate',advancedChoices:text(raw.advancedChoices,8000),hpMethod:raw.hpMethod==='rolled'?'rolled':'average',hitRolls:(Array.isArray(raw.hitRolls)?raw.hitRolls:[]).slice(0,19).map(n=>integer(n,1,c.hitDie,Math.floor(c.hitDie/2)+1)),advancements:[],bonusSpells:selected(raw.bonusSpells,data.spells.map(s=>s.index),20),arcanum:selected(raw.arcanum,data.spells.map(s=>s.index),4),extraExpertise:selected(raw.extraExpertise,[...data.skills.map(s=>s.id),'thieves-tools'],8)});
  if(customBackground)b.background=customBackground.id;
  b.masteries=selected(raw.masteries,Object.keys(data.equipment),6);b.featSkills=selected(raw.featSkills,data.skills.map(s=>s.id),6);
  const allowedLevels=advancementLevels(c.id,modern).filter(n=>n<=level);
  for(const l of allowedLevels){const a=raw.advancements?.find(a=>a?.level===l)||{};b.advancements.push({level:l,kind:a.kind==='feat'?'feat':'asi',featId:text(a.featId,90),increases:Object.fromEntries(AB.map(k=>[k,integer(a.increases?.[k],0,2,0)])),featSkills:selected(a.featSkills,data.skills.map(s=>s.id),3),magicList:['cleric','druid','wizard'].includes(a.magicList)?a.magicList:'wizard',magicAbility:['int','wis','cha'].includes(a.magicAbility)?a.magicAbility:'int',magicCantrips:selected(a.magicCantrips,data.spells.map(s=>s.index),2),magicSpell:text(a.magicSpell,90)})}
  // Counts and restrictions are checked after the current level and subclass are known.
  for(const k of ['cantrips','known','prepared'])b[k]=selected(input[k],data.spells.map(s=>s.index),100);
  return {data,core,b,c,level,subclass,start,customBackground};
 }
 function normalize(raw){return context(raw).b}
 function derive(raw={}){
  const ctx=context(raw),{data,core,b,c,level,subclass,start,customBackground}=ctx;
  const d=core.derive({...b,background:customBackground?'custom':b.background}),pb=2+Math.floor((level-1)/4),extraIssues=[];
  const issue=(step,code)=>extraIssues.push({step,code});
  d.builder=b;d.level=level;d.proficiency=pb;d.catalog=data;d.subclass=subclass?.name||'';d.subclassRecord=subclass;
  if(customBackground)d.background={...customBackground,tools:[customBackground.tools],abilities:customBackground.abilities.length?customBackground.abilities:AB};
  if(AB.some(a=>d.scores[a]>20||d.scores[a]<1))issue(2,'score-range');
  const gains={...d.bonuses},scores={...d.scores},taken=new Set(d.originFeats),feats=[],magicLists=d.featMagic.map(f=>f.list),advancedSkillChoices=[];
  for(const a of b.advancements){
   const f=a.kind==='feat'?data.feats[a.featId]:null;
   if(a.kind==='feat'&&!f){issue(1,'advancement-feat');continue}
   let points=2,cap=20,allowed=AB;
   if(f){
    const min=f.prerequisites?.minimum_level||f.minimumLevel||1;
    const spellcasting=!['barbarian','fighter','monk','rogue','warlock'].includes(c.id);
    if(a.level<min||(f.type==='fighting-style'&&!['fighter','paladin','ranger'].includes(c.id))||(f.id==='boon-of-spell-recall'&&!spellcasting)||f.id==='grappler'&&(modern?Math.max(scores.str,scores.dex)<13:scores.str<13))issue(1,'feat-prerequisite');
    if(f.id==='skilled'){advancedSkillChoices.push(...a.featSkills);if(a.featSkills.length!==3)issue(1,'feat-skills')}
    if(f.id==='magic-initiate'){const cantrips=a.magicCantrips.filter(id=>data.spells.some(s=>s.index===id&&s.level===0&&s.classes.includes(a.magicList))),spell=data.spells.find(s=>s.index===a.magicSpell&&s.level===1&&s.classes.includes(a.magicList));if(cantrips.length!==2||!spell)issue(1,'feat-magic');if(magicLists.includes(a.magicList))issue(1,'feat-repeat');magicLists.push(a.magicList);d.featMagic.push({kind:'Level '+a.level,list:a.magicList,ability:a.magicAbility,cantrips,spell:spell?.index||''})}
    if(taken.has(a.featId)&&!f.repeatable)issue(1,'feat-repeat');taken.add(a.featId);feats.push(f);
    points=f.manual?f.abilityPoints:f.id==='grappler'&&modern?1:f.id==='ability-score-improvement'?2:f.type==='epic-boon'?1:0;
    cap=f.type==='epic-boon'?30:20;if(['grappler','boon-of-irresistible-offense'].includes(f.id)&&modern)allowed=['str','dex'];if(f.id==='boon-of-spell-recall')allowed=['int','wis','cha'];
   }
   if(AB.reduce((n,k)=>n+a.increases[k],0)!==points||AB.some(k=>a.increases[k]&&!allowed.includes(k)))issue(1,'advancement-points');
   for(const k of AB){if(scores[k]+a.increases[k]>cap)issue(1,'advancement-cap');scores[k]+=a.increases[k];gains[k]+=a.increases[k]}
  }
  if(c.id==='barbarian'&&level===20){scores.str=Math.min(modern?25:24,scores.str+4);scores.con=Math.min(modern?25:24,scores.con+4);gains.str=scores.str-b.base.str;gains.con=scores.con-b.base.con}
  const activeStyles=new Set([b.style,...feats.filter(f=>f.type==='fighting-style').map(f=>f.id)]);
  const mods=Object.fromEntries(AB.map(a=>[a,mod(scores[a])])),oldMods=d.mods;
  d.scores=scores;d.mods=mods;d.bonuses=gains;
  const row=data.levels[c.id].find(r=>r.level===level),limits=row.spellcasting||{},specific=row.specific||{};
  d.class={...c,masteryCount:modern?(specific.weapon_mastery||c.masteryCount):c.masteryCount};d.specific=specific;
  const racialHP=(d.race?.id==='hill-dwarf'||modern&&d.race?.race==='dwarf')?1:0;
  const draconic=(!modern&&c.id==='sorcerer'&&!subclass?.manual)||(modern&&subclass?.id==='draconic-sorcery'&&level>=3);
  const allFeats=[...d.originFeats.map(id=>data.feats[id]).filter(Boolean),...feats];
  const hpBonus=allFeats.reduce((n,f)=>n+(f.hpPerLevel||0),0);
  const rolls=Array.from({length:level-1},(_,i)=>b.hpMethod==='rolled'?b.hitRolls[i]||Math.floor(c.hitDie/2)+1:Math.floor(c.hitDie/2)+1);
  if(b.hpMethod==='rolled'&&b.hitRolls.length<level-1)issue(1,'hp-rolls');
  d.hp=c.hitDie+mods.con+racialHP+hpBonus+(draconic?1:0)+rolls.reduce((n,roll)=>n+Math.max(1,roll+mods.con+racialHP+hpBonus+(draconic?1:0)),0);
  d.hp=Math.max(level,d.hp);
  if(d.armor){const a=d.armor.armor_class;d.ac=a.base+(a.dex_bonus?Math.min(mods.dex,a.max_bonus??Infinity):0)+(d.hasShield?2:0)+(activeStyles.has('defense')?1:0)}
  else {d.ac=10+mods.dex+(d.hasShield?2:0);if(c.id==='barbarian')d.ac=Math.max(d.ac,10+mods.dex+mods.con+(d.hasShield?2:0));if(c.id==='monk'&&!d.hasShield)d.ac=Math.max(d.ac,10+mods.dex+mods.wis);if(draconic)d.ac=Math.max(d.ac,(modern?10+mods.cha:13)+mods.dex+(d.hasShield?2:0))}
  d.speed=d.race?.speed||b.custom.speed;if(d.armor?.str_minimum>scores.str&&(modern||d.race?.race!=='dwarf'))d.speed=Math.max(0,d.speed-10);
  if(c.id==='monk'&&!d.armor&&!d.hasShield&&level>=2)d.speed+=10+5*Math.floor((level-2)/4);
  if(c.id==='barbarian'&&level>=5&&d.armor?.armor_category!=='Heavy')d.speed+=10;
  d.speed+=allFeats.reduce((n,f)=>n+(f.speedBonus||0),0);
  const originSkillCount=d.originFeats.filter(id=>id==='skilled').length*3;
  if(originSkillCount&&b.featSkills.length!==originSkillCount)issue(3,'feat-skills');
  const extraSkills=[...(originSkillCount?b.featSkills:[]),...advancedSkillChoices];
  const previousSkills=d.proficientSkills.filter(id=>!d.originFeats.includes('skilled')||!d.builder.featSkills.slice(0,3).includes(id));
  if(new Set([...previousSkills,...extraSkills]).size!==previousSkills.length+extraSkills.length)issue(3,'duplicate-skills');
  d.proficientSkills=unique([...d.proficientSkills,...extraSkills]);
  const extraExpertiseCount=c.id==='rogue'?(level>=6?2:0):c.id==='bard'?(level>=10?4:level>=3?2:0):modern&&c.id==='ranger'?(level>=9?3:level>=2?1:0):modern&&c.id==='wizard'&&level>=2?1:0;
  const expertise=unique([...d.expertise,...b.extraExpertise.filter(x=>d.proficientSkills.includes(x)||!modern&&c.id==='rogue'&&x==='thieves-tools')]);
  if(modern&&c.id==='wizard'&&b.extraExpertise.some(id=>!['arcana','history','investigation','medicine','nature','religion'].includes(id)))issue(3,'extra-expertise');
  if(b.extraExpertise.length!==extraExpertiseCount||expertise.length!==d.expertise.length+extraExpertiseCount)issue(3,'extra-expertise');
  d.extraExpertiseCount=extraExpertiseCount;d.expertise=expertise;
  for(const s of data.skills)d.skills[s.id]=mods[s.ability]+(d.proficientSkills.includes(s.id)?pb:0)+(expertise.includes(s.id)?pb:0)+(c.id==='bard'&&level>=2&&!d.proficientSkills.includes(s.id)?Math.floor(pb/2):0);
  if(modern&&['thaumaturge','magician'].includes(b.order))for(const id of ['arcana',c.id==='cleric'?'religion':'nature'])d.skills[id]+=Math.max(1,mods.wis);
  for(const a of AB)d.saves[a]=mods[a]+(c.saves.includes(a)||c.id==='monk'&&level>=14?pb:0);
  d.passivePerception=10+d.skills.perception;d.initiative=mods.dex+(taken.has('alert')?pb:0);
  if(d.attack){d.attack.bonus+=(activeStyles.has('archery')&&d.items.find(i=>i.name===d.attack.name)?.weapon_range==='Ranged'&&!(c.id==='fighter'&&b.style==='archery')?2:0)+mods[d.attack.ability]-oldMods[d.attack.ability]+(d.attack.proficient?pb-2:0);const w=d.items.find(i=>i.name===d.attack.name);d.attack.damage=w.damage.damage_dice+sign(mods[d.attack.ability]+(b.style==='dueling'&&w.weapon_range!=='Ranged'&&!w.properties?.some(p=>p.index==='two-handed')?2:0))}
  const classFeatures=[];for(const r of data.levels[c.id].filter(r=>r.level<=level))for(const id of r.features)if(data.features[id])classFeatures.push(data.features[id]);
  const extras=d.features.filter(f=>Object.values(base.feats||{}).some(x=>x.name===f.name)||f.name.startsWith('Order:')||['Weapon Mastery','eldritch-mind','pact-of-the-blade','pact-of-the-chain','pact-of-the-tome'].includes(f.name));
  d.features=uniqueObjects([...classFeatures,...(subclass?.features.filter(f=>f.level<=level)||[]),...extras,...feats]);
  const ability=({bard:'cha',cleric:'wis',druid:'wis',sorcerer:'cha',warlock:'cha',wizard:'int',paladin:'cha',ranger:'wis'})[c.id];
  const slots=Object.fromEntries(Array.from({length:9},(_,i)=>[i+1,limits['spell_slots_level_'+(i+1)]||0]));
  const maxSpellLevel=Math.max(0,...Object.keys(slots).filter(k=>slots[k]>0).map(Number));
  const caster=!!ability&&(maxSpellLevel>0||limits.cantrips_known>0);
  let always=modern?(c.id==='ranger'?['hunters-mark']:c.id==='druid'?['speak-with-animals']:[]):[];
  let expanded=[];
  if(!modern&&subclass){const granted=(subclass.spells||[]).filter(s=>s.level<=level).map(s=>s.id);if(c.id==='warlock')expanded=granted;else always.push(...granted)}
  if(modern&&subclass)always.push(...modernSubclassSpells(subclass.id,level,b.landType));
  if(modern&&c.id==='paladin'&&level>=2)always.push('divine-smite');
  always=unique(always).filter(id=>data.spells.some(s=>s.index===id));
  const spellMap=new Map(data.spells.map(s=>[s.index,s]));
  const spellAllowed=s=>s.classes.includes(c.id)||expanded.includes(s.index)||b.bonusSpells.includes(s.index);
  const available=data.spells.filter(s=>s.level<=maxSpellLevel&&spellAllowed(s));
  const cantrips=b.cantrips.filter(id=>spellMap.get(id)?.level===0&&spellAllowed(spellMap.get(id)));
  const known=b.known.filter(id=>spellMap.get(id)?.level>0&&spellMap.get(id).level<=maxSpellLevel&&spellAllowed(spellMap.get(id)));
  const cantripCount=(limits.cantrips_known||0)+(modern&&['thaumaturge','magician'].includes(b.order)?1:0);
  const knownCount=c.id==='wizard'?6+(level-1)*2:modern?0:limits.spells_known||0;
  const preparedCount=caster?(modern?limits.prepared_spells||0:['cleric','druid','wizard','paladin'].includes(c.id)?Math.max(1,(c.id==='paladin'?Math.floor(level/2):level)+mods[ability]):0):0;
  const prepared=b.prepared.filter(id=>spellMap.get(id)?.level>0&&spellMap.get(id).level<=maxSpellLevel&&(c.id==='wizard'?known.includes(id):spellAllowed(spellMap.get(id)))&&!always.includes(id));
  if(cantrips.length!==cantripCount)issue(5,'cantrips');if(known.length!==(caster?knownCount:0))issue(5,'known');if(prepared.length!==preparedCount)issue(5,'prepared');
  const arcanumLevels=c.id==='warlock'?[6,7,8,9].filter((n,i)=>level>=11+i*2):[];
  const arcanum=b.arcanum.filter(id=>arcanumLevels.includes(spellMap.get(id)?.level)&&spellMap.get(id).classes.includes('warlock'));
  if(arcanum.length!==arcanumLevels.length||unique(arcanum.map(id=>spellMap.get(id).level)).length!==arcanumLevels.length)issue(5,'arcanum');
  d.cantrips=cantrips;d.known=known;d.prepared=prepared;d.alwaysPrepared=always;d.activeSpells=unique([...cantrips,...(modern||preparedCount?prepared:known),...always,...arcanum]);d.arcanumLevels=arcanumLevels;d.availableSpells=available;d.maxSpellLevel=maxSpellLevel;
  d.casting=caster?{ability,dc:8+pb+mods[ability],attack:pb+mods[ability],slots:slots[1],slotTable:slots,pact:c.id==='warlock',cantripCount,knownCount,preparedCount}:null;
  d.racialSpells=unique([...d.racialSpells,...ancestrySpells(d.race,level,modern)]).filter(id=>spellMap.has(id));
  d.feats=feats;d.advancementLevels=advancementLevels(c.id,modern).filter(n=>n<=level);
  if(level>=start&&!subclass)issue(1,'subclass');
  d.masteries=b.masteries.filter(id=>d.masteryOptions.includes(id));
  if(modern&&d.masteries.length!==d.class.masteryCount)issue(3,'masteries');
  if(['paladin','ranger'].includes(c.id)&&level>=2&&!b.style)issue(3,'style');
  if(level>1&&!b.advancedChoices)issue(3,'advanced-choices');
  const removed=new Set(['cantrips','known','prepared','score-range','masteries','background','background-bonuses','feat-skills',...(b.humanFeat==='skilled'&&b.originFeat==='skilled'?['repeat-feat']:[])]);
  d.issues=[...d.issues.filter(i=>!removed.has(i.code)),...extraIssues];
  if(customBackground&&customBackground.skills.length!==2)d.issues.push({step:1,code:'background'});
  if(modern){const allowed=customBackground?.abilities.length?customBackground.abilities:d.background?.abilities||AB,values=Object.values(b.backgroundBonuses),p=values.filter(x=>x>0).sort().join();if(values.reduce((n,x)=>n+x,0)!==3||!['1,2','1,1,1'].includes(p)||AB.some(a=>b.backgroundBonuses[a]&&!allowed.includes(a)))d.issues.push({step:2,code:'background-bonuses'})}
  else if(b.background==='custom'&&(!b.backgroundName||b.backgroundSkills.length!==2||!b.backgroundFeature))d.issues.push({step:1,code:'background'});
  d.review=d.issues.length?'incomplete':b.profile==='custom'||d.race?.manual||customBackground||subclass?.manual||allFeats.some(f=>f.manual)||b.bonusSpells.length||level>1?'manual-review':'ready';
  d.metrics={hpMax:d.hp,ac:d.ac,proficiency:pb,hitDie:c.hitDie,level,slots,warlock:c.id==='warlock',resources:resources(c.id,level,mods,pb,modern,specific),spellDC:d.casting?.dc||null};
  return d;
 }
 function sheet(raw){
  const d=derive(raw),b=d.builder,data=d.catalog,spellMap=new Map(data.spells.map(s=>[s.index,s])),initial=makeBase(data).sheet({...b,background:data.options.some(x=>x.type==='background'&&x.id===b.background)?'custom':b.background});
  const list=a=>a.map(id=>spellMap.get(id)?.name||id).join(', ');
  return {...initial,currency:initial.currency+(b.currencyNotes?'\n'+b.currencyNotes:''),level:b.level,ancestry_name:d.race?.manual?d.race.name:initial.ancestry_name,class:d.class.name+(d.subclass?' · '+d.subclass:''),background:d.background?.name||initial.background,abilities:AB.map(a=>a.toUpperCase()+' '+d.scores[a]+' ('+sign(d.mods[a])+')').join(' · '),combat:'HP '+d.hp+' · AC '+d.ac+' · Initiative '+sign(d.initiative)+' · Speed '+d.speed+' ft'+(d.swim?' · Swim '+d.swim+' ft':'')+(d.fly?' · Fly '+d.fly+' ft':'')+' · Proficiency +'+d.proficiency+'\nSaves: '+AB.map(a=>a.toUpperCase()+' '+sign(d.saves[a])).join(', ')+(d.attack?'\n'+d.attack.name+': '+sign(d.attack.bonus)+' to hit; '+d.attack.damage+' '+d.attack.type:''),skills:data.skills.map(s=>s.name+' '+sign(d.skills[s.id])+(d.expertise.includes(s.id)?' (expertise)':d.proficientSkills.includes(s.id)?' (proficient)':'')).join('\n')+'\nPassive Perception '+d.passivePerception,features:limitText(d.features.map(f=>f.name+'\n'+f.description).join('\n\n')+(b.advancedChoices?'\n\nTable choices / sources:\n'+b.advancedChoices:'')+(b.featureChoice?'\n\n'+b.featureChoice:'')+(b.backgroundFeature?'\n\nBackground:\n'+b.backgroundFeature:'')),spells:(d.casting?'Spell DC '+d.casting.dc+' · Attack '+sign(d.casting.attack)+'\n'+(d.casting.pact?'Pact slots (short rest): ':'Spell slots (long rest): ')+Object.entries(d.casting.slotTable).filter(([k,n])=>n).map(([k,n])=>'L'+k+': '+n).join(' · ')+'\n':'')+list(d.activeSpells)+(d.racialSpells.length?'\nAncestry ('+d.racialCastingAbility.toUpperCase()+', DC '+(8+d.proficiency+d.mods[d.racialCastingAbility])+'): '+list(d.racialSpells):'')+d.featMagic.map(f=>'\nMagic Initiate ('+f.list+', '+f.ability.toUpperCase()+'): '+list([...f.cantrips,f.spell].filter(Boolean))+'; 1 free level-one casting / long rest').join('')+(d.tomeCantrips.length?'\nBook of Shadows: '+list([...d.tomeCantrips,...d.tomeRituals]):'')+(d.class.id==='wizard'?'\nSpellbook: '+list(d.known):''),metrics:d.metrics,builder:b,builderReview:d.review};
 }
 return {normalize,derive,sheet,catalog,styles:makeBase(base).styles};
}
const uniqueObjects=items=>[...new Map(items.map(f=>[f.id||f.name,f])).values()];
const limitText=s=>s.length>9000?s.slice(0,8800)+'\n\n[Continued in the Rules catalog; all selected features remain in the builder.]':s;
function modernSubclassSpells(id,n,land){
 const maps={'life-domain':{3:['aid','bless','cure-wounds','lesser-restoration'],5:['mass-healing-word','revivify'],7:['aura-of-life','death-ward'],9:['greater-restoration','mass-cure-wounds']},'fiend-patron':{3:['burning-hands','command','scorching-ray','suggestion'],5:['fireball','stinking-cloud'],7:['fire-shield','wall-of-fire'],9:['geas','insect-plague']},'oath-of-devotion':{3:['protection-from-evil-and-good','shield-of-faith'],5:['aid','zone-of-truth'],9:['beacon-of-hope','dispel-magic'],13:['freedom-of-movement','guardian-of-faith'],17:['commune','flame-strike']},'draconic-sorcery':{3:['alter-self','chromatic-orb','command','dragons-breath'],5:['fear','fly'],7:['arcane-eye','charm-monster'],9:['legend-lore','summon-dragon']}};
 if(id==='circle-of-the-land')maps[id]=({arid:{3:['blur','burning-hands','fire-bolt'],5:['fireball'],7:['blight'],9:['wall-of-stone']},polar:{3:['fog-cloud','hold-person','ray-of-frost'],5:['sleet-storm'],7:['ice-storm'],9:['cone-of-cold']},temperate:{3:['misty-step','shocking-grasp','sleep'],5:['lightning-bolt'],7:['freedom-of-movement'],9:['tree-stride']},tropical:{3:['acid-splash','ray-of-sickness','web'],5:['stinking-cloud'],7:['polymorph'],9:['insect-plague']}})[land];
 return Object.entries(maps[id]||{}).filter(([level])=>Number(level)<=n).flatMap(([,spells])=>spells);
}
function ancestrySpells(r,n,modern){
 if(!r)return [];const out=[];
 if(r.id.replace(/^compat2024-/,'')==='genasi-water-2015'&&n>=3)out.push('create-or-destroy-water');
 if(r.id.replace(/^compat2024-/,'')==='genasi-fire-2015'&&n>=3)out.push('burning-hands');
 if(!modern&&r.race==='tiefling'){if(n>=3)out.push('hellish-rebuke');if(n>=5)out.push('darkness')}
 if(modern){const sets={'2024-elven-lineage-drow':['faerie-fire','darkness'],'2024-elven-lineage-high-elf':['detect-magic','misty-step'],'2024-elven-lineage-wood-elf':['longstrider','pass-without-trace'],'2024-fiendish-legacy-abyssal':['ray-of-sickness','hold-person'],'2024-fiendish-legacy-chthonic':['false-life','ray-of-enfeeblement'],'2024-fiendish-legacy-infernal':['hellish-rebuke','darkness']};if(sets[r.id]){if(n>=3)out.push(sets[r.id][0]);if(n>=5)out.push(sets[r.id][1])}}
 return out;
}
function resources(id,level,mods,pb,modern,s){
 const out=[],add=(id,name,max,rest)=>out.push({id,name,max:Math.max(0,max),rest});
 if(id==='barbarian')add('rage','Rage',s.rage_count||2,'long');
 if(id==='fighter'){add('second-wind','Second Wind',modern?(level>=10?4:level>=4?3:2):1,modern?'long':'short');if(level>=2)add('action-surge','Action Surge',level>=17?2:1,'short')}
 if(modern&&['fighter','barbarian','cleric'].includes(id)){const r=out.find(r=>r.id===({fighter:'second-wind',barbarian:'rage',cleric:'channel'})[id]);if(r)r.shortRecovery=1}
 if(id==='bard')add('inspiration','Bardic Inspiration',Math.max(1,mods.cha),level>=5?'short':'long');
 if(id==='monk'&&level>=2)add('focus','Ki / Focus Points',level,'short');
 if(id==='sorcerer'&&level>=2)add('sorcery','Sorcery Points',level,'long');
 if(id==='cleric'&&level>=2)add('channel','Channel Divinity',modern?(level>=18?4:level>=6?3:2):(level>=18?3:level>=6?2:1),modern?'long':'short');
 if(id==='paladin')add('lay-on-hands','Lay on Hands',level*5,'long');
 return out;
}
