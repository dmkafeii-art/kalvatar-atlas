// Living World 01: canonical anchors, with explicitly save-local scheduling.
// This registry references only published Atlas entries. It is not a new geographic chart or timeline.
import { effectiveAttributes } from '../../character.mjs';
import { npcPersonality } from './npc-personalities.mjs';
import { syncLocalRoutines, localRoutineView, routineWaitActions } from './npc-routines.mjs';
const pair=(en,es)=>({en,es});
export const VENUES=Object.freeze([
 {id:'hunters-lodge',placeId:'goldwind',entry:'hunters-citadel',name:pair("Hunters' Lodge","Logia de los Cazadores"),label:pair('Middle terrace beside the cataract; the front hall and training grounds.','Terraza intermedia junto a la catarata; vestíbulo y patios de entrenamiento.'),image:'assets/scenes/hunters-citadel-960.webp',lore:['hunters-citadel','hunters','emma-lindholm','andy-lodge-clerk']},
 {id:'commons-harbor',placeId:'goldwind',entry:'the-commons',name:pair('The Commons · Lower Harbor','El Común · Puerto Bajo'),label:pair('Seven working wards and the Gullmarket.','Siete barrios trabajadores y el Mercado de las Gaviotas.'),lore:['the-commons']},
 {id:'veil-of-shadows',placeId:'goldwind',entry:'veil-of-shadows',name:pair('The Veil of Shadows','El Velo de Sombras'),label:pair('The theater in the old quarter.','El teatro del barrio viejo.'),image:'assets/scenes/veil-of-shadows-painterly-v1-960.webp',lore:['veil-of-shadows']},
 {id:'vellune-boutique',placeId:'goldwind',entry:'vellune-finery-enchantments',name:pair('Vellune: Finery & Enchantments','Vellune: Galas y Encantamientos'),label:pair('Fine clothes and commissioned enchantments above the harbor promenade.','Galas y encargos encantados encima del paseo del puerto.'),image:'assets/scenes/vellune-boutique-v1-960.webp',lore:['vellune-finery-enchantments']},
 {id:'reckoners-hall',placeId:'goldwind',entry:'reckoners-hall',name:pair("Reckoners' Hall","Casa de los Tesoreros"),label:pair('The marble hall in the banking quarter.','La sala de mármol del barrio de la banca.'),lore:['reckoners-hall']}
]);
// Owner correction (2026-12-15) + public Citadel and Emma entries.
 // Rules are scoped to the relevant physical space, not the whole district.
