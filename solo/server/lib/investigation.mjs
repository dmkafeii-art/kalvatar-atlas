// A bounded, save-local inquiry aid. No private journal text is bundled and no price or canonical address is invented.
const fold = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const KRYSTA = /\b(?:krysta|krystawrights?|krystawright(?:s['’])?|artesanos? de krysta|gremio de krysta)\b/u;
const APPRAISE = /\b(?:apprais\w*|valuat\w*|assess\w*|tas[aeo]\w*|tasador\w*|valor(?:ar|acion|aciones)?|avalu\w*|apreciador\w*|preciar|perito\w*)\b/u;
const SEEK = /\b(?:where|find|looking for|look for|search|locate|direction\w*|ask|speak|visit|contact|donde|buscar|busco|buscando|encontr\w*|pregunt\w*|hablar|ubicar|localizar|ir al|vamos al|quiero ir)\b/u;
const STOP = /\b(?:never mind|forget it|stop looking|not looking|no longer|ya no|olvidalo|deja de buscar|no quiero buscar|no quiero tasar|no estoy buscando|no busco|no quiero vender|do not appraise|don't appraise|do not want to|don't want to|no quiero hablar|no me interesa)\b/u;
const topicText=(history,text)=>[String(text||''),...(history?.recent||[]).filter(t=>t.action!=='ooc'&&t.action!=='direction').slice(-7).map(t=>t.summary)].join(' ');
export function krystaInquiry(history,text=''){
 const now=fold(text),historyText=fold(topicText(history,text));
 if(STOP.test(now))return false;
 return (KRYSTA.test(now)&&(SEEK.test(now)||APPRAISE.test(now))) ||
   (APPRAISE.test(now)&&KRYSTA.test(historyText));
}
export function activeKrystaInquiry(history,text=''){
 if(krystaInquiry(history,text))return true;
 const recent=(history?.recent||[]).filter(t=>!['ooc','direction'].includes(t.action)).slice(-8);
 const last=fold(text||recent.at(-1)?.summary);
 if(STOP.test(last))return false;
 if(text&&!KRYSTA.test(last)&&!APPRAISE.test(last)&&!SEEK.test(last)&&!/^\s*(?:yes|okay|ok|let'?s go|go on|continue|si|vale|vamos|sigamos|adelante|continua)\W*$/u.test(last))return false;
 const prior=fold(recent.map(t=>t.summary).join(' '));
 return KRYSTA.test(prior)&&(SEEK.test(prior)||APPRAISE.test(prior));
}
export function investigationTrail(state,text=''){
 const recent=(state.history?.recent||[]).filter(t=>!['ooc','direction'].includes(t.action)).slice(-10);
 const first=recent[0]?.turn??state.history?.turns??0;
 const visits=(state.history?.outcomes||[]).filter(o=>o.turn>=first&&o.placeId===state.location.placeId&&o.siteId&&/\bArrival:/u.test(o.text?.en||'')).map(o=>o.siteId);
 const loop=visits.length>=3&&new Set(visits).size<visits.length;
 const searching=activeKrystaInquiry(state.history,text)||SEEK.test(fold(text))||APPRAISE.test(fold(text));
 if(!searching&&(!loop||String(text).trim()||!recent.some(t=>SEEK.test(fold(t.summary))||APPRAISE.test(fold(t.summary)))))return null;
 const latest=recent.slice(-5).map(t=>({turn:t.turn,summary:String(t.summary||'').slice(0,100)}));
 return {revisited:loop,visited:visits.slice(-6),recent:latest};
}
const ID='local:goldwind-krysta-appraiser';
const SITE='banking-quarter';
export const KRYSTA_APPRAISER_ID=ID;
export function krystaLead(world,state){
 if(state.location.placeId!=='goldwind'||!world.entry('krystawrights')||!world.entry('mercantile-congress')||!world.siteOf('goldwind',SITE))return null;
 if(state.location.siteId!==SITE)return {route:'move:'+SITE};
 if(state.npcs[ID])return {route:'talk:'+ID};
 return {route:'look:krysta-appraiser'};
}
export function krystaAppraiserAction(world,state,maxNpcs=200){
 if(krystaLead(world,state)?.route!=='look:krysta-appraiser'||Object.keys(state.npcs).length>=maxNpcs)return null;
 return {id:'look:krysta-appraiser',kind:'look',minutes:10,
 label:{en:'Find a Krystawright to appraise your crystal',es:'Busca un artesano de Krysta para tasar tu cristal'},
 keywords:['krystawright','krysta','appraise','appraiser','valuation','guild','tasador','tasar','gremio','apreciador'],
 outcome:{text:{
 en:'A Congress clerk directs you to a Krystawright who is consulting with traders near the Exchange today. You find the artisan, who is available to discuss an independent appraisal. The guild works in Goldwind and Everfall; its exact workshop addresses are not established here. No stone has been handed over, no appraisal is complete, and no payment or sale has occurred.',
 es:'Un escribiente del Congreso te pone en contacto con un artesano de Krysta que hoy asesora a comerciantes cerca de la Bolsa. Lo encuentras y está disponible para hablar de una tasación independiente. El gremio trabaja en Goldwind y Everfall; aquí no se han establecido las direcciones exactas de sus talleres. No has entregado la piedra, no se ha completado una tasación ni se ha realizado ningún pago o venta.'
 },effects:[{type:'discover',ref:'krystawrights#/summary',kind:'atlas'}]}};
}
export function meetKrystaAppraiser(state){
 if(state.location.placeId!=='goldwind'||state.location.siteId!==SITE||state.npcs[ID])return false;
 state.npcs[ID]={id:ID,entry:null,saveLocal:true,name:{en:'Krystawright appraiser',es:'Tasador de Krysta'},role:{en:'a Krystawright available for independent appraisal',es:'un artesano del gremio disponible para tasación independiente'},placeId:'goldwind',siteId:SITE,status:'present',met:true,relationship:{trust:0,respect:0,affection:0,grievances:[]},memory:[]};
 return true;
}
