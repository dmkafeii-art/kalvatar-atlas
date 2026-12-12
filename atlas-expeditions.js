/* Itineraries and handouts assembled from the published Atlas. */
'use strict';
window.AtlasExpeditions = (() => {
 const key = 'kalvatar-expedition-plan-v1';
 const doorRollKey = 'kalvatar-expedition-door-rolls-v1';
 const specialRegions = {
  'The Sea': 'the-sea', 'Below': 'below', 'Beyond the Veil': 'beyond-the-veil', 'All regions': 'anywhere'
 };
 const datasetPaths = ['places', 'bestiary', 'adventure-tables'];
 let datasets, draft, unsavedDoorRolls;
 function load() {
  datasets ??= Promise.all(datasetPaths.map(async name => {
   const response = await fetch('data/'+name+'.json?v=10');
   if (!response.ok) throw Error('Expedition data unavailable');
   const data = await response.json();
   if (data.schema !== 1) throw Error('Unsupported expedition data');
   return data;
  })).catch(error => { datasets = null; throw error; });
  return datasets;
 }
 function readDraft() {
  if (draft) return draft;
  let saved;
  try { saved = JSON.parse(localStorage.getItem(key)); } catch {}
  const list = value => Array.isArray(value) ? [...new Set(value.filter(item => typeof item === 'string'))] : [];
  const text = value => typeof value === 'string' ? value : '';
  return draft = {
   region: text(saved?.region),
   name: text(saved?.name),
   notes: text(saved?.notes),
   stops: Array.isArray(saved?.stops) ? saved.stops.filter(id => typeof id === 'string') : [],
   creatures: list(saved?.creatures),
   rumors: list(saved?.rumors)
  };
 }
 function readDoorRolls() {
  if (unsavedDoorRolls) return unsavedDoorRolls;
  try {
   const saved = JSON.parse(localStorage.getItem(doorRollKey));
   if (Array.isArray(saved)) return [...new Set(saved.filter(key => typeof key === 'string'))];
  } catch {}
  return [];
 }
 function saveDoorRolls(rolls) {
  try {
   localStorage.setItem(doorRollKey,JSON.stringify(rolls));
   unsavedDoorRolls = null;
   return true;
  } catch {
   unsavedDoorRolls = rolls;
   return false;
  }
 }
 function addDoorRolls(keys) {
  const current = readDoorRolls();
  const rolls = [...new Set([...current,...keys])];
  const added = rolls.length - current.length;
  return {added,saved:added ? saveDoorRolls(rolls) : !unsavedDoorRolls};
 }
 const placeRegion = place => place.region.id || specialRegions[place.region.en];
 const rumorKey = row => row.ref+'|'+(row.entry || '');
 function durations(data, from, to, readable) {
  const routes = data.routes.filter(route => route.status !== 'rumor' && route.refs.every(ref => readable(ref.split('#')[0])));
  const result = [];
  for (const route of routes) {
   const forward = route.from === from && route.to === to;
   const backward = route.from === to && route.to === from && Number.isFinite(route.returnDays);
   if (forward || backward) result.push({
    days: forward ? route.days : route.returnDays, text: route.text, mode: route.mode,
    status: route.status, refs: route.refs
   });
  }
  if (!readable('travel')) return result;
  for (const leg of data.network.legs) {
   if ((leg.from !== from || leg.to !== to) && (leg.from !== to || leg.to !== from)) continue;
   const passage = data.network.fairPassages.find(row => row.leg === leg.source && row.check === 'consistent');
   result.push({days:leg.days, mode:'passage', status:'estimate', refs:[passage?.ref || 'travel', leg.source]});
  }
  return result;
 }
 function render(api) {
  const {t,frame} = api;
  const url = location.hash;
  frame('expeditions', `<div id="atlas-expedition" class="exp-tools"><p role="status">${t('Loading the expedition records…','Cargando los registros de expedición…')}</p></div>`);
  const root = document.querySelector('#atlas-expedition');
  const doorRolls = readDoorRolls();
  const doorTables = doorRolls.length ? import('./eight-doors-rolls.mjs?v=2').catch(() => null) : null;
  Promise.all([load(),doorTables]).then(([data,tables]) => {
   if (root.isConnected && location.hash === url) mount(root,api,data,url,doorRolls,tables?.resolveDoorRoll);
  }).catch(() => {
   if (!root.isConnected || location.hash !== url) return;
   root.innerHTML = `<p role="alert">${t('The expedition records could not load.','No se pudieron cargar los registros de expedición.')}</p><button class="button" type="button">${t('Retry','Reintentar')}</button>`;
   root.querySelector('button').addEventListener('click',()=>render(api));
  });
 }
 function mount(root,{h,t,sel,canSee,titleOf},[world,bestiary,adventures],url,doorRolls,resolveDoorRoll) {
  const state = readDraft();
  const lang = value => t(value.en,value.es);
  const places = world.places.filter(place => canSee(place.id));
  const placeById = new Map(places.map(place => [place.id,place]));
  const regions = new Map(places.filter(place => placeRegion(place)).map(place => [placeRegion(place),lang(place.region)]));
  const byLabel = (a,b) => a[1].localeCompare(b[1]);
  const regionOptions = [...regions].sort(byLabel);
  const params = new URLSearchParams(url.split('?')[1]);
  const requestedRegion = params.get('region');
  let region = regions.has(requestedRegion) ? requestedRegion : state.region;
  if (!regions.has(region)) region = regions.has('heartland') ? 'heartland' : regionOptions[0]?.[0];
  if (!region) {
   root.innerHTML = `<p>${t('Discover places in the Atlas to plan an expedition.','Descubre lugares en el Atlas para planear una expedición.')}</p>`;
   return;
  }
  const creatures = bestiary.creatures.filter(creature => canSee(creature.id));
  const creatureById = new Map(creatures.map(creature => [creature.id,creature]));
  const rumorSources = row => (row.entry ? [row.entry] : row.entries || []).filter(canSee);
  const regionalRumors = id => (adventures.tables[id]?.rumors || []).filter(row => row.kind === 'atlas' && rumorSources(row).length);
  const rumorByKey = new Map([...regions.keys()].flatMap(regionalRumors).map(row => [rumorKey(row),row]));
  const entry = (id,label=titleOf(id)) => `<a href="#entry/${h(id)}">${h(label)}</a>`;
  const sourceHref = ref => ref.startsWith('adventurers.json#') ? '#adventurers/travel' : '#entry/'+ref.split('#')[0];
  const refs = values => values.map((ref,i) => `<a href="${h(sourceHref(ref))}" title="${h(ref)}">${t('Source','Fuente')}${values.length>1?' '+(i+1):''}</a>`).join(' · ');
  const rumorHref = row => row.entry ? '#entry/'+row.entry : '#rumors/'+rumorSources(row)[0];
  const rumorSource = row => `<a href="${h(rumorHref(row))}" title="${h(row.ref)}">${t('Source','Fuente')}</a>`;
  const mountRefs = creature => creature.mount.filter(ref => canSee(ref.split('#')[0]));
  const formatDays = days => days+' '+(days === 1 ? t('day','día') : t('days','días'));
  const modes = {sea:t('By sea','Por mar'),river:t('By river','Por río'),rider:t('By rider','A caballo o en montura'),passage:t('Sea passage estimate','Estimación de travesía marítima')};
  const timeLabel = time => [
   modes[time.mode],
   Number.isFinite(time.days) ? formatDays(time.days) : lang(time.text),
   time.status === 'implied' ? t('Inferred from the text','Deducido del texto') : ''
  ].filter(Boolean).join(' · ');
  const missing = t('Duration unrecorded for this leg.','Duración sin registrar para este tramo.');
  const sections = {
   itinerary:t('Itinerary','Itinerario'), creatures:t('Creatures & mounts','Criaturas y monturas'),
   rumors:t('Rumors for the session','Rumores para la sesión'), notes:t('Session notes','Notas de sesión'),
   doorRolls:t('The Eight Doors · Table suggestions','Las Ocho Puertas · Sugerencias de mesa')
  };
  let creatureLimit = 8, rumorLimit = 6;
  root.innerHTML = `
   <p class="adv-lead">${t('Order your stops and collect Atlas references for the next session. Your draft saves in this browser.','Ordena las paradas y reúne referencias del Atlas para la próxima sesión. El borrador se guarda en este navegador.')}</p>
   <section class="adv-panel exp-plan-editor">
    <label class="pack-label">${t('Expedition name','Nombre de la expedición')}<input id="exp-plan-name" maxlength="120" value="${h(state.name)}"></label>
    <form class="exp-plan-picker">
     <label class="pack-label">${t('Browse region','Explorar región')}${sel('exp-plan-region',regionOptions,region)}</label>
     <label class="pack-label">${t('Place','Lugar')}<select id="exp-plan-place"></select></label>
     <button class="button" type="submit">${t('Add stop','Añadir parada')}</button>
    </form>
    <p class="exp-plan-links"><span data-exp-map></span><a href="#adventurers/travel">${t('Passage calculator','Calculadora de travesías')}</a><a href="#adventurers/expedition-ideas">${t('Generate expedition ideas','Generar ideas de expedición')}</a><a href="#adventurers/eight-doors">${t('The Eight Doors','Las Ocho Puertas')}</a></p>
   </section>
   <div class="exp-plan-layout">
    <section class="adv-panel exp-plan-itinerary">
     <h2>${sections.itinerary}</h2>
     <div data-exp-stops></div>
     <label class="pack-label">${sections.notes}<textarea id="exp-plan-notes" rows="5" maxlength="6000">${h(state.notes)}</textarea></label>
     <div data-exp-pins></div>
     <div data-exp-door-rolls></div>
     <button type="button" class="button" data-copy-plan>${t('Copy session handout','Copiar ficha de sesión')}</button>
     <p role="status" class="adv-hint" data-exp-status></p>
     <textarea data-exp-copy hidden readonly aria-label="${t('Expedition handout','Ficha de expedición')}"></textarea>
    </section>
    <aside class="exp-plan-context">
     <section class="adv-panel"><h2>${sections.creatures}</h2><div data-exp-creatures></div></section>
     <section class="adv-panel"><h2>${sections.rumors}</h2><div data-exp-rumors></div></section>
    </aside>
   </div>`;
  const find = selector => root.querySelector(selector);
  const status = message => { find('[data-exp-status]').textContent = message; };
  function save() {
   state.region = region;
   try { localStorage.setItem(key,JSON.stringify(state)); }
   catch { status(t('The draft could not be saved on this device.','No se pudo guardar el borrador en este dispositivo.')); }
  }
  const itinerary = () => state.stops.flatMap((id,index) => placeById.has(id) ? [{place:placeById.get(id),index}] : []);
  function legTimes(previous,next) {
   if (!previous || previous.index+1 !== next.index) return [];
   return durations(world,previous.place.id,next.place.id,canSee);
  }
  function drawItinerary() {
   const stops = itinerary();
   const rows = stops.map((stop,i) => {
    const {place,index} = stop;
    const label = lang(place.name);
    const times = legTimes(stops[i-1],stop);
    const actions = [
     ['up',t('Move up','Subir'),i===0],
     ['down',t('Move down','Bajar'),i===stops.length-1],
     ['remove',t('Remove','Quitar'),false]
    ].map(([action,capt,disabled]) => `<button type="button" class="adv-copy" data-stop="${index}" data-action="${action}" aria-label="${h(capt+' · '+label)}"${disabled?' disabled':''}>${capt}</button>`).join('');
    return `<li>${i>0?`<div class="exp-plan-leg">${times.length?times.map(time => `<p>${h(timeLabel(time))} · ${refs(time.refs)}</p>`).join(''):`<p>${missing}</p>`}</div>`:''}<div class="exp-plan-stop"><strong>${entry(place.id,label)}</strong><small>${h(lang(place.region))}</small><div class="exp-plan-actions">${actions}</div></div></li>`;
   });
   find('[data-exp-stops]').innerHTML = rows.length ? `<ol class="exp-plan-stops">${rows.join('')}</ol>` : `<p class="adv-hint">${t('Add a place to start the itinerary.','Añade un lugar para comenzar el itinerario.')}</p>`;
  }
  function drawPicker() {
   const options = places.filter(place => placeRegion(place) === region).map(place => [place.id,lang(place.name)]).sort(byLabel);
   find('#exp-plan-place').innerHTML = options.map(([id,label]) => `<option value="${h(id)}">${h(label)}</option>`).join('');
   const mapHref = ['heartland','northern-frontier','southern-wilds','icy-expanse','below'].includes(region) ? '#atlas/'+region : '#atlas';
   find('[data-exp-map]').innerHTML = `<a href="${mapHref}">${t('Open the map','Abrir el mapa')}</a>`;
  }
  const pinned = (ids,map) => ids.map(id => map.get(id)).filter(Boolean);
  function drawPins() {
   const selectedCreatures = pinned(state.creatures,creatureById);
   const selectedRumors = pinned(state.rumors,rumorByKey);
   const remove = (type,id,label) => `<button type="button" class="adv-copy" data-${type}="${h(id)}" aria-label="${h(t('Remove','Quitar')+' · '+label)}">${t('Remove','Quitar')}</button>`;
   find('[data-exp-pins]').innerHTML = (selectedCreatures.length ? `<h3>${sections.creatures}</h3><ul class="exp-plan-pins">${selectedCreatures.map(c => `<li>${entry(c.id,lang(c.name))} ${remove('creature',c.id,lang(c.name))}</li>`).join('')}</ul>` : '')+
   (selectedRumors.length ? `<h3>${sections.rumors}</h3><ul class="exp-plan-pins">${selectedRumors.map(row => `<li>${h(lang(row.text))} <small>${h(lang(row.teller))} · ${rumorSource(row)}</small> ${remove('rumor',rumorKey(row),lang(row.text))}</li>`).join('')}</ul>` : '');
  }
  function doorGroups() {
   const groups = new Map();
   for (const key of doorRolls) {
    const roll = resolveDoorRoll?.(key);
    if (!roll || !canSee(roll.door)) continue;
    if (!groups.has(roll.door)) groups.set(roll.door,[]);
    groups.get(roll.door).push({key,label:t(...roll.label),text:t(...roll.text)});
   }
   return groups;
  }
  function drawDoorRolls() {
   const target = find('[data-exp-door-rolls]');
   if (doorRolls.length && !resolveDoorRoll) {
    target.innerHTML = `<p role="status">${t('The saved door suggestions could not load.','No se pudieron cargar las sugerencias de las puertas guardadas.')}</p>`;
    return;
   }
   const groups = doorGroups();
   target.innerHTML = groups.size ? `<h3>${sections.doorRolls}</h3>` + [...groups].map(([door,rolls]) =>
    `<section class="exp-door-group"><h4>${entry(door)}</h4><ul class="exp-plan-pins">${rolls.map(({key,label,text}) =>
     `<li><strong>${h(label)}</strong><p>${h(text)}</p>
      <button type="button" class="adv-copy" data-remove-door-roll="${h(key)}"
       aria-label="${h(t('Remove','Quitar')+' · '+label+' · '+text)}">${t('Remove','Quitar')}</button></li>`
    ).join('')}</ul></section>`
   ).join('') : '';
  }
  function drawContext() {
   const stops = new Set(itinerary().map(stop => stop.place.id));
   const localCreature = creature => creature.habitat.regions.includes(region) ||
    (region === 'the-sea' && creature.habitat.regions.includes('coral-kingdoms'));
   const wildlife = creatures.filter(localCreature).sort((a,b) =>
    Number(b.habitat.places.some(id => stops.has(id)))-Number(a.habitat.places.some(id => stops.has(id))) ||
    Number(!!mountRefs(b).length)-Number(!!mountRefs(a).length) || lang(a.name).localeCompare(lang(b.name))
   );
   const rows = regionalRumors(region).sort((a,b) =>
    Number(rumorSources(b).some(id => stops.has(id)))-Number(rumorSources(a).some(id => stops.has(id)))
   );
   const pinButton = (type,id,selected,label) => {
    const caption = selected ? t('Included','Incluido') : t('Include in handout','Incluir en ficha');
    return `<button type="button" class="adv-copy" data-${type}="${h(id)}" aria-pressed="${selected}" aria-label="${h(caption+' · '+label)}">${caption}</button>`;
   };
   const more = (type,count,limit) => count>limit ? `<button type="button" class="button cream" data-more="${type}">${t('Show more','Mostrar más')}</button>` : '';
   find('[data-exp-creatures]').innerHTML = wildlife.length ? `<ul class="exp-plan-reference">${wildlife.slice(0,creatureLimit).map(c => {
    const places = c.habitat.places.filter(id => canSee(id));
    const mounts = mountRefs(c);
    return `<li><strong>${entry(c.id,lang(c.name))}</strong>
      ${places.length?`<small>${places.map(id => entry(id)).join(' · ')}</small>`:''}
      ${mounts.length?`<small>${t('Documented mount','Montura documentada')} · ${refs(mounts.slice(0,1))}</small>`:''}
      ${pinButton('creature',c.id,state.creatures.includes(c.id),lang(c.name))}</li>`;
   }).join('')}</ul>${more('creatures',wildlife.length,creatureLimit)}` : `<p class="adv-hint">${t('No documented habitats in this region.','No hay hábitats documentados en esta región.')}</p>`;
   find('[data-exp-rumors]').innerHTML = rows.length ? `<ul class="exp-plan-reference">${rows.slice(0,rumorLimit).map(row =>
    `<li><p>${h(lang(row.text))}</p><small>${h(lang(row.teller))} · ${rumorSource(row)}</small>${pinButton('rumor',rumorKey(row),state.rumors.includes(rumorKey(row)),lang(row.text))}</li>`
   ).join('')}</ul>${more('rumors',rows.length,rumorLimit)}` : `<p class="adv-hint">${t('No published rumors for this region.','No hay rumores publicados para esta región.')}</p>`;
  }
  function absolute(hash) { return new URL(hash,location.href.split(/[?#]/)[0]).href; }
  async function copy() {
   const stops = itinerary();
   const lines = [state.name.trim() || t('Expedition','Expedición'),'',sections.itinerary];
   stops.forEach((stop,i) => {
    lines.push((i+1)+'. '+lang(stop.place.name)+' · '+absolute('#entry/'+stop.place.id));
    if (!i) return;
    const times = legTimes(stops[i-1],stop);
    lines.push(...(times.length?times.map(time => '   '+timeLabel(time)+' · '+[...new Set(time.refs.map(ref => absolute(sourceHref(ref))))].join(' · ')):['   '+missing]));
   });
   const selectedCreatures = pinned(state.creatures,creatureById);
   const selectedRumors = pinned(state.rumors,rumorByKey);
   if (selectedCreatures.length) lines.push('',sections.creatures,...selectedCreatures.map(c =>
    '• '+lang(c.name)+(mountRefs(c).length?' · '+t('Documented mount','Montura documentada'):'')+' · '+absolute('#entry/'+c.id)
   ));
   if (selectedRumors.length) lines.push('',sections.rumors,...selectedRumors.map(row =>
    '• '+lang(row.text)+' ('+lang(row.teller)+') · '+absolute(rumorHref(row))
   ));
   const doors = doorGroups();
   if (doors.size) lines.push('',sections.doorRolls);
   for (const [door,rolls] of doors) {
    lines.push(titleOf(door)+' · '+absolute('#entry/'+door),...rolls.map(roll => '• '+roll.label+' — '+roll.text));
   }
   if (state.notes.trim()) lines.push('',sections.notes,state.notes.trim());
   const text = lines.join('\n');
   const fallback = find('[data-exp-copy]');
   try {
    await navigator.clipboard.writeText(text);
    fallback.hidden = true;
    status(t('Handout copied.','Ficha copiada.'));
   } catch {
    fallback.hidden = false;
    fallback.value = text;
    fallback.focus();
    fallback.select();
    status(t('The handout is ready to copy manually.','La ficha está lista para copiar manualmente.'));
   }
  }
  function refresh() { drawItinerary(); drawPins(); drawContext(); }
  find('form').addEventListener('submit', event => {
   event.preventDefault();
   const id = find('#exp-plan-place').value;
   if (!placeById.has(id)) return;
   if (itinerary().at(-1)?.place.id === id) {
    status(t('Choose a different next stop.','Elige una parada siguiente diferente.'));
    return;
   }
   state.stops.push(id);
   status(t('Stop added.','Parada añadida.'));
   save(); refresh();
  });
  find('#exp-plan-region').addEventListener('change', event => {
   region = event.target.value;
   creatureLimit = 8;
   rumorLimit = 6;
   save(); drawPicker(); drawContext();
  });
  find('#exp-plan-name').addEventListener('input',event => {state.name = event.target.value; save();});
  find('#exp-plan-notes').addEventListener('input',event => {state.notes = event.target.value; save();});
  root.addEventListener('click', event => {
   const button = event.target.closest('button');
   if (!button) return;
   if (button.hasAttribute('data-copy-plan')) { copy(); return; }
   const removeRoll = button.dataset.removeDoorRoll;
   if (removeRoll) {
    doorRolls = readDoorRolls().filter(key => key !== removeRoll);
    const saved = saveDoorRolls(doorRolls);
    status(saved ? t('Removed from handout.','Quitado de la ficha.') :
     t('Removed for this visit. The browser could not save it.','Quitado para esta visita. El navegador no pudo guardar el cambio.'));
    drawDoorRolls();
    (find('[data-remove-door-roll]') || find('[data-copy-plan]')).focus();
    return;
   }
   const {action,stop,creature,rumor,more} = button.dataset;
   if (action) {
    const index = Number(stop);
    const stops = itinerary();
    const visibleIndex = stops.findIndex(item => item.index === index);
    if (visibleIndex < 0) return;
    const neighbor = stops[visibleIndex+(action === 'up'?-1:1)];
    if (action === 'remove') state.stops.splice(index,1);
    else if (neighbor) [state.stops[index],state.stops[neighbor.index]] = [state.stops[neighbor.index],state.stops[index]];
    else return;
    status(action === 'remove' ? t('Stop removed.','Parada quitada.') : t('Stop moved.','Parada movida.'));
    save(); refresh();
    const nextIndex = action === 'remove' ? Math.min(index,state.stops.length-1) : neighbor.index;
    (find(`[data-stop="${nextIndex}"][data-action="${action}"]:not(:disabled)`) ||
     find(`[data-stop="${nextIndex}"][data-action="remove"]`) || find('#exp-plan-place')).focus();
   } else if (creature || rumor) {
    const id = creature || rumor;
    const selected = creature ? state.creatures : state.rumors;
    const position = selected.indexOf(id);
    if (position < 0) selected.push(id);
    else selected.splice(position,1);
    status(position < 0 ? t('Included in handout.','Incluido en la ficha.') : t('Removed from handout.','Quitado de la ficha.'));
    save(); drawPins(); drawContext();
    const control = [...root.querySelectorAll('.exp-plan-reference button')].find(b => (b.dataset.creature || b.dataset.rumor) === id);
    (control || find('[data-copy-plan]')).focus();
   } else if (more) {
    const oldLimit = more === 'creatures' ? creatureLimit : rumorLimit;
    if (more === 'creatures') creatureLimit += 8;
    else rumorLimit += 6;
    drawContext();
    find(`[data-exp-${more}] li:nth-child(${oldLimit+1}) button`)?.focus();
   }
  });
  drawPicker(); refresh(); drawDoorRolls();
 }
 return {render,addDoorRolls};
})();
