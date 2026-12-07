/* Nova: illustrated exploration. Uses the Atlas's existing entries and read-only relation engine. */
window.AtlasExplore=(()=>{
'use strict';
const t=(en,es)=>Pack2.text(en,es);
const groups={people:['People','Personajes y pueblos','♙'],houses:['Houses','Casas','♜'],powers:['Factions','Facciones','✦'],places:['Places','Lugares','⌖'],other:['Lore & creatures','Historia y criaturas','◇']};
const readable=id=>typeof byId!=='undefined'&&byId[id]&&Pack2.canRead(id);
const art=e=>articleImages(e).find(a=>a.kind!=='plate')||null;
const thumb=e=>{const a=art(e);return a?'<img src="'+esc(a.thumb||a.src)+'" alt="" width="96" height="96" loading="lazy" decoding="async">':'<span class="explore-placeholder" aria-hidden="true">✧</span>'};
const description=e=>String(e.summary||e.subtitle||'').trim();
function evidence(l){
 const bits=[];
 for(const [edge,reverse] of [[l.out,false],[l.in,true]]){
  if(!edge)continue;
  const suffix=reverse?t(' (incoming)',' (entrante)'):'';
  for(const f of edge.facts||[])bits.push(f+suffix);
  if(edge.related)bits.push(t('Related entry','Entrada relacionada')+suffix);
  if(edge.region)bits.push(t('Region reference','Referencia regional')+suffix);
  if(edge.mentions)bits.push(t('Text mention','Mención en el texto')+suffix);
 }
 return [...new Set(bits)].join(' · ');
}
function card(l){
 const e=byId[l.id];
 return '<article class="explore-card"><a class="explore-entry" href="#entry/'+esc(e.id)+'">'+thumb(e)+'<span><small>'+esc(categories[e.category]?.short||e.category)+'</small><strong>'+esc(e.title)+'</strong><span class="explore-evidence">'+esc(evidence(l))+'</span></span><span aria-hidden="true">↗</span></a><button type="button" class="explore-preview" data-atlas-preview="'+esc(e.id)+'" aria-label="'+esc(t('Preview','Vista previa')+' '+e.title)+'">'+t('Preview','Vista previa')+'</button></article>';
}
function mount(id){
 const anchor=document.querySelector('.article-related');
 if(!anchor||!readable(id)||!window.AtlasRelations)return;
 const old=document.getElementById('atlas-connections');
 if(old)old.remove();
 const section=document.createElement('section');section.id='atlas-connections';section.className='atlas-connections';
 anchor.before(section);
 let selected='all',limit=6,expand=false;
 function draw(){
  if(!section.isConnected||!readable(id))return;
  const data=AtlasRelations.of(id);if(!data)return;
  const links=data.links.filter(l=>readable(l.id));
  const visible=links.filter(l=>selected==='all'||l.group===selected);
  const active=document.activeElement?.dataset?.exploreGroup;
  section.innerHTML='<div class="explore-heading"><p class="eyebrow">'+t('FOLLOW THE THREADS','SIGUE LOS HILOS')+'</p><h2>'+t('Connections','Conexiones')+'</h2><p>'+t('Explore references already recorded in the Atlas. A mention is not necessarily an alliance or personal relationship.','Explora las referencias registradas en el Atlas. Una mención no implica necesariamente una alianza ni una relación personal.')+'</p></div>'+
   '<details class="explore-panel"'+(expand?' open':'')+'><summary>'+t('Explore connected entries','Explorar entradas conectadas')+' <span class="explore-count">'+links.length+'</span></summary><div class="explore-controls" aria-label="'+t('Filter connections','Filtrar conexiones')+'">'+[['all',t('All','Todas'),links.length],...Object.entries(groups).map(([key,g])=>[key,t(g[0],g[1]),links.filter(l=>l.group===key).length])].filter(x=>x[2]>0||x[0]==='all').map(([key,label,n])=>'<button type="button" data-explore-group="'+key+'" aria-pressed="'+(selected===key)+'">'+label+' <small>'+n+'</small></button>').join('')+'</div><div class="explore-grid">'+visible.slice(0,limit).map(card).join('')+'</div>'+
   (!visible.length?'<p class="explore-empty">'+t('No recorded connections in this group.','No hay conexiones registradas en este grupo.')+'</p>':'')+
   (visible.length>limit?'<button class="explore-more" type="button" data-explore-more>'+t('Show more connections','Mostrar más conexiones')+' ('+(visible.length-limit)+')</button>':'')+'</details>';
  const panel=section.querySelector('details');panel.addEventListener('toggle',()=>{expand=panel.open});
  if(active)section.querySelector('[data-explore-group="'+active+'"]')?.focus({preventScroll:true});
 }
 section.addEventListener('click',event=>{
  const group=event.target.closest('[data-explore-group]');
  if(group){selected=group.dataset.exploreGroup;limit=6;expand=true;draw()}
  if(event.target.closest('[data-explore-more]')){limit+=12;expand=true;draw()}
 });
 draw();
 AtlasRelations.ready.then(()=>{if(section.isConnected&&location.hash.split('/')[1]===id)draw()});
}
let preview,hoverTimer,hoverAnchor;
function makePreview(){
 if(preview)return preview;
 preview=document.createElement('dialog');preview.className='atlas-preview-dialog';preview.setAttribute('aria-labelledby','atlas-preview-title');document.body.append(preview);
 preview.addEventListener('click',ev=>{if(ev.target===preview){const b=preview.getBoundingClientRect();if(ev.clientX<b.left||ev.clientX>b.right||ev.clientY<b.top||ev.clientY>b.bottom)preview.close()}});
 preview.addEventListener('click',ev=>{if(ev.target.closest('a[href^="#entry/"]'))preview.close()});
 return preview;
}
function previewHTML(e){
 const a=art(e);
 return (a?'<img class="atlas-preview-art" src="'+esc(a.src||a.thumb)+'" alt="" width="'+Number(a.width||960)+'" height="'+Number(a.height||640)+'" decoding="async">':'')+'<div class="atlas-preview-copy"><p class="eyebrow">'+esc((categories[e.category]?.short||e.category)+' / '+e.region)+'</p><h2 id="atlas-preview-title">'+esc(e.title)+'</h2><p>'+esc(description(e))+'</p></div>';
}
function show(id){
 if(!readable(id))return;
 hideHover();
 const d=makePreview(),e=byId[id];
 d.innerHTML=previewHTML(e)+'<div class="atlas-preview-actions"><a class="button" href="#entry/'+esc(id)+'">'+t('Open entry','Abrir entrada')+' ↗</a><form method="dialog"><button type="submit">'+t('Close','Cerrar')+'</button></form></div>';
 if(!d.open)d.showModal();
}
let tooltip;
function hideHover(){clearTimeout(hoverTimer);hoverAnchor=null;if(tooltip)tooltip.remove();tooltip=null}
function hover(link){
 if(!matchMedia('(hover: hover) and (pointer: fine)').matches)return;
 const id=link.getAttribute('href')?.split('/')[1];if(!readable(id))return;
 hideHover();hoverAnchor=link;
 hoverTimer=setTimeout(()=>{
  if(hoverAnchor!==link||!link.isConnected||!readable(id))return;
  const el=document.createElement('aside');el.className='atlas-hover-preview';el.setAttribute('aria-hidden','true');el.innerHTML=previewHTML(byId[id]).replace('id="atlas-preview-title"','');document.body.append(el);tooltip=el;
  const r=link.getBoundingClientRect(),b=el.getBoundingClientRect(),x=Math.max(10,Math.min(r.left,innerWidth-b.width-10)),y=r.bottom+b.height+12<innerHeight?r.bottom+8:Math.max(10,r.top-b.height-8);
  el.style.left=x+'px';el.style.top=y+'px';
 },420);
}
document.addEventListener('click',ev=>{const b=ev.target.closest('[data-atlas-preview]');if(b)show(b.dataset.atlasPreview)});
document.addEventListener('pointerover',ev=>{const a=ev.target.closest('.article-prose a.wiki-link,.related-links a.related-link');if(a&&a!==hoverAnchor)hover(a)});
document.addEventListener('pointerout',ev=>{if(hoverAnchor&&!hoverAnchor.contains(ev.relatedTarget))hideHover()});
document.addEventListener('scroll',hideHover,{passive:true,capture:true});
window.addEventListener('hashchange',()=>{hideHover();if(preview?.open)preview.close()});
window.addEventListener('resize',hideHover);
return {mount,show};
})();
