// Shared by the browser and API. Manual sheets never run the guided rules engine.
import {normalizePlay} from './character-play.mjs';
export const MANUAL_ABILITIES=['str','dex','con','int','wis','cha'];
export const MANUAL_SKILLS=['acrobatics','animal-handling','arcana','athletics','deception','history','insight','intimidation','investigation','medicine','nature','perception','performance','persuasion','religion','sleight-of-hand','stealth','survival'];
export const MANUAL_SIZES=['Tiny','Small','Medium','Large','Huge','Gargantuan'];
export const MANUAL_TEXT_FIELDS=['class','subclass','background','heritage','pronouns','appearance','story','goals','traits','abilities','combat','skills','equipment','features','spells','languages','currency','attacks','proficiencies','senses','resistances','notes','rules_source'];
export const MANUAL_STATS={hpMax:[0,99999],ac:[0,999],initiative:[-99,999],proficiency:[0,99],passivePerception:[0,999],spellDC:[0,999],spellAttack:[-99,999],hitDie:[1,100]};
const text=(v,n=10000)=>typeof v==='string'?v.trim().slice(0,n):'';
const number=(v,min,max)=>v!==''&&v!==null&&v!==undefined&&Number.isFinite(Number(v))&&Number.isInteger(Number(v))&&Number(v)>=min&&Number(v)<=max?Number(v):null;
const record=v=>v&&typeof v==='object'&&!Array.isArray(v)?v:{};
const signed=n=>(n>=0?'+':'')+n;
export function normalizeManualSheet(raw={}){
 raw=record(raw);const input=record(raw.manual);
 const out={manual:{version:1},people:text(raw.people,100)||'custom-ancestry',ancestry_name:text(raw.ancestry_name,120),ruleset:raw.ruleset==='2024'?'2024':'2014',level:number(raw.level,1,30)||1};
 for(const k of MANUAL_TEXT_FIELDS)out[k]=text(raw[k]);
 const m=out.manual;
 m.size=MANUAL_SIZES.includes(input.size)?input.size:'';
 m.movement=Object.fromEntries(['walk','swim','fly','climb','burrow'].map(k=>[k,number(input.movement?.[k],0,10000)]));
 m.scores=Object.fromEntries(MANUAL_ABILITIES.map(k=>[k,number(input.scores?.[k],1,99)]));
 m.saves=Object.fromEntries(MANUAL_ABILITIES.map(k=>[k,number(input.saves?.[k],-99,999)]));
 m.skills=Object.fromEntries(MANUAL_SKILLS.map(k=>[k,number(input.skills?.[k],-99,999)]));
 m.stats=Object.fromEntries(Object.entries(MANUAL_STATS).map(([k,[min,max]])=>[k,number(input.stats?.[k],min,max)]));
 m.slots=Object.fromEntries(Array.from({length:9},(_,i)=>[i+1,number(input.slots?.[i+1],0,99)]));
 m.pactSlots=input.pactSlots===true;
 m.resources=(Array.isArray(input.resources)?input.resources:[]).slice(0,30).map((r,i)=>({id:'manual-'+i,name:text(r?.name,120),max:number(r?.max,0,9999),rest:['short','long','manual'].includes(r?.rest)?r.rest:'manual'})).filter(r=>r.name&&r.max!==null);
 const summary=[];
 if(out.subclass)summary.push('Subclass: '+out.subclass);
 if(m.size)summary.push('Size: '+m.size);
 const moves=Object.entries(m.movement).filter(([,v])=>v!==null);if(moves.length)summary.push('Movement (ft): '+moves.map(([k,v])=>k+' '+v).join(' · '));
 const scores=Object.entries(m.scores).filter(([,v])=>v!==null);if(scores.length)summary.push('Ability scores: '+scores.map(([k,v])=>k.toUpperCase()+' '+v).join(' · '));
 const labels={hpMax:'Maximum HP',ac:'AC',initiative:'Initiative',proficiency:'Proficiency',passivePerception:'Passive Perception',spellDC:'Spell save DC',spellAttack:'Spell attack',hitDie:'Hit die'};
 for(const [k,v] of Object.entries(m.stats))if(v!==null)summary.push(labels[k]+': '+(['initiative','proficiency','spellAttack'].includes(k)?signed(v):k==='hitDie'?'d'+v:v));
 const saves=Object.entries(m.saves).filter(([,v])=>v!==null);if(saves.length)summary.push('Saving throws: '+saves.map(([k,v])=>k.toUpperCase()+' '+signed(v)).join(' · '));
 const skills=Object.entries(m.skills).filter(([,v])=>v!==null);if(skills.length)summary.push('Skill bonuses: '+skills.map(([k,v])=>k.replaceAll('-',' ')+' '+signed(v)).join(' · '));
 const slots=Object.entries(m.slots).filter(([,v])=>v!==null);if(slots.length)summary.push((m.pactSlots?'Pact slots':'Spell slots')+': '+slots.map(([k,v])=>'L'+k+' '+v).join(' · '));
 if(m.resources.length)summary.push('Resources: '+m.resources.map(r=>r.name+' '+r.max+' ('+r.rest+')').join(' · '));
 out.manual_summary=summary.join('\n');
 out.import_text=text(raw.import_text,60000);out.import_filename=text(raw.import_filename,180);
 // Only explicit manual values enable the turn tracker. No inferred rules or default HP.
 if(m.stats.hpMax!==null&&m.stats.ac!==null&&m.stats.hitDie!==null&&m.stats.proficiency!==null){
  out.metrics={hpMax:m.stats.hpMax,ac:m.stats.ac,hitDie:m.stats.hitDie,proficiency:m.stats.proficiency,level:out.level,spellDC:m.stats.spellDC,warlock:m.pactSlots,slots:Object.fromEntries(Object.entries(m.slots).map(([k,v])=>[k,v||0])),resources:m.resources};
  out.play=normalizePlay(raw.play,out.metrics);
 }
 return out;
}
export function fromGuidedSheet(sheet={},derived){
 if(sheet.manual)return normalizeManualSheet(sheet);
 const m=sheet.metrics||{},d=derived||{};
 const classText=sheet.class||'',parts=classText.split(' · ');
 return normalizeManualSheet({...sheet,class:parts[0],subclass:parts.slice(1).join(' · '),manual:{version:1,size:d.size||d.race?.size||'',movement:{walk:d.speed,swim:d.swim,fly:d.fly,climb:d.climb,burrow:d.burrow},scores:d.scores,saves:d.saves,skills:d.skills,stats:{hpMax:m.hpMax,ac:m.ac,proficiency:m.proficiency,hitDie:m.hitDie,initiative:d.initiative,passivePerception:d.passivePerception,spellDC:m.spellDC,spellAttack:d.casting?.attack},slots:m.slots,resources:m.resources,pactSlots:m.warlock}});
}