export const LODGE_SCENE_FACTS=Object.freeze({
 en: [
  'Reception / front hall: the architecture muffles the cataract; inside it is barely audible or a soft background sound. Normal conversation is easy. Do not describe a deafening roar, spray or shouting over the falls here.',
  'The exterior approach near the plunge pool is loud enough to drown out conversation. The outdoor practice yard overlooks the sea. Neither describes the reception.',
  "The middle-terrace Lodge has two desks: Contract Desk on the left, Hunters' Desk on the right, contract Board between them; five staff per shift. Desk conversations normally occur inside. Outdoor training is a separate activity."
 ],
 es: [
  'Recepción / vestíbulo: su arquitectura amortigua la catarata; dentro apenas se oye o es un rumor suave de fondo. Se puede conversar normalmente. No describas un estruendo ensordecedor, salpicaduras ni gritos para hacerse oír aquí.',
  'El camino exterior junto a la poza es tan ruidoso que ahoga una conversación. Desde el patio exterior de práctica se ve el mar. Ninguno de estos espacios describe la recepción.',
  'La Logia de la terraza intermedia tiene dos mostradores: Contratos a la izquierda, Cazadores a la derecha, Tablero entre ambos; cinco empleados por turno. Las conversaciones de mostrador ocurren normalmente dentro. Entrenar afuera es una actividad distinta.'
 ]
});
const VENUE_SCENE_FACTS=Object.freeze({
 'hunters-lodge':LODGE_SCENE_FACTS,
 'commons-harbor':{en:["The Commons is the working commoners' town around the Lower Harbor, distinct from the Sovereign Harbor and Sentinel Docks. Seven working wards, Gullmarket, loud waterfront; watch patrols in pairs. Do not assign the whole town's noise to every enclosed room."],es:["El Común es el pueblo trabajador del Puerto Bajo, distinto del Puerto Soberano y los Muelles del Centinela. Siete barrios, Mercado de las Gaviotas y muelles ruidosos; guardias en parejas. No atribuyas el ruido exterior a cada interior."]},
 'veil-of-shadows':{en:["Old-quarter shadow theater. Actors perform behind white silk; their faces are never seen. One unending play, the Founder's box remains empty. Rumors are not established supernatural events."],es:["Teatro de sombras del barrio viejo. Los actores actúan tras seda blanca; nunca se ven sus rostros. Una obra interminable; el palco del Fundador permanece vacío. Los rumores no son hechos sobrenaturales comprobados."]},
 'vellune-boutique':{en:["Narrow shop above the harbor promenade; cream awning, blue door, one carefully chosen outfit in the window. In 175 EC Tessa manages daily business while Amarise serves as Arbiter. Oren works in the rear; do not assume anyone is present beyond the roster. Bespoke magical pieces are not unlimited stock."],es:["Tienda estrecha sobre el paseo del puerto; toldo crema, puerta azul y un atuendo cuidadosamente elegido en el escaparate. En 175 EC Tessa gestiona el negocio mientras Amarise sirve de Árbitra. Oren trabaja atrás; no supongas presencias fuera del elenco. Las piezas mágicas por encargo no tienen existencias ilimitadas."]},
 'reckoners-hall':{en:["Square white-marble bank on the middle ring, bronze doors, no ground-floor windows. Do not describe daylight streaming through ground-floor windows. The Charter Mint is adjacent; it is a separate institution."],es:["Banco cuadrado de mármol blanco del anillo medio, puertas de bronce, sin ventanas en la planta baja. No describas luz diurna entrando por ventanas de esa planta. La Casa de la Moneda es contigua, pero es otra institución."]}
});
export const NPC_ART=Object.freeze({'emma-lindholm':'assets/folk/emma-lindholm-portrait-approved-v1-960.webp'});
export const LIVING_ASSETS=Object.freeze([...VENUES.map(v=>v.image).filter(Boolean),...Object.values(NPC_ART)]);
export const SHOW_PRICE=5; // draft Bits, not an Atlas price.
export const venueFor=(placeId,siteId)=>VENUES.find(v=>v.placeId===placeId&&v.id===siteId)||null;
const minute=c=>c.time.hour*60+c.time.minute;
const lodgeHours=c=>minute(c)>=480&&minute(c)<1020; // canonical second bell to half after sixth
// No canonical dates for Emma's four months of contracts. A save-local 8/12-day desk rota
// approximates her published split; it does not claim a particular date in the Atlas.
const emmaOnDuty=c=>((c.dayOfStory-1)%12)<8;
const CANON_CREW=['avalan-grant','lucy-grant','brag'];
const NPCS={
 'emma-lindholm':{role:pair("Silver Hunter · Hunters' Desk · Rank 30","Cazadora de Plata · Mostrador de los Cazadores · Puesto 30"),romanceAllowed:false},
 'andy-lodge-clerk':{role:pair('Lodge clerk · aspiring Hunter','Escribiente de la Logia · aspirante a Cazador'),romanceAllowed:false,age:15},
 'avalan-grant':{role:pair('Captain and ringmaster of the Karnivool','Capitán y maestro de ceremonias del Karnivool'),romanceAllowed:false},
 'lucy-grant':{role:pair('Star of the Karnivool · priestess of Okram','Estrella del Karnivool · sacerdotisa de Okram'),romanceAllowed:false},
 'brag':{role:pair('Cook of the Karnivool','Cocinero del Karnivool'),romanceAllowed:false}
};
export function shipVisit(world,clock){
 if(!world.entry('karnivool')||!world.entry('goldwind'))return null;
 // A single coherent repeating circuit in the save: two port days, passage, two port days, passage.
 // Only use Duskmire when the Atlas confirms a one-day route in both directions.
 const route=world.routesFrom('goldwind').find(r=>r.to==='duskmire-haven'&&r.days===1);
 const other=route&&world.isPlace('duskmire-haven')?'duskmire-haven':null;
 const phase=(clock.dayOfStory-1)%6;
 const placeId=phase<2?'goldwind':phase>=3&&phase<5?other:null;
 if(!placeId)return null;
 return {placeId,siteId:placeId==='goldwind'?'commons-harbor':null,key:'karnivool-show-'+clock.year+'-'+clock.ordinal,
   source:'karnivool#/summary',saveLocal:true,startMinute:1080,endMinute:1260,price:SHOW_PRICE};
}
export const atShowPort=(loc,visit)=>Boolean(visit&&loc.placeId===visit.placeId&&(visit.siteId===null||loc.siteId===visit.siteId));
function currentRoster(world,loc,clock){
 const present=[];
 if(loc.placeId==='goldwind'&&loc.siteId==='hunters-lodge'&&lodgeHours(clock)){
  // Andy's canonical employment begins Okram 175 EC (month index 9).
  if(emmaOnDuty(clock))present.push('emma-lindholm');
  if(clock.year>175||(clock.year===175&&clock.month===9)||clock.stillDay)present.push('andy-lodge-clerk');
 }
 const visit=shipVisit(world,clock);
 if(atShowPort(loc,visit)&&minute(clock)>=720&&minute(clock)<1320)present.push(...CANON_CREW);
 return present.filter(id=>world.entry(id)?.category==='folk');
}
// Add people only where the player can actually meet them. Existing relationships survive departures.
export function syncLiving(world,state,clock){
 syncLocalRoutines(world,state,clock);
 const present=new Set(currentRoster(world,state.location,clock));
 for(const n of Object.values(state.npcs)){
  if(!NPCS[n.entry]||n.saveLocal)continue;
  n.status=present.has(n.entry)?'present':'away';
  if(present.has(n.entry)){n.placeId=state.location.placeId;n.siteId=state.location.siteId;}
 }
 for(const entry of present){
  const id='canon:'+entry;if(state.npcs[id])continue;
  const e=world.entry(entry),meta=NPCS[entry];
  state.npcs[id]={id,entry,saveLocal:false,name:e.title,role:meta.role,placeId:state.location.placeId,siteId:state.location.siteId,status:'present',met:false,relationship:{trust:0,respect:0,affection:0,grievances:[]},memory:[]};
 }
 const today='karnivool-show-'+clock.year+'-'+clock.ordinal;
 for(const k of Object.keys(state.flags))if((k.startsWith('karnivool-show-')&&k!==today)||(k.startsWith('veil-show-')&&k!=='veil-show-'+clock.year+'-'+clock.ordinal))delete state.flags[k];
 return state;
}
const LOCAL_PORTRAYAL=Object.freeze({
 'local:goldwind-krysta-appraiser':pair('Professional and direct. This is the requested appraisal contact, not another referrer. Ask only for missing size, clarity, origin or registration evidence; distinguish provisional valuation from a sale and use public trade references. Never invent an authoritative item or price.','Profesional y directo. Es el contacto de tasación solicitado, no otro intermediario. Pregunta solo por tamaño, claridad, origen o registro que falten; distingue la tasación provisional de una venta y usa referencias comerciales públicas. No inventes artículos registrados ni precios.') ,
 'local:oswin':pair('Meticulous and earnest, prone to fussing over a tally; genuinely grateful for kindness. Dry little jokes about his work.','Meticuloso y sincero, tiende a preocuparse por sus cuentas; agradece la amabilidad. Humor seco sobre el trabajo.'),
 'local:nell':pair('Restless, candid and practical; curious about travelers and eager to exchange stories, but not gullible.','Inquieta, franca y práctica; siente curiosidad por los viajeros e intercambia historias, pero no es crédula.')
});
const FOOD_PORTRAYALS=[
 pair('Genial and talkative; likes to tease gently about large appetites, remembers regulars, and asks where new faces come from.','Afable y conversador; bromea con suavidad sobre el apetito, recuerda a sus clientes y pregunta de dónde vienen las caras nuevas.'),
 pair('Quick-witted and theatrical; treats the menu as a stage, notices unusual gear, loves small everyday anecdotes.','Ingenioso y teatral; convierte el menú en espectáculo, nota equipo inusual y disfruta las pequeñas anécdotas.'),
 pair('Patient, observant and quietly kind; asks thoughtful questions, offers practical suggestions without pressure.','Paciente, observador y discretamente amable; hace preguntas atentas y ofrece sugerencias prácticas sin presión.'),
 pair('Blunt but good-hearted; likes stories of travel, speaks plainly, offers a joke rather than mockery.','Directo pero de buen corazón; disfruta las historias de viaje, habla con franqueza y bromea sin burlarse.')
];
export const isScheduledRosterNpc=entry=>Object.hasOwn(NPCS,entry);
export const npcIdentity=(n,lang='en')=>{
 if(n?.saveLocal&&n.id.startsWith('local:scene:')){const approved=npcPersonality(n.entry,lang);return {saveLocal:true,sceneVisitor:true,...(n.entry?{atlasRef:n.entry}:{}),...(approved?{portrayal:approved}:{})};}
 const approved=!n?.saveLocal?npcPersonality(n?.entry,lang):null;
 if(!n?.saveLocal&&(Object.hasOwn(NPCS,n?.entry)||approved))return {entry:n.entry,romanceAllowed:false,...(NPCS[n.entry]?.age!=null?{age:NPCS[n.entry].age}:{}),...(approved?{portrayal:approved}:{})};
 if(!n?.saveLocal)return null;
 const portrayal=LOCAL_PORTRAYAL[n.id]||(n.id.startsWith('local:food:')?FOOD_PORTRAYALS[[...n.id].reduce((sum,c)=>sum+c.charCodeAt(0),0)%FOOD_PORTRAYALS.length]:null);
 return portrayal?{saveLocal:true,portrayal:portrayal[lang]||portrayal.en}:null;
};
// Only observable, public descriptions and exact projected social abilities.
export function visibleNpc(world,n,lang='en') {
 const e=n?.entry && world.entry(n.entry);
 if(!e)return null;
 const facts=(e.facts||[]).filter(f=>/^(?:Height|Stature|Looks|Appearance|Hair|Eyes|Build)$/i.test(f.label.en))
  .slice(0,4).map(f=>f.label[lang]+': '+f.value[lang]).join('; ').slice(0,180);
 const stats=e.socialStats||{},out={};
 if(facts)out.looks=facts;
 if(stats.charisma>=18)out.charisma=stats.charisma;
 if(stats.strength>=18)out.strength=stats.strength;
 return Object.keys(out).length?out:null;
}
export function withVisibleNpc(world,n,lang,identity) {
 const visible=visibleNpc(world,n,lang);
 return visible?{...(identity||{}),visible}:identity;
}
// Regional NPC-generator weights are a familiarity proxy, not census figures.
export function playerSocialContext(world,state) {
 const c=state.character, lang=state.language==='es'?'es':'en';
 const region=world.regionOf(state.location.placeId);
 const people=world.lore.peoples.find(p=>p.id===c.origin?.people);
 const demographicRegion=region==='heartland'?'central-heartland':region;
 const weight=people?world.lore.demographics?.[demographicRegion]?.[people.id]:null;
 const familiarity=typeof weight==='number'&&Number.isFinite(weight)&&weight>0?(weight>=5?'common':weight>=1?'familiar':weight>=0.3?'uncommon':'rare'):'unknown';
 const homeland=world.lore.homelands.find(h=>h.id===c.origin?.homeland);
 return { people:people?{id:people.id,name:people.name[lang],summary:(world.entry(people.id)?.summary?.[lang]||'').slice(0,240)}:null,
  homeland:homeland?{name:homeland.name[lang],region:homeland.region}:null,
  familiarity,region,source:familiarity==='unknown'?null:'adventurers.json#folk.npc.weights',presence:effectiveAttributes(c).presence,might:effectiveAttributes(c).might };
}
export function livingScene(world,state,clock){
 const loc=state.location,venue=venueFor(loc.placeId,loc.siteId),visit=shipVisit(world,clock);
 const at=atShowPort(loc,visit),inPort=visit?.placeId===loc.placeId;
 const roster=currentRoster(world,loc,clock);
 return {venue:venue?.entry||null,present:roster,routines:localRoutineView(world,state,clock),...(VENUE_SCENE_FACTS[venue?.id]?{spatialFacts:VENUE_SCENE_FACTS[venue.id][state.language==='es'?'es':'en']}:{}),emmaShift:venue?.id==='hunters-lodge'?(lodgeHours(clock)?(emmaOnDuty(clock)?'day':'contract'):'night'):null,
   karnivool:inPort?{atVenue:at,saveLocal:true,show:minute(clock)<1080?'announced':minute(clock)<1260?'performing':'finished',attended:!!state.flags[visit.key],siteId:visit.siteId}:null};
}
export function sceneLoreIds(world,state,clock,selected=null){
 const venue=venueFor(state.location.placeId,state.location.siteId),scene=livingScene(world,state,clock);
 const focus=Object.values(state.npcs).find(n=>n.id===state.history?.focus&&(n.status==='companion'||(n.status==='present'&&n.placeId===state.location.placeId&&(!n.siteId||n.siteId===state.location.siteId))));
 const ids=[...(venue?.lore||[]).slice(0,1),selected?.npc&&state.npcs[selected.npc]?.entry,focus?.entry,...(scene.karnivool?.atVenue?['karnivool']:[]),...scene.present,...(venue?.lore||[])];
 return [...new Set(ids.filter(id=>id&&world.entry(id)))].slice(0,8);
}
export function livingActions(world,state,clock){
 const loc=state.location,visit=shipVisit(world,clock),scene=livingScene(world,state,clock),out=[];
 const mk=(id,kind,label,text,minutes,effects=[],extra={})=>({id,kind,label,minutes,outcome:{text,effects},...extra});
 if(scene.venue==='hunters-citadel'){
  out.push(mk('lodge:board','activity',pair('Read the Hunters’ contract board','Lee el Tablero de contratos'),pair('Between the two desks hangs the Board. Legal contracts are posted there; Hunters must meet the Lodge requirements to accept them. The Lodge keeps a Ledger of Deeds.','Entre los dos mostradores cuelga el Tablero. Allí se publican contratos legales; los Cazadores deben cumplir los requisitos de la Logia para aceptarlos. La Logia lleva el Libro de Hazañas.'),10,[{type:'discover',ref:'hunters#/summary',kind:'atlas'}]));
  out.push(mk('lodge:training','activity',pair('Watch training in the practice yard','Observa el entrenamiento en el patio'),pair('From the middle terrace you watch Hunters practice, with the sea beyond the cliff and the falls sounding behind you.','Desde la terraza intermedia observas a los Cazadores practicar, con el mar más allá del acantilado y el estruendo de la catarata a tus espaldas.'),30));
  if(scene.emmaShift==='night')out.push(mk('lodge:wait-day','wait',pair('Wait for the day hall to open','Espera al turno de día'),pair('The front hall stays open through the watches. The day staff will take their places at second bell.','El vestíbulo permanece abierto durante las guardias. El personal diurno tomará sus puestos a segunda campana.'),(480-minute(clock)+1440)%1440||1440));
 }
 if(scene.venue&&scene.venue!=='hunters-citadel'){
  const e=world.entry(scene.venue);if(e)out.push(mk('venue:explore','activity',pair('Explore '+e.title.en,'Explora '+e.title.es),e.summary,20,[{type:'discover',ref:e.id+'#/summary',kind:'atlas'}]));
 }
 if(scene.venue==='veil-of-shadows'){
  const m=minute(clock),key='veil-show-'+clock.year+'-'+clock.ordinal;
  if(m<1080)out.push(mk('veil:wait','wait',pair('Wait for the theater lamps','Espera a que enciendan las lámparas del teatro'),pair('You wait in the old quarter until evening bell.','Esperas en el barrio viejo hasta la campana del atardecer.'),1080-m));
  if(m>=1080&&m<1260&&!state.flags[key])out.push(mk('veil:show','activity',pair('Watch the Veil of Shadows (5 Bits)','Ve la función del Velo de Sombras (5 Olas)'),pair('Behind the white silk, masked shadows enact the powers of the islands: houses, fleets, faiths and debts. The actors remain unseen, and the Founder’s box stands empty.','Tras la seda blanca, las sombras enmascaradas representan los poderes de las islas: casas, flotas, fes y deudas. Los actores siguen sin verse, y el palco del Fundador permanece vacío.'),90,[{type:'bits',delta:-SHOW_PRICE,why:'theater-ticket'},{type:'flag',flag:key,value:true},{type:'discover',ref:'veil-of-shadows#/summary',kind:'atlas'}],{price:SHOW_PRICE,available:state.purse.bits>=SHOW_PRICE,reason:state.purse.bits>=SHOW_PRICE?null:'purse'}));
 }
 if(visit&&visit.placeId===loc.placeId){
  if(!atShowPort(loc,visit)&&visit.siteId)out.push(mk('karnivool:find','move',pair('Follow the Karnivool playbills to the Lower Harbor','Sigue los carteles del Karnivool hasta el Puerto Bajo'),pair('The company’s playbills lead you toward the waterfront.','Los carteles de la compañía te conducen al muelle.'),30,[{type:'move',placeId:loc.placeId,siteId:visit.siteId}]));
  if(atShowPort(loc,visit)&&!state.flags[visit.key]){
   const m=minute(clock);
   if(m<visit.startMinute)out.push(mk('karnivool:wait-show','wait',pair('Stay until the evening performance','Quédate hasta el espectáculo nocturno'),pair('The crew prepares its canvas and playbills. You spend the time nearby until evening bell.','La tripulación prepara su lona y sus carteles. Pasas el tiempo cerca hasta la campana del atardecer.'),visit.startMinute-m));
   if(m>=visit.startMinute&&m<visit.endMinute)out.push(mk('karnivool:show','activity',pair('Attend the Karnivool show ('+visit.price+' Bits)','Asiste al show del Karnivool ('+visit.price+' Olas)'),pair('You pay for a ticket. Avalan Grant presides over the show; Lucy Grant is its star. The bill includes Trip’s juggling and Flare’s fire-breathing.','Pagas un boleto. Avalan Grant dirige el show; Lucy Grant es su estrella. El cartel incluye los malabares de Traspié y el número de fuego de Bengala.'),Math.min(90,1320-m),[{type:'bits',delta:-visit.price,why:'show-ticket'},{type:'flag',flag:visit.key,value:true},{type:'discover',ref:'karnivool#/summary',kind:'atlas'}],{price:visit.price,available:state.purse.bits>=visit.price,reason:state.purse.bits>=visit.price?null:'purse'}));
  }
 }
 return [...out,...routineWaitActions(world,state,clock)];
}

