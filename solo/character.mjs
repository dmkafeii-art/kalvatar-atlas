import { ATTRIBUTES, validateAttributes, resolveCheck, secureD20 } from './rules.mjs?v=3';

export const DEFAULT_ATTRIBUTES = Object.freeze({might:1,finesse:1,endurance:0,intellect:2,insight:3,presence:-1});
export const PROFESSIONS = Object.freeze({
  hunter:{name:['Aspirante a Hunter','Hunter aspirant'],trained:['awareness','survival']},
  sailor:{name:['Marinero','Sailor'],trained:['athletics','navigation']},
  scholar:{name:['Aprendiz erudito','Scholar apprentice'],trained:['investigation','lore']},
  merchant:{name:['Mercader','Merchant'],trained:['persuasion','trade']},
  smuggler:{name:['Contrabandista','Smuggler'],trained:['stealth','deception']},
  guard:{name:['Guardia','Guard'],trained:['athletics','awareness']},
  healer:{name:['Sanador aprendiz','Apprentice healer'],trained:['medicine','insight']},
  artisan:{name:['Artesano','Artisan'],trained:['craft','investigation']},
  clerk:{name:['Escribiente','Clerk'],trained:['lore','investigation']},
  custom:{name:['Profesión personalizada','Custom profession'],trained:[]}
});
export const BACKGROUNDS=Object.freeze({
  commoner:['Origen humilde','Humble origins'],
  traveler:['Viajero','Traveler'],
  guild:['Familia de artesanos','Artisan family'],
  noble:['Crianza noble','Noble upbringing'],
  exile:['Exiliado','Exile'],
  orphan:['Huérfano','Orphan'],
  custom:['Personalizado','Custom']
});
export const SEXES=Object.freeze({unspecified:['Sin especificar','Unspecified'],female:['Mujer','Woman'],male:['Hombre','Man']});
export const ORIENTATIONS=Object.freeze({unspecified:['Sin especificar','Unspecified'],hetero:['Heterosexual','Heterosexual'],bi:['Bisexual','Bisexual'],homo:['Homosexual','Homosexual']});
export const DEATH_MODES=Object.freeze({
  checkpoint:['Último punto de guardado','Last checkpoint'],
  consequences:['Derrota con consecuencias','Defeat with consequences'],
  permanent:['Muerte permanente','Permadeath']
});
export const SKILLS=Object.freeze({
  awareness:{attribute:'insight',label:['Percepción','Awareness']},
  investigation:{attribute:'intellect',label:['Investigación','Investigation']},
  persuasion:{attribute:'presence',label:['Persuasión','Persuasion']},
  intimidation:{attribute:'presence',label:['Intimidación','Intimidation']},
  survival:{attribute:'insight',label:['Supervivencia','Survival']},
  athletics:{attribute:'might',label:['Atletismo','Athletics']},
  navigation:{attribute:'intellect',label:['Navegación','Navigation']},
  lore:{attribute:'intellect',label:['Erudición','Lore']},
  trade:{attribute:'presence',label:['Comercio','Trade']},
  stealth:{attribute:'finesse',label:['Sigilo','Stealth']},
  deception:{attribute:'presence',label:['Engaño','Deception']},
  medicine:{attribute:'intellect',label:['Medicina','Medicine']},
  insight:{attribute:'insight',label:['Intuición','Insight']},
  craft:{attribute:'finesse',label:['Artesanía','Craft']}
});
// How a fight is rolled. Not skills to choose on the sheet: whoever has an adventuring class, or a trade that
// hardens the body, is trained in them.
export const ARMS=Object.freeze({
  melee:{attribute:'might',label:['Combate con fuerza','Strong fighting']},
  nimble:{attribute:'finesse',label:['Combate ágil','Nimble fighting']},
  aim:{attribute:'finesse',label:['Puntería','Aim']}
});
export const CHECKS=Object.freeze({...SKILLS,...ARMS});
function clean(value,max,required=false){
  if(typeof value!=='string'||value.length>max)throw new TypeError('Invalid text');
  const s=value.trim();if(required&&!s)throw new TypeError('Required field');return s;
}
export const ADVENTURE_CLASSES=Object.freeze({fighter:['Guerrero','Fighter'],barbarian:['Bárbaro','Barbarian'],bard:['Bardo','Bard'],cleric:['Clérigo','Cleric'],druid:['Druida','Druid'],monk:['Monje','Monk'],paladin:['Paladín','Paladin'],ranger:['Explorador','Ranger'],rogue:['Pícaro','Rogue'],sorcerer:['Hechicero','Sorcerer'],warlock:['Brujo','Warlock'],wizard:['Mago','Wizard'],artificer:['Artífice','Artificer']});
export function normalizeAdventure(input){
  if(input==null)return null;
  if(!Object.hasOwn(ADVENTURE_CLASSES,input.class)||!Number.isInteger(input.level)||input.level<1||input.level>20)throw new TypeError('Invalid adventure profile');
  return {class:input.class,level:input.level,capabilities:clean(input.capabilities??'',600)};
}
// Optional reviewed sheet. Scores and training are explicitly selected by the player;
// derived bonuses are always server-owned. No equipment or powers granted.
export function normalizeAdvanced(input,adventure){
 if(input==null)return null;
 if(!adventure||!input||typeof input!=='object'||Array.isArray(input)||Object.keys(input).some(k=>!['scores','maxHp','trained','subclass'].includes(k)))throw new TypeError('Invalid advanced profile');
 const a=input.scores;
 if(!a||typeof a!=='object'||Array.isArray(a)||Object.keys(a).length!==ATTRIBUTES.length||!ATTRIBUTES.every(k=>Number.isInteger(a[k])&&a[k]>=1&&a[k]<=30))throw new TypeError('Invalid advanced scores');
 if(!Number.isInteger(input.maxHp)||input.maxHp<1||input.maxHp>999||!Array.isArray(input.trained)||input.trained.length>Object.keys(SKILLS).length||input.trained.some(k=>!Object.hasOwn(SKILLS,k))||new Set(input.trained).size!==input.trained.length)throw new TypeError('Invalid advanced health or training');
 return {scores:Object.fromEntries(ATTRIBUTES.map(k=>[k,a[k]])),maxHp:input.maxHp,trained:[...input.trained],subclass:clean(input.subclass??'',80)};
}
export function effectiveAttributes(c){return c.advanced?Object.fromEntries(ATTRIBUTES.map(k=>[k,Math.floor((c.advanced.scores[k]-10)/2)])):c.attributes}
export function effectiveTraining(c){return c.advanced?.trained||c.trained}
export function proficiencyBonus(c){return c.advanced?2+Math.floor((c.adventure.level-1)/4):TRAINING_BONUS}
export function characterMaxHealth(c){return c.advanced?.maxHp??(10+2*c.attributes.endurance)}
// Profession grants its fixed training; the player may choose enough additional
// skills to make four total. No duplicated or client-supplied derived bonuses.
export const MAX_SHEET_REFERENCE=2400;
export const MAX_TRAINED_SKILLS=4;
export const TRAINING_BONUS=2;
export function electiveTraining(profession,input=[]){
  const base=PROFESSIONS[profession]?.trained;
  if(!base||!Array.isArray(input)||input.length>MAX_TRAINED_SKILLS-base.length||
     input.some(s=>typeof s!=='string'||!Object.hasOwn(SKILLS,s)||base.includes(s))||
     new Set(input).size!==input.length)throw new TypeError('Invalid skill training');
  return Object.keys(SKILLS).filter(s=>input.includes(s));
}
export function skillBonus(character,skill,practice=0){
  if(!Object.hasOwn(CHECKS,skill))throw new TypeError('Unknown skill');
  const attribute=character.advanced&&skill==='medicine'?'insight':CHECKS[skill].attribute,attributeModifier=effectiveAttributes(character)[attribute];
  const known=effectiveTraining(character)||[],trained=Object.hasOwn(ARMS,skill)?Boolean(character.adventure)||['athletics','stealth','survival'].some(k=>known.includes(k)):known.includes(skill);
  const proficiency=trained?proficiencyBonus(character):0;
  return {attribute,attributeModifier,proficiency,...(practice?{practice}:{}),modifier:attributeModifier+proficiency+practice};
}
// The quiz records only validated choices, not arbitrary lore, rewards, or NPC identities.
export const LIFE_PATH_CHOICES=Object.freeze({
  family:Object.freeze(['farm','trade','sea','craft','guard','faith','noble','scholar','labor','unknown','dockwork','inn','herd','healer','performer','miners']),
  guardian:Object.freeze(['parents','kin','orphanage','caretaker','community','alone','crew','elder','foster','temple']),
  childhood:Object.freeze(['streets','fields','docks','barracks','page','temple','workshop','books','wander','inn','caravan','market','mines','infirmary','stage','orphanage']),
  talent:Object.freeze(['strong','quick','curious','observant','charming','resourceful','gentle','direction','bargain','stories','patient','quiet']),
  mentor:Object.freeze(['hunter','sailor','guard','scholar','merchant','healer','artisan','rogue','self','cartographer','performer','priest','mercenary','relative','scribe']),
  event:Object.freeze(['rescue','loss','journey','discovery','injustice','mistake','trade','ordinary','escape','debt','reunion','promise','invitation','apprentice']),
  ambition:Object.freeze(['home','wealth','explore','protect','renown','truth','belong','freedom','missing','repay','mastery','crew','duty','reconcile','custom']),
});
export function normalizeLifePath(profile){
 if(profile==null)return null;
 if(typeof profile!=='object'||Array.isArray(profile)||Object.keys(profile).length!==Object.keys(LIFE_PATH_CHOICES).length)throw new TypeError('Invalid life path');
 const result={};
 for(const [key,allowed] of Object.entries(LIFE_PATH_CHOICES)){
  if(!Object.hasOwn(profile,key)||!allowed.includes(profile[key]))throw new TypeError('Invalid life path choice');
  result[key]=profile[key];
 }
 if(result.childhood==='orphanage'&&result.guardian!=='orphanage'||result.family==='unknown'&&result.guardian==='parents')throw new TypeError('Inconsistent life path');
 return result;
}
export function createCharacter(input){
  if(!input||!Object.hasOwn(PROFESSIONS,input.profession)||!Object.hasOwn(BACKGROUNDS,input.background)||!Object.hasOwn(DEATH_MODES,input.deathMode))throw new TypeError('Invalid character selection');
  const sex=input.sex??'unspecified',orientation=input.orientation??'unspecified';
  if(!Object.hasOwn(SEXES,sex)||!Object.hasOwn(ORIENTATIONS,orientation))throw new TypeError('Invalid identity selection');
  const attributes=validateAttributes(input.attributes),electiveSkills=electiveTraining(input.profession,input.electiveSkills??[]),lifePath=normalizeLifePath(input.lifePath);
  const adventure=input.adventure==null?null:normalizeAdventure(input.adventure),advanced=normalizeAdvanced(input.advanced,adventure);
  const sheetReference=clean(input.sheetReference===undefined?'':input.sheetReference,MAX_SHEET_REFERENCE).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g,'');
  return {name:clean(input.name,60,true),ancestry:clean(input.ancestry,80,true),sex,orientation,pronouns:clean(input.pronouns??'',60),appearance:clean(input.appearance,600),profession:input.profession,customProfession:input.profession==='custom'?clean(input.customProfession,80,true):'',background:input.background,customBackground:input.background==='custom'?clean(input.customBackground,80,true):'',bio:clean(input.bio,1600),goal:clean(input.goal,300),deathMode:input.deathMode,attributes,...(lifePath?{lifePath}:{}),...(adventure?{adventure}:{}),...(advanced?{advanced}:{}),...(sheetReference?{sheetReference}:{}),...(electiveSkills.length?{electiveSkills}:{}),trained:[...PROFESSIONS[input.profession].trained,...electiveSkills]};
}
// A reviewed source sheet is only private narrative reference, never a rules or inventory source.
export function sheetRecall(reference,query='',max=650){
 if(typeof reference!=='string'||!reference.trim())return '';
 const tokenize=value=>String(value).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().match(/[a-z0-9]{4,}/g)||[];
 const terms=new Set(tokenize(query)),stop=new Set(['what','with','that','from','this','have','como','para','tengo','puedo','quiero','sobre','personaje','character']);
 for(const t of stop)terms.delete(t);
 const lines=reference.slice(0,MAX_SHEET_REFERENCE).split(/\n+/).map(x=>x.trim()).filter(Boolean);
 const ranked=lines.map((text,index)=>({text,index,score:tokenize(text).filter(x=>terms.has(x)).length})).sort((a,b)=>b.score-a.score||a.index-b.index);
 const selected=[];let length=0;
 for(const row of ranked){const room=max-length-(selected.length?1:0);if(room<40)break;const part=row.text.slice(0,room);selected.push({...row,text:part});length+=part.length+(selected.length>1?1:0)}
 return selected.map(x=>x.text).join('\n').slice(0,max);
}
export function skillCheck(character,skill,{dc=13,mode='normal',practice=0,rollD20=secureD20}={}){
  if(!Object.hasOwn(CHECKS,skill))throw new TypeError('Unknown skill');
  const c=createCharacter(character);
  const bonus=skillBonus(c,skill,practice);
  return {...resolveCheck({attribute:bonus.attributeModifier,trained:bonus.proficiency>0,...(c.advanced?{proficiency:bonus.proficiency}:{}),practice,dc,mode,rollD20}),...bonus,skill};
}


