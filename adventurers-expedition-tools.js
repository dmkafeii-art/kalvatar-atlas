/* Nova: procedural exploration maps and local party records. No generated material is canon. */
'use strict';
window.KalvatarExpeditionTools=(()=>{
 const tools=[
 ['expeditions','#adventurers/expeditions','Expeditions','Expediciones'],
 ['eight-doors','#adventurers/eight-doors','The Eight Doors','Las Ocho Puertas'],
 ['dungeon','#adventurers/dungeon','Dungeon mapper','Generador de mazmorras'],
 ['party','#adventurers/party','Party ledger','Registro del grupo']];
 const P=(en,es)=>[en,es],themes={
 ruins:{label:P('Island ruins','Ruinas insulares'),rooms:[
 [P('Collapsed entrance','Entrada derrumbada'),P('Broken masonry partially blocks the way. A narrow gap remains.','La mampostería caída bloquea parte del paso. Queda una abertura estrecha.')],
 [P('Flooded court','Patio inundado'),P('Standing water hides the uneven floor.','El agua estancada oculta el suelo irregular.')],
 [P('Abandoned archive','Archivo abandonado'),P('Damaged shelves and fragments of old records remain.','Quedan estantes dañados y fragmentos de antiguos registros.')],
 [P('Pillared chamber','Cámara de columnas'),P('Cracks run along the columns; sounds carry strangely.','Las columnas están agrietadas; el sonido se propaga de forma extraña.')],
 [P('Sealed alcove','Alcoba sellada'),P('An old closure bears marks of a previous attempt to open it.','Un antiguo cierre muestra huellas de un intento anterior de abrirlo.')],
 [P('Overgrown hall','Sala invadida por vegetación'),P('Roots have displaced several stones.','Las raíces han desplazado varias piedras.')]]},
 caves:{label:P('Sea caves','Cuevas marinas'),rooms:[
 [P('Tidal entrance','Entrada de marea'),P('Wet stone and tide marks warn of changing water levels.','La piedra mojada y las marcas de marea advierten de cambios en el nivel del agua.')],
 [P('Echo chamber','Cámara de ecos'),P('Distant splashes make it hard to judge direction.','Los chapoteos lejanos dificultan orientarse.')],
 [P('Narrow fissure','Grieta estrecha'),P('Bulky equipment may need to be carried through separately.','Quizá haya que pasar el equipo voluminoso por separado.')],
 [P('Underground pool','Poza subterránea'),P('A still pool conceals its depth.','Una poza tranquila oculta su profundidad.')],
 [P('Sheltered ledge','Cornisa resguardada'),P('Dry ground offers a place to rest above the water.','El terreno seco ofrece un lugar de descanso sobre el agua.')],
 [P('Stone gallery','Galería de piedra'),P('Loose rock litters the passage.','Las piedras sueltas cubren el paso.')]]},
 fort:{label:P('Abandoned coastal fort','Fuerte costero abandonado'),rooms:[
 [P('Gatehouse','Cuerpo de guardia'),P('The outer barrier is damaged, but the passage is open.','La barrera exterior está dañada, pero el paso está abierto.')],
 [P('Watch room','Sala de vigilancia'),P('An old lookout gives a view of the approaches.','Un antiguo puesto de vigilancia permite observar los accesos.')],
 [P('Storehouse','Almacén'),P('Empty crates and broken shelving obstruct movement.','Cajas vacías y estanterías rotas dificultan el paso.')],
 [P('Barracks','Barracones'),P('Personal objects suggest a hurried departure.','Los objetos personales sugieren una partida apresurada.')],
 [P('Cistern','Cisterna'),P('Water has collected beneath an old inspection cover.','Se ha acumulado agua bajo una antigua tapa de inspección.')],
 [P('Command room','Sala de mando'),P('A weathered table holds the remains of old charts.','Una mesa desgastada conserva restos de antiguas cartas.')]]},
 wreck:{label:P('Beached shipwreck','Naufragio encallado'),rooms:[
 [P('Broken hull entrance','Abertura del casco'),P('A break in the hull allows access from the shore.','Una abertura del casco permite acceder desde la costa.')],
 [P('Cargo hold','Bodega'),P('Shifted cargo and debris block part of the compartment.','La carga desplazada y los restos bloquean parte del compartimento.')],
 [P('Crew quarters','Alojamiento de la tripulación'),P('Salt-stained belongings lie scattered about.','Pertenencias manchadas de sal yacen dispersas.')],
 [P('Captain’s cabin','Camarote del capitán'),P('The furniture has slid against one wall.','Los muebles se han desplazado contra una pared.')],
 [P('Bilge','Sentina'),P('Stagnant water and narrow footing complicate the search.','El agua estancada y el poco espacio dificultan la búsqueda.')],
 [P('Galley','Cocina'),P('Broken utensils and old provisions are scattered around.','Utensilios rotos y provisiones antiguas están dispersos.')]]}};
 const features=[
 P('A discarded personal object offers a clue about the last visitor.','Un objeto personal abandonado ofrece una pista sobre el último visitante.'),
 P('A fresh disturbance suggests someone has passed through recently.','Una alteración reciente sugiere que alguien ha pasado por aquí.'),
 P('A useful item is visible but difficult to reach.','Hay un objeto útil a la vista, pero es difícil alcanzarlo.'),
 P('An unexpected sound comes from the next space.','Un sonido inesperado llega desde el siguiente espacio.'),
 P('There is a relatively safe place to catch one’s breath.','Hay un lugar relativamente seguro para recuperar el aliento.'),
 P('A damaged object may be repaired or salvaged.','Un objeto dañado podría repararse o recuperarse.'),
 P('The way forward is awkward rather than dangerous.','El paso siguiente es incómodo, más que peligroso.'),
 P('There is nothing of obvious value here.','No hay nada de valor evidente aquí.')];
 const objectives=[P('Recover a missing manifest','Recuperar un manifiesto perdido'),P('Locate a missing expedition’s evidence','Localizar indicios de una expedición desaparecida'),P('Survey a safe route through the site','Reconocer una ruta segura por el lugar'),P('Retrieve an object requested by a client','Recuperar un objeto solicitado por un cliente')];
 const cap=(v,min,max,def=min)=>{const n=Number(v);return Number.isFinite(n)?Math.min(max,Math.max(min,Math.trunc(n))):def};
 const pick=(a,r)=>a[Math.floor(r()*a.length)];
 function rng(seed){let x=2166136261;for(const c of String(seed)){x^=c.charCodeAt(0);x=Math.imul(x,16777619)}return()=>{x+=0x6d2b79f5;let n=x;n=Math.imul(n^n>>>15,n|1);n^=n+Math.imul(n^n>>>7,n|61);return((n^n>>>14)>>>0)/4294967296}}
 function generate(theme,count,seed){
  theme=Object.hasOwn(themes,theme)?theme:'ruins';count=cap(count,4,16,8);seed=String(seed).slice(0,80);
  const r=rng(seed+'|'+theme+'|'+count),rooms=[{id:1,x:0,y:0}],edges=[],occupied=new Set(['0,0']),key=(x,y)=>x+','+y;
  const dirs=[[1,0],[-1,0],[0,1],[0,-1]];
  while(rooms.length<count){
   const candidates=rooms.flatMap(a=>dirs.map(([dx,dy])=>({from:a.id,x:a.x+dx,y:a.y+dy})).filter(p=>!occupied.has(key(p.x,p.y))&&Math.abs(p.x)<=4&&Math.abs(p.y)<=4));
   const next=pick(candidates,r),id=rooms.length+1;rooms.push({id,x:next.x,y:next.y});occupied.add(key(next.x,next.y));edges.push([next.from,id]);
  }
  for(const a of rooms)for(const b of rooms)if(a.id<b.id&&Math.abs(a.x-b.x)+Math.abs(a.y-b.y)===1&&!edges.some(e=>e[0]===a.id&&e[1]===b.id)&&r()<.22)edges.push([a.id,b.id]);
  const dist={1:0},queue=[1];for(let i=0;i<queue.length;i++)for(const edge of edges){const n=edge[0]===queue[i]?edge[1]:edge[1]===queue[i]?edge[0]:0;if(n&&dist[n]===undefined){dist[n]=dist[queue[i]]+1;queue.push(n)}}
  const target=rooms.reduce((a,b)=>dist[b.id]>dist[a.id]?b:a).id;
  const deck=themes[theme].rooms.slice(1);
  for(const a of rooms){const type=a.id===1?themes[theme].rooms[0]:pick(deck,r);a.title=type[0];a.description=type[1];a.feature=pick(features,r)}
  return {theme,count,seed,rooms,edges,target,objective:pick(objectives,r)};
 }
 const DKEY='kalvatar-dungeon-map-v1',PKEY='kalvatar-party-ledger-v1';
 const get=(key)=>{try{return JSON.parse(localStorage.getItem(key)||'null')}catch{return null}};
 const put=(key,v)=>{try{localStorage.setItem(key,JSON.stringify(v));return true}catch{return false}};
 const newSeed=()=>Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,7);
 let ds=null,ps=null;
 function mapState(){if(ds)return ds;const v=get(DKEY)||{},theme=Object.hasOwn(themes,v.theme)?v.theme:'ruins',count=cap(v.count??8,4,16,8),seed=typeof v.seed==='string'&&v.seed.trim()?v.seed.slice(0,80):newSeed();const map=generate(theme,count,seed);return ds={theme,count,seed,map,selected:1,reveal:!!v.reveal}}
 function mapSvg(m,reveal,selected){
  const minX=Math.min(...m.rooms.map(a=>a.x)),minY=Math.min(...m.rooms.map(a=>a.y)),maxX=Math.max(...m.rooms.map(a=>a.x)),maxY=Math.max(...m.rooms.map(a=>a.y));
  const pos=a=>[24+(a.x-minX)*82,24+(a.y-minY)*82],w=(maxX-minX)*82+108,h=(maxY-minY)*82+108;
  const coords=new Map(m.rooms.map(a=>[a.id,pos(a)]));
  const lines=m.edges.map(([a,b])=>{const [x,y]=coords.get(a),[u,v]=coords.get(b);return '<path d="M'+(x+30)+' '+(y+30)+'L'+(u+30)+' '+(v+30)+'" stroke="#95836b" stroke-width="15" stroke-linecap="round"/><path d="M'+(x+30)+' '+(y+30)+'L'+(u+30)+' '+(v+30)+'" stroke="#e7dcc2" stroke-width="10"/>'}).join('');
  const nodes=m.rooms.map(a=>{const [x,y]=coords.get(a.id),active=a.id===selected,special=a.id===1||reveal&&a.id===m.target;return '<g><rect x="'+x+'" y="'+y+'" width="60" height="60" rx="'+(m.theme==='caves'?13:2)+'" fill="'+(active?'#c8d7ca':special?'#d4c19a':'#f5edd9')+'" stroke="'+(active?'#365b54':'#73664e')+'" stroke-width="'+(active?3:1.5)+'"/><text x="'+(x+30)+'" y="'+(y+35)+'" text-anchor="middle" font-family="Georgia,serif" font-size="19" fill="#233933">'+a.id+'</text></g>'}).join('');
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+w+' '+h+'" role="img" class="exp-map-svg"><title>Dungeon map / Mapa de mazmorra</title><rect width="100%" height="100%" fill="#eee4cc"/>'+lines+nodes+'</svg>';
 }
 function renderDungeon(api){
  const {h,t,frame,sel}=api,s=mapState(),l=p=>t(p[0],p[1]),root=()=>document.querySelector('#exp-dungeon');
  const opt=Object.entries(themes).map(([id,v])=>[id,l(v.label)]);
  frame('dungeon','<div id="exp-dungeon" class="exp-tools"><p class="adv-lead">'+t('Sketch a connected site for an expedition. All locations are procedural suggestions, not mapped canon.','Traza un lugar conectado para una expedición. Todas las ubicaciones son sugerencias procedurales, no mapas del canon.')+'</p><section class="adv-panel adv-shop"><form id="exp-map-form"><div class="adv-controls"><label class="pack-label">'+t('Site type','Tipo de lugar')+sel('exp-theme',opt,s.theme)+'</label><label class="pack-label">'+t('Rooms','Salas')+'<input id="exp-count" type="number" min="4" max="16" value="'+s.count+'" required></label><label class="pack-label">'+t('Map seed','Semilla del mapa')+'<input id="exp-seed" maxlength="80" value="'+h(s.seed)+'"></label></div><div class="pack-actions"><button class="button" type="submit">'+t('Generate from seed','Generar desde semilla')+' ✦</button><button class="button cream" type="button" data-new>'+t('New random map','Nuevo mapa aleatorio')+'</button><button class="button cream" type="button" data-download>'+t('Download SVG','Descargar SVG')+'</button></div></form><label class="adv-check"><input type="checkbox" data-reveal '+(s.reveal?'checked':'')+'> '+t('Show DM objective and room notes','Mostrar objetivo y notas del Máster')+'</label><p class="adv-hint">'+t('Schematic connections only; not a measured battle grid. The entrance is room 1. Uncheck DM notes before sharing with players.','Conexiones esquemáticas; no es una cuadrícula táctica a escala. La entrada es la sala 1. Oculta las notas del Máster antes de compartir con jugadores.')+'</p><p role="status" data-status></p><div class="exp-map-layout"><div data-map></div><div data-inspector></div></div><div data-room-list class="exp-room-list"></div></section><p><a href="#adventurers/encounters">'+t('Generate an encounter','Generar un encuentro')+' →</a> · <a href="#adventurers/treasure">'+t('Generate treasure','Generar tesoro')+' →</a> · <a href="#adventurers/expeditions">'+t('Plan an expedition','Planear una expedición')+' →</a></p></div>');
  const status=msg=>root().querySelector('[data-status]').textContent=msg;
  function save(){if(!put(DKEY,{theme:s.theme,count:s.count,seed:s.seed,reveal:s.reveal}))status(t('Storage unavailable.','Almacenamiento no disponible.'))}
  function draw(){
   const m=s.map,a=m.rooms.find(a=>a.id===s.selected)||m.rooms[0],neighbors=m.edges.flatMap(e=>e[0]===a.id?[e[1]]:e[1]===a.id?[e[0]]:[]).sort((a,b)=>a-b);
   root().querySelector('[data-map]').innerHTML=mapSvg(m,s.reveal,s.selected);
   root().querySelector('[data-inspector]').innerHTML='<article class="exp-room-detail"><p class="eyebrow">'+t('Room','Sala')+' '+a.id+' / '+m.count+'</p><h2>'+h(s.reveal?l(a.title):t(a.id===1?'Entrance':'Unexplored room',a.id===1?'Entrada':'Sala sin explorar'))+'</h2>'+(s.reveal?'<p>'+h(l(a.description))+'</p><p>'+h(l(a.feature))+'</p>'+(a.id===m.target?'<p><strong>'+t('Objective','Objetivo')+':</strong> '+h(l(m.objective))+'</p>':''):'')+'<p><strong>'+t('Connected rooms','Salas conectadas')+':</strong> '+neighbors.join(', ')+'</p></article>';
   root().querySelector('[data-room-list]').innerHTML=m.rooms.map(r=>'<button class="adv-chip" type="button" data-room="'+r.id+'" aria-pressed="'+(r.id===s.selected)+'">'+r.id+(r.id===1?' · '+t('Entrance','Entrada'):s.reveal?' · '+h(l(r.title)):'')+'</button>').join('');
  }
  function remake(random){
   s.theme=root().querySelector('#exp-theme').value;s.count=cap(root().querySelector('#exp-count').value,4,16,8);s.seed=random?newSeed():root().querySelector('#exp-seed').value.trim()||newSeed();s.map=generate(s.theme,s.count,s.seed);s.selected=1;root().querySelector('#exp-seed').value=s.seed;root().querySelector('#exp-count').value=s.count;draw();save();
  }
  root().querySelector('form').addEventListener('submit',e=>{e.preventDefault();remake(false)});
  root().addEventListener('change',e=>{if(e.target.hasAttribute('data-reveal')){s.reveal=e.target.checked;draw();save()}});
  root().addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.hasAttribute('data-new'))remake(true);if(b.dataset.room){s.selected=Number(b.dataset.room);draw();root().querySelector('[data-room="'+s.selected+'"]')?.focus({preventScroll:true})}if(b.hasAttribute('data-download')){const blob=new Blob([mapSvg(s.map,s.reveal,0)],{type:'image/svg+xml'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='kalvatar-'+s.map.theme+'-map.svg';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}});
  draw();save()
 }
 function split(bits,people){bits=cap(bits,0,1000000000);people=cap(people,1,20);return {each:Math.floor(bits/people),remainder:bits%people}}
 function partyState(){
  if(ps)return ps;const v=get(PKEY)||{};
  const cleanList=(list,max,fn)=>Array.isArray(list)?list.slice(0,max).filter(x=>x&&typeof x==='object').map(fn):[];
  const str=(x,n=100)=>typeof x==='string'?x.slice(0,n):'';
  return ps={name:str(v.name)||'',members:cleanList(v.members,20,x=>({name:str(x.name),role:str(x.role,80),level:cap(x.level,1,20)})).filter(x=>x.name),items:cleanList(v.items,100,x=>({name:str(x.name),qty:cap(x.qty,1,99999),holder:str(x.holder,100)})).filter(x=>x.name),bits:cap(v.bits,0,1000000000),notes:str(v.notes,5000)}
 }
 function renderParty(api){
  const {h,t,frame}=api,s=partyState(),root=()=>document.querySelector('#exp-party');
  const label=(en,es,body)=>'<label class="pack-label">'+t(en,es)+body+'</label>';
  const textInput=(name,placeholder,value='',max=100)=>'<input name="'+name+'" maxlength="'+max+'" placeholder="'+h(placeholder)+'" value="'+h(value)+'">';
  const number=(name,value,min,max)=>'<input name="'+name+'" type="number" value="'+value+'" min="'+min+'" max="'+max+'" required>';
  const shared=window.Campaigns&&window.Pack2?.campaign?.server?'<p><a class="button" href="#table/'+encodeURIComponent(window.Pack2.campaign.id)+'/ledger">'+t('Open online shared ledger','Abrir registro compartido en línea')+' →</a></p>':window.Campaigns?'<p><a class="button cream" href="#tables">'+t('Open your online campaigns','Abrir tus campañas en línea')+' →</a></p>':'';
  frame('party','<div id="exp-party" class="exp-tools">'+shared+'<p class="adv-lead">'+t('A local record for the whole party: roster, shared supplies, treasury and notes. It does not replace character sheets.','Un registro local del grupo: integrantes, suministros compartidos, tesorería y notas. No sustituye las fichas de personaje.')+'</p><section class="adv-panel adv-shop"><h2>'+t('Company','Compañía')+'</h2>'+label('Party name','Nombre del grupo',textInput('partyName',t('Your company','Tu compañía'),s.name))+'<form data-member><div class="adv-controls">'+label('Character','Personaje',textInput('name',t('Name','Nombre')))+label('Role / class','Rol / clase',textInput('role',t('Optional','Opcional'),'',80))+label('Level','Nivel',number('level',1,1,20))+'</div><div class="pack-actions"><button class="button" type="submit">'+t('Add member','Añadir integrante')+'</button></div></form><div data-members></div></section><section class="adv-panel adv-shop"><h2>'+t('Shared treasury','Tesorería compartida')+'</h2>'+label('Total in Bits','Total en Olas',number('bits',s.bits,0,1000000000))+'<p class="adv-hint">'+t('10 Bits = 1 Tide; 100 Bits = 1 Anchor; 1,000 Bits = 1 Orsal. Split calculation does not change the balance.','10 Olas = 1 Marea; 100 Olas = 1 Ancla; 1,000 Olas = 1 Orsal. El cálculo del reparto no modifica el saldo.')+'</p><div data-split aria-live="polite"></div></section><section class="adv-panel adv-shop"><h2>'+t('Shared supplies','Suministros compartidos')+'</h2><form data-item><div class="adv-controls">'+label('Item','Objeto',textInput('name',t('Item name','Nombre del objeto')))+label('Quantity','Cantidad',number('qty',1,1,99999))+label('Carried by','Lo lleva',textInput('holder',t('Optional','Opcional')) )+'</div><div class="pack-actions"><button type="submit" class="button">'+t('Add item','Añadir objeto')+'</button></div></form><div data-items></div></section><section class="adv-panel adv-shop"><h2>'+t('Party notes','Notas del grupo')+'</h2><textarea name="notes" rows="5" maxlength="5000">'+h(s.notes)+'</textarea><div class="pack-actions"><button type="button" class="button cream" data-copy>'+t('Copy party summary','Copiar resumen del grupo')+'</button><button type="button" class="button cream" data-reset>'+t('Clear ledger','Vaciar registro')+'</button></div><p role="status" data-status class="adv-hint"></p></section><p><a href="#adventurers/initiative">'+t('Initiative tracker','Gestor de iniciativa')+' →</a> · <a href="#adventurers/field-notes">'+t('Field notebook','Cuaderno de campo')+' →</a></p></div>');
  const status=msg=>root().querySelector('[data-status]').textContent=msg;
  const money=n=>{const result=[];for(const [v,en,es] of [[1000,'Orsal','Orsal'],[100,'Anchor','Ancla'],[10,'Tide','Marea'],[1,'Bit','Ola']]){const q=Math.floor(n/v);n%=v;if(q)result.push(q.toLocaleString()+' '+t(en,es)+(q===1?'':v===1000?t('s','es'):'s'))}return result.join(' · ')||'0'};
  function save(){if(!put(PKEY,s))status(t('Storage unavailable.','Almacenamiento no disponible.'))}
  function balance(){const out=root().querySelector('[data-split]'),n=s.members.length,r=n?split(s.bits,n):null;out.innerHTML='<p><strong>'+h(money(s.bits))+'</strong></p>'+(r?'<p>'+t('Each member','Por integrante')+': <strong>'+h(money(r.each))+'</strong> · '+t('Remainder','Resto')+': '+h(money(r.remainder))+'</p>':'<p>'+t('Add members to calculate a share.','Añade integrantes para calcular el reparto.')+'</p>')}
  function draw(){
   root().querySelector('[data-members]').innerHTML=s.members.length?'<div class="exp-records">'+s.members.map((r,i)=>'<div class="exp-record"><div><strong>'+h(r.name)+'</strong><small>'+h([r.role,t('Level','Nivel')+' '+r.level].filter(Boolean).join(' · '))+'</small></div><button type="button" class="adv-copy" data-remove-member="'+i+'">'+t('Remove','Quitar')+'</button></div>').join('')+'</div>':'<p class="adv-empty">'+t('No members yet.','Todavía no hay integrantes.')+'</p>';
   root().querySelector('[data-items]').innerHTML=s.items.length?'<div class="exp-records">'+s.items.map((r,i)=>'<div class="exp-record"><div><strong>'+h(r.name)+'</strong><small>'+h(r.holder)+'</small></div><label>'+t('Qty','Cant.')+'<input type="number" min="1" max="99999" value="'+r.qty+'" data-qty="'+i+'"></label><button type="button" class="adv-copy" data-remove-item="'+i+'">'+t('Remove','Quitar')+'</button></div>').join('')+'</div>':'<p class="adv-empty">'+t('No supplies recorded.','No hay suministros registrados.')+'</p>';balance();
  }
  root().addEventListener('submit',e=>{e.preventDefault();const f=e.target,d=new FormData(f),name=String(d.get('name')||'').trim().slice(0,100);if(!name){status(t('Enter a name.','Escribe un nombre.'));return}if(f.hasAttribute('data-member')){if(s.members.length>=20){status(t('Maximum 20 members.','Máximo 20 integrantes.'));return}s.members.push({name,role:String(d.get('role')||'').slice(0,80),level:cap(d.get('level'),1,20)})}else if(f.hasAttribute('data-item')){if(s.items.length>=100){status(t('Maximum 100 items.','Máximo 100 objetos.'));return}s.items.push({name,qty:cap(d.get('qty'),1,99999),holder:String(d.get('holder')||'').slice(0,100)})}else return;f.reset();draw();save()});
  root().addEventListener('input',e=>{const el=e.target;if(el.name==='partyName')s.name=el.value.slice(0,100);else if(el.name==='notes')s.notes=el.value.slice(0,5000);else return;save()});
  root().addEventListener('change',e=>{const el=e.target;if(el.name==='bits'){s.bits=cap(el.value,0,1000000000);el.value=s.bits;balance()}else if(el.dataset.qty!==undefined&&s.items[+el.dataset.qty]){s.items[+el.dataset.qty].qty=cap(el.value,1,99999);el.value=s.items[+el.dataset.qty].qty}else return;save()});
  root().addEventListener('click',async e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.removeMember!==undefined)s.members.splice(+b.dataset.removeMember,1);else if(b.dataset.removeItem!==undefined)s.items.splice(+b.dataset.removeItem,1);else if(b.hasAttribute('data-reset')){if(!confirm(t('Clear this local party ledger?','¿Vaciar este registro local del grupo?')))return;Object.assign(s,{name:'',members:[],items:[],bits:0,notes:''});save();renderParty(api);return}else if(b.hasAttribute('data-copy')){const text=[s.name,t('Members','Integrantes'),...s.members.map(r=>r.name+' · '+r.role+' · '+r.level),t('Treasury','Tesorería')+': '+money(s.bits),t('Supplies','Suministros'),...s.items.map(r=>r.qty+' × '+r.name+(r.holder?' ('+r.holder+')':'')),s.notes].join('\n');try{await navigator.clipboard.writeText(text);status(t('Copied.','Copiado.'))}catch{const area=document.createElement('textarea');area.value=text;root().append(area);area.select();status(t('Select and copy the text.','Selecciona y copia el texto.'))}return}else return;draw();save()});
  draw()
 }
 function render(id,api){
  if(id==='expeditions')return window.AtlasExpeditions.render(api);
  if(id==='dungeon')return renderDungeon(api);
  if(id==='party')return renderParty(api);
  const {frame,t}=api;
  const hash=location.hash;
  frame(id,`<p data-door-loading role="status">${t('Loading the delve generator…','Cargando el generador de incursiones…')}</p>`);
  const pending=document.querySelector('[data-door-loading]');
  import('./atlas-eight-doors.mjs?v=2').then(module=>{
   if(pending.isConnected&&location.hash===hash)module.render(api);
  }).catch(()=>{
   if(pending.isConnected&&location.hash===hash)pending.textContent=t('The delve generator could not load. Try reloading the page.','No se pudo cargar el generador de incursiones. Recarga la página para reintentar.');
  });
 }
 return {tools,render,generate,split,mapSvg};
})();