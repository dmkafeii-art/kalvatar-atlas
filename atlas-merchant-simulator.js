/* Sourced price and wage references for merchant projections. */
'use strict';
window.AtlasMerchantSimulator = (() => {
 const scenarioKey = 'kalvatar-merchant-simulator-v1';
 const regionalNames = [
  ['Northern Frontier','Frontera del Norte'], ['Central Heartland','Corazón Central'],
  ['Southern Wilds','Tierras Salvajes del Sur'], ['Icy Expanse','Extensión Helada']
 ];
 const wageRefs = [
  ['laborer','Laborer','Jornalero',3,2,0],
  ['journeyman','Journeyman','Oficial artesano',4,0,0],
  ['master-low','Master craftsman (lower quote)','Maestro artesano (mínimo)',5,0,0],
  ['master-high','Master craftsman (upper quote)','Maestro artesano (máximo)',5,0,1]
 ];
 const charges = {
  'gate-tithe':['Gate-Tithe on goods from or to Assios','Diezmo de la Puerta sobre mercancías de o hacia Assios'],
  'gate-tithe-passage':['Gate-Tithe on northbound passage','Diezmo de la Puerta sobre pasaje hacia el norte'],
  'strait-money':['Strait-money per mast','Derecho del estrecho por mástil'],
  tollmen:['Tollmen’s charge per mast per crossing','Peaje por mástil y pasada'],
  'rose-surety':['Rose surety on a contract','Fianza de la Rosa sobre un contrato'],
  'registry-tenth':['Registry’s tenth on legal magic sales','Diezmo del Registro sobre ventas legales de magia'],
  'widows-teeth-pilot':['Pilot through the Widow’s Teeth','Piloto por los Dientes de la Viuda'],
  'goldwind-ferry':['Goldwind harbor ferry','Barca del puerto de Ventoro']
 };
 const sourceId = ref => ref.split('#')[0];
 let audit;
 function load() {
  audit ??= fetch('data/economy.json?v=14').then(async response => {
   if (!response.ok) throw Error('Economy data unavailable');
   const data = await response.json();
   if (data.schema !== 1 || !Array.isArray(data.pay) || !Array.isArray(data.fees) || !Array.isArray(data.priceList)) {
    throw Error('Unsupported economy data');
   }
   return data;
  }).catch(error => { audit = null; throw error; });
  return audit;
 }
 function wagePresets(data, canSee) {
  if (!canSee('jobs-and-wages')) return [];
  // Fact 3 lists daily, Cycle, monthly and yearly amounts in that order.
  return wageRefs.flatMap(([id,en,es,fact,range,end]) => {
   const ref = 'jobs-and-wages#/facts/'+fact;
   const quote = data.pay.find(row => row.ref === ref && row.kind === 'documented');
   const bits = quote?.bits[range]?.[end];
   return Number.isFinite(bits) ? [[id,[en,es],bits]] : [];
  });
 }
 const cents = value => Math.round((value + Number.EPSILON)*100)/100;
 const roundUp = value => Math.ceil((value - 1e-9)*100)/100;
 function project({quantity,buy,sell,expenses,payroll,feeRate,feeBase}) {
  const revenue = cents(quantity*sell);
  const purchase = cents(quantity*buy);
  const fee = cents(feeRate*(feeBase ?? revenue));
  const fixed = expenses+payroll+(feeBase === null ? 0 : fee);
  const cost = cents(purchase+expenses+payroll+fee);
  const net = cents(revenue-cost);
  const rate = feeBase === null ? feeRate : 0;
  const contribution = sell*(1-rate)-buy;
  return {
   revenue,purchase,payroll,fee,cost,net,
   margin: revenue > 0 ? net/revenue : null,
   breakEvenPrice: roundUp((purchase+fixed)/quantity/(1-rate)),
   breakEvenUnits: fixed === 0 && contribution >= 0 ? 0 : contribution > 0 ? Math.ceil(fixed/contribution-1e-9) : null
  };
 }
 function render(api, amount) {
  const {t,frame} = api;
  frame('merchant-simulator', `<div id="merchant-simulator" class="merchant-tools"><p role="status">${t('Loading Atlas prices and wages…','Cargando precios y salarios del Atlas…')}</p></div>`);
  const root = document.getElementById('merchant-simulator');
  load().then(data => {
   if (root.isConnected) mount(root,api,data,amount);
  }).catch(() => {
   if (!root.isConnected) return;
   root.innerHTML = `<p role="alert">${t('The economic references could not load.','No se pudieron cargar las referencias económicas.')}</p>
     <button type="button" class="button">${t('Retry','Reintentar')}</button>`;
   root.querySelector('button').addEventListener('click', () => render(api,amount));
  });
 }
 function mount(root,{h,t,sel,canSee,goods,documentedQuote},data,amount) {
  const language = t('en','es');
  const local = pair => pair?.[language] || pair?.en || '';
  const format = new Intl.NumberFormat(language,{maximumFractionDigits:2});
  const compare = new Intl.Collator(language,{sensitivity:'base'});
  const bits = value => format.format(value)+' '+(Math.abs(value)===1?t('Bit','Ola'):t('Bits','Olas'));
  const wages = wagePresets(data, canSee);
  const goodsById = new Map(goods().filter(g => g.name && g.source && canSee(g.source) && !g.never &&
    g.kind !== 'never-sold' && !(Object.keys(g.quotes || {}).length === 4 && Object.values(g.quotes).every(q => q[0] === 'Never sold'))
  ).sort((a,b) => compare.compare(t(...a.name),t(...b.name))).map(g => [g.id,g]));
  const fees = data.fees.filter(f => Object.hasOwn(charges,f.id) && f.rate && f.refs.some(ref =>
   canSee(ref.startsWith('adventurers.json#') ? 'travel' : sourceId(ref))
  ));
  const referenceRows = canSee('price-list') ? data.priceList.filter(row =>
   ['Lodging and rent','Passage and travel'].includes(row.section.en)) : [];
  const label = (text,control) => `<label class="pack-label">${h(text)}${control}</label>`;
  const options = (id,rows,value) => sel(id,rows,value);
  const number = (id,value,max,step='1',min=0) =>
   `<input id="${id}" type="number" inputmode="${step==='1'?'numeric':'decimal'}" min="${min}" max="${max}" step="${step}" value="${value}" required>`;
  const link = (ref,text) => `<a href="#entry/${h(sourceId(ref))}" title="${h(ref)}">${h(text)}</a>`;
  const empty = t('Choose a reference','Elige una referencia');
  const regions = regionalNames.map((label,index) => [String(index),t(...label)]);
  const defaultGood = goodsById.has('coffee-pound') ? 'coffee-pound' : '';
  const feeOptions = [['',t('No additional fee','Sin tasa adicional')],...fees.map(f => [f.id,t(...charges[f.id])])];

  root.innerHTML = `
   <p class="adv-lead">${t('Plan a sale by voyage or by month. Your scenario stays in this browser.','Proyecta una venta por travesía o por mes. El escenario se guarda en este navegador.')}</p>
   <form class="merchant-forecast-form">
    <section class="adv-panel adv-shop merchant-sim-section">
     <h2>${t('Purchase and sale','Compra y venta')}</h2>
     <div class="merchant-sim-grid">
      ${label(t('Period','Período'),options('ms-period',[['voyage',t('One voyage','Una travesía')],['month',t('One 36-day month','Un mes de 36 días')]],'voyage'))}
      ${label(t('Good','Mercancía'),options('ms-good',[['',t('Custom good or service','Mercancía o servicio personalizado')],...[...goodsById].map(([id,g]) => [id,t(...g.name)])],defaultGood))}
      ${label(t('Purchase region','Región de compra'),options('ms-origin',regions,'2'))}
      ${label(t('Sale region','Región de venta'),options('ms-destination',regions,'1'))}
      ${label(t('Purchase per unit (Bits)','Compra por unidad (Olas)'),number('ms-buy','',100000000,'0.01'))}
      ${label(t('Sale per unit (Bits)','Venta por unidad (Olas)'),number('ms-sell','',100000000,'0.01'))}
      ${label(t('Units purchased and sold','Unidades compradas y vendidas'),number('ms-quantity',1,100000,'1',1))}
     </div>
     <div class="merchant-sim-quotes" aria-live="polite"></div>
    </section>
    <section class="adv-panel adv-shop merchant-sim-section">
     <h2>${t('Expenses','Gastos')}</h2>
     <div class="merchant-sim-grid">
      ${label(t('Freight, rent and other expenses (Bits)','Flete, alquiler y otros gastos (Olas)'),number('ms-expenses',0,1000000000,'0.01'))}
      ${label(t('Workers on the selected wage','Trabajadores con el salario elegido'),number('ms-workers',0,1000))}
      ${label(t('Monthly wage reference','Referencia salarial mensual'),options('ms-wage',[['',t('Custom wage','Salario personalizado')],...wages.map(([id,title,pay]) => [id,t(...title)+' · '+amount(pay,t)])],''))}
      ${label(t('Monthly pay per worker (Bits)','Salario mensual por trabajador (Olas)'),number('ms-pay',0,10000000,'0.01'))}
      <div data-months>${label(t('Paid months charged to this voyage','Meses de salario a cargo de la travesía'),number('ms-months',1,120,'0.01'))}</div>
      ${label(t('Documented fee or toll','Tasa o peaje documentado'),options('ms-fee',feeOptions,''))}
      <div data-fee-base hidden></div>
     </div>
     <p class="adv-hint" data-fee-note hidden></p>
     ${referenceRows.length ? `<details class="merchant-sim-reference">
      <summary>${t('Look up lodging and passage costs','Consultar costos de alojamiento y pasaje')}</summary>
      ${label(t('Price List quotation','Cotización de la lista de precios'),options('ms-reference',[['',empty],...referenceRows.map(row => [row.ref,local(row.item)])],''))}
      <p class="adv-hint" data-price-reference aria-live="polite"></p>
     </details>` : ''}
     <p class="merchant-sim-links"><a href="#adventurers/trade">${t('Calculate cargo freight','Calcular el flete de la carga')}</a> · <a href="#adventurers/purse">${t('Estimate ship expenses','Estimar gastos del barco')}</a></p>
    </section>
   </form>
   <section class="adv-panel adv-shop merchant-sim-section">
    <h2>${t('Projected result','Resultado previsto')}</h2>
    <div class="merchant-kpis" data-result></div>
    <p class="adv-hint">${t('The scenario assumes all units sell at the entered price. Fees apply only when selected. The projection stays separate from the cash ledger.','El escenario supone que vendes todas las unidades al precio ingresado. Las tasas se aplican al seleccionarlas. La proyección queda separada de la caja.')}</p>
    <a href="#adventurers/merchant-ledger">${t('Open the merchant’s ledger','Abrir el Libro mercantil')}</a>
   </section>`;

  const get = id => root.querySelector('#ms-'+id);
  const find = attr => root.querySelector('[data-'+attr+']');
  const field = name => get(name).valueAsNumber;
  const form = root.querySelector('form');
  const market = name => {
   const good = goodsById.get(get('good').value);
   const region = Number(get(name === 'buy' ? 'origin' : 'destination').value);
   const quote = good ? documentedQuote(good,region) : null;
   return {good,region,quote};
  };
  function showQuotes() {
   root.querySelector('.merchant-sim-quotes').innerHTML = ['buy','sell'].map(name => {
    const {good,region,quote} = market(name);
    if (!good) return '';
    const textQuote = good.quotes?.[region];
    const caption = Array.isArray(quote) ? quote[1] == null ?
     t('From','Desde')+' '+bits(quote[0]) : bits(quote[0])+' – '+bits(quote[1]) :
     quote == null ? (textQuote ? t(...textQuote) : t('No documented regional quote','Sin cotización regional documentada')) :
     bits(quote)+(textQuote?' · '+t(...textQuote):'');
    const choices = Array.isArray(quote) ? [...new Set(quote.filter(Number.isFinite))] : Number.isFinite(quote) ? [quote] : [];
    return `<div><strong>${name==='buy'?t('Purchase quote','Cotización de compra'):t('Sale quote','Cotización de venta')}</strong>
     <p>${h(caption)} · ${link(good.source,t('Atlas source','Fuente del Atlas'))}</p>
     ${choices.map(value => `<button type="button" class="adv-copy" data-quote-field="${name}" data-value="${value}">${h(t('Use','Usar')+' '+bits(value))}</button>`).join(' ')}</div>`;
   }).join('');
  }
  function fillQuote(name) {
   const {quote} = market(name);
   get(name).value = Number.isFinite(quote) ? quote : '';
  }
  function showFee() {
   const fee = fees.find(f => f.id === get('fee').value);
   const note = find('fee-note');
   const field = find('fee-base');
   field.hidden = note.hidden = !fee;
   if (!fee) { field.replaceChildren(); return; }
   const rate = fee.rate;
   const refs = fee.refs.filter(ref => canSee(ref.startsWith('adventurers.json#') ? 'travel' : sourceId(ref)));
   const onSales = fee.id === 'registry-tenth';
   field.hidden = onSales;
   field.innerHTML = onSales ? '' : rate.percent != null ?
    label(t('Taxable amount for this fee (Bits)','Base imponible para esta tasa (Olas)'),number('ms-fee-value','',1000000000,'0.01')) :
    label(rate.per === 'perMast' ? t('Masts × crossings','Mástiles × pasadas') : t('Times charged','Veces que se cobra'),number('ms-fee-value',1,10000));
   const charge = rate.percent != null ? rate.percent+'%' : bits(rate.bits);
   note.innerHTML = h(charge+' · '+local(fee.text))+' '+(onSales ? h(t('Applied to projected sales.','Se aplica a las ventas previstas.'))+' ' : '')+refs.map(ref => ref.startsWith('adventurers.json#') ?
    `<a href="#adventurers/travel" title="${h(ref)}">${t('Passage tool','Travesías')}</a>` : link(ref,t('Atlas source','Fuente del Atlas'))).join(' · ');
  }
  function draw() {
   const result = find('result');
   if (form.querySelector(':invalid')) {
    result.innerHTML = `<p class="adv-hint">${t('Enter valid prices and quantities to calculate the projection.','Ingresa precios y cantidades válidos para calcular la proyección.')}</p>`;
    return;
   }
   const rate = fees.find(f => f.id === get('fee').value)?.rate;
   const expenses = field('expenses');
   const payroll = cents(field('workers')*field('pay')*(get('period').value==='month' ? 1 : field('months')));
   const feeBase = get('fee').value === 'registry-tenth' ? null : rate?.percent != null ? field('fee-value') : 0;
   const flatFee = rate?.bits != null ? cents(rate.bits*field('fee-value')) : 0;
   const forecast = project({quantity:field('quantity'),buy:field('buy'),sell:field('sell'),expenses:expenses+flatFee,
    payroll,feeRate:(rate?.percent || 0)/100,feeBase});
   const values = [
    [t('Expected sales','Ventas previstas'),bits(forecast.revenue),'revenue'],
    [t('Purchase cost','Costo de compra'),bits(forecast.purchase),'purchase'],
    [t('Total cost to recover','Costo total por recuperar'),bits(forecast.cost),'cost'],
    [t('Payroll','Nómina'),bits(payroll),'payroll'],
    [t('Selected fee','Tasa seleccionada'),bits(forecast.fee+flatFee),'fee'],
    [t('Profit / loss','Ganancia / pérdida'),bits(forecast.net),'net'],
    [t('Margin on sales','Margen sobre ventas'),forecast.margin == null ? '—' : format.format(forecast.margin*100)+'%','margin'],
    [t('Break-even sale price per unit','Precio de equilibrio por unidad'),bits(forecast.breakEvenPrice),'breakeven'],
    [t('Units to cover fixed costs','Unidades para cubrir costos fijos'),forecast.breakEvenUnits == null ? t('No break-even at this price','Sin equilibrio a este precio') : format.format(forecast.breakEvenUnits),'units']
   ];
   result.innerHTML = values.map(([caption,value,id]) => `<div><small>${h(caption)}</small><strong data-metric="${id}">${h(value)}</strong></div>`).join('');
  }
  function updatePeriod() {
   find('months').hidden = get('period').value === 'month';
   get('months').disabled = find('months').hidden;
  }
  function save() {
   const values = Object.fromEntries([...form.querySelectorAll('select,input')].filter(node => node.id !== 'ms-reference').map(node => [node.id,node.value]));
   try { localStorage.setItem(scenarioKey, JSON.stringify(values)); }
   catch {}
  }
  function restore() {
   let saved;
   try { saved = JSON.parse(localStorage.getItem(scenarioKey)); }
   catch {}
   for (const node of form.querySelectorAll('select')) {
    if ([...node.options].some(option => option.value === saved?.[node.id])) node.value = saved[node.id];
   }
   fillQuote('buy'); fillQuote('sell'); showQuotes(); showFee(); updatePeriod();
   for (const node of form.querySelectorAll('input')) {
    if (typeof saved?.[node.id] === 'string') node.value = saved[node.id];
   }
   draw();
  }
  root.addEventListener('click', event => {
   const button = event.target.closest('[data-quote-field]');
   if (!button) return;
   get(button.dataset.quoteField).value = button.dataset.value;
   draw(); save();
  });
  form.addEventListener('submit', event => event.preventDefault());
  form.addEventListener('input', event => {
   if (event.target.type === 'number') { draw(); save(); }
  });
  form.addEventListener('change', event => {
   if (['ms-good','ms-origin','ms-destination'].includes(event.target.id)) {
    if (event.target.id !== 'ms-destination') fillQuote('buy');
    if (event.target.id !== 'ms-origin') fillQuote('sell');
    showQuotes();
   }
   if (event.target === get('fee')) showFee();
   if (event.target === get('period')) updatePeriod();
   if (event.target === get('wage')) {
    const wage = wages.find(([id]) => id === get('wage').value);
    if (wage) get('pay').value = wage[2];
   }
   if (event.target === get('pay')) get('wage').value = '';
   if (event.target === get('reference')) {
    const row = referenceRows.find(p => p.ref === get('reference').value);
    find('price-reference').innerHTML = row ? row.prices.map(price => h(local(price.value))).join(' · ')+
     ' · '+link(row.ref,t('Price List','Lista de precios')) : '';
   }
   draw(); save();
  });
  restore();
 }
 return {load,wagePresets,project,render};
})();
