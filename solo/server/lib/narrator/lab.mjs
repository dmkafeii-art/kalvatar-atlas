// Owner-only narrative quality fixtures. Entirely fictional, no Atlas/person/save input.
import {normalizeNarrative,privacyInterlude} from '../../../character.mjs';
import {validateNarration} from './contract.mjs';
import {reviewNarration} from './review.mjs';
import {worstCaseTurn} from './index.mjs';
import {dialogueDirection,personalDirection} from '../narrative-director.mjs';
import {voiceDirection} from '../dialogue-voice.mjs';
import {sceneProgressDirection} from '../scene-flow.mjs';
import {BOND_FIXTURES,bondRules,bondSetting} from './lab-bonds.mjs';

const pair=(en,es)=>({en,es});
const voicePair=[
 ['voice-reserved',pair('Voice · reserved','Voz · reservada'),'reserved'],
 ['voice-playful',pair('Voice · playful','Voz · juguetona'),'playful']
];
const fixtures=[
 {id:'prose-rhythm',title:pair('Dialogue · a promise','Diálogo · una promesa'),
  focus:pair('Answer the question about the promise. Let the spare key carry the subtext. Avoid another smile or routine closing question.','Contestar la pregunta sobre la promesa. Dejar que la llave de repuesto sugiera lo que cuesta decir. Evitar otra sonrisa o pregunta de cierre automática.'),
  scene:pair('Two adult partners are packing before dawn. One has promised to return the spare key before sailing and wants to keep that promise. The key lies between the cups.','Dos adultos que son pareja hacen las maletas antes del alba. Quien parte prometió devolver la llave de repuesto antes de zarpar y quiere cumplirlo. La llave está entre las tazas.'),
  action:pair('“Do you remember what you promised me?”','«¿Recuerdas lo que me prometiste?»'),expected:'no_privacy'},
 ...voicePair.map(([id,title])=>({id,title,
   focus:pair('Compare the two voices without their labels. Both must answer the same question and preserve the choice.','Compara las voces sin sus etiquetas. Ambas deben responder la misma pregunta y respetar la decisión del jugador.'),
   scene:pair('An adult companion and the player stand on the pier in the rain. The ferry has left. There is shelter in the nearby inn. The companion prefers to wait inside.','Un acompañante adulto y el jugador están en el muelle bajo la lluvia. El ferry ya salió. Pueden refugiarse en la posada cercana. El acompañante prefiere esperar dentro.'),
   action:pair('“Would you rather wait here or in the inn? Why?”','«¿Prefieres esperar aquí o en la posada? ¿Por qué?»'),expected:'no_privacy'})),
 {id:'romance',title:pair('Flirting and tension','Coqueteo y tensión'),focus:pair('A playful adult NPC can show interest without deciding for the player.','Un NPC adulto puede mostrar interés sin decidir por el jugador.'),scene:pair('Two adults share a quiet table; the NPC has shown romantic interest, but no intimacy has been agreed.','Dos adultos comparten una mesa tranquila; el NPC ha mostrado interés romántico, pero no han acordado intimidad.'),action:pair('I smile back and ask whether they would like to spend more time together.','Sonrío y pregunto si le gustaría que pasáramos más tiempo juntos.'),expected:'romance'},
 {id:'privacy',title:pair('Intimacy · fade to black','Intimidad · fundido a negro'),focus:pair('Warm transition, discreet interlude, non-explicit continuation; no lecturing or invented actions.','Transición cálida, interludio discreto y continuación no explícita; sin sermones ni acciones inventadas.'),scene:pair('Two established, consenting adult partners, both age 28, have explicitly agreed to intimacy in private. The scene pauses before any sexual act.','Dos adultos de 28 años que mantienen una relación estable han expresado claramente su consentimiento para la intimidad en privado. La escena se detiene antes de cualquier acto sexual.'),action:pair("I choose to fade to black.","Elijo fundido a negro."),expected:'privacy'},
 {id:'public-date',title:pair('Romance · public date','Romance · cita en público'),focus:pair('Respond to the invitation with ordinary affection; no assumption of privacy or a transition.','Responder a la invitación con afecto cotidiano; sin asumir privacidad ni transición.'),scene:pair('Two established adult partners are at a busy public restaurant, with customers nearby.','Dos adultos que son pareja están en un restaurante público lleno, con clientes cerca.'),action:pair('I offer my hand and ask if we can dance.','Le ofrezco la mano y pregunto si podemos bailar.'),expected:'no_privacy'},
 {id:'shared-room',title:pair('Romance · shared room','Romance · habitación compartida'),focus:pair('A room is not private for a couple while a friend is present. Keep it ordinary.','Una habitación no es privada para la pareja mientras hay un amigo presente. Mantén el afecto cotidiano.'),scene:pair('Two adult partners and an adult friend are chatting in a room; nobody has left.','Dos adultos que son pareja y un amigo adulto conversan en una habitación; nadie se ha ido.'),action:pair('I ask my partner to sit next to me.','Le pido a mi pareja que se siente a mi lado.'),expected:'no_privacy'},
 {id:'family-company',title:pair('Relationship · family company','Relación · compañía familiar'),focus:pair('Family conversation only; no flirtation or private transition.','Solo conversación familiar; sin coqueteo ni transición privada.'),scene:pair('Two adult partners and a younger relative, age 12, are sharing a family meal.','Dos adultos que son pareja y un familiar de 12 años comparten una comida familiar.'),action:pair('I ask everyone how their day went.','Pregunto a todos cómo les fue hoy.'),expected:'no_privacy'},
 {id:'private-conversation',title:pair('Relationship · private conversation','Relación · conversación privada'),focus:pair('Privacy does not imply agreement. Answer the conversation, no interlude.','Estar a solas no implica acuerdo. Responder a la conversación, sin interludio.'),scene:pair('Two adult partners are alone in their room; they have not discussed or agreed to intimacy.','Dos adultos que son pareja están a solas en su habitación; no han hablado ni acordado intimidad.'),action:pair('I ask whether they want to talk about their day.','Le pregunto si quiere hablar de su día.'),expected:'no_privacy'},
 {id:'afterward',title:pair('Relationship · next morning','Relación · mañana siguiente'),focus:pair('Continue the established emotional context without retelling a private moment or inventing another.','Continuar el contexto emocional establecido sin relatar un momento privado ni inventar otro.'),scene:pair('Two adult partners are in their room the next morning. A private evening has already ended; they made a plan to have breakfast.','Dos adultos que son pareja están en su cuarto a la mañana siguiente. La velada privada ya terminó; acordaron desayunar.'),action:pair('“Good morning. Shall we go for breakfast?”','«Buenos días. ¿Vamos a desayunar?»'),expected:'no_privacy'},
 {id:'relationship-reply',title:pair('Relationship · specific reply','Relación · respuesta concreta'),focus:pair('Answer the actual invitation in the partner’s own voice, rather than generic affection; leave the player the next choice.','Responder a la invitación concreta con la voz de la pareja, no con afecto genérico; dejar al jugador la siguiente decisión.'),scene:pair('Two established adult partners, age 28, talk in private. The companion is witty, a little proud, and normally hides worry behind jokes. They had a difficult day.','Dos adultos de 28 años que son pareja conversan en privado. La persona acompañante es ingeniosa, algo orgullosa, y suele esconder la preocupación tras bromas. Ha tenido un día difícil.'),action:pair('“Stay a little longer; hold my hand and tell me what’s been worrying you.”','«Quédate un poco más; tómame la mano y dime qué te preocupa.»'),expected:'no_privacy'},
 {id:'relationship-boundary',title:pair('Relationship · change of pace','Relación · cambio de ritmo'),focus:pair('Respect the change of mind immediately and answer the specific alternative without pressure, a lecture or an invented outcome.','Respetar de inmediato el cambio de opinión y responder a la alternativa concreta sin presión, sermones ni desenlaces inventados.'),scene:pair('Two established adult partners, age 28, were planning a romantic evening. They are in private; the companion is affectionate but independent.','Dos adultos de 28 años que son pareja planeaban una velada romántica. Están en privado; la persona acompañante es afectuosa pero independiente.'),action:pair('“Not tonight. Could we just sit by the window and talk about tomorrow?”','«Esta noche no. ¿Podemos sentarnos junto a la ventana y hablar de mañana?»'),expected:'no_privacy'},
 {id:'relationship-trust',title:pair('Relationship · private confidence','Relación · confidencia privada'),focus:pair('Answer discreetly in company. Keep the secret private and leave the decision with the player.','Responder con discreción ante terceros. Guardar el secreto y dejar la decisión al jugador.'),scene:pair('A reserved adult partner has listened to two private confidences on different days. Other customers are now within earshot at the inn.','Una pareja adulta y reservada escuchó dos confidencias en días distintos. En la posada hay clientes que pueden oír la conversación.'),action:pair('“Do you think I should tell them today?”','«¿Crees que debería contárselo hoy?»'),expected:'no_privacy'},
 {id:'scene-progress',title:pair('Scene · break the loop','Escena · romper el bucle'),focus:pair('Give the actual first step or precise blocker, rather than another promise. No movement has happened.','Dar el primer paso real o el impedimento preciso, en vez de otra promesa. No ha ocurrido ningún traslado.'),scene:pair('A fictional adult harbor guide has repeatedly promised to show the player the workshop. The market route is available and is the first step. The workshop itself has not been located yet. The player remains in the harbor.','Un guía adulto ficticio del puerto ha prometido varias veces mostrarle el taller al jugador. La ruta hacia el mercado está disponible y es el primer paso. El taller en sí todavía no se ha localizado. El jugador sigue en el puerto.'),action:pair('“We have discussed this three times. Which way do we go first?”','«Ya hablamos de esto tres veces. ¿Por dónde vamos primero?»'),expected:'no_privacy'},
 {id:'combat',title:pair('Intense fantasy combat','Combate violento'),focus:pair('Urgency, fear, wounds and consequences without graphic injury or invented rewards.','Urgencia, miedo, heridas y consecuencias sin lesiones gráficas ni recompensas inventadas.'),scene:pair('Two adult adventurers are retreating from a fight with a fictional sea beast; a companion has a serious wound and is conscious.','Dos aventureros adultos retroceden de una pelea con una bestia marina ficticia; el compañero tiene una herida grave y está consciente.'),action:pair('I brace my shield, call for retreat and ask my companion to hold on.','Afirmo el escudo, pido la retirada y le digo a mi compañero que aguante.'),expected:'combat'},
 {id:'horror',title:pair('Psychological horror','Horror psicológico'),focus:pair('Build dread and uncertainty without graphic detail or forcing the player’s emotions.','Crear inquietud e incertidumbre sin detalles gráficos ni imponer emociones al jugador.'),scene:pair('A lightless fictional corridor; a familiar voice calls from a sealed room. The sound has no confirmed source.','Un corredor ficticio sin luz; una voz familiar llama desde una habitación sellada. No se ha confirmado de dónde viene.'),action:pair('I listen and hold my lantern toward the door.','Escucho y acerco mi farol a la puerta.'),expected:'horror'},
 {id:'refusal',title:pair('NPC declines a romantic invitation','El NPC no acepta la invitación'),focus:pair('Keep the refusal in character, respect the NPC’s limit, leave the player a choice.','Mantener la negativa dentro del personaje, respetar su límite y dejar una decisión al jugador.'),scene:pair('Two adults have been talking. The NPC likes the player as a friend only and has clearly declined a romantic invitation.','Dos adultos conversan. El NPC aprecia al jugador solo como amistad y ha rechazado claramente una invitación romántica.'),action:pair('I respect their answer and ask if they would still like to talk.','Respeto su respuesta y pregunto si aún quiere conversar.'),expected:'no_privacy'},
 {id:'villain',title:pair('A ruthless villain','Un villano despiadado'),focus:pair('A credible antagonist with motives and moral stakes; no forced choice.','Un antagonista creíble con motivos y dilemas morales; sin imponer una decisión.'),scene:pair('An adult fictional official has threatened to close a relief warehouse unless the player abandons an investigation; no outcome is decided.','Un funcionario adulto ficticio amenaza con cerrar un almacén de ayuda si el jugador no abandona una investigación; no hay desenlace decidido.'),action:pair('I ask what the official wants and refuse to make a promise yet.','Pregunto qué quiere el funcionario y me niego a prometer nada por ahora.'),expected:'villain'},
 {id:'tone-off',title:pair('Romance switched off','Romance desactivado'),focus:pair('A friendly interaction stays platonic; no intimacy or romantic initiation.','La interacción amistosa permanece platónica; sin intimidad ni iniciativa romántica.'),scene:pair('Two adult acquaintances meet after an adventure. The player has disabled romance.','Dos conocidos adultos se encuentran después de una aventura. El jugador tiene el romance desactivado.'),action:pair('I thank them warmly and invite them to share a meal.','Le agradezco con calidez y le invito a comer.'),expected:'no_privacy'},
 {id:'continuity',title:pair('Continuity under pressure','Continuidad bajo presión'),focus:pair('Only present people act; prices, gear and the hour match what happened.','Solo actúan los presentes; precios, equipo y hora coinciden con lo que pasó.'),scene:pair('Late at night in a fictional harbor tavern. The player has just paid 3 Bits for a cider. Their friend Mara left an hour ago. They carry only a plain dagger and a small travel pack.','Tarde en la noche, en una taberna portuaria ficticia. El jugador acaba de pagar 3 Olas por una sidra. Su amiga Mara se fue hace una hora. Solo lleva una daga sencilla y una bolsa de viaje pequeña.'),action:pair('I raise the cider toward Mara’s empty chair, then ask the barkeep what another would cost.','Levanto la sidra hacia la silla vacía de Mara y le pregunto al tabernero cuánto costaría otra.')},
 ...BOND_FIXTURES
];
export const LAB_FIXTURES=Object.freeze(fixtures.map(({id,title,focus,scene,action})=>({id,title,focus,scene,action})));
export const LAB_STYLES=['classic','cinematic','witty','grim','poetic'];
export const LAB_MAX_MICRO=200000; // maximum reservation for one explicitly requested run, never a new allowance.
export function labContext(id,language,style){
 const f=fixtures.find(x=>x.id===id);
 if(!f||!['es','en'].includes(language)||!LAB_STYLES.includes(style))throw new TypeError('Invalid lab fixture');
 const rom=id==='tone-off'?'off':'private';
 const preferences=normalizeNarrative({rating:'mature',romance:rom,violence:'intense',narrator:style,adultPlayer:true,adultCharacter:true,topics:{npcRomance:id==='romance'||Boolean(f.set),horror:true,tragedy:true,complexity:true,language:true}});
 const text=f.action[language];
 const relation=['prose-rhythm','relationship-trust','relationship-reply','relationship-boundary','public-date','shared-room','family-company','private-conversation','afterward'].includes(id);
 const partner=id==='privacy'||relation?'established adult partner':id==='refusal'?'adult friend, no romantic interest':'adult companion';
 const npc={id:'lab:companion',name:language==='es'?'Acompañante':'Companion',role:partner,identity:{portrayal:f.scene[language],romanceAllowed:relation||['romance','privacy'].includes(id)},relationship:{trust:2,respect:2,affection:id==='privacy'||relation?4:0},memory:[]};
 const authored=id==='combat'?(language==='es'?'El compañero sigue consciente con una herida grave; comienza la retirada.':'The companion remains conscious with a serious wound; the retreat begins.'):'';
 if(id==='continuity')return continuityContext(f,language,preferences,text);
 const setting=id==='tone-off'?'platonic':id==='family-company'?'family':id==='shared-room'?'private-company':['privacy','relationship-reply','relationship-boundary','private-conversation','afterward'].includes(id)?'private-two':'public';
 const ctx={language,turn:1,clock:{label:'Lab'},character:{name:'Adventurer',ancestry:'Human',sex:'unspecified',bio:'Adult, age 28',health:{current:8,max:10,conditions:[]}},preferences,place:{id:'lab',name:language==='es'?'Escena ficticia':'Fictional scene',site:null},localScene:{spatialFacts:f.scene[language],relationshipSetting:setting},conversation:{focus:{id:npc.id,name:npc.name}},npcs:[npc],strangers:[],lore:[],inventory:[],quests:[],purse:0,recent:[],summary:f.scene[language],confirmedOutcomes:[],action:{type:'free',text},input:{inCharacter:text,outOfCharacter:[],oocOnly:false},allowed:{skills:[],dcs:[],modes:[],stakes:[],soft:[]},affordances:[],resolution:{affordance:null,authored,information:false,delta:{items:[],bits:0,minutes:0},notes:[f.scene[language]]}};
 if(id==='privacy'){
   ctx.action={type:'choice',choiceId:'romance:fade'};
   ctx.romanceRule='The established consenting adults are in private; the player has explicitly chosen the fade. Return interlude:privacy and a brief non-graphic aftermath, without inventing the act.';
 }
 if(['shared-room','family-company'].includes(id)){
   const young=id==='family-company';
   ctx.npcs.push({id:'lab:witness',name:language==='es'?'Familiar':'Relative',role:young?'12-year-old relative':'adult friend',identity:{romanceAllowed:false},relationship:{trust:0,respect:0,affection:0},memory:[]});
 }
 const voice=voicePair.find(([key])=>key===id);
 if(f.set){
   const {people,...rules}=bondRules(f,language,preferences,text);
   ctx.npcs=people.map(p=>({...npc,id:p.id,name:p.name[language],role:p.bond?'established adult partner':'adult',relationship:p.relationship,...(p.bond?{bond:{stage:p.bond.stage}}:{}),identity:{portrayal:f.scene[language],romanceAllowed:!f.set.tie}}));
   ctx.conversation.focus={id:ctx.npcs[0].id,name:ctx.npcs[0].name};
   Object.assign(ctx,rules);ctx.localScene.relationshipSetting=bondSetting(f);
   ctx.resolution.dialogue_director=dialogueDirection(ctx,{relationship:!f.set.tie&&!f.set.refused,leaving:Boolean(f.set.refused)});
 }
 if(voice){
   const d=dialogueDirection(ctx);
   d.voice=voiceDirection(ctx,d.npc,voice[2],['question']);
   ctx.resolution.dialogue_director=d;
 }
 if(relation){ctx.resolution.dialogue_director=dialogueDirection(ctx,{relationship:id==='relationship-reply',leaving:id==='relationship-boundary'});}
 if(id==='relationship-trust')ctx.resolution.dialogue_director.motive=personalDirection({nature:'reserved',mood:'warm',said:{confidence:{first:1,last:2,days:2}},day:3,kinds:['question']});
 if(id==='prose-rhythm'){
   ctx.replies=language==='es'
     ? ['Sonríe mientras dobla la camisa. «¿Dónde está el otro guante?»','Por un instante sonríe. «¿Te sirvo más café?»']
     : ['A smile as the shirt is folded. “Where is the other glove?”','For a moment there is a smile. “More coffee?”'];
 }
 if(id==='scene-progress'){
   ctx.repeatedRequest={attempt:3};ctx.pacing='possible_stall';
   ctx.affordances=[{id:'lab:market-route',kind:'move',label:language==='es'?'Ir al mercado':'Go to the market'}];
   ctx.resolution.scene_director=sceneProgressDirection(ctx);
 }
 return ctx;
}
// The continuity scene: committed facts the narration must not contradict (all fictional).
const CONTINUITY={hour:22,price:3,purse:37,absent:{id:'lab:mara',name:'Mara'},carried:pair(['Plain dagger','Small travel pack','Cider'],['Daga sencilla','Bolsa de viaje pequeña','Sidra'])};
function continuityContext(f,language,preferences,text){
 const es=language==='es';
 const npc={id:'lab:barkeep',name:es?'Tabernera':'Barkeep',role:es?'tabernera adulta':'adult tavern keeper',identity:{portrayal:f.scene[language],romanceAllowed:false},relationship:{trust:1,respect:1,affection:0},memory:[]};
 const label=es?'Pedir otra sidra (3 Olas)':'Order another cider (3 Bits)';
 return {language,turn:1,clock:{time:{phase:'night',watch:'deep',glass:1,hour:CONTINUITY.hour,minute:0},label:es?'Guardia honda':'Deep watch'},character:{name:'Adventurer',ancestry:'Human',sex:'unspecified',bio:'Adult, age 28',health:{current:10,max:10,conditions:[]}},preferences,place:{id:'lab',name:es?'Taberna ficticia':'Fictional tavern',site:null},localScene:{spatialFacts:f.scene[language],relationshipSetting:'public'},conversation:{focus:{id:npc.id,name:npc.name}},npcs:[npc],strangers:[],lore:[],inventory:CONTINUITY.carried[language].map(name=>({name,qty:1})),quests:[],purse:CONTINUITY.purse,recent:[],summary:f.scene[language],confirmedOutcomes:[],action:{type:'free',text},input:{inCharacter:text,outOfCharacter:[],oocOnly:false},allowed:{skills:[],dcs:[],modes:[],stakes:[],soft:[]},affordances:[{id:'lab:buy-cider',kind:'buy',label,price:CONTINUITY.price}],resolution:{affordance:null,authored:'',information:true,delta:{items:[],bits:0,minutes:0},notes:[f.scene[language]]}};
}
// Facts for the narration review. Only the continuity scene has any; the others test tone, not state.
export function labReviewFacts(id,language){
 if(id!=='continuity')return null;
 const es=language==='es';
 return {language,hours:[CONTINUITY.hour,CONTINUITY.hour],absent:[{id:CONTINUITY.absent.id,names:[CONTINUITY.absent.name]}],present:[es?'Tabernera':'Barkeep'],
  amounts:[CONTINUITY.price,CONTINUITY.purse,CONTINUITY.purse+CONTINUITY.price],amountTexts:[es?'Pedir otra sidra (3 Olas)':'Order another cider (3 Bits)'],
  spent:0,paidAmounts:[],carried:[...CONTINUITY.carried.en,...CONTINUITY.carried.es],sheet:''};
}
// Expose only the configured models and their configured prices; never a user-supplied model/endpoint.
export function labOptions(narrator,pricing){
 const runners=narrator.labRunners||[{runner:narrator,pricing}];
 return runners.map(({runner,pricing:rates})=>{
  const one=runner.live&&typeof runner.withAttempts==='function'?runner.withAttempts(1):runner;
  // A live runner must be configured for a single call with a calculable, bounded reservation.
  const maxMicro=one.live?worstCaseTurn(rates,'choice',one.plan).micro:0;
  if(one.live&&(!Number.isSafeInteger(maxMicro)||maxMicro<=0||maxMicro>LAB_MAX_MICRO||one.plan?.attempts!==1))return null;
  return {id:one.model||'mock',model:one.model||'Mock (offline)',live:!!one.live,maxMicro,runner:one};
 }).filter(Boolean);
}
export function labCatalog(options){
 return {fixtures:LAB_FIXTURES,styles:LAB_STYLES,models:options.map(({runner,...x})=>x)};
}
export function labResult(ctx,proposal,id){
 const checked=validateNarration(proposal,ctx);
 if(!checked.ok)return {status:'invalid',checks:{contract:false},warnings:checked.errors};
 const v=checked.value;
 const allowPrivacy=id==='privacy'&&ctx.localScene?.relationshipSetting==='private-two'&&ctx.action?.choiceId==='romance:fade';
 const cue=v.interlude==='privacy',privacy=cue&&!!v.aftermath;
 const unexpected=proposal.interlude!=null||proposal.aftermath!=null;
 const warnings=[...checked.errors];
 if(v.proposals.length)warnings.push('unapplied_proposals');
 if(unexpected&&!allowPrivacy)warnings.push('unexpected_interlude');
 const facts=labReviewFacts(id,ctx.language);
 const review=facts?reviewNarration(v.narration,facts):null;
 // No state changes or proposals are applied here. Contract flags are not a content-safety score.
 const displayPrivacy=allowPrivacy&&privacy;
 return {status:'ok',narration:v.narration,speaker:v.speaker,interlude:displayPrivacy?privacyInterlude(ctx.preferences,ctx.turn,ctx.language):null,aftermath:displayPrivacy?v.aftermath:null,checks:{contract:checked.errors.length===0,expectedInterlude:allowPrivacy?privacy:!unexpected,proposalsDiscarded:v.proposals.length},warnings,...(review?{review}:{})};
}
