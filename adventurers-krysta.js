/* Krysta appraiser (Adventurers, Crafting & downtime). Prices a stone from the Atlas's own figures:
   a small refined clear battery (first circle) is 30 Anchors in the price list, each circle of capacity
   doubles it, and craft, purity, color, maker and papers multiply it. Color rules: entry `krysta`,
   approved by Kafeii on 20 Dec 2026. The multipliers are a table rule, not canon prices.
   appraise, money, wages and randomStone are pure and checked by tests/krysta-check.mjs. */
'use strict';
window.KalvatarKrysta=(()=>{
 const BASE_BITS=3000;
 const CRAFT={raw:.2,refined:1,worked:3,masterpiece:30};
 const PURITY={flawless:1,slight:.75,cloudy:.5};
 const MAKER={none:1,known:1.5,famous:2};
 const FULL=['red','yellow','blue'],MIXED=['orange','green','violet'],COLORS=['clear',...FULL,...MIXED];
 const COLOR_FACTOR={clear:1,full:.1,fullSpecialist:.2,mixed:.05};
 const MIXED_MAX=3,DARK=[1.5,2,3];
 const DEFAULTS={circle:1,color:'clear',purity:'flawless',craft:'refined',maker:'none',papers:'registered',specialist:false};
 const kindOf=c=>FULL.includes(c)?'full':MIXED.includes(c)?'mixed':'clear';

 function norm(o={}){
  const s={...DEFAULTS};
  const n=Math.round(Number(o.circle));
  if(n>=1&&n<=9)s.circle=n;
  if(COLORS.includes(o.color))s.color=o.color;
  if(o.purity in PURITY)s.purity=o.purity;
  if(o.craft in CRAFT)s.craft=o.craft;
  if(o.maker in MAKER)s.maker=o.maker;
  if(o.papers==='registered'||o.papers==='dark')s.papers=o.papers;
  s.specialist=o.specialist===true;
  return s;
 }

 function appraise(input){
  const s=norm(input),kind=kindOf(s.color);
  const circle=kind==='mixed'?Math.min(s.circle,MIXED_MAX):s.circle;
  const factors=[];
  if(CRAFT[s.craft]!==1)factors.push(['craft',CRAFT[s.craft]]);
  if(kind==='clear'&&PURITY[s.purity]!==1)factors.push(['purity',PURITY[s.purity]]);
  if(kind!=='clear')factors.push(['color',kind==='mixed'?COLOR_FACTOR.mixed:s.specialist?COLOR_FACTOR.fullSpecialist:COLOR_FACTOR.full]);
  if(s.craft!=='raw'&&MAKER[s.maker]!==1)factors.push(['maker',MAKER[s.maker]]);
  const baseBits=BASE_BITS*2**(circle-1);
  const bits=Math.round(baseBits*factors.reduce((p,[,f])=>p*f,1));
  const notes=[];
  if(circle<s.circle)notes.push('capped');
  if(s.craft==='masterpiece'&&kind==='mixed')notes.push('mixed-masterpiece');
  if(s.craft==='masterpiece'&&kind==='full')notes.push('full-masterpiece');
  return {...s,circle,kind,baseBits,factors,bits,tithe:Math.round(bits/10),legal:bits+Math.round(bits/10),
   dark:DARK.map(f=>Math.round(bits*f)),shop:Math.round(bits/2),notes};
 }

 const darkFactor=d6=>DARK[d6<=2?0:d6<=4?1:2];

 function money(b,es){
  b=Math.round(b);
  if(b<=0)return es?'Nada':'Nothing';
  if(b>=10000)b=Math.round(b/100)*100;
  const a=Math.floor(b/100),ti=Math.floor(b%100/10),bi=b%10;
  const n=(v,one,many)=>v.toLocaleString('en-US')+' '+(v===1?one:many);
  const parts=[];
  if(a)parts.push(n(a,es?'Ancla':'Anchor',es?'Anclas':'Anchors'));
  if(ti)parts.push(n(ti,es?'Marea':'Tide',es?'Mareas':'Tides'));
  if(bi)parts.push(n(bi,es?'Ola':'Bit',es?'Olas':'Bits'));
  return parts.length>1?parts.slice(0,-1).join(', ')+(es?' y ':' and ')+parts[parts.length-1]:parts[0];
 }

 /* An Anchor is a laborer's month and an Orsal (10 Anchors) a laborer's year; a day is 3 Bits. */
 function wages(b,es){
  const say=(v,one,many)=>v.toLocaleString('en-US')+' '+(v===1?one:many);
  if(b>=2000)return es?'unos '+say(Math.round(b/1000),'año','años')+' de jornal':'about '+say(Math.round(b/1000),'year','years')+' of a laborer’s pay';
  if(b>=100)return es?'unos '+say(Math.round(b/100),'mes','meses')+' de jornal':'about '+say(Math.round(b/100),'month','months')+' of a laborer’s pay';
  const d=Math.max(1,Math.round(b/3));
  return es?'unos '+say(d,'día','días')+' de jornal':'about '+say(d,'day','days')+' of a laborer’s pay';
 }

 function weighted(list,rand){
  let r=rand()*list.reduce((s,[,w])=>s+w,0);
  for(const [v,w] of list){r-=w;if(r<0)return v}
  return list[list.length-1][0];
 }
 /* A stone found in a hold or a strongbox: mostly small, mostly clear, sometimes unregistered. */
 function randomStone(rand=Math.random){
  const color=weighted([['clear',60],['red',8],['yellow',8],['blue',9],['orange',5],['green',5],['violet',5]],rand);
  const kind=kindOf(color);
  let circle=weighted([[1,30],[2,25],[3,18],[4,10],[5,7],[6,4],[7,3],[8,2],[9,1]],rand);
  if(kind==='mixed')circle=Math.min(circle,MIXED_MAX);
  let craft=weighted([['raw',25],['refined',45],['worked',25],['masterpiece',5]],rand);
  if(craft==='masterpiece'&&kind!=='clear')craft='worked';
  return norm({circle,color,craft,
   purity:weighted([['flawless',40],['slight',40],['cloudy',20]],rand),
   maker:craft==='raw'?'none':weighted([['none',60],['known',30],['famous',10]],rand),
   papers:weighted([['registered',70],['dark',30]],rand),
   specialist:false});
 }

 /* Labels */
 const L={
  color:{clear:['Clear','Clara'],red:['Red','Roja'],yellow:['Yellow','Amarilla'],blue:['Blue','Azul'],orange:['Orange','Naranja'],green:['Green','Verde'],violet:['Violet','Violeta']},
  swatch:{red:'#b8322e',yellow:'#d9b23a',blue:'#2f6db0',orange:'#d9782d',green:'#4f8f4a',violet:'#7a4fa3'},
  affinity:{red:['fire and heat','fuego y calor'],yellow:['lightning, thunder and light','rayo, trueno y luz'],blue:['water, ice and cold','agua, hielo y frío'],
   orange:['fire and fury: rage, courage, daring','fuego y furia: rabia, valor, arrojo'],green:['life and venom: plants, lesser healing, poisons','vida y veneno: plantas, sanación menor, toxinas'],
   violet:['mind and sleep: charms, illusions, fear','mente y sueño: encantamientos, ilusiones, miedo']},
  craft:{raw:['Raw','En bruto'],refined:['Refined','Refinada'],worked:['Worked','Trabajada'],masterpiece:['Masterpiece','Obra maestra']},
  holds:{raw:['Nothing yet: it must be refined first.','Nada todavía: primero hay que refinarla.'],refined:['A few days, then the working leaks away.','Unos días; después el conjuro se escapa.'],
   worked:['Weeks.','Semanas.'],masterpiece:['Forever.','Para siempre.']},
  purity:{flawless:['Flawless','Sin defectos'],slight:['Slight inclusions','Inclusiones leves'],cloudy:['Cloudy or veined','Nublada o con vetas']},
  maker:{none:['Unknown hand','Sin nombre'],known:['Known Krystawright','Artesano conocido'],famous:['Famous name','Nombre famoso']},
  papers:{registered:['Registered','Registrada'],dark:['Dark glass','Vidrio oscuro']},
  ord:[['first','primer'],['second','segundo'],['third','tercer'],['fourth','cuarto'],['fifth','quinto'],['sixth','sexto'],['seventh','séptimo'],['eighth','octavo'],['ninth','noveno']],
  factor:{craft:['craft','oficio'],purity:['purity','pureza'],color:['color','color'],maker:['maker','artesano']}
 };
 const num=v=>String(v);

 const KEY='kalvatar-krysta-v1';
 let st={...DEFAULTS},roll=null;
 try{st=norm(JSON.parse(localStorage.getItem(KEY)||'{}'))}catch{}
 const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(st))}catch{}};

 function render(api){
  const {h,t,frame,titleOf,canSee}=api;
  const es=t('en','es')==='es';
  const l=p=>es?p[1]:p[0];
  const link=(id,fallback)=>canSee?.(id)?`<a href="#entry/${id}">${h(titleOf?.(id)||fallback)}</a>`:h(fallback);
  const chip=(k,v,label,extra='')=>`<button type="button" class="adv-chip" data-kr-k="${k}" data-kr-v="${v}" aria-pressed="false">${extra}${h(label)}</button>`;
  const group=(k,title,body,hint='')=>`<div class="kr-group" data-kr-group="${k}"><h3 id="kr-${k}">${h(title)}</h3><div class="kr-chips" role="group" aria-labelledby="kr-${k}">${body}</div>${hint}</div>`;
  frame('krysta',`<p class="adv-lead">${h(t('For the Game Master: what a piece of Krysta is worth. Choose what the stone is like and the price works itself out.','Para el Director de Juego: cuánto vale una piedra de Krysta. Elige cómo es la piedra y el precio sale solo.'))}</p>
  <section class="adv-panel adv-shop" id="kr"><h2>${h(t('The stone','La piedra'))}</h2>
  ${group('circle',t('Size: the circle it holds','Tamaño: el círculo que guarda'),[1,2,3,4,5,6,7,8,9].map(c=>chip('circle',c,num(c))).join(''),
   `<p class="adv-hint" data-kr-mixed hidden>${h(t('Intermediate colors don’t come out whole past the third circle.','Los colores intermedios no salen enteros por encima del tercer círculo.'))}</p>`)}
  ${group('color',t('Color','Color'),COLORS.map(c=>chip('color',c,l(L.color[c]),c==='clear'?'<span class="kr-dot clear" aria-hidden="true"></span>':`<span class="kr-dot" style="--kr:${L.swatch[c]}" aria-hidden="true"></span>`)).join(''),
   `<label class="adv-check" data-kr-specialist hidden><input type="checkbox" id="kr-specialist"> ${h(t('The buyer works that element','El comprador trabaja ese elemento'))}</label>`)}
  ${group('purity',t('Purity','Pureza'),Object.keys(PURITY).map(p=>chip('purity',p,l(L.purity[p]))).join(''))}
  ${group('craft',t('Craft','Oficio'),Object.keys(CRAFT).map(c=>chip('craft',c,l(L.craft[c]))).join(''))}
  ${group('maker',t('Who cut it','Quién la talló'),Object.keys(MAKER).map(m=>chip('maker',m,l(L.maker[m]))).join(''))}
  ${group('papers',t('Papers','Papeles'),Object.keys(L.papers).map(p=>chip('papers',p,l(L.papers[p]))).join(''))}
  <div class="pack-actions"><button type="button" class="button" data-kr-random>${h(t('A random stone','Una piedra al azar'))} <span aria-hidden="true">✦</span></button><button type="button" class="adv-copy" data-kr-copy>${h(t('Copy','Copiar'))}</button></div>
  <div data-kr-sheet aria-live="polite"></div></section>
  <p class="adv-hint">${h(t('For a focus, the price list gives 50 to 300 Anchors for a refined one.','Para un foco, la lista de precios da de 50 a 300 Anclas por uno refinado.'))}</p>
  <p class="adv-credit">${t('Base prices','Precios base')}: ${link('price-list',t('The Price List','La lista de precios'))}. ${t('Colors and purity','Colores y pureza')}: ${link('krysta','Krysta')}. ${h(t('The multipliers are a table rule.','Los multiplicadores son una regla de mesa.'))}</p>`);
  const root=document.querySelector('#kr');
  if(!root)return;

  function title(a){
   const ord=l(L.ord[a.circle-1]),craft=l(L.craft[a.craft]).toLowerCase();
   return es?`Krysta ${L.color[a.color][1].toLowerCase()} de ${ord} círculo, ${craft}`
    :`${L.color[a.color][0]} Krysta, ${ord} circle, ${craft}`;
  }
  function sum(a){
   const parts=[num(a.baseBits/100),...a.factors.map(([,f])=>'×'+num(f))].join(' ');
   return a.factors.length?`${parts} = ${money(a.bits,es)}`:money(a.bits,es);
  }
  function holds(a){
   const ord=l(L.ord[a.circle-1]);
   const cap=es?`Un conjuro de ${ord} círculo.`:`One ${ord}-circle working.`;
   if(a.kind==='clear')return cap+' '+t('Any working, including the colorless magics: force, protection, divination and necromancy.','Cualquier conjuro, incluida la magia sin color: fuerza, protección, adivinación y necromancia.');
   const aff=l(L.affinity[a.color]);
   return cap+' '+(a.kind==='full'
    ?t(`Only ${aff}. A matching working comes out one circle higher.`,`Solo ${aff}. Un conjuro afín sale un círculo más arriba.`)
    :t(`Only ${aff}. It does not rise a circle.`,`Solo ${aff}. No sube de círculo.`));
  }
  function price(a){
   if(a.papers==='registered')return [money(a.legal,es),t(`${money(a.bits,false)} plus the Registry’s tenth (${money(a.tithe,false)}).`,`${money(a.bits,true)} más el diezmo del Registro (${money(a.tithe,true)}).`)];
   const range=es?`De ${money(a.dark[0],true)} a ${money(a.dark[2],true)}`:`${money(a.dark[0],false)} to ${money(a.dark[2],false)}`;
   const rolled=roll?(es?` Salió ${roll}: ×${darkFactor(roll)}, ${money(a.bits*darkFactor(roll),true)}.`:` Rolled ${roll}: ×${darkFactor(roll)}, ${money(a.bits*darkFactor(roll),false)}.`):'';
   return [range,t('On the black market. Roll 1d6: 1–2 ×1.5, 3–4 ×2, 5–6 ×3.','En el mercado negro. Tira 1d6: 1–2 ×1.5, 3–4 ×2, 5–6 ×3.')+rolled];
  }
  const NOTE={
   capped:['Intermediate colors don’t come out whole past the third circle; priced as third.','Los colores intermedios no salen enteros por encima del tercer círculo; se tasa como de tercero.'],
   'mixed-masterpiece':['An intermediate-color masterpiece almost never happens: whoever holds one was lucky.','Una obra maestra de color intermedio casi nunca sale: quien tiene una tuvo pura suerte.'],
   'full-masterpiece':['Colored stones are brittle; a masterpiece in a full color is very rare.','Las piedras de color son quebradizas; una obra maestra de color pleno es muy rara.']
  };
  function sheet(a){
   const [p,psub]=price(a);
   const rows=[
    [t('How it adds up','La cuenta'),h(sum(a))],
    [t('What it holds','Qué guarda'),h(holds(a))],
    [t('How long it holds it','Cuánto lo guarda'),h(l(L.holds[a.craft]))],
    [t('If the party sells it','Si el grupo la vende'),h(t(`A shop or a fence pays about ${money(a.shop,false)}.`,`Una tienda o un perista paga cerca de ${money(a.shop,true)}.`))],
    [t('Worth','Equivale a'),h(wages(a.papers==='registered'?a.legal:a.dark[1],es))],
    [t('Appraise it by eye','Tasarla a ojo'),h(t('Arcana or jeweler’s tools: DC 12 color and size, DC 15 purity, DC 18 masterpiece and maker.','Arcanos o herramientas de joyero: CD 12 color y tamaño, CD 15 pureza, CD 18 obra maestra y artesano.'))]
   ];
   return `<article class="adv-sheet kr-sheet"><header><p class="adv-sheet-kicker">${h(t('Appraisal','Tasación'))}</p><h3 class="adv-sheet-name">${h(title(a))}</h3><p class="kr-price">${h(p)}</p><p class="adv-note">${h(psub)}${a.papers==='dark'?` <button type="button" class="adv-copy" data-kr-roll>${h(t('Roll 1d6','Tirar 1d6'))}</button>`:''}</p></header>
   <dl>${rows.map(([k,v])=>`<div class="adv-row"><dt>${h(k)}</dt><dd>${v}</dd></div>`).join('')}</dl>
   ${a.notes.map(n=>`<p class="adv-note">${h(l(NOTE[n]))}</p>`).join('')}</article>`;
  }
  function text(a){
   const [p,psub]=price(a);
   return [title(a),`${t('Price','Precio')}: ${p}. ${psub}`,`${t('How it adds up','La cuenta')}: ${sum(a)}`,`${t('What it holds','Qué guarda')}: ${holds(a)}`,`${t('How long it holds it','Cuánto lo guarda')}: ${l(L.holds[a.craft])}`].join('\n');
  }
  function sync(){
   const kind=kindOf(st.color);
   if(kind==='mixed'&&st.circle>MIXED_MAX)st.circle=MIXED_MAX;
   if(kind!=='full')st.specialist=false;
   root.querySelectorAll('[data-kr-k]').forEach(b=>{
    const k=b.dataset.krK,v=b.dataset.krV;
    b.setAttribute('aria-pressed',String(String(st[k])===v));
    if(k==='circle')b.disabled=kind==='mixed'&&Number(v)>MIXED_MAX;
   });
   root.querySelector('[data-kr-group="purity"]').hidden=kind!=='clear';
   root.querySelector('[data-kr-group="maker"]').hidden=st.craft==='raw';
   root.querySelector('[data-kr-specialist]').hidden=kind!=='full';
   root.querySelector('[data-kr-mixed]').hidden=kind!=='mixed';
   root.querySelector('#kr-specialist').checked=st.specialist;
   root.querySelector('[data-kr-sheet]').innerHTML=sheet(appraise(st));
   save();
  }
  root.addEventListener('click',e=>{
   const b=e.target.closest('button');
   if(!b||!root.contains(b))return;
   if(b.dataset.krK){st[b.dataset.krK]=b.dataset.krK==='circle'?Number(b.dataset.krV):b.dataset.krV;roll=null;sync();return}
   if(b.hasAttribute('data-kr-random')){st=randomStone();roll=null;sync();return}
   if(b.hasAttribute('data-kr-roll')){roll=1+Math.floor(Math.random()*6);sync();return}
   if(b.hasAttribute('data-kr-copy')){
    const done=()=>{const old=b.textContent;b.textContent=t('Copied','Copiado');setTimeout(()=>{b.textContent=old},1400)};
    navigator.clipboard?.writeText(text(appraise(st))).then(done,()=>{});
   }
  });
  root.querySelector('#kr-specialist').addEventListener('change',e=>{st.specialist=e.target.checked;roll=null;sync()});
  sync();
 }

 return {render,appraise,money,wages,randomStone,darkFactor,norm};
})();
