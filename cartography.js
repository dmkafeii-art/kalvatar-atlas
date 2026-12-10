/* Nova: chart layers and place finder. Uses only existing rendered sites and canonical entry links. */
window.AtlasCartography=(()=>{
'use strict';
const t=(en,es)=>Pack2.text(en,es);
const fold=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const kinds={port:['Ports & harbors','Puertos y fondeaderos'],land:['Land sites','Lugares terrestres'],sea:['Reefs & waters','Arrecifes y aguas'],area:['Districts & landmarks','Barrios y lugares'],lighthouse:['Lighthouses','Faros']};
const readable=id=>byId[id]&&Pack2.canRead(id);
const make=(tag,cls,text)=>{const el=document.createElement(tag);el.className=cls;if(text!=null)el.textContent=text;return el};
function button(text,fn){const b=make('button','cartography-button',text);b.type='button';b.addEventListener('click',fn);return b}
function check(label,initial,fn){const l=make('label','cartography-check'),i=document.createElement('input');i.type='checkbox';i.checked=initial;i.addEventListener('change',()=>fn(i.checked));l.append(i,document.createTextNode(label));return l}
function mountChart(page){
 const id=location.hash.split('/')[1],config=window.AtlasCharts?.charts[id];
 if(!config||!readable(id)||page.querySelector('.cartography-tools'))return;
 const map=page.querySelector('.frontier-map'),legend=page.querySelector('.frontier-key'),rail=page.querySelector('.frontier-rail');
 if(!map||!legend||!rail)return;
 const records=config.sites.flatMap(site=>{
  const marker=page.querySelector('[data-map-site="'+site.id+'"]'),link=rail.querySelector('[data-map-list="'+site.id+'"]');
  return marker&&link&&readable(site.target||site.id)?[{site,marker,row:link.closest('li'),link,title:link.querySelector('strong')?.textContent||site.id}]:[];
 });
 if(!records.length)return;
 const tools=make('section','cartography-tools'),head=make('div','cartography-head'),title=make('h2','',t('Chart layers','Capas de la carta'));
 const finder=make('label','cartography-search'),q=document.createElement('input');q.type='search';q.placeholder=t('Find a place on this chart','Buscar un lugar en esta carta');finder.append(document.createTextNode(t('Find a place','Buscar lugar')),q);
 const chips=make('div','cartography-chips'),enabled=new Set(records.map(r=>r.site.kind));const status=make('p','cartography-status');status.setAttribute('role','status');
 let labels=true,names=true;
 const showLabels=()=>page.classList.toggle('cartography-hide-labels',!labels),showNames=()=>page.classList.toggle('cartography-hide-water',!names);
 const controls=make('div','cartography-options');
 function draw(){
  const search=fold(q.value.trim());let count=0;
  for(const r of records){
   const yes=enabled.has(r.site.kind)&&(!search||fold([r.title,r.site.id,r.site.en,r.site.es,r.link.textContent].join(' ')).includes(search));
   r.marker.classList.toggle('cartography-filtered',!yes);r.row.hidden=!yes;
   if(yes)count++;
  }
  status.textContent=count+' / '+records.length+' '+t('charted places','lugares cartografiados');
 }
 for(const kind of enabled){
  const label=kinds[kind]||[kind,kind],b=button(t(...label),()=>{if(enabled.has(kind))enabled.delete(kind);else enabled.add(kind);b.setAttribute('aria-pressed',String(enabled.has(kind)));draw()});
  b.setAttribute('aria-pressed','true');chips.append(b);
 }
 const reset=button(t('Reset filters','Restablecer filtros'),()=>{for(const r of records)enabled.add(r.site.kind);for(const b of chips.querySelectorAll('button'))b.setAttribute('aria-pressed','true');q.value='';draw()});
 controls.append(check(t('Place names','Nombres de lugares'),true,v=>{labels=v;showLabels()}),check(t('Water and route labels','Nombres de aguas y rutas'),true,v=>{names=v;showNames()}),reset);
 head.append(title,status);tools.append(head,finder,chips,controls);map.before(tools);q.addEventListener('input',draw);draw();
}
const chartLayers={passages:false,hazards:false};
let placesData;
function loadPlaces(){
 placesData??=fetch('data/places.json?v=1').then(async response=>{
  if(!response.ok)throw Error('Chart data unavailable');
  const data=await response.json();
  if(data.schema!==1||!Array.isArray(data.places)||!Array.isArray(data.hazards)||
     !Array.isArray(data.routes)||!Array.isArray(data.network?.legs))throw Error('Unsupported chart data');
  return data;
 }).catch(error=>{placesData=null;throw error});
 return placesData;
}
const referenceId=ref=>ref.startsWith('adventurers.json#')?'travel':ref.split('#')[0];
const passageLink=ref=>ref.startsWith('adventurers.json#')?'#adventurers/travel':'#entry/'+referenceId(ref);
const translated=value=>value?t(value.en,value.es):'';
const days=n=>n+' '+(n===1?t('day','día'):t('days','días'));
const chartRegion=place=>place?.region.id||({'The Sea':'coral-kingdoms','Below':'below'}[place?.region.en]);
function sourceLinks(refs){
 const links=make('span','cartography-source-links');
 for(const ref of refs.filter(r=>readable(referenceId(r)))){
  const entry=byId[referenceId(ref)];
  const link=make('a','',ref.startsWith('adventurers.json#')?t('Passage tool','Herramienta de travesías'):t('Source','Fuente')+' · '+entry.title);
  link.href=passageLink(ref);link.title=ref;links.append(link);
 }
 return links;
}
function chartRecord(data,region){
 const places=new Map(data.places.filter(p=>readable(p.id)).map(p=>[p.id,p]));
 const belongs=id=>id===region||chartRegion(places.get(id))===region;
 const point=id=>places.get(id)?.chart.find(c=>c.grid==='world'&&Number.isFinite(c.x)&&Number.isFinite(c.y));
 const legs=data.network.legs.filter(leg=>places.has(leg.from)&&places.has(leg.to)&&
  (belongs(leg.from)||belongs(leg.to))&&readable(referenceId(leg.source))
 );
 const routes=data.routes.filter(route=>route.status!=='rumor'&&
  [route.fromEntry,route.toEntry].some(belongs)&&
  [route.fromEntry,route.toEntry].filter(Boolean).every(readable)&&route.refs.some(ref=>readable(referenceId(ref)))
 );
 const hazards=data.hazards.filter(hazard=>readable(hazard.place)&&belongs(hazard.place)&&
  hazard.sources.some(ref=>readable(referenceId(ref)))
 );
 return {legs,routes,hazards,point};
}
function passageCards(data,record){
 const list=make('div','cartography-records');
 const fairQuotes=new Map(data.network.fairPassages.map(row=>[row.leg,row]));
 const lights=new Map(data.network.ways.map(way=>[way.id,way]));
 for(const leg of record.legs){
  const from=byId[leg.from].title,to=byId[leg.to].title;
  const card=make('details','cartography-record');
  const heading=make('summary','',from+' ↔ '+to+' · '+days(leg.days));
  const mapped=record.point(leg.from)&&record.point(leg.to);
  const details=make('p','cartography-status',leg.main?t('Main sea passage','Travesía marítima principal'):t('Other sea passage','Otra travesía marítima'));
  details.append(' · '+(mapped?t('Schematic on the chart','Esquema en el mapa'):t('Listed without a chart line','Tramo disponible en el listado')));
  card.append(heading,details);
  const quote=fairQuotes.get(leg.source);
  if(quote&&readable(referenceId(quote.ref)))card.append(make('p','',t('Published duration','Duración publicada')+' · '+translated(quote.duration)));
  const stops=leg.stops.filter(stop=>!stop.entry||readable(stop.entry));
  if(stops.length){
   const stopList=make('ul','cartography-stops');
   for(const stop of stops){
    const row=make('li','',t('Day','Día')+' '+stop.day+' · ');
    if(stop.entry){
     const link=make('a','',byId[stop.entry].title);link.href='#entry/'+stop.entry;row.append(link);
    }else row.append(translated(stop.name));
    const way=lights.get(stop.id);
    if(way?.note&&(!way.entry||readable(way.entry)))row.append(make('small','',translated(way.note)));
    stopList.append(row);
   }
   card.append(make('p','cartography-status',t('Stops from','Escalas desde')+' '+from),stopList);
  }
  card.append(sourceLinks([...(quote?[quote.ref]:[]),leg.source]));list.append(card);
 }
 if(record.routes.length){
  list.append(make('h3','',t('Other routes in the Atlas','Otras rutas del Atlas')));
  for(const route of record.routes){
   const card=make('div','cartography-record');
   const label=route.status==='implied'?t('Duration inferred from the text','Duración inferida del texto'):t('Documented route','Ruta documentada');
   let heading=label;
   if(Number.isFinite(route.days))heading+=' · '+days(route.days);
   if(Number.isFinite(route.returnDays))heading+=' / '+days(route.returnDays)+' '+t('back','de regreso');
   card.append(make('strong','',heading),make('p','',translated(route.text)),sourceLinks(route.refs));
   list.append(card);
  }
 }
 if(!list.childElementCount)list.append(make('p','cartography-status',t('No recorded passages for this region.','No hay travesías registradas para esta región.')));
 return list;
}
function hazardCards(record){
 const list=make('div','cartography-records');
 for(const hazard of record.hazards){
  const card=make('div','cartography-record');
  const link=make('a','cartography-hazard-name',byId[hazard.place].title);
  link.href='#entry/'+hazard.place;
  const markerText=record.point(hazard.place)?t('Marked on the chart','Marcado en el mapa'):t('Listed hazard','Peligro en el listado');
  card.append(link,make('p','cartography-status',markerText),make('p','',translated(hazard.text)),sourceLinks(hazard.sources));
  list.append(card);
 }
 if(!list.childElementCount)list.append(make('p','cartography-status',t('No recorded hazards for this region.','No hay peligros registrados para esta región.')));
 return list;
}
function overlayElement(tag,attrs){
 const el=document.createElementNS('http://www.w3.org/2000/svg',tag);
 for(const [key,value] of Object.entries(attrs))el.setAttribute(key,value);
 return el;
}
function paintChart(overlay,record){
 overlay.replaceChildren();
 if(chartLayers.passages)for(const leg of record.legs){
  const from=record.point(leg.from),to=record.point(leg.to);
  if(!from||!to)continue;
  overlay.append(overlayElement('line',{
   x1:from.x,y1:from.y,x2:to.x,y2:to.y,
   'data-chart-passage':leg.from+'-'+leg.to,'vector-effect':'non-scaling-stroke'
  }));
 }
 if(chartLayers.hazards)for(const place of new Set(record.hazards.map(h=>h.place))){
  const point=record.point(place);
  if(!point)continue;
  overlay.append(overlayElement('circle',{
   cx:point.x,cy:point.y,r:12,'data-chart-hazard':place,'vector-effect':'non-scaling-stroke'
  }));
 }
}
function mountWorldData(page,controls,separator){
 const map=page.querySelector('#map-layer'),select=page.querySelector('#atlas-region'),grid=window.AtlasMap?.grid;
 if(!map||!select||!grid||!separator)return;
 const overlay=overlayElement('svg',{
  class:'cartography-layer-overlay',viewBox:'0 0 '+grid.width+' '+grid.height,
  preserveAspectRatio:'none','aria-hidden':'true',focusable:'false'
 });
 map.querySelector('svg').after(overlay);
 const results=make('section','cartography-tools cartography-layer-results');
 results.setAttribute('aria-label',t('Regional passages and hazards','Travesías y peligros regionales'));
 separator.after(results);
 results.tabIndex=-1;
 const view=button(t('View map records','Ver registros del mapa'),()=>{
  results.focus({preventScroll:true});
  results.scrollIntoView({block:'start'});
 });
 let data,loading=false;
 function draw(){
  view.hidden=results.hidden=!chartLayers.passages&&!chartLayers.hazards;
  if(results.hidden){overlay.replaceChildren();return}
  if(!data){
   results.replaceChildren(make('p','cartography-status',t('Loading chart records…','Cargando registros del mapa…')));
   if(loading)return;
   loading=true;
   loadPlaces().then(value=>{
    data=value;loading=false;
    if(page.isConnected)draw();
   }).catch(()=>{
    loading=false;
    if(!page.isConnected||results.hidden)return;
    results.replaceChildren(make('p','',t('The chart records could not load.','No se pudieron cargar los registros del mapa.')),
     button(t('Retry','Reintentar'),draw));
   });
   return;
  }
  const record=chartRecord(data,select.value);
  paintChart(overlay,record);
  const section=(title,body)=>{
   const div=make('div','cartography-layer-section');div.append(make('h2','',title),body);return div;
  };
  const fragments=[];
  if(chartLayers.passages)fragments.push(section(t('Sea passages and routes','Travesías y rutas'),passageCards(data,record)));
  if(chartLayers.hazards)fragments.push(section(t('Hazards','Peligros'),hazardCards(record)));
  const legendText=[
   chartLayers.passages&&t('Dashed lines connect approximate chart positions.','Las líneas discontinuas conectan posiciones aproximadas.'),
   chartLayers.hazards&&t('Gold dots mark hazards with a chart position.','Los puntos dorados señalan peligros con posición cartográfica.')
  ].filter(Boolean).join(' ');
  results.replaceChildren(make('p','cartography-layer-legend',legendText),...fragments);
 }
 const append=(key,en,es)=>controls.append(check(t(en,es),chartLayers[key],value=>{chartLayers[key]=value;draw()}));
 append('passages','Sea passages','Travesías marítimas');
 append('hazards','Hazards','Peligros');
 controls.append(view);
 const detail=page.querySelector('#region-detail');
 const observer=new MutationObserver(draw);
 observer.observe(detail,{childList:true});
 const disposal=new MutationObserver(()=>{
  if(!page.isConnected){observer.disconnect();disposal.disconnect()}
 });
 disposal.observe(document.getElementById('content'),{childList:true});
 draw();
}
function mountWorld(page){
 const toolbar=page.querySelector('.atlas-map-toolbar'),picker=page.querySelector('.atlas-region-picker'),detail=page.querySelector('#region-detail');
 if(!toolbar||!picker||!detail||page.querySelector('.cartography-world'))return;
 const panel=make('section','cartography-tools cartography-world'),head=make('h2','',t('World chart tools','Herramientas del mapa mundial'));
 const controls=make('div','cartography-options');
 controls.append(check(t('Region labels','Nombres regionales'),true,v=>page.classList.toggle('cartography-hide-regions',!v)),check(t('Region markers','Marcadores regionales'),true,v=>page.classList.toggle('cartography-hide-markers',!v)));
 const list=make('div','cartography-charts');
 for(const chart of window.AtlasMap?.charts()||[]){
  if(!readable(chart.id))continue;
  const a=make('a','cartography-chart-link',chart.title+' ↗');a.href='#map/'+chart.id;list.append(a);
 }
 const intro=make('p','cartography-status',t('Detailed charts','Cartas detalladas'));
 panel.append(head,controls);if(list.childElementCount)panel.append(intro,list);picker.after(panel);
 mountWorldData(page,controls,page.querySelector('#map-hint'));
 // The inspector is regenerated when selecting a region. Observe its direct children, never the controls' own content.
 function addFinder(){
  const list=detail.querySelector('.map-region-list');
  if(!list||detail.querySelector('.cartography-region-search'))return;
  const rows=[...list.querySelectorAll('.map-place-row')];if(!rows.length)return;
  const label=make('label','cartography-search cartography-region-search'),input=document.createElement('input'),status=make('span','cartography-status');
  input.type='search';input.placeholder=t('Filter local places','Filtrar lugares locales');status.setAttribute('role','status');
  label.append(document.createTextNode(t('Find in this region','Buscar en esta región')),input,status);list.before(label);
  function filter(){const needle=fold(input.value.trim());let n=0;for(const row of rows){const a=row.querySelector('a');const yes=fold(a?.textContent).includes(needle);row.hidden=!yes;if(yes)n++}status.textContent=n+' / '+rows.length+' '+t('places','lugares')}
  input.addEventListener('input',filter);filter();
 }
 const observer=new MutationObserver(()=>{if(!detail.isConnected){observer.disconnect();return}addFinder()});observer.observe(detail,{childList:true});addFinder();
 // Dispose when leaving or rerendering the map.
 const content=document.getElementById('content');const disposal=new MutationObserver(()=>{if(!detail.isConnected){observer.disconnect();disposal.disconnect()}});disposal.observe(content,{childList:true});
}
function mount(){
 const page=document.querySelector('#content > .frontier-page');if(page)mountChart(page);
 const world=document.querySelector('#content > .atlas-map-page');if(world)mountWorld(world);
}
const content=document.getElementById('content');
if(content){new MutationObserver(mount).observe(content,{childList:true});mount()}
return {mount};
})();
