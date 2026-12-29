// A scene is a location, its actual interior and its interlocutor, on one
// timeline. Keep only structural IDs and counters; never store another transcript.
const sameSpot=(s,p)=>p&&p.placeId===s.location?.placeId&&(p.siteId??null)===(s.location?.siteId??null);
export function sceneKey(state,npc=state.history?.focus??null){
  const h=state.history||{},p=(state.personalPlaces||[]).find(x=>x.inside&&sameSpot(state,x));
  const room=state.lodging,inside=room?.inside&&sameSpot(state,room)&&(state.time?.elapsedMinutes??0)<room.expiresAt;
  const keeper=['clothingShop','publicInn','armory'].map(k=>state.npcs?.[h[k]]).find(n=>n?.status==='present'&&sameSpot(state,n));
  const story=sameSpot(state,h.storyPlace)?h.storyPlace:null;
  const interior=p?['personal',p.id]:inside?['room',room.innId??null,room.startAt??null]:keeper?['venue',keeper.id]:story?['story',story.turn??null,story.npc??story.host??null]:['street'];
  return JSON.stringify([h.restores||0,state.location?.placeId??null,state.location?.siteId??null,interior,npc??null]);
}
export function sceneFlowFor(state,key){
  const flow=state.history?.sceneFlow;
  return flow?.key===key?flow:null;
}
export function sceneReplies(state,key){
  const count=sceneFlowFor(state,key)?.replies||0;
  return count?(state.history.replies||[]).slice(-count):[];
}
export function recordSceneFlow(before,next,{turn,key=sceneKey(next),progress=false,replyStored=false}){
  const old=sceneFlowFor(before,key);
  next.history.sceneFlow={key,started:old?.started??turn,turn,beats:Math.min(9999,(old?.beats||0)+1),progress:progress?turn:old?.progress??null,replies:Math.min(4,(old?.replies||0)+(replyStored?1:0))};
}
export function validSceneFlow(value,turns){
  if(value==null)return true;
  const integer=(n,min,max)=>Number.isInteger(n)&&n>=min&&n<=max;
  return typeof value==='object'&&!Array.isArray(value)&&Object.keys(value).length===6&&typeof value.key==='string'&&value.key.length>0&&value.key.length<=512&&
    integer(value.started,1,turns)&&integer(value.turn,value.started,turns)&&integer(value.beats,1,9999)&&value.beats<=value.turn-value.started+1&&integer(value.replies,0,Math.min(4,value.beats))&&
    (value.progress===null||integer(value.progress,value.started,value.turn));
}
// An apparent "yes" containing a hesitation, refusal, condition or future plan
// is not permission to carry out the previous offer. This guard makes no action.
export function unqualifiedForward(text){
  const raw=String(text||''),start=raw.replace(/^[\s*"“«¡¿(]+/u,''),line=start.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().replace(/^[\s*"“«¡¿(]+/u,'');
  if(!line||/[?¿]/u.test(raw))return false;
  if(/^si\s+(?!vamos\b|vamonos\b|sigamos\b|hagamoslo\b|adelante\b)/iu.test(start))return false;
  if(/\b(?:but|however|unless|if|not|never|don't|dont|cannot|can't|wait|later|tomorrow|perhaps|maybe|not yet|pero|aunque|salvo|excepto|no|nunca|esperemos|despues|luego|manana|quizas|tal vez|todavia no|cuando|siempre que|a menos que)\b/u.test(line))return false;
  if(/(?:^|[,;.!:]\s*|^(?:si|dale|vale|ok|bueno)\s+)espera\b/u.test(line))return false;
  // Spanish conditional "si" differs from leading affirmative "sí".
  if(/\bsi\b/u.test(line.replace(/^si\b/u,'')))return false;
  return true;
}
export const ONWARD_DIRECTION='If the previous proposal is clear and the player really agreed, its permitted next conversational beat happens now. Do not ask them again. An actual movement, payment, item, quest or other mechanical outcome happens only when resolved by the engine; otherwise offer its real available action or name the precise missing requirement. Do not assume agreement by another person or an unrelated decision.';
export function sceneProgressDirection(ctx,{echo=false}={}){
  const r=ctx.resolution||{},input=ctx.input||{};
  if(ctx.action?.type!=='free'||input.oocOnly||input.outOfCharacter?.length||r.direction||r.oocOnly||r.check||r.signal)return null;
  if(ctx.repeatedRequest?.attempt>=2)return {mode:'pending-request',attempt:Math.min(9,ctx.repeatedRequest.attempt),rule:'Resolve the current request if authorized and supported by the engine; otherwise name the actual missing requirement or one real offered next step. Do not restart the negotiation, send the player back to the same person, make an unsupported promise or claim a mechanical outcome. A clear answer or blocker is progress.'};
  if(echo)return {mode:'repeated-reply',rule:'Do not reuse the previous question, promise or description. Answer the new message with a distinct, relevant response, or give one actual available next step if requested. Quiet conversation is allowed; never force movement, elapsed time, agreement or a scene ending.'};
  return null;
}

// A continuation is a player-authorized walk, not a guess from an isolated "yes".
// Only recover a target from the immediately preceding, actually ongoing walk.
const plain=text=>String(text||'').normalize('NFD').replace(/\p{M}/gu,'').toLowerCase();
export function walkingContinuation(text){
  const s=plain(text).replace(/^[\s*(!¡]+|[\s*).!]+$/gu,'').replace(/\s+/gu,' ');
  return /^(?:(?:sigo|seguimos|sigamos|continuo|continuamos|continuemos) (?:caminando|andando|el camino|el trayecto|la marcha)|(?:avanza|avancemos|continua|sigue) hasta que (?:llegue|lleguemos|lleguemos al destino)|(?:salta|saltemos) al destino|(?:i|we) (?:keep|continue) (?:walking|going|on our way)|(?:keep|continue) (?:walking|going)|(?:advance|skip|continue) (?:until (?:we|i) arrive|to (?:the|our) destination))$/u.test(s);
}
export function inTransit(reply,target){
  // Dialogue, questions, and hypothetical/past journeys never establish transit.
  const prose=plain(reply).replace(/"[^"]*"|“[^”]*”|«[^»]*»/gu,' ');
  if(/\b(?:llegas|llegan|llegais|llegaste|llegaron|han llegado|ya estan|ya estas|arrive|arrived|reach|reached|at your destination)\b/u.test(prose))return false;
  return (prose.match(/[^.!?;\n]+[.!?;]?/gu)||[]).some(line=>
    !/[?¿]/u.test(line)&&
    !/\b(?:no|nunca|si|cuando|podrian|podrias|manana|despues|if|when|would|could|not|never|tomorrow|later)\b/u.test(line)&&
    /\b(?:(?:sigues|siguen|seguis|continuas|continuan|continuais) (?:caminando|andando|avanzando|el camino|el trayecto|la marcha)|(?:caminas|caminan|caminais|avanzas|avanzan|avanzais) (?:hacia|rumbo a|por)|you (?:keep walking|continue walking|are walking|walk toward|walk towards|head toward|head towards)|(?:the group|you all) (?:keep walking|continue walking|walk toward|walk towards))\b/u.test(line)&&
    (!target||line.includes(plain(target).trim())));
}
// Ambient rhythm, not an automatic time skip or progress award. One opportunity
// every five beats in the same scene, unless a meaningful result just happened.
export function scenePulseDue(flow){
  return Boolean(flow&&flow.beats>=4&&(flow.beats+1)%5===0&&(flow.progress==null||flow.turn-flow.progress>=2));
}
export const SCENE_PULSE='Answer the current player message first. Then let one concrete, observable thing happen around them now: a passing event from the Atlas roll if it fits, or a small independent action or exchange between present people. If an initiative is already provided, use it as that one beat. Do not only ask another question or describe waiting. Leave the player free to engage or ignore it. No invented money, purchases, harm, quest progress, new commitments, movement, or time skips.';

// Only a plain passive action gives the cast room for an extra personal beat.
export function calmSocialInput(text){
 const raw=String(text||'').trim();
 if(/[?¿«»“”"]/u.test(raw))return false;
 const line=raw.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().replace(/^[*\s]+|[.*!\s]+$/gu,'').replace(/\s+/gu,' ');
 return /^(?:i (?:listen|smile|look around|look at the sea|watch the sea|enjoy the view)|we enjoy the view|miro (?:alrededor|el mar|el paisaje)|observo el mar|sonrio|escucho|los escucho|las escucho|disfruto de la vista)$/u.test(line);
}
