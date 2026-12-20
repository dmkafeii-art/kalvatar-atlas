import {validKrystaEstimate,estimateKrysta,currentKrystaEstimate} from './krysta-appraisal.mjs';
// Explicit alpha bookkeeping. Custom possessions are private save-local data, not catalogue entries,
// quest rewards, equipment powers, or a source of cash. Narrator drafts carry no authority.
const pair=(en,es=en)=>({en,es});
const clean=(v,max)=>typeof v==='string'&&v.trim()===v&&v.length<=max&&!/[\u0000-\u001f\u007f]/u.test(v);
const fold=v=>String(v||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();
const idPattern=/^custom:item:[0-9]+$/;
export const customItem=i=>i?.source==='alpha-inventory'&&idPattern.test(i.localId||'')&&i.id===i.localId&&!i.itemId;
// Legacy custom objects may have been filed as "other" by a narrator draft.
 // Only an expressly named KRYSTA STONE is eligible; jewelry and other materials
 // are not converted. Kind is corrected only when the owner explicitly appraises it.
export const appraisableKrysta=i=>customItem(i)&&(i.details?.kind==='krysta'||(i.details?.kind==='other'&&/\bkrysta\b/u.test(fold(Object.values(i.name||{}).join(' ')))&&/\b(?:crystal|cristal|stone|piedra|raw|bruto|unimbued|imbuir)\b/u.test(fold(Object.values(i.name||{}).join(' ')))&&!/\b(?:ring|anillo|pendant|colgante|necklace|collar|battery|bateria|focus|foco|refined|refinad[oa]|imbued|imbuid[oa])\b/u.test(fold(Object.values(i.name||{}).join(' ')))));
const keys=(v,allowed)=>v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).every(k=>allowed.includes(k));
const names=v=>keys(v,['en','es'])&&clean(v.en,120)&&v.en.length>0&&clean(v.es,120)&&v.es.length>0;
const detailsKeys=['kind','description','origin','acquisition','documentation','assessment'];
export function validCustomDetails(d){
 return keys(d,detailsKeys)&&['other','krysta'].includes(d.kind)&&detailsKeys.slice(1).every(k=>clean(d[k],240));
}
export function validateCustomInventory(s,limits){
 const ids=new Set();
 for(const i of s.inventory){
  if(i.source!=='alpha-inventory'&&!i.localId?.startsWith('custom:item:')&&!i.details)continue;
  if(!customItem(i)||ids.has(i.id)||!names(i.name)||!validCustomDetails(i.details)||!Number.isInteger(i.acquiredTurn)||i.acquiredTurn<1||i.acquiredTurn>s.history.turns||!Number.isInteger(i.qty)||i.qty<1||i.qty>limits.stack)throw new TypeError('Invalid custom inventory item');
  if(i.examination!=null&&(!keys(i.examination,['turn','status','appraisal','writtenAppraisal'])||i.details.kind!=='krysta'||i.examination.status!=='examined' || !Number.isInteger(i.examination.turn)||i.examination.turn<i.acquiredTurn||i.examination.turn>s.history.turns||i.examination.appraisal!=null&&(!validKrystaEstimate(i.examination.appraisal)||i.examination.appraisal.turn<i.examination.turn||i.examination.appraisal.turn>s.history.turns)))throw new TypeError('Invalid inventory examination');
  const paper=i.examination?.writtenAppraisal,quote=i.examination?.appraisal;
  if(paper!=null&&(!keys(paper,['turn','quoteTurn'])||!currentKrystaEstimate(quote)||paper.quoteTurn!==quote.turn||!Number.isSafeInteger(paper.turn)||paper.turn<quote.turn||paper.turn>s.history.turns))throw new TypeError('Invalid written appraisal');
  ids.add(i.id);
 }
}
export function correctionDraft(v){
 if(!keys(v,['op','name','qty','details'])||v.op!=='add'||!names(v.name)||!Number.isInteger(v.qty)||v.qty<1||v.qty>9999||!validCustomDetails(v.details))return null;
 return {op:'add',name:{...v.name},qty:v.qty,details:{...v.details}};
}
export function correctionRequest(input){
 return input?.oocOnly&&input.outOfCharacter.some(t=>/\b(?:inventory correction|correct (?:my |the )?inventory|fix (?:my |the )?inventory|correccion de inventario|corrige (?:mi |el )?inventario|arregla (?:mi |el )?inventario)\b/u.test(fold(t)));
}
export const draftInstructions='If explicitly requested OOC, optionally return inventoryCorrection={op:"add",name:{en:string,es:string},qty:integer,details:{kind:"other"|"krysta",description:string,origin:string,acquisition:string,documentation:string,assessment:string}} for a missing already-established possession. Each detail <=240 chars, use empty strings if unknown. No invented grade, price or duplicate. Draft only, player must confirm. Never claim applied.';
export function editableItem(i,scenario){
 if(!i)return false;
 const key=i.itemId||i.localId;
 if(scenario?.items?.[key])return false;
 return customItem(i)||i.source==='starting-gear'||Boolean(i.itemId);
}
export function normalizeCorrection(v){
 if(!v||typeof v!=='object'||Array.isArray(v))return null;
 if(v.op==='add')return correctionDraft(v);
 if(v.op==='coins'&&keys(v,['op','bits'])&&Number.isSafeInteger(v.bits)&&v.bits>=0)return {op:'coins',bits:v.bits};
 if(v.op==='remove'&&keys(v,['op','id'])&&clean(v.id,96)&&v.id)return {op:'remove',id:v.id};
 if(v.op==='quantity'&&keys(v,['op','id','qty'])&&clean(v.id,96)&&v.id&&Number.isInteger(v.qty)&&v.qty>=1)return {op:'quantity',id:v.id,qty:v.qty};
 if(v.op==='edit'&&keys(v,['op','id','name','qty','details'])&&idPattern.test(v.id)&&names(v.name)&&Number.isInteger(v.qty)&&v.qty>=1&&validCustomDetails(v.details))return {op:'edit',id:v.id,name:{...v.name},qty:v.qty,details:{...v.details}};
 return null;
}
function duplicates(items,name,except=null){
 const n=new Set(Object.values(name).map(fold));
 return items.some(i=>i.id!==except&&Object.values(i.name||{}).some(v=>n.has(fold(v))));
}
// Called on a cloned draft by the engine. Only explicit, validated user corrections.
export function applyInventoryCorrection(s,v,scenario,limits,turn){
 const bad=code=>({error:code});
 if(!v)return bad('invalid_inventory_correction');
 if(v.op==='coins'){
  if(v.bits>limits.bits||s.purse.bits===v.bits)return bad('invalid_inventory_correction');
  const before=s.purse.bits;s.purse.bits=v.bits;
  return {label:pair('Correct purse balance','Corrige el saldo de la bolsa'),fact:pair('Purse corrected from '+before+' to '+v.bits+' Bits.','Bolsa corregida de '+before+' a '+v.bits+' Olas.')};
 }
 if(v.op==='add'){
  if(v.qty>limits.stack||s.inventory.length>=limits.inventory)return bad('inventory_full');
  if(duplicates(s.inventory,v.name))return bad('inventory_duplicate');
  const id='custom:item:'+turn;
  if(s.inventory.some(i=>i.id===id))return bad('inventory_duplicate');
  s.inventory.push({id,localId:id,name:v.name,qty:v.qty,source:'alpha-inventory',acquiredTurn:turn,details:v.details});
  return {label:pair('Restore '+v.name.en,'Restaura '+v.name.es),fact:pair('Inventory corrected: '+v.qty+' × '+v.name.en+' restored as a save-local possession.','Inventario corregido: se restaura '+v.qty+' × '+v.name.es+' como posesión de esta partida.')};
 }
 const i=s.inventory.find(x=>x.id===v.id);
 if(!editableItem(i,scenario))return bad('inventory_protected');
 if(v.op==='remove'){
  if(i.localId==='gear:clothes'||s.outfit?.worn===(i.itemId||i.localId))return bad('inventory_protected');
  s.inventory=s.inventory.filter(x=>x!==i);
  if(s.outfit?.wet)s.outfit.wet=s.outfit.wet.filter(id=>id!==(i.itemId||i.localId));
  return {label:pair('Remove '+i.name.en,'Retira '+i.name.es),fact:pair('Inventory corrected: '+i.name.en+' removed.','Inventario corregido: se retira '+i.name.es+'.')};
 }
 if(v.qty>limits.stack)return bad('invalid_inventory_correction');
 if(v.op==='edit'){
  if(!customItem(i))return bad('inventory_protected');
  if(duplicates(s.inventory,v.name,i.id))return bad('inventory_duplicate');
  if(JSON.stringify([i.name,i.qty,i.details])===JSON.stringify([v.name,v.qty,v.details]))return bad('inventory_unchanged');
  if(JSON.stringify(i.details)!==JSON.stringify(v.details)||i.qty!==v.qty||JSON.stringify(i.name)!==JSON.stringify(v.name))delete i.examination;
  i.name=v.name;i.qty=v.qty;i.details=v.details;
 }else{
  if(i.qty===v.qty)return bad('inventory_unchanged');
  i.qty=v.qty;delete i.examination;
 }
 return {label:pair('Correct '+i.name.en,'Corrige '+i.name.es),fact:pair('Inventory corrected: '+i.name.en+' × '+i.qty+'.','Inventario corregido: '+i.name.es+' × '+i.qty+'.')};
}
// Supply only relevant attested details to the model, bounded and distinct from verified lore.
export function customInventoryContext(s,text='',choiceId='',focus=''){
 const q=fold(text);
 const words=new Set(q.split(' ').filter(w=>w.length>=4));
 return s.inventory.filter(customItem).map(i=>{
  const n=fold(Object.values(i.name).join(' '));
  const priority=choiceId.includes(i.id)?100:(appraisableKrysta(i)&&(/krysta|apprais|tasacion|tasar|tasador|cristal|crystal/u.test(q)||focus==='local:goldwind-krysta-appraiser'))?50:n.split(' ').filter(w=>words.has(w)).length;
  return {i,priority};
 }).filter(x=>x.priority>0).sort((a,b)=>b.priority-a.priority).slice(0,2).map(({i})=>({id:i.id,name:i.name[s.language]||i.name.en,qty:i.qty,examination:i.examination?{...i.examination,appraisal:currentKrystaEstimate(i.examination.appraisal)?i.examination.appraisal:null}:null,attested:{kind:i.details.kind,description:i.details.description.slice(0,160),origin:i.details.origin.slice(0,100),acquisition:i.details.acquisition.slice(0,100),documentation:i.details.documentation.slice(0,100),assessment:i.details.assessment.slice(0,100)}}));
}

