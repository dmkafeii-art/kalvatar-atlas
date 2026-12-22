/* Approved local directory. Fetch only public, reviewed fields; never send credentials. */
(()=>{
 const endpoint='https://play.kalvatar.com/api/solo/discoveries';
 const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text)n.textContent=text;if(cls)n.className=cls;return n};
 const local=(value,lang)=>typeof value==='object'&&value?String(value[lang]||''):'';
 async function mount(article,entryId,entryTitle,lang){
  if(!article||!entryId||!article.isConnected)return;
  try{
   const response=await fetch(endpoint+'?place='+encodeURIComponent(entryId),{credentials:'omit',cache:'no-store'});
   if(!response.ok)return;
   const payload=await response.json();
   if(!article.isConnected||!Array.isArray(payload.entries)||!payload.entries.length)return;
   const tr=(en,es)=>lang==='es'?es:en;
   const section=el('section',null,'article-local-directory');section.id='local-discoveries';
   const heading=el('h2',tr('Local places and people in ','Locales y personajes de ')+entryTitle);
   section.append(heading);
   const query=el('input');query.type='search';query.placeholder=tr('Search local names…','Buscar nombres…');query.setAttribute('aria-label',tr('Search local directory','Buscar en el directorio'));
   const select=el('select');select.setAttribute('aria-label',tr('Filter by type','Filtrar por tipo'));
   const types={all:tr('All','Todos'),inn:tr('Inns & taverns','Posadas y tabernas'),clothing:tr('Clothing shops','Tiendas de ropa'),npc:tr('Local people','Personajes locales')};
   for(const [id,label] of Object.entries(types)){const opt=el('option',label);opt.value=id;select.append(opt)}
   const tools=el('div',null,'local-directory-tools');tools.append(query,select);section.append(tools);
   const grid=el('div',null,'local-directory-grid'),empty=el('p',tr('No matching discoveries.','No hay coincidencias.'));empty.hidden=true;section.append(grid,empty);
   const cards=[];
   for(const v of payload.entries.slice(0,50)){
    const name=local(v.name,lang),desc=local(v.description,lang);if(!name||!desc||!Object.hasOwn(types,v.kind)||v.kind==='all')continue;
    const card=el('details',null,'local-directory-card');card.dataset.kind=v.kind;
    const summary=el('summary'),tag=el('span',types[v.kind],'local-directory-kind');
    summary.append(tag,el('strong',name));
    const district=local(v.district,lang);if(district)summary.append(el('small',district));
    card.append(summary);
    const body=el('div',null,'local-directory-body');body.append(el('p',desc));
    for(const [field,label] of [['role',tr('Role','Oficio')],['keeper',tr('Keeper','Encargado')],['owner',tr('Owner','Dueño')],['staff',tr('Staff','Empleados')],['specialty',tr('Known for','Conocido por')]]){
     if(field==='role'&&v.kind!=='npc')continue;
     const value=local(v[field],lang);if(value){const row=el('p');row.append(el('strong',label+': '),document.createTextNode(value));body.append(row)}
    }
    const quote=local(v.quote,lang);if(quote)body.append(el('blockquote',quote));
    card.append(body);grid.append(card);cards.push({card,kind:v.kind,text:[name,desc,district,local(v.keeper,lang),local(v.owner,lang),local(v.staff,lang),local(v.specialty,lang)].join(' ').normalize('NFD').replace(/\p{M}/gu,'').toLowerCase()});
   }
   if(!cards.length)return;
   const filter=()=>{const q=query.value.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().trim();let n=0;for(const x of cards){x.card.hidden=!(x.text.includes(q)&&(select.value==='all'||select.value===x.kind));if(!x.card.hidden)n++}empty.hidden=n>0};
   query.addEventListener('input',filter);select.addEventListener('change',filter);
   const before=article.querySelector('.article-related');if(before)before.before(section);else article.append(section);
   const actions=article.querySelector('.article-actions');if(actions){const nav=el('button',tr('Local directory','Directorio local'));nav.type='button';nav.addEventListener('click',()=>section.scrollIntoView({behavior:'smooth',block:'start'}));actions.append(nav)}
  }catch{/* The static Atlas continues to work without the RPG or internet. */}
 }
 window.AtlasLocalDiscoveries={mount};
})();
