/* Nova: local merchant accounts and accepted contracts. No invented canon prices. */
'use strict';
window.KalvatarMerchantTools=(()=>{
 const tools=[['merchant-ledger','#adventurers/merchant-ledger','Merchant’s ledger','Libro mercantil'],['merchant-simulator','#adventurers/merchant-simulator','Merchant simulator','Simulador mercantil'],['contract-journal','#adventurers/contract-journal','Contract journal','Registro de contratos']];
 const BKEY='kalvatar-merchant-ledger-v1',CKEY='kalvatar-contract-journal-v1';
 const P=(en,es)=>[en,es],types={shop:P('Shop','Tienda'),inn:P('Inn or tavern','Posada o taberna'),ship:P('Merchant vessel','Barco mercante'),workshop:P('Workshop','Taller'),estate:P('Property','Propiedad'),other:P('Other enterprise','Otro negocio')};
 const statuses={open:P('Accepted','Aceptado'),progress:P('In progress','En curso'),completed:P('Completed','Completado'),paid:P('Paid','Cobrado'),cancelled:P('Cancelled','Cancelado')};
 const limit=(v,min=0,max=1000000000)=>{const n=Number(v);return Number.isFinite(n)?Math.max(min,Math.min(max,Math.trunc(n))):min};
 const str=(v,n=100)=>typeof v==='string'?v.slice(0,n):'';
 const get=k=>{try{return JSON.parse(localStorage.getItem(k)||'null')}catch{return null}};
 const put=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));return true}catch{return false}};
 const uid=()=>Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,10);
 const list=(v,max)=>Array.isArray(v)?v.filter(x=>x&&typeof x==='object').slice(0,max):[];
 function calculate(b){
  const income=b.transactions.filter(x=>x.kind==='income').reduce((n,x)=>n+x.amount,0);
  const expense=b.transactions.filter(x=>x.kind==='expense').reduce((n,x)=>n+x.amount,0);
  const payroll=b.workers.reduce((n,x)=>n+x.count*x.wage,0);
  const expected=b.forecastRevenue-payroll-b.forecastCosts;
  return {income,expense,net:income-expense,balance:b.opening+income-expense,payroll,expected,breakEven:payroll+b.forecastCosts};
 }
 function loadBusinesses(){
  const v=get(BKEY)||{},used=new Set();
  const businesses=list(v.businesses,30).map(b=>{
   let id=str(b.id,80)||uid();if(used.has(id))id=uid();used.add(id);
   return {id,name:str(b.name),type:Object.hasOwn(types,b.type)?b.type:'other',location:str(b.location),opening:limit(b.opening),forecastRevenue:limit(b.forecastRevenue),forecastCosts:limit(b.forecastCosts),workers:list(b.workers,100).map(x=>({role:str(x.role),count:limit(x.count,1,10000),wage:limit(x.wage,0,10000000)})).filter(x=>x.role),transactions:list(b.transactions,500).map(x=>({description:str(x.description,160),kind:x.kind==='income'?'income':'expense',amount:limit(x.amount),date:str(x.date,80)})).filter(x=>x.description),notes:str(b.notes,3000)};
  }).filter(b=>b.name);
  return {businesses,active:businesses.find(b=>b.id===v.active)?.id||businesses[0]?.id||''};
 }
 function loadContracts(){return list(get(CKEY),200).map(c=>({title:str(c.title,160),client:str(c.client),location:str(c.location),deadline:str(c.deadline,100),reward:limit(c.reward),status:Object.hasOwn(statuses,c.status)?c.status:'open',notes:str(c.notes,3000)})).filter(c=>c.title)}
 let businessState=null,contracts=null;
 const amount=(bits,t)=>{
  const sign=bits<0?'−':'';let n=Math.abs(bits),out=[];
  for(const [v,en,es,pluralEn,pluralEs] of [[1000,'Orsal','Orsal','Orsals','Orsales'],[100,'Anchor','Ancla','Anchors','Anclas'],[10,'Tide','Marea','Tides','Mareas'],[1,'Bit','Ola','Bits','Olas']]){
   const q=Math.floor(n/v);n%=v;if(q)out.push(q.toLocaleString()+' '+(q===1?t(en,es):t(pluralEn,pluralEs)));
  }
  return sign+(out.join(' · ')||'0');
 };
 function ui(api,rootId){
  const {h,t}=api;
  const root=()=>document.querySelector('#'+rootId);
  const label=(en,es,body)=>'<label class="pack-label">'+h(t(en,es))+body+'</label>';
  const input=(name,value='',max=100,required=false)=>'<input name="'+name+'" value="'+h(value)+'" maxlength="'+max+'"'+(required?' required':'')+'>';
  const num=(name,value=0,min=0,max=1000000000)=>'<input name="'+name+'" type="number" inputmode="numeric" value="'+value+'" min="'+min+'" max="'+max+'" required>';
  const select=(name,options,value)=>'<select name="'+name+'">'+options.map(([k,v])=>'<option value="'+h(k)+'"'+(k===value?' selected':'')+'>'+h(v)+'</option>').join('')+'</select>';
  const status=msg=>{const a=root()?.querySelector('[data-status]');if(a)a.textContent=msg};
  const btn=(en,es,attrs='',secondary=false)=>'<button type="button" class="button'+(secondary?' cream':'')+'" '+attrs+'>'+h(t(en,es))+'</button>';
  const save=(key,value)=>{if(!put(key,value))status(t('Storage unavailable; changes remain in memory only.','Almacenamiento no disponible; los cambios solo quedan en memoria.'))};
  const copy=async(text)=>{try{await navigator.clipboard.writeText(text);status(t('Copied.','Copiado.'))}catch{const a=document.createElement('textarea');a.value=text;root()?.append(a);a.select();status(t('Select and copy the text.','Selecciona y copia el texto.'))}};
  return {root,label,input,num,select,status,btn,save,copy};
 }
 function renderMerchant(api){
  const {h,t,frame}=api,u=ui(api,'merchant-tools'),s=businessState??=loadBusinesses(),b=s.businesses.find(x=>x.id===s.active);
  const {root,label,input,num,select,status,btn,save,copy}=u;
  const options=Object.entries(types).map(([k,v])=>[k,t(...v)]),wageOptions=[['custom',t('Custom wage','Salario personalizado')]];
  let wages=[];
  const submit=(en,es)=>'<button type="submit" class="button">'+t(en,es)+'</button>';
  const actions=body=>'<div class="pack-actions">'+body+'</div>';
  const controls=body=>'<div class="adv-controls">'+body+'</div>';
  const title=(en,es)=>'<h2>'+t(en,es)+'</h2>';
  const form=(id,body,action)=>'<form data-form="'+id+'">'+controls(body)+actions(action)+'</form>';
  const note=t('All amounts are entered in Bits. 10 Bits = 1 Tide; 100 Bits = 1 Anchor; 1,000 Bits = 1 Orsal. Forecasts cover one 36-day Charter month. Forecasts do not create cash transactions.','Todos los importes se introducen en Olas. 10 Olas = 1 Marea; 100 Olas = 1 Ancla; 1,000 Olas = 1 Orsal. Las previsiones abarcan un mes de 36 días de la Carta. Las previsiones no crean movimientos de caja.');
  const source=api.canSee?.('jobs-and-wages')?'<a href="#entry/jobs-and-wages">'+t('Documented wages','Salarios documentados')+'</a> · ':'';
  const simulator='<p><a class="button cream" href="#adventurers/merchant-simulator">'+t('Open the merchant simulator','Abrir el simulador mercantil')+'</a></p>';
  frame('merchant-ledger','<div id="merchant-tools" class="exp-tools merchant-tools"><p class="adv-lead">'+t('Keep the accounts of your shop, tavern, ship or estate. Record actual receipts and expenses separately from a monthly operating forecast.','Lleva las cuentas de tu tienda, taberna, barco o propiedad. Registra cobros y gastos reales por separado de la previsión mensual de operación.')+'</p><p class="adv-hint">'+note+'</p>'+simulator+'<section class="adv-panel adv-shop">'+title('Enterprises','Negocios')+(s.businesses.length?label('Active enterprise','Negocio activo',select('active',s.businesses.map(x=>[x.id,x.name]),s.active)):'')+form('create',label('Name','Nombre',input('name','',100,true))+label('Type','Tipo',select('type',options,'shop'))+label('Location','Ubicación',input('location'))+label('Opening cash (Bits)','Caja inicial (Olas)',num('opening')),submit('Create enterprise','Crear negocio'))+'</section>'+
  (b?'<section class="adv-panel adv-shop">'+title('Cash accounts','Cuentas de caja')+'<div class="merchant-kpis" data-cash></div>'+form('transaction',label('Description','Descripción',input('description','',160,true))+label('Kind','Tipo',select('kind',[['income',t('Receipt','Ingreso')],['expense',t('Expense','Gasto')]],'income'))+label('Amount (Bits)','Importe (Olas)',num('amount',1,1))+label('In-world date (optional)','Fecha en el mundo (opcional)',input('date','',80)),submit('Record transaction','Registrar movimiento'))+'<div data-transactions></div></section><section class="adv-panel adv-shop">'+title('36-day forecast','Previsión de 36 días')+'<div class="adv-controls">'+label('Expected revenue (Bits)','Ingresos previstos (Olas)',num('forecastRevenue',b.forecastRevenue))+label('Other monthly costs (Bits)','Otros costes mensuales (Olas)',num('forecastCosts',b.forecastCosts))+'</div><p class="adv-hint">'+t('Include rent, supplies, provisions and other costs as agreed with your DM. Wages below are monthly, not daily.','Incluye alquiler, suministros, manutención y otros gastos acordados con tu DM. Los salarios de abajo son mensuales, no diarios.')+'</p><div class="merchant-kpis" data-forecast></div>'+title('Workers','Trabajadores')+form('worker',label('Role','Puesto',input('role','',100,true))+label('Wage reference','Referencia salarial',select('preset',wageOptions,'custom'))+label('Workers','Trabajadores',num('count',1,1,10000))+label('Monthly pay per worker (Bits)','Salario mensual individual (Olas)',num('wage',0,0,10000000)),submit('Add workers','Añadir trabajadores'))+'<div data-workers></div></section><section class="adv-panel adv-shop">'+title('Business notes','Notas del negocio')+'<textarea name="notes" rows="4" maxlength="3000">'+h(b.notes)+'</textarea>'+actions(btn('Copy statement','Copiar estado','data-copy',true)+btn('Delete enterprise','Eliminar negocio','data-delete',true))+'</section>':'')+'<p class="adv-hint" data-status role="status"></p><p>'+source+'<a href="#adventurers/trade">'+t('Trade catalogue','Catálogo comercial')+'</a> · <a href="#adventurers/purse">'+t('Ship’s purse','Bolsa del barco')+'</a> · <a href="#adventurers/party">'+t('Party ledger','Registro del grupo')+'</a></p><p class="adv-note">'+t('Local bookkeeping only, not an automatic simulation of canon profits. Records are not shared between devices.','Contabilidad local, no una simulación automática de beneficios canónicos. Los registros no se comparten entre dispositivos.')+'</p></div>');
  const wageSelect=root().querySelector('[name=preset]');
  if(wageSelect&&api.canSee('jobs-and-wages'))window.AtlasMerchantSimulator.load().then(data=>{
   if(!wageSelect.isConnected)return;
   wages=window.AtlasMerchantSimulator.wagePresets(data,api.canSee);
   for(const [id,desc,bits] of wages)wageSelect.add(new Option(t(...desc)+' · '+amount(bits,t),id));
  }).catch(()=>{
   if(wageSelect.isConnected)status(t('Wage references could not load. You can still enter a wage.','No se pudieron cargar las referencias salariales. Puedes introducir un salario.'));
  });
  const persist=()=>save(BKEY,s);
  const kpi=(label,value)=>'<div><small>'+h(label)+'</small><strong>'+h(amount(value,t))+'</strong></div>';
  function draw(){
   if(!b)return;const v=calculate(b);
   root().querySelector('[data-cash]').innerHTML=kpi(t('Cash balance','Saldo de caja'),v.balance)+kpi(t('Actual net','Resultado real'),v.net)+kpi(t('Receipts','Ingresos'),v.income)+kpi(t('Expenses','Gastos'),v.expense);
   root().querySelector('[data-forecast]').innerHTML=kpi(t('Monthly payroll','Nómina mensual'),v.payroll)+kpi(t('Break-even revenue','Ingresos de equilibrio'),v.breakEven)+kpi(t('Forecast profit / loss','Beneficio / pérdida prevista'),v.expected);
   root().querySelector('[data-transactions]').innerHTML=b.transactions.length?'<div class="merchant-table"><table><thead><tr><th>'+t('Description','Descripción')+'</th><th>'+t('Amount','Importe')+'</th><th></th></tr></thead><tbody>'+b.transactions.map((x,i)=>'<tr><td>'+h(x.description)+(x.date?'<small>'+h(x.date)+'</small>':'')+'</td><td>'+h(amount(x.kind==='income'?x.amount:-x.amount,t))+'</td><td><button type="button" class="adv-copy" data-remove-transaction="'+i+'">'+t('Remove','Quitar')+'</button></td></tr>').join('')+'</tbody></table></div>':'<p class="adv-empty">'+t('No transactions recorded.','No hay movimientos registrados.')+'</p>';
   root().querySelector('[data-workers]').innerHTML=b.workers.length?'<div class="merchant-table"><table><thead><tr><th>'+t('Role','Puesto')+'</th><th>'+t('Monthly total','Total mensual')+'</th><th></th></tr></thead><tbody>'+b.workers.map((x,i)=>'<tr><td>'+h(x.count+' × '+x.role)+'<small>'+h(amount(x.wage,t))+' / '+t('worker','trabajador')+'</small></td><td>'+h(amount(x.count*x.wage,t))+'</td><td><button type="button" class="adv-copy" data-remove-worker="'+i+'">'+t('Remove','Quitar')+'</button></td></tr>').join('')+'</tbody></table></div>':'<p class="adv-empty">'+t('No workers recorded.','No hay trabajadores registrados.')+'</p>';
  }
  root().addEventListener('submit',e=>{
   e.preventDefault();const f=e.target,d=new FormData(f),kind=f.dataset.form,read=(k,n=100)=>str(String(d.get(k)||'').trim(),n);
   if(kind==='create'){if(s.businesses.length>=30||!read('name')){status(t('Enter a name; maximum 30 enterprises.','Escribe un nombre; máximo 30 negocios.'));return}const id=uid();s.businesses.push({id,name:read('name'),type:Object.hasOwn(types,read('type'))?read('type'):'other',location:read('location'),opening:limit(d.get('opening')),forecastRevenue:0,forecastCosts:0,workers:[],transactions:[],notes:''});s.active=id;persist();renderMerchant(api);return}
   if(!b)return;
   if(kind==='transaction'){if(!read('description',160)||b.transactions.length>=500){status(t('Description required; maximum 500 transactions.','Descripción obligatoria; máximo 500 movimientos.'));return}b.transactions.unshift({description:read('description',160),kind:read('kind')==='income'?'income':'expense',amount:limit(d.get('amount'),1),date:read('date',80)})}
   else if(kind==='worker'){if(!read('role')||b.workers.length>=100){status(t('Role required; maximum 100 worker groups.','Puesto obligatorio; máximo 100 grupos de trabajadores.'));return}b.workers.push({role:read('role'),count:limit(d.get('count'),1,10000),wage:limit(d.get('wage'),0,10000000)})}else return;
   f.reset();draw();persist()
  });
  root().addEventListener('change',e=>{const a=e.target;if(a.name==='active'){s.active=a.value;persist();renderMerchant(api);return}if(!b)return;
   if(a.name==='preset'){const w=wages.find(x=>x[0]===a.value);if(w){a.form.elements.role.value=t(...w[1]);a.form.elements.wage.value=w[2]}return}
   if(['forecastRevenue','forecastCosts'].includes(a.name)){b[a.name]=limit(a.value);a.value=b[a.name];draw();persist()}
  });
  root().addEventListener('input',e=>{if(b&&e.target.name==='notes'){b.notes=str(e.target.value,3000);persist()}});
  root().addEventListener('click',e=>{const a=e.target.closest('button');if(!a||!b)return;
   if(a.hasAttribute('data-delete')){if(!confirm(t('Delete this enterprise and all of its local records?','¿Eliminar este negocio y todos sus registros locales?')))return;s.businesses=s.businesses.filter(x=>x.id!==b.id);s.active=s.businesses[0]?.id||'';persist();renderMerchant(api);return}
   if(a.hasAttribute('data-copy')){const v=calculate(b);copy([b.name,b.location,t('Cash balance','Saldo de caja')+': '+amount(v.balance,t),t('Actual net','Resultado real')+': '+amount(v.net,t),t('Forecast profit / loss','Beneficio / pérdida prevista')+': '+amount(v.expected,t),t('Workers','Trabajadores'),...b.workers.map(x=>x.count+' × '+x.role+' · '+amount(x.count*x.wage,t)),t('Transactions','Movimientos'),...b.transactions.map(x=>[x.date,x.description,amount(x.kind==='income'?x.amount:-x.amount,t)].filter(Boolean).join(' | ')),b.notes].join('\n'));return}
   if(a.dataset.removeTransaction!==undefined)b.transactions.splice(+a.dataset.removeTransaction,1);else if(a.dataset.removeWorker!==undefined)b.workers.splice(+a.dataset.removeWorker,1);else return;draw();persist()
  });
  draw()
 }
 function renderContracts(api){
  const {h,t,frame}=api,u=ui(api,'contract-tools'),s=contracts??=loadContracts(),{root,label,input,num,select,status,btn,save,copy}=u;
  const opts=Object.entries(statuses).map(([k,v])=>[k,t(...v)]);
  frame('contract-journal','<div id="contract-tools" class="exp-tools merchant-tools"><p class="adv-lead">'+t('Record jobs your party has actually accepted, keep track of deadlines and mark rewards when received.','Registra los encargos que tu grupo ha aceptado, controla sus plazos y marca las recompensas cuando las cobres.')+'</p><section class="adv-panel adv-shop"><form><div class="adv-controls">'+label('Contract','Contrato',input('title','',160,true))+label('Client','Cliente',input('client'))+label('Location','Lugar',input('location'))+label('Deadline (in-world)','Plazo (en el mundo)',input('deadline'))+label('Agreed reward (Bits)','Paga acordada (Olas)',num('reward'))+'</div>'+label('Notes','Notas','<textarea name="notes" maxlength="3000" rows="3"></textarea>')+'<div class="pack-actions"><button type="submit" class="button">'+t('Record contract','Registrar contrato')+'</button></div></form><div class="merchant-kpis" data-totals></div><label class="pack-label">'+t('Filter by status','Filtrar por estado')+select('filter',[['',t('All','Todos')],...opts],'')+'</label><div data-contracts></div><div class="pack-actions">'+btn('Copy journal','Copiar registro','data-copy',true)+'</div><p role="status" data-status></p></section><p class="adv-note">'+t('Local records. Marking a contract paid does not transfer money to the party or merchant accounts.','Registros locales. Marcar un contrato como cobrado no transfiere dinero a la caja del grupo ni a las cuentas mercantiles.')+'</p><p><a href="#adventurers/contracts">'+t('Generate a contract','Generar un contrato')+' →</a> · <a href="#adventurers/party">'+t('Party ledger','Registro del grupo')+' →</a></p></div>');
  const persist=()=>save(CKEY,s);
  function draw(){
   const filter=root().querySelector('[name=filter]').value,pending=s.filter(c=>['open','progress','completed'].includes(c.status)).reduce((a,c)=>a+c.reward,0),paid=s.filter(c=>c.status==='paid').reduce((a,c)=>a+c.reward,0);
   root().querySelector('[data-totals]').innerHTML='<div><small>'+t('Pending agreed rewards','Pagas acordadas pendientes')+'</small><strong>'+h(amount(pending,t))+'</strong></div><div><small>'+t('Rewards received','Pagas cobradas')+'</small><strong>'+h(amount(paid,t))+'</strong></div>';
   root().querySelector('[data-contracts]').innerHTML=s.map((c,i)=>({c,i})).filter(({c})=>!filter||c.status===filter).map(({c,i})=>'<article class="merchant-contract" data-contract="'+i+'"><h3>'+h(c.title)+'</h3><p>'+h([c.client,c.location,c.deadline].filter(Boolean).join(' · '))+'</p><p><strong>'+h(amount(c.reward,t))+'</strong></p>'+label('Status','Estado',select('contract-status',opts,c.status))+label('Notes','Notas','<textarea name="contract-notes" rows="2" maxlength="3000">'+h(c.notes)+'</textarea>')+'<div class="pack-actions"><button type="button" class="adv-copy" data-remove="'+i+'">'+t('Remove','Quitar')+'</button></div></article>').join('')||'<p class="adv-empty">'+t('No matching contracts.','No hay contratos que coincidan.')+'</p>';
  }
  root().querySelector('form').addEventListener('submit',e=>{e.preventDefault();const f=e.currentTarget,d=new FormData(f),read=(k,n=100)=>str(String(d.get(k)||'').trim(),n);if(!read('title',160)||s.length>=200){status(t('Title required; maximum 200 contracts.','Título obligatorio; máximo 200 contratos.'));return}s.unshift({title:read('title',160),client:read('client'),location:read('location'),deadline:read('deadline'),reward:limit(d.get('reward')),status:'open',notes:read('notes',3000)});f.reset();root().querySelector('[name=filter]').value='';draw();persist()});
  root().addEventListener('change',e=>{const a=e.target,c=s[Number(a.closest('[data-contract]')?.dataset.contract)];if(a.name==='filter'){draw();return}if(a.name==='contract-status'&&c&&Object.hasOwn(statuses,a.value)){c.status=a.value;draw();persist()}});
  root().addEventListener('input',e=>{const a=e.target,c=s[Number(a.closest('[data-contract]')?.dataset.contract)];if(a.name==='contract-notes'&&c){c.notes=str(a.value,3000);persist()}});
  root().addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.hasAttribute('data-copy')){copy(s.map(c=>[c.title,t(...statuses[c.status]),c.client,c.location,c.deadline,amount(c.reward,t),c.notes].filter(Boolean).join('\n')).join('\n\n'));return}if(b.dataset.remove!==undefined){s.splice(+b.dataset.remove,1);draw();persist()}});
  draw()
 }
 return {tools,render:(id,api)=>id==='merchant-simulator'?window.AtlasMerchantSimulator.render(api,amount):id==='merchant-ledger'?renderMerchant(api):renderContracts(api),calculate,amount};
})();