export const NARRATIVE_OPTIONS=Object.freeze({
 rating:{pg:['PG · Ligero','PG · Light'],pg13:['PG-13 · Aventura','PG-13 · Adventure'],mature:['Adulto · Fantasía oscura (18+)','Mature · Dark fantasy (18+)']},
 romance:{off:['Desactivado','Off'],light:['Romance ligero','Light romance'],private:['Romance adulto discreto','Adult romance, by suggestion']},
 violence:{off:['Evitar combate narrado','Avoid narrated combat'],light:['Ligera','Light'],standard:['Fantasía tradicional','Standard fantasy'],intense:['Intensa, no gráfica','Intense, non-graphic']},
 narrator:{classic:['El Cronista','The Chronicler'],cinematic:['El Cinematógrafo','The Cinematographer'],witty:['El Bardo','The Bard'],grim:['El Testigo Sombrío','The Grim Witness'],poetic:['El Poeta','The Poet']},
 interlude:{auto:['Según el narrador','Match narrator'],serious:['Discreto y romántico','Discreet and romantic'],witty:['Pícaro y gracioso','Playful and witty']}
});
export const NARRATIVE_TOPICS=Object.freeze({language:['Lenguaje vulgar','Strong language'],alcohol:['Alcohol y tabernas','Alcohol and taverns'],horror:['Horror psicológico','Psychological horror'],tragedy:['Muerte y tragedia','Death and tragedy'],complexity:['Dilemas morales','Moral dilemmas'],npcRomance:['Iniciativa romántica de NPC adultos','Romantic initiative from adult NPCs']});
export function narrativePreset(rating='pg13'){
 if(typeof rating!=='string'||!Object.hasOwn(NARRATIVE_OPTIONS.rating,rating))throw new TypeError('Invalid rating');
 return {rating,romance:rating==='pg'?'off':rating==='mature'?'private':'light',violence:rating==='pg'?'light':rating==='mature'?'intense':'standard',narrator:'classic',interlude:'auto',adultPlayer:false,adultCharacter:false,topics:{language:rating==='mature',alcohol:rating!=='pg',horror:rating==='mature',tragedy:rating!=='pg',complexity:rating!=='pg',npcRomance:false}};
}
export function normalizeNarrative(input){
 if(input===undefined)return narrativePreset();
 if(!input||typeof input!=='object'||Array.isArray(input))throw new TypeError('Invalid narrative preferences');
 const p=narrativePreset(input.rating??'pg13');
 for(const [key,options] of Object.entries(NARRATIVE_OPTIONS)){
  const value=input[key]??p[key];if(typeof value!=='string'||!Object.hasOwn(options,value))throw new TypeError('Invalid narrative '+key);p[key]=value;
 }
 for(const key of ['adultPlayer','adultCharacter']){if(input[key]!==undefined&&typeof input[key]!=='boolean')throw new TypeError('Invalid adult confirmation');p[key]=input[key]===true}
 if(input.topics!==undefined&&(!input.topics||typeof input.topics!=='object'||Array.isArray(input.topics)))throw new TypeError('Invalid topics');
 for(const key of Object.keys(NARRATIVE_TOPICS)){const value=input.topics?.[key];if(value!==undefined&&typeof value!=='boolean')throw new TypeError('Invalid topic');if(value!==undefined)p.topics[key]=value}
 if(p.rating==='mature'&&!p.adultPlayer)p.rating='pg13';
 if(p.romance==='private'&&!(p.rating==='mature'&&p.adultPlayer&&p.adultCharacter))p.romance='light';
 if(p.rating!=='mature'&&p.violence==='intense')p.violence='standard';
 if(p.rating==='pg'){if(p.romance==='private')p.romance='light';if(p.violence==='standard')p.violence='light';p.topics.language=false;p.topics.horror=false;}
 if(p.romance==='off')p.topics.npcRomance=false;
 return p;
}
export function privacyInterlude(p,turn,lang='en'){
 p=normalizeNarrative(p);if(p.romance!=='private')return null;
 const witty=p.interlude==='witty'||(p.interlude==='auto'&&p.narrator==='witty');
 const pool=witty?[
 ['Hay cosas que no pertenecen al Atlas.','Some things are not meant for the Atlas.'],
 ['Hasta los dioses saben cuándo mirar hacia otro lado.','Even the gods know when to look away.'],
 ['El bardo tendrá que improvisar esta parte.','The bards will have to improvise this part.'],
 ['El narrador encuentra el techo fascinante.','The narrator suddenly finds the ceiling fascinating.'],
 ['Por una vez, el mundo puede esperar.','For once, the world can wait.']
 ]:[
 ['Por un momento, el mundo les pertenece.','For a moment, the world belongs to them.'],
 ['El resto de esta historia les pertenece.','The rest of this story is theirs.'],
 ['La noche guarda sus propios secretos.','The night keeps its own secrets.']
 ];
 const variants={
 classic:[['El resto queda entre ustedes.','The rest stays between you.'],['Algunas páginas se escriben en privado.','Some pages are written in private.']],
 cinematic:[['La luz de las velas se desvanece.','The candlelight fades.'],['La ciudad sigue respirando al otro lado de la ventana.','Beyond the window, the city breathes on.']],
 grim:[['Incluso un mundo cruel concede momentos de paz.','Even a cruel world grants moments of peace.'],['Esta noche, el silencio es bondadoso.','Tonight, silence is kind.']],
 poetic:[['La noche guarda aquello que las palabras no alcanzan.','The night keeps what words cannot hold.'],['Hasta las estrellas saben guardar secretos.','Even the stars know how to keep a secret.']]
 };
 const choices=p.interlude==='auto'&&!witty?[...pool,...(variants[p.narrator]||[])]:pool;
 return choices[Math.abs(Math.trunc(turn)||0)%choices.length][lang==='es'?0:1];
}

