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
