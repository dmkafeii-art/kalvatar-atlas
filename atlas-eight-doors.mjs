import {doorIds, doorRollLabels, resolveDoorRoll, rollDoor} from './eight-doors-rolls.mjs?v=2';
import {dungeonConnections, dungeonHandout, generateDoorDungeon} from './eight-doors-dungeon.mjs?v=1';

const drafts = new Map();
const fields = Object.keys(doorRollLabels);
const plain = text => text.replace(/\[\[([^|\]]+)(?:\|[^\]]+)?\]\]/g, '$1');

export function render({frame, h, t, sel, entryOf}) {
 const doors = doorIds.map(entryOf).filter(Boolean);
 if (!doors.length) {
  frame('eight-doors', `<p class="adv-hint">${t('Discover a door in the Atlas to plan a delve.','Descubre una puerta en el Atlas para preparar una incursión.')}</p>`);
  return;
 }
 const params = new URLSearchParams(location.hash.split('?')[1]);
 const selected = doors.find(entry => entry.id === params.get('door')) || doors[0];
 const label = field => t(...doorRollLabels[field]);
 const openAtlas = t('Open Atlas entry','Abrir ficha del Atlas');
 const rollAgain = t('Reroll','Volver a tirar');
 const include = t('Include in handout','Incluir en ficha');
 const factLabels = [t('Where','Dónde'),t('Element','Elemento'),t('Levels','Niveles')];
 frame('eight-doors', `<div class="exp-tools door-workbench" id="eight-doors-tool">
  <section class="adv-panel door-reference" aria-labelledby="door-atlas-title">
   <label class="pack-label">${t('Door','Puerta')}${sel('door-select',doors.map(entry => [entry.id,entry.title]),selected.id)}</label>
   <h2 id="door-atlas-title"></h2>
   <p class="door-summary"></p>
   <dl class="door-facts"></dl>
   <div class="door-links">
    <a data-door-entry>${openAtlas}</a>
    ${entryOf('eight-doors')?`<a href="#entry/eight-doors">${t('About the Eight Doors','Sobre las Ocho Puertas')}</a>`:''}
   </div>
  </section>
  <section class="adv-panel door-session" aria-labelledby="door-roll-title">
   <h2 id="door-roll-title">${t('Delve generator','Generador de incursiones')}</h2>
   <p class="adv-hint">${t('Table suggestions','Sugerencias de mesa')}</p>
   <div class="door-build">
    <button class="button" type="button" data-door-roll-all>${t('Roll ideas','Tirar ideas')}</button>
    <label class="pack-label">${t('Dungeon depth','Profundidad de la mazmorra')}${sel('door-depth',[
      ['2',t('2 floors · 6 rooms','2 pisos · 6 salas')],
      ['3',t('3 floors · 9 rooms','3 pisos · 9 salas')],
    ],'2')}</label>
    <button class="button" type="button" data-door-dungeon>${t('Generate full dungeon','Generar mazmorra completa')}</button>
   </div>
   <div data-door-results hidden>
    <ul class="door-roll-grid">${fields.map(field => `<li class="door-roll-card" data-door-field="${field}">
     <h3>${label(field)}</h3>
     <p data-door-text></p>
     <div class="door-card-actions">
      <button class="adv-copy" type="button" data-door-reroll="${field}" aria-label="${h(rollAgain+' · '+label(field))}">${rollAgain}</button>
      <label class="door-include"><input type="checkbox" data-door-include="${field}" aria-label="${h(include+' · '+label(field))}"> ${include}</label>
     </div>
    </li>`).join('')}</ul>
    <div class="door-toolbar door-handoff">
     <button class="button" type="button" data-door-save disabled>${t('Add selection to Expeditions','Añadir selección a Expediciones')}</button>
     <a href="#adventurers/expeditions">${t('Open Expeditions','Abrir Expediciones')}</a>
    </div>
   </div>
   <section data-dungeon-results aria-labelledby="door-dungeon-title" hidden>
    <div class="door-toolbar">
     <h3 id="door-dungeon-title">${t('Full dungeon','Mazmorra completa')}</h3>
     <button class="adv-copy" type="button" data-dungeon-copy>${t('Copy dungeon','Copiar mazmorra')}</button>
    </div>
    <textarea data-dungeon-text aria-label="${t('Dungeon text','Texto de la mazmorra')}" readonly hidden></textarea>
    <div data-dungeon-outline></div>
   </section>
   <p class="adv-hint door-status" role="status"></p>
  </section>
 </div>`);

 const root = document.querySelector('#eight-doors-tool');
 const find = selector => root.querySelector(selector);
 const select = find('#door-select');
 const status = value => { find('.door-status').textContent = value; };
 const save = find('[data-door-save]');
 const all = find('[data-door-roll-all]');
 const depth = find('#door-depth');
 const full = find('[data-door-dungeon]');
 const copyText = find('[data-dungeon-text]');
 let door, draft;

 function showDoor() {
  door = select.value;
  const entry = entryOf(door);
  if (!drafts.has(door)) drafts.set(door,{rolls:{},selected:new Set()});
  draft = drafts.get(door);
  find('#door-atlas-title').textContent = entry.title;
  find('.door-summary').textContent = entry.summary;
  find('.door-facts').innerHTML = entry.facts
   .filter(([name]) => factLabels.includes(name))
   .map(([name,value]) => `<div><dt>${h(name)}</dt><dd>${h(plain(value))}</dd></div>`).join('');
  find('[data-door-entry]').href = '#entry/'+door;
  depth.value = draft.dungeon?.floors.length ?? 2;
  showRolls();
  showDungeon();
 }

 function showRolls() {
  const rolled = draft.mode === 'rolls';
  find('[data-door-results]').hidden = !rolled;
  save.disabled = !draft.selected.size;
  if (!rolled) return;
  for (const field of fields) {
   find(`[data-door-field="${field}"] [data-door-text]`).textContent = t(...resolveDoorRoll(draft.rolls[field]).text);
   find(`[data-door-include="${field}"]`).checked = draft.selected.has(field);
  }
 }

 function showDungeon() {
  const result = find('[data-dungeon-results]');
  const dungeon = draft.mode === 'dungeon' ? draft.dungeon : null;
  result.hidden = !dungeon;
  copyText.hidden = true;
  if (!dungeon) return;
  const path = rooms => rooms.join(' → ');
  find('[data-dungeon-outline]').innerHTML = `
   <p class="door-dungeon-route"><strong>${t('Route in','Ruta de entrada')}</strong> ${path(dungeon.route)}</p>
   ${dungeon.floors.map(({level,description,rooms}) => `<section class="door-floor">
    <h4>${t('Floor','Piso')} ${level}</h4>
    <p>${h(t(...description))}</p>
    <ol class="door-roll-grid" start="${rooms[0].id}">
     ${rooms.map(room => `<li class="door-roll-card">
      <h5>${room.id} · ${t(...room.title)}</h5>
      ${room.text ? `<p>${h(t(...room.text))}</p>` : ''}
      <small>${t('Connections','Conexiones')} · ${dungeonConnections(dungeon,room.id).join(', ')}</small>
     </li>`).join('')}
    </ol>
   </section>`).join('')}
   <section class="door-floor door-retreat">
    <h4>${t('Turn and retreat','Giro y regreso')}</h4>
    <p>${h(t(...dungeon.turn))}</p>
    <p class="door-dungeon-route"><strong>${t('Return shortcut','Atajo de regreso')}</strong> ${path(dungeon.quickRetreat)}</p>
    <p class="door-dungeon-route"><strong>${t('Original route','Ruta original')}</strong> ${path(dungeon.retreat)}</p>
    <p>${h(t(...dungeon.retreatNote))}</p>
   </section>`;
 }

 select.onchange = () => {
  history.replaceState(history.state,'','#adventurers/eight-doors?door='+select.value);
  status('');
  showDoor();
 };
 all.onclick = () => {
  draft.mode = 'rolls';
  for (const field of fields) draft.rolls[field] = rollDoor(door,field,draft.rolls[field]);
  draft.selected.clear();
  showRolls();
  showDungeon();
  status(t('Delve rolled.','Tirada de incursión lista.'));
 };
 full.onclick = () => {
  draft.mode = 'dungeon';
  draft.dungeon = generateDoorDungeon(door, Number(depth.value));
  showRolls();
  showDungeon();
  status(t('Full dungeon generated.','Mazmorra completa generada.'));
 };
 find('[data-dungeon-copy]').onclick = async () => {
  const url = new URL('#entry/'+door,location.href).href;
  const text = dungeonHandout(draft.dungeon,entryOf(door).title,url,t);
  try {
   await navigator.clipboard.writeText(text);
   status(t('Dungeon copied.','Mazmorra copiada.'));
  } catch {
   copyText.value = text;
   copyText.hidden = false;
   copyText.focus();
   copyText.select();
  }
 };
 root.querySelectorAll('[data-door-reroll]').forEach(button => {
  const field = button.dataset.doorReroll;
  button.onclick = () => {
   draft.rolls[field] = rollDoor(door,field,draft.rolls[field]);
   draft.selected.delete(field);
   showRolls();
   status(t('New roll for ','Nueva tirada de ')+label(field).toLowerCase()+'.');
  };
 });
 root.querySelectorAll('[data-door-include]').forEach(box => {
  const field = box.dataset.doorInclude;
  box.onchange = () => {
   if (box.checked) draft.selected.add(field);
   else draft.selected.delete(field);
   save.disabled = !draft.selected.size;
  };
 });
 save.onclick = () => {
  const keys = fields.filter(field => draft.selected.has(field)).map(field => draft.rolls[field]);
  const {added,saved} = window.AtlasExpeditions.addDoorRolls(keys);
  draft.selected.clear();
  showRolls();
  status(!added ? t('Already included in the expedition.','La selección ya está en la expedición.') :
   saved ? t('Selection added to the expedition.','Selección añadida a la expedición.') :
    t('Selection added for this visit. The browser could not save it.','Selección añadida para esta visita. El navegador no pudo guardarla.'));
  find('.door-handoff a').focus();
 };
 showDoor();
}
