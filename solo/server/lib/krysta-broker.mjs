import { appraisalMoney, currentKrystaEstimate } from './krysta-appraisal.mjs';
import { customItem } from './inventory-corrections.mjs';

export const KRYSTA_BROKER_ID='local:goldwind-krysta-broker';
const pair=(en,es)=>({en,es});
const desk=s=>s.location.placeId==='goldwind'&&s.location.siteId==='banking-quarter';
const stone=i=>customItem(i)&&i.details.kind==='krysta'&&i.qty>0&&currentKrystaEstimate(i.examination?.appraisal)&&i.examination.writtenAppraisal?.quoteTurn===i.examination.appraisal.turn;
export function isBrokerChoice(id){return /^krysta-(?:quote|sell):/u.test(id||'');}
export function brokerActions(world,s,limits){
 if(!desk(s)||!world.entry('mercantile-congress')||!world.entry('price-list')||
    (!s.npcs[KRYSTA_BROKER_ID]&&Object.keys(s.npcs).length>=limits.npcs))return [];
 const actions=[];
 for(const i of s.inventory.filter(stone)){
  const appraisal=i.examination.appraisal;
  // A save-local playtest offer at the appraisal midpoint, not a canonical
  // price or proof of registration. This broker buys directly, no commission.
  const gross=appraisal.valueBits,tax=Math.ceil(gross/10),net=gross-tax;
  if(net<=0||gross>limits.bits)continue;
  const quote={itemId:i.id,appraisalTurn:appraisal.turn,paperTurn:i.examination.writtenAppraisal.turn,gross,tax,net};
  const prior=s.history.krystaBrokerQuote;
  const ready=prior&&Object.entries(quote).every(([k,v])=>prior[k]===v);
  const amount=v=>appraisalMoney(net,v);
  const terms=pair(
   'The Exchange broker offers '+appraisalMoney(gross,'en')+' for one '+i.name.en+'. Registry tenth: '+appraisalMoney(tax,'en')+'. Commission: none (direct purchase). You would receive '+amount('en')+'. The sale requires Registry papers; the appraisal alone is not enough. Nothing has been sold.',
   'El corredor de la Bolsa ofrece '+appraisalMoney(gross,'es')+' por una unidad de '+i.name.es+'. Diezmo del Registro: '+appraisalMoney(tax,'es')+'. Sin comisión por compra directa. Recibirías '+amount('es')+'. La venta requiere papeles del Registro; la tasación por sí sola no basta. No has vendido nada.');
  actions.push({id:'krysta-quote:'+i.id,kind:'look',minutes:0,npc:KRYSTA_BROKER_ID,broker:{quote},label:pair('Get a firm offer for '+i.name.en,'Pide una oferta firme por '+i.name.es),outcome:{text:terms,effects:[]}});
  if(!ready)continue;
  const room=s.purse.bits+net<=limits.bits;
  actions.push({id:'krysta-sell:'+i.id+':'+prior.turn,kind:'look',minutes:0,npc:KRYSTA_BROKER_ID,broker:{sale:quote},
   available:room,reason:room?null:'purse_full',
   label:pair('Present Registry papers and sell one · '+amount('en')+' net','Presenta los papeles del Registro y vende una unidad · '+amount('es')+' netos'),
   outcome:{text:pair('The broker records the Registry tenth and takes one '+i.name.en+'. You receive '+amount('en')+'. The sale is complete.','El corredor registra el diezmo y recibe una unidad de '+i.name.es+'. Cobras '+amount('es')+'. La venta queda cerrada.'),effects:[]}});
 }
 return actions;
}
export function applyBrokerStep(s,b,turn){
 const id=KRYSTA_BROKER_ID;
 if(!s.npcs[id])s.npcs[id]={id,entry:null,saveLocal:true,name:pair('Arcane commodities broker','Corredor de materias arcanas'),role:pair('Direct buyer at the Exchange','Comprador directo en la Bolsa'),placeId:s.location.placeId,siteId:s.location.siteId,status:'present',met:true,relationship:{trust:0,respect:0,affection:0,grievances:[]},memory:[]};
 s.history.sceneApart=(s.history.sceneApart||[]).filter(x=>x!==id);
 if(b.sale){
  const pos=s.inventory.findIndex(x=>x.id===b.sale.itemId);
  if(--s.inventory[pos].qty===0)s.inventory.splice(pos,1);
  s.purse.bits+=b.sale.net;
  delete s.history.krystaBrokerQuote;
 }else s.history.krystaBrokerQuote={...b.quote,turn};
}
