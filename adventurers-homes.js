/* Houses and rents (Adventurers, Crafting & downtime). Rent, house or bare lot, by town and district, plus what the
   house has. Amounts in Bits (1 Tide = 10, 1 Anchor = 100, 1 Orsal = 1,000).
   Fixed by the price list: a room 3 Tides, a craftsman's house 5 Tides (2 Anchors in Goldwind) and 8 Orsals to buy,
   a fisher's cottage 1 Orsal, an upper-ring townhouse from 15 Anchors and 200 Orsals.
   Approved by Kafeii on 25 Dec 2026: the Goldwind districts, the fifteen years' rent and the third for the ground.
   The other towns and every percentage are a table rule. quote, norm and randomHome are pure: tests/homes-check.mjs. */
'use strict';
window.KalvatarHomes=(()=>{
 const TYPES=['share','room','rooms','cottage','craft','townhouse','mansion'];
 const HOUSES=['cottage','craft','townhouse','mansion'];
 const YEARS=15,MONTHS=10;
 const TOWN={share:10,room:30,rooms:38,cottage:42,craft:50,townhouse:300,mansion:800};
 const VILLAGE={share:2,room:4,rooms:6,cottage:7,craft:14};
 /* Asking prices the price list states outright, in Bits. */
 const TOWN_BUY={craft:8000},VILLAGE_BUY={cottage:1000};
 /* id: [entry, English, Spanish, region, factor on a common port] */
 const PLACES={
  goldwind:['goldwind','Goldwind','Ventoro','heartland',1],
  sunhold:['sunhold','Sunhold','Bastión del Sol','heartland',1.8],silverport:['silverport','Silverport','Puerto Plata','heartland',2],
  aurelion:['aurelion','Aurelion','Aurelion','heartland',1.5],highspire:['highspire','Highspire','Aguja Alta','heartland',2.2],
  elyria:['elyria','Elyria','Elyria','heartland',1.6],briarcrown:['briarcrown','Briarcrown','Corona de Zarzas','heartland',1.3],
  everfall:['everfall','Everfall','Caída Eterna','heartland',1.1],stillnote:['stillnote','Stillnote','Notaquieta','heartland',1.2],
  breathcount:['breathcount','Breathcount','Cuentaliento','heartland',1.2],easthold:['easthold-westwatch-and-pearl-groove','Easthold','Bastión del Este','heartland',1],
  duskmire:['duskmire-haven','Duskmire Haven','Refugio del Pantano del Ocaso','heartland',.7],
  ironfort:['ironfort','Ironfort','Fuerte de Hierro','frontier',1.4],bastion:['bastion','Bastion','Bastión','frontier',1.1],
  stormreach:['stormreach','Stormreach','Confín de Tormentas','frontier',.9],greyhaven:['greyhaven','Greyhaven','Puerto Gris','frontier',.8],
  blackharbor:['black-harbor','Black Harbor','Puerto Negro','frontier',.8],northreach:['northreach','Northreach','Confín del Norte','frontier',.6],
  saltreach:['saltreach','Saltreach','Confín de Sal','frontier',.6],namesake:['namesake','Namesake','Tocayo','frontier',.5],
  southhaven:['southhaven','Southhaven','Puerto Sur','south',1.5],kaskan:['kaskan','Kaskan','Kaskan','south',1.4],
  jakupur:['jakupur','Jakupur','Jakupur','south',1],highbough:['highbough','Highbough','Ramalta','south',1],
  slatemouth:['ironport','Slatemouth','Bocapizarra','south',.9],truce:['truce','Truce','Tregua','south',.9],zalkareth:['zalkareth','Zal’Kareth','Zal’Kareth','south',.8],
  varan:['varan-port','Varan Port','Puerto Varan','ice',1.3],frosthold:['frosthold','Frosthold','Bastión de Escarcha','ice',1],
  kaldmark:['kaldmark','Kaldmark','Kaldmarca','ice',.8],firegate:['firegate','Firegate','Puertafuego','ice',.8],
  crystalhaven:['crystalhaven','Crystalhaven','Refugio de Cristal','ice',.6],snowvah:['snowvah','Snowvah','Snowvah','ice',.5],
  town:[null,'A common port or town','Un puerto o pueblo común','any',1],village:[null,'A village or an outer island','Una aldea o una isla de afuera','any',1]
 };
 const REGIONS={heartland:['Central Heartland','Corazón Central'],frontier:['Northern Frontier','Frontera del Norte'],south:['Southern Wilds','Tierras Salvajes del Sur'],ice:['Icy Expanse','Extensión Helada'],any:['Anywhere else','Cualquier otro lugar']};
 /* Goldwind. ground: who keeps the ground when a lot cannot be bought. only: rent and nothing else. */
 const DISTRICTS={
  tangle:{entry:'the-tangle',name:['The Tangle','La Maraña'],rent:{share:8,room:20,rooms:28,cottage:33}},
  commons:{entry:'the-commons',name:['The Commons','El Común'],rent:{share:13,room:30,rooms:50,cottage:100,craft:200}},
  old:{entry:'goldwind',name:['The old quarter','El barrio viejo'],rent:{share:18,room:45,rooms:100,craft:300,townhouse:600}},
  scholar:{entry:'university',name:['The scholar-quarter','El barrio de los estudiosos'],rent:{share:20,room:50,rooms:120,craft:400,townhouse:800}},
  bank:{entry:'reckoners-hall',name:['The banking quarter','El barrio de la banca'],rent:{room:80,rooms:180,craft:500,townhouse:1000}},
  rose:{entry:'rose-district',name:['The Rose District','El Distrito Rosa'],rent:{room:100,rooms:220,townhouse:1200},only:'rose',ground:'rose'},
  silk:{entry:'silk-ring',name:['The Silk Ring','El Anillo de Seda'],rent:{townhouse:1500,mansion:4000},ground:'kaern'},
  council:{entry:'council',name:['The Council ring','El anillo del Consejo'],rent:{townhouse:2000,mansion:5000},ground:'kaern'}
 };
 const STATE={ruin:.5,worn:.8,sound:1,fine:1.25,restored:1.5};
 /* percent on the house; land: percent on a bare lot (absent: a lot cannot have it); flat: Bits a month, never part of the price of a house */
 const EXTRAS={
  bedroom:{group:'house',pct:20,max:6},attic:{group:'house',pct:5},cellar:{group:'house',pct:10},yard:{group:'house',pct:10},balcony:{group:'house',pct:5},stable:{group:'house',pct:15},shop:{group:'house',pct:30},furnished:{group:'house',pct:20},
  hearth:{group:'comfort',pct:5},well:{group:'comfort',pct:10,land:10},privy:{group:'comfort',pct:5},bath:{group:'comfort',pct:20},lamps:{group:'comfort',pct:15},cold:{group:'comfort',pct:15},
  locks:{group:'safe',pct:5},strongroom:{group:'safe',pct:15},secret:{group:'safe',pct:15},wards:{group:'safe',pct:30},
  water:{group:'place',pct:35,land:100},dock:{group:'place',pct:40,land:40},view:{group:'place',pct:10,land:10},street:{group:'place',pct:15,land:15},quiet:{group:'place',pct:5,land:5},
  leaks:{group:'bad',pct:-15},noise:{group:'bad',pct:-10,land:-10},smell:{group:'bad',pct:-15,land:-15},floods:{group:'bad',pct:-20,land:-20},name:{group:'bad',pct:-20,land:-20},haunted:{group:'bad',pct:-30,land:-30},
  servant:{group:'people',flat:60},cook:{group:'people',flat:100},guard:{group:'people',flat:150}
 };
 /* What a place cannot have, and why. Each line comes from the town's own entry. */
 const HIGH=['high',['water','dock','floods']],RIVER=['river',['floods']],WRIT=['writ',['wards']];
 const ICE=[['frozen',['yard','well','stable']],['icebox',['cold']],['fire',['hearth']]];
 const UPHILL=[HIGH,['ring',['smell']]];
 const CANNOT={
  highspire:[HIGH,['cliff',['stable','well']]],elyria:[HIGH],briarcrown:[HIGH],breathcount:[HIGH],northreach:[HIGH],namesake:[HIGH,['tents',['cellar','attic','strongroom']]],
  highbough:[HIGH,['tree',['cellar','well','stable','yard']]],duskmire:[['fen',['cellar','well','stable','yard']],WRIT],blackharbor:[WRIT],
  jakupur:[WRIT],kaskan:[WRIT],truce:[RIVER,WRIT],zalkareth:[RIVER],village:[WRIT],
  varan:[...ICE,WRIT],frosthold:ICE,kaldmark:[HIGH,...ICE],firegate:[HIGH,...ICE],crystalhaven:[...ICE,WRIT],snowvah:[...ICE,WRIT]
 };
 const CANNOT_HERE={tangle:[['lanes',['stable','dock','street','yard']]],old:[HIGH],scholar:[HIGH],bank:UPHILL,rose:UPHILL,silk:UPHILL,council:[...UPHILL,['white',['noise']]]};
 /* Rooms are part of somebody else's house. */
 const PART=['bedroom','attic','cellar','yard','stable','shop','well','dock','strongroom','secret'];
 const CANNOT_KIND={share:[...PART,'balcony','bath','lamps','cold','wards','servant','cook','guard'],room:[...PART,'bath','cold','cook','guard'],rooms:PART.filter(k=>k!=='bedroom')};
 /* Kinds of home a small town does not have. */
 const NO_KIND={namesake:['townhouse','mansion'],firegate:['townhouse','mansion'],snowvah:['townhouse','mansion'],crystalhaven:['townhouse','mansion'],highbough:['mansion'],truce:['mansion'],stillnote:['mansion'],breathcount:['mansion'],saltreach:['mansion'],duskmire:['mansion']};
 const FLOOR=.3;
 const DEFAULTS={mode:'rent',place:'goldwind',district:'commons',type:'cottage',state:'sound',extras:{}};
 const round2=n=>{if(n<100)return Math.max(1,Math.round(n));const p=10**(Math.floor(Math.log10(n))-1);return Math.round(n/p)*p};

 const roundRent=n=>{const p=n<200?1:n<1000?5:n<5000?10:50;return Math.max(1,Math.round(Number((n/p).toFixed(6)))*p)};

 function table(place,district){
  if(place==='goldwind')return DISTRICTS[district].rent;
  if(place==='village')return VILLAGE;
  const f=PLACES[place][4],out={};
  /* A dear town is dear for whole houses; rooms climb more slowly, or nobody could work there. */
  for(const k of TYPES)if(!NO_KIND[place]?.includes(k))out[k]=TOWN[k]*(HOUSES.includes(k)?f:f>1?Math.sqrt(f):f);
  return out;
 }
 function blocked(s){
  const d=s.place==='goldwind'?DISTRICTS[s.district]:null;
  if(d?.only&&s.mode!=='rent')return d.only;
  if(d?.ground&&s.mode==='land')return d.ground;
  if(s.place==='highbough'&&s.mode==='land')return 'tree';
  return null;
 }
 function allowed(s){
  const has=Object.keys(table(s.place,s.district));
  return TYPES.filter(k=>has.includes(k)&&(s.mode==='rent'||HOUSES.includes(k)));
 }
 /* [[why, [extras]]] for this town, district and kind of home. */
 function missing(s){
  const out=[...(s.place==='goldwind'?CANNOT_HERE[s.district]:CANNOT[s.place])||[]];
  const kind=s.mode==='rent'&&CANNOT_KIND[s.type];
  if(kind){const said=new Set(out.flatMap(([,x])=>x));out.push(['part',kind.filter(k=>!said.has(k))])}
  return out;
 }
 function norm(o){
  o=o&&typeof o==='object'?o:{};
  const own=(set,k)=>typeof k==='string'&&Object.hasOwn(set,k);
  const s={...DEFAULTS,extras:{}};
  if(['rent','buy','land'].includes(o.mode))s.mode=o.mode;
  if(own(PLACES,o.place))s.place=o.place;
  if(own(DISTRICTS,o.district))s.district=o.district;
  if(TYPES.includes(o.type))s.type=o.type;
  if(own(STATE,o.state))s.state=o.state;
  for(const k of Object.keys(EXTRAS)){
   const n=Math.min(EXTRAS[k].max||1,Math.max(0,Math.floor(Number(o.extras?.[k])||0)));
   if(n)s.extras[k]=n;
  }
  const can=allowed(s);
  if(!can.includes(s.type)){
   const at=TYPES.indexOf(s.type);
   s.type=can.find(k=>TYPES.indexOf(k)>=at)||can[can.length-1];
  }
  for(const [,list] of missing(s))for(const k of list)delete s.extras[k];
  return s;
 }
 function quote(input){
  const s=norm(input),land=s.mode==='land',why=blocked(s);
  if(why)return {...s,blocked:why};
  const rent=table(s.place,s.district)[s.type];
  const f=s.place==='goldwind'||s.place==='village'?1:PLACES[s.place][4];
  const listed=s.place==='village'?VILLAGE_BUY[s.type]:s.place==='goldwind'?0:(TOWN_BUY[s.type]||0)*f;
  const price=listed||rent*MONTHS*YEARS;
  const base=s.mode==='rent'?rent:land?price/3:price;
  const lines=[];let pct=0,flat=0;
  for(const [k,n] of Object.entries(s.extras)){
   const x=EXTRAS[k];
   if(x.flat){if(!land){flat+=x.flat;lines.push({id:k,n,flat:x.flat})}continue}
   const p=(land?x.land:x.pct);
   if(p===undefined)continue;
   pct+=p*n;lines.push({id:k,n,pct:p*n});
  }
  const state=land?1:STATE[s.state];
  const factor=Math.max(FLOOR,1+pct/100);
  const near=s.mode==='rent'?roundRent:round2,home=near(base*state*factor);
  const out={...s,base:near(base),state:s.state,stateFactor:state,pct,factor,lines,flat,home};
  if(s.mode==='rent')return {...out,total:home+flat,cycle:Math.round((home+flat)/3.6)};
  if(land)return {...out,total:home};
  return {...out,total:home,rentable:roundRent(home/MONTHS/YEARS)};
 }

 function money(b,es){
  b=Math.round(b);
  const parts=[],n=(v,one,many)=>v.toLocaleString('en-US')+' '+(v===1?one:many);
  const o=b>=1000?Math.floor(b/1000):0,a=Math.floor((b-o*1000)/100),ti=Math.floor(b%100/10),bi=b%10;
  if(o)parts.push(n(o,'Orsal',es?'Orsales':'Orsals'));
  if(a)parts.push(n(a,es?'Ancla':'Anchor',es?'Anclas':'Anchors'));
  if(ti)parts.push(n(ti,es?'Marea':'Tide',es?'Mareas':'Tides'));
  if(bi)parts.push(n(bi,es?'Ola':'Bit',es?'Olas':'Bits'));
  if(!parts.length)return es?'Nada':'Nothing';
  return parts.length>1?parts.slice(0,-1).join(', ')+(es?' y ':' and ')+parts[parts.length-1]:parts[0];
 }
 /* Rents are said in Anchors, as the price list does. */
 function rentMoney(b,es){
  if(b<1000)return money(b,es);
  const a=Math.floor(b/100),rest=b%100;
  return a.toLocaleString('en-US')+' '+(es?'Anclas':'Anchors')+(rest?(es?' y ':' and ')+money(rest,es):'');
 }
 /* A laborer earns 1 Anchor a month and 1 Orsal a year; a master about 5 Anchors a month. */
 function labor(q,es){
  if(q.mode==='rent'){
   const p=Math.round(q.total);
   return p<100?(es?`${p} de cada 100 Olas que gana un obrero.`:`${p} of every 100 Bits a laborer earns.`)
    :(es?`El sueldo entero de ${say(p/100)} ${p<150?'obrero':'obreros'}.`:`The whole pay of ${say(p/100)} ${p<150?'laborer':'laborers'}.`);
  }
  const y=q.total/1000;
  return y<1?(es?`Unos ${Math.max(1,Math.round(y*10))} meses del sueldo de un obrero.`:`About ${Math.max(1,Math.round(y*10))} months of a laborer’s pay.`)
   :(es?`Unos ${say(y)} años del sueldo entero de un obrero.`:`About ${say(y)} years of a laborer’s whole pay.`);
 }
 const say=v=>(v<10?Math.round(v*2)/2:Math.round(v)).toLocaleString('en-US');

 function randomHome(rand=Math.random,from={}){
  const pick=a=>a[Math.floor(rand()*a.length)];
  const s=norm({...from,type:from.type,extras:{}});
  s.type=pick(allowed(s));s.state=pick(['ruin','worn','worn','sound','sound','sound','fine','restored']);
  const gone=new Set(missing(s).flatMap(([,x])=>x));
  const big=['craft','townhouse','mansion'].includes(s.type);
  const good=Object.keys(EXTRAS).filter(k=>['house','comfort','safe','place'].includes(EXTRAS[k].group)&&!gone.has(k)&&(big||!['stable','strongroom','dock','wards','shop','bath','cold'].includes(k)));
  const bad=Object.keys(EXTRAS).filter(k=>EXTRAS[k].group==='bad'&&!gone.has(k));
  const n=1+Math.floor(rand()*(big?4:3));
  for(let i=0;i<n;i++)s.extras[pick(good)]=1;
  if(rand()<.55)s.extras[pick(bad)]=1;
  if(s.extras.noise)delete s.extras.quiet;
  return norm(s);
 }

 const L={
  mode:{rent:['Rent','Alquilar'],buy:['Buy a house','Comprar casa'],land:['Buy a lot','Comprar terreno']},
  type:{share:['Share of a room, among three','Parte de un cuarto, entre tres'],room:['A room of one’s own','Cuarto propio'],rooms:['Two rooms, for a family','Dos cuartos, para una familia'],cottage:['Small house','Casita'],craft:['House and workshop','Casa con taller'],townhouse:['Townhouse','Casa de ciudad'],mansion:['Great house','Casa señorial']},
  lot:{cottage:['Small lot','Lote pequeño'],craft:['Lot for a house and workshop','Lote para casa con taller'],townhouse:['Lot for a townhouse','Lote para casa de ciudad'],mansion:['Lot for a great house','Lote para casa señorial']},
  state:{ruin:['Falling down','En ruinas'],worn:['Worn','Desgastada'],sound:['Sound','En buen estado'],fine:['Fine','Muy buena'],restored:['Restored','Restaurada']},
  group:{house:['The house','La casa'],comfort:['Water, warmth and light','Agua, calor y luz'],safe:['Safety','Seguridad'],place:['Where it stands','Dónde está'],bad:['What the owner won’t mention','Lo que el dueño no menciona'],people:['Service, by the month','Servicio, al mes']},
  extra:{bedroom:['Extra bedroom','Cuarto adicional'],attic:['Attic','Ático'],cellar:['Cellar','Sótano'],yard:['Yard or garden','Patio o jardín'],balcony:['Balcony','Balcón'],stable:['Stable','Establo'],shop:['Shopfront','Local a la calle'],furnished:['Furnished','Amueblada'],
   hearth:['Stove or hearth','Estufa o chimenea'],well:['Its own well','Pozo propio'],privy:['Indoor privy','Letrina adentro'],bath:['Hot bath','Baño caliente'],lamps:['Krysta lamps','Lámparas de Krysta'],cold:['Cold pantry','Despensa fría'],
   locks:['Good locks and shutters','Buenas cerraduras y postigos'],strongroom:['Strongroom','Cuarto fuerte'],secret:['A door nobody knows','Una puerta que nadie conoce'],wards:['Registered wards','Protecciones registradas'],
   water:['On the water','Frente al agua'],dock:['Private dock','Muelle privado'],view:['A view','Buena vista'],street:['On a main street','En calle principal'],quiet:['Quiet street','Calle tranquila'],
   leaks:['The roof leaks','El techo gotea'],noise:['A tavern next door','Taberna al lado'],smell:['It smells of fish or smoke','Huele a pescado o a humo'],floods:['Floods at the King Tide','Se inunda con la Marea Rey'],name:['Something happened there','Ahí pasó algo'],haunted:['Haunted','Embrujada'],
   servant:['A servant, found','Sirviente, con techo y comida'],cook:['A cook','Cocinera'],guard:['A guard at night','Guardia de noche']}
 };
 const GONE={
  high:['The sea does not come up here.','El mar no sube hasta aquí.'],river:['The town is upriver, out of reach of the King Tide.','El pueblo está río arriba, fuera del alcance de la Marea Rey.'],
  frozen:['The ground is ice or bare rock, and there is nothing here for a horse to eat.','El suelo es hielo o roca, y aquí un caballo no tiene qué comer.'],icebox:['The whole house is a cold pantry.','La casa entera es una despensa fría.'],fire:['It comes with the house. On the ice, nobody lets a home without a fire.','Viene incluida. En el hielo nadie alquila una casa sin fuego.'],
  cliff:['The town stands on a shelf above the clouds, and everything comes up by the cliff-road or the lift.','El pueblo está en una repisa sobre las nubes, y todo sube por el camino del acantilado o por el elevador.'],
  tree:['The town hangs from a tree. There is no ground.','El pueblo cuelga de un árbol. No hay suelo.'],fen:['The houses stand on stilts over the fen.','Las casas están sobre pilotes, encima del pantano.'],tents:['Half the town is tents and wagons.','La mitad del pueblo son tiendas de campaña y carretas.'],
  writ:['The Registry’s writ hardly reaches here, so there is nobody to register them.','La autoridad del Registro casi no llega hasta aquí, y no hay quien las registre.'],
  lanes:['The alleys are too narrow.','Los callejones son demasiado estrechos.'],ring:['The smoke of the Commons does not climb this high.','El humo del Común no sube tan alto.'],white:['There are no taverns among the white halls.','Entre las salas blancas no hay tabernas.'],
  part:['It is part of somebody else’s house.','Es parte de la casa de otra persona.']
 };
 const WHY={
  tree:['There is no ground to sell. Highbough hangs three hundred feet up a tree. What people buy there is a house and the branch it holds on to.','No hay suelo que vender. Ramalta cuelga de un árbol, a cien metros de altura. Lo que se compra ahí es una casa y la rama de la que se agarra.'],
  rose:['Not for sale. Seraphine Vasseur owns every lease on the street but one, and she is not looking for a neighbor.','No se vende. Seraphine Vasseur es dueña de todos los alquileres de la calle menos uno, y no anda buscando vecinos.'],
  kaern:['The ground is not for sale. Most of it belongs to House Vol Kaern, which leases it by the generation. You may buy the house and go on paying for what is under it.','El suelo no se vende. Casi todo es de la Casa Vol Kaern, que lo arrienda por generaciones. Puedes comprar la casa y seguir pagando por lo que tiene debajo.']
 };
 const KEY='kalvatar-homes-v1';
 let st=norm({});
 try{st=norm(JSON.parse(localStorage.getItem(KEY)||'{}'))}catch{}
 const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(st))}catch{}};

 function render(api){
  const {h,t,frame,titleOf,canSee}=api,es=t('en','es')==='es',l=p=>es?p[1]:p[0];
  const link=(id,name)=>id&&canSee?.(id)?`<a href="#entry/${id}">${h(name)}</a>`:h(name);
  const chip=(k,v,label)=>`<button type="button" class="adv-chip" data-hm-k="${k}" data-hm-v="${v}" aria-pressed="false">${h(label)}</button>`;
  const group=(k,title,body)=>`<div class="kr-group" data-hm-group="${k}"><h3 id="hm-${k}">${h(title)}</h3><div class="kr-chips" role="group" aria-labelledby="hm-${k}">${body}</div></div>`;
  const pct=n=>(n>0?'+':'−')+Math.abs(n)+' %';
  const extra=k=>`<button type="button" class="adv-chip hm-extra" data-hm-x="${k}" aria-pressed="false"><span>${h(l(L.extra[k]))}</span> <b data-hm-tag></b></button>`;
  const opts=Object.keys(REGIONS).map(r=>`<optgroup label="${h(l(REGIONS[r]))}">${Object.keys(PLACES).filter(p=>PLACES[p][3]===r).map(p=>`<option value="${p}">${h(es?PLACES[p][2]:PLACES[p][1])}</option>`).join('')}</optgroup>`).join('');
  frame('homes',`<p class="adv-lead">${h(t('What it costs to live somewhere. Choose the town and the kind of home, add what it has, and read the price.','Cuánto cuesta vivir en un lugar. Elige la ciudad y el tipo de vivienda, súmale lo que tiene y lee el precio.'))}</p>
  <section class="adv-panel adv-shop" id="hm"><h2>${h(t('The home','La vivienda'))}</h2>
  <div class="hm-bar" role="status" aria-live="polite"><span data-hm-what></span><strong data-hm-total></strong></div>
  ${group('mode',t('What for','Para qué'),Object.keys(L.mode).map(m=>chip('mode',m,l(L.mode[m]))).join(''))}
  <div class="kr-group"><h3><label for="hm-place">${h(t('Region and town','Región y ciudad'))}</label></h3><select id="hm-place" class="hm-select">${opts}</select></div>
  ${group('district',t('Part of the city','Parte de la ciudad'),Object.keys(DISTRICTS).map(d=>chip('district',d,l(DISTRICTS[d].name))).join(''))}
  ${group('type',t('Kind','Tipo'),TYPES.map(k=>`<button type="button" class="adv-chip" data-hm-k="type" data-hm-v="${k}" aria-pressed="false"></button>`).join(''))}
  ${group('state',t('Condition','Estado'),Object.keys(STATE).map(k=>chip('state',k,l(L.state[k]))).join(''))}
  <h2 class="hm-sub">${h(t('What it has','Comodidades'))}</h2>
  ${Object.keys(L.group).map(g=>group('x-'+g,l(L.group[g]),Object.keys(EXTRAS).filter(k=>EXTRAS[k].group===g).map(extra).join(''))).join('')}
  <div class="hm-gone" data-hm-gone></div>
  <div class="pack-actions"><button type="button" class="button" data-hm-random>${h(t('Surprise me','Sorpréndeme'))} <span aria-hidden="true">✦</span></button><button type="button" class="adv-copy" data-hm-clear>${h(t('Remove the extras','Quitar comodidades'))}</button><button type="button" class="adv-copy" data-hm-copy>${h(t('Copy','Copiar'))}</button></div>
  <div data-hm-sheet></div></section>
  <p class="adv-credit">${h(t('Base prices','Precios base'))}: ${link('price-list',titleOf?.('price-list')||t('The Price List','La lista de precios'))}. ${h(t('Goldwind by district','Ventoro por barrios'))}: ${link('houses-and-rents',titleOf?.('houses-and-rents')||t('Houses and Rents','Casas y alquileres'))}. ${h(t('The other towns and the percentages are a table rule.','Las demás ciudades y los porcentajes son una regla de mesa.'))}</p>`);
  const root=document.querySelector('#hm');
  if(!root)return;
  const show=(q,b)=>q.mode==='rent'?rentMoney(b,es):money(b,es);
  const kind=q=>l((q.mode==='land'?L.lot:L.type)[q.type]);
  const where=q=>(q.place==='goldwind'?l(DISTRICTS[q.district].name)+', ':'')+(es?PLACES[q.place][2]:PLACES[q.place][1]);
  const lineName=x=>l(L.extra[x.id])+(x.n>1?' ×'+x.n:'');
  function rows(q){
   const r=[[t('Before the extras','Sin comodidades'),show(q,q.base)]];
   if(q.stateFactor!==1)r.push([l(L.state[q.state]),pct(Math.round((q.stateFactor-1)*100))]);
   for(const x of q.lines)r.push([lineName(x),x.flat?'+'+money(x.flat,es)+t(' a month',' al mes'):pct(x.pct)]);
   if(q.mode==='rent')r.push([t('By the Cycle, on Coinsday','Por Ciclo, cada Monedía'),money(q.cycle,es)]);
   if(q.mode==='buy'){r.push([t('It could be let for','Se podría alquilar en'),rentMoney(q.rentable,es)+t(' a month',' al mes')]);if(q.flat)r.push([t('Service, besides','Servicio, aparte'),money(q.flat,es)+t(' a month',' al mes')])}
   r.push([t('Next to a wage','Comparado con un sueldo'),labor(q,es)]);
   return r;
  }
  const suffix=q=>q.mode==='rent'?t(' a month',' al mes'):'';
  function sheet(q){
   const d=q.place==='goldwind'?DISTRICTS[q.district]:null,id=d?d.entry:PLACES[q.place][0];
   const kick=`<p class="adv-sheet-kicker">${h(l(L.mode[q.mode]))} · ${link(id,where(q))}</p><h3 class="adv-sheet-name">${h(kind(q))}</h3>`;
   if(q.blocked)return `<article class="adv-sheet kr-sheet"><header>${kick}<p class="adv-note">${h(l(WHY[q.blocked]))}</p></header></article>`;
   const ground=q.mode==='buy'&&d?.ground==='kaern'?`<p class="adv-note">${h(l(WHY.kaern))}</p>`:'';
   return `<article class="adv-sheet kr-sheet"><header>${kick}<p class="kr-price">${h(show(q,q.total)+suffix(q))}</p></header><dl>${rows(q).map(([a,b])=>`<div class="adv-row"><dt>${h(a)}</dt><dd>${h(b)}</dd></div>`).join('')}</dl>${ground}</article>`;
  }
  const text=q=>[`${kind(q)}. ${where(q)}`,q.blocked?l(WHY[q.blocked]):`${l(L.mode[q.mode])}: ${show(q,q.total)}${suffix(q)}`,...(q.blocked?[]:rows(q).map(([a,b])=>`${a}: ${b}`))].join('\n');
  function sync(){
   st=norm(st);
   const can=allowed(st),land=st.mode==='land',q=quote(st),miss=missing(st).map(([w,x])=>[w,x.filter(k=>!land||EXTRAS[k].land!==undefined)]).filter(([,x])=>x.length),gone=new Set(miss.flatMap(([,x])=>x));
   root.querySelector('#hm-place').value=st.place;
   root.querySelector('[data-hm-group="district"]').hidden=st.place!=='goldwind';
   root.querySelector('[data-hm-group="state"]').hidden=land;
   root.querySelectorAll('[data-hm-k]').forEach(b=>{
    const k=b.dataset.hmK,v=b.dataset.hmV;
    b.setAttribute('aria-pressed',String(st[k]===v));
    if(k==='type'){b.hidden=!can.includes(v);b.textContent=l((land&&L.lot[v]?L.lot:L.type)[v])}
   });
   root.querySelectorAll('[data-hm-x]').forEach(b=>{
    const k=b.dataset.hmX,x=EXTRAS[k],n=st.extras[k]||0,p=land?x.land:x.pct;
    b.hidden=gone.has(k)||land&&(p===undefined);
    b.setAttribute('aria-pressed',String(n>0));
    b.querySelector('[data-hm-tag]').textContent=x.flat?'+'+money(x.flat,es):(n>1?'×'+n+' ':'')+(p===undefined?'':pct(p*Math.max(1,n)));
   });
   root.querySelectorAll('[data-hm-group^="x-"]').forEach(g=>{g.hidden=![...g.querySelectorAll('[data-hm-x]')].some(b=>!b.hidden)});
   root.querySelector('[data-hm-gone]').innerHTML=miss.length?`<h3>${h(t('What there is not, here','Lo que aquí no hay'))}</h3><ul>${miss.map(([w,x])=>`<li><b>${h(x.map(k=>l(L.extra[k])).join(', '))}.</b> ${h(l(GONE[w]))}</li>`).join('')}</ul>`:'';
   root.querySelector('[data-hm-sheet]').innerHTML=sheet(q);
   root.querySelector('[data-hm-what]').textContent=kind(q);
   root.querySelector('[data-hm-total]').textContent=q.blocked?t('Not for sale','No se vende'):show(q,q.total)+suffix(q);
   save();
  }
  root.addEventListener('click',e=>{
   const b=e.target.closest('button');
   if(!b||!root.contains(b))return;
   if(b.dataset.hmK){st={...st,[b.dataset.hmK]:b.dataset.hmV};sync();return}
   if(b.dataset.hmX){const k=b.dataset.hmX,n=(st.extras[k]||0)+1;st={...st,extras:{...st.extras,[k]:n>(EXTRAS[k].max||1)?0:n}};sync();return}
   if(b.hasAttribute('data-hm-clear')){st={...st,extras:{}};sync();return}
   if(b.hasAttribute('data-hm-random')){st=randomHome(Math.random,{mode:st.mode,place:st.place,district:st.district});sync();return}
   if(b.hasAttribute('data-hm-copy')){
    const done=()=>{const old=b.textContent;b.textContent=t('Copied','Copiado');setTimeout(()=>{b.textContent=old},1400)};
    navigator.clipboard?.writeText(text(quote(st))).then(done,()=>{});
   }
  });
  root.querySelector('#hm-place').addEventListener('change',e=>{st={...st,place:e.target.value};sync()});
  sync();
 }
 return {render,quote,norm,allowed,missing,randomHome,GONE,CANNOT,CANNOT_HERE,money,rentMoney,labor,PLACES,DISTRICTS,EXTRAS,LABELS:L};
})();
