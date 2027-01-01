'use strict';
const $ = s => document.querySelector(s);
const categories={place:{name:'Places',short:'Place',description:'From the northern strait to the far ice. Ports, regions, and wonders worth a voyage.',icon:'map'},people:{name:'Peoples',short:'People',description:'The many lives of the archipelago, and the customs that make each people their own.',icon:'leaf'},creature:{name:'Beasts & companions',short:'Creature',description:'Small lives that travel beside you, and great beasts that carry the load.',icon:'paw'},culture:{name:'Life & lore',short:'Life & lore',description:'The things islanders know: moons, money, magic, promises, and a place by the fire.',icon:'moon'},power:{name:'Powers & factions',short:'Power',description:'The institutions, guilds, and living powers whose influence crosses the water.',icon:'shield'}};

Object.assign(categories,{
 trade:{name:'Trade & wages',short:'Trade',description:"What a day's work is worth, and what every shore makes, sells, and needs.",icon:'compass'},
 gods:{name:'Gods & powers',short:'God',description:'The gods islanders name, honor, and argue with.',icon:'moon'},
 houses:{name:'Noble houses',short:'House',description:'Names, banners, and the obligations that travel with them.',icon:'shield'},
 'savage-lords':{name:'Savage Lords',short:'Savage Lord',description:'The great living powers of the wild world.',icon:'paw'},
 foes:{name:'Foes',short:'Foe',description:'Warbands, raiding tribes, and the old powers they serve.',icon:'shield'},
 outlaws:{name:'Outlaws',short:'Outlaw',description:'Free sails, wanted names, and lives beyond the Charter.',icon:'compass'},
 folk:{name:'Notable folk',short:'Notable person',description:'The people whose names travel farther than their ships.',icon:'leaf'},
 history:{name:'History',short:'History',description:'The past as an islander learns it, from the old stories to 175 EC.',icon:'map'}
});
const paths={map:'<path d="m13 14 14-5 14 5 14-5v38l-14 5-14-5-14 5Zm14-5v38m14-33v38"/><path d="m18 24 5-2m10 8 5 2m8 7 5-2"/>',leaf:'<path d="M32 53V29M31 42C11 41 11 20 11 20s23 0 20 22Zm2-8C52 33 53 10 53 10S31 13 33 34Z"/><path d="m16 26 15 16m16-25-14 17"/>',paw:'<ellipse cx="32" cy="42" rx="15" ry="11"/><ellipse cx="15" cy="24" rx="6" ry="8" transform="rotate(-23 15 24)"/><ellipse cx="28" cy="17" rx="5" ry="8"/><ellipse cx="42" cy="19" rx="5" ry="8" transform="rotate(18 42 19)"/><ellipse cx="52" cy="30" rx="5" ry="7" transform="rotate(33 52 30)"/>',moon:'<path d="M44 10A23 23 0 1 0 54 46 23 23 0 0 1 44 10Z"/><path d="m48 17 2 5 5 2-5 2-2 5-2-5-5-2 5-2Z"/><circle cx="20" cy="47" r="2"/>',shield:'<path d="m32 7 21 8v17c0 14-21 25-21 25S11 46 11 32V15Z"/><path d="M32 15v32M20 28h24m-18-6 6-7 6 7m-12 18 6 7 6-7"/>',compass:'<circle cx="32" cy="32" r="24"/><circle cx="32" cy="32" r="19" stroke-dasharray="1 5"/><path d="m32 4 5 23 23 5-23 5-5 23-5-23-23-5 23-5Z"/>',wing:'<path d="M32 52V27C23 12 8 10 8 10s-1 25 24 29C57 35 56 10 56 10S41 12 32 27Z"/><path d="m14 18 18 16 18-16M17 29l15 10 15-10M26 51h12"/>',flower:'<path d="M32 54V33m0 13c-12 0-15-9-15-9s12-2 15 9Zm0-6c11 0 15-10 15-10S34 28 32 40Z"/><path d="M32 29C12 39 9 21 23 19 10 7 29 1 32 15 39 1 55 10 42 20 57 23 49 39 32 29Z"/><circle cx="32" cy="23" r="5"/>',lampet:'<path d="M13 43c-4-14 1-29 15-31 18-3 24 10 20 22 11 0 9 9-1 10-9 12-28 12-34-1Z"/><path d="m15 36-8-1m8 5-9 2m40-6 9-1m-9 5 10 2M24 47l-7 5m21-5 8 5"/><circle cx="24" cy="26" r="2"/><circle cx="39" cy="26" r="2"/><path d="m28 34 4 3 4-3m-4 3v4"/><path d="m31 10 3 5-3 5-3-5Z"/>'};
paths.book='<path d="M7 12c10-4 18-3 25 2 7-5 15-6 25-2v40c-10-4-18-3-25 2-7-5-15-6-25-2Zm25 2v40"/>' ;
function icon(name,cls=''){return `<svg class="${cls}" viewBox="0 0 64 64" aria-hidden="true">${paths[name]||paths.compass}</svg>`}
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fold=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
const storageKey='kalvatar-reading-list-v1';
let rumors=[],timeline=[],entries=[],byId={},saved=new Set(),readingStorage=true,toastTimer,limit=18,currentCategory='all',directoryQuery='',directorySort='az',directorySortChosen=false,directoryKind='',directoryRegion='',mapZoom=1,mapX=0,mapY=0,mapMove=false;
try{const data=JSON.parse(localStorage.getItem(storageKey)||'[]');if(Array.isArray(data))saved=new Set(data.filter(x=>typeof x==='string'))}catch(e){readingStorage=false}
function toast(text){$('#toast').textContent=text;$('#toast').classList.add('visible');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('#toast').classList.remove('visible'),3800)}
function updateSavedCount(){$('#saved-count').textContent=saved.size}
function saveList(){try{localStorage.setItem(storageKey,JSON.stringify([...saved]));readingStorage=true}catch(e){readingStorage=false}updateSavedCount()}
function setNavigation(active){document.querySelectorAll('[data-nav]').forEach(a=>{const yes=a.dataset.nav===active;a.classList.toggle('active',yes);if(yes)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')})}

function visibleCategories(){return Object.entries(categories).filter(([id])=>entries.some(e=>e.category===id))}
function renderMainNavigation(){
 const item=(id,href,label,glyph,count)=>`<a href="${href}" data-nav="${id}"><span class="nav-icon">${icon(glyph)}</span>${label}${count===undefined?'':`<span class="nav-count" id="${id}-count">${count}</span>`}</a>`;
 $('#main-nav').innerHTML=item('home','#','The threshold','compass')+item('atlas','#atlas','World atlas','map')+item('library','#library',Pack2.text('Library','Biblioteca'),'book',window.AtlasLibrary?.count||0)+item('adventurers','#adventurers',Pack2.text('Adventurers','Aventureros'),'shield')+item('campaigns',document.querySelector('meta[name=campaigns-url]').content,Pack2.text('Campaigns','Campañas'),'book')+item('all','#browse','All entries','map',entries.length)+'<div class="nav-divider"></div>'+visibleCategories().map(([id,c])=>item(id,'#category/'+id,esc(c.name),c.icon,entries.filter(e=>e.category===id).length)).join('')+'<div class="nav-divider"></div>'+(rumors.length?item('rumors','#rumors','Rumors','moon',rumors.length):'')+(timeline.length?item('timeline','#timeline','Timeline','map',timeline.length):'')+item('saved','#saved','Reading list','leaf',saved.size);
}

function closeMenu(){$('#sidebar').classList.remove('open');$('#mobile-backdrop').classList.remove('visible');$('#menu-toggle').setAttribute('aria-expanded','false')}
function mapSvg(uid){return `<svg viewBox="0 0 1371 2078" preserveAspectRatio="none" role="img" aria-label="The original Kalvatar world chart: Assios to the north, the Northern Frontier, Central Heartland, Southern Wilds, and Icy Expanse to the south."><defs><filter id="land-${uid}" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB"><feFlood flood-color="#1c465e"/><feBlend in2="SourceGraphic" mode="difference"/><feColorMatrix type="matrix" values="0 0 0 0 .72 0 0 0 0 .73 0 0 0 0 .55 4 4 4 0 -.4"/></filter></defs><image href="assets/world-chart-ink.webp" width="1371" height="2078"/></svg>`}
function articleCard(e,illustrated=false){
 if(!e)return '';if(!Pack2.canRead(e.id))return Pack2.lockedCard();
 const glyph=e.id==='aethyn'?'wing':e.id==='lampet'?'lampet':e.id==='florians'?'flower':categories[e.category].icon;
 const art=e.illustration||((illustrated||e.category==='houses')?articleImages(e).find(a=>a.kind!=='plate'):null);
 const visual=art?`<div class="entry-illustration has-art"><img src="${esc(art.thumb)}" alt="" loading="lazy" decoding="async" width="480" height="320"></div>`:illustrated?`<div class="entry-illustration ${e.category}">${icon(glyph)}<span class="mono">FIELD NOTES / ${esc(e.region.toUpperCase())}</span></div>`:'';
 return `<a class="entry-card" href="#entry/${e.id}">${visual}<div class="entry-card-copy"><span class="entry-type">${e.creatureKind?(e.creatureKind==='working'?'Working beast':e.creatureKind==='companion'?'Companion':'Saurian'):categories[e.category].short}</span><h3>${esc(e.title)} ${Pack2.newBadge(e.id)}</h3>${e.saurianParent?`<span class="entry-native">${esc(e.aliases?.[0]||e.subtitle.split(' · ')[0])}</span>`:''}<p>${esc(e.summary)}</p><div class="entry-card-bottom"><span>${esc(e.category==='gods'&&currentCategory==='gods'?godWorshipLabel(e):e.region)}</span><span aria-hidden="true">↗</span></div></div></a>`;
}
// Existing portraits and seats are explicitly labelled as related artwork, never as replacement heraldry.
const houseRelatedArt={"house-alastor":["hyacinth-alastor"],"house-blackstrand":["maera-blackstrand"],"house-faust":["johann-faust"],"house-holst":["edran-holst","reinhardt-holst"],"house-kaldmark":["kaldmark","runa-kaldmark"],"house-sunforge":["aurelion"],"house-veldane":["ottilie-veldane"],"house-wingate":["thorne-estate"]};
function articleImages(e){
 const own=[e.illustration,...(e.gallery||[])].filter(Boolean);
 if(e.category!=='houses')return own;
 const seen=new Set(own.map(a=>a.full||a.src));
 for(const id of houseRelatedArt[e.id]||[]){
  if(!Pack2.canRead(id))continue;
  const source=byId[id];
  if(!source)continue;
  const a=source.illustration||source.gallery?.find(x=>x.kind!=='plate');
  if(!a||seen.has(a.full||a.src))continue;
  seen.add(a.full||a.src);
  own.push({...a,label:source.title,caption:Pack2.text('Related illustration: ','Ilustración relacionada: ')+(a.caption||source.title)});
 }
 return own;
}
const articleArtSizes='(max-width: 720px) calc(100vw - 36px), (max-width: 1180px) calc(100vw - 260px), 1100px';
function articleArtSources(a){
 return `src="${esc(a.src)}" srcset="${esc(a.thumb)} 480w, ${esc(a.src)} 960w, ${esc(a.full)} ${a.width}w" sizes="${articleArtSizes}"`;
}
function articleArtFigure(e,a,index,showLabel=false){
 const label=esc(a.label||e.title);
 const openLabel=Pack2.text('Enlarge illustration of','Ampliar ilustración de');
 const hint=Pack2.text('View illustration ⤢','Ver ilustración ⤢');
 return `<figure class="article-art${a.kind==='plate'?' field-guide-plate':''}"><button class="article-art-open" data-open-art="${e.id}" data-art-index="${index}" aria-label="${openLabel} ${label}"><img style="aspect-ratio:${Number(a.width)}/${Number(a.height)}" ${articleArtSources(a)} width="${a.width}" height="${a.height}" alt="${esc(a.alt)}" decoding="async" loading="lazy"><span class="art-open-hint" aria-hidden="true">${hint}</span></button><figcaption>${showLabel?`<strong>${label}</strong><br>`:''}${esc(a.caption)}</figcaption></figure>`;
}
function articleArtwork(e){
 const placements=artSectionsByEntry.get(e.id);
 const sections=new Map(), gallery=[], plates=[];
 let cover;
 const seen=new Set();
 for(const [index,a] of articleImages(e).entries()){
  if(seen.has(a.full))continue;
  seen.add(a.full);
  if(!cover&&a.kind!=='plate'){
   cover={a,index};
   gallery.push(cover);
   continue;
  }
  const filename=a.full.split('/').pop().replace(/-1536\.webp$/,'');
  const section=placements?.get(filename);
  // Translated sections follow the source order. Match an unchanged title first.
  let sectionIndex=section?e.sections.findIndex(s=>s.title===section.title):-1;
  if(sectionIndex===-1&&section&&e._translated){
   const translated=e.sections[section.index];
   if(translated&&!['Rumors','Rumores'].includes(translated.title))sectionIndex=section.index;
  }
  if(sectionIndex>=0){
   const figure=articleArtFigure(e,a,index,true);
   sections.set(sectionIndex,(sections.get(sectionIndex)||'')+figure);
  }else{
   (a.kind==='plate'?plates:gallery).push({a,index});
  }
 }
 return {cover,sections,gallery,plates};
}
function articleGallery(e,photos){
 if(!photos.length)return '';
 const goldwind=e.id==='goldwind';
 const eyebrow=goldwind?Pack2.text('SCENES FROM THE CITY','ESCENAS DE LA CIUDAD'):Pack2.text('THE ILLUSTRATED ATLAS','EL ATLAS ILUSTRADO');
 const heading=goldwind?Pack2.text('Everyday Goldwind.','La vida en Ventoro.'):Pack2.text('In pictures.','En imágenes.');
 const intro=goldwind?Pack2.text('Beyond the Council halls and the harbor fortunes, the lower streets have their own stories.','Más allá del Consejo y las fortunas del puerto, las calles bajas tienen sus propias historias.'):Pack2.text('A closer look at the places, people, and stories of this entry.','Una mirada más cercana a los lugares, personajes e historias de esta entrada.');
 return `<section id="article-gallery" class="atlas-photo-gallery" aria-label="${esc(Pack2.text(`Illustrations of ${e.title}`,`Ilustraciones de ${e.title}`))}"><div class="section-title"><div><p class="eyebrow">${eyebrow}</p><h2>${heading}</h2></div></div><p class="atlas-gallery-intro">${intro}</p><div class="atlas-gallery-grid">${photos.map(({a,index})=>articleArtFigure(e,a,index,true)).join('')}</div></section>`;
}
function articleFieldPlates(e,plates){
 if(!plates.length)return '';
 return `<section id="article-plates" class="field-guide-gallery" aria-labelledby="field-guide-title"><div class="section-title"><div><p class="eyebrow">THE NATURALIST’S NOTES</p><h2 id="field-guide-title">In the field guide.</h2></div></div>${plates.map(({a,index})=>articleArtFigure(e,a,index)).join('')}</section>`;
}
function openIllustration(id,index=0){
 const e=byId[id],a=e?articleImages(e)[index]:null;if(!a||!Pack2.canRead(id))return;
 $('#illustration-kicker').textContent=a.kind==='plate'?'THE FIELD GUIDE OF KALVATAR':categories[e.category].name.toUpperCase()+' OF KALVATAR';$('#illustration-title').textContent=a.label||e.title;$('#illustration-image').src=a.full;$('#illustration-image').alt=a.alt;$('#illustration-caption').textContent=a.caption;$('#illustration-original').href=a.full;
 if(!$('#illustration-dialog').open)$('#illustration-dialog').showModal();
}
function articleCollection(e){
 if(!e.children?.length)return '';
 if(e.category==='foes'){
  const heading=e.id==='gnoll-warbands'?'The Warbands':'The Tribes';
  return `<section class="section" aria-labelledby="foe-collection-title"><div class="section-title"><div><p class="eyebrow">FOES OF KALVATAR</p><h2 id="foe-collection-title">${heading}</h2></div></div><div class="entry-grid">${e.children.map(id=>articleCard(byId[id])).join('')}</div></section>`;
 }
 return `<section class="saurian-catalogue" aria-labelledby="saurian-catalogue-title"><div class="section-title"><div><p class="eyebrow">THE FIELD GUIDE / THE LIVING SOUTH</p><h2 id="saurian-catalogue-title">Seventeen kinds.<br><em>A living south.</em></h2></div></div><p class="section-deck">From the household courtyard to the open sky. Meet each kind by its Common and Kalvatari names.</p><div class="entry-grid saurian-grid">${e.children.map(id=>articleCard(byId[id],true)).join('')}</div></section>`;
}
function atlasOrnament(){
 return '<div class="atlas-ornament" aria-hidden="true"><span>✦</span><span>✦</span><span>✦</span></div>';
}
function renderHome(){
 setNavigation('home');$('#breadcrumb').innerHTML='The world <span>/</span> An explorer’s guide';
 $('#content').innerHTML=`<div class="content-wrap home-wrap">
 <div class="edition-line"><span>THE CHARTED ISLES</span><span class="edition-star" aria-hidden="true">✦</span><span>AN ORIGINAL WORLD BY KAFEII</span></div>
 <button class="home-atlas-search" type="button"><span aria-hidden="true">⌕</span> ${Pack2.text('Search the Atlas','Buscar en el Atlas')}</button>
 <section class="hero hero-port" aria-labelledby="hero-heading">
  <img class="hero-scene" src="assets/scenes/harbor-v1-1536.webp" srcset="assets/scenes/harbor-v1-960.webp 960w, assets/scenes/harbor-v1-1536.webp 1536w" sizes="(max-width:720px) 100vw, calc(100vw - 280px)" width="1536" height="1024" alt="A sunlit island harbor: barefoot travelers in flowing clothes, market awnings, and cream-sailed ships on turquoise water." fetchpriority="high" decoding="async">
  <div class="hero-copy"><p class="eyebrow"><span class="star" aria-hidden="true">✦</span> A WORLD BETWEEN SALT AND STARS</p><h1 id="hero-heading">Every island<br>has <em>a story.</em></h1><p class="hero-description">A sail on the horizon. A stranger at the tea table. A small light waiting on the dock.<br>Find your way into Kalvatar.</p><div class="hero-actions"><a class="button cream" href="#atlas">Unfold the atlas <span aria-hidden="true">↗</span></a><button class="text-link" data-random>Follow a thread <span aria-hidden="true">⤨</span></button></div></div>
  <span class="hero-corner">ARGENTUS / 175 EC</span><div class="hero-seal" aria-hidden="true">${icon('compass')}<span>LET CURIOSITY<br>BE YOUR COMPASS</span></div>
  <div class="hero-footnote"><span>FIELD NOTES FROM THE ARCHIPELAGO</span><span aria-hidden="true">— &nbsp; THE VOYAGE BEGINS HERE</span></div>
 </section>
 <div class="stats-strip"><div class="stat"><strong>5,800</strong><span>ISLANDS, GIVE<br>OR TAKE A TIDE</span></div><div class="stat"><strong>1 in 6</strong><span>ISLANDS WITHIN<br>THE COUNCIL’S REACH</span></div><div class="stat"><strong>2 moons</strong><span>TO GUIDE YOU<br>THROUGH THE DARK</span></div></div>
 ${atlasOrnament()}
 <section class="home-paths" aria-labelledby="home-paths-title">
  <h2 class="atlas-cartela" id="home-paths-title">${Pack2.text('Explore the Atlas','Explora el Atlas')}</h2>
  <nav aria-labelledby="home-paths-title">
   <a href="#start">${icon('compass')}${Pack2.text('Start here','Empieza aquí')}</a>
   <a href="#adventurers">${icon('shield')}${Pack2.text('Adventurers','Aventureros')}</a>
   <a href="#library">${icon('book')}${Pack2.text('Library','Biblioteca')}</a>
  </nav>
 </section>
 ${atlasOrnament()}
 <section class="section bestiary-shelf" aria-labelledby="small-wonders-heading"><div class="section-title"><div><p class="eyebrow">THE FIELD GUIDE / BEASTS & COMPANIONS</p><h2 id="small-wonders-heading">A little company.<br><em>A world of wonders.</em></h2></div><a class="text-link" href="#category/creature">Meet the creatures <span aria-hidden="true">→</span></a></div><p class="section-deck">Some warm your tea. Some carry your home. All have a place in island life.</p><div class="entry-grid creature-feature-grid">${['lampet','teacup-moth','chartback-tortoise','grommoth'].map(id=>articleCard(byId[id],true)).join('')}</div></section>
 <nav class="category-band" aria-label="Explore the atlas by subject">${visibleCategories().map(([id,c],i)=>`<a class="category-tile" href="#category/${id}"><span class="category-number">${String(i+1).padStart(2,'0')}</span>${icon(c.icon)}<strong>${c.name}</strong><span class="mono">${entries.filter(e=>e.category===id).length} ENTRIES <span aria-hidden="true">↗</span></span></a>`).join('')}</nav>
 <section class="chart-invitation" aria-labelledby="chart-invitation-title"><a class="chart-invitation-image" href="#atlas" aria-label="Open the world atlas">${mapSvg('invitation')}<span class="chart-compass" aria-hidden="true">${icon('compass')}</span></a><div class="chart-invitation-copy"><p class="eyebrow">A CHARTWRIGHT’S INVITATION</p><h2 id="chart-invitation-title">The sea between<br><em>everything.</em></h2><p>From the northern strait to the far ice, every crossing leads to another story. Unfold the original world chart and choose a shore.</p><a class="button" href="#atlas">Choose your next shore <span aria-hidden="true">↗</span></a></div></section>
 <section class="section"><div class="section-title"><div><p class="eyebrow">THE PEOPLE WHO CALL IT HOME</p><h2>Many shores.<br><em>Many ways to belong.</em></h2></div><a class="text-link" href="#category/people">Explore the peoples <span aria-hidden="true">→</span></a></div><div class="entry-grid home-feature-grid">${['tarvan','vorthani','pocchin'].map(id=>articleCard(byId[id],true)).join('')}</div></section>
 <section class="reading-trails" aria-label="A traveler’s shelf"><a href="#entry/companions"><span class="mono">01 / A LITTLE COMPANY</span><h3>Find someone small.</h3><p>Meet the companions that share island lives.</p><span aria-hidden="true">↗</span></a><a href="#entry/coinage"><span class="mono">02 / BEFORE YOU SET SAIL</span><h3>Learn the everyday.</h3><p>Coins, customs, and a place beside the fire.</p><span aria-hidden="true">↗</span></a><a href="#entry/saurians"><span class="mono">03 / THE LIVING SOUTH</span><h3>Follow the saurians.</h3><p>Seventeen kinds, from the table to the sky.</p><span aria-hidden="true">↗</span></a></section>
 <div class="discovery"><article class="quote-feature"><span class="quote-flower" aria-hidden="true">${icon('flower')}</span><p class="eyebrow">FROM THE MARGINS / THE FLORIANS</p><blockquote>“A whole life,<br>from dawn to dusk.”</blockquote><p>Not every story needs centuries. Meet the day-flowers, small kin of the Liriath who live entirely in the now.</p><a class="text-link" href="#entry/florians">Meet the Florians <span aria-hidden="true">→</span></a></article><section class="questions"><p class="eyebrow">BEGIN WITH A QUESTION</p><a class="question-link" href="#entry/king-tide">Why does the sea rise?<span aria-hidden="true">↗</span></a><a class="question-link" href="#entry/sea-pacts">Who keeps a harbor safe?<span aria-hidden="true">↗</span></a><a class="question-link" href="#entry/hospitality">What do you owe a stranger?<span aria-hidden="true">↗</span></a></section></div>
 </div>`;
 $('.home-atlas-search').addEventListener('click',openSearch);
}
function directoryFrontispiece(cat){
 const c=categories[cat];if(!c)return '';
 const image=cat==='creature'?'assets/creatures/lampet-v1-960.webp':cat==='people'?byId.tarvan.illustration.src:cat==='place'?'assets/scenes/harbor-v1-960.webp':null;
 return `<div class="directory-frontispiece ${image?'with-image':''}" aria-hidden="true">${image?`<img src="${image}" alt="" width="960" height="640">`:icon(c.icon)}<span class="folio-stamp">${icon(c.icon)}</span></div>`;
}
// Search lives in search.js (ranking, aliases, accents, typos, names in the other language).
function matches(e,q){return AtlasSearch.matches(e,q)}
const regionNames=['Northern Frontier','Central Heartland','Southern Wilds','Icy Expanse','The Sea','Below'];
// Documented regional religious associations, not divine residence or exclusive worship.
// Source: public Atlas articles named by each key; all-land associations are used only for explicitly widespread traditions.
// Volvieg includes historic worship and warding, not a claim of modern popularity; Mhavros is feared and worshipped in the deeps.
const pantheonWorshipRegions={
 "abysm": [
  "Southern Wilds"
 ],
 "cael-the-vintner": [
  "Northern Frontier",
  "Central Heartland",
  "Southern Wilds",
  "Icy Expanse"
 ],
 "castellyn-the-open-hearth": [
  "Northern Frontier",
  "Central Heartland",
  "Southern Wilds",
  "Icy Expanse"
 ],
 "drowning-mother": [
  "Icy Expanse",
  "The Sea"
 ],
 "elcifer": [
  "Central Heartland"
 ],
 "eliol": [
  "Central Heartland"
 ],
 "eo": [
  "Northern Frontier",
  "Central Heartland",
  "Southern Wilds",
  "Icy Expanse"
 ],
 "ezra": [
  "The Sea"
 ],
 "green-fire": [
  "Southern Wilds"
 ],
 "hunger-that-warms": [
  "Southern Wilds"
 ],
 "idel": [
  "Northern Frontier",
  "Central Heartland",
  "Southern Wilds",
  "Icy Expanse"
 ],
 "iliriel-the-perfect-form": [
  "Central Heartland"
 ],
 "khagun-the-rotmother": [
  "Central Heartland"
 ],
 "law-the-sun-king": [
  "Northern Frontier"
 ],
 "lilim": [
  "The Sea"
 ],
 "liora-of-the-open-heart": [
  "Central Heartland"
 ],
 "maela-the-mender": [
  "Northern Frontier",
  "Central Heartland",
  "Southern Wilds",
  "Icy Expanse"
 ],
 "magnus": [
  "Northern Frontier",
  "Central Heartland"
 ],
 "memnara-the-unbroken-thread": [
  "Northern Frontier",
  "Central Heartland",
  "Southern Wilds",
  "Icy Expanse"
 ],
 "mhavros": [
  "The Sea"
 ],
 "okram": [
  "Northern Frontier",
  "Central Heartland",
  "Southern Wilds",
  "Icy Expanse",
  "The Sea"
 ],
 "oorah": [
  "Icy Expanse"
 ],
 "quiet-door": [
  "Below"
 ],
 "rhor": [
  "Central Heartland"
 ],
 "sevrin-the-chainbreaker": [
  "Southern Wilds"
 ],
 "sruth-the-whisper-in-coin": [
  "Northern Frontier",
  "Central Heartland",
  "Southern Wilds",
  "Icy Expanse"
 ],
 "stormcaller-vael": [
  "The Sea"
 ],
 "tholmar-the-star-wake": [
  "Southern Wilds",
  "The Sea"
 ],
 "veriden-the-oathkeeper": [
  "Central Heartland"
 ],
 "volvieg": [
  "Icy Expanse"
 ],
 "kyrrathul": [
  "Central Heartland"
 ],
 "galdrhun": [
  "Central Heartland"
 ],
 "zhaimorra": [
  "Southern Wilds"
 ],
 "rhazgaul": [
  "Southern Wilds"
 ]
};
function godWorshipRegions(e){return Object.hasOwn(pantheonWorshipRegions,e.id)?pantheonWorshipRegions[e.id]:[]}
function directoryRegionMatches(e,region,category){
 if(!region)return true;
 if(category==='gods')return region==='@undocumented'?godWorshipRegions(e).length===0:godWorshipRegions(e).includes(region);
 return e.region===region||e.region==='All regions'||!!e.regions?.includes(region);
}
function godWorshipLabel(e){
 const regions=godWorshipRegions(e);
 return regions.length?Pack2.text('Documented: ','Documentado: ')+regions.map(r=>Pack2.text(r)).join(' · '):Pack2.text('Regional presence not recorded','Presencia regional sin registrar');
}
const creatureKinds={companion:'Companions',working:'Working beasts',saurian:'Saurians'};

const divineData=window.AtlasDivinityData||{groups:[],rivals:[],types:{}};
const divineTypeNames={overview:['Reference','Referencia'],greater:['Greater God','Dios mayor'],aspect:['Primordial Aspect','Aspecto primordial'],archfey:['Archfey','Archifata'],dragon:['First Dragon','Primer dragón'],named:['Named God','Dios nombrado']};
const divT=(en,es)=>Pack2.text(en,es);
const divLoc=o=>divT(o.en,o.es);
const divFact=(e,re)=>String((e.facts||[]).find(([k])=>re.test(k))?.[1]||'').replace(/\[\[([^|\]]+)(?:\|[^\]]+)?\]\]/g,'$1');
const divFields=e=>({alignment:divFact(e,/^(Alignment|Alineamiento)$/i),domain:divFact(e,/^(Domains|Dominios|It holds|Holds|Abarca)$/i),people:divFact(e,/(?:people$|^Su gente$|^Sus fieles$|^Seguidores$)/i),worship:divFact(e,/^(Worship|Culto|Veneración)$/i)});
function divineTypes(e){const ts=Object.keys(divineData.types).filter(k=>divineData.types[k].includes(e.id));return ts.length?ts:['named']}
function divineWorship(e){
 if(e.id==='hask-the-red-hand')return 'none';
 if(e.id==='sevrin-the-chainbreaker')return 'regional';
 if(['asmodul','naxithe-the-dream-eater','ungoreth-the-hollow-hunger'].includes(e.id))return 'forbidden';
 if(['abysm','elisse','elros','korthax-the-iron-crown','saelthar-the-cold-throne','sruth-the-whisper-in-coin','vautun-the-ledger-keeper','venkovolkos'].includes(e.id))return 'hidden';
 if(['chaos','orphanos','mhavros','volvieg','khagun-the-rotmother'].includes(e.id))return 'feared';
 return 'unrecorded';
}
const divineWorshipNames={regional:['Regionally forbidden (Imperium)','Prohibido regionalmente (Imperio)'],forbidden:['Explicitly forbidden','Explícitamente prohibido'],hidden:['Private or hidden worship','Culto privado u oculto'],feared:['Feared, warded against or appeased','Temido, conjurado o apaciguado'],none:['No worship','Sin culto'],unrecorded:['No special restriction recorded','Sin restricción especial registrada']};
const divReadable=id=>!!byId[id]&&Pack2.canRead(id);
const divGroups=()=>divineData.groups.filter(g=>g.members.every(divReadable)&&(!g.source||divReadable(g.source)));
const divRivals=()=>divineData.rivals.filter(r=>divReadable(r.a)&&divReadable(r.b));
const divLinks=ids=>ids.filter(divReadable).map(id=>'<a class="wiki-link" href="#entry/'+esc(id)+'">'+esc(byId[id].title)+'</a>').join(' · ');
const divStatus=status=>status==='documented'?divT('Documented association','Asociación documentada'):status==='counterpart'?divT('Thematic counterpart','Contraparte temática'):divT('Proposed affinity','Afinidad propuesta');
const divOppositionStatus=status=>status==='documented'?divT('Documented opposition','Oposición documentada'):divStatus(status);
const divKind=kind=>kind==='pantheon'?divT('Pantheon','Panteón'):kind==='alliance'?divT('Alliance / affinity','Alianza / afinidad'):divT('Court circle','Círculo de cortes');
let divineFilters={};
function divineFilterMatches(e,filters){
 const f=divFields(e);
 return (!filters.alignment||f.alignment===filters.alignment)&&(!filters.domain||fold(f.domain).includes(fold(filters.domain)))&&(!filters.people||fold(f.people).includes(fold(filters.people)))&&(!filters.type||divineTypes(e).includes(filters.type))&&(!filters.worship||divineWorship(e)===filters.worship)&&(!filters.group||divGroups().some(g=>g.id===filters.group&&g.members.includes(e.id)))&&(!filters.relation||divRivals().some(r=>(r.a===e.id||r.b===e.id)&&r.status===filters.relation));
}
function divineControls(){
 const visible=entries.filter(e=>e.category==='gods'&&divReadable(e.id));
 const opts=(items)=>items.map(([v,l])=>'<option value="'+esc(v)+'">'+esc(l)+'</option>').join('');
 const select=(k,label,items)=>'<label>'+esc(label)+'<select data-divine-filter="'+k+'" aria-label="'+esc(label)+'"><option value="">'+esc(divT('Any','Cualquiera'))+'</option>'+opts(items)+'</select></label>';
 const input=(k,label)=>'<label>'+esc(label)+'<input type="search" data-divine-filter="'+k+'" aria-label="'+esc(label)+'"></label>';
 const align=[...new Set(visible.map(e=>divFields(e).alignment).filter(Boolean))].sort().map(x=>[x,x]);
 return '<div class="directory-refinements divine-filters">'+select('alignment',divT('Alignment','Alineamiento'),align)+input('domain',divT('Domain','Dominio'))+input('people',divT('Followers / peoples','Seguidores / pueblos'))+select('type',divT('Type of power','Tipo de poder'),Object.entries(divineTypeNames).map(([k,v])=>[k,divT(...v)]))+select('worship',divT('Worship status','Estado del culto'),Object.entries(divineWorshipNames).map(([k,v])=>[k,divT(...v)]))+select('group',divT('Pantheon or alliance','Panteón o alianza'),divGroups().map(g=>[g.id,divLoc(g.name)]))+select('relation',divT('Opposition','Oposición'),['documented','counterpart','proposed'].map(k=>[k,divOppositionStatus(k)]))+'</div>';
}
const sacredIdentity=window.AtlasSacredIdentity||{pantheons:{},triads:{}};
function sacredMark(g){
 const v=sacredIdentity.pantheons[g.id];if(!v)return '';
 return '<div class="sacred-mark" aria-label="'+esc(divLoc(v.symbol))+'" role="img"><svg viewBox="0 0 100 100" aria-hidden="true" fill="none" stroke="#D5B779" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">'+v.glyph+'</svg></div>';
}
function sacredGuide(g){
 const v=sacredIdentity.pantheons[g.id]||sacredIdentity.triads[g.id];if(!v)return '';
 const fields=[['Symbol','Símbolo','symbol'],['Ceremonial colors','Colores ceremoniales','colors'],['Vestments','Vestimentas','vestments'],['Materials','Materiales','materials'],['Sacred architecture','Arquitectura sagrada','architecture'],['Recognizing a devotee','Reconocer a un devoto','recognition']];
 const colors=v.palette?'<div class="sacred-palette" aria-hidden="true">'+v.palette.map(c=>'<span style="background-color:'+esc(c)+'"></span>').join('')+'</div>':'';
 return '<details class="sacred-guide"><summary>'+esc(divT('Sacred visual identity','Identidad visual sagrada'))+'</summary><p class="sacred-note">'+esc(divT('Proposed design vocabulary; not proof of a shared clergy or new historical sites.','Vocabulario visual propuesto; no demuestra la existencia de un clero común ni de nuevos sitios históricos.'))+'</p>'+colors+'<dl>'+fields.filter(x=>v[x[2]]).map(([en,es,k])=>'<dt>'+esc(divT(en,es))+'</dt><dd>'+esc(divLoc(v[k]))+'</dd>').join('')+'</dl></details>';
}
function divineGroupCard(g){return '<article class="entry-card divine-group">'+sacredMark(g)+'<div class="entry-card-copy"><span class="entry-type">'+esc(divKind(g.kind))+' · '+esc(divStatus(g.status))+'</span><h3>'+esc(divLoc(g.name))+'</h3><p>'+esc(divLoc(g.description))+'</p><p class="divine-members">'+divLinks(g.members)+'</p>'+(g.source?'<p>'+esc(divT('Source: ','Fuente: '))+divLinks([g.source])+'</p>':'')+sacredGuide(g)+'<button type="button" class="text-link" data-divine-group="'+esc(g.id)+'">'+esc(divT('Explore members','Explorar miembros'))+' →</button></div></article>'}
const sacredOrders=window.AtlasSacredOrders||{version:1,records:[]};
const sacredRecordKinds={order:['Orders, clergy & fellowships','Órdenes, clero y cofradías'],rite:['Ceremonies & holy days','Ceremonias y días sagrados'],journey:['Pilgrimages & sacred journeys','Peregrinaciones y viajes sagrados'],object:['Ritual objects & relic concepts','Objetos rituales y conceptos de reliquias'],dispute:['Doctrinal disputes, taboos & prohibitions','Disputas doctrinales, tabúes y prohibiciones']};
const sacredFieldNames={ranks:['Ranks & roles','Rangos y funciones'],initiation:['Initiation','Iniciación'],duties:['Duties','Deberes']};
function sacredRecords(id){
 return sacredOrders.records.filter(r=>r.patrons.every(divReadable)&&r.sources.every(divReadable)&&(!id||r.patrons.includes(id)||r.sources.includes(id)));
}
function sacredRecordCard(r){
 return '<article class="entry-card sacred-record"><div class="entry-card-copy"><span class="entry-type">'+esc(r.status==='documented'?divT('Documented basis','Base documentada'):divT('Proposed lore','Lore propuesto'))+'</span><h3>'+esc(divLoc(r.name))+'</h3><p>'+esc(divLoc(r.description))+'</p>'+(r.patrons.length?'<p>'+esc(divT('Patrons / associated powers: ','Patrones / poderes asociados: '))+divLinks(r.patrons)+'</p>':'')+(r.fields.length?'<dl>'+r.fields.map(f=>'<dt>'+esc(divT(...sacredFieldNames[f.key]))+'</dt><dd>'+esc(divLoc(f.value))+'</dd>').join('')+'</dl>':'')+'<p class="sacred-source">'+esc(divT('Atlas references: ','Referencias del Atlas: '))+divLinks(r.sources)+'</p></div></article>';
}
function sacredOrdersCatalogue(id){
 const records=sacredRecords(id);if(!records.length)return '';
 return '<section class="section sacred-orders"><details class="sacred-orders-root"><summary>'+esc(divT('The Sacred Orders · Faith in practice','Las Órdenes Sagradas · La fe en práctica'))+'</summary><p>'+esc(divT('The islands share no single clerical hierarchy. Existing institutions, customary rites and theological proposals are distinguished here. A proposed rank, relic or journey is not a recorded fact, and a dispute is not automatically a heresy or crime.','Las islas no comparten una sola jerarquía sacerdotal. Aquí se distinguen instituciones existentes, ritos tradicionales y propuestas teológicas. Un rango, reliquia o viaje propuesto no es un hecho registrado, y una disputa no constituye automáticamente herejía ni delito.'))+'</p>'+Object.entries(sacredRecordKinds).map(([k,label])=>{const rows=records.filter(r=>r.kind===k);return rows.length?'<details class="sacred-orders-category"><summary>'+esc(divT(...label))+' ('+rows.length+')</summary><div class="entry-grid">'+rows.map(sacredRecordCard).join('')+'</div></details>':''}).join('')+'</details></section>';
}
function divineCatalogue(){
 const groups=divGroups(),rivals=divRivals();
 return '<section class="section divine-catalogue"><details><summary>'+esc(divT('The divine covenants · Pantheons & alliances','Los pactos divinos · Panteones y alianzas'))+'</summary><p>'+esc(divT('These are overlapping traditions and theological groupings. New names and proposed affinities are editorial proposals, not established divine treaties.','Son tradiciones y agrupaciones teológicas que pueden superponerse. Los nuevos nombres y afinidades propuestas son propuestas editoriales, no tratados divinos establecidos.'))+'</p>'+['pantheon','alliance','circle'].map(k=>'<h2>'+esc(k==='pantheon'?divT('Pantheons','Panteones'):k==='alliance'?divT('Alliances and affinities','Alianzas y afinidades'):divT('Other circles','Otros círculos'))+'</h2><div class="entry-grid">'+groups.filter(g=>g.kind===k).map(divineGroupCard).join('')+'</div>').join('')+'</details><details><summary>'+esc(divT('Divine oppositions & counterparts','Oposiciones y contrapartes divinas'))+'</summary><p>'+esc(divT('Opposed domains do not always imply personal enmity.','Los dominios opuestos no siempre implican enemistad personal.'))+'</p><div class="divine-rivals">'+rivals.map(r=>'<p><strong>'+divLinks([r.a])+' ↔ '+divLinks([r.b])+'</strong><br><small>'+esc(divOppositionStatus(r.status))+'</small> · '+esc(divLoc(r.reason))+'</p>').join('')+'</div></details></section>'+sacredOrdersCatalogue();
}
function divineProfile(e){
 if(e.category!=='gods'||!divReadable(e.id))return '';
 const f=divFields(e),gs=divGroups().filter(g=>g.members.includes(e.id)),rs=divRivals().filter(r=>r.a===e.id||r.b===e.id);
 const facts=[[divT('Individual sacred symbol','Símbolo sagrado individual'),divFact(e,/^(Symbol|Símbolo)$/i)],[divT('Nature','Naturaleza'),divineTypes(e).map(k=>divT(...divineTypeNames[k])).join(' · ')],[divT('Regional presence','Presencia regional'),godWorshipLabel(e)],[divT('Alignment','Alineamiento'),f.alignment],[divT('Domains','Dominios'),f.domain],[divT('Followers','Seguidores'),f.people],[divT('Worship','Culto'),f.worship||divT(...divineWorshipNames[divineWorship(e)])]];
 return '<section class="section divine-profile"><div class="section-title"><div><p class="eyebrow">'+esc(divT('RELIGIOUS INFLUENCE','INFLUENCIA RELIGIOSA'))+'</p><h2>'+esc(divT('Faith & divine ties','Fe y vínculos divinos'))+'</h2></div><a class="text-link" href="#category/gods">'+esc(divT('Explore the pantheon','Explorar el panteón'))+' →</a></div><div class="article-facts"><dl>'+facts.filter(x=>x[1]).map(([k,v])=>'<dt>'+esc(k)+'</dt><dd>'+esc(v)+'</dd>').join('')+'</dl></div>'+(gs.length?'<h3>'+esc(divT('Pantheons and affinities','Panteones y afinidades'))+'</h3>'+gs.map(g=>'<p><strong>'+esc(divLoc(g.name))+'</strong> · '+esc(divStatus(g.status))+'<br>'+divLinks(g.members.filter(id=>id!==e.id))+'</p>'+sacredGuide(g)).join(''):'')+(rs.length?'<h3>'+esc(divT('Oppositions and counterparts','Oposiciones y contrapartes'))+'</h3>'+rs.map(r=>'<p>'+divLinks([r.a===e.id?r.b:r.a])+' · '+esc(divOppositionStatus(r.status))+'<br>'+esc(divLoc(r.reason))+'</p>').join(''):'<p>'+esc(divT('No counterpart recorded yet.','Sin contraparte registrada por ahora.'))+'</p>')+'</section>'+sacredOrdersCatalogue(e.id);
}
// Public structured data can also be consumed by future RPG integrations.
window.AtlasDivinity={data:divineData,visualIdentity:sacredIdentity,sacredOrders,sacredRecords,profile:id=>{const e=byId[id];if(!e||e.category!=='gods'||!divReadable(id))return null;return {id,regions:godWorshipRegions(e),types:divineTypes(e),...divFields(e),worshipStatus:divineWorship(e),groups:divGroups().filter(g=>g.members.includes(id)),oppositions:divRivals().filter(r=>r.a===id||r.b===id)}}};

let directoryGallery=false;
function renderDirectory(cat='all',query='',savedOnly=false){
 directoryGallery=!savedOnly&&['creature','houses'].includes(cat);
 divineFilters={};currentCategory=cat;directoryQuery=query;limit=18;directorySort=['people','creature','houses'].includes(cat)?'illustrated':'az';directorySortChosen=false;directoryKind='';directoryRegion='';
 const title=savedOnly?'Your reading list':cat==='all'?'The collected atlas':categories[cat]?.name||'The collected atlas';
 const description=savedOnly?'Keep the threads you want to follow. Your reading list is saved in this browser.':cat==='all'?'An index of places, peoples, creatures, and customs. Every name is a way into another story.':categories[cat].description;
 setNavigation(savedOnly?'saved':cat);
 $('#breadcrumb').innerHTML='<a href="#">The world</a> <span>/</span> '+esc(title);
 const categoryNav=savedOnly?'':'<nav class="filter-row" aria-label="Article categories"><a href="#browse" class="'+(cat==='all'?'active':'')+'">All entries</a>'+visibleCategories().map(([id,c])=>'<a href="#category/'+id+'" class="'+(cat===id?'active':'')+'">'+c.name+'</a>').join('')+'</nav>';
 const kindFilter=cat==='creature'?'<label>Creature kind<select id="directory-kind" aria-label="Creature kind"><option value="">All creatures</option>'+Object.entries(creatureKinds).map(([id,name])=>'<option value="'+id+'">'+name+'</option>').join('')+'</select></label>':'';
 const regionTitle=cat==='gods'?Pack2.text('Regional religious presence','Presencia religiosa regional'):'Region';
 const refinements='<div class="directory-refinements">'+kindFilter+'<label>'+esc(regionTitle)+'<select id="directory-region" aria-label="'+esc(regionTitle)+'"><option value="">'+esc(Pack2.text('All regions'))+'</option>'+regionNames.map(name=>'<option value="'+esc(name)+'">'+esc(Pack2.text(name))+'</option>').join('')+(cat==='gods'?'<option value="@undocumented">'+esc(Pack2.text('Not regionally documented','Sin región documentada'))+'</option>':'')+'</select></label><button id="reset-filters" type="button" disabled>Reset filters</button></div>'+(cat==='gods'?'<p>'+esc(Pack2.text('Filter by documented worship, rites or religious traditions, not where a power lives. A deity may be honored elsewhere; unrecorded does not mean absent.','Filtra por culto, ritos o tradiciones religiosas documentadas, no por el lugar donde reside un poder. Una deidad puede ser honrada en otras regiones; sin registrar no significa ausente.'))+'</p>':'');
 const sortOptions=(['people','creature','houses'].includes(cat)?'<option value="illustrated">Illustrated first</option>':'')+'<option value="az">Title A to Z</option><option value="region">By region</option><option value="relevance">Best match</option>';
 $('#content').innerHTML='<div class="content-wrap"><div class="directory-heading">'+(savedOnly?'':directoryFrontispiece(cat))+'<div class="page-intro"><p class="eyebrow">THE LIVING ATLAS / '+(savedOnly?'YOUR FIELD NOTES':'ENCYCLOPEDIA')+'</p><h1>'+esc(title)+'</h1><p>'+esc(description)+'</p></div></div><div class="directory-tools"><label class="directory-search"><span aria-hidden="true">⌕</span><input id="directory-search" type="search" aria-label="Filter the article index" placeholder="Search by name, region, or something you remember…" value="'+esc(query)+'"></label>'+categoryNav+refinements+(cat==='gods'?divineControls():'')+'</div>'+(cat==='gods'?divineCatalogue():'')+'<div class="directory-status"><span class="mono" id="result-count" role="status" aria-live="polite"></span><label><span class="sr-only">Sort articles</span><select id="directory-sort" aria-label="Sort articles">'+sortOptions+'</select></label></div><div class="directory-view-toggle" role="group" aria-label="'+Pack2.text('Catalogue layout','Diseño del catálogo')+'"><button type="button" data-directory-view="standard" aria-pressed="'+String(!directoryGallery)+'">'+Pack2.text('Standard','Estándar')+'</button><button type="button" data-directory-view="gallery" aria-pressed="'+String(directoryGallery)+'">'+Pack2.text('Illustrated','Ilustrado')+'</button></div><div id="directory-results"></div></div>';
 document.querySelectorAll('[data-directory-view]').forEach(b=>b.addEventListener('click',()=>{directoryGallery=b.dataset.directoryView==='gallery';document.querySelectorAll('[data-directory-view]').forEach(x=>x.setAttribute('aria-pressed',String((x.dataset.directoryView==='gallery')===directoryGallery)));drawDirectory(savedOnly)}));
 $('#directory-search').addEventListener('input',event=>{directoryQuery=event.target.value;limit=18;drawDirectory(savedOnly)});
 $('#directory-sort').addEventListener('change',event=>{directorySort=event.target.value;directorySortChosen=true;drawDirectory(savedOnly)});
 $('#directory-region').addEventListener('change',event=>{directoryRegion=event.target.value;limit=18;drawDirectory(savedOnly)});
 if($('#directory-kind'))$('#directory-kind').addEventListener('change',event=>{directoryKind=event.target.value;limit=18;drawDirectory(savedOnly)});
 document.querySelectorAll('[data-divine-filter]').forEach(el=>el.addEventListener(el.tagName==='SELECT'?'change':'input',()=>{divineFilters[el.dataset.divineFilter]=el.value;limit=18;drawDirectory(savedOnly)}));
 document.querySelectorAll('[data-divine-group]').forEach(el=>el.addEventListener('click',()=>{const select=document.querySelector('[data-divine-filter="group"]');if(select){select.value=el.dataset.divineGroup;divineFilters.group=select.value;limit=18;drawDirectory(savedOnly);$('#directory-results').scrollIntoView({block:'start'})}}));
 $('#reset-filters').addEventListener('click',()=>{divineFilters={};document.querySelectorAll('[data-divine-filter]').forEach(el=>el.value='');directoryQuery='';directoryRegion='';directoryKind='';limit=18;$('#directory-search').value='';$('#directory-region').value='';if($('#directory-kind'))$('#directory-kind').value='';drawDirectory(savedOnly)});
 drawDirectory(savedOnly);
}
function drawDirectory(savedOnly=false){
 // With words in the search box, the best matches come first unless the reader picked another order.
 const sort=directoryQuery.trim()&&!directorySortChosen?'relevance':directorySort;
 if($('#directory-sort')&&$('#directory-sort').value!==sort)$('#directory-sort').value=sort;
 const rank=new Map(sort==='relevance'&&directoryQuery.trim()?entries.map(e=>[e,searchRank(e,directoryQuery)]):[]);
 const filtered=entries.filter(e=>(currentCategory==='all'||e.category===currentCategory)&&(currentCategory!=='foes'||!e.foeParent||!!directoryQuery||!!directoryRegion)&&(!savedOnly||saved.has(e.id))&&(!directoryKind||e.creatureKind===directoryKind)&&directoryRegionMatches(e,directoryRegion,currentCategory)&&(currentCategory!=='gods'||!Object.values(divineFilters).some(Boolean)||divReadable(e.id)&&divineFilterMatches(e,divineFilters))&&(!directoryQuery||Pack2.canRead(e.id))&&matches(e,directoryQuery)).sort((a,b)=>Number(Pack2.canRead(b.id))-Number(Pack2.canRead(a.id))||(sort==='relevance'?(rank.get(b)||0)-(rank.get(a)||0):0)||(sort==='illustrated'?Number(Pack2.canRead(b.id)&&articleImages(b).some(x=>x.kind!=='plate'))-Number(Pack2.canRead(a.id)&&articleImages(a).some(x=>x.kind!=='plate')):0)||(sort==='region'?a.region.localeCompare(b.region):0)||a.title.localeCompare(b.title));
 const hasFilters=!!(directoryQuery||directoryKind||directoryRegion||Object.values(divineFilters).some(Boolean));
 $('#reset-filters').disabled=!hasFilters;
 $('#result-count').textContent=filtered.length+' '+(filtered.length===1?'ENTRY':'ENTRIES')+' '+(hasFilters?'FOUND':'TO EXPLORE');
 if(!filtered.length){$('#directory-results').innerHTML='<div class="empty-state"><span>✦</span><h2>'+(savedOnly&&!hasFilters?'A little room for curiosity.':'No trail by that name.')+'</h2><p>'+(savedOnly&&!hasFilters?'Open an article and choose Save for later. It will be waiting here.':'Try a shorter name or broaden the region and creature filters.')+'</p><a class="button" href="#browse">Explore the entries <span>→</span></a></div>';return}
 $('#directory-results').innerHTML='<div class="entry-grid directory-grid'+(directoryGallery?' directory-gallery':'')+'">'+filtered.slice(0,limit).map(e=>articleCard(e,directoryGallery)).join('')+'</div>'+(filtered.length>limit?'<button class="load-more" id="load-more">Continue exploring ('+(filtered.length-limit)+' more) ↓</button>':'');
 const more=$('#load-more');if(more)more.addEventListener('click',()=>{limit+=18;drawDirectory(savedOnly)});
}
let aliases=[];
const linkablePeople=new Set(['tabaxi','leonin','warforged','forjado','forjados','centaur','centaurs','centauro','centauros','loxodon','cat-kin','pride-kin','ivory-kin','shifter','shifters','changeling','changelings','fae']);
function buildAliases(){
 const map=new Map();
 for(const e of entries){
  for(const name of e.aliases||[]){
   const short=fold(name).replace(/^(?:the|el|la|los|las)\s+/u,'');
   if(/^(?:compan(?:y|ies|ia|ias))$/u.test(short))continue;
   if(/\p{Lu}/u.test(name)||(e.category==='people'&&linkablePeople.has(short)))map.set(name,e.id);
  }
 }
 // A title takes precedence over another entry's alias.
 for(const e of entries){
  map.set(e.title,e.id);
  if(e.title.startsWith('The '))map.set(e.title.slice(4),e.id);
 }
 for(const [name,id]of Object.entries({'Council':'council','Concord':'concord','Hunters':'hunters','Armada':'armada','University':'university','Aethyn':'aethyn','Cindren':'cindren','Galven':'galven','Liriath':'liriath','Florians':'florians','Vorthani':'vorthani','Tarvan':'tarvan','Pocchin':'pocchin','Sporrn':'sporrn','Chartwrights':'chartwrights','King Tide':'king-tide','Still Days':'calendar','sea-pacts':'sea-pacts','saurians':'saurians','aurocs':'aurocs'}))map.set(name,id);
 aliases=[...map].sort((a,b)=>b[0].length-a[0].length);
}
const nameConnectors='(?:of|the|de|del|el|la|las|los)';
const precedingNameWord=new RegExp(String.raw`(?<![\p{L}\p{N}_])(?!The[ \t])\p{Lu}[\p{L}\p{M}\p{N}’'-]*(?:[ \t]+${nameConnectors})*[ \t]+$`,'u');
const followingNameWord=new RegExp(String.raw`^(?:[ \t]+${nameConnectors})*[ \t]+\p{Lu}`,'u');
function isAliasInContext(match,id,text){
 const name=match[0];
 const before=text.slice(0,match.index);
 const after=text.slice(match.index+name.length);
 const sentenceStart=/(?:^|[.!?…])[\s"'“”‘’«»()[\]*¿¡]*$/u.test(before);
 if(sentenceStart){
  const title=fold(byId[id]?.title || '');
  const prefix=fold(name);
  if(!title.startsWith(prefix)||/^[\p{L}\p{M}\p{N}_]/u.test(title.slice(prefix.length)))return false;
  // In this position, "Below" can also introduce an ordinary location.
  if(id==='below'&&prefix==='below'&&/^(?:,|[ \t]+(?:the|a|an|this|that|these|those|my|your|his|her|its|our|their|me|you|him|it|us|them)\b)/i.test(after))return false;
 }
 const coreName=name.replace(/^the[ \t]+/i,'');
 return /\s/.test(coreName)||!/^\p{Lu}/u.test(coreName)||!(
  precedingNameWord.test(before)||followingNameWord.test(after)
 );
}
// Inside an article section, a name is linked the first time it appears; later mentions stay plain text.
let linkScope=null;
// Names that are also everyday words link only when the text capitalizes them ("the Sword", not "a sword").
const everydayNames=new Set(['merit','iron','below','light','lights','keeping','writ','sword','sigil','veil','knot','marked','hunted','grandfather','smokes','bosun','glint','velvet','mending','sill','bastion','lull','squint','unbound','chaos','council','armada','hunters','admiral','breakwater','long table','roll','dome','doors','rising','closing','nine','sixth','anvil','first word',
 'abajo','comun','registrar','bastion','carino','cambiado','consejo','abuelo','destello','contramaestre','caos','terciopelo','arbitro','sello','luces','puertas','hierro','lista','espada','cupula','alfeizar','mesa larga','nueve','guarda','almirante','asamblea','circulo','asentamiento','yunque','rompeolas','perseguido','toma','remiendo','velo','nudo','cierre','marana','ahumaderos','agua quieta','cazadores','primera palabra'].map(fold));
const isEverydayWord=name=>{const core=name.replace(/^(?:the|el|la|los|las)[ \t]+/iu,'');return /^\p{Ll}/u.test(core)&&everydayNames.has(fold(core))};
function linkify(text,current){
 // Alternations are tried in order, so try the longest registered name first.
 const names=aliases.map(([name])=>name.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('|');
 const fishbread=/\[\[(panpescado)\|fishbread\]\]|\b(fishbread\b(?: \(food\))?|panpescado\b(?: \(comida\))?)/;
 const re=new RegExp(fishbread.source+(names?'|(?<![\\p{L}\\p{M}\\p{N}_])(?:'+names+')(?![\\p{L}\\p{M}\\p{N}_])':''),'giu');let result='',last=0;
 let m;
 while((m=re.exec(text))){
  const word=m[1]||m[2];
  // The food overview also uses the capitalized spelling at the start of its description.
  const id=word
   ? (word.includes('(')||word===word.toLowerCase()||current==='food-of-the-islands'?'fishbread-food':'fishbread')
   : aliases.find(([name])=>fold(name)===fold(m[0]))?.[1];
  if(!id)continue;
  if(!word&&isEverydayWord(m[0]))continue;
  if(!word&&!isAliasInContext(m,id,text)){
   // A rejected article-prefixed match may overlap the start of a longer name.
   if(/^the[ \t]+/i.test(m[0]))re.lastIndex=m.index+1;
   continue;
  }
  if(id===current||!Pack2.canRead(id))continue;
  if(linkScope){if(linkScope.has(id))continue;linkScope.add(id);}
  result+=esc(text.slice(last,m.index))+'<a class="wiki-link" href="#entry/'+id+'">'+esc(m[0])+'</a>';
  last=m.index+m[0].length;
 }
 return emphasis(result+esc(text.slice(last)));
}
function emphasis(html){return html.replace(/\*\*(.+?)\*\*/g,'<strong>$1</strong>').replace(/(^|[^*])\*([^*\s][^*]*?)\*(?!\*)/g,'$1<em>$2</em>')}
function articleSectionTitle(title){
 return title==='Game Master’s secrets'?Pack2.text('Game Master’s secrets','Secretos del Máster'):title;
}
function renderArticleSection(s,i,current,art=''){
 if(s.title==='Rumors'||s.title==='Rumores')return Pack2.rumorSection(s,i,current);
 linkScope=new Set();
 let body=s.boons&&window.KalvatarBoons?'':(s.paragraphs||[]).map(p=>'<p>'+linkify(p,current)+'</p>').join('');
 if(s.boons&&window.KalvatarBoons){
  body=KalvatarBoons.section(s,x=>linkify(x,current));linkScope=null;
  return '<section id="article-section-'+i+'"><h2>'+esc(s.title)+'</h2>'+art+body+'</section>';
 }
 if(s.list?.length)body+='<ul>'+s.list.map(p=>'<li>'+linkify(p,current)+'</li>').join('')+'</ul>';
 if(s.table){
  const t=s.table;
  body+='<div class="article-table-wrap" role="region" aria-label="'+esc(t.caption||t.headers.join(', '))+'" tabindex="0"><table class="article-table'+(t.headers.length>3?' article-table-wide':'')+'" role="table">'+(t.caption?'<caption>'+esc(t.caption)+'</caption>':'')+'<thead role="rowgroup"><tr role="row">'+t.headers.map(h=>'<th scope="col" role="columnheader">'+esc(h)+'</th>').join('')+'</tr></thead><tbody role="rowgroup">'+t.rows.map(row=>'<tr role="row">'+row.map((cell,j)=>j===0?'<th scope="row" role="rowheader">'+linkify(cell,current)+'</th>':'<td role="cell" data-column="'+esc(t.headers[j]||'')+'">'+linkify(cell,current)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';
 }
 linkScope=null;
 const box={'Game Master’s secrets':'secret','The Code':'verse','Adventure hooks':'hooks','Tips':'tips','Did you know?':'curio','Ganchos de aventura':'hooks','Consejos':'tips','¿Sabías que?':'curio'}[s.title];
 return '<section id="article-section-'+i+'"'+(box?' class="article-box article-box-'+box+'"':'')+'><h2>'+esc(articleSectionTitle(s.title))+'</h2>'+art+body+'</section>';
}
function mapRegionFor(entry){
 return regions.find(r=>r.id===entry.id) || regions.find(r=>byId[r.id]?.region===entry.region);
}
// Peoples whose game traits are linked from the top of their article.
const traitEntries=new Set(['kalashtar']);
function entryTraitsAction(entry){
 if(entry.id==='houses-and-rents')return `<a class="quick-action" href="#adventurers/homes">${Pack2.text('Price calculator','Calculadora de precios')}</a>`;
 return traitEntries.has(entry.id)?`<a class="quick-action" href="#adventurers/traits/${entry.id}">${Pack2.text('Game traits','Rasgos de juego')}</a>`:'';
}
function entryMapAction(entry){
 const chart=AtlasCharts.chartFor(entry.id,Pack2.canRead);
 if(chart)return `<a class="quick-action" href="#map/${chart.id}">${chart.id==='goldwind'?Pack2.text('City map','Mapa de la ciudad'):Pack2.text('Regional chart','Carta regional')}</a>`;
 const region=mapRegionFor(entry);
 if(mapReturnEntry===entry.id)return `<a class="quick-action" href="#atlas">${Pack2.text('Back to map','Volver al mapa')}</a>`;
 return region&&Pack2.canRead(region.id)?`<a class="quick-action" href="#atlas/${region.id}">${Pack2.text('View on map','Ver en el mapa')}</a>`:'';
}
function quickReference(entry){
 if(entry.category!=='place')return '';
 const t=(en,es)=>Pack2.text(en,es);
 const readable=id=>id!==entry.id&&byId[id]&&Pack2.canRead(id);
 const direct=(entry.related||[]).filter(readable).map(id=>byId[id]);
 const folk=direct.filter(item=>item.category==='folk');
 const known=new Set(folk.map(item=>item.id));
 for(const item of entries){
  if(item.category==='folk'&&!known.has(item.id)&&item.related?.includes(entry.id)&&readable(item.id)){
   folk.push(item);known.add(item.id);
  }
 }
 const section=(heading,html)=>html?`<section><h3>${heading}</h3>${html}</section>`:'';
 const short=text=>{
  const value=String(text||'').split(/(?<=[.!?])\s+/)[0];
  return value.length>170?value.slice(0,170).replace(/\s+\S*$/,'')+'…':value;
 };
 const card=item=>`<li><a href="#entry/${item.id}">${esc(item.title)}</a>${item.summary?`<span>${esc(short(item.summary))}</span>`:''}</li>`;
 const more=(items,item)=>items.length?`<ul>${items.slice(0,4).map(item).join('')}</ul>${items.length>4?`<details class="quick-more"><summary>${t('Show more','Ver más')} (${items.length-4})</summary><ul>${items.slice(4).map(item).join('')}</ul></details>`:''}`:'';
 const districts=entry.sections.find(s=>['The parts of the city','Las partes de la ciudad'].includes(s.title)&&s.table);
 const civic=districts?more(districts.table.rows,row=>{
  const match=entry.id==='goldwind'&&['The Commons','El Común'].includes(row[0])&&readable('the-commons')?'the-commons':null;
  return `<li>${match?`<a href="#entry/${match}">${esc(row[0])}</a>`:`<strong>${linkify(row[0],entry.id)}</strong>`}<span>${linkify(row[1],entry.id)}${row[2]?' · '+linkify(row[2],entry.id):''}</span></li>`;
 }):'';
 const publicRumors=entry.sections.find(s=>['Rumors','Rumores'].includes(s.title));
 const rumors=more(publicRumors?.paragraphs||[],line=>`<li><span>${linkify(line,entry.id)}</span></li>`);
 const secretIndex=entry.sections.findIndex(s=>s.secret||s.title==='Game Master’s secrets');
 const region=mapRegionFor(entry);
 const nameRegion=region?.id==='heartland'?'central-heartland':region?.surface!==false?region?.id:null;
 const actions=`<nav class="quick-actions" aria-label="${t('Tools for this place','Herramientas para este lugar')}">
  ${nameRegion?`<a class="quick-action" href="#adventurers/names?region=${nameRegion}">${t('Generate regional names','Generar nombres de la región')}</a>`:''}
  <span data-quick-passage hidden></span>
  ${secretIndex>=0?`<button class="quick-action quick-secret" type="button" data-scroll-to="article-section-${secretIndex}">${t('Game Master’s secrets','Secretos del Máster')}</button>`:''}
 </nav>`;
 return `<details class="quick-reference" id="quick-reference"><summary>${t('Quick reference','Consulta rápida')}</summary>
 <div class="quick-reference-inner">
  ${actions}${section(t('Districts','Distritos'),civic)}
  ${section(t('People linked to this place','Personajes vinculados al lugar'),more(folk,card))}
  ${section(t('Public rumors','Rumores públicos'),rumors)}
  ${section(t('Related entries','Entradas relacionadas'),more(direct.filter(item=>item.category!=='folk'),card))}
 </div></details>`;
}

function renderArticle(id){
 const e=byId[id];if(!e){renderNotFound();return}if(!Pack2.canRead(id)){Pack2.renderLocked();return}const categoryHref=e.category==='folk'?NotableFolk.returnHref(e):e.foeParent?'#entry/'+e.foeParent:'#category/'+e.category;setNavigation(e.category);$('#breadcrumb').innerHTML=`<a href="#">The world</a><span>/</span><a href="${esc(categoryHref)}">${e.foeParent?esc(byId[e.foeParent].title):categories[e.category].name}</a><span>/</span>${esc(e.title)}`;
 const art=articleArtwork(e);
 const titleContent=`<div class="article-title-copy"><p class="eyebrow">${categories[e.category].short.toUpperCase()} / ${esc(e.region.toUpperCase())}</p><h1 class="atlas-cartela">${esc(e.title)}</h1></div>`;
 const coverArt=art.cover?`<button class="article-cover-art" type="button" data-open-art="${e.id}" data-art-index="${art.cover.index}" aria-label="${Pack2.text('Enlarge illustration of','Ampliar ilustración de')} ${esc(e.title)}"><img ${articleArtSources(art.cover.a)} alt="" decoding="async" fetchpriority="high"></button>`:'';
 const titleBlock=`<div class="article-cover${art.cover?' article-cover--illustrated':''}${art.cover?.a.full.endsWith('-hires.webp')?' table-twelve-cover':''}${art.cover?.a.height>art.cover?.a.width?' portrait-cover':''}">${coverArt}${titleContent}</div>`;
 $('#content').innerHTML=`<article class="content-wrap article-wrap"><header class="article-header">${titleBlock}<div class="article-intro">${Pack2.header(e)}<p class="article-subtitle">${esc(e.subtitle)}</p><p class="article-lead">${esc(e.summary)}</p></div><div class="article-actions"><button id="save-article" data-save="${e.id}" class="${saved.has(e.id)?'saved':''}" aria-pressed="${saved.has(e.id)}"><span aria-hidden="true">${saved.has(e.id)?'◆':'◇'}</span>${saved.has(e.id)?'Saved to reading list':'Save for later'}</button><button id="copy-link"><span aria-hidden="true">⧉</span> Copy article link</button>${e.category==='place'?`<button id="open-quick-reference" aria-expanded="false" aria-controls="quick-reference">${Pack2.text('Quick reference','Consulta rápida')}</button>`:''}${entryTraitsAction(e)}${entryMapAction(e)}<span class="mono">THE CHARTED ISLES / 175 EC</span></div></header>${quickReference(e)}${divineProfile(e)}${window.NotableFolk?.articleLinks(e)||''}${Pack2.music(e)}${articleCollection(e)}<div class="article-layout"><div class="article-prose">${e.sections.map((s,i)=>renderArticleSection(s,i,e.id,art.sections.get(i))).join(atlasOrnament())}<div class="article-source"><strong>FROM THE WORLD REFERENCE</strong>${esc(e.source)}<br>An explorer’s account of Kalvatar, set in 175 EC.</div></div><aside class="article-side" aria-label="Article reference"><div class="article-facts"><span class="mono">AT A GLANCE</span><dl>${e.facts.map(([k,v])=>`<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('')}</dl></div><nav class="article-toc" aria-label="On this page"><span class="mono">ON THIS PAGE</span>${e.sections.map((s,i)=>`<button data-scroll-to="article-section-${i}">${esc(articleSectionTitle(s.title))}</button>`).join('')}${art.gallery.length?`<button data-scroll-to="article-gallery">${Pack2.text('Gallery','Galería')}</button>`:''}${art.plates.length?`<button data-scroll-to="article-plates">${Pack2.text('Field guide','Guía de campo')}</button>`:''}</nav></aside></div>${articleFieldPlates(e,art.plates)}${articleGallery(e,art.gallery)}${Pack2.notePanel(e)}<section class="article-related"><div class="section-title"><div><p class="eyebrow">ANOTHER THREAD TO FOLLOW</p><h2>Connected to this story.</h2></div></div><div class="related-links">${e.related.map(id=>{const r=byId[id];if(!Pack2.canRead(id))return '<span class="related-link">'+Pack2.text('Uncharted','Sin cartografiar')+'</span>';return `<a class="related-link" href="#entry/${id}"><span><small>${categories[r.category].short} / ${esc(r.region)}</small>${esc(r.title)}</span><span aria-hidden="true">↗</span></a>`}).join('')}</div></section><div class="article-back"><a href="${esc(categoryHref)}">← Back to ${e.foeParent?esc(byId[e.foeParent].title):categories[e.category].name.toLowerCase()}</a><button class="text-link" data-random>Another discovery ⤨</button></div></article>`;
 if(e.category==='place')window.AtlasLocalDiscoveries?.mount($('#content .article-wrap'),e.id,e.title,Pack2.text('en','es'));
 const quick=$('#quick-reference'),quickButton=$('#open-quick-reference');
 if(quick&&quickButton){
  quickButton.addEventListener('click',()=>{
   quick.open=!quick.open;
   if(quick.open){quick.querySelector('summary').focus({preventScroll:true});quick.scrollIntoView({block:'start'});}
  });
  quick.addEventListener('toggle',()=>quickButton.setAttribute('aria-expanded',String(quick.open)));
  window.Adventurers?.ready.then(()=>{
   const target=quick.querySelector('[data-quick-passage]');
   if(!quick.isConnected||!window.Adventurers.hasPort(e.id))return;
   target.hidden=false;
   target.innerHTML=`<a class="quick-action" href="#adventurers/travel?from=${esc(e.id)}">${Pack2.text('Plan a passage from here','Planear una travesía desde aquí')}</a>` + (window.Adventurers.hasPublicPort(e.id) ? `<a class="quick-action" href="#adventurers/contracts?port=${esc(e.id)}">${Pack2.text('Find local contracts','Buscar contratos locales')}</a><a class="quick-action" href="#adventurers/notice-board?port=${esc(e.id)}">${Pack2.text('Generate a notice board','Generar un tablón de anuncios')}</a><a class="quick-action" href="#adventurers/market-stalls?port=${esc(e.id)}">${Pack2.text('Explore local market stalls','Explorar puestos del mercado')}</a>` : '');
  });
 }
 $('#save-article').addEventListener('click',()=>{const present=saved.has(e.id);if(present)saved.delete(e.id);else saved.add(e.id);saveList();const b=$('#save-article');b.classList.toggle('saved',!present);b.setAttribute('aria-pressed',String(!present));b.innerHTML=`<span aria-hidden="true">${!present?'◆':'◇'}</span>${!present?'Saved to reading list':'Save for later'}`;toast(readingStorage?(present?'Removed from your reading list.':'Saved for your next visit.'):'Saved for this visit. This browser could not keep the reading list.')});
 // Share the entry's own page (e/<id>, es/<id>): link previews then show its title, summary and picture.
 // A campaign or filtered address is shared as it is. On a phone the system share menu opens.
 $('#copy-link').addEventListener('click',async()=>{
  const own=/^#entry\/[a-z0-9-]+$/.test(location.hash)&&e.id!=='fishbread-food';  // fishbread-food is added by the app at load, so it has no page of its own
  const url=own?new URL((Pack2.language==='es'?'es/':'e/')+e.id,location.href.split('#')[0].replace(/[^/]*$/,'')).href:location.href;
  if(navigator.share&&matchMedia('(pointer:coarse)').matches){try{await navigator.share({title:e.title,url});return}catch(err){if(err.name==='AbortError')return}}
  try{await navigator.clipboard.writeText(url);toast(Pack2.text('Article link copied.','Enlace del artículo copiado.'))}catch(err){toast(Pack2.text('Copy the article’s address from your browser to share it.','Copia la dirección del artículo desde tu navegador para compartirlo.'))}
 });
}
const regions=[{id:'northern-frontier',x:30,y:34,places:['ironfort','tarvan','aurocs']},{id:'heartland',x:53,y:51,places:['goldwind','highspire','everfall']},{id:'southern-wilds',x:28,y:70,places:['jakupur','cathedral-green','liriath']},{id:'icy-expanse',x:59,y:89,places:['varan-port','auroral-vault','hospitality']},{id:'coral-kingdoms',x:77,y:64,places:['sea-pacts','coral-peoples','starfall-reef']},{id:'below',surface:false,places:['sporrn','haulbeetle','lantern-mouse']}];
let mapSelection=null,mapReturnEntry=null;
const mapText=(en,es)=>Pack2.text(en,es);
const regionName=r=>Pack2.canRead(r.id)?byId[r.id]?.title:mapText('Uncharted','Sin cartografiar');

function renderAtlas(regionId){
 setNavigation('atlas');
 const requested=regions.find(region=>region.id===regionId&&Pack2.canRead(region.id));
 if(requested&&requested.id!==mapSelection){mapZoom=1;mapX=0;mapY=0;}
 mapMove=false;
 $('#breadcrumb').innerHTML=`<a href="#">${mapText('The world','El mundo')}</a><span>/</span> ${mapText('World atlas','Atlas del mundo')}`;
 const t=mapText;
 $('#content').innerHTML=`<div class="content-wrap atlas-map-page">
 <div class="page-intro"><h1>${t('World atlas','Atlas del mundo')}</h1><p>${t('Choose a region from the list or on the chart.','Elige una región en la lista o en el mapa.')}</p></div>
 <div class="atlas-region-picker"><label for="atlas-region">${t('Region','Región')}</label><select id="atlas-region">${regions.map(r=>`<option value="${r.id}">${esc(regionName(r))}</option>`).join('')}</select></div>
 <div class="map-layout"><div class="world-chart">
 <div class="atlas-map-toolbar" aria-label="${t('Map controls','Controles del mapa')}">
 <div class="atlas-zoom"><button type="button" data-zoom="out" aria-label="${t('Zoom out','Alejar')}">−</button><output id="map-scale" aria-live="polite">100%</output><button type="button" data-zoom="in" aria-label="${t('Zoom in','Acercar')}">+</button></div>
 <button type="button" data-zoom="reset">${t('Reset','Restablecer')}</button><button type="button" id="map-move" aria-pressed="false">${t('Move map','Mover mapa')}</button></div>
 <div class="map-viewport" id="map-viewport" tabindex="0" aria-label="${t('Interactive regional map','Mapa regional interactivo')}" aria-describedby="map-hint"><div class="map-layer" id="map-layer">${mapSvg('atlas')}${regions.filter(r=>r.surface!==false).map(r=>`<button class="region-pin" data-region="${r.id}" style="left:${r.x}%;top:${r.y}%" aria-label="${esc(regionName(r))}"><span>${esc(regionName(r))}</span></button>`).join('')}</div></div>
 <div class="map-caption" id="map-hint"></div></div>
 <aside class="map-detail"><div class="region-detail" id="region-detail" aria-live="polite"></div></aside></div></div>`;
 const vp=$('#map-viewport');
 let drag=null;
 setRegion(requested?.id || mapSelection || regions.find(r=>r.id==='heartland'&&Pack2.canRead(r.id))?.id || regions.find(r=>Pack2.canRead(r.id))?.id || 'heartland');
 $('#atlas-region').addEventListener('change',e=>setRegion(e.target.value));
 $('#map-move').addEventListener('click',()=>{mapMove=!mapMove;updateMapControls()});
 vp.addEventListener('pointerdown',e=>{
  if(!mapMove||!e.isPrimary||e.button!==0||e.target.closest('button'))return;
  drag={id:e.pointerId,x:e.clientX,y:e.clientY,startX:mapX,startY:mapY};
  vp.setPointerCapture(e.pointerId);vp.classList.add('is-dragging');
 });
 vp.addEventListener('pointermove',e=>{
  if(drag?.id!==e.pointerId)return;
  mapX=drag.startX+e.clientX-drag.x;mapY=drag.startY+e.clientY-drag.y;applyMapTransform();
 });
 for(const event of ['pointerup','pointercancel','lostpointercapture'])vp.addEventListener(event,e=>{
  if(drag?.id!==e.pointerId)return;
  drag=null;vp.classList.remove('is-dragging');
 });
 vp.addEventListener('keydown',e=>{
  if(e.target!==vp)return;
  if(['+','=','-'].includes(e.key)){e.preventDefault();zoomMap(e.key==='-'?'out':'in');return}
  if(mapZoom===1||!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.key))return;
  e.preventDefault();
  mapX+=e.key==='ArrowLeft'?30:e.key==='ArrowRight'?-30:0;
  mapY+=e.key==='ArrowUp'?30:e.key==='ArrowDown'?-30:0;
  applyMapTransform();
 });
 updateMapControls();
 applyMapTransform();
}
function setRegion(id){
 const e=byId[id],region=regions.find(r=>r.id===id),detail=$('#region-detail');
 if(!e||!region||!detail)return;
 mapSelection=id;
 // Keep the URL aligned with the selected region so browser Back restores the same view.
 const hash='#atlas/'+id;
 if(location.hash!==hash)history.replaceState(history.state,'',hash);
 $('#atlas-region').value=id;
 document.querySelectorAll('.atlas-map-page [data-region]').forEach(el=>{
  const yes=el.dataset.region===id;
  el.classList.toggle('active',yes);el.setAttribute('aria-pressed',String(yes));
 });
 if(!Pack2.canRead(id)){detail.innerHTML=Pack2.lockedCard();return}
 const t=mapText;
 const localIds=[...new Set([...region.places,...entries.filter(x=>x.category==='place'&&x.region===e.region&&x.id!==id).map(x=>x.id)])].filter(id=>byId[id]&&Pack2.canRead(id));
 const regionArt=articleImages(e).find(a=>a.kind!=='plate');
 detail.innerHTML=`${regionArt?`<button type="button" class="map-region-art" data-open-art="${esc(e.id)}" data-art-index="${articleImages(e).indexOf(regionArt)}" aria-label="${esc(t('Enlarge region illustration','Ampliar ilustración regional'))}"><img src="${esc(regionArt.src||regionArt.thumb)}" width="${regionArt.width}" height="${regionArt.height}" alt="" decoding="async"></button>`:''}<h2>${esc(e.title)}</h2><p>${esc(e.summary)}</p>
 ${region.surface===false?`<p class="below-chart-note">${t('Below lies beneath the islands and has no surface marker.','Abajo yace bajo las islas y no tiene un marcador en la superficie.')}</p>`:''}
 <div class="atlas-region-actions"><a class="button" data-map-entry="${e.id}" href="#entry/${e.id}">${t('Open region entry','Abrir entrada de la región')}</a>
 ${['northern-frontier','heartland','southern-wilds','icy-expanse','coral-kingdoms','below'].includes(id)?`<a class="button cream" href="#adventurers/expeditions?region=${esc(id==='coral-kingdoms'?'the-sea':id)}">${t('Plan an expedition','Planear una expedición')}</a>`:''}
 ${id==='northern-frontier'?`<a class="button cream" href="#map/northern-frontier">${t('Detailed chart','Mapa detallado')}</a>`:''}
 ${id==='heartland'&&Pack2.canRead('goldwind')?`<a class="button cream" href="#map/goldwind">${t('Goldwind city map','Mapa de Ventoro')}</a>`:''}</div>
 <div class="map-region-list"><p>${t('PLACES AND LOCAL THREADS','LUGARES E HISTORIAS LOCALES')}</p>${localIds.map(id=>{const item=byId[id],a=articleImages(item).find(a=>a.kind!=='plate');return `<div class="map-place-row"><a class="question-link" data-map-entry="${id}" href="#entry/${id}">${a?`<img src="${esc(a.thumb||a.src)}" width="44" height="44" alt="" loading="lazy" decoding="async">`:'<span class="map-place-mark" aria-hidden="true">⌖</span>'}<span>${esc(item.title)}</span></a><button type="button" data-atlas-preview="${esc(id)}" aria-label="${esc(t('Preview','Vista previa')+' '+item.title)}">${t('Preview','Vista previa')}</button></div>`}).join('')}</div>`;
}
function applyMapTransform(){
 const layer=$('#map-layer');if(!layer)return;
 const maxX=layer.clientWidth*(mapZoom-1)/2,maxY=layer.clientHeight*(mapZoom-1)/2;
 mapX=Math.max(-maxX,Math.min(maxX,mapX));mapY=Math.max(-maxY,Math.min(maxY,mapY));
 layer.style.transform=`translate(${mapX}px,${mapY}px) scale(${mapZoom})`;
 layer.style.setProperty('--pin-scale',1/mapZoom);
}
function updateMapControls(){
 const vp=$('#map-viewport'),move=$('#map-move');
 if(!vp||!move)return;
 const enlarged=mapZoom>1,t=mapText;
 if(!enlarged)mapMove=false;
 vp.classList.toggle('is-movable',mapMove);
 move.disabled=!enlarged;
 move.setAttribute('aria-pressed',String(mapMove));
 move.textContent=mapMove?t('Done moving','Listo'):t('Move map','Mover mapa');
 $('[data-zoom="reset"]').disabled=!enlarged;
 $('[data-zoom="out"]').disabled=!enlarged;
 $('[data-zoom="in"]').disabled=mapZoom===3.5;
 $('#map-scale').textContent=Math.round(mapZoom*100)+'%';
 $('#map-hint').textContent=mapMove?t('Drag the map. Tap Done moving to scroll the page.','Arrastra el mapa. Toca Listo para desplazar la página.'):enlarged?t('Tap Move map to drag the chart.','Toca Mover mapa para arrastrar la carta.'):t('Zoom in to move around the chart.','Acerca el mapa para moverte por la carta.');
}
function zoomMap(direction){
 if(!$('#map-viewport'))return;
 const next=direction==='reset'?1:Math.max(1,Math.min(3.5,mapZoom+(direction==='in'?.25:-.25)));
 mapX*=next/mapZoom;mapY*=next/mapZoom;mapZoom=next;
 applyMapTransform();updateMapControls();
}
window.addEventListener('resize',applyMapTransform);

function renderRegionalChart(id){
 const chart=Object.hasOwn(AtlasCharts.charts,id)?AtlasCharts.charts[id]:null;
 if(!chart||!byId[id]||!Pack2.canRead(id)){renderNotFound();return}
 const t=(en,es)=>Pack2.text(en,es);
 const title=byId[id].title;
 setNavigation('atlas');
 $('#breadcrumb').innerHTML=`<a href="#">${t('The world','El mundo')}</a><span>/</span><a href="#atlas">${t('World atlas','Atlas mundial')}</a><span>/</span> ${esc(title)}`;
 const content=$('#content');
 content.innerHTML=AtlasCharts.render(chart,byId,entryId=>Pack2.canRead(entryId),t);
 AtlasCharts.mount(content,chart);
 document.title=`${title} | ${t('Map','Mapa')} · Kalvatar`;
}
function focusMappedDistrict(parts){
 const [view,id,section,place]=parts;
 if(view!=='entry'||id!=='goldwind'||section!=='parts-of-the-city'||!Pack2.canRead(id))return;
 const entry=byId[id];
 const cityParts=AtlasCharts.cityParts(entry);
 const index=entry.sections.indexOf(cityParts);
 const district=AtlasCharts.charts.goldwind.sites.find(site=>site.id===place&&site.target===id);
 const sectionEl=document.getElementById('article-section-'+index);
 const row=sectionEl?.querySelectorAll('tbody tr')[AtlasCharts.cityDistrictIndex(cityParts,district)];
 const focus=row||sectionEl;
 if(!focus)return;
 focus.setAttribute('tabindex','-1');
 focus.focus({preventScroll:true});
 if(row)row.classList.add('mapped-district');
 focus.scrollIntoView({block:'center',behavior:'instant'});
}

function renderRumors(){
 setNavigation('rumors');$('#breadcrumb').innerHTML='<a href="#">The world</a><span>/</span> Rumors';
 $('#content').innerHTML=`<div class="content-wrap"><div class="page-intro"><p class="eyebrow">VOICES OF THE ISLANDS</p><h1>What the tide <em>brings in.</em></h1><p>Every port has a story. An overheard claim is a rumor, not a promise that it is true.</p></div><div class="rumor-tools"><label>Region<select id="rumor-region" aria-label="Rumor region"><option value="">All regions</option>${regionNames.map(x=>`<option>${esc(x)}</option>`).join('')}</select></label><button class="button" id="random-rumor">A rumor at random <span>⤨</span></button></div><p class="mono" id="rumor-count" role="status"></p><div id="rumor-spotlight" aria-live="polite"></div><div class="rumor-grid" id="rumor-list"></div></div>`;
 const card=r=>`<article class="rumor-card"><p class="eyebrow">${esc(r.region||'All regions')}</p><blockquote>${esc(r.text)}</blockquote>${r.heardAt?`<p class="rumor-heard">Heard ${esc(r.heardAt)}</p>`:''}</article>`;
 const filtered=()=>rumors.filter(r=>!$('#rumor-region').value||r.region===$('#rumor-region').value||r.region==='All regions');
 const draw=()=>{const rs=filtered();$('#rumor-count').textContent=rs.length+' RUMORS';$('#rumor-list').innerHTML=rs.length?rs.map(card).join(''):'<p class="empty-state">No rumors gathered on this chart yet.</p>';$('#rumor-spotlight').innerHTML='';$('#random-rumor').disabled=!rs.length};
 $('#rumor-region').addEventListener('change',draw);$('#random-rumor').addEventListener('click',()=>{const rs=filtered();if(rs.length)$('#rumor-spotlight').innerHTML=card(rs[Math.floor(Math.random()*rs.length)])});draw();
}
function renderTimeline(){
 setNavigation('timeline');$('#breadcrumb').innerHTML='<a href="#">The world</a><span>/</span> Timeline';
 $('#content').innerHTML=`<div class="content-wrap"><div class="page-intro"><p class="eyebrow">THE PAST, AS ISLANDERS TELL IT</p><h1>Before this <em>tide.</em></h1><p>From the oldest stories to 175 EC. Myth keeps its own place beside remembered history.</p></div><ol class="atlas-timeline">${timeline.filter(t=>t.related?.some(Pack2.canRead)).map(t=>`<li><p class="eyebrow">${esc(t.date)}</p><h2>${esc(t.title)}</h2><p>${esc(t.text)}</p>${t.related?.length?`<div class="timeline-links">${t.related.filter(id=>byId[id]&&Pack2.canRead(id)).map(id=>`<a href="#entry/${id}">${esc(byId[id].title)} ↗</a>`).join('')}</div>`:''}</li>`).join('')}</ol>${timeline.length?'':'<p class="empty-state">The chronology is still being charted.</p>'}</div>`;
}

function renderNotFound(){setNavigation('all');$('#breadcrumb').innerHTML='<a href="#">The world</a><span>/</span> Uncharted';$('#content').innerHTML='<div class="content-wrap"><div class="empty-state"><span>✦</span><h2>Beyond this chart.</h2><p>That entry is not in the atlas yet.</p><a class="button" href="#browse">Return to known waters →</a></div></div>'}
function markCurrentBreadcrumb(){
 const breadcrumb=$('#breadcrumb');
 for(const node of [...breadcrumb.childNodes]){
  if(node.nodeType!==Node.TEXT_NODE||!node.textContent.trim())continue;
  const crumb=document.createElement('span');
  node.replaceWith(crumb);
  crumb.append(node);
 }
 breadcrumb.lastElementChild?.setAttribute('aria-current','page');
}

function route(){
 const parts=location.hash.slice(1).split('/');const view=parts[0];closeMenu();if($('#illustration-dialog').open)$('#illustration-dialog').close();if($('#search-dialog').open)$('#search-dialog').close();
 if(Pack2.customRoute(view,parts)){}
 else if(view==='bestiary'&&window.AtlasFieldGuides){window.AtlasFieldGuides.render('creature')}
 else if(view==='house-ledger'&&window.AtlasFieldGuides){window.AtlasFieldGuides.render('houses')}
 else if(view==='entry'){renderArticle(parts[1]);document.title=(Pack2.canRead(parts[1])?byId[parts[1]]?.title||'Uncharted':'Uncharted')+' | Kalvatar'}
 else if(view==='rumors'){Pack2.renderRumorsFor(parts[1]);document.title='Rumors | Kalvatar'}
 else if(view==='timeline'){renderTimeline();document.title='Timeline | Kalvatar'}
 else if(view==='atlas'){renderAtlas(parts[1]);document.title='World atlas | Kalvatar'}
 else if(view==='map'){renderRegionalChart(parts[1])}
 else if(view==='browse'){renderDirectory();document.title='All entries | Kalvatar'}
 else if(view==='category'&&parts[1]==='folk'){NotableFolk.render(parts[2]||'');document.title=NotableFolk.title(parts[2])+' | Kalvatar'}
 else if(view==='category'&&categories[parts[1]]){renderDirectory(parts[1]);document.title=categories[parts[1]].name+' | Kalvatar'}
 else if(view==='saved'){renderDirectory('all','',true);document.title='Your reading list | Kalvatar'}
 else if(view==='search'){let query='';try{query=decodeURIComponent(parts.slice(1).join('/'))}catch(e){}renderDirectory('all',query);document.title='Search | Kalvatar'}
 else if(!view){renderHome();document.title='Kalvatar | The Living Atlas'}else{renderNotFound();document.title='Uncharted | Kalvatar'}
 markCurrentBreadcrumb();
 window.scrollTo({top:0,behavior:'instant'});$('#content').focus({preventScroll:true});Pack2.afterRoute();focusMappedDistrict(parts);syncArticleToc();if(view==='entry')window.AtlasExplore?.mount(parts[1]);if(view==='timeline')window.AtlasChronicle?.mount();window.AtlasFieldGuides?.mount(view,parts);
}
function syncArticleToc(){
 const links=[...document.querySelectorAll('.article-toc [data-scroll-to]')];
 if(!links.length)return;
 const sections=links.map(link=>document.getElementById(link.dataset.scrollTo));
 let active=0;
 sections.forEach((section,index)=>{if(section?.getBoundingClientRect().top<=120)active=index});
 links.forEach((link,index)=>{
  if(index===active)link.setAttribute('aria-current','location');
  else link.removeAttribute('aria-current');
 });
}
window.addEventListener('scroll',syncArticleToc,{passive:true});
function searchRank(e,q){return AtlasSearch.score(e,q)}
function renderSearch(query=''){
 const selected=(query.trim()?AtlasSearch.search(entries.filter(e=>Pack2.canRead(e.id)),query).map(r=>r.entry):['kalvatar','goldwind','lampet','liriath','king-tide','hunters'].map(id=>byId[id])).filter(e=>Pack2.canRead(e.id)).slice(0,10);
 $('#search-results').innerHTML=selected.length?selected.map(e=>`<a class="search-result" href="#entry/${e.id}"><span><strong>${esc(e.title)}</strong><small>${categories[e.category].short} / ${esc(e.region)}</small>${query?`<p>${esc(e.summary)}</p>`:''}</span><span aria-hidden="true">↗</span></a>`).join(''):'<p class="search-empty">No entry found. Try “Goldwind”, “Florians”, “Krysta”, or “moons”.</p>';
 const storyMatches=window.AtlasLibrary?.searchResults(query)||'';if(storyMatches){if(!selected.length)$('#search-results').innerHTML='';$('#search-results').insertAdjacentHTML('beforeend',storyMatches);}
}
function openSearch(){if(!entries.length)return;$('#global-search').value='';renderSearch();if(!$('#search-dialog').open)$('#search-dialog').showModal();$('#global-search').focus()}
$('#open-search').addEventListener('click',openSearch);$('#global-search').addEventListener('input',e=>renderSearch(e.target.value));$('#global-search').addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();const first=$('.search-result');if(first)first.click()}});
$('#menu-toggle').addEventListener('click',()=>{const yes=!$('#sidebar').classList.contains('open');$('#sidebar').classList.toggle('open',yes);$('#mobile-backdrop').classList.toggle('visible',yes);$('#menu-toggle').setAttribute('aria-expanded',String(yes))});$('#mobile-backdrop').addEventListener('click',closeMenu);
document.addEventListener('keydown',e=>{if(e.key==='/'&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!['INPUT','TEXTAREA','SELECT'].includes(document.activeElement.tagName)&&!$('#search-dialog').open){e.preventDefault();openSearch()}if(e.key==='Escape')closeMenu()});
document.addEventListener('click',e=>{const link=e.target.closest('a[href]');if(link?.hasAttribute('data-map-entry')&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey&&!e.altKey)mapReturnEntry=link.dataset.mapEntry;if(link?.getAttribute('href')==='#content'){e.preventDefault();$('#content').focus();$('#content').scrollIntoView();return}if(link){if($('#search-dialog').open)$('#search-dialog').close();if(link.getAttribute('href')===location.hash)closeMenu()}const close=e.target.closest('[data-close-search]');if(close)$('#search-dialog').close();const random=e.target.closest('[data-random]');if(random&&entries.length){const available=entries.filter(x=>Pack2.canRead(x.id)&&location.hash!==`#entry/${x.id}`);if(!available.length)return;location.hash=`entry/${available[Math.floor(Math.random()*available.length)].id}`}const pin=e.target.closest('[data-region]');if(pin)setRegion(pin.dataset.region);const zoom=e.target.closest('[data-zoom]');if(zoom)zoomMap(zoom.dataset.zoom);const section=e.target.closest('[data-scroll-to], [data-scroll-section]');if(section){const id=section.dataset.scrollTo||'article-section-'+section.dataset.scrollSection;document.getElementById(id)?.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'})}});
$('#search-dialog').addEventListener('click',e=>{if(e.target===$('#search-dialog')){const r=$('#search-dialog').getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)$('#search-dialog').close()}});
window.addEventListener('hashchange',route);
const entryIllustrations = {
 "albion-tempest": ["folk","Albion Tempest, a tall Frost Elf with layered black hair, an intense amber eye and a left eyepatch, stands in engraved mithril plate aboard the Crimson Tide, with his Gold blade-and-quill Sigil pinned to his black scarf.","Albion Tempestad, un alto Elfo de la Escarcha de cabello negro en capas, mirada ámbar intensa y parche izquierdo, lleva armadura de mitril grabado a bordo de la Marea Carmesí, con su Sello de Oro de hoja y pluma prendido a la bufanda negra.","albion-tempest-portrait-approved-v3",{"width":1536,"height":1024}],
 "seraphine-vasseur": ["folk","Seraphine Vasseur, with jet-black hair, emerald-green eyes and ruby jewelry.","Seraphine Vasseur, de cabello negro azabache, ojos verdes esmeralda y joyas de rubí.","seraphine-vasseur-portrait-approved-v1",{"width":1086,"height":1448}],
 "nell-brackwater": ['folk', "Nell Brackwater at the Sentinel Docks in Goldwind.", "Nell Brackwater en los Muelles del Centinela de Ventoro.", "nell-brackwater-portrait-approved-v2", {width:1024, height:1536}],
 "emma-lindholm": ['folk', "Emma Lindholm smiles at a sunlit terrace in Goldwind, wearing blue and cream with delicate jewelry.", "Emma Lindholm sonríe en una terraza soleada de Ventoro, vestida de azul y crema con delicadas joyas.", "emma-lindholm-portrait-approved-v1", {width:1086, height:1448}],
 "possum": ['folk', "Possum, a young goblin druid, stands in a misty woodland with his wooden right arm and bandaged left arm.", "Possum, un joven druida goblin, se encuentra en un bosque neblinoso con su brazo derecho de madera y el izquierdo vendado.", "possum-portrait-v1", {width:1024, height:1536}],

 "rovan-ashkar": ['folk', "Rovan Ashkar leans over a war map at Stormwatch Keep.", "Rovan Ashkar se inclina sobre un mapa de guerra en Stormwatch Keep.", "rovan-ashkar-storm-portrait-v1", {width:1536, height:1919}],
 "renna-quill": ['folk', "Renna Quill at her desk in a finely embroidered cobalt uniform.", "Renna Quill en su escritorio, con un uniforme cobalto finamente bordado.", "renna-quill-storm-portrait-v1", {width:1536, height:2304}],
 "elara": ['folk', "Elara clutches her blue blanket beside a rain-streaked castle window.", "Elara abraza su manta azul junto a una ventana del castillo surcada por la lluvia.", "elara-storm-portrait-v1", {width:1536, height:1919}],
 "tavi": ['folk', "Tavi grips his wooden sword with both hands while Elara shelters behind him.", "Tavi sujeta su espada de madera con ambas manos mientras Elara se refugia detrás de él.", "tavi-storm-portrait-v1", {width:1536, height:1919}],
 "nell-merrow": ['folk', "Nell Merrow turns a coin between her fingers on the docks.", "Nell Merrow sostiene una moneda entre los dedos en el muelle.", "nell-merrow-storm-portrait-v1", {width:1536, height:1919}],
 "edrin": ['folk', "Edrin polishes a mug behind the tavern counter.", "Edrin limpia una jarra detrás de la barra de la taberna.", "edrin-storm-portrait-v1", {width:1536, height:1919}],
 "pip": ['folk', "Pip grins from the rigging of a ship.", "Pip sonríe entre los cabos de un barco.", "pip-storm-portrait-v1", {width:1536, height:1919}],
 "ottilie-brask": ['folk', "Captain Ottilie Brask keeps her pipe between her lips at the helm.", "La capitana Ottilie Brask sostiene su pipa entre los labios mientras lleva el timón.", "ottilie-brask-storm-portrait-v1", {width:1536, height:1919}],
 "old-harl": ['folk', "Old Harl raises a bottle as the dockside crowd listens to his tale.", "El viejo Harl alza una botella mientras la gente del muelle escucha su relato.", "old-harl-storm-portrait-v1", {width:1536, height:1843}],
 "sergeant-dace": ['folk', "Sergeant Dace stands on the docks with a lantern.", "El sargento Dace está en el muelle con un farol.", "sergeant-dace-storm-portrait-v1", {width:1536, height:1834}],
 "tamsin-reyle": ['folk', "Tamsin Reyle carries charts and brass instruments above the coast.", "Tamsin Reyle lleva cartas e instrumentos de latón por lo alto de la costa.", "tamsin-reyle-storm-portrait-v1", {width:1536, height:1919}],
 "orla-dane": ['folk', "Orla Dane holds a ledger and a ring of keys in a candlelit storeroom.", "Orla Dane sostiene un libro de cuentas y un manojo de llaves en un almacén iluminado por velas.", "orla-dane-storm-portrait-v1", {width:1536, height:1919}],
 "mara-venn": ['folk', "Mara Venn folds her arms over dark armor trimmed in cobalt.", "Mara Venn cruza los brazos sobre una armadura oscura con detalles en cobalto.", "mara-venn-storm-portrait-v1", {width:1536, height:1919}],
 "sabine-holt": ['folk', "Sabine Holt holds folded linens by the hearth.", "Sabine Holt sostiene ropa de cama doblada junto al hogar.", "sabine-holt-storm-portrait-v1", {width:1536, height:1919}],
 "ser-lucan-pomfrey": ['folk', "Ser Lucan Pomfrey in his embroidered blue doublet, admiring himself in a hand mirror.", "Ser Lucan Pomfrey, con su jubón azul bordado, se admira en un espejo de mano.", "ser-lucan-pomfrey-storm-portrait-v1", {width:1536, height:2304}],
 "greyhook-goat": ['folk', "A hornless white-and-brown goat dislodges papers from a dockside crate.", "Una cabra blanca y marrón, sin cuernos, desparrama los papeles de una caja en el muelle.", "greyhook-goat-storm-portrait-v1", {width:1536, height:1024}],
 "hyacinth-alastor": ["folk", "Hyacinth raises her hand to a lavender butterfly among the roses of the Rose House.", "Hyacinth levanta la mano hacia una mariposa lila entre los rosales de la Casa Rosa.", "hyacinth-butterfly-official-v1", {replaceGallery: true}],
 "ilis": ["scenes", "A family plants a tree to celebrate a birth in honor of Ilis.", "Una familia planta un árbol en honor a Ilis para celebrar un nacimiento.", "ilis-birth-tree"],
 "sevrin-the-chainbreaker": ["scenes", "A freed man hangs his broken iron collar by the door.", "Un hombre libre cuelga su antiguo collar de hierro, ya roto, junto a la puerta.", "sevrin-broken-collar"],
 "eliol": ["scenes", "An apprentice studies a star chart during the Registry’s copper examinations.", "Una aprendiz estudia una carta celeste durante los exámenes de cobre del Registro.", "eliol-copper-examination"],
 "work-at-sea": ["scenes", "The first mate checks the pay-book while the crew waits on deck.", "La primera oficial consulta el libro de pagos mientras la tripulación espera en cubierta.", "work-at-sea-merchant-payday"],
 "breath-that-wanders": ["scenes", "An Aethyn watches a distant storm from above the clouds.", "Un Aethyn observa una tormenta lejana desde lo alto de las nubes.", "breath-that-wanders-far-view"],
 "green-hunter": ["scenes", "A wood elf runs unarmed through the forest in honor of the Green Hunter.", "Una elfa del bosque corre desarmada en honor al Cazador Verde.", "green-hunter-rite-of-the-run"],
 "idel": ["scenes", "A Pocchin matriarch spends her first coin of the day on bread for someone else.", "Una matriarca pucchin usa la primera moneda del día para comprarle pan a otra persona.", "idel-first-coin-pucchin"],
 "khadras": ["scenes", "A singer brings a gold-strung cittern to a sickroom.", "Una cantante lleva una cítara de cuerda dorada a la habitación de una enferma.", "khadras-gold-string-sickroom"],
 "eldric-morvane": ["folk", "Eldric Morvane leaves the University in the rain with his students behind him.", "Eldric Morvane sale de la Universidad bajo la lluvia, seguido de sus estudiantes.", "eldric-university-departure"],
 "elisse": ["scenes", "A letter burns unsent in a private rite to Elisse.", "Una carta que nunca se envió arde en un rito privado de Elisse.", "elisse-unsent-letter"],
 "tramica": ["scenes", "A traveler walks without a lamp beneath the crescent of Ciel.", "Un viajero camina sin lámpara bajo el creciente de Ciel.", "tramica-dark-walk"],
 "trade-of-the-southern-wilds": ["scenes", "Cacao dries by the river before it is carried away by canoe.", "El cacao se seca junto al río antes de salir en canoa.", "southern-wilds-cacao-trade"],
 "magnus": ["scenes", "Masons lower a town’s first stone in Magnus’s name.", "Los canteros colocan la primera piedra de un pueblo en nombre de Magnus.", "magnus-first-stone"],
 "cael-the-vintner": ["scenes", "The first cup of wine from a new cask is poured onto the ground for Cael.", "La primera copa de un barril nuevo se vierte en la tierra para Cael.", "cael-first-cup"],
 "wanderlight-the-far-strider": ["scenes", "A mapmaker adds a stone to a cairn above uncharted islands.", "Una cartógrafa añade una piedra a un montículo frente a islas sin cartografiar.", "wanderlight-headland-cairn"],
 "nethis-the-sealed-word": ["scenes", "A notary reads a pact in full before it is sealed in Nethis’s name.", "Un notario lee un pacto entero antes de sellarlo en nombre de Nethis.", "nethis-reading-the-pact"],
 "faelen-wolf": ["folk", "A Goldwind watchman’s account of a woman who might be Faelen Wolf.", "La mujer que un vigilante de Ventoro creyó reconocer como Faelen Lobo.", "faelen-wolf-watchman-rumor"],
 "elcifer": ["scenes", "Paper birds take flight in an illusionist’s show.", "Unas aves de papel alzan el vuelo en la función de un ilusionista.", "elcifer-paper-birds"],
 "skaia": ["scenes", "A dream-reader listens to a visitor at Greyhaven’s harbor fair.", "Una lectora de sueños escucha a una visitante en la feria portuaria de Greyhaven.", "skaia-greyhaven-dream-reader"],
 "trade-of-the-northern-frontier": ["scenes", "Two Northreach horses are checked at the gate in Ironfort.", "Dos caballos de Northreach pasan inspección en la aduana de Ironfort.", "northern-frontier-ironfort-horse-trade"],
 "dragons": ["creatures", "A bronze dragon guards its keepsakes in a sea cave.", "Un dragón de bronce guarda sus recuerdos en una cueva marina.", "living-dragons-bronze-keepsakes-v1"],
 "larissa-whitewave": ["folk", "Fleetlord Larissa Whitewave sits at the officers’ table at first light.", "La Señora de Flota Larissa Olablanca se sienta a la mesa de oficiales al amanecer.", "larissa-whitewave-first-light-v1"],
 "quiet-door": ["scenes", "One place is left empty at the funeral meal.", "En la comida funeraria se deja un lugar puesto y vacío.", "quiet-door-empty-place-v1"],
 "trade-of-the-icy-expanse": ["scenes", "Frosthold loads casks of whale oil and takes in sacks of grain.", "En el muelle de Frosthold embarcan barriles de aceite de ballena y descargan sacos de grano.", "icy-expanse-trade-oil-for-wheat-v1"],
 "therroc-vol-kohrhal": ["folk", "Therroc Vol Kohr’Hal sits on the Sun-Throne in an ornate crown and robes.", "Therroc Vol Kohr’Hal ocupa el Trono Solar con una corona de rayos y un manto bordado.", "therroc-vol-kohrhal-solar-crown-v2"],
 "liora-of-the-open-heart": ["scenes", "Two friends share a laugh beside their friendship knot at the harbor.", "Dos amigas ríen en el puerto, con su nudo de amistad sobre el banco.", "liora-harbor-friendship-knot-v3"],
 "tholmar-the-star-wake": ["scenes", "A lighthouse guides a sailing ship along a rocky coast at night.", "Un faro guía a un velero junto a una costa rocosa de noche.", "tholmar-midnight-beacon-v1"],
 "veshanna-the-two-faced": ["scenes", "A copper coin hangs in the air above Veshanna’s altar at Stillwater.", "Una moneda de cobre flota sobre el altar de Veshanna en Stillwater.", "veshanna-stillwater-floating-coin-v1"],
 "asim-kelu-manutar": ["folk", "Asim Kelu Manutar sits beside his hammock beneath the Helder’s hull in dry dock.", "Asim Kelu Manutar se sienta junto a su hamaca bajo el casco del Helder en el dique seco.", "asim-kelu-manutar-helder-dry-dock-v1"],
 "odessa-braith": ["folk", "Odessa Braith wears her polished Sigil beside a Goldwind printing press.", "Odessa Braith luce su Sigilo pulido junto a una imprenta de Ventoro.", "odessa-braith-goldwind-press-v1"],
 "halvenir-the-reaper-of-grain": ["scenes", "The last sheaf is left standing for Halvenir as a storm approaches the coast.", "La última gavilla queda en pie para Halvenir mientras una tormenta se acerca a la costa.", "halvenir-last-sheaf-v1"],
 "varneth-the-threshold-warden": ["scenes", "A line of salt and a jar of veil butterflies mark a stone threshold.", "Una línea de sal y un frasco con mariposas del Velo marcan un umbral de piedra.", "varneth-veil-butterflies-v1"],
 "robin-faust": ["folk", "Robin Faust watches a bird made of blue light, with a cat on her lap.", "Robin Faust observa un ave hecha de luz azul, con un gato en el regazo.", "robin-faust-starlit-bluebird-v2"],
 "fortura-the-fickle": ["scenes", "A fortune gecko watches the dice from the rafters of Fortura’s temple.", "Un gecko de la suerte vigila los dados desde una viga del templo de Fortura.", "fortura-gecko-over-dice-v1"],
 "sleeping-giant": ["scenes", "Tarvan standing stones crown a moor above the Northern Frontier.", "Las piedras alzadas por los Tarvan coronan un páramo de la Frontera del Norte.", "sleeping-giant-tarvan-stones-v1"],
 "household-and-service": ["scenes", "A Goldwind steward inspects the dining hall with the household keys at his belt.", "Un mayordomo de Ventoro inspecciona el comedor con las llaves de la casa al cinto.", "household-service-goldwind-steward-v1"],
 "taelon-stormrider": ["folk", "Taelon Stormrider speaks the Sailor’s Oath aboard the first flagship.", "Taelon Montatormentas pronuncia el Juramento del Marinero a bordo de la primera nave insignia.", "taelon-stormrider-dawn-oath-v1"],
 "oda": ["scenes", "An oracle of Oda wears her veil beside a crossroads well.", "Una oráculo de Oda se cubre con el velo junto al pozo de una encrucijada.", "oda-veiled-oracle-v1"],
 "castellyn-the-open-hearth": ["scenes", "Bread on a snowy windowsill marks a home that will welcome a traveler.", "El pan en el alféizar nevado indica que la casa acoge al viajero.", "castellyn-bread-on-the-sill-v1"],
 "venn-shae": ["scenes", "A diver swims beside a wreck with a jar of Venn-shae tied to his waist.", "Un buzo nada junto a un pecio con un frasco de Venn-shae atado a la cintura.", "venn-shae-diver-beside-wreck-v3"],
 "house-emberheart": ["scenes", "Founders inspect a newly cast cannon at the Anvilworks on Everfall.", "Los fundidores inspeccionan un cañón recién fundido en los talleres de Everfall.", "house-emberheart-everfall-foundry-v1"],
 "packthumb": ["creatures", "A barefoot guide pauses with a laden Spurback on a jungle caravan road.", "Una guía descalza hace una pausa con un lomoespolón de carga en un camino de la selva.", "spurback-barefoot-caravan-guide-v1"],
 "reckoners-ledger": ["scenes", "A clerk strikes through a name in red after the debt is paid.", "Una escribana tacha un nombre en rojo tras saldarse la deuda.", "reckoners-ledger-red-line-v1"],
 "veyren-quill": ["folk", "Veyren Quill sits in a Slatemouth tavern with a pearl and a sealed letter on the table.", "Veyren Quill está en una taberna de Slatemouth, con una perla y una carta sellada sobre la mesa.", "veyren-quill-slatemouth-knowing-gaze-v1"],
 "azura-blackbeak-the-siren-of-the-seas": ["folk", "Azura Blackbeak sings an order at dawn aboard the Banshee’s Call.", "Azura Pico Negro canta una orden al amanecer a bordo de la Llamada de la Plañidera.", "azura-blackbeak-dawn-order-v1"],
 "hrothgar-icevein": ["folk", "Hrothgar Icevein leads his crew across the sea ice ahead of the Frozen Crown.", "Hrothgar Vena de Hielo guía a su tripulación por el hielo marino frente a la Corona Helada.", "hrothgar-icevein-frozen-crown-v1"],
 "captain-umbrel": ["folk", "Captain Umbrel stands beside a lantern whose flame has dwindled to a blue bead.", "El capitán Umbrel está junto a un farol cuya llama se ha reducido a un punto azul.", "captain-umbrel-fading-lantern-v2"],
 "guilds-of-the-congress": ["scenes", "The Stillwrights hold their spring debate in a stillhouse beside a Goldwind canal.", "El gremio de destiladores celebra su debate de primavera en una destilería junto a un canal de Goldwind.", "guilds-of-the-congress-stillwrights-v1"],
 "silverfin-davin": ["folk", "Silverfin Davin laughs with his crew aboard the Ocean’s Grace.", "Davin, Aleta de Plata, se ríe con su tripulación a bordo de la Gracia del Océano.", "silverfin-davin-sunlit-laugh-v2"],
 "arcturus-ironheart": ["folk", "Arcturus Ironheart inspects a mechanism at Hollowkey with the Ironclad moored behind him.", "Arcturus Corazón de Hierro inspecciona un mecanismo en Cayo Hueco, con el Blindado amarrado detrás.", "arcturus-ironheart-hollowkey-shipyard-v1"],
 "kizur-malekium": ["folk", "Kizur keeps a distant sail in sight at dusk aboard the Darthmaw.", "Kizur mantiene a la vista una vela lejana al anochecer a bordo del Darthmaw.", "kizur-darthmaw-dusk-watch-v1"],
 "brightleaf": ["scenes", "A host serves brightleaf churned with seal fat in the Icy Expanse.", "Una anfitriona sirve hoja clara batida con grasa de foca en la Extensión Helada.", "brightleaf-icy-expanse-fat-tea-v1"],
 "maelis-windleaf": ["folk", "Maelis Windleaf recites the Dreadnaught’s name at dawn as her officers wait.", "Maelis Windleaf recita el nombre del Dreadnaught al amanecer mientras sus oficiales esperan.", "maelis-windleaf-dreadnaught-dawn-v1"],
 "captain-sabletooth": ["folk", "Captain Sabletooth polishes a cannon while a diver prepares the Deepforge’s diving bell.", "El capitán Sabletooth pule un cañón mientras un buzo prepara la campana de inmersión del Deepforge.", "captain-sabletooth-deepforge-bell-v1"],
 "elric-von-gainer": ["folk", "Elric von Gainer looks up from his grimoire in a hall overlooking Kohrvantis.", "Elric von Gainer levanta la vista de su grimorio en un salón con vistas a Kohrvantis.", "elric-von-gainer-black-grimoire-v2"],
 "innaro-of-the-fifteenth": ["folk", "Innaro gives orders to the Fifteenth Company on a pitching deck with Thom at his side.", "Innaro da órdenes a la Decimoquinta Compañía sobre la cubierta que cabecea, con Thom a su lado.", "innaro-thom-fifteenth-command-v1"],
 "storm-eye-jorvik": ["folk", "Storm-Eye Jorvik watches a squall approach as his crew reefs sail aboard the Stormcutter.", "Jorvik Ojo de Tormenta observa cómo se acerca un chubasco mientras su tripulación riza las velas a bordo del Stormcutter.", "storm-eye-jorvik-stormcutter-v1"],
 "zophiel": ["folk", "Zophiel delivers an order from memory aboard the Conqueror.", "Zophiel transmite de memoria una orden a bordo del Conqueror.", "zophiel-orders-by-heart-v1"],
 "vesper-zane": ["folk", "Vesper Zane buys a round in a Goldwind coffeehouse.", "Vesper Zane invita a una ronda en una casa de café de Ventoro.", "vesper-zane-coffeehouse-v1"],
 "charterhouse-company": ["powers", "A Charterhouse Company enforcer stops a salt porter while a clerk checks the order in Southhaven.", "Un guardia de la Compañía Casacarta detiene a un cargador de sal mientras una escribiente revisa la orden en Southhaven.", "charterhouse-company-salt-wharf-v1"],
 "salt-promise": ["scenes", "Before a voyage, a sailor and his mother each fold a pinch of salt from the same cellar into a cloth to keep until they meet again.", "Antes de un viaje, un marinero y su madre guardan cada uno una pizca de sal del mismo salero en un paño hasta volver a encontrarse.", "salt-promise-departure-v1", {height:864}],
 "house-starborn": ["scenes", "House Starborn astronomers chart the sky and the tides above the clouds of Highspire.", "Los astrónomos de la Casa Starborn trazan las estrellas y las mareas sobre las nubes de Highspire.", "house-starborn-observatory-v1", {height:864}],
 "green-fire": ["scenes", "The Green Fire reclaims a cleared field as the jungle advances fast enough for a guide to watch it grow.", "El Fuego Verde recupera un campo despejado mientras la selva avanza tan rápido que un guía puede verla crecer.", "green-fire-reclaims-field-v1", {height:864}],
 "eamos-goldwind": ["folk", "Eamos surveys the windblown gulf as the first harbor and University of Goldwind rise below him.", "Eamos contempla el golfo azotado por el viento mientras se levantan el primer puerto y la Universidad de Ventoro.", "eamos-goldwind-founding-v1", {height:864}],
 "mending": ["scenes", "Neighbors repair the worst-damaged roof together after the storm, while a darning spider tends a torn sleeve.", "Los vecinos reparan juntos el tejado más dañado tras la tormenta, mientras una araña zurcidora remienda una manga.", "mending-roof-after-storm-v1", {height:864}],
 "iliriel-the-perfect-form": ["scenes", "A sculptor searches for the smallest flaw in a marble figure beside a covered mirror in Iliriel's hall.", "Una escultora busca el defecto más pequeño en una figura de mármol junto a un espejo cubierto en el salón de Iliriel.", "iliriel-perfect-form-mirror-hall-v1", {width:1086,height:1448}],
 "drow": ["scenes", "Drow raiders carry stolen lamps, salt, and iron down into a mine shaft.", "Asaltantes drow llevan lámparas, sal y hierro robados al interior de una mina.", "drow-minehead-raid-v1", {height:864}],
 "khaz-aimar-maa-iq": ["folk", "Khaz'Aimar Maa'iq holds his ruby-set scimitar in his left hand as violet power rises from his right arm of obsidian.", "Khaz'Aimar Maa'iq sostiene el sable con rubíes en la mano izquierda mientras el poder violeta surge de su brazo derecho de obsidiana.", "khaz-aimar-blackhand-v1", {width:1024,height:1536}],
 "king-rune-of-valengrad": ["folk", "King Rune hovers before Valengrad’s gate beneath the Luminaria, ready to draw his greatsword.", "El rey Rune flota ante las puertas de Valengrad bajo la Luminaria, listo para desenvainar su mandoble.", "king-rune-valengrad-portrait-v1", {width:1024,height:1536}],
 "nameless-god": ["scenes", "A hermit keeps the silent hour with a prisoner beside the faceless image of the Nameless God.", "Un ermitaño comparte la hora de silencio con una prisionera junto a la imagen sin rostro del Dios Sin Nombre.", "nameless-god-silent-hour-v1", {width:1086,height:1448}],
 "coats-and-ranks-of-the-armada": ["powers", "A Grey Coat receives a blue coat at an Armada muster in Goldwind harbor.", "Un Recluta de Abrigo Gris recibe su abrigo azul durante una revista de la Armada en el puerto de Ventoro.", "armada-coats-ranks-muster-v1", {height:864}],
 "kaida-dragonfire": ["folk", "Kaida Dragonfire commands the pursuit of an Imperial ship as black fire burns across the wet rail.", "Kaida Dragonfire dirige la persecución de una nave imperial mientras su fuego negro arde sobre la baranda mojada.", "kaida-dragonfire-chase-v1", {height:864}],
 "didi": ["folk", "Didi points the way under an old leather cap in Goldwind’s Lower Harbor.", "Didi señala el camino con la gorra de cuero calada en el Puerto Bajo de Ventoro.", "didi-portrait-approved-v2", {width:1024,height:1536}],
 "marit": ["folk", "Merit corrects a sum in a ledger with her broom against her shoulder.", "Merit corrige una suma en un libro de cuentas con la escoba al hombro.", "merit-threadgold-portrait-approved-v2", {width:1024,height:1536}],
 "araye-moss": ["folk", "Araye Moss floats cross-legged above the deck while his shadow stands and tells a midnight tale across the sailcloth.", "Araye Moss flota con las piernas cruzadas sobre la cubierta, mientras su sombra cuenta de pie una historia de medianoche sobre la lona.", "araye-moss-fae-approved-v1", {width:1086,height:1448}],
 "maela-the-mender": ["scenes", "A healer offers tea after an all-night watch in a hospice of Maela.", "Una sanadora ofrece té tras pasar la noche velando en un hospicio de Maela.", "maela-hospice-watch-v1", {height:864}],
 "returned-crown-and-the-tollmen": ["scenes", "Northern gentry of the Returned Crown pass their pamphlets around a parlor table.", "Los nobles norteños de la Corona Retornada se pasan sus panfletos en una reunión de salón.", "returned-crown-pamphlets-v1", {height:864}],
 "naxithe-the-dream-eater": ["scenes", "Three neighbors wake from the same nightmare beneath the weeping eye of Naxithe.", "Tres vecinos despiertan de la misma pesadilla bajo el ojo lloroso de Naxithe.", "naxithe-shared-nightmare-v1", {width:1086,height:1448}],
 "wrong-coast": ["scenes", "The far southern coast narrows from jungle into ice above the unnaturally still Sealed Waters.", "La costa del extremo sur pasa de la selva al hielo sobre las aguas selladas, inmóviles de manera inquietante.", "wrong-coast-sealed-waters-v1", {height:864}],
 "ledger-wolves": ["scenes", "A shopkeeper finds the Ledger Wolves’ torn page pinned to her door in Goldwind’s lower rings.", "Una tendera encuentra una hoja rota del libro de los Lobos del Libro Mayor clavada en su puerta, en los anillos bajos de Ventoro.", "ledger-wolves-marked-door-v1", {height:864}],
 "daelhir": ["scenes", "A ship’s timekeeper turns a watch-glass in Daelhir’s shrine at the end of the watch.", "Un guardatiempo de barco da vuelta al reloj de arena en el santuario de Daelhir al terminar la guardia.", "daelhir-watch-glass-v1", {width:1086,height:1448}],
 "coral-kingdoms": ["scenes", "A sunlit court of the Coral Kingdoms rises above the darker reaches of the sea.", "Una corte iluminada de los Reinos de Coral se alza sobre las profundidades oscuras del mar.", "coral-kingdoms-sunlit-court-v1", {height:864}],
 "trials-of-ascension": ["powers", "A candidate swears the Vow before the Hunters, holding a new Bronze Sigil in the hall.", "Una aspirante pronuncia el Voto ante los Cazadores mientras sostiene su nuevo Sigilo de Bronce en el salón.", "trials-of-ascension-vow-v1", {height:864}],
 "theodora-nightshade": ["folk", "Theodora Nightshade tastes a drop in a harbor customs-house while the Nightingale waits at the quay.", "Theodora Nightshade prueba una gota en una aduana portuaria mientras el Nightingale espera en el muelle.", "theodora-nightshade-harbor-v1", {width:1024,height:1536}],
 "memnara-the-unbroken-thread": ["scenes", "A keeper holds the unbroken thread above a roll of names during Storm-Watch.", "Una guardiana sostiene el hilo intacto sobre una lista de nombres durante la Vigilia de la Tormenta.", "memnara-unbroken-thread-v1", {width:1086,height:1448}],
 "iceblade-twins": ["scenes", "The Frost Elf siblings discover matching cuts on their palms aboard the icebound Frostfang.", "Los hermanos elfos de la escarcha descubren cortes iguales en las palmas a bordo del Frostfang cubierto de hielo.", "iceblade-twins-frostfang-v1"],
 "midnight-patron": ["scenes", "A steward trades an old chart for raw Krysta while Velemnos watches from an upper window at Karn Sorroch.", "Un administrador cambia una carta antigua por Krysta en bruto mientras Velemnos observa desde una ventana alta en Karn Sorroch.", "midnight-patron-river-bargain-v1"],
 "drowning-mother": ["scenes", "An elder and child return salt to the rising tide beneath a gathering storm.", "Una anciana y una niña devuelven sal a la marea creciente bajo una tormenta que se aproxima.", "drowning-mother-salt-offering-v1"],
 "mercantile-congress": ["scenes", "Guild-masters weigh their chains of office to cast a vote in Goldwind’s Hall of Chains.", "Los maestros gremiales pesan sus cadenas de oficio para votar en el Salón de las Cadenas de Ventoro.", "mercantile-congress-chains-v1"],
 "hera-seaworth": ["folk", "Hera Seaworth pays a crewmate in coin as the Clean Page unloads at the quay.", "Hera Seaworth paga en monedas a un tripulante mientras descargan el barco en el muelle.", "hera-seaworth-coin-on-the-quay-v1"],
 "ranking-cards": ["scenes", "Two players turn over their Hunter cards in a game of Flip at Goldwind’s Lower Harbor.", "Dos jugadores revelan sus cartas de cazadores en una partida de Flip en el puerto bajo de Ventoro.", "ranking-cards-dockside-flip-v1"],
 "avalan-grant": ["folk", "Avalan Grant smiles with his hands in his pockets and his coat draped over his shoulders on the Karnivool.", "Avalan Grant sonríe a bordo del Karnivool, con las manos en los bolsillos y el abrigo sobre los hombros.", "avalan-grant-karnivool-portrait-v1", {width:1024,height:1536}],
 "lucy-grant": ["folk", "Lucy Grant flies over the Karnivool’s deck in the finale, wearing her gold bracelet of Okram.", "Lucy Grant vuela sobre la cubierta del Karnivool en el cierre del espectáculo, con su brazalete de oro de Okram.", "lucy-grant-karnivool-finale-v1", {height:864}],
 "janus-rune": ["scenes", "Imperial gold changes hands beside a shipment of dark glass in Black Harbor.", "Oro imperial cambia de manos junto a un cargamento de vidrio oscuro en Puerto Negro.", "janus-rune-dark-glass-v1", {height:864}],
 "siroc-the-swift": ["scenes", "Siroc sails the Wind Dancer across a dead calm while his pursuers’ sails hang slack.", "Siroc lleva la Danzarina del Viento a toda vela en un mar en calma, mientras las velas de sus perseguidores cuelgan inmóviles.", "siroc-wind-dancer-v1", {height:864}],
 "daemons": ["scenes", "A scholar hesitates before an Orka mask as a strange shape appears in the reflection.", "Una estudiosa vacila ante una máscara orka mientras una silueta extraña aparece en el reflejo.", "daemons-pact-mask-reflection-v1", {height:864}],
 "sacred-flame": ["scenes", "Three Sacred Flame hunters light a white seal-lamp at a rift outside Jakupur.", "Una Pira de la Llama Sagrada enciende una lámpara de sello en el umbral de una grieta cerca de Jakupur.", "sacred-flame-white-seal-v1", {height:864}],
 "celestine-goldspire": ["folk", "Celestine checks the board-price while her father prepares to announce it at the Goldspire Exchange.", "Celestine revisa el precio de tablero mientras su padre se prepara para anunciarlo en la Bolsa Doraguja.", "celestine-goldspire-morning-ledger-v1", {height:864}],
 "the-warped": ["scenes", "A lender offers bread at a stall in a Faewild ledger-town.", "Un prestamista ofrece pan en un puesto de un pueblo del libro, en el Feérico.", "warped-frostline-ledger-v1", {height:864}],
 "orka": ["scenes", "An Orka lord holds up a pact mask overlooking a city of the old empire.", "Un señor orka alza la máscara de su pacto ante una ciudad del antiguo imperio.", "orka-city-pact-mask-v1", {height:864}],
 "the-southern-survey": ["scenes", "The Clear Sight and the four other black-hulled ships of the Southern Survey lie at anchor off Ironfort.", "La Vista Clara y los otros cuatro barcos de casco negro del Reconocimiento del Sur fondean frente a Fuerte de Hierro.", "southern-survey-black-fleet-v1", {height:864}],
 "bonewatchers": ["powers", "A Bonewatcher chief examines the salt a caravan offers for safe passage.", "Un jefe de los Vigilahuesos examina la sal que una caravana ofrece a cambio de paso seguro.", "bonewatchers-salt-trade-v1", {height:864}],
 "the-moot-of-banners": ["scenes", "A delegate addresses the assembled houses in Goldwind’s Banner Hall.", "Una delegada toma la palabra ante las casas reunidas en el Salón de las Banderas de Ventoro.", "moot-of-banners-session-v1", {height:864}],
 "dream-eaters": ["scenes", "A roamer raises a lantern as part of a stair vanishes in the Roam.", "Un errante alza su farol mientras un tramo de la escalera se desvanece en la Errancia.", "dream-eaters-folding-stair-v1", {height:864}],
 "hugo-goldvein": ["folk", "Kaskan’s regent considers a trade offer overlooking the harbor.", "El regente de Kaskan considera una oferta comercial frente al puerto.", "hugo-goldvein-kaskan-harbor-v1", {height:864}],
 "ghral": ["folk", "Ghral reads a dispatch at the Maudan Palace while a member of the Gilded Scales waits.", "Ghral lee un informe en el Palacio Maudan mientras un miembro de las Escamas Doradas espera.", "ghral-maudan-palace-v1", {height:864}],
 "elowen-silverthorn": ["folk", "Elowen Silverthorn watches a hand take shape in the mist beside a tomb in Briarcrown.", "Elowen Espinaplata observa cómo una mano toma forma en la niebla junto a una tumba en Corona de Zarzas.", "elowen-silverthorn-briarcrown-v1", {height:864}],
 "knights-of-the-northern-lights": ["powers", "An Amalorian patrol keeps watch near Ironfort beneath the northern lights.", "Una patrulla amaloriana hace guardia cerca de Fuerte de Hierro bajo la aurora.", "knights-of-the-northern-lights-ironfort-v1", {height:864}],
 "spire-floor": ["scenes", "The Twelve Flags call the board-price around the empty thirteenth socket on the Spire Floor.", "Las Doce Banderas anuncian el precio de tablero alrededor del decimotercer hueco vacío en la Bolsa Doraguja.", "spire-floor-empty-socket-v2"],
 "sister-smoke": ["folk", "Lumai Okonja steadies a boat carrying two workers away from a plantation near Southhaven.", "Lumai Okonja sostiene la barca en la que dos trabajadores escapan de una plantación cerca de Puerto Sur.", "sister-smoke-river-passage-v1", {height:864}],
 "iron-table": ["scenes", "Twelve chairs surround the Iron Table beneath the dome of Kohrvantis, with the Emperor’s throne at the center.", "Doce asientos rodean la Mesa de Hierro bajo la cúpula de Kohrvantis, con el trono del emperador en el centro.", "iron-table-kohrvantis-v1", {height:864}],
 "the-registrar": ["folk", "The Registrar emerges from Goldwind’s fog as the last sparks of a spell fade.", "El Registrador aparece entre la niebla de Ventoro mientras se apagan las últimas chispas de un hechizo.", "the-registrar-sea-fog-v1", {height:864}],
 "brine-brotherhood": ["scenes", "Sigrun Kell divides the catch at Frosthold’s icy waterfront.", "Sigrun Kell reparte la pesca en el muelle helado de Bastión de Escarcha.", "brine-brotherhood-frosthold-v1"],
 "lanternwrights-guild": ["scenes", "Halden Lume and his apprentice test a lighthouse lens in their Goldwind workshop.", "Halden Lume y su aprendiz prueban una lente de faro en su taller de Ventoro.", "lanternwrights-guild-lighthouse-lens-v1"],
 "verdant-pact": ["scenes", "A freshly planted seedling stands in a logged clearing as two members of the Verdant Pact look on.", "Un brote recién plantado queda entre los tocones mientras dos miembros del Pacto Verde observan.", "verdant-pact-clearing-v1"],
 "sunspine-run": ["scenes", "Silver-crested Sissix leads the pack around a red-dirt turn in Jakupur.", "Sissix, de cresta plateada, lidera la carrera en una curva de tierra roja en Jakupur.", "sunspine-run-sissix-v2"],
 "house-greymoor": ["powers", "House Greymoor’s green saurian claw flies over the Fairhand veranda as Lady Imara pays the wages.", "El estandarte de la garra sauriana de la Casa Paramogrís cuelga del corredor de Fairhand mientras lady Imara paga el jornal.", "greymoor-saurian-banner-v1"],
 "ezra": ["scenes", "A Shieldmaiden makes a vow before a witness as the First-Sail crews prepare to depart.", "Una doncella del escudo hace un juramento ante un testigo mientras las tripulaciones se preparan para zarpar.", "ezra-first-sail-vow-v1"],
 "court-of-bones": ["scenes", "A blackened copper coin lies beside the stairs of a flooded vault beneath Goldwind.", "Una moneda de cobre ennegrecida yace junto a la escalera de una cámara inundada bajo Ventoro.", "court-of-bones-flooded-vault-v1"],
 "ecler": ["folk", "Ecler pauses beside a honey pastry left by the open ledger in the Reckoners’ Hall.", "Ecler se detiene ante un pastel de miel que alguien dejó junto al libro mayor en la Casa de los Tesoreros.", "ecler-honey-pastry-v1"],
 "house-silverthorn": ["powers", "House Silverthorn’s banner, a silver thorn branch on midnight blue, hangs outside a locksmith’s workshop in Briarcrown.", "El estandarte de la Casa Espinaplata, una rama de espinas plateada sobre azul medianoche, cuelga de un taller de cerrajería en Briarcrown.", "silverthorn-locksmith-banner-v1"],
 "kessa-of-the-crossroads": ["scenes", "A messenger leaves a coin at a crossroads as a stranger approaches.", "Una mensajera deja una moneda en una encrucijada mientras se acerca un viajero.", "kessa-crossroads-offering-v1"],
 "tidecaller-corisande-lark": ["folk", "Corisande Lark listens to a bandaged dockworker at the Sea-Gate chapel in Goldwind.", "Corisande Alondra escucha a un trabajador del muelle con el brazo vendado en la capilla del puerto de Ventoro.", "corisande-sea-gate-chapel-v1"],
 "ottar-glimm": ["folk", "Ottar Glimm examines a drowned Anchor by lamplight in his workshop in Duskmire Haven.", "Ottar Glimm examina un Ancla ahogada a la luz de una lámpara en su taller de Duskmire.", "ottar-glimm-drowned-anchor-v1"],
 "kohr-imperium": ["scenes", "At dawn, the Iron Host climbs the causeway to Kohrvantis beneath the golden dome.", "Al amanecer, la Hueste de Hierro sube por la calzada de Kohrvantis bajo la cúpula dorada.", "kohr-imperium-kohrvantis-dawn-approved-v1", {height:864}],
 "brother-dog": ["scenes", "A traveler fills a wayside bowl for her dog on a coastal road.", "Una viajera llena un cuenco junto al camino de la costa para su perro.", "brother-dog-wayside-bowl-approved-v1"],
 "ash-wardens": ["powers", "Two Ash Wardens listen among the obsidian trees of Everfall’s Glass Forest.", "Dos Guardianes de Ceniza escuchan entre los árboles de obsidiana del Bosque de Vidrio de Everfall.", "ash-wardens-glass-forest-approved-v1"],
 "patchwork": ["folk", "Travelers compare embroidered patches at the Artisans’ Faire in Goldwind.", "Unos viajeros comparan sus parches bordados en la feria de artesanos de Ventoro.", "patchwork-artisans-faire-approved-v1"],
 "trade-of-the-coral-courts": ["scenes", "A Pelagar pact-warden sings to a delegate of the Coral Courts beside pearls and a bell at Pearl Groove.", "En el Surco de Perlas, un guardián de la Casa Pelagar recibe con un canto a una delegada de las Cortes de Coral, junto a una campana y un cuenco de perlas.", "coral-courts-pearls-and-bells-approved-v1"],
 "southhaven": ["scenes", "A merchant shares a rumor as workers move cotton and barrels along the Southhaven waterfront.", "Un comerciante susurra un rumor mientras los cargadores trasladan fardos de algodón y barriles por el muelle de Puerto Sur.", "southhaven-rainlit-market-approved-v1"],
 "aurelion": ["scenes", "The Sunforge works glow above Aurelion’s harbor as smoke drifts over the strait.", "Las fraguas de la Casa Sunforge iluminan el puerto de Aurelion mientras el humo cruza el estrecho.", "aurelion-sunforge-harbor-approved-v1"],
 "chartwrights": ["powers", "A chartwright plots the coast of a newly risen island while her crewmate watches the reefs.", "Una cartógrafa traza la costa de una isla recién emergida mientras su compañera vigila los arrecifes.", "chartwrights-new-island-approved-v1"],
 "sunken-thrones": ["scenes", "A court of lantern-jawed creatures gathers before its sovereign in the abyss.", "Una corte de criaturas de mandíbulas luminosas se reúne ante su soberano en el abismo.", "sunken-thrones-abyssal-court-approved-v1"],
 "old-pell": ["folk", "Old Pell holds up a purse as an apprentice checks his empty belt in Goldwind’s Lower Harbor.", "Vieja Pell muestra una bolsa mientras un aprendiz se palpa el cinturón en el Puerto Bajo de Ventoro.", "old-pell-harbor-lesson-approved-v1"],
 "hearth-customs": ["scenes", "A traveler hangs her childhood Naming Spoon on the kitchen wall when she returns home.", "Una viajera vuelve a colgar la cuchara de su infancia en la cocina al regresar a casa.", "hearth-customs-naming-spoon-approved-v1"],
 "calendar": ["scenes", "A scholar watches Kalvatar’s moons at different phases from a coastal tower.", "Una estudiosa observa las dos lunas de Kalvatar en fases distintas desde una torre costera.", "charter-calendar-two-moons-approved-v1"],
 "heartland": ["scenes", "Vineyards overlook the sails of Goldwind Gulf and the kites above the city.", "Desde los viñedos se ven las velas del golfo de Ventoro y las cometas sobre la ciudad.", "central-heartland-goldwind-gulf-vineyards-approved-v1"],
 "veil": ["scenes", "A lamp still burns in the empty ward-house, and a dog refuses to cross an unseen line.", "Una lámpara sigue encendida en la casa de guardia vacía y un perro se niega a cruzar una línea invisible.", "veil-empty-wardhouse-approved-v1"],
 "cycle": ["scenes", "Harvesters gather sheaves on terraces above the sea on Greenday.", "En el día de los campos y la cosecha, se recogen gavillas en las terrazas sobre el mar.", "cycle-greenday-harvest-approved-v1"],
 "languages-of-the-archipelago": ["scenes", "A dragonborn shipper interprets between a mainland traveler and a clerk at Ironfort.", "Una dracónida hace de intérprete entre un viajero del continente y una escribana de Fuerte de Hierro.", "languages-ironfort-interpreter-approved-v1"],
 "talk-of-175-ec": ["scenes", "An island newly risen off the southern lanes emerges from the mist.", "Una isla recién emergida al margen de las rutas del sur asoma entre la niebla.", "talk-of-175-ec-uncharted-island-approved-v1"],
 "month-names": ["scenes", "Korin of Ezra pauses on his threshold, with his bag on his shoulder and his eyes on a sail.", "Korin de Ezra se detiene en el umbral, con el equipaje al hombro y la mirada puesta en una vela.", "month-names-korin-of-ezra-approved-v1"],
 "easthold-westwatch-and-pearl-groove": ["scenes", "The fishing fleet returns to Easthold as the waterfront market opens at sunrise.", "La flota pesquera regresa a Bastión del Este mientras abre el mercado del puerto al amanecer.", "easthold-fishing-market-approved-v1"],
 "hundred-and-fifty-ways": ["scenes", "A mender watches a red thread find the eye of a needle on its own.", "Una costurera observa cómo un hilo rojo atraviesa por sí solo el ojo de la aguja.", "hundred-and-fifty-ways-self-threading-needle-approved-v1"],
 "common-beasts": ["scenes", "A pack of gray wolves watches deer across a misty Frontier moor.", "Una manada de lobos grises vigila a unos ciervos en un páramo brumoso de la Frontera.", "common-beasts-frontier-greycoats-approved-v1"],
 "faewild-politics": ["scenes", "A Summer envoy delivers a chest to settle the Court’s annual debt to Autumn.", "Una enviada de Verano entrega un cofre para saldar la deuda anual de su corte con Otoño.", "faewild-politics-the-settling-approved-v1"],
 "festivals-of-the-heartland": ["scenes", "The Lanterns of Unity guide returning ships into a Heartland harbor on the last night of Okram.", "Las Linternas de la Unidad guían a los barcos que regresan a un puerto del Corazón en la última noche de Okram.", "festivals-of-the-heartland-lanterns-of-unity-approved-v1"],
 "assios-and-the-wider-world": ["scenes", "On a clear morning, the southern coast of Assios is visible across the strait from Ironfort.", "En una mañana despejada, la costa sur de Assios se distingue desde Fuerte de Hierro al otro lado del estrecho.", "assios-from-ironfort-approved-v1"],
 "abyssara-the-black-below": ["scenes", "A sea-folk scout stops at the lip of the Abyssara trench, where the light ends.", "Una exploradora del pueblo del mar se detiene en el borde de la fosa de Abyssara, donde se acaba la luz.", "abyssara-at-the-edge-approved-v1"],
 "magic-in-the-islands": ["scenes", "A practitioner makes the Krysta ring under the eye of an Arcane Registry witness.", "Una practicante hace vibrar la Krysta bajo la mirada de un testigo del Registro Arcano.", "magic-in-the-islands-registry-witness-approved-v1"],
 "companions": ["scenes", "A fisher coils a line beside a lampet and a lantern mouse as the boat returns at dusk.", "Una pescadora recoge el cabo junto a un lampet y un ratón linterna mientras el barco vuelve al anochecer.", "companions-twilight-boat-approved-v1"],
 "king-tide": ["scenes", "The two moons shine over the flooded lanes of a harbor during the King Tide.", "Las dos lunas iluminan las calles inundadas de un puerto durante la Marea Rey.", "king-tide-flooded-harbor-approved-v1"],
 "festivals-of-the-frontier": ["scenes", "The Frontier gathers around the Ironwake bonfires to remember the garrison dead.", "La gente de la Frontera se reúne en torno a las hogueras de la Vela de Hierro para recordar a los caídos de la guarnición.", "festivals-of-the-frontier-ironwake-approved-v1"],
 "monumak": ["scenes", "A cart of raw Krysta follows the road from the Blackstone Mines down to Slatemouth.", "Un carro de Krysta en bruto baja por el camino que une las minas de Blackstone con Bocapizarra.", "monumak-road-to-slatemouth-approved-v1"],
 "games-and-pastimes": ["scenes", "Tidecall players chase the cork ball as the incoming tide reaches the callstone.", "Los jugadores de la Llamada de la Marea persiguen la pelota de corcho mientras la marea alcanza la piedra que marca el final del partido.", "games-and-pastimes-tidecall-approved-v1"],
 "travel": ["scenes", "An Armada courier cutter threads its way through a rough passage between islands.", "Un cúter correo de la Armada cruza un paso de fuerte oleaje entre las islas.", "travel-armada-courier-approved-v1"],
 "manners-among-the-peoples": ["scenes", "A customer laughs at a Pocchin merchant’s extravagant opening offer.", "Una clienta se ríe de la primera oferta desorbitada de un mercader pocchin.", "manners-pocchin-fat-offer-approved-v1"],
 "festivals-of-the-wilds": ["scenes", "Canoes race below Malim’s Stair during the Laughing Water festival, with music and offerings along the banks.", "Las canoas compiten al pie de las cascadas de Malim mientras hay música y ofrendas en las orillas.", "festivals-of-the-wilds-laughing-water-approved-v1"],
 "changelings": ["scenes", "A woman comes face to face with the changeling who borrowed her likeness.", "Una mujer se cruza con la cambiada que lleva su rostro prestado.", "changelings-borrowed-face-approved-v1"],
 "sea-customs": ["scenes", "A sailor slips a silver Tide into a boot before sailing south.", "Un marinero guarda una moneda de plata en la bota antes de zarpar hacia el sur.", "sea-customs-tide-in-a-boot-approved-v1"],
 "festivals-of-the-ice": ["scenes", "Families gather on the ice to watch the aurora at the Ghostlight Vigil.", "Las familias se reúnen sobre el hielo para ver la aurora durante la vigilia.", "festivals-of-the-ice-ghostlight-vigil-approved-v1"],
 "xathnatraz": ["scenes", "A ship keeps its distance from the black cliffs of Xathnatraz and the lights of Valengrad.", "Un barco guarda distancia de los acantilados negros de Xathnatraz y las luces de Valengrad.", "xathnatraz-valengrad-offshore-approved-v1"],
 "kalashtar": ["scenes", "A woman wakes from a true dream of the First Bloom, with a faint green glow in her eyes.", "Una mujer despierta de un sueño verdadero de la Primera Flor con un tenue brillo verde en los ojos.", "kalashtar-first-bloom-approved-v1"],
 "dress-and-the-five-glance-read": ["scenes", "Three travelers on the Goldwind quay wear colors, metals and fabrics that tell where they come from.", "En el muelle de Ventoro, la ropa, los metales y los colores de tres viajeros dan pistas sobre su procedencia.", "five-glance-goldwind-quay-approved-v1"],
 "karn-sorroch": ["scenes", "Carts of raw Krysta leave the fortified mining camp at Karn Sorroch as the blue lamps light the river gate.", "Carros de Krysta en bruto salen del campamento minero de Karn Sorroch mientras las lámparas azules iluminan la puerta junto al río.", "karn-sorroch-river-gate-approved-v1"],
 "frost-elves": ["scenes", "Two Frost Elves return from fishing to a hall of bone, hide and packed snow.", "Dos elfos de la Escarcha regresan de pescar a un salón de hueso, piel y nieve apisonada.", "frost-elves-long-night-fishing-approved-v1"],
 "whispering-current": ["scenes", "A keeper listens where two currents meet in the Twilight Reaches.", "Una guardiana escucha en el punto donde se cruzan dos corrientes de los Dominios Crepusculares.", "whispering-current-secret-keeper-approved-v1"],
 "charms-and-workings": ["scenes", "A Goldwind refiner displays a Tide-Glass and a Steady Lantern as rain falls on the harbor.", "Una refinadora de Ventoro muestra un frasco que sigue la marea y una linterna de llama firme mientras llueve sobre el puerto.", "charms-and-workings-tide-glass-approved-v1"],
 "ironport": ["scenes", "Merchants bargain by the docks of Slatemouth beneath the Rusty Bucket’s sign.", "Unos mercaderes negocian en el muelle de Bocapizarra, bajo el letrero de la taberna del Cubo Oxidado.", "slatemouth-docks-approved-v1"],
 "food-of-the-islands": ["scenes", "Saltknots, candied honeywrack, smoked herring and chowder-loaves fill a waterfront baker’s counter.", "Panes en forma de nudos marineros, algas confitadas, arenque ahumado y sopa servida en pan llenan el mostrador de una panadería del puerto.", "food-of-the-islands-waterfront-bakery-approved-v1"],
 "still-days": ["scenes", "An iron chain closes the harbor on the first of the Still Days.", "Una cadena de hierro cierra el puerto el primero de los Días Quietos.", "still-days-the-shutting-approved-v1"],
 "sill": ["scenes", "A neighbor pauses at a sill where someone has left boots, fruit, fish and a mended net.", "Una vecina se detiene ante un alféizar donde alguien dejó botas, fruta, pescado y una red remendada.", "sill-harbor-gifts-approved-v1"],
 "bogborn": ["scenes", "Reed-collared kin gather on the deck of a stilt house above the Slowwater.", "Una familia con collares de junco se reúne en la terraza de una casa sobre pilotes en Aguamansa.", "bogborn-slowwater-roost-approved-v1"],
 "thorne-estate": ["scenes", "The Wingates drill among the ruins of the Thorne Estate as dawn breaks over the old dock.", "Los Wingate se ejercitan entre las ruinas de la Finca Espino mientras amanece sobre el viejo muelle.", "thorne-estate-wingate-camp-approved-v1"],
 "greyhaven": ["scenes", "A harbor bell guides a fishing boat through the murk at Greyhaven.", "Una campana guía a un pesquero entre la niebla de Puerto Gris.", "greyhaven-bell-in-the-murk-approved-v1"],
 "elyria": ["scenes", "Two elves cross an old bridge between Elyria’s pale towers and ancient trees.", "Dos elfos cruzan un puente entre las torres claras y los árboles centenarios de Elyria.", "elyria-wooded-terraces-approved-v1"],
 "grey-fathoms": ["scenes", "A keeper holds a pearl in the silver-lit caves of the Grey Fathoms as a drowned sailor stirs.", "Una guardiana sostiene una perla en las cuevas plateadas de las Brazas Grises mientras un marinero ahogado despierta.", "grey-fathoms-pearl-and-song-approved-v1"],
 "winter-kin": ["scenes", "A traveler arrives through the snow to a warm meal and a place by the fire.", "Una viajera llega entre la nieve y encuentra un plato caliente y un sitio junto al fuego.", "winter-kin-place-by-the-fire-approved-v1"],
 "patches": ["scenes", "A weathered sailor’s coat carries hand-stitched badges from ports across the islands.", "Un abrigo de marinero lleva parches bordados a mano de distintos puertos del archipiélago.", "patches-sailors-coat-approved-v1"],
 "tenants": ["scenes", "A single luminous eye fills Squint’s lens, framed by the bronze points of its wide rim.", "Un solo ojo luminoso llena la lente de Bizco, enmarcado por las puntas de bronce de su aro.", "tenants-squint-approved-v2"],
 "northreach": ["scenes", "Northreach horses gallop along a moor road through heather and gorse.", "Caballos del Confín del Norte galopan por un camino entre brezos y tojos.", "northreach-moorland-horses-approved-v1"],
 "pearl-groove-and-the-pelagar-isle": ["scenes", "A pearl diver surfaces above the oyster beds of Pearl Groove.", "Una buceadora sale a respirar sobre los bancos de ostras del Surco de Perlas.", "pearl-groove-lagoon-diver-approved-v1"],
 "thin-places": ["scenes", "A still spring reflects a sunlit sky that does not match the clouds overhead.", "Un manantial refleja un cielo soleado bajo las nubes grises del páramo.", "thin-places-wrong-sky-approved-v1"],
 "door-coins": ["scenes", "A visitor sets a holed copper Bit on the lintel of a new home.", "Una visitante coloca una Ola de cobre perforada en el dintel de una casa nueva.", "door-coins-lintel-approved-v1"],
 "first-bread": ["scenes", "An innkeeper sets a newcomer’s first meal before them. A stranger has already paid for it.", "Una posadera sirve la primera comida de un viajero recién llegado. Alguien ya pagó por ella.", "first-bread-harbor-inn-approved-v1"],
 "kellum": ["scenes", "A sailor offers the first drop of kellum to the sea.", "Un marinero ofrece al mar la primera gota de kellum.", "kellum-first-drop-approved-v1"],
 "the-keeping": ["scenes", "A keeper tends the hearth before dawn while a hearth newt sleeps on the first coal.", "Antes del amanecer, una mujer aviva el fuego mientras un tritón del hogar duerme sobre la primera brasa.", "the-keeping-first-coal-approved-v1"],
 "the-roam": ["scenes", "A traveler follows the roads of the Roam, with four seasonal lands in view.", "Una viajera recorre los caminos de la Errancia, con las cuatro estaciones a la vista.", "the-roam-four-seasons-approved-v1"],
 "two-moons-and-the-tides": ["scenes", "A child chalks the morning’s high-water mark under Valtaire and Ciel.", "Una niña marca con tiza hasta dónde subió el mar, bajo Valtaire y Ciel.", "two-moons-chalk-tide-approved-v1"],
 "lighthouses": ["scenes", "A keeper tends a lighthouse flame in a storm while another light answers across the water.", "Un farero cuida la llama durante la tormenta mientras otro faro responde al otro lado del agua.", "lighthouses-long-watch-approved-v1"],
 "charter-mint": ["scenes", "Two Reckoners watch a gold pour at the Charter Mint. A square Orsal stamped with the sun face of Ors rests in the foreground.", "Dos contadores presencian el vertido del oro en la Casa de Moneda. En primer plano descansa un Orsal cuadrado con el rostro solar de Ors.", "charter-mint-gold-pour-approved-v1"],
 "stillwater": ["scenes", "Sailors take to the oars as an Old Shell surfaces inside the glassy circle of the Stillwater.", "Los marineros toman los remos mientras una tortuga sabia emerge en el círculo terso del Agua Quieta.", "stillwater-old-shell-approved-v1"],
 "returning-cup": ["scenes", "A neighbor leaves bread while cups wait upright in the windows and the fleet returns to Okram.", "Una vecina deja pan mientras las tazas esperan boca arriba en las ventanas y la flota regresa a Okram.", "returning-cup-okram-approved-v2"],
 "fishbread": ["folk", "Fishbread sleeps on the highest of the Warm Steps of Ixtalu beside an offering of fishbread.", "Panpescado duerme en el escalón más alto de los Escalones Tibios de Ixtalu, junto a un panpescado que le dejaron de ofrenda.", "fishbread-cat-approved-v1"],
 "fishbread-food": ["scenes", "A Jakupur fishbread with grilled river fish, red pepper and herbs, served in a leaf.", "Panpescado de Jakupur con pescado de río a la brasa, ají rojo y hierbas, servido en una hoja.", "fishbread-jakupur-approved-v1"],
 "coinage": ["scenes", "The four coins of Kalvatar: a holed copper Bit, a silver Tide, a gold Anchor, and a square Orsal stamped with the sun face of Ors.", "Las cuatro monedas de Kalvatar: una Ola de cobre perforada, una Marea de plata, un Ancla de oro y un Orsal cuadrado con el rostro solar de Ors.", "coinage-approved-v1"],
 "serpents-coil": ["scenes", "A schooner threads the reefs at low tide.", "Una goleta cruza los arrecifes en bajamar.", "serpents-coil", {"width": 1536, "height": 864}],
 "halfwake": ["scenes", "Lanterns reflect in the glass vault above Halfwake.", "Los faroles se reflejan en la bóveda de vidrio de Duermevela.", "halfwake", {"width": 1536, "height": 864}],
 "suns-grave": ["scenes", "Two fishers find gold leaf in their net.", "Dos pescadores encuentran una lámina de oro en su red.", "suns-grave", {"width": 1536, "height": 864}],
 "slowwater": ["scenes", "A lizardfolk guide poles a reed boat through the marsh.", "Un guía lagarto impulsa una barca de juncos por la ciénaga.", "slowwater", {"width": 1536, "height": 864}],
 "signed-works": ["scenes", "An armorer inspects her mark beside the guild stamp.", "Una armera examina su marca junto al sello del gremio.", "signed-works", {"width": 1536, "height": 1024}],
 "cistern-door": ["scenes", "A kobold sweeps beside the dwarven wall.", "Un kobold barre junto al muro enano.", "cistern-door", {"width": 1536, "height": 864}],
 "merrin-games": ["scenes", "Harbor grandmothers judge a fish chowder.", "Las abuelas del puerto prueban un guiso de pescado.", "merrin-games", {"width": 1536, "height": 864}],
 "answering-light": ["scenes", "A child raises a lantern to answer a passing ship.", "Un niño alza un farol en respuesta a un barco que pasa.", "answering-light", {"width": 1536, "height": 864}],
 "naming-spoon": ["scenes", "A returning sailor rests her hand beside her spoon.", "Una marinera que ha vuelto a casa apoya la mano junto a su cuchara.", "naming-spoon", {"width": 1536, "height": 864}],
 "chalk-tide": ["scenes", "Children chalk the high-water mark on the quay.", "Dos niños marcan con tiza la pleamar en el muelle.", "chalk-tide", {"width": 1536, "height": 864}],
 "goldwind-kites": ["scenes", "A patchwork fish kite rises above Goldwind.", "Una cometa de retazos en forma de pez se eleva sobre Ventoro.", "goldwind-kites", {"width": 1536, "height": 864}],
 "chainbreakers": ["scenes", "Freed miners burn a debt ledger at dawn.", "Los mineros liberados queman un libro de deudas al amanecer.", "chainbreakers", {"width": 1536, "height": 864}],
 "savannas": ["scenes", "Centaurs follow the well road ahead of a storm.", "Los centauros siguen la ruta de los pozos antes de la tormenta.", "savannas", {"width": 1536, "height": 786}],
 "naxtumen": ["scenes", "A chant-keeper sees a ship in the smoke.", "Una guardiana de los cantos ve un barco en el humo.", "naxtumen", {"width": 1536, "height": 864}],
 "coinsday-reading": ["scenes", "A runner waits as the prices are read at noon.", "Una mensajera espera durante la lectura de precios al mediodía.", "coinsday-reading", {"width": 1536, "height": 864}],
 "drinkseed": ["scenes", "Drinkseed soaks in a fen kitchen.", "El drinkseed se remoja en una cocina del pantano.", "drinkseed", {"width": 1536, "height": 1024}],
 "the-grandfather": ["scenes", "Caretakers from the four Courts tend the Grandfather's wounded roots.", "Cuidadores de las cuatro Cortes atienden las raíces heridas del Árbol Ancestral.", "the-grandfather-four-courts-v2"],
 "blue-folk": ["scenes", "Travelers draw water at a well in the dry isles.", "Unos viajeros sacan agua de un pozo en las islas secas.", "blue-folk", {"width": 1536, "height": 864}],
 "driftborn": ["scenes", "Driftborn families lash their boats together at sunset.", "Las familias Driftborn amarran sus barcos entre sí al atardecer.", "driftborn", {"width": 1536, "height": 864}],
 "mirehorn": ["scenes", "A mirehorn pulls a plough through a flooded field.", "Un mirehorn arrastra un arado por un campo inundado.", "mirehorn", {"width": 1536, "height": 864}],
 "giants-table": ["scenes", "Horned moorhorses circle the stone at sunrise.", "Caballos cornudos rodean la losa al amanecer.", "giants-table", {"width": 1536, "height": 768}],
 "inkers-circle": ["scenes", "A printer lifts a fresh sheet of Hunter Ranking cards.", "Un impresor levanta una hoja recién impresa de cartas de cazadores.", "inkers-circle", {"width": 1536, "height": 864}],
 "brassfield": ["scenes", "Indentured cane workers return past the Company mill as a clerk records their debts.", "Los trabajadores endeudados vuelven junto al ingenio de la Compañía mientras un escribiente registra sus deudas.", "brassfield-company-town-v2"],
 "red-choir": ["scenes", "Sahuagin priests sing beneath the King Tide.", "Los sacerdotes sahuagin cantan bajo la gran marea.", "red-choir", {"width": 1536, "height": 864}],
 "silver-ships": ["scenes", "Unlit ships cross a moonlit sea.", "Barcos sin faroles cruzan un mar iluminado por la luna.", "silver-ships", {"width": 1536, "height": 786}],
 'azhani': ['folk', 'Azhani Emberstep dances on glowing embers at the Gullmarket.', 'Azhani Pisabrasas baila sobre las brasas en el Mercado de las Gaviotas.', 'azhani', {width:1024,height:1536}],
 "the-commons": ["scenes", "Neighbors trade and work along a street in the Commons.", "Los vecinos compran y trabajan en una calle del Común.", "the-commons-approved-v1", {"width": 1536, "height": 1024}],
 "the-canals": ["scenes", "A boatwoman sings as she passes beneath the Kettle Bridge.", "Una barquera canta al pasar bajo el Puente de la Tetera.", "the-canals-approved-v1", {"width": 1536, "height": 1024}],
 "gullmarket": ["scenes", "The Gullmarket pricecaller calls from her crate as neighbors shop and eat.", "La pregonera del Mercado de las Gaviotas canta los precios desde su caja mientras los vecinos compran y comen.", "gullmarket-approved-v1", {"width": 1536, "height": 1024}],
 "lower-harbor": ["scenes", "A fisher leaves salt on the Salt Steps before the dawn departure.", "Una pescadora deja sal en los Escalones de la Sal antes de zarpar al amanecer.", "lower-harbor-approved-v1", {"width": 1536, "height": 1024}],
 "the-ropewalks": ["scenes", "Ropewalkers lay rope in the long sheds beside the sail-lofts.", "Los cordeleros fabrican cabos en las largas naves junto a los talleres de velas.", "the-ropewalks-approved-v1", {"width": 1536, "height": 1024}],
 "the-smokes": ["scenes", "Salters and coopers prepare the catch beside the smokehouses.", "Saladores y toneleros preparan la pesca junto a los ahumaderos.", "the-smokes-approved-v1", {"width": 1536, "height": 1024}],
 "the-tangle": ["scenes", "Neighbors gather around the Common Hearth at dusk.", "Los vecinos se reúnen alrededor del hogar comunitario al anochecer.", "the-tangle-approved-v1", {"width": 1536, "height": 1024}],
 "kitehill": ["scenes", "Kitefighters compete above the bay as spectators cheer from bleachers and rooftops.", "Los combatientes de cometas compiten sobre la bahía mientras el público anima desde las gradas y las azoteas.", "kitehill-approved-v1", {"width": 1536, "height": 1024}],
 "university": ["powers", "The University of Kalvatar rises above Goldwind beneath its copper-ringed spires.", "La Universidad de Kalvatar se alza sobre Ventoro bajo sus agujas ceñidas de cobre.", "university-approved-v2", {"width":1536,"height":1024}],
 "krystawrights": ["scenes", "A master Krystawright finishes an imbued crystal as his apprentice watches.", "Un maestro Krystawright termina un cristal imbuido mientras su aprendiz observa.", "krystawrights-approved-v1", {"width":1536,"height":1024}],
 "arcane-registry": ["scenes", "A sealed Writ changes hands at Goldwind’s Arcane Registry, beside a tray of copper rings.", "Un Mandato sellado cambia de manos en el Registro Arcano de Ventoro, junto a una bandeja de anillos de cobre.", "arcane-registry-approved-v1", {"width": 1536, "height": 1024}],
 "imra-and-claire": ["folk", "Imra and Claire aboard The Last Word.", "Imra y Claire a bordo de La Última Palabra.", "imra-and-claire-approved-v1", {"width": 1536, "height": 1024}],
 "morgha-wall-holder": ["folk", "Morgha Wall-Holder leans against cargo crates on a wharf.", "Morgha Wall-Holder se apoya en unas cajas de carga en el muelle.", "morgha-wall-holder-approved-v1", {"width": 1024, "height": 1536}],
 "ottilie-veldane": ["folk", "Ottilie Veldane receives visitors with a sealed letter in her lap.", "Ottilie Veldane recibe visitas con una carta sellada en el regazo.", "ottilie-veldane-approved-v1", {"width": 1024, "height": 1536}],
 "mother-kess": ["folk", "Mother Kess pauses over tea beside a harbor window.", "Madre Kess hace una pausa para tomar té junto a una ventana con vista al puerto.", "mother-kess-approved-v1", {"width": 1024, "height": 1536}],
 "imelda-roque": ["folk", "Imelda Roque holds a seal beside an open contract.", "Imelda Roque sostiene un sello junto a un contrato abierto.", "imelda-roque-approved-v1", {"width": 1024, "height": 1536}],
 "alesse-brightwater": ["folk", "Alesse Brightwater stands in a sunlit coastal cloister.", "Alesse Brightwater permanece en un claustro costero iluminado por el sol.", "alesse-brightwater-approved-v1", {"width": 1024, "height": 1536}],
 "ondrel-greywake": ["folk", "Ondrel Greywake rests on the quay at dusk.", "Ondrel Greywake descansa en el muelle al anochecer.", "ondrel-greywake-approved-v1", {"width": 1024, "height": 1536}],
 "uha-farsight": ["folk", "Uha Farsight turns toward her crew, her coat caught by the wind.", "Uha Farsight se vuelve hacia su tripulación mientras el viento agita su abrigo.", "uha-farsight-approved-v1", {"width": 1024, "height": 1536}],
 "zyanya-greymoor": ["folk", "Zyanya Greymoor directs a river maneuver in the rain.", "Zyanya Greymoor dirige una maniobra fluvial bajo la lluvia.", "zyanya-greymoor-approved-v1", {"width": 1024, "height": 1536}],
 "runa-kaldmark": ["folk", "Runa Kaldmark keeps watch from a snow-dusted deck.", "Runa Kaldmark mantiene la guardia desde una cubierta salpicada de nieve.", "runa-kaldmark-approved-v1", {"width": 1024, "height": 1536}],
 "zeras-durant": ["folk", "Zeras Durant discusses a maneuver over a chart.", "Zeras Durant comenta una maniobra sobre una carta de navegación.", "zeras-durant-approved-v1", {"width": 1024, "height": 1536}],
 'maera-blackstrand': ['folk', 'Maera Blackstrand beside an open ledger in the Reckoners’ Hall.', 'Maera Hebranegra junto a un libro de cuentas abierto en la Casa de los Tesoreros.', 'maera-blackstrand-approved-v1', {width:1024,height:1536}],
 'victoria-wingate': ['folk', 'Victoria Wingate aboard a sailing vessel.', 'Victoria Wingate a bordo de un velero.', 'victoria-wingate-approved-v1', {width:1024,height:1536}],
 'house-wingate': ['folk', 'Victoria Wingate aboard a sailing vessel.', 'Victoria Wingate a bordo de un velero.', 'victoria-wingate-approved-v1', {width:1024,height:1536}],
 'summer-court': ['scenes', 'Knights salute each other at the Noonhold, beneath the Summer Court’s golden banners.', 'Dos caballeros se saludan en el Alcázar del Mediodía, bajo los estandartes dorados de la Corte del Verano.', 'summer-court-portrait'],
 'autumn-court': ['scenes', 'The stewards of Autumn weigh a bargain at the edge of the Red Orchards.', 'Los administradores de Otoño sopesan un trato junto a los Huertos Rojos.', 'autumn-court-portrait'],
 'winter-court': ['scenes', 'Snow falls inside the Pale Hall as Winter’s clerks record promises on ice.', 'La nieve cae dentro del Salón Pálido mientras los escribas de Invierno registran promesas en hielo.', 'winter-court-portrait'],
 'spring-court': ['scenes', 'The Spring Court plays an old game in the Laughing Garden.', 'La Corte de la Primavera juega a un juego antiguo en el Jardín Risueño.', 'spring-court-portrait'],
 'pyraxis-the-unbowed-flame': ['folk', 'Pyraxis watches the tournament grounds from a sunlit arch at the Noonhold.', 'Pyraxis observa el campo del torneo desde un arco soleado del Alcázar del Mediodía.', 'pyraxis-the-unbowed-flame-portrait'],
 'vael-mournthorn-the-crimson-reaper-king': ['folk', 'Vael Mournthorn looks up from his ledger in the Halls of the Last Bargain.', 'Vael Espinaluto alza la vista de su libro de cuentas en los Salones del Último Trato.', 'vael-mournthorn-the-crimson-reaper-king-portrait'],
 'morthryn-the-pale-empress-of-air-and-ending': ['folk', 'Morthryn sits in the Pale Hall as the first light catches her crown of ice.', 'Morthryn permanece sentada en el Salón Pálido mientras la primera luz alcanza su corona de hielo.', 'morthryn-the-pale-empress-of-air-and-ending-portrait'],
 'aoifel-the-green-laugh': ['folk', 'Aoifel leaps barefoot through the Laughing Garden, eyes closed and smiling.', 'Aoifel salta descalza en el Jardín Risueño, con los ojos cerrados y una sonrisa.', 'aoifel-the-green-laugh-leap'],
 'unbound': ['folk', 'The Unbound rests with his eyes closed, a sleeping cat on his lap and a cup of coffee beside him.', 'El Desatado descansa con los ojos cerrados, un gato dormido en el regazo y una taza de café a su lado.', 'unbound-portrait'],
 'radan-sunmere': ['folk', 'Radan halts a swinging load with magic.', 'Radan detiene una carga suspendida con magia.'],
 'lysandra-vellune': ['folk', 'Amarise dispels an illusion over an object.', 'Amarise disipa la ilusión que oculta un objeto.'],
 'kettik-ninth-step': ['folk', 'Kettik lifts a false bottom to inspect hidden cargo.', 'Kettik levanta un doble fondo para inspeccionar la carga oculta.'],
 'cat-kin': ['peoples', 'Two Cat-kin pass a rope between rooftops above a lantern-lit market.', 'Dos Cat-kin se pasan una cuerda entre los tejados sobre un mercado iluminado por faroles.'],
 'shifters': ['peoples', 'Two Shifters turn to look back on a rain-soaked quay.', 'Dos Shifters miran hacia atrás en un muelle bajo la lluvia.'],
 'warforged': ['peoples', 'An ancient bronze Warforged emerges from the sea at dawn.', 'Un Warforged de bronce antiguo emerge del mar al amanecer.'],
 'pride-kin': ['peoples', 'Three Pride-kin talk around a fire on the savanna.', 'Tres Pride-kin conversan alrededor de una fogata en la sabana.'],
 'ivory-kin': ['peoples', 'Two Ivory-kin haul a bucket of water from a stone well.', 'Dos Ivory-kin sacan un balde de agua de un pozo de piedra.'],
 'centaurs': ['peoples', 'Two centaurs gallop across the savanna at sunset.', 'Dos centauros galopan por la sabana al atardecer.'],
 'zalkareth': ['scenes', 'A skiff approaches the fortified river port of Zal’Kareth.', 'Un bote se acerca al puerto fluvial fortificado de Zal’Kareth.'],
 'kaskan': ['scenes', 'Two brightly feathered aurocs on the docks of Kaskan at sunset.', 'Dos aurocs de plumaje colorido en los muelles de Kaskan al atardecer.'],
 'stormreach': ['scenes', 'Shipwrights raise a hull rib in the Stormreach shipyard during a squall.', 'Los carpinteros del astillero de Confín de Tormentas levantan una cuaderna en plena tormenta.'],
 'duskmire-haven': ['scenes', 'A reed boat passes stilt houses in Duskmire Haven at dusk.', 'Una barca de juncos pasa entre las casas sobre pilotes de Duskmire Haven al atardecer.'],
 'silverport': ['scenes', 'Two artisans prepare rose oil and hang dyed silk in Silverport.', 'Dos artesanas preparan aceite de rosas y tienden seda teñida en Puerto Plata.'],
 'saltreach': ['scenes', 'Workers rake salt and operate a sluice on the Saltreach coast.', 'Los trabajadores recogen sal y manejan una compuerta en las salinas de Confín de Sal.'],
 'crystalhaven': ['scenes', 'Four salvagers pull a mast on a sled across the ice at Crystalhaven.', 'Cuatro rescatistas arrastran un mástil sobre un trineo por el hielo del Refugio de Cristal.'],
 'bastion': ['scenes', 'A mounted patrol leaves Bastion beneath the black and iron-grey banners of House Faust.', 'Una patrulla montada sale de Bastion bajo los estandartes negros y gris hierro de la Casa Faust.'],
 'briarcrown': ['scenes', 'Two people exchange a sealed note in a garden overlooking the coast.', 'Dos personas se pasan una nota sellada en un jardín con vista a la costa.'],
 'frosthold': ['scenes', 'A Tidecaller blesses a crew at Frosthold’s harbor.', 'Una Llamamareas bendice a una tripulación en el puerto de Bastión de Escarcha.'],
 'kaldmark': ['scenes', 'A guard pushes open the whalebone gate beneath Kaldmark’s black banners.', 'Un guardia abre el portón bajo el arco de hueso de ballena y los estandartes negros de Kaldmark.'],
 'snowvah': ['scenes', 'A woman sets down a bowl of steaming stew overlooking Snowvah’s icy plain.', 'Una mujer sirve un guiso humeante en una sala con vista a la llanura helada de Snowvah.'],
 'sunhold': ['scenes', 'Two workers lift a block of pressed brightleaf on Sunhold’s terraces.', 'Dos trabajadores levantan un ladrillo de hoja clara prensada en las terrazas de Bastión del Sol.'],
 // Recovered approved heraldry (Nova, 7 Dec; Kalvatar_Heraldry_Recovery.zip)
 "house-alastor": ["powers", "The black rose and red drop of House Alastor.", "La rosa negra y la gota roja de la Casa Alastor.", "house-alastor-heraldry-recovered-v1", {"width": 1536, "height": 1024}],
 "house-vanris": ["powers", "The sea-serpent and tower of House Vanris.", "La serpiente marina y la torre de la Casa Vanris.", "house-vanris-heraldry-recovered-v1", {"width": 1536, "height": 1024}],
 "house-varselis": ["powers", "The silver scales and open book of House Varselis.", "La balanza de plata y el libro abierto de la Casa Varselis.", "house-varselis-heraldry-recovered-v1", {"width": 1536, "height": 1024}],
 "house-vol-kaern": ["powers", "The black tower and silver flame of House Vol Kaern.", "La torre negra y la llama de plata de la Casa Vol Kaern.", "house-vol-kaern-heraldry-recovered-v1", {"width": 1536, "height": 1024}],
 "house-faust": ["powers", "The fist and sword of House Faust.", "El puño y la espada de la Casa Faust.", "house-faust-heraldry-recovered-v1", {"width": 1536, "height": 1024}],
 // Recovered heraldry approved by Kafeii (marked "review" in the recovery zip)
 "house-blackstrand": ["powers", "The black band and gold coin of House Blackstrand.", "La banda negra y la moneda de oro de la Casa Hebranegra.", "house-blackstrand-heraldry-recovered-v1", {"width": 1536, "height": 1024}],
 "house-pelagar": ["powers", "The pearl shell of House Pelagar.", "La concha con perla de la Casa Pelagar.", "house-pelagar-heraldry-recovered-v1", {"width": 1536, "height": 1024}],
 "house-holst": ["powers", "The gauntlet and scroll of House Holst.", "El guantelete y el pergamino de la Casa Holst.", "house-holst-heraldry-recovered-v1", {"width": 1536, "height": 1024}],
 "house-kaldmark": ["powers", "The bear skull of House Kaldmark.", "El cráneo de oso de la Casa Kaldmarca.", "house-kaldmark-heraldry-recovered-v1", {"width": 1536, "height": 1024}],
 // House Ostrel: recovered approved banner, published with its new entry (Kafeii, 7 Dec)
 "house-ostrel": ["powers", "The gate-arch and gold coin of House Ostrel.", "El arco de puerta y la moneda de oro de la Casa Ostrel.", "ostrel-heraldry-recovered-v1", {"width": 1536, "height": 1024}],
 // Hellion Veyr and Evelyne Vaelmont: approved portraits from Kafeii, published unchanged (12 Dec)
 "hellion-veyr": ['folk', "Hellion Veyr in pale engraved armor and a white mantle, great wings behind him and a ring of golden light above his head, one gauntleted hand held out.", "Hellion Veyr con armadura clara grabada y un manto blanco, grandes alas a su espalda y un anillo de luz dorada sobre la cabeza, con una mano enguantada extendida.", "hellion-veyr-portrait-v2", {width:1024, height:1536}],
 "evelyne-vaelmont": ['folk', "Magister Evelyne Vaelmont in a violet scholar’s robe, her chin resting on her hand, in a candlelit study beside an armillary sphere.", "La magíster Evelyne Vaelmont con una túnica violeta de erudita, la barbilla apoyada en la mano, en un estudio iluminado por velas junto a una esfera armilar.", "evelyne-vaelmont-portrait-v2", {width:1024, height:1536}]
};
const galleryScenes = {
 "albion-tempest": [
  ["albion-tempest-gala-approved-v1","A gentleman at court","Un caballero en la corte","Albion in a crimson embroidered gala coat, holding a glass of wine at a candlelit reception.","Albion con un abrigo de gala carmesí bordado, sosteniendo una copa de vino en una recepción a la luz de las velas.",{"directory":"folk","presentation":"gallery","width":1086,"height":1448}],
  ["albion-tempest-fullbody-approved-v1","The first mate","El primer oficial","Albion stands at full height on the deck of the Crimson Tide, wearing engraved mithril and carrying his courtblade.","Albion de cuerpo entero en la cubierta de la Marea Carmesí, con mitril grabado y su espada cortesana.",{"directory":"folk","presentation":"gallery","width":1024,"height":1536}],
  ["albion-tempest-combat-approved-v1","The courtblade in the storm","La espada cortesana en la tormenta","Albion holds his drawn elven courtblade on a rain-lashed deck.","Albion empuña su espada cortesana élfica sobre una cubierta azotada por la lluvia.",{"directory":"folk","presentation":"gallery","width":1536,"height":1024}],
  ["albion-tempest-inventor-approved-v1","Blade and quill","Hoja y pluma","Albion repairs a brass locking mechanism by lamplight in his shipboard workshop.","Albion repara un mecanismo de cierre de latón a la luz de una lámpara en su taller a bordo.",{"directory":"folk","presentation":"gallery","width":1536,"height":1024}]
 ],
 "didi": [["didi-tavern-portrait-approved-v2","A new jacket, the same cap","Chaqueta nueva, la misma gorra","Didi holds out a hand beneath the old leather cap.","Didi extiende una mano con la vieja gorra de cuero calada.",{"directory":"folk","presentation":"gallery","width":1024,"height":1536}],["didi-merit-nell-approved-v3","A shortcut home","Un atajo a casa","Didi points out a shortcut to Merit as Nell follows with a crate on her shoulder.","Didi le señala un atajo a Merit. Nell las sigue con una caja al hombro.",{"directory":"folk","presentation":"gallery","width":1536,"height":1024}],["didi-merit-nell-tavern-approved-v2","Back from the shops","De vuelta de las tiendas","Didi, Merit and Nell return to the tavern in their new clothes.","Didi, Merit y Nell vuelven a la taberna con ropa nueva.",{"directory":"folk","presentation":"gallery","width":1536,"height":1024}],["idem-welcome-approved-v1","Idem sees them arrive","Idem las ve llegar","Idem smiles as Didi, Merit and Nell step through the tavern door.","Idem sonríe al ver entrar a Didi, Merit y Nell en la taberna.",{"directory":"folk","presentation":"gallery","width":1536,"height":1024}],["idem-portrait-approved-v1","Idem by the window","Idem junto a la ventana","Idem looks back over his shoulder in the tavern.","Idem mira por encima del hombro en la taberna.",{"directory":"folk","presentation":"gallery","width":1024,"height":1536}],["idem-quay-approved-v1","Idem on the quay","Idem en el muelle","Idem walks along the waterfront in Goldwind.","Idem camina por el muelle de Ventoro.",{"directory":"folk","presentation":"gallery","width":1024,"height":1536}],["idem-training-approved-v2","Idem at dawn","Idem al amanecer","Idem trains with a wooden sword by the water.","Idem entrena con una espada de madera junto al mar.",{"directory":"folk","presentation":"gallery","width":1024,"height":1536}]],
 "marit": [["merit-threadgold-tavern-portrait-approved-v2","By the window","Junto a la ventana","Merit traces the embroidery on her cuff as she looks out the window.","Merit acaricia el bordado del puño mientras mira por la ventana.",{"directory":"folk","presentation":"gallery","width":1024,"height":1536}],["didi-merit-nell-approved-v3","A shortcut home","Un atajo a casa","Didi points out a shortcut to Merit as Nell follows with a crate on her shoulder.","Didi le señala un atajo a Merit. Nell las sigue con una caja al hombro.",{"directory":"folk","presentation":"gallery","width":1536,"height":1024}],["didi-merit-nell-tavern-approved-v2","Back from the shops","De vuelta de las tiendas","Didi, Merit and Nell return to the tavern in their new clothes.","Didi, Merit y Nell vuelven a la taberna con ropa nueva.",{"directory":"folk","presentation":"gallery","width":1536,"height":1024}],["idem-welcome-approved-v1","Idem sees them arrive","Idem las ve llegar","Idem smiles as Didi, Merit and Nell step through the tavern door.","Idem sonríe al ver entrar a Didi, Merit y Nell en la taberna.",{"directory":"folk","presentation":"gallery","width":1536,"height":1024}]],
 "nell-brackwater": [["nell-brackwater-tavern-portrait-approved-v2","At the tavern door","A la puerta de la taberna","Nell raises an eyebrow in the doorway in her garnet dress, the harbor behind her.","Nell alza una ceja en la puerta con su vestido granate y el puerto a su espalda.",{"directory":"folk","presentation":"gallery","width":1024,"height":1536}],
  ["didi-merit-nell-approved-v3","A shortcut home","Un atajo a casa","Didi points out a shortcut to Merit as Nell follows with a crate on her shoulder.","Didi le señala un atajo a Merit. Nell las sigue con una caja al hombro.",{"directory":"folk","presentation":"gallery","width":1536,"height":1024}],["didi-merit-nell-tavern-approved-v2","Back from the shops","De vuelta de las tiendas","Didi, Merit and Nell return to the tavern in their new clothes.","Didi, Merit y Nell vuelven a la taberna con ropa nueva.",{"directory":"folk","presentation":"gallery","width":1536,"height":1024}],["idem-welcome-approved-v1","Idem sees them arrive","Idem las ve llegar","Idem smiles as Didi, Merit and Nell step through the tavern door.","Idem sonríe al ver entrar a Didi, Merit y Nell en la taberna.",{"directory":"folk","presentation":"gallery","width":1536,"height":1024}],
  ["nell-brackwater-apple-approved-v2","A dockside break","Un descanso en los muelles","Nell takes a break on a crate with a green apple and a mischievous smile.","Nell descansa sobre un cajón con una manzana verde y una sonrisa pícara.",{"directory":"folk","presentation":"gallery","width":1024,"height":1536}],
  ["nell-brackwater-mooring-approved-v2","At work beneath the Sentinel","Al trabajo bajo el Centinela","Nell braces herself as she hauls a thick mooring rope along the docks.","Nell se afianza mientras tira de un grueso cabo de amarre en los muelles.",{"directory":"folk","presentation":"gallery","width":1024,"height":1536}],
  ["nell-brackwater-hazel-gaze-approved-v2","Hazel eyes","Ojos avellana","A close-up of Nell’s freckled face, hazel eyes and knowing smile.","Un primer plano del rostro pecoso de Nell, sus ojos avellana y su sonrisa cómplice.",{"directory":"folk","presentation":"gallery","width":1086,"height":1448}]
 ],
 "seraphine-vasseur": [
  ["seraphine-vasseur-candlelight-approved-v1","Crimson candlelight","Velas carmesí","Seraphine looks back over her shoulder, with a red rose in her dark hair.","Seraphine mira por encima del hombro, con una rosa roja entre su cabello oscuro.",{"directory":"folk","presentation":"gallery","width":1086,"height":1448}],
  ["seraphine-vasseur-lanternlight-approved-v1","Lanternlight","Luz de faroles","Seraphine reclines amid red lanternlight, with crimson velvet and delicate gold jewelry.","Seraphine recostada entre faroles rojos, con terciopelo carmesí y delicadas joyas de oro.",{"directory":"folk","presentation":"gallery","width":1199,"height":1312}],
  ["seraphine-vasseur-rosewater-approved-v1","Rosewater","Agua de rosas","Seraphine in a candlelit bath scattered with rose petals.","Seraphine en un baño iluminado por velas y cubierto de pétalos de rosa.",{"directory":"folk","presentation":"gallery","width":1086,"height":1448}]
 ],
 "emma-lindholm": [
  ["emma-lindholm-balcony-approved-v1", "Overlooking Goldwind", "Con vistas a Ventoro", "Emma Lindholm leans against a stone balustrade holding a book in the late afternoon light.", "Emma Lindholm se apoya en una balaustrada de piedra con un libro, a la luz de la tarde.", {directory:'folk', presentation:'gallery', width:1024, height:1536}],
  ["emma-lindholm-songbird-approved-v1", "A song by the fountain", "Un canto junto a la fuente", "Emma Lindholm smiles at a songbird beside a garden fountain in Goldwind.", "Emma Lindholm sonríe a un pájaro junto a una fuente en un jardín de Ventoro.", {directory:'folk', presentation:'gallery', width:1024, height:1536}]
 ],
 "hellion-veyr": [
  ["hellion-eve-unexpected-variable-v1", "An unexpected variable", "Una variable imprevista", "Hellion stands beside Evelyne Vaelmont’s desk with one hand in his pocket, while she looks up at him from her notes, quill in hand.", "Hellion, con una mano en el bolsillo, de pie junto al escritorio de Evelyne Vaelmont, que levanta la vista de sus notas con la pluma en la mano.", {directory:'folk', presentation:'gallery', width:1122, height:1402}]
 ],
 "evelyne-vaelmont": [
  ["hellion-eve-unexpected-variable-v1", "An unexpected variable", "Una variable imprevista", "Hellion stands beside Evelyne Vaelmont’s desk with one hand in his pocket, while she looks up at him from her notes, quill in hand.", "Hellion, con una mano en el bolsillo, de pie junto al escritorio de Evelyne Vaelmont, que levanta la vista de sus notas con la pluma en la mano.", {directory:'folk', presentation:'gallery', width:1122, height:1402}]
 ],
 "renna-quill": [
  ["renna-quill-at-dawn-v1", "Dawn at Stormwatch", "Amanecer en Stormwatch", "Renna Quill carries a notebook and a ring of keys in the morning light.", "Renna Quill lleva un cuaderno y un manojo de llaves a la luz de la mañana.", {directory:'folk', presentation:'gallery', width:1536, height:1919}],
  ["renna-quill-at-the-tavern-v1", "A corner of the tavern", "Un rincón de la taberna", "Renna Quill sits in a plain cloak beside a rain-streaked tavern window.", "Renna Quill se sienta envuelta en una capa sencilla junto a una ventana de la taberna mojada por la lluvia.", {directory:'folk', presentation:'gallery', width:1536, height:1919}],
 ],
 "elara": [
  ["elara-and-tavi-at-stormwatch-v1", "At the fortress", "En la fortaleza", "Tavi raises his wooden sword, with Elara wrapped in her blue blanket beside him.", "Tavi levanta su espada de madera con Elara a su lado, envuelta en su manta azul.", {directory:'folk', presentation:'gallery', width:1536, height:1919}],
 ],
 "tavi": [
  ["elara-and-tavi-at-stormwatch-v1", "At the fortress", "En la fortaleza", "Tavi raises his wooden sword, with Elara wrapped in her blue blanket beside him.", "Tavi levanta su espada de madera con Elara a su lado, envuelta en su manta azul.", {directory:'folk', presentation:'gallery', width:1536, height:1919}],
 ],
 "old-harl": [
  ["old-harl-after-dark-v1", "After dark", "Después del anochecer", "Old Harl sits alone with a bottle by the moonlit harbor.", "El viejo Harl se sienta solo con una botella en el puerto iluminado por la luna.", {directory:'folk', presentation:'gallery', width:1536, height:1919}],
  ["old-harl-and-dace-at-the-docks-v1", "Lanterns at the docks", "Faroles en el muelle", "Old Harl and Sergeant Dace stand side by side at the docks after dark.", "El viejo Harl y el sargento Dace están juntos en el muelle después del anochecer.", {directory:'folk', presentation:'gallery', width:1536, height:1919}],
 ],
 "sergeant-dace": [
  ["old-harl-and-dace-at-the-docks-v1", "Lanterns at the docks", "Faroles en el muelle", "Old Harl and Sergeant Dace stand side by side at the docks after dark.", "El viejo Harl y el sargento Dace están juntos en el muelle después del anochecer.", {directory:'folk', presentation:'gallery', width:1536, height:1919}],
 ],
 "ser-lucan-pomfrey": [
  ["ser-lucan-pomfrey-with-his-mirror-v1", "The silver mirror", "El espejo de plata", "Ser Lucan adjusts his hair while looking into a silver mirror.", "Ser Lucan se arregla el cabello mirándose en un espejo de plata.", {directory:'folk', presentation:'gallery', width:1536, height:1919}],
 ],
 "hyacinth-alastor": [
  ["hyacinth-agari-rose-garden-v1", "With Agari", "Con Agari", "Hyacinth and Agari share a smile in the gardens of the Rose House.", "Hyacinth y Agari se sonríen en los jardines de la Casa Rosa.", {directory: "folk"}],
  ["hyacinth-shadow-fencing-v1", "Shadow fencing", "Esgrima de sombras", "A thin veil of shadow follows Hyacinth’s blade as she practices in the courtyard.", "Un fino velo de sombra sigue la hoja de Hyacinth mientras practica en el patio.", {directory: "folk"}],
  ["hyacinth-reinhardt-moonlit-garden-v1", "Moonlight in the garden", "Luz de luna en el jardín", "Hyacinth walks barefoot with Reinhardt through the Floating Pavilion garden while a shadow carries her shoes.", "Hyacinth camina descalza con Reinhardt por el jardín del Pabellón Flotante mientras una sombra lleva sus zapatos.", {directory: "folk"}]
 ],
 "lysandra-vellune": [["amarise-vellune-terrace", "Under the Goldwind awning", "Bajo el toldo de Ventoro", "Amarise gives instructions to a scribe while seated on a shaded terrace.", "Amarise da instrucciones a un escriba desde una terraza a la sombra.", {"directory":"folk","presentation":"gallery"}]],
 "packthumb": [["loadback-painterly-v5", "Tammoks on the caravan trail", "Tammoks en la ruta de las caravanas", "Two herbivorous pack saurians carry balanced baggage on a jungle caravan trail beside their guide.", "Dos saurios herbívoros de carga llevan alforjas equilibradas por la selva junto a su guía.", {"directory": "creatures", "presentation": "gallery"}]],
 "house-starborn": [["highspire-painterly-v2", "A night at Highspire", "Una noche en Highspire", "Astronomers work inside a Highspire observatory as an Aethyn glides past beneath Valtaire and Ciel.", "Los astrónomos trabajan en un observatorio de Highspire mientras un Aethyn planea ante Valtaire y Ciel.", {width:1536,height:1024,presentation:"gallery"}]],
 "fishbread-food": [
  ["fishbread-goldwind-approved-v1", "Goldwind", "Ventoro", "Grilled sea fish with spiced oil in toasted flatbread on the Goldwind quay.", "Pescado de mar a la brasa con aceite especiado en pan plano tostado, en el muelle de Ventoro."],
  ["fishbread-frontier-approved-v1", "Northern Frontier", "Frontera Norte", "Grilled salt fish in dark rye flatbread on a cold northern quay.", "Pescado salado a la parrilla en pan plano de centeno oscuro, en un muelle de la Frontera Norte."]
 ],
 "sunhold": [["sunhold-vintage","The price of a harvest","El precio de una cosecha","A grower watches a bank appraiser taste the wine.","Un viticultor observa a la tasadora que prueba su vino.",{"width":1536,"height":864}]],
 "crystalhaven": [["crystalhaven-false-lights","The false lights","Las falsas luces","Granny Ylva raises her lantern above the frozen harbor.","Granny Ylva alza su farol sobre el puerto helado.",{"width":1536,"height":864}]],
 "zalkareth": [["zalkareth-upriver","What comes upriver","Lo que sube por el río","An Orka relic arrives under cover of rain.","Una reliquia Orka llega bajo la lluvia.",{"width":1536,"height":864}]],
 "snowvah": [["snowvah-last-post","The last post","El último poste","A guide waits beside the last marker on the ice.","Un guía espera junto al último poste sobre el hielo.",{"width":1536,"height":768}]],
 "kitehill": [["kitehill-caught-kite","Caught it!","¡La atrapé!","A child catches a cut kite on the Long Stair.","Una niña atrapa una cometa suelta en la Gran Escalera.",{"width":1536,"height":864}]],
 "lower-harbor": [["harbor-salt-offering","A pinch before sailing","Una pizca antes de zarpar","The crew waits while the captain leaves salt on the steps.","La tripulación espera mientras el capitán deja sal en los escalones.",{"width":1536,"height":864}]],
 "gullmarket": [["gullmarket-returned-compass","What the sea returned","Lo que devolvió el mar","A sailor recognizes a dripping compass at a secondhand stall.","Una marinera reconoce una brújula que todavía gotea en un puesto de segunda mano.",{"width":1536,"height":864}],["gullmarket-coinsday","Coinsday on Fish Row","Coinsday en Fish Row","A fishwife raises a mackerel as a buyer holds up a coin.","Una pescadera alza una caballa mientras una compradora le muestra una moneda.",{"width":1536,"height":864}]],
 "the-ropewalks": [["ropewalks-mainsail","The mainsail","La vela mayor","Sailmakers stitch a mainsail across the loft floor.","Los artesanos cosen una vela mayor extendida en el taller.",{"width":1536,"height":864}],["ropewalks-armada","The Armada’s thread","El hilo de la Armada","A ropewalker twists a colored thread into a line for the fleet.","Un cordelero incorpora un hilo de color al cabo de la flota.",{"width":1536,"height":512}]],
 "the-smokes": [["smokes-barrel-row","Barrel Row","La calle de los toneleros","A cooper brands a barrel lid beside the smokehouses.","Un tonelero marca a fuego una tapa junto a los ahumaderos.",{"width":1536,"height":864}]],
 "the-tangle": [["tangle-blue-door","That door wasn’t there yesterday","Esa puerta ayer no estaba","A baker and a child study a staircase leading to an unfamiliar door.","Una panadera y un niño miran la escalera que lleva a una puerta desconocida.",{"width":1536,"height":864}],["tangle-common-hearth","Before dawn at the Common Hearth","Antes del alba en el hogar comunitario","A neighbor adds a log while the courtyard still lies in shadow.","Una vecina añade un leño mientras el patio sigue en penumbra.",{"width":1536,"height":864}]],
 "the-canals": [["canals-kettle-bridge","Beneath the Kettle Bridge","Bajo el Puente de la Tetera","A boatman sings as his boat clears the stone arch.","Un barquero canta al salir de debajo del arco de piedra.",{"width":1536,"height":864}],["canals-doorstep-market","The market at your door","El mercado llega a tu puerta","A woman receives a basket of oranges from a passing boat.","Una vecina recibe una cesta de naranjas desde una barca.",{"width":1536,"height":1024}],["canals-wrack-cow","The Kelp Toll","El peaje en algas","A wrack cow tows a Stillwright barge with honeywrack caught in its whiskers.","Una vaca de alga remolca una barcaza de los Stillwrights con honeywrack entre los bigotes.",{"width":1536,"height":864}]],
 "university": [["university-painterly-v1", "Charts and scholarship", "Cartas y estudios", "Charts, science, and arcane study share a courtyard in Goldwind.", "Las cartas de navegación, la ciencia y el estudio arcano comparten un patio en Goldwind.", {"directory":"powers","width":1536,"height":1024,"presentation":"gallery"}]],
 "arbiters": [["hall-of-threads-approved-v1", "The Hall of Threads", "El Salón de los Hilos", "Retired Arbiter regalia is preserved with commemorative plaques in Goldwind’s Hall of Threads.", "Los atuendos de antiguos Árbitros se conservan con placas conmemorativas en el Salón de los Hilos de Goldwind.", {"width":1536,"height":1024}]],
 'house-wingate': [
  ["henrietta-wingate-approved-v1", "Henrietta Wingate", "Henrietta Wingate", "Henrietta adjusts her gloves beside a field tent.", "Henrietta se ajusta los guantes junto a una tienda de campaña.", {"directory": "folk", "width": 1024, "height": 1536}],
  ["evangeline-wingate-approved-v1", "Evangeline Wingate", "Evangeline Wingate", "Evangeline pauses beside a ship’s chart table.", "Evangeline hace una pausa junto a la mesa de cartas de un barco.", {"directory": "folk", "width": 1024, "height": 1536}],
  ["edmond-wingate-approved-v1", "Edmond Wingate", "Edmond Wingate", "Edmond rests on a stone terrace overlooking the sea.", "Edmond descansa en una terraza de piedra frente al mar.", {"directory": "folk", "width": 1024, "height": 1536}]
 ],
 'goldwind': [
  ['goldwind-street-wanderer', 'A carefree afternoon', 'Una tarde sin preocupaciones', 'A young woman enjoys the sunshine on one of Goldwind’s lower streets.', 'Una joven disfruta del sol mientras recorre las calles bajas de Goldwind.', {width:1024,height:1536,presentation:'gallery'}],
  ['goldwind-family-on-steps', 'A family in the lower streets', 'Una familia en las calles bajas', 'A family shares a sunlit moment outside a small Goldwind shop.', 'Una familia comparte un momento soleado a la entrada de una tienda de Goldwind.', {width:1448,height:1086,presentation:'gallery'}]
 ],
 'pyraxis-the-unbowed-flame': [['pyraxis-aoifel-turn-v1', 'A challenge at the Turn', 'Un reto durante el relevo', 'Pyraxis reacts to one of Aoifel’s ridiculous challenges at the handover of the Turn.', 'Pyraxis reacciona a uno de los retos ridículos de Aoifel durante el relevo del Turn.']],
 'aoifel-the-green-laugh': [
  ['aoifel-wildflower-bed', 'A bed of wildflowers', 'Una cama de flores silvestres', 'Aoifel stretches as she wakes among the wildflowers of the Laughing Garden.', 'Aoifel se estira al despertar entre las flores silvestres del Jardín Risueño.'],
  ['aoifel-winter-embrace-v1', 'An embrace in the Pale Hall', 'Un abrazo en el Salón Pálido', 'Aoifel draws Morthryn into a tender embrace by a frosted window.', 'Aoifel abraza con ternura a Morthryn junto a una ventana escarchada.']
 ],
 'morthryn-the-pale-empress-of-air-and-ending': [
  ['morthryn-frozen-balcony', 'The frozen balcony', 'El balcón helado', 'Morthryn holds a letter on the frost-covered balcony of the Pale Hall, barefoot and barehanded.', 'Morthryn sostiene una carta en el balcón escarchado del Salón Pálido, descalza y con las manos desnudas.'],
  ['morthryn-quiet-confession-v1', 'A quiet confession', 'Una confesión en voz baja', 'Aoifel confesses her feelings, catching Morthryn off guard.', 'Aoifel le confiesa lo que siente y toma a Morthryn por sorpresa.']
 ],
 'hunters-citadel': [['hunters-citadel-goldwind-falls', 'Above the Goldwind Falls', 'Sobre las cascadas de Goldwind', 'The Hunters’ Citadel rises above the cliffs and waterfalls of Goldwind.', 'La Ciudadela de los Cazadores se alza sobre los acantilados y las cascadas de Goldwind.']],
 'black-harbor': [['black-harbor-fogbound-wharf', 'The fogbound wharf', 'El muelle entre la niebla', 'Lanterns light the wooden wharf beneath the sea caves of Black Harbor.', 'Los faroles iluminan el muelle de madera bajo las cuevas marinas de Black Harbor.']],
 'stormreach': [['stormreach-shipyard-storm-break', 'The shipyard after the storm', 'El astillero tras la tormenta', 'Sunlight breaks through the clouds over the shipyard of Stormreach.', 'La luz atraviesa las nubes sobre el astillero de Stormreach.']],
 'kaldmark': [["kaldmark-icebrand","Inside the icebrand stillhouse","Al calor del icebrand","Warriors return to the stillhouse beneath the bear-skull banner.","Los guerreros vuelven a la destilería bajo el estandarte del cráneo de oso.",{"width":1536,"height":864}],['kaldmark-black-keep', 'The black keep', 'La fortaleza negra', 'Travelers approach the gate of Kaldmark beneath a bear-skull banner.', 'Unos viajeros se acercan al portón de Kaldmark bajo un estandarte con un cráneo de oso.']],
 'widows-teeth': [['widows-teeth-pilot-boat', 'A pilot boat through the Teeth', 'Una lancha de prácticos entre los Dientes', 'A pilot boat threads the channel between the jagged rocks of the Widow’s Teeth.', 'Una lancha de prácticos cruza el canal entre los farallones de los Dientes de la Viuda.']]
};

// Use the exact English section titles from the build, before Pack2 localizes entries.
const gallerySectionTitles = {
 "hyacinth-alastor": {
  "hyacinth-agari-rose-garden-v1": "Background",
  "hyacinth-shadow-fencing-v1": "Powers and abilities",
  "hyacinth-reinhardt-moonlit-garden-v1": "A Midsummer Gala"
 },
 "arbiters": {"hall-of-threads-approved-v1":"The Hall of Threads"},
 'house-wingate': {"henrietta-wingate-approved-v1": "The Wingates", "evangeline-wingate-approved-v1": "The Wingates", "edmond-wingate-approved-v1": "The Wingates"},
 'aethyn': {'highspire-painterly-v2':'High places'},
 'cindren': {'everfall-painterly-v2':'Forge and fire-vigil'},
 'aurocs': {
  'great-auroc-v2':'Domestic and great aurocs',
  'ironfort-painterly-v2':'North and south'
 },
 'armada': {'admiralty-high-command-painterly-v2':'The Admiralty’s table'},
 'swordtooth': {'jakupur-painterly-v2':'In the stables and the wild'},
 'loamback': {'jakupur-painterly-v2':'In southern life'},
 'nine-fleets': {
  'falken-brightsight-painterly-v1':'The nine commands',
  'enara-torraflame-painterly-v1':'The nine commands',
  'skarrei-ninth-squall-painterly-v1':'The nine commands'
 },
 'battle-of-the-krakens-maw': {
  'maw-volunteers-painterly-v1':'The islands answered',
  'trident-through-the-line-painterly-v1':'Thulissa’s last charge',
  'thulissa-blackheart-duel-painterly-v1':'Thulissa’s last charge',
  'maw-wrecks-painterly-v1':'Ten years later'
 },
 'kalivos-durant': {'admiralty-high-command-painterly-v2':'Four kinds of responsibility'},
 'serane-marr': {'admiralty-high-command-painterly-v2':'Across the chart table'},
 'brigid-thane': {'admiralty-high-command-painterly-v2':'The Cerulean Vanguard'},
 'edran-holst': {'admiralty-high-command-painterly-v2':'The shoreward command'},
 'admiral-thulissa': {'trident-through-the-line-painterly-v1':'On the Dread Sovereign'},
 'songcrest': {'hyacinth-vesna-ride-v1':'Vesna'},
 'radan-sunmere': {'lysandra-radan-harbor-debate-v1':'Amarise knew him before'},
 'lysandra-vellune': {'lysandra-radan-harbor-debate-v1':'An assignment she tried to change'},
 'pyraxis-the-unbowed-flame': {'pyraxis-aoifel-turn-v1':'What nobody says to her face'},
 'aoifel-the-green-laugh': {'aoifel-winter-embrace-v1':'Spring and Winter'},
 'morthryn-the-pale-empress-of-air-and-ending': {'morthryn-quiet-confession-v1':'Spring and Winter'},
 'stormreach': {'stormreach-shipyard-storm-break':'Overview'},
 'kaldmark': {'kaldmark-black-keep':'Overview'},
 'widows-teeth': {'widows-teeth-pilot-boat':'Seeing it'}
};
const artSectionsByEntry = new Map();
let availableGoldwindArt = new Set();
function addFishbreadEntry(input, spanish) {
 const food = {
  id: 'fishbread-food',
  title: 'Fishbread (food)',
  category: 'culture',
  region: 'All regions',
  subtitle: 'A bite from the quay',
  summary: 'Hot grilled fish folded into flatbread. A Bit buys one.',
  sections: [{title:'At the quay', paragraphs:['A quick street meal across the islands. The cook splits the hot grilled fish straight into a flatbread and folds it to eat on the go.']}],
  facts: [['Price','One Bit']],
  source: 'Kalvatar Library · 175 EC',
  related: ['food-of-the-islands','coinage','fishbread']
 };
 input.push(food);
 spanish[food.id] = {
  title: 'Panpescado (comida)',
  subtitle: 'Un bocado del muelle',
  summary: 'Pescado caliente a la parrilla envuelto en pan plano. Una Ola compra uno.',
  sections: [{title:'En el muelle', paragraphs:['Una comida callejera rápida en todas las islas. El cocinero abre el pescado recién salido de la parrilla, lo mete en un pan plano y dobla el pan para comerlo al paso.']}],
  facts: [['Precio','Una Ola']]
 };

 // These corrections live alongside the illustrations so the generated lore files can be rebuilt as usual.
 const spellPanpescado = text => text.replace(/\bpan de pescado\b/gi, match => match.startsWith('P') ? 'Panpescado' : 'panpescado');
 for (const id of ['coinage','coins-and-prices','food-of-the-islands','fishbread']) {
  const copy = spanish[id];
  if (!copy) continue;
  if (copy.summary) copy.summary = spellPanpescado(copy.summary);
  for (const section of copy.sections || []) {
   if (section.paragraphs) section.paragraphs = section.paragraphs.map(spellPanpescado);
   if (section.list) section.list = section.list.map(spellPanpescado);
  }
  if (copy.facts) copy.facts = copy.facts.map(([label,value]) => [label,spellPanpescado(value)]);
 }
 const cat = input.find(entry => entry.id === 'fishbread');
 if (!cat) return;
 cat.related = [...new Set([food.id, ...(cat.related || [])])];
 cat.sections[0].paragraphs = cat.sections[0].paragraphs.map(line =>
  line.replace('because that is what they leave him.', 'because they leave him fishbread.'));
 const catEs = spanish[cat.id];
 if (!catEs) return;
 catEs.title = 'Panpescado';
 // Keep any untranslated GM sections reachable through the same secret controls.
 if (cat.translations?.es === 'pending') {
  catEs.sections.push(...cat.sections.filter(section => section.secret));
  cat.translations.es = 'complete';
 }
}
function applyEntryIllustrations(entries) {
 for (const entry of entries) {
  const [directory, caption, captionEs, filename = entry.id, options = {}] = entryIllustrations[entry.id] ?? [];
  if (options.replaceGallery) entry.gallery = [];
  const placements = new Map();
  for (const [filename, title] of Object.entries(gallerySectionTitles[entry.id] ?? {})) {
   const index = entry.sections.findIndex(section => section.title === title);
   if (index >= 0) placements.set(filename, {title, index});
  }
  if (placements.size) artSectionsByEntry.set(entry.id, placements);
  for (const [filename, label, labelEs, caption, captionEs, options = {}] of galleryScenes[entry.id] ?? []) {
   if (entry.id==='goldwind' && !availableGoldwindArt.has(filename)) continue;
   const base = `assets/${options.directory || 'scenes'}/${filename}`;
   const scene = {
    thumb: base + '-480.webp', src: base + '-960.webp', full: base + '-1536.webp',
    width: options.width || 1536, height: options.height || 1024,
    presentation: options.presentation,
    get label() { return Pack2.text(label, labelEs); },
    get alt() { return Pack2.text(caption, captionEs); },
    get caption() { return Pack2.text(caption, captionEs); }
   };
   const gallery=entry.gallery ??= [];
   const existing=gallery.findIndex(art=>art.full===scene.full);
   if(existing===-1)gallery.push(scene);
   else gallery[existing]=scene;
  }
  if (!directory) continue;
  const base = `assets/${directory}/${filename}`;
  entry.illustration = {
   thumb: base + '-480.webp', src: base + '-960.webp', full: base + '-1536.webp',
   width: options.width || 1536, height: options.height || 1024,
   get alt() { return Pack2.text(caption, captionEs); },
   get caption() { return Pack2.text(caption, captionEs); }
  };
 }
}
(async()=>{try{
 const [response,tableTwelveResponse]=await Promise.all([fetch('entries.json?v=192'),fetch('data/table-of-twelve-public.json?v=2').catch(()=>null)]);if(!response.ok)throw new Error('Atlas unavailable');const input=await response.json();
 let tableTwelve=null;
 if(tableTwelveResponse?.ok){try{tableTwelve=await tableTwelveResponse.json();const known=new Set(input.map(entry=>entry.id));for(const entry of tableTwelve.entries||[]){if(entry?.id&&!known.has(entry.id)){input.push(entry);known.add(entry.id)}}}catch(error){console.warn('Table of Twelve public pack unavailable',error)}}
 availableGoldwindArt = new Set((await Promise.all(galleryScenes.goldwind.map(async ([filename])=>{
  try{const r=await fetch('assets/scenes/'+filename+'-480.webp',{method:'HEAD'});return r.ok?filename:null}catch{return null}
 }))).filter(Boolean));
 await Pack2.ready;
 if(tableTwelve?.entries_es&&Pack2.data?.entries_es)Object.assign(Pack2.data.entries_es,tableTwelve.entries_es);
 addFishbreadEntry(input, Pack2.data.entries_es);
 applyEntryIllustrations(input);entries=await Pack2.prepare(input);await window.AtlasLibrary?.ready;byId=Object.fromEntries(entries.map(e=>[e.id,e]));
 const optional=async name=>{try{const r=await fetch(name+'?v=94');const data=r.ok?await r.json():[];return Array.isArray(data)?data:[]}catch{return []}};
 [rumors,timeline]=await Promise.all([optional('rumors.json'),optional('timeline.json')]);
 for(const e of entries)e.searchText=fold([e.title,e.summary,e.subtitle,e.region,categories[e.category].name,...(e.aliases||[]),...e.sections.flatMap(s=>[s.title,...(s.paragraphs||[]),...(s.list||[]),...(s.table?[s.table.caption,...s.table.headers,...s.table.rows.flat()]:[])]),...e.facts.flat(),creatureKinds[e.creatureKind]||''].join(' '));
 AtlasSearch.index(entries);
 saved=new Set([...saved].filter(id=>byId[id]));buildAliases();renderMainNavigation();Pack2.nav();updateSavedCount();route();
 }catch(error){$('#content').innerHTML='<div class="loading">The atlas could not be opened.<br>Please reload the page to try again.</div>';console.error(error)}})();

// The illustration viewer preserves the complete composition at every screen size.
document.addEventListener('click',event=>{const open=event.target.closest('[data-open-art]');if(open)openIllustration(open.dataset.openArt,Number(open.dataset.artIndex||0));if(event.target.closest('[data-close-art]'))$('#illustration-dialog').close()});
$('#illustration-dialog').addEventListener('click',event=>{if(event.target!==$('#illustration-dialog'))return;const box=event.target.getBoundingClientRect();if(event.clientX<box.left||event.clientX>box.right||event.clientY<box.top||event.clientY>box.bottom)event.target.close()});
