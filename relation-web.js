/* Nova: interactive connection diagram. No inferred relationships or new canon. */
window.AtlasWeb=(()=>{
'use strict';
const t=(en,es)=>Pack2.text(en,es);
const readable=id=>typeof byId!=='undefined'&&!!byId[id]&&Pack2.canRead(id);
const plain=s=>String(s??'').replace(/\[\[([^|\]]+)\|[^\]]+\]\]/g,'$1');
const fold=s=>plain(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const groupLabels={all:['All','Todas'],people:['People','Personajes y pueblos'],houses:['Houses','Casas'],powers:['Factions','Facciones'],places:['Places','Lugares'],other:['Lore & creatures','Historia y criaturas']};
const strong=e=>!!(e&&(e.facts?.length||e.related));
const eligible=(l,mode)=>[l.out,l.in].some(e=>e&&(strong(e)||(mode!=='records'&&e.region)||(mode==='all'&&e.mentions)));
function chain(from,to,mode,lookup,canRead,maxSteps=5){
 if(!canRead(from)||!canRead(to))return null;
 const seen=new Map([[from,null]]),queue=[{id:from,depth:0}];
 for(let i=0;i<queue.length;i++){
  const {id,depth}=queue[i];if(id===to)break;if(depth>=maxSteps)continue;
  for(const l of lookup(id)?.links||[]){
   if(seen.has(l.id)||!canRead(l.id)||!eligible(l,mode))continue;
   seen.set(l.id,{id,via:l});queue.push({id:l.id,depth:depth+1});
  }
 }
 if(!seen.has(to))return null;
 const out=[];for(let id=to;id;){const p=seen.get(id);out.unshift({id,via:p?.via||null});id=p?.id}
 return out;
}
function evidence(from,to,l,mode){
 const out=[];
 for(const [a,b,e] of [[from,to,l.out],[to,from,l.in]]){
  if(!e)continue;
  const terms=[...(e.facts||[]).map(plain)];
  if(e.related)terms.push(t('Related entry','Entrada relacionada'));
  if(mode!=='records'&&e.region)terms.push(t('Region reference','Referencia regional'));
  if(mode==='all'&&e.mentions)terms.push(t('Text mention','Mención textual'));
  if(terms.length)out.push(plain(byId[a].title)+' → '+plain(byId[b].title)+': '+terms.join(' · '));
 }
 return out;
}
const el=(tag,cls,text)=>{const x=document.createElement(tag);if(cls)x.className=cls;if(text!=null)x.textContent=text;return x};
const entryName=id=>plain(byId[id]?.title||id);
const button=(label,fn,cls='web-action')=>{const b=el('button',cls,label);b.type='button';b.addEventListener('click',fn);return b};
function portrait(id){
 const e=byId[id],a=articleImages(e).find(x=>x.kind!=='plate');
 if(!a)return el('span','web-portrait web-placeholder','✧');
 const im=el('img','web-portrait');im.src=a.thumb||a.src;im.alt='';im.width=48;im.height=48;im.loading='lazy';im.decoding='async';return im;
}
function entryLink(id){const a=el('a','web-entry-link',entryName(id)+' ↗');a.href='#entry/'+encodeURIComponent(id);return a}
function options(label,values){
 const l=el('label','web-field',label),select=el('select');for(const [value,name] of values){const o=el('option','',name);o.value=value;select.append(o)}l.append(select);return {l,select};
}
const slots=[[1,1],[2,1],[3,1],[1,2],[3,2],[1,3],[2,3],[3,3]];
function mount(){
 const anchor=document.getElementById('atlas-connections'),original=location.hash.split('/')[1];
 if(!anchor||!readable(original)||!window.AtlasRelations||document.getElementById('atlas-web'))return;
 const section=el('section','atlas-web');section.id='atlas-web';const panel=el('details','web-panel'),summary=el('summary','',t('Map of connections','Mapa de conexiones'));
 panel.append(summary);section.append(panel);anchor.after(section);
 let initialized=false,center=original,depthLimit=8;
 panel.addEventListener('toggle',()=>{if(panel.open&&!initialized){initialized=true;init()}});
 function init(){
  const intro=el('p','web-intro',t('Explore recorded references, not a family tree. Lines indicate Atlas connections; arrows in the evidence show which entry names the other.','Explora referencias registradas, no un árbol genealógico. Las líneas indican conexiones del Atlas; las flechas de la evidencia muestran qué entrada nombra a la otra.'));
  const fields=el('div','web-controls');
  const group=options(t('Show category','Mostrar categoría'),Object.entries(groupLabels).map(([k,v])=>[k,t(...v)]));
  const mode=options(t('Evidence','Evidencia'),[['records',t('Facts and related entries','Datos y entradas relacionadas')],['regions',t('Include regional references','Incluir referencias regionales')],['all',t('Include text mentions','Incluir menciones textuales')]]);
  const back=button(t('Return to original entry','Volver a la entrada original'),()=>{center=original;draw();solve()});
  fields.append(group.l,mode.l,back);
  const count=el('p','web-status');count.setAttribute('role','status');
  const graph=el('div','web-graph'),detail=el('div','web-evidence');
  const pathBox=el('section','web-path');pathBox.append(el('h3','',t('Follow a thread','Sigue un hilo')),el('p','web-intro',t('Find a chain of up to five recorded connections from the current centre. Category filters affect the diagram only.','Busca una cadena de hasta cinco conexiones registradas desde el centro actual. Los filtros de categoría solo afectan al diagrama.')));
  const queryLabel=el('label','web-field',t('Find destination','Buscar destino')),query=el('input');query.type='search';query.placeholder=t('Name or alias','Nombre o alias');queryLabel.append(query);
  const destination=options(t('Destination entry','Entrada de destino'),[['',t('Choose an entry','Elige una entrada')]]);
  const pathControls=el('div','web-controls');const run=button(t('Find connection','Buscar conexión'),solve);pathControls.append(queryLabel,destination.l,run);
  const pathResult=el('div','web-path-result');pathResult.setAttribute('aria-live','polite');pathBox.append(pathControls,pathResult);
  panel.append(intro,fields,count,graph,detail,pathBox);
  let requested=false;
  function populate(){
   const old=destination.select.value,needle=fold(query.value.trim());
   const matches=entries.filter(e=>e.id!==center&&readable(e.id)&&fold([e.title,...(e.aliases||[])].join(' ')).includes(needle)).sort((a,b)=>plain(a.title).localeCompare(plain(b.title)));
   destination.select.replaceChildren(new Option(t('Choose an entry','Elige una entrada'),''));
   for(const e of matches)destination.select.add(new Option(plain(e.title),e.id));
   if(matches.some(e=>e.id===old))destination.select.value=old;
  }
  function node(id,l,pos){
   const b=button('',()=>{if(!l)return;center=id;draw();solve();graph.querySelector('.web-hub')?.focus({preventScroll:true})},'web-node'+(l?'':' web-hub'));
   const groupKey=l?.group||'all';b.dataset.group=groupKey;
   b.style.gridColumn=String(pos[0]);b.style.gridRow=String(pos[1]);b.append(portrait(id),el('strong','',entryName(id)),el('small','',l?t(...(groupLabels[groupKey]||groupLabels.other)):t('Current centre','Centro actual')));
   if(!l)b.addEventListener('click',()=>window.AtlasExplore?.show(id));
   b.setAttribute('aria-label',entryName(id)+' — '+(l?t('Explore connections','Explorar conexiones'):t('Preview entry','Vista previa')));return b;
  }
  function draw(){
   if(!section.isConnected||!readable(center))return;
   const data=AtlasRelations.of(center),links=(data?.links||[]).filter(l=>readable(l.id)&&eligible(l,mode.select.value)&&(group.select.value==='all'||l.group===group.select.value));
   const shown=links.slice(0,depthLimit);
   count.textContent=t('Centre: ','Centro: ')+entryName(center)+' · '+shown.length+' / '+links.length+' '+t('connections','conexiones');
   back.disabled=center===original;graph.replaceChildren();detail.replaceChildren();
   const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg');svg.setAttribute('viewBox','0 0 300 300');svg.setAttribute('preserveAspectRatio','none');svg.setAttribute('aria-hidden','true');svg.classList.add('web-lines');
   shown.forEach((l,i)=>{const line=document.createElementNS(ns,'line'),[x,y]=slots[i];line.setAttribute('x1','150');line.setAttribute('y1','150');line.setAttribute('x2',String(x*100-50));line.setAttribute('y2',String(y*100-50));if(![l.out,l.in].some(strong))line.setAttribute('stroke-dasharray','5 5');svg.append(line)});
   graph.append(svg,node(center,null,[2,2]));
   shown.forEach((l,i)=>graph.append(node(l.id,l,slots[i])));
   detail.append(el('h3','',t('Evidence for displayed connections','Evidencia de las conexiones visibles')));
   if(!shown.length)detail.append(el('p','web-intro',t('No connections match these filters.','No hay conexiones que coincidan con estos filtros.')));
   for(const l of shown){
    const row=el('div','web-evidence-row');row.append(entryLink(l.id),button(t('Preview','Vista previa'),()=>window.AtlasExplore?.show(l.id)));
    for(const v of evidence(center,l.id,l,mode.select.value))row.append(el('p','',v));detail.append(row);
   }
   if(links.length>shown.length)detail.append(el('p','web-intro',t('Showing the eight highest-ranked connections. Use the full Connections list for the rest.','Se muestran las ocho conexiones de mayor relevancia. Consulta la lista completa de Conexiones para ver las demás.')));
   populate();
  }
  function solve(){
   if(!requested)return;
   pathResult.replaceChildren();
   const target=destination.select.value;
   if(!target||!readable(target)){pathResult.append(el('p','web-intro',t('Choose a destination.','Elige un destino.')));return}
   const result=chain(center,target,mode.select.value,id=>AtlasRelations.of(id),readable);
   if(!result){pathResult.append(el('p','web-intro',t('No chain found within five links with these evidence settings.','No se encontró una cadena de hasta cinco vínculos con esta configuración de evidencia.')));return}
   pathResult.append(el('p','web-status',(result.length-1)+' '+t('links','vínculos')));
   const list=el('ol','web-chain');
   result.forEach((r,i)=>{const li=el('li','web-chain-node');if(i)for(const s of evidence(result[i-1].id,r.id,r.via,mode.select.value))li.append(el('p','web-chain-evidence',s));li.append(entryLink(r.id));list.append(li)});pathResult.append(list);
  }
  run.addEventListener('click',()=>{requested=true;solve()});
  query.addEventListener('input',()=>{populate();solve()});
  destination.select.addEventListener('change',solve);
  group.select.addEventListener('change',draw);
  mode.select.addEventListener('change',()=>{draw();solve()});
  draw();AtlasRelations.ready.then(()=>{if(section.isConnected&&panel.open){draw();solve()}});
 }
}
const root=document.getElementById('content');
if(root){new MutationObserver(mount).observe(root,{childList:true});mount()}
return {mount,chain,eligible};
})();
