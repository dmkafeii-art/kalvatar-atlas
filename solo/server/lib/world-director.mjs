import { initiativeFor, INITIATIVE_KINDS } from './social-continuity.mjs';
// Save-local, deterministic opportunities. The clock and validated choices, never AI proposals,
// own their lifecycle. No background jobs, Atlas writes, or changes to NPC allegiance.
const pair=(en,es)=>({en,es});
const MAX_RECORDS=12, COOLDOWN=120;
const specs={
 'dock-tally':{title:pair('A dockside errand','Un encargo en los muelles'),description:pair('A cargo tally needs an extra pair of hands before the shift ends.','Hace falta ayuda con el conteo de carga antes de que acabe el turno.'),command:['i accept the tally job','acepto el trabajo de conteo'],duration:120},
 'lodge-notice':{title:pair('Word from the Lodge','Noticias de la Logia'),description:pair('A notice directs prospective Hunters to the public contract board.','Un aviso dirige a los aspirantes al Tablero público de contratos.'),command:['i read the orientation notice','leo el aviso de orientacion'],duration:180},
 'origin-contact':{title:pair('A thread from your past','Un hilo de tu pasado'),description:pair('You could ask around for a person you have registered from your past. Nothing about their whereabouts is confirmed yet.','Podrías preguntar por alguien de tu pasado que hayas registrado. Su paradero aún no está confirmado.'),command:['i follow up on my past','sigo la pista de mi pasado'],duration:180},
 'local-rumor':{title:pair('Talk of the town','Lo que se comenta'),description:pair('Nearby conversation touches on local news. It might be worth listening.','Una conversación cercana trata de noticias locales. Quizá valga la pena escuchar.'),command:['i listen to the local rumor','escucho el rumor local'],duration:120},
 'social-initiative':{title:pair('A personal moment','Un momento personal'),description:pair('Someone you know has a moment to talk.','Alguien conocido tiene un momento para conversar.'),command:['i accept the personal conversation','acepto la conversacion personal'],duration:120},
 'companion-plan':{title:pair('A companion’s plans','Los planes de un compañero'),description:pair('Your companion has a moment to discuss what comes next.','Tu compañero tiene un momento para conversar sobre lo que viene.'),command:['i ask my companion about their plans','le pregunto a mi companero por sus planes','le pregunto a mi companera por sus planes'],duration:120}
};
const initiativeText={
 'reconcile':{title:pair('A chance to clear the air','Una oportunidad de aclarar las cosas'),description:n=>pair(n.en+' seems willing to address the tension between you. You can listen or leave the matter for another time.',n.es+' parece querer hablar de la tensión entre ustedes. Puedes escuchar o dejarlo para otro momento.')},
 'catch-up':{title:pair('A familiar face','Un rostro familiar'),description:n=>pair(n.en+' recognizes you after some time apart and has a moment to catch up.',n.es+' te reconoce después de un tiempo sin conversar y tiene un momento para ponerse al día.')},
 'celebrate':{title:pair('A moment to look back','Un momento para recordar'),description:n=>pair(n.en+' has a moment to reflect on a recent accomplishment with you.',n.es+' tiene un momento para recordar contigo un logro reciente.')},
 'plans':{title:pair('Their own plans','Sus propios planes'),description:n=>pair(n.en+' would like to talk about their own priorities before the next leg of your adventure.',n.es+' quisiera conversar sobre sus propias prioridades antes de continuar la aventura.')},
 'check-in':{title:pair('A quiet check-in','Un momento de atención'),description:n=>pair(n.en+' has noticed you are carrying a burden or discomfort and seems open to talking.',n.es+' ha notado que cargas con una dificultad o malestar y parece querer conversar.')}
};
const records=s=>s.worldDirector||[];
const now=s=>s.time.elapsedMinutes;
const sameSite=(s,e)=>e.placeId===s.location.placeId&&e.siteId===s.location.siteId;
const withCompanion=(s,id,present)=>present.includes(id)&&s.party.companions.includes(id)&&s.npcs[id]?.met&&s.npcs[id]?.status==='companion';
const rumorFor=(w,e)=>w.lore.rumors.find(r=>r.ref===e.rumorRef&&r.entries.includes(e.placeId));
export function expireDirector(s){
 for(const e of records(s))if(e.status==='open'&&now(s)>=e.expiresAt){e.status='expired';e.closedAt=now(s);}
}
export function resolveDirector(s,action){
 const e=records(s).find(e=>e.id===action?.directorId&&e.status==='open');
 if(e){e.status='resolved';e.closedAt=now(s);}
}
export function advanceDirector(w,s,{clock,turn,present=[],offered=[],privateScene=false,pursuing=false,advanced=false}){
 if(!advanced||s.status!=='active'||s.health.current<=0)return null;
 expireDirector(s);
 if(privateScene||pursuing||now(s)<60)return null;
 const old=records(s);
 if(old.some(e=>e.status==='open'&&sameSite(s,e))||old.filter(e=>e.status==='open').length>=3||old.some(e=>now(s)-e.openedAt<COOLDOWN))return null;
 const {placeId,siteId}=s.location,day=clock.dayOfStory;
 const used=kind=>old.some(e=>e.kind===kind&&e.day===day);
 const has=id=>offered.some(a=>a.id===id&&a.available);
 const candidates=[];
 // Personal history can surface a real search opportunity, only for a contact
 // explicitly registered by this player and currently reachable via a real action.
 const personal=s.character?.lifePath&&(s.personalContacts||[]).find(c=>['family','mentor','friend'].includes(c.kind)&&c.stage!=='met'&&has('search:'+c.id));
 if(personal)candidates.push({kind:'origin-contact',contactId:personal.id});
 if(placeId==='goldwind'&&siteId==='commons-harbor'&&has('work:hour'))candidates.push({kind:'dock-tally'});
 if(placeId==='goldwind'&&siteId==='hunters-lodge'&&has('lodge:board')&&w.entry('hunters'))candidates.push({kind:'lodge-notice'});
 const personalMoment=present.filter(id=>has('talk:'+id)&&!old.some(e=>e.kind==='social-initiative'&&e.npc===id&&e.day===day)).map(id=>({npc:id,initiative:initiativeFor(s,id,day)})).filter(c=>c.initiative).sort((a,b)=>(s.socialContinuity.bonds[a.npc].lastTurn-s.socialContinuity.bonds[b.npc].lastTurn)||a.npc.localeCompare(b.npc))[0];
 if(personalMoment)candidates.push({kind:'social-initiative',...personalMoment});
 const npc=present.find(id=>withCompanion(s,id,present));
 if(npc)candidates.push({kind:'companion-plan',npc});
 const rumor=w.lore.rumors.find(r=>r.entries.includes(placeId)&&!s.discovered.some(d=>d.ref===r.ref)&&!old.some(e=>e.rumorRef===r.ref&&e.status==='resolved'));
 if(rumor)candidates.push({kind:'local-rumor',rumorRef:rumor.ref});
 const selected=candidates.find(c=>!used(c.kind));
 if(!selected)return null;
 const event={id:'event-'+turn,...selected,placeId,siteId,day,openedTurn:turn,openedAt:now(s),expiresAt:now(s)+specs[selected.kind].duration,status:'open'};
 s.worldDirector=[...old,event];
 while(s.worldDirector.length>MAX_RECORDS){const i=s.worldDirector.findIndex(e=>e.status!=='open');s.worldDirector.splice(i,1);}
 return event;
}
export function directorActions(w,s,offered,present){
 const out=[];
 for(const e of records(s)){
  if(e.status!=='open'||!sameSite(s,e)||now(s)>=e.expiresAt)continue;
  let a;
  if(e.kind==='dock-tally'){
   const work=offered.find(a=>a.id==='work:hour'&&a.available);
   if(work)a={...work,label:pair('Help with the cargo tally · 1 Bit / 60 min','Ayuda con el conteo de carga · 1 Ola / 60 min')};
  }else if(e.kind==='lodge-notice'){
   const board=offered.find(a=>a.id==='lodge:board'&&a.available);
   if(board)a={...board,label:pair('Read the orientation notice','Lee el aviso de orientación')};
  }else if(e.kind==='origin-contact'){
   const search=offered.find(a=>a.id==='search:'+e.contactId&&a.available&&a.kind==='contact');
   if(search)a={...search};
  }else if(e.kind==='local-rumor'){
   const r=rumorFor(w,e);
   if(r)a={kind:'activity',minutes:5,label:pair('Listen to the local rumor','Escucha el rumor local'),outcome:{text:pair('You hear an unverified rumor: '+r.text.en,'Escuchas un rumor sin verificar: '+r.text.es),effects:[{type:'discover',kind:'rumor',ref:r.ref}]}};
  }else if(e.kind==='social-initiative'&&present.includes(e.npc)&&s.npcs[e.npc]?.met){
   const talk=offered.find(a=>a.id==='talk:'+e.npc&&a.available&&a.kind==='talk'),n=s.npcs[e.npc].name;
   if(talk)a={...talk,initiative:e.initiative,label:pair('Hear '+n.en+' out','Escucha a '+n.es),outcome:{text:pair('You make time for '+n.en+' to speak about what is on their mind. No agreement, gift or change in relationship is assumed.','Le dedicas un momento a '+n.es+' para escuchar lo que quiere decir. No se da por hecho ningún acuerdo, regalo ni cambio de relación.'),effects:[]}};
  }else if(e.kind==='companion-plan'&&withCompanion(s,e.npc,present)){
   const n=s.npcs[e.npc];
   a={kind:'talk',npc:e.npc,minutes:2,label:pair('Ask '+n.name.en+' about their plans','Pregunta a '+n.name.es+' por sus planes'),outcome:{text:pair('You ask '+n.name.en+' what they would like to do next. No agreement or movement is assumed.','Preguntas a '+n.name.es+' qué le gustaría hacer después. No se da por hecho ningún acuerdo ni desplazamiento.'),effects:[]}};
  }
  if(a&&now(s)+a.minutes<=e.expiresAt)out.push({...a,id:'director:take:'+e.id,directorId:e.id,directorKind:e.kind,available:true,reason:null,keywords:[]});
 }
 return out;
}
export function matchDirectorAction(offered,text){
 const plain=String(text||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/^[\s*]+|[\s*.!]+$/g,'');
 return offered.find(a=>a.directorKind&&a.available&&specs[a.directorKind].command.includes(plain))||null;
}
export function directorView(s,offered){
 return records(s).flatMap(e=>{
  const a=offered.find(a=>a.directorId===e.id&&a.available);
  if(!a)return [];
  const spec=specs[e.kind],n=s.npcs[e.npc],personal=e.kind==='social-initiative'&&n?initiativeText[e.initiative]:null;
  return [{id:e.id,kind:e.kind,title:personal?.title||spec.title,description:personal?personal.description(n.name):e.kind==='companion-plan'&&n?pair(n.name.en+' has a moment to discuss what comes next.',n.name.es+' tiene un momento para hablar de lo que viene.'):spec.description,minutesLeft:e.expiresAt-now(s),actionId:a.id,label:a.label}];
 });
}
export function directorChanges(before,after){
 return records(after).filter(e=>records(before).find(b=>b.id===e.id)?.status!==e.status).map(e=>({id:e.id,title:specs[e.kind].title,status:e.status}));
}
export function validateDirector(s,w){
 if(s.worldDirector==null)return;
 const a=s.worldDirector,fail=()=>{throw new TypeError('Invalid world director');};
 if(!Array.isArray(a)||a.length>MAX_RECORDS||new Set(a.map(e=>e?.id)).size!==a.length||a.filter(e=>e?.status==='open').length>3)fail();
 for(const e of a){
  const spec=specs[e?.kind];
  if(!spec||e.id!=='event-'+e.openedTurn||!Number.isInteger(e.openedTurn)||e.openedTurn<1||e.openedTurn>s.history.turns||!w.isPlace(e.placeId)||(e.siteId!==null&&!w.siteOf(e.placeId,e.siteId))||!Number.isInteger(e.day)||e.day<1||!Number.isInteger(e.openedAt)||e.openedAt<0||e.openedAt>now(s)||e.expiresAt!==e.openedAt+spec.duration||!['open','resolved','expired'].includes(e.status))fail();
  if(e.status==='open'?e.closedAt!=null:!Number.isInteger(e.closedAt)||e.closedAt<e.openedAt||e.closedAt>now(s)||e.status==='expired'&&e.closedAt<e.expiresAt||e.status==='resolved'&&e.closedAt>e.expiresAt)fail();
  if(e.kind==='local-rumor'?!rumorFor(w,e):e.rumorRef!=null)fail();
  if(['companion-plan','social-initiative'].includes(e.kind)?!s.npcs[e.npc]?.met:e.npc!=null)fail();
  if(e.kind==='social-initiative'?!INITIATIVE_KINDS.includes(e.initiative)||!s.socialContinuity?.bonds?.[e.npc]:e.initiative!=null)fail();
  if(e.kind==='origin-contact'?!s.character?.lifePath||!(s.personalContacts||[]).some(c=>c.id===e.contactId&&c.placeId===e.placeId):e.contactId!=null)fail();
  if(e.kind==='dock-tally'&&(e.placeId!=='goldwind'||e.siteId!=='commons-harbor')||e.kind==='lodge-notice'&&(e.placeId!=='goldwind'||e.siteId!=='hunters-lodge'))fail();
 }
}
