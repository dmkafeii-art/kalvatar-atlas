import {sceneKey} from './scene-flow.mjs';
import {wantOf} from './wants.mjs';
import {storyTrip,namedAgain} from './trips.mjs';
// A conservative repeat signal, not an action resolver or a reason to deny valid RP. The same request said
// with other word order, courtesy or filler is still the same request; a different object is not.
const FILLER=new Set('a an the to of for my your his her our me you i we it this that please again now then just so and or can could would will do el la los las un una de del al en por para mi tu su nuestro nuestra me te se lo le y o que favor otra vez ahora entonces solo ya bien puedes podrias quiero quisiera vamos'.split(' '));
export function requestSignature(text){
 const normalized=String(text||'').normalize('NFD').replace(/\p{Diacritic}/gu,'').toLowerCase().replace(/[^\p{L}\p{N} ]/gu,' ').replace(/\s+/gu,' ').trim();
 // A short payment retry still has an unambiguous intent within one scene.
 const shortPay=/^(?:(?:le |te )?pago|i pay(?: him| her| them)?)$/u.test(normalized);
 if(!shortPay&&(normalized.length<12||!/(?:\b(?:ask|request|give|hand|receive|take|apprais\w*|pay|buy|sell|join|deliver|return|show|find|bring|sign|write|quiero|pido|entrega\w*|recib\w*|dame|tas\w*|pag(?:o|a\w*)|cobr(?:ame|ate|anos)|compr\w*|vend\w*|unir\w*|busc\w*|regres\w*|muestra\w*|trae\w*|firma\w*|escrib\w*|hire|guide|lead|follow|contrat\w*|gui\w+|llev\w*|sig\w+)\b)/u.test(normalized)))return null;
 const key=shortPay?'pay':[...new Set(normalized.split(' ').filter(w=>!FILLER.has(w)))].sort().join(' ');
 return hashOf(key);
}
function hashOf(key){let h=2166136261;for(const ch of key){h=Math.imul(h^ch.codePointAt(0),16777619)}return (h>>>0).toString(16).padStart(8,'0')+':'+key.length}
// The same act asked for again in the same place while nothing in the save has moved is the same attempt, however it is
// worded: "llévame al puerto", "vamos ya al puerto", "¿salimos hacia el puerto?". What is asked for has to match too.
const ACTS=[['pay',/\b(?:pag\w*|pay\w*|cobr\w*|charge)\b/u],['get',/\b(?:compr\w*|buy|pido|pedir|order|dame|traeme|traiga\w*|bring|give me|entreg\w*|recib\w*|receive|take|cojo|recoj\w*)\b/u],['go',/\b(?:voy|vamos|vamonos|ir|llev\w*|salimos|salgo|regres\w*|volv\w*|go|lead|take us|head|walk|return|leave)\b/u],['meet',/\b(?:busc\w*|encontr\w*|reun\w*|find|look(?:ing)? for|meet)\b/u],['sell',/\b(?:vend\w*|sell)\b/u],['write',/\b(?:firm\w*|escrib\w*|sign|write)\b/u],['get',/\b(?:quiero|queremos|quisiera|necesit\w*|want|need|contrat\w*|alquil\w*|hire|rent|pregunt\w*|ask)\b/u]];
const ACT_WORDS=/^(?:pag|pay|cobr|charg|compr|buy|pid|ped|order|dam|tra|bring|giv|entreg|recib|receiv|tak|coj|recoj|voy|vam|lleva|sal[gi]|regres|volv|lead|head|walk|return|leav|busc|encontr|reun|find|look|meet|vend|sell|firm|escrib|sign|writ)/u;
export function requestAct(text){
 const t=String(text||'').normalize('NFD').replace(/\p{Diacritic}/gu,'').toLowerCase(),act=ACTS.find(([,re])=>re.test(t))?.[0];
 if(!act)return null;
 const about=[...new Set((t.match(/\p{L}{4,}/gu)||[]).filter(w=>!FILLER.has(w)&&!ACT_WORDS.test(w)).map(w=>w.replace(/(?:es|s)$/u,'')))].slice(0,6);
 return {act,about};
}
const sameAct=(a,b)=>Boolean(a&&b&&(a.act===b.act||[a.act,b.act].every(x=>['get','meet','pay'].includes(x)))&&a.about.some(w=>b.about.includes(w)));
export function repeatedRequest(state,input,action,{scope=sceneKey(state)}={}){
 if(action.type!=='free'||input.oocOnly||input.outOfCharacter?.length)return null;
 const ask=requestAct(input.inCharacter),signature=requestSignature(input.inCharacter)||(ask?.about.length?hashOf(ask.act+' '+ask.about.join(' ').slice(0,200)):null);
 if(!signature)return null;
 const prior=state.history.requestStall;
 const count=(prior?.signature===signature||sameAct(prior?.ask,ask))&&prior.scope===scope&&prior.placeId===state.location.placeId&&prior.siteId===(state.location.siteId??null)?Math.min(9,prior.count+1):1;
 return {signature,...(ask?.about.length?{ask}:{}),count,placeId:state.location.placeId,siteId:state.location.siteId??null,scope};
}
export function updateRequestStall(before,next,input,action,{resolved=false,progress=false,scope=sceneKey(before),nextScope=sceneKey(next)}={}){
 // GM notes and legitimate activity aren't additional attempts. A different turn clears the signal.
 const candidate=repeatedRequest(before,input,action,{scope});
 // "Sí", "vamos", a laugh: what was asked for is still pending, for two turns at most.
 const prior=before.history.requestStall;
 if(!candidate&&prior?.ask&&(prior.idle||0)<2&&action.type==='free'&&!input.outOfCharacter?.length&&!resolved&&!progress&&prior.scope===scope&&scope===nextScope&&before.location.placeId===next.location.placeId&&(before.location.siteId??null)===(next.location.siteId??null)){next.history.requestStall={...prior,idle:(prior.idle||0)+1};return;}
 if(!candidate||resolved||progress||scope!==nextScope||before.location.placeId!==next.location.placeId||(before.location.siteId??null)!==(next.location.siteId??null))delete next.history.requestStall;
 else next.history.requestStall=candidate;
}

// A turn-local scheduling signal, not permission to act. Even a first request
// takes precedence over ambient initiatives, including ordinary social plans.
export function requestPriority(input, action) {
 if(action?.type!=='free'||input?.oocOnly||input?.outOfCharacter?.length)return false;
 const text=input?.inCharacter||'', act=requestAct(text);
 return Boolean(wantOf(text)||storyTrip(text)||namedAgain(text)||act?.about.length||
 /(?<!\p{L})(?:jug(?:ar|amos|uemos)|invito|invitemos|celebr(?:ar|amos|emos)|visit(?:ar|amos|emos)|regal(?:o|ar|amos)|play|invite|celebrate|visit|give)(?!\p{L})/iu.test(text));
}
