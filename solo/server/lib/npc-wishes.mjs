// Everyday wishes are speech, not an action, a quest or a promise. Their only
// persistent trace is an actual, attributed line that the player heard.
import {calmSocialInput} from './scene-flow.mjs';
import {householdRole} from './household.mjs';
import {speakerCue} from './dialogue-voice.mjs';

const fold=v=>String(v||'').normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().trim();
const names=n=>[...new Set([n?.name?.en,n?.name?.es,typeof n?.name==='string'?n.name:null].filter(Boolean).map(fold))];
const first=n=>names(n).map(x=>x.split(/\s+/u)[0]);
const roleSkill=/\b(?:guide|hunter|sailor|captain|cook|smith|healer|musician|artisan|carpenter|fisher|guard|scout|guia|cazador|marinero|capitan|cocinero|herrero|sanador|musico|artesano|carpintero|pescador|guardia|explorador)\w*\b/u;
const desires={
 family:{cue:'visit their known relative sometime',match:/^(?:visit|see|go see|visitar|ver|ir a ver|pasar a ver)\b.*\b(?:my (?:family|mother|mom|mum|father|dad|sister|brother|grandmother|grandfather|aunt|uncle)|mi (?:familia|madre|mama|padre|papa|hermana|hermano|abuela|abuelo|tia|tio))\b/u},
 gift:{cue:'choose a thoughtful gift for this known person later',match:/^(?:choose|find|make|pick|look for|get|buy|elegir|buscar|hacer|encontrar|comprar|preparar)\b.*\b(?:gift|present|regalo|obsequio|detalle)\b/u},
 practice:{cue:'make time to practice a skill they already use',match:/^(?:practice|practise|train|rehearse|practicar|entrenar|ensayar)\b/u},
 celebrate:{cue:'celebrate the recent completed quest sometime',match:/^(?:celebrate|toast|celebrar|brindar)\b/u},
 game:{cue:'play a friendly game sometime, no stakes',match:/^(?:play|jugar)\b.*\b(?:game|cards|chess|dice|juego|partida|cartas|ajedrez|dados)\b/u},
 outing:{cue:'take a leisurely walk sometime',match:/^(?:walk|take a walk|go for a walk|stroll|go for a stroll|pasear|caminar|dar un paseo|salir a pasear)\b/u},
 rest:{cue:'have a little quiet time or rest later',match:/^(?:rest|relax|have some quiet time|take a break|descansar|relajarme|tomarme un descanso|tener un rato tranquilo)\b/u}
};
const leisure={bold:['outing','game','rest'],teasing:['game','outing','rest'],shy:['rest','outing','game'],tender:['outing','rest','game'],reserved:['rest','outing','game'],proud:['outing','game','rest'],intense:['rest','game','outing'],playful:['game','outing','rest']};
const hash=s=>[...s].reduce((n,c)=>(Math.imul(n,31)+c.codePointAt(0))>>>0,0);
const alive=n=>n?.met&&!n.unnamed&&n.status!=='gone';
function familyOf(s,n){
 const aliases=new Set([...names(n),...first(n)]);
 const unique=alias=>Object.values(s.npcs).filter(x=>alive(x)&&[...names(x),...first(x)].includes(alias)).length===1;
 return Object.values(s.npcs).find(x=>alive(x)&&x.id!==n.id&&householdRole(x)&&aliases.has(householdRole(x).of)&&unique(householdRole(x).of));
}
function friendlyGift(s,id,present){
 return (s.socialContinuity?.ties||[]).filter(t=>t.rapport>=2&&!t.discord&&(t.a===id||t.b===id))
  .map(t=>t.a===id?t.b:t.a).find(other=>present.includes(other)&&alive(s.npcs[other])&&!(s.secretTies||[]).some(t=>[t.a,t.b].includes(id)&&[t.a,t.b].includes(other)));
}
export function wishOpportunity(s,ctx,{turn,day,nature=()=>null}={}){
 if(!Number.isInteger(turn)||!Number.isInteger(day)||!calmSocialInput(ctx.input?.inCharacter)||ctx.resolution?.unasked||ctx.resolution?.scene_director||ctx.romanceRule||ctx.conversation?.addressed||ctx.conversation?.absentAddressee)return null;
 const present=(ctx.npcs||[]).map(n=>n.id);
 const companions=new Set(s.party?.companions||[]);
 const candidates=present.filter(id=>{
  const n=s.npcs[id],b=s.socialContinuity?.bonds?.[id];
  return alive(n)&&!n.said?.refusal?.paused&&b?.wish?.day!==day&&
   (companions.has(id)||n.status==='present'&&!n.service&&b?.interactions>=5&&(n.relationship?.trust||0)>=2);
 }).sort();
 if(!candidates.length)return null;
 const id=candidates[Math.floor(turn/5)%candidates.length],n=s.npcs[id],b=s.socialContinuity?.bonds?.[id],special=[];
 const relative=familyOf(s,n);if(relative&&!present.includes(relative.id))special.push({kind:'family',detail:householdRole(relative).kin});
 if(roleSkill.test(fold([n.role?.en,n.role?.es].filter(Boolean).join(' '))))special.push({kind:'practice'});
 if(b?.events?.some(e=>e.kind==='quest'&&turn-e.turn<=15))special.push({kind:'celebrate'});
 const recipient=friendlyGift(s,id,present);if(recipient)special.push({kind:'gift',detail:recipient});
 const ordinary=(leisure[nature(n)]||leisure.reserved).map(kind=>({kind}));
 const chosen=[...special,...ordinary].filter(x=>x.kind!==b?.wish?.kind);
 const goal=chosen.find(x=>x.kind==='celebrate')||chosen[(hash(id)+day+Math.floor(turn/5/candidates.length))%chosen.length];
 const cue=speakerCue(ctx,id,nature(n))||'their own voice';
 const detail=goal.detail?' ('+goal.detail+')':'';
 return {id,kind:goal.kind,rule:'Answer player first. Optional '+id+' ('+cue+') expresses a personal wish: '+desires[goal.kind].cue+detail+'. One first-person attributed line, not a request to act now. No departure, purchase, gift, commitment, time skip, or assumed consent.'};
}
function expression(kind,line){
 if(typeof line!=='string'||line.length<8||line.length>140||!/^[\p{L}\p{M}\p{N} ,.¿¡!?'’–-]+$/u.test(line)||/[?¿]/u.test(line))return false;
 const f=fold(line);
 if(/\b(?:but|unless|if|not|never|already|pero|salvo|si|no|nunca|ya)\b/u.test(f))return false;
 const rest=f.match(/^(?:i (?:would like|want|wish) to|i['’]d like to|me gustaria|quisiera|tengo ganas de|me apetece|quiero)\s+(.+)$/u)?.[1];
 return Boolean(rest&&desires[kind]?.match.test(rest));
}
export function heardWish(cue,{narration,spoken,present,turn,day}){
 if(!cue||!present.includes(cue.id)||!Object.hasOwn(desires,cue.kind))return null;
 const q=[...String(narration||'').matchAll(/"[^"\r\n]+"|“[^”\r\n]+”|«[^»\r\n]+»/gu)];
 for(const line of spoken||[]){
  if(line.npc!==cue.id||!q[line.index]||spoken.filter(x=>x.index===line.index).length!==1)continue;
  const text=q[line.index][0].slice(1,-1).trim();
  if(expression(cue.kind,text))return {kind:cue.kind,text,turn,day};
 }
 return null;
}
export function validWish(w,first,last){
 return w&&typeof w==='object'&&!Array.isArray(w)&&Object.keys(w).every(k=>['kind','text','turn','day'].includes(k))&&Object.hasOwn(desires,w.kind)&&expression(w.kind,w.text)&&Number.isInteger(w.turn)&&w.turn>=first&&w.turn<=last&&Number.isInteger(w.day)&&w.day>=1&&w.day<=1e7;
}
