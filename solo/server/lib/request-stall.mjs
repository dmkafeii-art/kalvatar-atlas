import {sceneKey} from './scene-flow.mjs';
// A conservative repeat signal, not an action resolver or a reason to deny valid RP. The same request said
// with other word order, courtesy or filler is still the same request; a different object is not.
const FILLER=new Set('a an the to of for my your his her our me you i we it this that please again now then just so and or can could would will do el la los las un una de del al en por para mi tu su nuestro nuestra me te se lo le y o que favor otra vez ahora entonces solo ya bien puedes podrias quiero quisiera vamos'.split(' '));
export function requestSignature(text){
 const normalized=String(text||'').normalize('NFD').replace(/\p{Diacritic}/gu,'').toLowerCase().replace(/[^\p{L}\p{N} ]/gu,' ').replace(/\s+/gu,' ').trim();
 // A short payment retry still has an unambiguous intent within one scene.
 const shortPay=/^(?:(?:le |te )?pago|i pay(?: him| her| them)?)$/u.test(normalized);
 if(!shortPay&&(normalized.length<12||!/(?:\b(?:ask|request|give|hand|receive|take|apprais\w*|pay|buy|sell|join|deliver|return|show|find|bring|sign|write|quiero|pido|entrega\w*|recib\w*|dame|tas\w*|pag(?:o|a\w*)|cobr(?:ame|ate|anos)|compr\w*|vend\w*|unir\w*|busc\w*|regres\w*|muestra\w*|trae\w*|firma\w*|escrib\w*|hire|guide|lead|follow|contrat\w*|gui\w+|llev\w*|sig\w+)\b)/u.test(normalized)))return null;
 const key=shortPay?'pay':[...new Set(normalized.split(' ').filter(w=>!FILLER.has(w)))].sort().join(' ');
 let h=2166136261;for(const ch of key){h=Math.imul(h^ch.codePointAt(0),16777619)}
 return (h>>>0).toString(16).padStart(8,'0')+':'+key.length;
}
export function repeatedRequest(state,input,action,{scope=sceneKey(state)}={}){
 if(action.type!=='free'||input.oocOnly||input.outOfCharacter?.length)return null;
 const signature=requestSignature(input.inCharacter);
 if(!signature)return null;
 const prior=state.history.requestStall;
 const count=prior?.signature===signature&&prior.scope===scope&&prior.placeId===state.location.placeId&&prior.siteId===(state.location.siteId??null)?Math.min(9,prior.count+1):1;
 return {signature,count,placeId:state.location.placeId,siteId:state.location.siteId??null,scope};
}
export function updateRequestStall(before,next,input,action,{resolved=false,progress=false,scope=sceneKey(before),nextScope=sceneKey(next)}={}){
 // GM notes and legitimate activity aren't additional attempts. A different turn clears the signal.
 const candidate=repeatedRequest(before,input,action,{scope});
 if(!candidate||resolved||progress||scope!==nextScope||before.location.placeId!==next.location.placeId||(before.location.siteId??null)!==(next.location.siteId??null))delete next.history.requestStall;
 else next.history.requestStall=candidate;
}
