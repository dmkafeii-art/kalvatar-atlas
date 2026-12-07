/* Nova: dated archive. No dates inferred by this view; existing chronology remains intact. */
window.AtlasChronicle=(()=>{
'use strict';
const t=(en,es)=>Pack2.text(en,es);
const normalize=v=>String(v||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const allowed=e=>e.entries?.some(id=>byId[id]&&Pack2.canRead(id));
function mount(){
 const list=document.querySelector('.atlas-timeline');
 if(!list||!window.AtlasTimeline)return;
 const data=AtlasTimeline.events().filter(allowed);
 const wrap=document.createElement('section');wrap.className='dated-archive';wrap.id='dated-archive';
 list.after(wrap);
 wrap.innerHTML='<header class="archive-heading"><p class="eyebrow">'+t('THE CHRONICLE INDEX','ÍNDICE DE LA CRÓNICA')+'</p><h2>'+t('Through the ages','A través de las eras')+'</h2><p>'+t('Search the dated records of the Atlas. The original chronicle above also preserves myths and undated stories.','Consulta los registros fechados del Atlas. La crónica original conserva también los mitos y los relatos sin fecha.')+'</p></header>'+
 '<div class="chronicle-tools"><label>'+t('Find an event','Buscar un acontecimiento')+'<input type="search" class="chronicle-search" placeholder="'+t('Name, year or keyword','Nombre, año o palabra clave')+'"></label><label>'+t('Period','Período')+'<select class="chronicle-period"><option value="all">'+t('All dates','Todas las fechas')+'</option><option value="before">'+t('Before 1 EC','Antes de 1 EC')+'</option><option value="past">'+t('1 EC to the present','De 1 EC al presente')+'</option><option value="future">'+t('After the present','Después del presente')+'</option></select></label><label>'+t('Record type','Tipo de registro')+'<select class="chronicle-type"><option value="all">'+t('All records','Todos los registros')+'</option><option value="timeline">'+t('Chronicle','Crónica')+'</option><option value="fact">'+t('Entry facts','Datos de entradas')+'</option></select></label></div><div class="chronicle-status" role="status"></div><ol class="chronicle-events"></ol><button type="button" class="chronicle-more">'+t('Show more records','Mostrar más registros')+'</button>';
 const jump=document.createElement('button');jump.type='button';jump.className='chronicle-jump button';jump.textContent=t('Explore the dated archive ↓','Explorar el archivo de fechas ↓');list.before(jump);jump.addEventListener('click',()=>{wrap.scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});wrap.querySelector('.chronicle-search')?.focus({preventScroll:true})});
 let limit=18;
 const q=wrap.querySelector('.chronicle-search'),period=wrap.querySelector('.chronicle-period'),type=wrap.querySelector('.chronicle-type'),results=wrap.querySelector('.chronicle-events'),more=wrap.querySelector('.chronicle-more');
 function matchesPeriod(e){return period.value==='all'||(period.value==='future'?e.future:period.value==='before'?e.year<1||(e.year===1&&e.before):!e.future&&e.year>=1&&!(e.year===1&&e.before))}
 function render(){
  const needle=normalize(q.value.trim());
  const matches=data.filter(e=>allowed(e)&&matchesPeriod(e)&&(type.value==='all'||e.source===type.value)&&(!needle||normalize([e.date,e.title,e.label,e.text,...e.entries.filter(id=>byId[id]&&Pack2.canRead(id)).map(id=>byId[id].title)].join(' ')).includes(needle)));
  wrap.querySelector('.chronicle-status').textContent=matches.length+' '+t('records found','registros encontrados');
  results.innerHTML=matches.slice(0,limit).map(e=>{
   const entries=e.entries.filter(id=>byId[id]&&Pack2.canRead(id));
   const marks=[e.approx?t('Approximate','Aproximado'):'',e.future?t('Future date','Fecha futura'):''].filter(Boolean);
   return '<li><div class="chronicle-date"><strong>'+esc(e.date)+'</strong><span>'+t(e.source==='fact'?'Entry fact':'Chronicle',e.source==='fact'?'Dato de entrada':'Crónica')+'</span>'+marks.map(x=>'<small>'+esc(x)+'</small>').join('')+'</div><div class="chronicle-event-copy"><h3>'+esc(e.title)+'</h3>'+(e.label?'<p class="chronicle-fact">'+esc(e.label)+'</p>':'')+(e.text?'<p>'+esc(e.text)+'</p>':'')+'<div class="timeline-links">'+entries.map(id=>'<a href="#entry/'+esc(id)+'">'+esc(byId[id].title)+' ↗</a>').join('')+'</div></div></li>';
  }).join('');
  if(!matches.length)results.innerHTML='<li class="chronicle-empty">'+t('No dated records match these filters.','No hay registros fechados que coincidan con estos filtros.')+'</li>';
  more.hidden=matches.length<=limit;
 }
 for(const control of [q,period,type])control.addEventListener(control===q?'input':'change',()=>{limit=18;render()});
 more.addEventListener('click',()=>{limit+=18;render()});
 render();
}
return {mount};
})();