// Examination and follow-up appraisal are not a market purchase or certified price.
export function examinationActions(s,present,appraiser,access=null){
 if(!present.includes(appraiser)&&!access)return [];
 return s.inventory.filter(appraisableKrysta).map(i=>({
   id:(i.examination?'review-appraisal:':'appraise:')+i.id,kind:'activity',npc:appraiser,minutes:(i.examination?0:10)+(access==='meet'?10:access==='rejoin'?2:0),examineItem:i.id,...(access?{appraiserAccess:access}:{}),
   label:i.examination?pair((currentKrystaEstimate(i.examination.appraisal)?i.examination.writtenAppraisal?'Review the appraisal of ':'Collect the written appraisal for ':'Finish the appraisal of ')+i.name.en,(currentKrystaEstimate(i.examination.appraisal)?i.examination.writtenAppraisal?'Consulta la tasación de ':'Recoge la tasación escrita de ':'Completa la tasación de ')+i.name.es):pair('Ask the Krystawright to appraise '+i.name.en,'Pide al tasador que tase '+i.name.es),
   keywords:['appraise','examine','assess','value','tasar','examinar','valorar','krysta','written appraisal','paper','tasación escrita','papel'],
   outcome:{text:i.examination?pair('The Krystawright discusses the previous examination of '+i.name.en+'. No sale or payment occurs.','El artesano comenta el examen previo de '+i.name.es+'. No hay venta ni pago.'):pair('The Krystawright examines '+i.name.en+'. No sale or payment occurs, and the crystal remains in your possession.','El artesano examina '+i.name.es+'. No hay venta ni pago, y el cristal sigue en tu poder.'),effects:[]}
 }));
}
export function recordExamination(s,id,turn,world){
 const i=s.inventory.find(i=>i.id===id&&appraisableKrysta(i));
 if(!i)return null;
 i.details.kind='krysta';
 if(!i.examination)i.examination={status:'examined',turn};
 if(!currentKrystaEstimate(i.examination.appraisal)&&world){
   const quote=estimateKrysta(world,i,s.location.placeId,turn);
   if(quote){i.examination.appraisal=quote;delete i.examination.writtenAppraisal;}
 }
 // The physical note is a distinct, persistent document attached to this
 // possession, not a transferable Registry credential or a duplicate item.
 // One per quote; never grant a paper if the Atlas estimate could not be made.
 const q=i.examination.appraisal;
 if(currentKrystaEstimate(q)&&!i.examination.writtenAppraisal)i.examination.writtenAppraisal={turn,quoteTurn:q.turn};
 return i;
}
