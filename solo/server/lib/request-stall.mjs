// A conservative exact-repeat signal, not an action resolver or a reason to deny valid RP.
export function requestSignature(text){
 const normalized=String(text||'').normalize('NFD').replace(/\p{Diacritic}/gu,'').toLowerCase().replace(/[^\p{L}\p{N} ]/gu,' ').replace(/\s+/gu,' ').trim();
 if(normalized.length<12||!/(?:\b(?:ask|request|give|hand|receive|take|apprais\w*|pay|buy|sell|join|deliver|return|show|find|bring|sign|write|quiero|pido|entrega\w*|recib\w*|dame|tas\w*|paga\w*|compr\w*|vend\w*|unir\w*|busc\w*|regres\w*|muestra\w*|trae\w*|firma\w*|escrib\w*)\b)/u.test(normalized))return null;
 let h=2166136261;for(const ch of normalized){h=Math.imul(h^ch.codePointAt(0),16777619)}
 return (h>>>0).toString(16).padStart(8,'0')+':'+normalized.length;
}
export function repeatedRequest(state,input,action){
 if(action.type!=='free'||input.oocOnly||input.outOfCharacter?.length)return null;
 const signature=requestSignature(input.inCharacter);
 if(!signature)return null;
 const prior=state.history.requestStall;
 const count=prior?.signature===signature&&prior.placeId===state.location.placeId&&prior.siteId===(state.location.siteId??null)?Math.min(9,prior.count+1):1;
 return {signature,count,placeId:state.location.placeId,siteId:state.location.siteId??null};
}
export function updateRequestStall(before,next,input,action,{resolved=false,progress=false}={}){
 // GM notes and legitimate activity aren't additional attempts. A different turn clears the signal.
 const candidate=repeatedRequest(before,input,action);
 if(!candidate||resolved||progress||before.location.placeId!==next.location.placeId||(before.location.siteId??null)!==(next.location.siteId??null))delete next.history.requestStall;
 else next.history.requestStall=candidate;
}
