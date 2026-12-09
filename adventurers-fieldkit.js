/* Player-facing procedural field kit. Generated suggestions are never canon. */
'use strict';
window.KalvatarFieldkit=(()=>{
 const regions=['northern-frontier','central-heartland','southern-wilds','icy-expanse'];
 const tools=[
 ['contracts','#adventurers/contracts','Contracts','Contratos'],
 ['notice-board','#adventurers/notice-board','Notice board','Tablón de anuncios'],
 ['market-stalls','#adventurers/market-stalls','Market stalls','Puestos de mercado'],
 ['expedition-ideas','#adventurers/expedition-ideas','Expedition ideas','Ideas de expedición'],
 ['trade-opportunities','#adventurers/trade-opportunities','Trade opportunities','Oportunidades comerciales'],
 ['dice','#adventurers/dice','Dice roller','Tirador de dados'],
 ['field-notes','#adventurers/field-notes','Field notebook','Cuaderno de campo'],
 ['initiative','#adventurers/initiative','Initiative tracker','Gestor de iniciativa']];
 const P=(en,es)=>[en,es],pick=a=>a[Math.floor(Math.random()*a.length)],roll=(a,b)=>a+Math.floor(Math.random()*(b-a+1));
 const sample=(a,n)=>{let b=a.slice(),out=[];while(b.length&&out.length<n)out.push(b.splice(roll(0,b.length-1),1)[0]);return out};
 const jobs=[
 [P('Escort a coastal shipment','Escoltar un cargamento costero'),P('Bring the cargo and its crew safely to the agreed port.','Llevar la carga y su tripulación a salvo al puerto acordado.')],
 [P('Recover missing cargo','Recuperar carga desaparecida'),P('Trace a lost consignment and return whatever remains.','Rastrear un envío perdido y devolver lo que quede.')],
 [P('Survey a passage','Reconocer una travesía'),P('Record hazards and return with a usable account of the route.','Registrar los peligros y regresar con un informe útil de la ruta.')],
 [P('Find a missing traveler','Encontrar a un viajero desaparecido'),P('Follow the last known contact and bring back reliable news.','Seguir el último contacto conocido y traer noticias fiables.')],
 [P('Carry sealed correspondence','Transportar correspondencia sellada'),P('Deliver the packet unopened and obtain a receipt.','Entregar el paquete sin abrir y obtener un recibo.')],
 [P('Retrieve a shipwreck document','Recuperar un documento de un naufragio'),P('Recover a ledger or manifest before the sea takes it.','Recuperar un libro de cuentas o manifiesto antes de que el mar se lo lleve.')],
 [P('Protect a repair crew','Proteger a una cuadrilla de reparaciones'),P('Keep the workers safe until the work is finished.','Mantener a salvo a los trabajadores hasta terminar la obra.')],
 [P('Investigate a disputed delivery','Investigar una entrega disputada'),P('Compare witnesses and cargo records without provoking a feud.','Contrastar testigos y registros de carga sin provocar una disputa.')]];
 const clients=[P('A harbor merchant','Un comerciante del puerto'),P('A shipmaster','Un capitán de barco'),P('A family of fishers','Una familia de pescadores'),P('An independent surveyor','Un agrimensor independiente'),P('A dockside artisan','Un artesano del muelle'),P('A caravan broker','Un intermediario de caravanas')];
 const snags=[P('The original manifest is incomplete.','El manifiesto original está incompleto.'),P('Two witnesses give incompatible accounts.','Dos testigos ofrecen versiones incompatibles.'),P('A rival offers better pay for a different outcome.','Un rival ofrece mejor paga por otro desenlace.'),P('A damaged vessel delays the departure.','Una embarcación averiada retrasa la salida.'),P('The client insists on a written receipt.','El cliente insiste en un recibo por escrito.'),P('The expected guide is unavailable.','El guía previsto no está disponible.'),P('A storm threatens the return passage.','Una tormenta amenaza la travesía de regreso.')];
 const weather={
 'northern-frontier':[P('Cold rain and exposed crossings','Lluvia fría y pasos expuestos'),P('A strong wind across the strait','Viento fuerte en el estrecho')],
 'central-heartland':[P('Busy harbor approaches','Accesos portuarios congestionados'),P('A sudden coastal squall','Una turbonada costera repentina')],
 'southern-wilds':[P('Heat and heavy rain','Calor y lluvia intensa'),P('A swollen river crossing','Un paso fluvial crecido')],
 'icy-expanse':[P('Drifting ice and poor visibility','Hielo a la deriva y poca visibilidad'),P('Bitter wind and frozen equipment','Viento gélido y equipo congelado')]};
 const notices=[P('A crew seeks a spare hand for a short passage.','Una tripulación busca una mano extra para una travesía corta.'),P('A shipwright requests help locating missing tools.','Un carpintero de ribera pide ayuda para encontrar herramientas perdidas.'),P('A trader seeks a witness to a disputed delivery.','Un comerciante busca un testigo de una entrega disputada.'),P('A family offers a reward for news of a missing sailor.','Una familia ofrece recompensa por noticias de un marinero desaparecido.'),P('A traveler is looking for companions to share passage costs.','Un viajero busca compañeros para compartir el coste de la travesía.'),P('A local artisan accepts orders before the next sailing.','Un artesano local acepta encargos antes de la próxima salida.'),P('A captain asks for information about a damaged navigation marker.','Un capitán pide información sobre una señal de navegación dañada.'),P('A merchant has a small lot of surplus cargo to sell.','Un comerciante tiene un pequeño lote de carga sobrante a la venta.'),P('A dockside worker offers to exchange language lessons for assistance.','Un trabajador del muelle ofrece intercambiar clases de idioma por ayuda.')];
 const shops=[
 [P('Provisioner','Proveedor de víveres'),['staple']],
 [P('Chandler & outfitter','Abastecedor naval'),['craft','staple']],
 [P('Artisan’s stall','Puesto de artesanía'),['craft']],
 [P('Luxury merchant','Mercader de lujos'),['luxury']],
 [P('General market','Mercado general'),['staple','craft','luxury']]];
 const hazards=[P('A competing expedition has the same objective.','Una expedición rival tiene el mismo objetivo.'),P('A critical supply must be replaced before departure.','Hay que reemplazar un suministro esencial antes de partir.'),P('The route requires a local guide.','La ruta requiere un guía local.'),P('The weather shortens the working window.','El clima reduce el tiempo disponible.')];
 const purposes=[P('Chart an unfamiliar stretch of coastline','Cartografiar un tramo de costa desconocido'),P('Verify an old report of a ruined landing','Verificar un antiguo informe sobre un desembarcadero en ruinas'),P('Locate a safe anchorage for future voyages','Localizar un fondeadero seguro para futuros viajes'),P('Document a remote settlement’s trade needs','Documentar las necesidades comerciales de un asentamiento remoto'),P('Survey a damaged coastal route','Reconocer una ruta costera dañada')];
 const key='kalvatar-field-notes-v1', states=new Map();
 function readNotes(){try{const n=JSON.parse(localStorage.getItem(key)||'[]');return Array.isArray(n)?n.filter(x=>x&&typeof x.id==='string'&&x.card&&Array.isArray(x.card.title)&&Array.isArray(x.card.rows)&&x.card.rows.every(r=>Array.isArray(r)&&Array.isArray(r[0])&&Array.isArray(r[1]))).slice(0,100):[]}catch{return []}}
 function writeNotes(n){try{localStorage.setItem(key,JSON.stringify(n));return true}catch{return false}}
 function generate(id,ctx,api){
  const {region,port,risk}=ctx,ri=regions.indexOf(region);
  const loc=port?P(port.name,port.nameEs):api.regionPair(region);
  const card=(title,rows,links=[])=>({title,rows:[[P('Location','Lugar'),loc],...rows],links});
  const contract=()=>{const j=pick(jobs),n=Number(risk)||1;
   return card(j[0],[[P('Client','Cliente'),pick(clients)],[P('Terms','Condiciones'),j[1]],[P('Proposed reward','Paga propuesta'),P(roll(20,40)*n+' Tides','')],[P('Deadline','Plazo'),P(roll(3,14)+' days','')],[P('Complication','Complicación'),pick(snags)],[P('Travel conditions','Condiciones de viaje'),pick(weather[region])]],port?[port.id]:[])};
  const localizedNumbers=c=>{for(const [k,v] of c.rows){if(!v[1])v[1]=v[0].replace('Tides','Mareas').replace('days','días')}return c};
  if(id==='contracts')return [localizedNumbers(contract())];
  if(id==='notice-board')return sample(notices,6).map((x,i)=>card(P('Notice '+(i+1),'Aviso '+(i+1)),[[P('Posted notice','Anuncio'),x]],port?[port.id]:[]));
  if(id==='expedition-ideas'){const c=localizedNumbers(contract());return [card(pick(purposes),[[P('Sponsor','Patrocinador'),pick(clients)],[P('Suggested duration','Duración sugerida'),(()=>{let n=roll(3,12)*Number(risk);return P(n+' days',n+' días')})()],[P('Provisions','Provisiones'),P('Water, rations, navigation equipment and spare supplies','Agua, raciones, equipo de navegación y repuestos')],[P('Risk','Riesgo'),pick(weather[region])],[P('Complication','Complicación'),pick(hazards)],[P('Proposed reward','Paga propuesta'),c.rows[3][1]]],port?[port.id]:[])]}
  const goods=api.goods().filter(g=>Array.isArray(g.name)&&g.name.length>=2&&g.name.every(x=>typeof x==='string')&&(!g.source||api.canSee(g.source))&&(!g.regionalOnly||g.regionalOnly.includes(ri))&&g.prices?.[ri]!=null&&['staple','craft','luxury'].includes(g.kind));
  if(id==='market-stalls'){
   const choices=shops.filter(s=>goods.some(g=>s[1].includes(g.kind))),shop=ctx.shop==='any'?pick(choices):shops[Number(ctx.shop)];
   if(!shop||!goods.some(g=>shop[1].includes(g.kind)))return [];
   return [card(shop[0],[[P('Stock','Inventario'),P('Sample inventory; documented unit prices only.','Inventario de ejemplo; solo precios unitarios documentados.')],...sample(goods.filter(g=>shop[1].includes(g.kind)),6).map(g=>[g.name,api.pricePair(g.prices[ri])]),[P('Market condition','Condición del mercado'),pick([P('A small delivery has just arrived.','Acaba de llegar un pequeño envío.'),P('The seller is taking orders for the next sailing.','El vendedor acepta pedidos para la próxima salida.'),P('Several buyers are comparing prices.','Varios compradores comparan precios.')])]],port?[port.id]:[])];
  }
  if(id==='trade-opportunities'){
   const dest=regions.indexOf(ctx.destination);if(dest<0||dest===ri)return [];
   const min=p=>Array.isArray(p)?p[0]:p,max=p=>Array.isArray(p)?p[1]:p;
   const candidates=goods.filter(g=>g.prices?.[dest]!=null&&(!g.regionalOnly||g.regionalOnly.includes(dest))&&Number.isFinite(max(g.prices[ri]))&&Number.isFinite(min(g.prices[dest]))&&min(g.prices[dest])>max(g.prices[ri]));
   return candidates.sort((a,b)=>(min(b.prices[dest])-max(b.prices[ri]))-(min(a.prices[dest])-max(a.prices[ri]))).slice(0,6).map(g=>card(g.name,[[P('Buy / unit','Compra / unidad'),api.pricePair(g.prices[ri])],[P('Destination','Destino'),api.regionPair(regions[dest])],[P('Sell / unit','Venta / unidad'),api.pricePair(g.prices[dest])],[P('Minimum gross spread / unit','Margen bruto mínimo / unidad'),api.pricePair(min(g.prices[dest])-max(g.prices[ri]))],[P('Caution','Precaución'),P('Before freight, duties, insurance and spoilage. Quotes do not guarantee stock or a buyer.','Antes de flete, tasas, seguro y deterioro. Las cotizaciones no garantizan existencias ni comprador.')]],g.source?[g.source]:[]));
  }
  return [];
 }
 function parseDice(raw){const m=String(raw).trim().match(/^(\d{1,2})?d(4|6|8|10|12|20|100)(?:\s*([+-])\s*(\d{1,3}))?$/i);if(!m)return null;let n=+(m[1]||1);if(n<1||n>50)return null;return {n,sides:+m[2],mod:(m[3]==='-'?-1:1)*+(m[4]||0)}}
 function render(id,api){
  if(id==='initiative')return renderInitiative(api);
  const {h,t,frame,sel,data,linkTo,regionName,canSee,titleOf}=api;
  const l=p=>t(p[0],p[1]??p[0]), tr=(en,es)=>h(t(en,es));
  const s=states.get(id)||{region:regions[1],port:'',risk:'1',shop:'any',destination:regions[0],results:[],expr:'1d20',diceMode:'normal'};states.set(id,s);
  const root=()=>document.querySelector('#fieldkit');
  const status=msg=>{const e=root()?.querySelector('[data-status]');if(e)e.textContent=msg};
  const publicPorts=()=>api.ports.filter(p=>p.kind!=='hidden'&&canSee(p.id));
  const portOptions=()=>publicPorts().filter(p=>p.region===api.regionPair(s.region)[0]).map(p=>[p.id,titleOf(p.id)]);
  if(s.context!==location.hash){
   s.context=location.hash;
   const params=new URLSearchParams(location.hash.split('?')[1]||'');
   const p=publicPorts().find(p=>p.id===params.get('port'));
   const region=p?regions.find(r=>api.regionPair(r)[0]===p.region):params.get('region');
   if(regions.includes(region)){s.region=region;s.port=p?.id||'';s.results=[];if(s.destination===region)s.destination=regions.find(r=>r!==region);}
  }
  if(!portOptions().some(p=>p[0]===s.port))s.port='';
  function portContext(){const p=publicPorts().find(p=>p.id===s.port&&portOptions().some(x=>x[0]===p.id));return p?{id:p.id,name:api.portPair(p.id)[0],nameEs:api.portPair(p.id)[1]}:null}
  function renderCards(cards,notebook=false){
   return cards.length?cards.map((c,i)=>'<article class="adv-sheet fk-card"><header><p class="adv-sheet-kicker">'+tr('Generated field note','Nota de campo generada')+'</p><h3 class="adv-sheet-name">'+h(l(c.title))+'</h3></header><dl>'+c.rows.map(([k,v])=>'<div class="adv-row"><dt>'+h(l(k))+'</dt><dd>'+h(l(v))+'</dd></div>').join('')+'</dl>'+(c.links?.length?'<p class="adv-note">'+c.links.filter(canSee).map(x=>linkTo(x)).join(' · ')+'</p>':'')+'<div class="pack-actions"><button type="button" class="adv-copy" data-copy="'+i+'">'+tr('Copy','Copiar')+'</button><button type="button" class="adv-copy" data-save="'+i+'">'+(notebook?tr('Remove','Quitar'):tr('Save to notebook','Guardar en cuaderno'))+'</button></div></article>').join(''):'<p class="adv-empty">'+tr(notebook?'No saved notes yet.':'No matching results with documented prices.',notebook?'Todavía no hay notas guardadas.':'No hay resultados que coincidan con precios documentados.')+'</p>';
  }
  function output(){const e=root()?.querySelector('[data-results]');if(e)e.innerHTML=renderCards(id==='field-notes'?readNotes().map(n=>n.card):s.results,id==='field-notes')}
  const label=(en,es,body)=>'<label class="pack-label">'+tr(en,es)+body+'</label>';
  const descriptions={contracts:P('Find a job for the next session, with a client, reward and complication.','Encuentra un encargo para la próxima sesión, con cliente, paga y complicación.'),'notice-board':P('Six public-facing notices for a port or region.','Seis anuncios públicos para un puerto o región.'),'market-stalls':P('Build a stall from goods with documented regional quotes.','Crea un puesto con mercancías que tengan cotizaciones regionales documentadas.'),'expedition-ideas':P('Plan a coastal expedition with an objective, supplies and obstacles.','Planea una expedición costera con objetivo, suministros y obstáculos.'),'trade-opportunities':P('Compare documented buy and sell quotes between regions.','Compara cotizaciones documentadas de compra y venta entre regiones.'),dice:P('Roll standard tabletop dice. The results stay local.','Tira dados de mesa estándar. Los resultados son locales.'),'field-notes':P('Keep generated ideas from this device. Nothing is added to the Atlas.','Conserva ideas generadas en este dispositivo. Nada se añade al Atlas.')};
  const select=(name,opts,val)=>sel('fk-'+name,opts,val);
  let controls='';
  if(id==='dice')controls=label('Dice expression','Expresión de dados','<input id="fk-expr" value="'+h(s.expr)+'" maxlength="16" placeholder="2d6+3" autocomplete="off">')+label('Mode (1d20 only)','Modo (solo 1d20)',select('diceMode',[['normal',t('Normal','Normal')],['adv',t('Advantage','Ventaja')],['dis',t('Disadvantage','Desventaja')]],s.diceMode));
  else if(id!=='field-notes'){
   controls=label('Region','Región',select('region',regions.map(r=>[r,regionName(r)]),s.region))+label('Port (optional)','Puerto (opcional)',select('port',[['',t('Any public port','Cualquier puerto público')],...portOptions()],s.port));
   if(id==='contracts'||id==='expedition-ideas')controls+=label('Scale','Escala',select('risk',[['1',t('Small','Menor')],['2',t('Standard','Estándar')],['4',t('Major','Mayor')]],s.risk));
   if(id==='market-stalls')controls+=label('Specialty','Especialidad',select('shop',[['any',t('Any','Cualquiera')],...shops.map((x,i)=>[String(i),l(x[0])])],s.shop));
   if(id==='trade-opportunities')controls+=label('Destination region','Región de destino',select('destination',regions.filter(r=>r!==s.region).map(r=>[r,regionName(r)]),s.destination));
  }
  const actions=id==='field-notes'?'<button class="button cream" data-export>'+tr('Copy all notes','Copiar todas las notas')+'</button>':'<button class="button" data-generate>'+tr(id==='dice'?'Roll':'Generate',id==='dice'?'Tirar':'Generar')+' ✦</button>'+(id==='contracts'||id==='expedition-ideas'?'<button class="button cream" data-many>'+tr('Generate 3','Generar 3')+'</button>':'');
  const related={'contracts':'side-quests','notice-board':'folk','market-stalls':'trade','expedition-ideas':'expeditions','trade-opportunities':'trade'}[id];
  frame(id,'<div id="fieldkit"><p class="adv-lead">'+h(l(descriptions[id]))+'</p><section class="adv-panel adv-shop"><div class="adv-controls">'+controls+'</div><div class="pack-actions">'+actions+(id!=='field-notes'&&id!=='dice'?'<a href="#adventurers/field-notes" class="button cream">'+tr('Field notebook','Cuaderno de campo')+'</a>':'')+'</div><p role="status" data-status class="adv-hint"></p><div data-results aria-live="polite"></div></section>'+(id==='dice'||id==='field-notes'?'':'<p class="adv-note">'+tr('Generated scenario ideas, not established lore. Rewards and conditions are suggestions, not official prices or events.','Ideas de escenarios generadas, no lore establecido. Pagas y condiciones son sugerencias, no precios ni eventos oficiales.')+'</p>')+(related?'<p><a href="#adventurers/'+related+'">'+tr('Open related Atlas tool','Abrir herramienta relacionada del Atlas')+' →</a></p>':'')+'</div>');
  if(id==='field-notes'||s.results.length)output();
  root().addEventListener('change',e=>{const k=e.target.id?.replace(/^fk-/,'');if(!['region','port','risk','shop','destination','expr','diceMode'].includes(k))return;s[k]=e.target.value;if(k==='region'){s.port='';if(s.destination===s.region)s.destination=regions.find(r=>r!==s.region);s.results=[];render(id,api)}else if(k!=='expr'&&k!=='diceMode'){s.results=[];root().querySelector('[data-results]').innerHTML=''}});
  const asText=c=>[l(c.title),...c.rows.map(([k,v])=>l(k)+': '+l(v))].join('\n');
  async function copy(text){try{await navigator.clipboard.writeText(text);status(t('Copied.','Copiado.'))}catch{const area=document.createElement('textarea');area.value=text;root().append(area);area.select();status(t('Select and copy the text.','Selecciona y copia el texto.'))}}
  root().addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;
   if(b.hasAttribute('data-generate')||b.hasAttribute('data-many')){
    if(id==='dice'){s.expr=root().querySelector('#fk-expr').value;s.diceMode=root().querySelector('#fk-diceMode').value;const d=parseDice(s.expr);if(!d){status(t('Use 1–50 dice, e.g. 2d6+3 or d20.','Usa 1–50 dados, p. ej. 2d6+3 o d20.'));return}if(s.diceMode!=='normal'&&(d.n!==1||d.sides!==20)){status(t('Advantage requires 1d20.','La ventaja requiere 1d20.'));return}const rolls=Array.from({length:s.diceMode==='normal'?d.n:2},()=>roll(1,d.sides));const total=(s.diceMode==='adv'?Math.max(...rolls):s.diceMode==='dis'?Math.min(...rolls):rolls.reduce((a,b)=>a+b,0))+d.mod;s.results=[{title:P('Total: '+total,'Total: '+total),rows:[[P('Rolls','Tiradas'),P(rolls.join(', '),rolls.join(', '))],[P('Modifier','Modificador'),P(String(d.mod),String(d.mod))]]}];}
    else{s.results=Array.from({length:b.hasAttribute('data-many')?3:1},()=>generate(id,{...s,port:portContext()},api)).flat()}
    status('');output();return
   }
   const notes=readNotes(),cards=id==='field-notes'?notes.map(n=>n.card):s.results;
   if(b.hasAttribute('data-copy')){const c=cards[Number(b.dataset.copy)];if(c)copy(asText(c))}
   if(b.hasAttribute('data-export'))copy(cards.map(asText).join('\n\n'));
   if(b.hasAttribute('data-save')){const i=Number(b.dataset.save),c=cards[i];if(!c)return;
    if(id==='field-notes'){notes.splice(i,1);if(writeNotes(notes)){output();status(t('Removed.','Eliminado.'))}else status(t('Storage unavailable.','Almacenamiento no disponible.'))}
    else if(notes.length>=100)status(t('Notebook is full (100 notes).','Cuaderno lleno (100 notas).'));
    else if(notes.some(n=>JSON.stringify(n.card)===JSON.stringify(c)))status(t('Already saved.','Ya guardado.'));
    else status(writeNotes([{id:String(Date.now())+'-'+Math.random().toString(36).slice(2),card:c},...notes])?t('Saved locally.','Guardado localmente.'):t('Storage unavailable.','Almacenamiento no disponible.'));
   }
  });
 }

 const initiativeKey='kalvatar-initiative-v1';
 const bounded=(v,min,max,fallback=0)=>Number.isFinite(Number(v))?Math.max(min,Math.min(max,Math.trunc(Number(v)))):fallback;
 function initiativeOrder(rows){return rows.slice().sort((a,b)=>b.init-a.init||a.seq-b.seq)}
 function advanceTurn(rows,current,round,step){
  if(!rows.length)return {current:null,round:1};
  let i=rows.findIndex(r=>r.id===current);
  if(i<0)return {current:rows[0].id,round:Math.max(1,round)};
  if(step>0)return {current:rows[(i+1)%rows.length].id,round:round+(i===rows.length-1?1:0)};
  if(i===0&&round===1)return {current,round};
  return {current:rows[(i+rows.length-1)%rows.length].id,round:Math.max(1,round-(i===0?1:0))};
 }
 let initiative=null;
 function loadInitiative(){
  if(initiative)return initiative;
  let saved={};try{saved=JSON.parse(localStorage.getItem(initiativeKey)||'{}')||{}}catch{}
  const used=new Set(),rows=[];
  for(const r of Array.isArray(saved.rows)?saved.rows.slice(0,80):[]){
   if(!r||typeof r.id!=='string'||used.has(r.id)||typeof r.name!=='string'||!r.name.trim())continue;
   used.add(r.id);let max=bounded(r.max,0,99999);
   rows.push({id:r.id,name:r.name.slice(0,80),init:bounded(r.init,-100,100),max,hp:bounded(r.hp,0,max),note:typeof r.note==='string'?r.note.slice(0,250):'',seq:rows.length});
  }
  initiative={rows:initiativeOrder(rows),current:used.has(saved.current)?saved.current:null,round:bounded(saved.round??1,1,9999,1),seq:rows.length};
  return initiative
 }
 function renderInitiative(api){
  const {h,t,frame}=api,st=loadInitiative(),tr=(en,es)=>h(t(en,es));
  const root=()=>document.querySelector('#fk-initiative');
  const status=(msg)=>{const e=root()?.querySelector('[data-status]');if(e)e.textContent=msg};
  function persist(){try{localStorage.setItem(initiativeKey,JSON.stringify(st));return true}catch{return false}}
  const save=()=>{if(!persist())status(t('Could not save on this device.','No se pudo guardar en este dispositivo.'));};
  frame('initiative','<div id="fk-initiative"><p class="adv-lead">'+tr('Keep the table moving: track turn order, rounds, hit points and conditions. Everything stays on this device.','Mantén el ritmo de la partida: controla iniciativa, rondas, puntos de golpe y condiciones. Todo queda en este dispositivo.')+'</p><section class="adv-panel adv-shop"><form id="fk-init-add"><div class="adv-controls"><label class="pack-label">'+tr('Combatant','Combatiente')+'<input name="name" maxlength="80" required placeholder="'+tr('Name','Nombre')+'"></label><label class="pack-label">'+tr('Initiative','Iniciativa')+'<input name="init" type="number" min="-100" max="100" value="10" required></label><label class="pack-label">'+tr('Maximum HP (optional)','PG máximos (opcional)')+'<input name="max" type="number" min="0" max="99999" placeholder="0"></label></div><div class="pack-actions"><button class="button" type="submit">'+tr('Add combatant','Añadir combatiente')+'</button></div></form><p class="adv-hint">'+tr('Ties keep insertion order. Combatants at 0 HP are not skipped automatically.','Los empates mantienen el orden de entrada. Los combatientes con 0 PG no se saltan automáticamente.')+'</p><div class="pack-actions"><button type="button" class="button cream" data-step="-1">'+tr('Previous turn','Turno anterior')+'</button><button type="button" class="button" data-step="1">'+tr('Next turn','Siguiente turno')+'</button><button type="button" class="button cream" data-reset>'+tr('Reset combat','Reiniciar combate')+'</button></div><p role="status" class="adv-hint" data-status></p><div id="fk-init-board"></div></section><p><a href="#adventurers/dice">'+tr('Open dice roller','Abrir tirador de dados')+' →</a> · <a href="#adventurers/encounters">'+tr('Encounter generator','Generador de encuentros')+' →</a></p></div>');
  const input=(label,key,value,min,max)=>'<label>'+label+'<input data-edit="'+key+'" type="number" min="'+min+'" max="'+max+'" value="'+value+'"></label>';
  function draw(){
   const board=root().querySelector('#fk-init-board');
   st.rows=initiativeOrder(st.rows);
   const active=st.rows.find(r=>r.id===st.current);
   board.innerHTML='<div class="fk-init-round"><strong>'+tr('Round','Ronda')+' '+st.round+'</strong><span>'+h(active?active.name:t('Not started','Sin comenzar'))+'</span></div>'+
   (st.rows.length?st.rows.map(r=>'<article class="fk-init-row'+(r.id===st.current?' fk-current':'')+'" data-combatant="'+h(r.id)+'"><header><strong>'+h(r.name)+'</strong><span>'+ (r.id===st.current?tr('Current turn','Turno actual'):'')+'</span></header><div class="fk-init-fields">'+input(tr('Initiative','Iniciativa'),'init',r.init,-100,100)+(r.max?input(tr('HP','PG'),'hp',r.hp,0,r.max):'')+input(tr('Max HP','PG máx.'),'max',r.max,0,99999)+'</div><label class="fk-init-note">'+tr('Conditions / notes','Condiciones / notas')+'<input data-edit="note" maxlength="250" value="'+h(r.note)+'"></label><div class="pack-actions"><button type="button" class="adv-copy" data-activate>'+tr('Set turn','Fijar turno')+'</button><button type="button" class="adv-copy" data-remove>'+tr('Remove','Quitar')+'</button></div></article>').join(''):'<p class="adv-empty">'+tr('Add the first combatant to begin.','Añade al primer combatiente para comenzar.')+'</p>');
  }
  root().querySelector('form').addEventListener('submit',e=>{e.preventDefault();if(st.rows.length>=80){status(t('Maximum 80 combatants.','Máximo de 80 combatientes.'));return}const form=e.currentTarget,fd=new FormData(form),name=String(fd.get('name')||'').trim();if(!name)return;let max=bounded(fd.get('max'),0,99999);st.rows.push({id:String(Date.now())+'-'+st.seq,seq:st.seq++,name:name.slice(0,80),init:bounded(fd.get('init'),-100,100),max,hp:max,note:''});form.reset();draw();save();form.elements.name.focus()});
  root().addEventListener('change',e=>{const k=e.target.dataset.edit,id=e.target.closest('[data-combatant]')?.dataset.combatant,r=st.rows.find(x=>x.id===id);if(!r)return;if(k==='note')r.note=e.target.value.slice(0,250);else if(k==='init')r.init=bounded(e.target.value,-100,100);else if(k==='hp')r.hp=bounded(e.target.value,0,r.max);else if(k==='max'){const old=r.max;r.max=bounded(e.target.value,0,99999);r.hp=old?Math.min(r.hp,r.max):r.max}if(k==='note'||k==='hp'){e.target.value=r[k];save();return}draw();save()});
  root().addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;
   if(b.hasAttribute('data-step')){Object.assign(st,advanceTurn(st.rows,st.current,st.round,Number(b.dataset.step)));draw();save();return}
   if(b.hasAttribute('data-reset')){if(!confirm(t('Clear every combatant and start over?','¿Eliminar todos los combatientes y empezar de nuevo?')))return;Object.assign(st,{rows:[],current:null,round:1,seq:0});draw();save();return}
   const id=b.closest('[data-combatant]')?.dataset.combatant;if(!id)return;
   if(b.hasAttribute('data-activate'))st.current=id;
   else if(b.hasAttribute('data-remove')){if(st.current===id){const next=advanceTurn(st.rows,id,st.round,1);st.current=next.current===id?null:next.current;st.round=next.round;}st.rows=st.rows.filter(r=>r.id!==id);if(!st.rows.length){st.current=null;st.round=1;}}
   else return;
   draw();save()
  });
  draw();
 }

 return {tools,render,generate,parseDice,initiativeOrder,advanceTurn};
})();