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
  return {...resolveCheck({attribute:c.attributes[attribute],trained:c.trained.includes(skill),dc,mode,rollD20}),skill,attribute};
}
