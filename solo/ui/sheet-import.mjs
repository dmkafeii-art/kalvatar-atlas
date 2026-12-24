// Solo RPG PDF adapter. The existing Atlas PDF reader runs locally in the browser.
// This adapter produces a review draft, never a save, an inventory grant or a rules override.
import {readCharacterPdf} from '../../character-pdf.mjs?v=2';
import {ATTRIBUTES,MODIFIERS,validateAttributes} from '../rules.mjs?v=2';
import {ADVENTURE_CLASSES,SKILLS,MAX_TRAINED_SKILLS,MAX_SHEET_REFERENCE} from '../character.mjs?v=8';

export {readCharacterPdf};
const clean=(v,max=2400)=>typeof v==='string'?v.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g,'').trim().slice(0,max):'';
const fold=v=>clean(v).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
const AB=Object.freeze({str:'might',dex:'finesse',con:'endurance',int:'intellect',wis:'insight',cha:'presence'});
const DND_SKILLS=Object.freeze({
 athletics:['athletics','str'],perception:['awareness','wis'],investigation:['investigation','int'],
 persuasion:['persuasion','cha'],intimidation:['intimidation','cha'],survival:['survival','wis'],stealth:['stealth','dex'],
 deception:['deception','cha'],medicine:['medicine','wis'],insight:['insight','wis'],
 arcana:['lore','int'],history:['lore','int'],nature:['lore','int'],religion:['lore','int']
});
function lookupClass(raw){
 const name=fold(raw);
 return Object.entries(ADVENTURE_CLASSES).find(([id,labels])=>[id,...labels].some(label=>fold(label)===name))?.[0]||null;
}
export function adaptAttributes(scores){
 const ranks=Object.entries(AB);
 if(!ranks.every(([k])=>Number.isInteger(scores?.[k])&&scores[k]>=1&&scores[k]<=99))return null;
 // Relative strengths, not literal D&D modifiers. Ties follow the stable attribute order.
 ranks.sort(([a],[b])=>scores[a]-scores[b]||ATTRIBUTES.indexOf(AB[a])-ATTRIBUTES.indexOf(AB[b]));
 return validateAttributes(Object.fromEntries(ranks.map(([key,id],i)=>[id,MODIFIERS[i]])));
}
export function suggestTraining(manual){
 const suggestions=[];
 for(const [skill,[target,ability]] of Object.entries(DND_SKILLS)){
  const value=manual?.skills?.[skill],score=manual?.scores?.[ability];
  if(!Number.isInteger(value)||!Number.isInteger(score))continue;
  const difference=value-Math.floor((score-10)/2);
  if(difference>=2&&Object.hasOwn(SKILLS,target)){
   const old=suggestions.find(x=>x.id===target);
   if(old)old.difference=Math.max(old.difference,difference);
   else suggestions.push({id:target,difference});
  }
 }
 return suggestions.sort((a,b)=>b.difference-a.difference||a.id.localeCompare(b.id)).slice(0,MAX_TRAINED_SKILLS).map(x=>x.id);
}
const labels={
 class:['Clase original','Original class'],subclass:['Subclase','Subclass'],level:['Nivel original','Original level'],
 ancestry_name:['Especie','Ancestry'],background:['Trasfondo','Background'],features:['Rasgos y dotes','Class features and feats'],
 traits:['Rasgos','Traits'],proficiencies:['Competencias','Proficiencies'],spells:['Conjuros','Spells'],
 languages:['Idiomas','Languages'],attacks:['Ataques','Attacks'],equipment:['Equipo de la ficha','Sheet equipment'],
 currency:['Dinero de la ficha','Sheet currency'],notes:['Notas','Notes']
};
function explicit(raw,keys,max){
 const allowed=new Set(keys.map(fold));
 for(const line of raw.split(/\r?\n/)){
  const match=line.match(/^\s*([^:]{2,60}):\s*(.{1,10000})$/);
  if(match&&allowed.has(fold(match[1])))return clean(match[2],max);
 }
 return '';
}
export function adaptPdf(result,language='en'){
 const s=result?.sheet||{},m=s.manual||{},raw=clean(s.import_text,60000),es=language==='es';
 const lang=es?0:1;
 const known=new Set((result?.recognized||[]).map(x=>x.field));
 const text=(key,max)=>clean(s[key],max);
 const draft={};
 if(clean(result?.name,60))draft.name=clean(result.name,60);
 if(text('ancestry_name',80))draft.ancestry=text('ancestry_name',80);
 if(text('background',80))draft.background=text('background',80);
 if(text('appearance',600))draft.appearance=text('appearance',600);
 const story=text('story',1600)||explicit(raw,['Backstory','Character Backstory','Historia','Trasfondo del personaje'],1600);
 if(story)draft.bio=story;
 const goal=text('goals',300)||explicit(raw,['Goals','Goal','Objectives','Objetivos','Meta','Metas'],300);
 if(goal)draft.goal=goal;
 const klass=lookupClass(s.class);
 if(klass&&result.levelDetected&&Number.isInteger(s.level)&&s.level>=1&&s.level<=20){
  const capable=[text('features',600),text('traits',600),text('proficiencies',600),text('spells',600)].filter(Boolean).join(' · ');
  draft.adventure={class:klass,level:s.level,capabilities:clean(capable,600)};
 }
 const attrs=adaptAttributes(m.scores);
 if(attrs)draft.attributes=attrs;
 const skills=suggestTraining(m);if(skills.length)draft.skills=skills;
 // Original statistics are an explicit optional review in an existing save. Never
 // copy the sheet's equipment, currency, or current HP into the game.
 if(draft.adventure&&Number.isInteger(m.stats?.hpMax)&&m.stats.hpMax>=1&&m.stats.hpMax<=999&&Object.keys(AB).every(k=>Number.isInteger(m.scores?.[k])&&m.scores[k]>=1&&m.scores[k]<=30)){
  const trained=[];
  for(const [skill,[id,ability]] of Object.entries(DND_SKILLS)){
   const raw=m.skills?.[skill];if(Number.isInteger(raw)&&raw-Math.floor((m.scores[ability]-10)/2)>=2&&!trained.includes(id))trained.push(id);
  }
  draft.advanced={scores:Object.fromEntries(Object.entries(AB).map(([k,v])=>[v,m.scores[k]])),maxHp:m.stats.hpMax,trained,subclass:text('subclass',80)};
 }

 const lines=[];
 for(const k of ['class','subclass','level','ancestry_name','background']){
  const value=k==='level'?(result.levelDetected?s.level:null):text(k,180);
  if(value)lines.push(labels[k][lang]+': '+value);
 }
 const personality=[
  [['Personality Traits','Personality','Rasgos de personalidad'],['Personalidad','Personality']],
  [['Ideals','Ideal','Ideales'],['Ideales','Ideals']],
  [['Bonds','Bond','Vínculos','Vinculos'],['Vínculos','Bonds']],
  [['Flaws','Flaw','Defectos'],['Defectos','Flaws']]
 ];
 for(const [keys,lab] of personality){const value=explicit(raw,keys,280);if(value)lines.push(lab[lang]+': '+value)}
 // Individual caps keep one list from consuming the whole reference. All are source notes, not state.
 for(const [key,max] of [['features',450],['traits',240],['proficiencies',260],['spells',420],['languages',140],['attacks',240],['equipment',420],['currency',100],['notes',300]]){
  const value=text(key,max);if(value)lines.push(labels[key][lang]+': '+value);
 }
 const names=['str','dex','con','int','wis','cha'];
 const scoreText=names.filter(k=>Number.isInteger(m.scores?.[k])).map(k=>k.toUpperCase()+' '+m.scores[k]).join(', ');
 if(scoreText)lines.push((es?'Atributos originales':'Original abilities')+': '+scoreText);
 const stats=[['ac',es?'CA':'AC'],['hpMax',es?'PG máximos':'Max HP'],['initiative',es?'Iniciativa':'Initiative'],['proficiency',es?'Bono de competencia':'Proficiency bonus']].filter(([key])=>Number.isInteger(m.stats?.[key])).map(([key,label])=>label+' '+m.stats[key]);
 if(stats.length)lines.push((es?'Estadísticas de origen':'Original stats')+': '+stats.join(', '));
 // A custom PDF with readable but unlabeled text is still useful as a reviewed note.
 if(!lines.length&&raw)lines.push((es?'Texto de ficha sin clasificar (revisar)':'Unclassified sheet text (review)')+': '+raw);
 const joined=lines.join('\n');
 if(joined)draft.sheetReference=clean(joined,MAX_SHEET_REFERENCE);
 return {draft,raw,recognized:known.size,pages:result?.pages??null,hasText:!!result?.hasText,truncated:!!result?.truncated||joined.length>MAX_SHEET_REFERENCE};
}
