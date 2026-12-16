import { ATTRIBUTES, validateAttributes, resolveCheck, secureD20 } from './rules.mjs?v=1';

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
  fisherman:{name:['Pescador','Fisher'],trained:['survival','navigation']},
  porter:{name:['Estibador','Dockworker'],trained:['athletics','craft']},
  shipwright:{name:['Carpintero naval','Shipwright'],trained:['craft','investigation']},
  smith:{name:['Herrero','Blacksmith'],trained:['craft','athletics']},
  tailor:{name:['Sastre','Tailor'],trained:['craft','trade']},
  cook:{name:['Cocinero','Cook'],trained:['craft','survival']},
  innkeeper:{name:['Tabernero','Innkeeper'],trained:['insight','trade']},
  farmer:{name:['Agricultor','Farmer'],trained:['survival','craft']},
  miner:{name:['Minero','Miner'],trained:['athletics','awareness']},
  scout:{name:['Explorador','Scout'],trained:['awareness','stealth']},
  cartographer:{name:['Cartógrafo','Cartographer'],trained:['navigation','investigation']},
  courier:{name:['Mensajero','Courier'],trained:['navigation','awareness']},
  performer:{name:['Artista itinerante','Traveling performer'],trained:['persuasion','insight']},
  diplomat:{name:['Diplomático aprendiz','Apprentice diplomat'],trained:['persuasion','lore']},
  interpreter:{name:['Intérprete','Interpreter'],trained:['lore','insight']},
  apothecary:{name:['Boticario','Apothecary'],trained:['medicine','craft']},
  alchemist:{name:['Aprendiz de alquimista','Alchemist apprentice'],trained:['craft','lore']},
  acolyte:{name:['Acólito','Acolyte'],trained:['lore','medicine']},
  mercenary:{name:['Mercenario','Mercenary'],trained:['athletics','survival']},
  investigator:{name:['Investigador','Investigator'],trained:['investigation','insight']},
  pickpocket:{name:['Carterista','Pickpocket'],trained:['stealth','deception']},
  beastkeeper:{name:['Cuidador de animales','Animal keeper'],trained:['survival','insight']},
  jeweler:{name:['Joyero','Jeweler'],trained:['craft','trade']},
  bookkeeper:{name:['Contable','Bookkeeper'],trained:['trade','investigation']},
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

// Draft RPG aptitudes, not biological laws or official Atlas statistics.
// Pick one +1 from a lineage's suggested pair; custom and human characters choose freely.
// No aptitude is inferred from free-text ancestry. Existing saves without a recorded aptitude stay unchanged.
const APTITUDES = Object.freeze({
  aethyn:['finesse','insight'], cindren:['endurance','might'], galven:['endurance','finesse'],
  liriath:['endurance','insight'], florians:['insight','finesse'], vorthani:['might','endurance'],
  tarvan:['might','endurance'], pocchin:['finesse','presence'], sporrn:['endurance','insight'],
  'coral-peoples':['endurance','finesse'], dragonborn:['might','endurance'], dwarves:['endurance','might'],
  elves:['finesse','insight'], gnomes:['intellect','finesse'], goblinoids:['finesse','endurance'],
  goliaths:['might','endurance'], 'half-elves':['presence','insight'], halflings:['finesse','insight'],
  kobolds:['finesse','intellect'], lizardfolk:['endurance','insight'], marked:['presence','insight'],
  orcs:['might','endurance'], kalashtar:['insight','intellect'], warforged:['endurance','might'],
  shifters:['finesse','insight'], 'cat-kin':['finesse','insight'], 'pride-kin':['might','presence'],
  'ivory-kin':['might','endurance'], centaurs:['might','endurance']
});
export function ancestryAptitudes(people){
  return Object.hasOwn(APTITUDES,people) ? [...APTITUDES[people]] : [...ATTRIBUTES];
}
export function effectiveAttributes(character){
  const base=validateAttributes(character.attributes);
  const aptitude=character.aptitude;
  if(aptitude==null)return {...base};
  if(!ancestryAptitudes(character.origin?.people).includes(aptitude))throw new TypeError('Invalid lineage aptitude');
  return {...base,[aptitude]:base[aptitude]+1};
}
// Public, verified origins only. A birthplace need not be an implemented starting scene.
export function homelandOptions(data){
  const known=new Map((data.homelands||[]).map(h=>[h.id,h]));
  for(const s of data.starts||[])if(s.entry&&s.status!=='blocked'&&s.region&&!known.has(s.id))
    known.set(s.id,{id:s.id,entry:s.entry,name:s.name,region:s.region});
  return [...known.values()];
}

function clean(value,max,required=false){
  if(typeof value!=='string'||value.length>max)throw new TypeError('Invalid text');
  const s=value.trim();if(required&&!s)throw new TypeError('Required field');return s;
}
export function createCharacter(input){
  if(!input||!Object.hasOwn(PROFESSIONS,input.profession)||!Object.hasOwn(BACKGROUNDS,input.background)||!Object.hasOwn(DEATH_MODES,input.deathMode))throw new TypeError('Invalid character selection');
  const sex=input.sex??'unspecified',orientation=input.orientation??'unspecified';
  if(!Object.hasOwn(SEXES,sex)||!Object.hasOwn(ORIENTATIONS,orientation))throw new TypeError('Invalid identity selection');
  const attributes=validateAttributes(input.attributes);
  return {name:clean(input.name,60,true),ancestry:clean(input.ancestry,80,true),sex,orientation,pronouns:clean(input.pronouns??'',60),appearance:clean(input.appearance,600),profession:input.profession,customProfession:input.profession==='custom'?clean(input.customProfession,80,true):'',background:input.background,customBackground:input.background==='custom'?clean(input.customBackground,80,true):'',bio:clean(input.bio,1600),goal:clean(input.goal,300),deathMode:input.deathMode,attributes,trained:[...PROFESSIONS[input.profession].trained]};
}
export function skillCheck(character,skill,{dc=13,mode='normal',rollD20=secureD20}={}){
  if(!Object.hasOwn(SKILLS,skill))throw new TypeError('Unknown skill');
  const c=createCharacter(character);
  const attribute=SKILLS[skill].attribute;
  return {...resolveCheck({attribute:c.attributes[attribute],aptitudeBonus:effectiveAttributes(character)[attribute]-c.attributes[attribute],trained:c.trained.includes(skill),dc,mode,rollD20}),skill,attribute};
}


export const NARRATIVE_OPTIONS=Object.freeze({
 rating:{pg:['PG · Ligero','PG · Light'],pg13:['PG-13 · Aventura','PG-13 · Adventure'],mature:['Adulto · Fantasía oscura (18+)','Mature · Dark fantasy (18+)']},
 romance:{off:['Desactivado','Off'],light:['Romance ligero','Light romance'],private:['Romance adulto discreto','Adult romance, off-screen']},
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
