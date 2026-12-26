/* Nova: player-facing illustrated field guides. Read-only views of published Atlas records. */
window.AtlasFieldGuides=(()=>{
'use strict';
const t=(en,es)=>Pack2.text(en,es),fold=s=>String(s??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const plain=s=>String(s??'').replace(/\[\[([^|\]]+)\|[^\]]+\]\]/g,'$1');
const clean=s=>esc(plain(s)), readable=id=>!!byId[id]&&Pack2.canRead(id);
const art=e=>e?articleImages(e).find(x=>x.kind!=='plate'):null;
const thumb=(e)=>{const a=art(e);return a?.thumb?'<img src="'+esc(a.thumb)+'" alt="" width="160" height="120" loading="lazy" decoding="async">':'<span class="fg-art-fallback" aria-hidden="true">✧</span>'};
const entryLink=e=>'<a href="#entry/'+esc(e.id)+'">'+clean(e.title)+'</a>';
const missing=()=>t('Not recorded','Sin registrar');

const lang=x=>typeof x==='string'?x:(x?.[Pack2.language==='es'?'es':'en']??'');
const code=(v,group,k)=>Array.isArray(v?.[group]?.[k])?t(...v[group][k]):k;
const statusLabel=(v,s)=>v.status?.[s]?code(v,'status',s):s==='rumor'?t('Rumour','Rumor'):s==='not-named'?t('Not named','Sin nombrar'):s==='unknown'?missing():t('Stated in the Atlas','Dicho en el Atlas');
const badge=(v,s='confirmed')=>'<span class="fg-evidence fg-'+(s==='rumor'?'rumor':s==='unknown'||s==='not-named'?'unknown':'confirmed')+'">'+clean(statusLabel(v,s))+'</span>';
const sourceId=(ref,owner)=>{const [id,tail]=String(ref||'').split('#');if(id==='statblocks.json')return tail?.split('/')[0]||owner;if(id==='rumors.json'||id==='rumors_es.json')return owner;return id||owner};
const refList=x=>Array.isArray(x)?x.filter(Boolean):x?[x]:[];
const visibleRefs=(refs,owner)=>refList(refs).filter(ref=>readable(sourceId(ref,owner)));
const supported=(refs,owner)=>visibleRefs(refs,owner).length>0;
function sources(refs,owner){
 const list=[...new Set(visibleRefs(refs,owner))];
 return list.length?'<span class="fg-sources">'+list.map((ref,i)=>'<a href="#entry/'+esc(sourceId(ref,owner))+'" title="'+esc(ref)+'" aria-label="'+esc(t('Source','Fuente')+' '+(i+1)+': '+ref)+'">'+t('Source','Fuente')+(list.length>1?' '+(i+1):'')+' ↗</a>').join('')+'</span>':'';
}
function linked(id,label){return readable(id)?'<a href="#entry/'+esc(id)+'">'+clean(label||byId[id].title)+'</a>':clean(label||t('Undiscovered entry','Entrada sin descubrir'))}
function evidence(v,html,refs,owner,s='confirmed'){return '<div class="fg-value">'+html+badge(v,s)+sources(refs,owner)+'</div>'}
function unknown(v){return badge(v,'unknown')}
const factLabels={
 knownAs:['Known as','Conocida como'],rank:['Rank','Rango'],head:['Head','Cabeza'],heir:['Heir','Heredero'],heirPresumptive:['Heir presumptive','Heredero presunto'],seat:['Seat','Sede'],holding:['Holding','Posesiones'],holdings:['Holdings','Dominios'],dominion:['Dominion','Dominios'],motto:['Motto','Lema'],sigil:['Heraldry','Heráldica'],income:['Income','Ingresos'],fullMuster:['Full muster','Leva completa'],warships:['Warships','Buques de guerra'],allies:['Allies','Aliados'],rivals:['Rivals','Rivales']};
const labelFor=k=>factLabels[k]?t(...factLabels[k]):k;
const factHtml=(f,r,v)=>f&&supported(f.ref,r.id)?evidence(v,clean(lang(f.value))+[...new Set([...(f.houses||[]),...(f.entries||[]),...(f.places||[])])].filter(readable).map(id=>'<span class="fg-related">'+linked(id)+'</span>').join(''),f.ref,r.id):unknown(v);
const heirHtml=(r,v)=>{
 const status=r.heir?.status||'unknown',f=r.facts.heir||r.facts.heirPresumptive;
 if(status==='unknown'||!f||!supported(f.ref,r.id))return unknown(v)+sources(r.id,r.id);
 const labels={named:['Named','Nombrado'], 'heir-presumptive':['Heir presumptive','Heredero presunto']};
 return evidence(v,clean(lang(f.value))+' <span class="fg-tag">'+clean(labels[status]?t(...labels[status]):statusLabel(v,status))+'</span>',f.ref,r.id,status==='not-named'?'not-named':'confirmed')
};
const regionLabel=id=>readable(id)?byId[id].title:t('Undiscovered region','Región sin descubrir');
const regionIds=r=>r.habitat?.regions?.filter(readable)||[];
const rankGroup=(r,v)=>r.rankGroup&&supported(r.rankGroup.ref,r.id)?code(v,'rankGroups',r.rankGroup.group):'';
function datasetRows(dataset,kind,allowed){
 const records=kind==='creature'?dataset.creatures:dataset.houses;
 return records.filter(r=>allowed(r.id)).flatMap(r=>kind==='creature'?(r.statBlocks.length?r.statBlocks.map((block,i)=>({key:r.id+':'+i,record:r,block})): [{key:r.id+':none',record:r,block:null}]):[{key:r.id,record:r,block:null}]);
}
const toolTitles={
 finder:['Mount & companion finder','Buscador de monturas y compañeros'],
 size:['Creature size comparison','Comparación de tamaños de criaturas'],
 politics:['Political atlas','Atlas político']
};
const movementTypes={walk:['Walk','Caminar'],swim:['Swim','Nadar'],fly:['Fly','Volar'],climb:['Climb','Trepar'],burrow:['Burrow','Excavar']};
const finderUses={mount:['Riding mount','Montura'],companion:['Companion','Compañero'],draught:['Draught animal','Animal de tiro']};
const politicalFields={
 allies:['Allies','Aliados'],
 rivals:['Rivals','Rivales'],
 holdings:['Seats & holdings','Sedes y dominios'],
 ties:['House ties','Vínculos entre casas']
};
const states={finder:{q:'',region:'',finderUse:'',movement:'',selected:new Set(),detail:null},politics:{q:'',region:'',politicalField:'',selected:new Set(),detail:null},creature:{q:'',region:'',size:'',cr:'',use:'',product:'',selected:new Set(),detail:null},houses:{q:'',region:'',rank:'',selected:new Set(),detail:null}};
const cache=new Map();
function load(kind){
 const key=kind==='houses'?'houses':'bestiary';
 if(!cache.has(key))cache.set(key,fetch('data/'+key+'.json?v=3').then(r=>{if(!r.ok)throw Error('World data');return r.json()}).then(d=>{if(d.schema!==1||!Array.isArray(d[kind==='houses'?'houses':'creatures'])||!d.vocab)throw Error('Unsupported schema');return d}).catch(e=>{cache.delete(key);throw e}));
 return cache.get(key)
}
let rawBlocks;
function loadRawBlocks(){return rawBlocks??=fetch('statblocks.json?v=11').then(r=>{if(!r.ok)throw Error('Stat blocks');return r.json()}).catch(e=>{rawBlocks=null;throw e})}
function render(kind){
 const hash=location.hash;
 const requested=hash.split('/')[1];
 const mode=(kind==='creature'?['finder','size']:['politics']).includes(requested)?requested:'';
 const host=shell(kind,mode);
 load(kind).then(d=>{if(host.isConnected&&location.hash===hash)draw(host,kind,d,mode)}).catch(()=>{if(host.isConnected)host.innerHTML='<p role="alert">'+t('The structured records could not load. Please reload or open the article catalogue.','No se pudieron cargar los registros estructurados. Recarga o abre el catálogo de entradas.')+'</p><a href="#category/'+kind+'">'+t('Open catalogue','Abrir catálogo')+'</a>'});
}
const useRefs=(r,k)=>k==='products'?r.products.flatMap(p=>p.refs):r[k];
const hasUse=(r,k)=>supported(useRefs(r,k),r.id);
function useHtml(r,v,k){
 if(k==='products'){
  const p=r.products.filter(p=>supported(p.refs,r.id));return p.length?p.map(x=>evidence(v,clean(code(v,'materials',x.material)),x.refs,r.id)).join(''):unknown(v)
 }
 return hasUse(r,k)?evidence(v,clean(code(v,'uses',k)),r[k],r.id):unknown(v)
}
function sectionHtml(r,v,k){
 const s=r.sections[k];return s&&supported(s.ref,r.id)?evidence(v,'<p>'+clean(lang(s.text))+'</p>',s.ref,r.id):unknown(v)
}
function habitatHtml(r,v){
 const facts=r.habitat.facts.filter(f=>supported(f.ref,r.id));
 const names=[...new Set([...r.habitat.places,...r.habitat.regions])].filter(readable);
 return (facts.length?facts.map(f=>evidence(v,clean(lang(f.value)),f.ref,r.id)).join(''):unknown(v))+(names.length?'<div class="fg-related-list">'+names.map(id=>linked(id)).join(' · ')+'</div>':'')
}
function familyTree(kin,unnamed,name,r,v){
 const branches=new Map();
 const add=(id,branch)=>{if(!branches.has(id))branches.set(id,[]);branches.get(id).push(branch)};
 for(const k of kin.filter(line=>line.status==='confirmed')){
  add(k.a,'<span class="fg-tree-relation">'+clean(code(v,'kin',k.rel))+'</span><span class="fg-tree-node">'+name(k.b)+'</span>'+sources(k.refs,r.id));
 }
 for(const k of unnamed.filter(group=>group.status==='confirmed')){
  const count=k.count==null?null:k.count-(k.named||[]).length;
  if(count===0)continue;
  const label=count==null?t('Count not recorded','Cantidad sin registrar'):count+' '+t('unnamed','sin nombre');
  add(k.of,'<span class="fg-tree-relation">'+clean(code(v,'unnamed',k.kin))+'</span><span class="fg-tree-node">'+clean(label)+'</span>'+sources(k.ref,r.id));
 }
 if(!branches.size)return '<p class="fg-foot">'+t('No confirmed relationships recorded.','Sin parentescos confirmados en el registro.')+'</p>';
 return '<ul class="fg-tree">'+[...branches].map(([id,lines])=>'<li><span class="fg-tree-node">'+name(id)+'</span><ul>'+lines.map(line=>'<li>'+line+'</li>').join('')+'</ul></li>').join('')+'</ul>';
}
function familyHtml(r,v){
 const members=r.members.filter(p=>supported(p.refs,r.id)&&(!p.entry||readable(p.entry))),people=new Map(members.map(p=>[p.id,p])),name=id=>{const p=people.get(id);return p?linked(p.entry,lang(p.fullName||p.name)):clean(t('Undiscovered person','Persona sin descubrir'))};
 const person=p=>'<article class="fg-person">'+(p.entry&&readable(p.entry)?thumb(byId[p.entry]):'')+'<div><strong>'+name(p.id)+'</strong><div class="fg-role-list">'+p.roles.map(role=>'<span class="fg-tag">'+clean(code(v,'roles',role))+'</span>').join('')+(p.deceased?'<span class="fg-tag">'+t('Deceased','Fallecido')+'</span>':'')+'</div>'+badge(v,p.status)+sources(p.refs,r.id)+'</div></article>';
 const kin=r.kinship.filter(k=>people.has(k.a)&&people.has(k.b)&&supported(k.refs,r.id));
 const unnamed=r.unnamedKin.filter(k=>people.has(k.of)&&supported(k.ref,r.id));
 const relations=kin.map(k=>'<li><div class="fg-kin-line"><strong>'+name(k.a)+'</strong><span>'+clean(code(v,'kin',k.rel))+'</span><strong>'+name(k.b)+'</strong></div>'+badge(v,k.status)+sources(k.refs,r.id)+'</li>').join('');
 const un=unnamed.map(k=>{const named=(k.named||[]).filter(id=>people.has(id));return '<li><strong>'+name(k.of)+'</strong> · '+clean(code(v,'unnamed',k.kin))+' · '+(k.count==null?t('Count not recorded','Cantidad sin registrar'):clean(k.count))+(k.count!=null&&!(k.named||[]).length?' · '+t('Unnamed','Sin nombrar'):'')+(k.count!=null&&(k.named||[]).length&&k.count>k.named.length?' · '+(k.count-k.named.length)+' '+t('unnamed','sin nombrar'):'')+(named.length?' · '+t('Named among them','Nombrados entre ellos')+': '+named.map(name).join(', '):'')+(k.family?' · '+linked(k.familyHouse,k.family):'')+(k.deceased?' · '+t('Deceased','Fallecidos'):'')+' '+badge(v,k.status)+sources(k.ref,r.id)+'</li>'}).join('');
 return '<h4>'+t('Family tree','Árbol familiar')+'</h4>'+familyTree(kin,unnamed,name,r,v)+'<h4>'+t('Recorded family members','Miembros registrados')+'</h4><div class="fg-people">'+(members.map(person).join('')||unknown(v))+'</div><h4>'+t('Documented kinship','Parentescos documentados')+'</h4>'+(relations?'<ul class="fg-kin">'+relations+'</ul>':unknown(v))+'<h4>'+t('Unnamed kin','Parientes sin nombre')+'</h4>'+(un?'<ul class="fg-kin">'+un+'</ul>':unknown(v))
}
const panel=(title,html,open=false)=>'<details class="fg-detail-section"'+(open?' open':'')+'><summary>'+clean(title)+'</summary><div>'+html+'</div></details>';
function rumorsHtml(r,v){
 const list=r.rumors.filter(x=>supported(x.ref,r.id));return list.length?list.map(x=>'<article class="fg-rumor-record">'+badge(v,'rumor')+'<p>'+clean(lang(x.text))+'</p><small>'+clean(lang(x.teller))+'</small>'+sources(x.ref,r.id)+'</article>').join(''):unknown(v)
}
function houseDetail(r,v){
 const facts=Object.entries(r.facts).map(([k,f])=>'<dt>'+clean(lang(f.label))+'</dt><dd>'+factHtml(f,r,v)+'</dd>').join('')+r.otherFacts.map(f=>'<dt>'+clean(lang(f.label))+'</dt><dd>'+factHtml(f,r,v)+'</dd>').join('');
 const held=r.heldBy.filter(x=>supported(x.ref,r.id)&&readable(x.place)).map(x=>evidence(v,linked(x.place)+' — '+clean(lang(x.value)),x.ref,r.id)).join('');
 const ties=r.ties.filter(x=>supported(x.ref,r.id)).map(x=>evidence(v,clean(code(v,'ties',x.kind))+' '+linked(x.house||x.entry,x.name),x.ref,r.id,x.status)).join('');
 const banners=r.bannermen.filter(x=>supported(x.ref,r.id)).map(x=>evidence(v,'<strong>'+clean(lang(x.name))+'</strong> · '+clean(lang(x.rank))+'<p>'+clean(lang(x.text))+'</p>',x.ref,r.id)).join('');
 return '<div class="fg-detail-meta">'+(rankGroup(r,v)?evidence(v,clean(rankGroup(r,v)),r.rankGroup.ref,r.id):r.type==='family'?'<span class="fg-tag">'+t('Family','Familia')+'</span>':r.type==='minor'?'<span class="fg-tag">'+t('Minor house','Casa menor')+'</span>':unknown(v))+'<div><strong>'+t('Heir','Heredero')+'</strong>'+heirHtml(r,v)+'</div></div>'+
 panel(t('Family and kinship','Familia y parentesco'),familyHtml(r,v),true)+
 panel(t('House facts','Datos de la casa'),'<dl class="fg-facts">'+facts+'</dl>')+
 panel(t('Places that name this house as holder','Lugares que nombran a esta casa como titular'),held||unknown(v))+
 panel(t('Ties and bannermen','Vínculos y vasallos'),'<h4>'+t('Ties','Vínculos')+'</h4>'+(ties||unknown(v))+'<h4>'+t('Bannermen','Vasallos')+'</h4>'+(banners||unknown(v)))+
 panel(t('Rumours','Rumores'),rumorsHtml(r,v))+
 panel(t('Not recorded in the Atlas','Sin registrar en el Atlas'),r.unknown.length?'<ul>'+r.unknown.map(k=>'<li>'+clean(labelFor(k))+' · '+unknown(v)+sources(r.id,r.id)+'</li>').join('')+'</ul>':'<p>'+t('No gaps listed by the dataset for this record.','El dataset no enumera lagunas para este registro.')+'</p>')
}
function blockHtml(r,b,v){
 if(!b||!supported(b.source,r.id))return unknown(v);
 const stats=[['Size / type','Tamaño / tipo',b.size+' · '+b.type],['Challenge rating','Valor de desafío',b.cr?.label],['Armor Class','Clase de armadura',b.ac?.raw],['Hit Points','Puntos de golpe',b.hp?b.hp.average+' ('+b.hp.formula+')':''],['Speed','Velocidad',b.speed?.raw],['Initiative','Iniciativa',b.initiative?.bonus],['Abilities','Características',Object.entries(b.abilities||{}).map(([k,x])=>k.toUpperCase()+' '+x).join(' · ')]];
 return '<p class="fg-foot">'+clean(t(...v.statNote))+'</p><dl class="fg-facts">'+stats.map(([en,es,value])=>'<dt>'+t(en,es)+'</dt><dd>'+((value!==undefined&&value!==null&&value!=='')?evidence(v,clean(value),b.source,r.id):unknown(v))+'</dd>').join('')+'</dl>'
}
function creatureDetail(r,b,v,audit){
 const details=Object.keys(v.sections).map(k=>'<h4>'+clean(code(v,'sections',k))+'</h4>'+sectionHtml(r,v,k)).join('');
 const uses=Object.keys(v.uses).map(k=>'<h4>'+clean(code(v,'uses',k))+'</h4>'+useHtml(r,v,k)).join('');
 const prices=r.prices.filter(x=>supported(x.ref,r.id)).map(x=>factHtml(x,r,v)).join('')+r.pricesInText.filter(x=>supported(x.ref,r.id)).map(x=>evidence(v,clean(lang(x)),x.ref,r.id)).join('')+r.priceNotes.filter(x=>supported(x.source,r.id)).map(x=>evidence(v,clean(x.en),x.source,r.id)).join('');
 const quote=p=>p==null?t('No quote','Sin cotización'):Array.isArray(p)?p[1]==null?t('From','Desde')+' '+p[0]:p[0]+'–'+p[1]:String(p);
 const trade=r.tradeGoods.filter(x=>supported(x.source,r.id)).map(x=>evidence(v,'<strong>'+clean(lang(x.name))+'</strong>'+(Array.isArray(x.prices)?'<p>'+x.prices.map((p,i)=>clean(t(['Frontier','Heartland','South','Ice'][i],['Frontera','Corazón','Sur','Hielo'][i]))+': '+clean(quote(p))).join(' · ')+' '+t('Bits','Olas')+'</p>':''),x.source,r.id)).join('');
 const gaps=(audit.gaps||[]).filter(x=>x.creature===r.id).map(x=>'<li>'+clean(code(v,'gaps',x.gap))+' · '+unknown(v)+sources(r.id,r.id)+'</li>').join('');
 const discrepancies=(audit.inconsistencies||[]).filter(x=>x.creature===r.id&&(!x.ref||supported(x.ref,r.id))).map(x=>'<li>'+clean(t('Published language versions differ; neither is silently corrected.','Las versiones publicadas en ambos idiomas difieren; ninguna se corrige silenciosamente.'))+sources(x.ref||r.id,r.id)+'</li>').join('');
 return panel(t('Habitat and places','Hábitat y lugares'),habitatHtml(r,v),true)+panel(t('Keeping and behaviour','Cuidados y comportamiento'),details,true)+panel(t('Documented uses','Usos documentados'),uses)+panel(t('Stat block summary','Resumen del stat block'),blockHtml(r,b,v))+panel(t('Prices and trade','Precios y comercio'),(prices+trade)||unknown(v))+panel(t('Rumours','Rumores'),rumorsHtml(r,v))+panel(t('Data gaps','Lagunas de datos'),gaps?'<ul>'+gaps+'</ul>':'<p>'+t('No gaps listed.','No hay lagunas enumeradas.')+'</p>')+(discrepancies?panel(t('Audit: inconsistencies','Auditoría: inconsistencias'),'<ul>'+discrepancies+'</ul>'):'')
}
function finderHas(r,k){
 return k==='companion'?r.kind?.label.en==='Companion'&&supported(r.kind.ref,r.id):hasUse(r,k);
}
function finderEvidence(r,v,k){
 if(k==='companion')return evidence(v,clean(lang(r.kind.label)),r.kind.ref,r.id);
 return useHtml(r,v,k);
}
function politicsEvidence(r,key){
 const factKeys=key==='holdings'?['seat','holding','dominion']:[key];
 const facts=factKeys.map(k=>r.facts[k]).filter(f=>f&&supported(f.ref,r.id));
 const places=key==='holdings'?r.heldBy.filter(x=>readable(x.place)&&supported(x.ref,r.id)):[];
 const ties=key==='ties'?r.ties.filter(x=>supported(x.ref,r.id)&&(!(x.house||x.entry)||readable(x.house||x.entry))):[];
 return {facts,places,ties};
}
function hasPoliticalRecord(r,key){
 const {facts,places,ties}=politicsEvidence(r,key);
 return facts.length||places.length||ties.length;
}
function politicalRecord(r,v,key){
 const {facts,places,ties}=politicsEvidence(r,key);
 const html=facts.map(f=>key==='holdings'?'<div><strong>'+clean(lang(f.label))+'</strong>'+factHtml(f,r,v)+'</div>':factHtml(f,r,v)).join('')+
  places.map(x=>evidence(v,linked(x.place)+' · '+clean(lang(x.value)),x.ref,r.id)).join('')+
  ties.map(x=>evidence(v,clean(code(v,'ties',x.kind))+' '+linked(x.house||x.entry,x.name),x.ref,r.id,x.status)).join('');
 return html||unknown(v);
}
function sizeComparison(picked,v){
 const sizes=Object.keys(v.size);
 const getSize=({record,block})=>block&&supported(block.source,record.id)?block.size:null;
 const categories=sizes.filter(size=>picked.some(row=>getSize(row)===size));
 if(picked.some(row=>!sizes.includes(getSize(row))))categories.push(null);
 return '<p class="fg-foot">'+t('Stat block size categories, ordered from Tiny to Gargantuan.','Categorías de tamaño de los stat blocks, de Diminuto a Gargantuesco.')+'</p><ol class="fg-size-scale">'+
  categories.map(size=>'<li><h3>'+clean(size?code(v,'size',size):missing())+'</h3><div>'+picked.filter(row=>size?getSize(row)===size:!sizes.includes(getSize(row))).map(({record:r,block:b})=>
   '<article>'+thumb(byId[r.id])+'<div><strong>'+linked(r.id,lang(r.name))+'</strong>'+(b&&b.name!==lang(r.name)?'<small>'+clean(b.name)+'</small>':'')+(size?sources(b.source,r.id):'')+'</div></article>').join('')+'</div></li>').join('')+'</ol>';
}
function draw(host,kind,dataset,mode){
 const finder=mode==='finder',politics=mode==='politics',sizeView=mode==='size';
 const v=dataset.vocab,state=states[finder||politics?mode:kind],creature=kind==='creature';
 const rows=datasetRows(dataset,kind,readable).filter(({record})=>!finder||Object.keys(finderUses).some(k=>finderHas(record,k)));
 const select=(id,label,opts)=>'<label>'+clean(label)+'<select data-fg-filter="'+id+'"><option value="">'+t('All','Todos')+'</option>'+opts.map(([val,n])=>'<option value="'+esc(val)+'"'+(state[id]===val?' selected':'')+'>'+clean(n)+'</option>').join('')+'</select></label>';
 const unique=a=>[...new Set(a.filter(Boolean))];
 const regions=unique(rows.flatMap(({record:r})=>creature?regionIds(r):[r.region.id].filter(readable)));
 const reg=regions.map(id=>[id,regionLabel(id)]).sort((a,b)=>a[1].localeCompare(b[1]));
 if(creature)reg.push(['@all',code(v,'regions','All regions')]);
 const extra=finder?select('finderUse',t('Looking for','Busco'),Object.entries(finderUses).map(([k,label])=>[k,t(...label)]))+
  select('movement',t('Stat block movement','Movimiento del stat block'),Object.entries(movementTypes).map(([k,label])=>[k,t(...label)])):
  politics?select('politicalField',t('Show houses with','Mostrar casas con'),Object.entries(politicalFields).map(([k,label])=>[k,t(...label)])):
  creature?select('size',t('Size','Tamaño'),Object.keys(v.size).map(s=>[s,code(v,'size',s)]))+select('cr','CR',[['0','0'],['low','⅛–1'],['mid','2–5'],['high','6+'],['unknown',missing()]])+select('use',t('Documented use','Uso documentado'),Object.keys(v.uses).map(k=>[k,code(v,'uses',k)]))+select('product',t('Product','Producto'),unique(rows.flatMap(({record:r})=>r.products.filter(x=>supported(x.refs,r.id)).map(x=>x.material))).map(k=>[k,code(v,'materials',k)])):select('rank',t('Rank group','Grupo de rango'),[...Object.keys(v.rankGroups).map(k=>[k,code(v,'rankGroups',k)]),['@family',t('Family','Familia')],['@minor',t('Minor house','Casa menor')],['@unknown',missing()]]);
 host.innerHTML='<div class="fg-filters"><label>'+t('Search','Buscar')+'<input type="search" data-fg-filter="q" placeholder="'+t('Name or keyword','Nombre o palabra clave')+'" value="'+esc(state.q)+'"></label>'+select('region',t('Region','Región'),reg)+extra+'<button type="button" class="button cream" data-fg-reset>'+t('Reset','Restablecer')+'</button></div><p class="fg-foot">'+(finder?t('Filter by documented role and habitat. Open the field notes for keeping and trust requirements.','Filtra por función y hábitat documentados. Abre las notas de campo para consultar los requisitos de cuidados y confianza.'):politics?t('Explore the claims and relationships recorded for each house.','Explora los dominios y vínculos que registra cada casa.'):sizeView?t('Select up to three creatures to compare their published size categories.','Selecciona hasta tres criaturas para comparar sus categorías de tamaño publicadas.'):creature?t('Regional filters follow the documented habitat regions. All regions is the Atlas classification, not a claim of presence in every habitat. Uses without a source are not recorded, not prohibited.','Los filtros regionales siguen las regiones del hábitat documentado. Todas las regiones es la clasificación del Atlas, no una afirmación de presencia en todos los hábitats. Los usos sin fuente quedan sin registrar, no prohibidos.'):t('Ranks and family relationships are sourced; a rumour is never treated as a confirmed relationship.','Los rangos y parentescos tienen fuentes; un rumor nunca se trata como parentesco confirmado.'))+'</p><p class="fg-status" role="status"></p><section class="fg-comparison" hidden></section><section class="fg-detail" hidden aria-labelledby="fg-detail-title"></section><div class="fg-grid"></div><p class="fg-foot">'+t('Compare up to three records. Sources open the original Atlas article.','Compara hasta tres registros. Las fuentes abren el artículo original del Atlas.')+'</p>';
 const grid=host.querySelector('.fg-grid'),comparison=host.querySelector('.fg-comparison'),status=host.querySelector('.fg-status'),detail=host.querySelector('.fg-detail');
 state.selected=new Set([...state.selected].filter(k=>rows.some(r=>r.key===k)).slice(0,3));
 if(state.detail&&!rows.some(r=>r.key===state.detail))state.detail=null;
 function filtered(){return rows.filter(({record:r,block:b})=>{
  if(state.region&&(creature?(state.region==='@all'?r.region.en!=='All regions':!regionIds(r).includes(state.region)):r.region.id!==state.region))return false;
  if(creature&&state.size&&b?.size!==state.size)return false;
  if(finder&&state.finderUse&&!finderHas(r,state.finderUse))return false;
  if(finder&&state.movement&&(!supported(b?.source,r.id)||!(b.speed?.[state.movement]>0)))return false;
  if(politics&&state.politicalField&&!hasPoliticalRecord(r,state.politicalField))return false;
  if(creature&&state.cr){const c=b?.cr?.value;const match=state.cr==='unknown'?c==null:state.cr==='0'?c===0:state.cr==='low'?c>0&&c<=1:state.cr==='mid'?c>1&&c<=5:c>5;if(!match)return false}
  if(creature&&state.use&&!hasUse(r,state.use))return false;
  if(creature&&state.product&&!r.products.some(x=>x.material===state.product&&supported(x.refs,r.id)))return false;
  if(!creature&&state.rank){const group=rankGroup(r,v)?r.rankGroup.group:r.type==='family'?'@family':r.type==='minor'?'@minor':'@unknown';if(group!==state.rank)return false}
  return !state.q||fold([lang(r.name),r.name.en,r.name.es,b?.name,lang(r.region),...Object.values(r.facts).filter(f=>supported(f.ref,r.id)).map(f=>lang(f.value)),...(creature?[]:r.members.filter(p=>supported(p.refs,r.id)).map(p=>lang(p.fullName||p.name)))].join(' ')).includes(fold(state.q.trim()));
 })}
 const stat=(r,value)=>value!==undefined&&value!==null&&value!==''&&r.block&&supported(r.block.source,r.record.id)?evidence(v,clean(value),r.block.source,r.record.id):unknown(v);
 const fields=politics?Object.entries(politicalFields).map(([key,label])=>[t(...label),r=>politicalRecord(r.record,v,key)]):creature?[
 [t('Size','Tamaño'),r=>stat(r,r.block?.size?code(v,'size',r.block.size):null)],[t('Challenge rating','Valor de desafío'),r=>stat(r,r.block?.cr?.label)],[t('Armor Class','Clase de armadura'),r=>stat(r,r.block?.ac?.raw)],[t('Hit Points','Puntos de golpe'),r=>stat(r,r.block?.hp?.average)],[t('Speed','Velocidad'),r=>stat(r,r.block?.speed?.raw)],[t('Habitat','Hábitat'),r=>habitatHtml(r.record,v)],...(finder?Object.entries(finderUses).map(([k,label])=>[t(...label),r=>finderHas(r.record,k)?finderEvidence(r.record,v,k):unknown(v)]):
   Object.keys(v.uses).map(k=>[code(v,'uses',k),r=>useHtml(r.record,v,k)]))]:
 [[t('Rank group','Grupo de rango'),r=>rankGroup(r.record,v)?evidence(v,clean(rankGroup(r.record,v)),r.record.rankGroup.ref,r.record.id):unknown(v)],...['rank','head','heir','seat','dominion','holding','motto','sigil','income','fullMuster','warships','allies','rivals'].map(k=>[labelFor(k),r=>k==='heir'?heirHtml(r.record,v):factHtml(r.record.facts[k],r.record,v)])];
 function showDetail(){
  const row=rows.find(x=>x.key===state.detail);detail.hidden=!row;if(!row){detail.innerHTML='';return}
  const r=row.record;detail.innerHTML='<header><div><p class="eyebrow">'+t('SOURCED RECORD','REGISTRO CON FUENTES')+'</p><h2 id="fg-detail-title" tabindex="-1">'+linked(r.id,lang(r.name))+'</h2></div><button type="button" class="adv-copy" data-fg-close>'+t('Close details','Cerrar detalles')+'</button></header>'+(politics?
   (readable(r.region.id)?'<p><a href="#atlas/'+esc(r.region.id)+'">'+clean(lang(r.region))+' · '+t('Open regional chart','Abrir mapa regional')+' ↗</a></p>':'')+
   '<div class="fg-politics">'+Object.entries(politicalFields).map(([key,label])=>panel(t(...label),politicalRecord(r,v,key),true)).join('')+'</div>':
   creature?creatureDetail(r,row.block,v,dataset.audit):houseDetail(r,v));
 }
 function refresh(){
  const shown=filtered(),picked=rows.filter(r=>state.selected.has(r.key));
  status.textContent=shown.length+' / '+rows.length+' '+t('records','registros')+' · '+picked.length+'/3 '+t('selected','seleccionados');
  comparison.hidden=!picked.length;
  comparison.innerHTML=picked.length?'<header><h2 tabindex="-1">'+t('Compare records','Comparar registros')+'</h2><button type="button" class="adv-copy" data-fg-clear>'+t('Clear selection','Limpiar selección')+'</button></header>'+(creature?sizeComparison(picked,v):'')+'<div class="fg-table" tabindex="0" role="region" aria-label="'+t('Scrollable comparison','Comparación desplazable')+'"><table><thead><tr><th>'+t('Field','Dato')+'</th>'+picked.map(r=>'<th scope="col">'+linked(r.record.id,lang(r.record.name))+(creature&&r.block?.name?'<small>'+clean(r.block.name)+'</small>':'')+'</th>').join('')+'</tr></thead><tbody>'+fields.map(([label,get])=>'<tr><th scope="row">'+clean(label)+'</th>'+picked.map(r=>'<td>'+get(r)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>':'';
  grid.innerHTML=shown.length?shown.map(({key,record:r,block:b})=>{
   const e=byId[r.id],meta=creature?[b?.size?code(v,'size',b.size):missing(),b?.cr?'CR '+b.cr.label:'']: [rankGroup(r,v)|| (r.type==='family'?t('Family','Familia'):r.type==='minor'?t('Minor house','Casa menor'):missing()),lang(r.region)];
   const intro=creature?r.habitat.facts.find(f=>supported(f.ref,r.id)):politics?null:r.facts.motto;
   const politicalTags=politics?Object.entries(politicalFields).filter(([k])=>hasPoliticalRecord(r,k))
    .map(([,label])=>'<span class="fg-tag">'+clean(t(...label))+'</span>').join(''):'';
   return '<article class="fg-card"><a class="fg-entry" href="#entry/'+esc(r.id)+'">'+thumb(e)+'<div><small>'+clean(meta.filter(Boolean).join(' · '))+'</small><h3>'+clean(lang(r.name))+'</h3>'+(creature&&b?.name&&b.name!==lang(r.name)?'<small>'+clean(b.name)+'</small>':'')+'<p>'+clean(intro&&supported(intro.ref,r.id)?lang(intro.value):lang(r.region))+'</p></div></a>'+
   '<div class="fg-card-evidence">'+(politics?politicalTags||unknown(v):intro&&supported(intro.ref,r.id)?badge(v)+sources(intro.ref,r.id):unknown(v))+(creature?(finder?Object.keys(finderUses).filter(k=>finderHas(r,k)).map(k=>finderEvidence(r,v,k)).join(''):Object.keys(v.uses).filter(k=>hasUse(r,k)).map(k=>'<span class="fg-tag">'+clean(code(v,'uses',k))+'</span>'+sources(useRefs(r,k),r.id)).join(''))+(b?.source?sources(b.source,r.id):''):rankGroup(r,v)?sources(r.rankGroup.ref,r.id):'')+'</div>'+
   '<div class="fg-card-actions"><button type="button" class="adv-copy" data-fg-detail="'+esc(key)+'">'+(politics?t('Political record','Registro político'):t(creature?'Field notes':'Family & records',creature?'Notas de campo':'Familia y registros'))+'</button><button type="button" class="adv-copy" data-fg-compare="'+esc(key)+'" aria-pressed="'+state.selected.has(key)+'"'+(!state.selected.has(key)&&state.selected.size>=3?' disabled':'')+'>'+ (state.selected.has(key)?t('Selected ✓','Seleccionado ✓'):t('Compare','Comparar'))+'</button>'+(sizeView&&state.selected.has(key)?'<button type="button" class="adv-copy" data-fg-view-comparison>'+t('View comparison','Ver comparación')+'</button>':'')+(creature&&b?.source?'<button type="button" class="adv-copy" data-fg-block="'+esc(key)+'">'+t('Stat block','Stat block')+'</button>':'')+'</div></article>'
  }).join(''):'<p>'+t('No records match these filters.','Ningún registro coincide con estos filtros.')+'</p>';
 }
 host.addEventListener('input',e=>{if(e.target.dataset.fgFilter!=='q')return;state.q=e.target.value;refresh()});
 host.addEventListener('change',e=>{const k=e.target.dataset.fgFilter;if(!k||k==='q')return;state[k]=e.target.value;refresh()});
 host.addEventListener('click',async e=>{const b=e.target.closest('button');if(!b)return;
  if(b.hasAttribute('data-fg-reset')){
   host.querySelectorAll('[data-fg-filter]').forEach(el=>{state[el.dataset.fgFilter]='';el.value=''});
   refresh();
   return;
  }
  if(b.hasAttribute('data-fg-view-comparison')){
   comparison.querySelector('h2')?.focus({preventScroll:true});
   comparison.scrollIntoView({block:'start'});
   return;
  }
  if(b.hasAttribute('data-fg-clear')){state.selected.clear();refresh();host.querySelector('[data-fg-reset]')?.focus();return}
  if(b.dataset.fgCompare){const key=b.dataset.fgCompare;if(state.selected.has(key))state.selected.delete(key);else if(state.selected.size<3)state.selected.add(key);refresh();[...host.querySelectorAll('[data-fg-compare]')].find(x=>x.dataset.fgCompare===key)?.focus({preventScroll:true});return}
  if(b.dataset.fgDetail){state.detail=b.dataset.fgDetail;showDetail();detail.querySelector('h2').focus();detail.scrollIntoView({block:'start'});return}
  if(b.hasAttribute('data-fg-close')){const key=state.detail;state.detail=null;showDetail();[...host.querySelectorAll('[data-fg-detail]')].find(x=>x.dataset.fgDetail===key)?.focus();return}
  if(b.dataset.fgBlock){const r=rows.find(x=>x.key===b.dataset.fgBlock);if(!r||!readable(r.record.id)||!r.block?.source)return;const m=/^statblocks\.json#([^/]+)\/(\d+)$/.exec(r.block.source);if(!m||!readable(m[1]))return;b.disabled=true;
   try{const data=await loadRawBlocks(),raw=data[m[1]]?.[Number(m[2])];if(host.isConnected&&readable(r.record.id)&&raw&&raw.name===r.block.name)window.KalvatarStatblocks?.show([raw],b);else if(host.isConnected)status.textContent=t('The full stat block is unavailable. Open the original article.','El stat block completo no está disponible. Abre el artículo original.')}
   catch{if(host.isConnected)status.textContent=t('Could not load the full stat block.','No se pudo cargar el stat block completo.')}finally{b.disabled=false}
  }
 });
 refresh();showDetail()
}
function shell(kind,mode){
 const creature=kind==='creature',guide=creature?'#bestiary':'#house-ledger';
 const guideTitle=creature?t('Bestiary field guide','Guía de campo del bestiario'):t('Ledger of noble houses','Registro de casas nobles');
 const title=mode?t(...toolTitles[mode]):guideTitle;
 const views=creature?['','size','finder']:['','politics'];
 const nav=views.map(key=>'<a class="button cream" href="'+guide+(key?'/'+key:'')+'"'+(mode===key?' aria-current="page"':'')+'>'+clean(key?t(...toolTitles[key]):guideTitle)+'</a>').join('');
 setNavigation(kind);document.title=title+' | Kalvatar';
 document.querySelector('#breadcrumb').innerHTML='<a href="#">'+t('The world','El mundo')+'</a><span>/</span><a href="#category/'+kind+'">'+t(creature?'Beasts & companions':'Noble houses',creature?'Bestias y compañeros':'Casas nobles')+'</a><span>/</span>'+esc(title);
 document.querySelector('#content').innerHTML='<div class="content-wrap fg-page"><div class="page-intro"><p class="eyebrow">'+t('THE ILLUSTRATED ATLAS / FIELD REFERENCE','EL ATLAS ILUSTRADO / CONSULTA DE CAMPO')+'</p><h1 class="atlas-cartela">'+esc(title)+'</h1>'+(mode?'':'<p>'+t(creature?'Find, filter and compare creatures using the published 2024 stat blocks and habitat records.':'Compare the documented holdings, rulers and political ties of the houses. Nothing is inferred from surnames.',creature?'Busca, filtra y compara criaturas mediante sus stat blocks de 2024 y hábitats publicados.':'Compara dominios, gobernantes y vínculos políticos documentados. No se deduce parentesco a partir de apellidos.')+'</p>')+'</div><nav class="fg-nav" aria-label="'+t('Field guide tools','Herramientas de consulta')+'">'+nav+'<a class="button cream" href="#category/'+kind+'">‹ '+t('Article catalogue','Catálogo de entradas')+'</a><a class="button cream" href="'+(creature?'#adventurers/encounters':'#entry/noble-houses')+'">'+t(creature?'Encounter generator':'About the noble houses',creature?'Generador de encuentros':'Sobre las casas nobles')+' ↗</a></nav><div id="fg-body"><p role="status">'+t('Loading records…','Cargando registros…')+'</p></div></div>';
 return document.querySelector('#fg-body');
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
return {render,mount,datasetRows,sourceId,visibleRefs,hasUse};
})();