// How somebody meeting the player for the first time takes in their people. What stands out comes from what can be
// seen; how rare it is here comes from the published regional weights; how it shows depends on the person. It is
// said once. Whoever already knows the player gets no cue at all, only the note that the novelty is over.
const STANDS_OUT={
 'pride-kin':['intense curiosity and surprise, perhaps a flicker of fear','curiosidad intensa y sorpresa, quizá una pizca de miedo'],
 goliaths:['caution, or respect for that size','cautela, o respeto por ese tamaño'],
 vorthani:['admiration and wonder at the four arms','admiración y asombro ante los cuatro brazos'],
 'ivory-kin':['wonder at the size and the trunk','asombro ante el tamaño y la trompa'],
 centaurs:['a quick look at the hooves, and at the furniture','una mirada rápida a los cascos, y a los muebles'],
 warforged:['the question of whether it breathes, held back or not','la duda de si respira, dicha o callada'],
};
const MANNERS=[['shows it openly','lo muestra sin disimulo'],['hides it behind good manners','lo esconde detrás de los buenos modales'],['has met one before and says little','ya conoció a alguien así y dice poco'],['covers it with a practical question','lo tapa con una pregunta práctica']];
const TRAVELLED=/\b(?:innkeeper|sailor|captain|merchant|trader|guard|hunter|guide|porter|dock\w*|harbor\w*)\b/iu;
export const knowsPlayer=n=>Boolean(n&&(n.status==='companion'||n.service||n.lastExchange?.player||n.memory?.length||['trust','respect','affection'].some(k=>n.relationship?.[k])));
export function firstImpression(social,npc,lang) {
 const es=lang==='es'?1:0,stunning=social?.presence>=4,strong=social?.might>=4;
 const look=[stunning?['the player draws notice for a heartbeat; a glance, pause or change of tone fits this person, not automatic attraction','el jugador llama la atención un latido; una mirada, pausa o cambio de tono acorde a la persona, no atracción automática'][es]:'',strong?['they measure that strength with their eyes when apparent; not assumed height','miden esa fuerza con la mirada cuando es visible; no implica altura'][es]:''].filter(Boolean).join('; ');
 const foreign=Boolean(social?.people)&&['uncommon','rare'].includes(social.familiarity);
 if(!foreign&&!look)return null;
 if(knowsPlayer(npc))return {knowsPlayer:true};
 if(!foreign)return {firstSight:look+(es?'. Una sola vez.':'. Once only.')};
 const h=[...String(npc.id)].reduce((n,c)=>(n*33+c.codePointAt(0))>>>0,11);
 const manner=MANNERS[TRAVELLED.test(npc.role?.en||'')?[1,2,3][h%3]:h%4][es];
 const what=STANDS_OUT[social.people.id]?.[es]||(es?'una segunda mirada':'a second look');
 return {firstSight:(es?'Gente de este pueblo es ':'This people is ')+(social.familiarity==='rare'?(es?'muy rara aquí: ':'very rare here: '):(es?'poco común aquí: ':'uncommon here: '))+what+'; '+manner+(es?'':'')+(look?'; '+look:'')+(es?'. Una sola vez, sin estereotipos.':'. Once only, no stereotypes.')};
}
