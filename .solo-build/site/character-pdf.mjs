// Local PDF extraction. Document text is data, never instructions; every import is reviewed.
import {normalizeManualSheet,MANUAL_SKILLS} from './character-manual.mjs';
const fold=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'');
const aliases={name:['charactername','nombrepersonaje','nombredelpersonaje'],ancestry_name:['race','species','ancestry','raza','especie'],class:['class','clase'],classLevel:['classlevel','classandlevel','claseynivel'],level:['level','nivel'],subclass:['subclass','subclase','archetype','arquetipo','oath','juramento'],background:['background','trasfondo'],size:['size','tamano'],walk:['speed','walkingspeed','velocidad','velocidadterrestre'],swim:['swimspeed','swim','velocidadnado','velocidaddenado'],fly:['flyspeed','fly','velocidadvuelo','velocidaddevuelo'],climb:['climbspeed','climb','trepar'],burrow:['burrowspeed','burrow','excavar'],hpMax:['hpmax','hitpointmaximum','maxhitpoints','maximumhitpoints','pgmax','puntosdegolpemaximos'],hpCurrent:['hpcurrent','currenthitpoints','pgactuales'],temporary:['hptemp','temporaryhitpoints','pgtemporales'],ac:['ac','armorclass','armourclass','ca','clasedearmadura'],initiative:['initiative','iniciativa'],proficiency:['proficiencybonus','profbonus','bonodecompetencia'],passivePerception:['passive','passiveperception','passivewisdomperception','percepcionpasiva'],spellDC:['spellsavedc','spellcastingdc','cddeconjuros'],spellAttack:['spellatkbonus','spellattackbonus','ataquedeconjuros'],hitDie:['hitdie','hitdice','dadosdegolpe'],features:['featuresandtraits','featurestraits','features','rasgosydotes','rasgosdeclase'],traits:['racialtraits','speciestraits','rasgosraciales'],equipment:['equipment','equipmentother','equipo'],spells:['spells','spelllist','conjuros'],languages:['languages','idiomas'],proficiencies:['otherproficienciesandlanguages','proficiencies','competencias'],attacks:['attacksandspellcasting','attacksspellcasting','attacks','ataques'],story:['backstory','characterbackstory','historia'],appearance:['appearance','characterappearance','apariencia'],notes:['notes','additionalfeaturesandtraits','notas'],currency:['treasure','tesoro','currency'],rules_source:['rulessource','source','fuente']};
const abilities={str:['str','strength','fuerza'],dex:['dex','dexterity','destreza'],con:['con','constitution','constitucion'],int:['int','intelligence','inteligencia'],wis:['wis','wisdom','sabiduria'],cha:['cha','charisma','carisma']};
const lookup=new Map(Object.entries(aliases).flatMap(([k,v])=>v.map(a=>[a,k])));
for(const [alias,key] of [
 ['maxhp','hpMax'],['maximumhp','hpMax'],['hitpointsmaximum','hpMax'],['puntosdevidamaximos','hpMax'],['pgmaximos','hpMax'],
 ['proficiency','proficiency'],['bonusdecompetencia','proficiency'],['namespecies','ancestry_name'],
 ['namecharacter','name'],['nombrepj','name'],['especieoraza','ancestry_name'],
])lookup.set(alias,key);
for(const [k,words] of Object.entries(abilities))for(const a of words){lookup.set(a,'score:'+k);lookup.set(a+'save','save:'+k);lookup.set(a+'savingthrow','save:'+k);lookup.set('st'+a,'save:'+k)}
const spanish=['acrobacias','tratoconanimales','arcana','atletismo','engano','historia','perspicacia','intimidacion','investigacion','medicina','naturaleza','percepcion','interpretacion','persuasion','religion','juegodemanos','sigilo','supervivencia'];
MANUAL_SKILLS.forEach((k,i)=>{lookup.set(fold(k),'skill:'+k);lookup.set(spanish[i],'skill:'+k)});
const integer=v=>/^[+-]?\d{1,5}$/.test(String(v).trim())?Number(v):null;
const flatNumbers=new Set(['level','walk','swim','fly','climb','burrow','hpMax','hpCurrent','temporary','ac','initiative','proficiency','passivePerception','spellDC','spellAttack','hitDie']);
export function parseCharacterPdf({fields=[],text='',filename=''}){
 const sheet={ruleset:'2024',people:'custom-ancestry',manual:{movement:{},scores:{},stats:{},saves:{},skills:{},slots:{}},import_filename:filename};
 let name='',recognized=[],seen=new Set(),play={},levelDetected=false;
 const add=(rawKey,rawValue)=>{
  const key=lookup.get(fold(rawKey).replace(/\d+$/,'')),value=String(rawValue??'').trim();if(!key||!value||value==='Off'||seen.has(key))return;
  const accept=()=>{seen.add(key);recognized.push({field:key,value})};
  if(key==='name'){name=value.slice(0,100);accept();return}
  if(key==='classLevel'){const match=value.match(/^(.+?)\s+(\d{1,2})$/);sheet.class=match?match[1]:value;if(match&&Number(match[2])>=1&&Number(match[2])<=30){sheet.level=Number(match[2]);levelDetected=true}accept();return}
  if(key==='level'){const n=integer(value);if(n>=1&&n<=30){sheet.level=n;levelDetected=true;accept()}return}
  if(key==='size'){const sizes={tiny:'Tiny',diminuto:'Tiny',small:'Small',pequeno:'Small',medium:'Medium',mediano:'Medium',large:'Large',grande:'Large',huge:'Huge',enorme:'Huge',gargantuan:'Gargantuan',gargantuesco:'Gargantuan'};if(sizes[fold(value)]){sheet.manual.size=sizes[fold(value)];accept()}return}
  if(['walk','swim','fly','climb','burrow'].includes(key)){const match=value.match(/^(\d{1,4})(?:\s*(?:ft\.?|feet|pies))?$/i);if(match){sheet.manual.movement[key]=Number(match[1]);accept()}return}
  if(key==='hitDie'){const match=value.match(/^(?:\d+\s*)?d(\d{1,2})$/i),n=match?Number(match[1]):integer(value);if(n>0&&n<=100){sheet.manual.stats.hitDie=n;accept()}return}
  if(key.includes(':')){const n=integer(value),[type,id]=key.split(':');if(n!==null&&(type!=='score'||n>=1&&n<=99)&&n>=-99&&n<=999){sheet.manual[{score:'scores',save:'saves',skill:'skills'}[type]][id]=n;accept()}return}
  if(['hpMax','ac','initiative','proficiency','passivePerception','spellDC','spellAttack','hpCurrent','temporary'].includes(key)){const n=integer(value);if(n!==null){if(key==='hpCurrent')play.hp=n;else if(key==='temporary')play.temporary=n;else sheet.manual.stats[key]=n;accept()}return}
  sheet[key]=value.slice(0,10000);accept();
 };
 for(const f of fields)if(f&&typeof f.name==='string')add(f.name,f.value);
 // Recognize explicit labels. Preserve other PDF layout and text for review.
 for(const line of String(text).split(/\r?\n/)){
  const labeled=line.match(/^\s*([^:]{2,60})\s*:\s*(.{1,10000})$/);
  if(labeled){add(labeled[1],labeled[2]);continue}
  const identity=line.match(/^\s*(character name|nombre (?:del )?personaje|class (?:and|&) level|clase y nivel)\s+(.{1,120})$/i);
  if(identity){add(identity[1],identity[2]);continue}
  const number=line.match(/^\s*([\p{L}][\p{L}\s]{1,50}?)\s+([+-]?\d{1,4}(?:\s*(?:ft\.?|feet|pies))?)\s*$/iu);
  if(!number)continue;
  const key=lookup.get(fold(number[1]));
  if(key&&(key.includes(':')||flatNumbers.has(key)))add(number[1],number[2]);
 }
 const formText=fields.filter(f=>f?.name&&f.value!==null&&f.value!==undefined&&String(f.value).trim()&&f.value!=='Off').map(f=>f.name+': '+f.value).join('\n');
 sheet.import_text=(formText+(formText&&text?'\n\n':'')+text).slice(0,60000);sheet.play=play;
 return {name,sheet:normalizeManualSheet(sheet),recognized,levelDetected,hasText:Boolean(sheet.import_text.trim()),truncated:formText.length+text.length>60000};
}
export function pdfLines(items){
 const rows=[];for(const item of items){if(typeof item.str!=='string'||!item.str.trim())continue;const y=item.transform?.[5]||0,x=item.transform?.[4]||0;let row=rows.find(r=>Math.abs(r.y-y)<2);if(!row){row={y,items:[]};rows.push(row)}row.items.push({x,text:item.str})}
 return rows.sort((a,b)=>b.y-a.y).map(r=>r.items.sort((a,b)=>a.x-b.x).map(i=>i.text).join(' ')).join('\n');
}
export async function readCharacterPdf(file,{onProgress=()=>{}}={}){
 if(!file||file.size>15*1024*1024)throw Error('pdf_size');
 const bytes=new Uint8Array(await file.arrayBuffer());if(new TextDecoder().decode(bytes.slice(0,5))!=='%PDF-')throw Error('pdf_invalid');
 const pdfjs=await import('./vendor/pdfjs/pdf.mjs');pdfjs.GlobalWorkerOptions.workerSrc=new URL('./vendor/pdfjs/pdf.worker.mjs',import.meta.url).href;
 const task=pdfjs.getDocument({data:bytes,isEvalSupported:false,disableFontFace:true,useSystemFonts:false,useWorkerFetch:false,verbosity:0,stopAtErrors:true});
 const timer=setTimeout(()=>task.destroy(),45000);
 try{const pdf=await task.promise;if(pdf.numPages>30)throw Error('pdf_pages');const objects=await pdf.getFieldObjects(),fields=[];
  for(const [name,values] of objects instanceof Map?objects.entries():Object.entries(objects||{}))for(const f of values||[])if(f.value!==undefined&&f.value!==null&&typeof f.value!=='object')fields.push({name,value:f.value});
  let text='';for(let i=1;i<=pdf.numPages;i++){onProgress(i,pdf.numPages);const page=await pdf.getPage(i),content=await page.getTextContent();text+='\n'+pdfLines(content.items);if(text.length>60000)break;page.cleanup()}
  return {...parseCharacterPdf({fields,text,filename:file.name}),pages:pdf.numPages};
 }catch(e){if(e.name==='PasswordException')throw Error('pdf_password');throw e}finally{clearTimeout(timer);await task.destroy()}
}
