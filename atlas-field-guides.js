/* Nova: player-facing illustrated field guides. Read-only views of published Atlas records. */
window.AtlasFieldGuides=(()=>{
'use strict';
const t=(en,es)=>Pack2.text(en,es),fold=s=>String(s??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const plain=s=>String(s??'').replace(/\[\[([^|\]]+)\|[^\]]+\]\]/g,'$1');
const clean=s=>esc(plain(s)), readable=id=>!!byId[id]&&Pack2.canRead(id);
const fact=(e,labels)=>plain((e.facts||[]).find(([k])=>labels.includes(k))?.[1]||'');
const field=(b,k)=>String([...(b.top||[]),...(b.mid||[]),...(b.fields||[])].find(x=>x[0]===k)?.[1]||'');
const cr=b=>{const x=field(b,'Challenge').match(/^\s*(\d+)(?:\/(\d+))?(?=\s|$)/);return x&&Number(x[2]||1)>0?{label:x[0].trim(),value:Number(x[1])/Number(x[2]||1)}:null};
const size=b=>String(b.meta||'').match(/^(Tiny|Small|Medium|Large|Huge|Gargantuan)\b/)?.[1]||'';
const sizes={Tiny:['Tiny','Diminuto'],Small:['Small','Pequeño'],Medium:['Medium','Mediano'],Large:['Large','Grande'],Huge:['Huge','Enorme'],Gargantuan:['Gargantuan','Gargantuesco']};
const sizeLabel=s=>sizes[s]?t(...sizes[s]):t('Not recorded','Sin registrar');
const art=e=>articleImages(e).find(x=>x.kind!=='plate');
const thumb=(e)=>{const a=art(e);return a?.thumb?'<img src="'+esc(a.thumb)+'" alt="" width="160" height="120" loading="lazy" decoding="async">':'<span class="fg-art-fallback" aria-hidden="true">✧</span>'};
const entryLink=e=>'<a href="#entry/'+esc(e.id)+'">'+clean(e.title)+'</a>';
const missing=()=>t('Not recorded','Sin registrar');
const houseFields=[
 ['rank','Rank','Rango',['Rank','Rango']],
 ['head','Head','Cabeza',['Head','Cabeza']],
 ['heir','Heir','Heredero',['Heir','Heredero']],
 ['seat','Seat / holdings','Sede / dominios',['Seat','Dominion','Holding','Sede','Dominios','Dominio','Posesiones','Posesión']],
 ['motto','Motto','Lema',['Motto','Lema']],
 ['sigil','Heraldry','Heráldica',['Sigil','Emblema']],
 ['income','Income','Ingresos',['Income','Ingresos']],
 ['muster','Full muster','Leva completa',['Full muster','Leva completa']],
 ['warships','Warships','Buques de guerra',['Warships','Buques de guerra']],
 ['allies','Allies','Aliados',['Allies','Aliados']],
 ['rivals','Rivals','Rivales',['Rivals','Rivales']]];
const creatureFields=[
 ['size','Size','Tamaño',r=>sizeLabel(size(r.block))],
 ['cr','Challenge rating','Valor de desafío',r=>cr(r.block)?.label||missing()],
 ['ac','Armor Class','Clase de armadura',r=>field(r.block,'Armor Class')],
 ['hp','Hit Points','Puntos de golpe',r=>field(r.block,'Hit Points')],
 ['speed','Speed','Velocidad',r=>field(r.block,'Speed')],
 ['habitat','Found in','Dónde se encuentra',r=>fact(r.entry,['Found in','Dónde se encuentra','Habitat','Hábitat'])]];
function creatureRows(list,blocks,allowed){return list.filter(e=>e.category==='creature'&&allowed(e.id)).flatMap(e=>{const a=Array.isArray(blocks[e.id])?blocks[e.id].filter(b=>b.kind!=='ship'):[];return a.length?a.map((block,i)=>({key:e.id+':'+i,entry:e,block})): [{key:e.id+':none',entry:e,block:{}}]})}
const states={creature:{q:'',region:'',size:'',cr:'',selected:new Set()},houses:{q:'',region:'',rank:'',selected:new Set()}};
let blocksPromise;
const load=()=>blocksPromise??=fetch('statblocks.json?v=7').then(r=>{if(!r.ok)throw Error('Stat blocks');return r.json()}).catch(e=>{blocksPromise=null;throw e});
function shell(kind){
 const creature=kind==='creature',title=creature?t('Bestiary field guide','Guía de campo del bestiario'):t('Ledger of noble houses','Registro de casas nobles');
 setNavigation(kind);document.title=title+' | Kalvatar';
 document.querySelector('#breadcrumb').innerHTML='<a href="#">'+t('The world','El mundo')+'</a><span>/</span><a href="#category/'+kind+'">'+t(creature?'Beasts & companions':'Noble houses',creature?'Bestias y compañeros':'Casas nobles')+'</a><span>/</span>'+esc(title);
 document.querySelector('#content').innerHTML='<div class="content-wrap fg-page"><div class="page-intro"><p class="eyebrow">'+t('THE ILLUSTRATED ATLAS / FIELD REFERENCE','EL ATLAS ILUSTRADO / CONSULTA DE CAMPO')+'</p><h1 class="atlas-cartela">'+esc(title)+'</h1><p>'+t(creature?'Find, filter and compare creatures using the published 2024 stat blocks and habitat records.':'Compare the documented holdings, rulers and political ties of the houses. Nothing is inferred from surnames.',creature?'Busca, filtra y compara criaturas mediante sus stat blocks de 2024 y hábitats publicados.':'Compara dominios, gobernantes y vínculos políticos documentados. No se deduce parentesco a partir de apellidos.')+'</p></div><div class="fg-nav"><a class="button cream" href="#category/'+kind+'">‹ '+t('Article catalogue','Catálogo de entradas')+'</a><a class="button cream" href="'+(creature?'#adventurers/encounters':'#entry/noble-houses')+'">'+t(creature?'Encounter generator':'About the noble houses',creature?'Generador de encuentros':'Sobre las casas nobles')+' ↗</a></div><div id="fg-body"><p role="status">'+t('Loading records…','Cargando registros…')+'</p></div></div>';
 return document.querySelector('#fg-body');
}
function render(kind){
 const host=shell(kind);
 if(kind==='houses'){draw(host,kind,entries.filter(e=>e.category==='houses'&&readable(e.id)).map(entry=>({key:entry.id,entry})));return}
 load().then(b=>{if(host.isConnected&&location.hash==='#bestiary')draw(host,kind,creatureRows(entries,b,readable))}).catch(()=>{if(host.isConnected)host.innerHTML='<p>'+t('Stat blocks could not load. Open the catalogue or reload the page.','No se pudieron cargar los stat blocks. Abre el catálogo o recarga la página.')+'</p><a href="#category/creature">'+t('Open catalogue','Abrir catálogo')+'</a>'});
}
function draw(host,kind,rows){
 const state=states[kind],creature=kind==='creature', fields=creature?creatureFields.map(([id,en,es,get])=>({id,label:t(en,es),get})):houseFields.map(([id,en,es,labels])=>({id,label:t(en,es),get:r=>fact(r.entry,labels)}));
 const select=(id,label,opts)=>'<label>'+label+'<select data-fg-filter="'+id+'"><option value="">'+t('All','Todos')+'</option>'+opts.map(([v,n])=>'<option value="'+esc(v)+'"'+(state[id]===v?' selected':'')+'>'+clean(n)+'</option>').join('')+'</select></label>';
 const unique=a=>[...new Set(a.filter(Boolean))].sort((a,b)=>a.localeCompare(b)).map(x=>[x,x]);
 const reg=unique(rows.map(r=>r.entry.region));
 const extra=creature?select('size',t('Size','Tamaño'),Object.keys(sizes).map(s=>[s,sizeLabel(s)]))+select('cr','CR',[['0','0'],['low','⅛–1'],['mid','2–5'],['high','6+'],['unknown',t('Not recorded','Sin registrar')]]):select('rank',t('Rank','Rango'),unique(rows.map(r=>fact(r.entry,['Rank','Rango']))));
 host.innerHTML='<div class="fg-filters"><label>'+t('Search','Buscar')+'<input type="search" data-fg-filter="q" placeholder="'+t('Name or keyword','Nombre o palabra clave')+'" value="'+esc(state.q)+'"></label>'+select('region',t('Region','Región'),reg)+extra+'<button type="button" class="button cream" data-fg-reset>'+t('Reset','Restablecer')+'</button></div><p class="fg-status" role="status"></p><section class="fg-comparison" hidden></section><div class="fg-grid"></div><p class="fg-foot">'+t('Select up to three records to compare. Missing values remain unknown. Original stat block text is in English.','Selecciona hasta tres registros para comparar. Los valores faltantes quedan sin registrar. El texto original de los stat blocks está en inglés.')+'</p>';
 const grid=host.querySelector('.fg-grid'),comparison=host.querySelector('.fg-comparison'),status=host.querySelector('.fg-status');
 state.selected=new Set([...state.selected].filter(k=>rows.some(r=>r.key===k)).slice(0,3));
 function filtered(){return rows.filter(r=>{
  const e=r.entry,v=creature?cr(r.block)?.value:null;
  if(state.region&&e.region!==state.region)return false;
  if(creature&&state.size&&size(r.block)!==state.size)return false;
  if(creature&&state.cr){const match=state.cr==='unknown'?v==null:state.cr==='0'?v===0:state.cr==='low'?v>0&&v<=1:state.cr==='mid'?v>1&&v<=5:v>5;if(!match)return false}
  if(!creature&&state.rank&&fact(e,['Rank','Rango'])!==state.rank)return false;
  return !state.q||fold([e.title,r.block?.name,e.region,e.summary,...(e.facts||[]).flat()].join(' ')).includes(fold(state.q.trim()));
 })};
 function refresh(){
  const shown=filtered(),picked=rows.filter(r=>state.selected.has(r.key));
  status.textContent=shown.length+' / '+rows.length+' '+t('records','registros')+' · '+picked.length+'/3 '+t('selected','seleccionados');
  comparison.hidden=!picked.length;
  comparison.innerHTML=picked.length?'<header><h2>'+t('Compare records','Comparar registros')+'</h2><button type="button" class="adv-copy" data-fg-clear>'+t('Clear selection','Limpiar selección')+'</button></header><div class="fg-table"><table><thead><tr><th>'+t('Field','Dato')+'</th>'+picked.map(r=>'<th>'+entryLink(r.entry)+(creature&&r.block.name?'<small>'+clean(r.block.name)+'</small>':'')+'</th>').join('')+'</tr></thead><tbody>'+fields.map(f=>'<tr><th scope="row">'+f.label+'</th>'+picked.map(r=>'<td>'+clean(f.get(r)||missing())+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>':'';
  grid.innerHTML=shown.length?shown.map(r=>{const e=r.entry,b=r.block,meta=creature?[sizeLabel(size(b)),cr(b)?'CR '+cr(b).label:'']: [fact(e,['Rank','Rango']),e.region];return '<article class="fg-card"><a class="fg-entry" href="#entry/'+esc(e.id)+'">'+thumb(e)+'<div><small>'+clean(meta.filter(Boolean).join(' · '))+'</small><h3>'+clean(e.title)+'</h3>'+(creature&&b.name&&b.name!==e.title?'<small>'+clean(b.name)+'</small>':'')+'<p>'+clean(creature?fact(e,['Found in','Dónde se encuentra','Habitat','Hábitat'])||e.region:fact(e,['Motto','Lema'])||e.summary)+'</p></div></a><div class="fg-card-actions"><button type="button" class="adv-copy" data-fg-compare="'+esc(r.key)+'" aria-pressed="'+state.selected.has(r.key)+'"'+(!state.selected.has(r.key)&&state.selected.size>=3?' disabled':'')+'>'+ (state.selected.has(r.key)?t('Selected ✓','Seleccionado ✓'):t('Compare','Comparar'))+'</button>'+(creature&&b.name?'<button type="button" class="adv-copy" data-fg-block="'+esc(r.key)+'">'+t('Stat block','Stat block')+'</button>':'')+'</div></article>'}).join(''):'<p>'+t('No records match these filters.','Ningún registro coincide con estos filtros.')+'</p>';
 }
 host.addEventListener('input',e=>{const k=e.target.dataset.fgFilter;if(!k||k!=='q')return;state[k]=e.target.value;refresh()});
 host.addEventListener('change',e=>{const k=e.target.dataset.fgFilter;if(!k||k==='q')return;state[k]=e.target.value;refresh()});
 host.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;
  if(b.hasAttribute('data-fg-reset')){for(const k of ['q','region','size','cr','rank'])state[k]='';host.querySelectorAll('[data-fg-filter]').forEach(el=>el.value='');refresh();return}
  if(b.hasAttribute('data-fg-clear')){state.selected.clear();refresh();return}
  if(b.dataset.fgCompare){const key=b.dataset.fgCompare;if(state.selected.has(key))state.selected.delete(key);else if(state.selected.size<3)state.selected.add(key);refresh();[...host.querySelectorAll('[data-fg-compare]')].find(x=>x.dataset.fgCompare===key)?.focus({preventScroll:true});return}
  if(b.dataset.fgBlock){const r=rows.find(x=>x.key===b.dataset.fgBlock);if(r&&readable(r.entry.id)&&r.block.name)window.KalvatarStatblocks?.show([r.block],b)}
 });
 refresh();
}
const miniCards=[
 ['#atlas','goldwind','Chart the islands','Cartografía las islas','Maps and regional exploration','Mapas y exploración regional'],
 ['#house-ledger','johann-faust','Noble houses','Casas nobles','Holdings, rulers and alliances','Dominios, gobernantes y alianzas'],
 ['#bestiary','lampet','Bestiary','Bestiario','Creatures and stat blocks','Criaturas y stat blocks'],
 ['#adventurers','reckoners-hall','Adventurer’s desk','Mesa del aventurero','Generators, trade and table tools','Generadores, comercio y herramientas de mesa']];
function mini(row){const [href,id,en,es,desc,descEs]=row,e=byId[id];return '<a class="fg-mini" href="'+href+'">'+(e&&readable(id)?thumb(e):'<span class="fg-art-fallback" aria-hidden="true">✧</span>')+'<span><strong>'+t(en,es)+'</strong><small>'+t(desc,descEs)+'</small></span><span aria-hidden="true">↗</span></a>'}
function mount(view,parts){
 if(view==='category'&&['houses','creature'].includes(parts[1])){
  const target=document.querySelector('.directory-heading');if(!target||document.querySelector('.fg-category-link'))return;
  target.insertAdjacentHTML('afterend','<div class="fg-category-link">'+mini(miniCards[parts[1]==='houses'?1:2])+'</div>');
 }else if(!view){
  const target=document.querySelector('.home-wrap .stats-strip');if(!target||document.querySelector('.fg-home'))return;
  target.insertAdjacentHTML('afterend','<section class="fg-home"><h2>'+t('Explore the living world','Explora el mundo vivo')+'</h2><div class="fg-mini-grid">'+miniCards.map(mini).join('')+'</div></section>');
 }
}
return {render,mount,creatureRows,cr,size,fact};
})();