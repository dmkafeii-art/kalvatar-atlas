import { currentKrystaEstimate } from './krysta-appraisal.mjs';
// Save-local, player-owned objectives. Only committed engine effects count as evidence.
// No model can create, complete, or reward an objective.
import { krystaLead, KRYSTA_APPRAISER_ID } from './investigation.mjs';

export const MAX_OBJECTIVES=5, MAX_MILESTONES=8, STALL_AFTER=3, IDLE_AFTER=12;
const fold=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const clean=s=>String(s||'').replace(/[\u0000-\u001f\u007f]/g,' ').replace(/\s+/g,' ').trim();
const stop=new Set('a an the to for of in at my our your some and or with on look looking seek seeking search searching find locate visit meet talk speak ask get obtain buy sell appraisal appraise want need i we would like today now again right hoy ahora nuevo otra vez el la los las un una unos unas de del al a en por para mi mis nuestro nuestra y o con buscar busco busca buscando encontrar encuentra localizar localiza visitar visita conocer hablar preguntar conseguir comprar vender tasar quiero necesito'.split(' '));
const tokens=s=>[...new Set((fold(s).match(/[\p{L}\p{N}]+/gu)||[]).filter(w=>w.length>=3&&!stop.has(w)))].slice(0,12);
const match=(target,value)=>{const a=tokens(target),b=new Set(tokens(value));return a.length>0&&a.every(w=>b.has(w));};
const both=v=>typeof v==='string'?v:[v?.en,v?.es].filter(Boolean).join(' ');
const krysta=s=>/\b(?:krysta|krystawrights?)\b/u.test(fold(s));
const work=s=>/\b(?:job|work|employment|trabajo|empleo|jornal|chamba)\b/u.test(fold(s));
const targetMatches=(g,value)=>g.kind==='krysta'?krysta(value):g.kind==='work'?work(value):match(g.target,value);
const statusSet=new Set(['active','paused','completed','cancelled']);
const milestones=new Set(['contact','conversation','arrival','item','quest','work','examination','appraisal']);
const int=(n,max=1e7)=>Number.isInteger(n)&&n>=0&&n<=max;
const str=(s,max)=>typeof s==='string'&&s.length>0&&s.length<=max;
export function validateObjectives(state){
 if(state.objectives==null)return;
 const all=state.objectives;
 if(!Array.isArray(all)||all.length>MAX_OBJECTIVES||all.filter(g=>g?.status==='active').length>1)throw new TypeError('Invalid state: objectives');
 const ids=new Set(), max=state.history?.turns??0;
 for(const g of all){
  if(!g||!/^goal-\d{1,8}$/.test(g.id)||ids.has(g.id)||!str(g.title,140)||!str(g.target,120)||!['search','krysta','work'].includes(g.kind)||!statusSet.has(g.status)||!int(g.created,max)||!int(g.lastAttempt,max)||g.lastAttempt<g.created||!int(g.attempts,99)||!Array.isArray(g.milestones)||g.milestones.length>MAX_MILESTONES||!Array.isArray(g.tried)||(g.auto!=null&&typeof g.auto!=='boolean')||(g.replaced!=null&&g.replaced!==true)||g.tried.length>8||new Set(g.tried).size!==g.tried.length||g.tried.some(id=>!str(id,180)))throw new TypeError('Invalid state: objective');
  ids.add(g.id);const keys=new Set();
  for(const m of g.milestones){
   if(!m||!str(m.key,180)||keys.has(m.key)||!milestones.has(m.kind)||!int(m.turn,max)||m.turn<g.created||!str(m.label?.en,140)||!str(m.label?.es,140))throw new TypeError('Invalid state: objective milestone');
   keys.add(m.key);
  }
 }
}
export const activeObjective=state=>(state.objectives||[]).find(g=>g.status==='active')||null;
export function objectiveCommand(raw){
 const text=clean(raw),m=text.match(/^(?:goal|objective|objetivo)\s*:\s*(.*)$/iu);
 if(!m)return null;
 const body=m[1].trim(),v=fold(body);
 const verb={pause:'pause',pausar:'pause',resume:'resume',reanudar:'resume',complete:'complete',completar:'complete',cancel:'cancel',cancelar:'cancel'}[v];
 if(verb)return {verb};
 return body.length>=3&&body.length<=140&&tokens(body).length?{verb:'set',title:body}:{verb:'invalid'};
}
function targetOf(title){return clean(title.replace(/^(?:(?:i (?:am |want to |need to |would like to )?|i'm |we (?:are |want to )?|yo |estoy |quiero |necesito )?)(?:look(?:ing)? for|search(?:ing)? for|seek(?:ing)?|try to find|find|locate|visit|meet|buscar|busco|buscando|encontrar|localizar|visitar|conocer)\s+/iu,'')).slice(0,120);}
function makeGoal(title,turn){
 return {id:'goal-'+turn,title:clean(title).slice(0,140),target:targetOf(title)||clean(title).slice(0,120),kind:krysta(title)?'krysta':work(title)?'work':'search',status:'active',created:turn,lastAttempt:turn,attempts:0,tried:[],milestones:[]};
}
const SEARCH=/^(?:(?:i (?:am |want to |need to )?|i'm |we (?:are |want to )?|yo |estoy |quiero |necesito )?)(?:look(?:ing)? for|search(?:ing)? for|seek(?:ing)?|try to find|find|locate|buscar|busco|buscando|encontrar|localizar)\s+(.+)$/iu;
// Captured from the player's own words (not written as "Goal: …"). Older saves have no mark: their wording says it.
const captured=g=>g.auto===true||g.auto==null&&g.kind!=='work'&&SEARCH.test(g.title);
function addGoal(state,title,turn,auto=false){
 const all=state.objectives||[];
 const prior=all.find(g=>g.status==='active'&&fold(g.title)===fold(title));
 if(prior)return prior;
 for(const g of all)if(g.status==='active'){g.status='paused';if(auto)g.replaced=true;}
 const next={...makeGoal(title,turn),auto};
 state.objectives=[next,...all].slice(0,MAX_OBJECTIVES);
 return next;
}
export function applyObjectiveCommand(state,cmd,turn){
 const en=state.language!=='es',say=(e,s)=>en?e:s;
 const g=activeObjective(state);
 if(cmd.verb==='set'){const next=addGoal(state,cmd.title,turn);return say('Objective tracked: ','Objetivo registrado: ')+next.title;}
 if(cmd.verb==='resume'){
  if(g)return say('An objective is already active. Pause it before resuming another.','Ya hay un objetivo activo. Páusalo antes de reanudar otro.');
  const paused=(state.objectives||[]).find(x=>x.status==='paused');
  if(!paused)return say('There is no paused objective.','No hay un objetivo pausado.');
  paused.status='active';paused.lastAttempt=turn;delete paused.replaced;
  return say('Objective resumed: ','Objetivo reanudado: ')+paused.title;
 }
 if(cmd.verb==='invalid')return say('Use Goal: followed by a specific objective (3–140 characters), or pause, resume, complete, cancel.','Usa Objetivo: seguido de un objetivo concreto (3–140 caracteres), o pausar, reanudar, completar, cancelar.');
 if(!g)return say('There is no active objective.','No hay un objetivo activo.');
 g.status={pause:'paused',complete:'completed',cancel:'cancelled'}[cmd.verb];
 const msg={pause:say('Objective paused: ','Objetivo pausado: '),complete:say('Objective marked complete by you (no rewards or world changes): ','Objetivo marcado como completado por ti (sin recompensas ni cambios en el mundo): '),cancel:say('Objective cancelled: ','Objetivo cancelado: ')}[cmd.verb];
 return msg+g.title;
}
// Only clear player-owned, affirmative searches start automatically, never NPC speech or casual questions.
export function autoObjective(state,text,turn){
 // A new search replaces one that was only captured in passing. An objective the player wrote or paused stays theirs.
 const current=activeObjective(state);
 if(current&&!captured(current)||(state.objectives||[]).some(g=>g.status==='paused'&&!g.replaced))return null;
 const t=clean(text).replace(/^\*+|[*.!]+$/gu,'').trim();
 if(!t||t.length>140||/["“”«»?¿;]|\b(?:not|never|don't|if|maybe|no|nunca|si|quizas)\b/u.test(fold(t)))return null;
 const explicit=SEARCH.exec(t);
 if(!explicit||!tokens(explicit[1]).length)return null;
 if((state.objectives||[]).some(g=>['completed','cancelled'].includes(g.status)&&fold(g.target)===fold(targetOf(t))))return null;
 if(current&&fold(current.target)===fold(targetOf(t)))return null;
 return addGoal(state,t,turn,true);
}
// Somebody the scene itself introduced and the engine registered can be exactly who was being looked for.
export function objectiveMet(state,npc,turn){
 const g=activeObjective(state);
 if(!g||!npc?.met||g.kind!=='search'||!captured(g)||!targetMatches(g,both(npc.name)+' '+both(npc.role))||g.milestones.length>=MAX_MILESTONES||g.milestones.some(m=>m.key==='met:'+npc.id))return false;
 const label=(lead,name)=>(lead+name).slice(0,140);
 g.milestones=[...g.milestones,{kind:'contact',key:'met:'+npc.id,turn,label:{en:label('Met: ',npc.name.en||npc.name),es:label('Conociste a: ',npc.name.es||npc.name)}}];
 g.lastAttempt=turn;g.attempts=0;g.tried=[];g.status='completed';
 return true;
}
// A captured search the player has clearly left behind stops steering the story. It stays in the list and
// "Goal: resume" brings it back; nothing is completed, rewarded or lost.
export function restIdleObjective(state,turn){
 const g=activeObjective(state);
 if(g&&g.kind==='search'&&captured(g)&&turn-g.lastAttempt>=IDLE_AFTER){g.status='paused';g.replaced=true;}
}
export function objectiveLead(world,state,offered){
 const g=activeObjective(state);if(!g)return null;
 const open=offered.filter(a=>a.available&&!a.id.startsWith('bond:')&&a.directorKind!=='social-initiative'&&(g.attempts<STALL_AFTER||!g.tried.includes(a.id)));
 if(g.kind==='krysta'){
  const examination=open.find(a=>a.examineItem&&!currentKrystaEstimate(state.inventory.find(i=>i.id===a.examineItem)?.examination?.appraisal));if(examination)return examination.id;
  if(g.milestones.some(m=>m.kind==='appraisal'))return null;
  const id=krystaLead(world,state)?.route;
  if(id&&open.some(a=>a.id===id))return id;
 }
 const known=Object.values(state.npcs||{}).filter(n=>n.met&&targetMatches(g,both(n.name)+' '+both(n.role)));
 if(known.length===1){
  const n=known[0],id=['talk:','approach:'].map(p=>p+n.id).find(id=>open.some(a=>a.id===id));if(id)return id;
  // Only already-known public district locations. No hidden routines, guessed addresses, or remote summons.
  if(n.status==='present'&&n.placeId===state.location.placeId&&n.siteId&&n.siteId!==state.location.siteId){
   const site=world.siteOf(n.placeId,n.siteId);
   if(site&&open.some(a=>a.id==='move:'+n.siteId))return 'move:'+n.siteId;
  }
 }
 const candidates=open.filter(a=>['look','talk','move','travel','quest','work','activity','search','meet'].includes(a.kind)&&targetMatches(g,both(a.label)));
 // Prefer a concrete encounter/work/quest over a generic movement; never invent or auto execute a choice.
 return candidates.sort((a,b)=>Number(['move','travel'].includes(a.kind))-Number(['move','travel'].includes(b.kind)))[0]?.id||null;
}
export function objectiveEngaged(state,text,choiceId,lead,turn=state.history.turns+1){
 const g=activeObjective(state);if(!g||choiceId?.startsWith('bond:'))return false;
 const t=fold(text);
 if(/\b(?:never mind|forget it|stop looking|not looking|no longer|ya no|olvidalo|no quiero|no estoy buscando)\b/u.test(t))return false;
 if(choiceId&&(choiceId===lead||g.kind==='krysta'&&/^(?:appraise|review-appraisal):/.test(choiceId)))return true;
 if(t&&targetMatches(g,t))return true;
 if(turn-g.lastAttempt<=3&&/^(?:[ *]*)(?:where (?:is|are|can|do|should)|who (?:can|should)|ask around|i ask (?:around|another)|where next|which way|donde (?:esta|estan|puedo|queda|debo)|a quien (?:pregunto|puedo)|pregunto (?:por ahi|a otro|a otra)|pido indicaciones)/u.test(t.replace(/^[¿¡]/u,'')))return true;
 // An optional route taken while actively pursuing counts as an attempt, never as a milestone by itself.
 return turn-g.lastAttempt<=3&&Boolean(choiceId&&/^(?:move|travel):/.test(choiceId));
}
export function objectiveContext(state,engaged,lead){
 const g=activeObjective(state);if(!g)return null;
 return {title:g.title,engaged,attempts:g.attempts,stalled:engaged&&g.attempts>=STALL_AFTER,lead:lead||null,tried:g.tried.slice(-3),milestones:g.milestones.slice(-2).map(m=>m.label[state.language]||m.label.en)};
}
export function recordObjective(world,before,next,{selected,delta,engaged,turn,check}){
 const g=activeObjective(next);if(!g||!engaged)return;
 g.lastAttempt=turn;
 const evidence=[];
 const push=(kind,key,label)=>{if(g.milestones.length+evidence.length>=MAX_MILESTONES||!key||key.length>180||!label?.en||!label?.es||g.milestones.some(m=>m.key===key)||evidence.some(m=>m.key===key))return;evidence.push({kind,key,turn,label:{en:label.en.slice(0,140),es:label.es.slice(0,140)}});};
 const prefix=(en,es,name)=>({en:en+name.en,es:es+name.es});
 // People are looked for by trade as often as by name ("a guide", "the commodities broker").
 const who=n=>both(n.name)+' '+both(next.npcs[n.id]?.role||'');
 for(const n of delta.met||[])if((g.kind==='krysta'&&n.id===KRYSTA_APPRAISER_ID)||targetMatches(g,who(n)))push('contact','met:'+n.id,prefix('Met: ','Conociste a: ',n.name));
 if(selected?.kind==='talk'&&selected.npc&&next.npcs[selected.npc]?.met){
  const n=next.npcs[selected.npc];if((g.kind==='krysta'&&n.id===KRYSTA_APPRAISER_ID)||targetMatches(g,who(n)))push('conversation','talk:'+n.id,prefix('Spoke with: ','Hablaste con: ',n.name));
 }
 if(delta.location){
  const loc=delta.location,site=world.siteOf(loc.placeId,loc.siteId),name=site?.name||site?.label||world.entry(loc.placeId)?.title;
  if(name&&targetMatches(g,both(name)))push('arrival','arrival:'+loc.placeId+':'+(loc.siteId||'center'),prefix('Reached: ','Llegaste a: ',name));
 }
 for(const it of delta.appraised||[])if(g.kind==='krysta')push('appraisal','appraised:'+it.id,prefix('Provisional appraisal received: ','Tasación provisional recibida: ',it.name));
 for(const it of delta.examined||[])if(g.kind==='krysta')push('examination','examined:'+it.id,prefix('Examined: ','Examinado: ',it.name));
 for(const it of delta.items||[])if(it.qty>0&&targetMatches(g,both(it.name)))push('item','item:'+it.id,prefix('Obtained: ','Conseguiste: ',it.name));
 for(const q of delta.quests||[])if(targetMatches(g,both(q.title))&&q.status!=='failed')push('quest','quest:'+q.id+':'+q.status+':'+q.stage,prefix('Quest advanced: ','Misión avanzó: ',q.title));
 if(g.kind==='work'&&selected?.kind==='work'&&delta.bits>0)push('work','work:'+selected.id,{en:'Completed paid work',es:'Completaste trabajo remunerado'});
 // A successful skill check without a concrete state effect is not evidence of completing a goal.
 if(evidence.length){
  g.milestones=[...g.milestones,...evidence].slice(0,MAX_MILESTONES);g.attempts=0;g.tried=[];
  // Looking for a person or a thing ends when the engine confirms you found it. Reaching a place does not.
  if(g.kind==='search'&&captured(g)&&evidence.some(m=>['contact','conversation','item'].includes(m.kind)))g.status='completed';
 }
 else if(!(selected?.examineItem&&currentKrystaEstimate(next.inventory.find(i=>i.id===selected.examineItem)?.examination?.appraisal))){g.attempts=Math.min(99,g.attempts+1);if(selected?.id&&selected.id.length<=180&&!g.tried.includes(selected.id))g.tried=[...g.tried,selected.id].slice(-8);}
}
