import {adventureLimits as limits, blankAdventure, charterDay, charterIndex, charterMonths, clueStatuses, fromCharterIndex, importAdventureText, localizedAdventure, normalizeAdventure, publicAtlasEntry} from './campaign-adventure-data.mjs?v=3';

const rowKinds = ['sessions', 'npcs', 'clues'];
const numberAttrs = `min="1" max="${limits.session}" step="1" required`;
const titleAttrs = `maxlength="${limits.title}"`;
const requiredTitle = `${titleAttrs} required`;

// Public Atlas fallbacks for the Table of Twelve cast. Existing campaign journals can
// gain working Atlas links without rewriting their stored D1 adventure document.
const npcAtlasFallbacks = new Map([
  ['bess fenwick','bess-fenwick'], ['tobin fenwick','tobin-fenwick'], ['neli','neli'],
  ['the marlowe sisters','marlowe-sisters'], ['marlowe sisters','marlowe-sisters'], ['las hermanas marlowe','marlowe-sisters'],
  ['jessop','jessop'], ['severin brandmar','severin-brandmar'], ['vessa brandmar','vessa-brandmar'],
  ['rostan lute','rostan-lute'], ['little pell','little-pell'], ['pequeño pell','little-pell'],
  ['iris','iris-reckoners-hall'], ["iris of the reckoners' hall",'iris-reckoners-hall'],
  ['the spoon-boys','spoon-boys'], ['spoon-boys','spoon-boys'], ['spoon boys','spoon-boys'],
  ['los muchachos de la cuchara','spoon-boys'], ['las cucharas','spoon-boys'],
]);
const stormAtlasFallbacks = new Map([
  ['rovan ashkar', 'rovan-ashkar'], ['renna quill', 'renna-quill'],
  ['elara', 'elara'], ['tavi', 'tavi'], ['tavian', 'tavi'],
  ['nell', 'nell-merrow'], ['nell merrow', 'nell-merrow'], ['edrin', 'edrin'], ['old ed', 'edrin'],
  ['pip', 'pip'], ['captain ottilie brask', 'ottilie-brask'], ['capitana ottilie brask', 'ottilie-brask'],
  ['old harl', 'old-harl'], ['viejo harl', 'old-harl'],
  ['sergeant dace', 'sergeant-dace'], ['sargento dace', 'sergeant-dace'],
  ['tamsin reyle', 'tamsin-reyle'], ['orla dane', 'orla-dane'], ['sabine holt', 'sabine-holt'],
  ['mara venn', 'mara-venn'], ['capitana mara venn', 'mara-venn'], ['captain mara venn', 'mara-venn'],
  ['ser lucan pomfrey', 'ser-lucan-pomfrey'], ['greyhook goat', 'greyhook-goat'],
  ['cabra de greyhook', 'greyhook-goat'],
]);
function npcAtlasFallback(name, stormEdition) {
  const key = String(name || '').trim().toLocaleLowerCase('es');
  if (!stormEdition) return npcAtlasFallbacks.get(key) || '';
  return stormAtlasFallbacks.get(key.replace(/^(?:the|el|la)\s+/, '')) || '';
}

export async function mount(ctx, editing) {
  const {
    api, base, table, page, L, H, rich, makeLink, field, atlasPortrait = () => null, stormEdition,
    formStatus, submit, status, errorText, mentionEditor, mentions, findReferences, download,
  } = ctx;
  const isDm = table.role === 'dm' && !table.preview;
  const root = '#table/' + table.id;
  const previewSuffix = table.preview ? '?view=' + table.preview : '';
  const route = root + '/adventure';
  const endpoint = base(table.id) + '/adventure';
  if (editing && !isDm) throw Object.assign(Error(), {code: 'dm_only'});
  if (editing && table.archived) throw Object.assign(Error(), {code: 'campaign_archived'});
  let [state,sessionIndex] = await Promise.all([
    api(endpoint + (table.preview === 'player' ? '?view=player' : '')),
    editing ? null : api(base(table.id)+'/sessions?view=player').then(data=>data.sessions).catch(()=>null),
  ]);

  const labels = {
    sessions: L('Session recaps', 'Resúmenes por sesión'),
    npcs: L('NPCs', 'PNJ'),
    clues: L('Clues', 'Pistas'),
  };
  const additions = {
    sessions: L('Add a session recap', 'Añadir resumen de sesión'),
    npcs: L('Add an NPC', 'Añadir PNJ'),
    clues: L('Add a clue', 'Añadir pista'),
  };
  const updateLabel = () => {
    if (!state.adventure) return L('Awaiting publication', 'Pendiente de publicar');
    if (JSON.stringify(state.draft) !== JSON.stringify(state.adventure)) {
      return L('Draft changes awaiting publication', 'Cambios del borrador pendientes de publicar');
    }
    return L('Published in the journal', 'Publicada en la bitácora');
  };

  function calendarText(calendar) {
    const day = charterDay(calendar, L('en', 'es'));
    if (!day) return '';
    return `${day.weekday}, ${day.date} · Valtaire ${day.valtaire}` + (day.ciel ? ` · Ciel ${day.ciel}` : '');
  }
  function calendarLine(calendar) {
    const text = calendarText(calendar);
    return text ? `<p class="adventure-calendar"><span>${L('In the islands', 'En las islas')}</span> <strong>${H(text)}</strong></p>` : '';
  }
  function dateFields(prefix, date, label) {
    const months = charterMonths.map((name, i) => `<option value="${i + 1}" ${date?.month === i + 1 ? 'selected' : ''}>${H(name)}</option>`).join('')
      + `<option value="11" ${date?.month === 11 ? 'selected' : ''}>${L('Still Days', 'Días Quietos')}</option>`;
    return `<div class="character-basic-grid adventure-calendar-row">
      <label>${label} · ${L('day', 'día')}<input type="number" name="${prefix}day" min="1" max="36" step="1" value="${date?.day ?? ''}"></label>
      <label>${L('Month', 'Mes')}<select name="${prefix}month"><option value="">·</option>${months}</select></label>
      <label>${L('Year (EC)', 'Año (EC)')}<input type="number" name="${prefix}year" min="1" max="9999" step="1" value="${date?.year ?? ''}"></label>
    </div>`;
  }
  function calendarFields(calendar) {
    return `<fieldset class="adventure-editor-item" id="adventure-calendar">
      <legend>${L('Calendar and moons (optional)', 'Calendario y lunas (opcional)')}</legend>
      ${dateFields('cal_', calendar, L('The table’s day in the islands', 'El día de la mesa en las islas'))}
      ${dateFields('ciel_', calendar?.ciel_full, L('Ciel was last full on', 'Ciel estuvo llena por última vez el'))}
      <p class="campaign-fine">${L('Valtaire comes full on the 18th of every month. Ciel turns in 57 days, counted from the date above.', 'Valtaire se llena el 18 de cada mes. Ciel gira en 57 días, contados desde la fecha de arriba.')}</p>
      <div class="campaign-actions"><button type="button" class="text-link" data-calendar-step="1">+1 ${L('day', 'día')}</button>
      <button type="button" class="text-link" data-calendar-step="10">+10 ${L('days', 'días')}</button>
      <span class="campaign-fine" data-calendar-preview>${H(calendarText(calendar))}</span></div>
    </fieldset>`;
  }
  function readCalendar(box) {
    const read = prefix => {
      const values = ['year', 'month', 'day'].map(key => box.querySelector(`[name="${prefix}${key}"]`).value);
      return values.every(Boolean) ? {year: Number(values[0]), month: Number(values[1]), day: Number(values[2])} : null;
    };
    const date = read('cal_');
    return date ? {...date, ciel_full: read('ciel_')} : null;
  }

  function view() {
    const language = L('en', 'es');
    const adventure = localizedAdventure(state.adventure, language);
    const currentSession = adventure?.session ?? sessionIndex?.[0]?.number;
    const hasPublicStory = adventure || sessionIndex?.some(item=>item.published);
    const premise = adventure?.premise || table.description;
    const frame = ctx.stormEdition ? ' adventure-storm' : '';
    const sections = [
      ['recap', L('Recap', 'Resumen')], ['sessions', L('Sessions', 'Sesiones')],
      ['npcs', labels.npcs], ['clues', labels.clues],
    ];
    const hero = `<header class="adventure-hero${frame}">
      <div class="adventure-hero-copy">
        <h1>${H(adventure?.title || table.name)}</h1>
        ${premise ? `<p class="adventure-premise">${rich(premise)}</p>` : ''}
        ${adventure || currentSession ? `<p class="adventure-now"><span>${L('Current session', 'Sesión actual')}</span>
          <strong>${currentSession ?? L('To be confirmed', 'Por confirmar')}</strong></p>` : ''}
        ${calendarLine(adventure?.calendar, language)}
      </div>
    </header>`;
    const lastTime = adventure?.previously || adventure?.sessions?.[0]?.recap || '';
    const lastTimeBox = lastTime ? `<section class="adventure-last-time" aria-labelledby="adventure-last-time-title">
      <h2 id="adventure-last-time-title">${L('Last time…', 'La vez anterior…')}</h2>
      <p>${rich(lastTime)}</p>
      <button type="button" class="text-link" id="copy-last-time">${L('Copy for WhatsApp', 'Copiar para WhatsApp')}</button>
      <span id="last-time-status" class="campaign-fine" role="status"></span>
    </section>` : '';
    const clueOrder = clue => clueStatuses.indexOf(clue.status || 'open');
    const statusLabel = {open: L('Open', 'Abierta'), solved: L('Solved', 'Resuelta'), dropped: L('Dropped', 'Descartada')};
    const actions = `<div class="adventure-actions">
      ${isDm && !table.archived ? `<a class="button" href="${route}/edit">${state.draft
        ? L('Edit adventure', 'Editar aventura') : L('Create or import adventure', 'Crear o cargar aventura')}</a>
        <a class="text-link" href="${route}?view=player">${L('Preview journal', 'Vista previa de la bitácora')}</a>` : ''}
      <button type="button" class="text-link" id="copy-adventure-link">${hasPublicStory&&table.readers!=='table'?L('Copy public link','Copiar enlace público'):L('Copy campaign link','Copiar enlace de campaña')}</button>
      ${isDm && adventure && JSON.stringify(state.draft) !== JSON.stringify(adventure)
        ? `<span class="campaign-fine">${H(updateLabel())}</span>` : ''}
      <input type="text" id="adventure-link" aria-label="${L('Campaign link', 'Enlace de campaña')}" readonly hidden>
      <span id="adventure-link-status" class="campaign-fine" role="status"></span>
    </div>`;
    const section = (id, heading, content) => `<section class="adventure-section" id="adventure-reading-${id}" tabindex="-1">
      <h2>${heading}</h2>${content}
    </section>`;
    const pending = message => `<p class="adventure-empty-state">${message}</p>`;
    const sessionsLink = `<a class="text-link adventure-session-index-link" href="${root}/sessions${previewSuffix}">${L('Open the session journal','Abrir la bitácora de sesiones')}</a>`;
    const latestSessions = sessionIndex?.slice(0,4).map(item=>`<a class="adventure-session-brief" href="${root}/sessions/${item.number}${previewSuffix}">
      <span>${L('Session','Sesión')} ${item.number}</span>
      <strong>${H(item.title || (item.published ? L('Read recap','Leer resumen') : L('Revelations open','Revelaciones abiertas')))}</strong>
    </a>`).join('');
    const recapList = adventure?.sessions || [];
    const sessionSection = section('sessions', labels.sessions,
      (latestSessions || (recapList.length ? recapList.map((session,index)=>`<details class="adventure-session" ${index===0?'open':''}>
        <summary><span>${L('Session','Sesión')} ${session.number}</span>${session.title?`<strong>${H(session.title)}</strong>`:''}</summary>
        <p>${rich(session.recap)}</p></details>`).join('') :
        pending(L('Session logs will appear here as the DM publishes them.','Aquí aparecerán los resúmenes cuando el DM los publique.'))))
      + sessionsLink);
    const npcCards = adventure?.npcs.map(npc => {
      const destination = publicAtlasEntry(npc.atlas_url);
      const entryId = npc.entry_id || npcAtlasFallback(npc.name, stormEdition);
      const name = destination
        ? `<a class="wiki-link" href="${H(destination)}" target="_blank" rel="noopener noreferrer">${H(npc.name)} ↗</a>`
        : entryId ? makeLink(entryId, npc.name) : H(npc.name);
      const imageId = destination ? destination.slice(destination.lastIndexOf('/') + 1) : entryId;
      const art = atlasPortrait(imageId, Boolean(destination));
      const src = art?.thumb || art?.src;
      const glyph = npc.name.trim().split(/\s+/).slice(0, 2).map(word => word[0]).join('');
      return `<article class="adventure-record adventure-npc">
        ${src ? `<img class="adventure-npc-portrait" src="${H(src)}" alt="" width="64" height="76" loading="lazy" decoding="async">`
          : `<span class="adventure-npc-mark" aria-hidden="true">${H(glyph)}</span>`}
        <div><h3>${name}</h3>${npc.notes ? `<p>${rich(npc.notes)}</p>` : ''}</div>
      </article>`;
    }).join('');
    const body = adventure
      ? `<nav class="adventure-jumps" aria-label="${L('Adventure sections', 'Secciones de la aventura')}">
          ${sections.map(([id, label]) => `<button type="button" data-adventure-jump="${id}">${label}</button>`).join('')}
        </nav>
        <div class="adventure-reading">
          <div class="adventure-journey">
            ${section('recap', L('The story so far', 'Lo que ha pasado'),
              adventure.recap ? `<p>${rich(adventure.recap)}</p>` :
                pending(L('The recap of played sessions is pending.', 'El resumen de lo jugado está pendiente.')))}
            ${sessionSection}
          </div>
          <div class="adventure-resources">
            ${section('npcs', labels.npcs, npcCards || pending(L('No NPCs published yet.', 'Todavía no hay PNJ publicados.')))}
            ${section('clues', labels.clues, adventure.clues.length
              ? [...adventure.clues].sort((a, b) => clueOrder(a) - clueOrder(b)).map(clue => `<article class="adventure-record adventure-clue adventure-clue-${clue.status || 'open'}">
                  <h3>${H(clue.title)} <span class="adventure-clue-status">${statusLabel[clue.status || 'open']}</span></h3><p>${rich(clue.text)}</p>
                </article>`).join('')
              : pending(L('No clues published yet.', 'Todavía no hay pistas publicadas.')))}
          </div>
        </div>`
      : latestSessions ? sessionSection :
        `<div class="campaign-empty"><p>${L('The adventure is awaiting publication by the DM.', 'La aventura está pendiente de publicación por el DM.')}</p>
          ${sessionsLink}</div>`;
    page(adventure?.title || table.name, '', hero + actions + lastTimeBox + body, 'adventure', true);
    const copyLast = document.getElementById('copy-last-time');
    if (copyLast) copyLast.onclick = async () => {
      const plain = value => value.replace(/\[\[(?:entry:)?([^|\]]+)(?:\|([^\]]+))?\]\]/g, (_, id, label) => label || id);
      const heading = '*' + (adventure.title || table.name) + '*' + (currentSession ? ' · ' + L('Session', 'Sesión') + ' ' + currentSession : '');
      const message = heading + '\n\n' + L('Last time: ', 'La vez anterior: ') + plain(lastTime) + '\n\n' + location.origin + location.pathname + route;
      const notice = document.getElementById('last-time-status');
      try { await navigator.clipboard.writeText(message); status(notice, L('Copied. Paste it in the group.', 'Copiado. Pégalo en el grupo.')); }
      catch { window.open('https://wa.me/?text=' + encodeURIComponent(message), '_blank', 'noopener'); }
    };

    document.querySelectorAll('[data-adventure-jump]').forEach(button => {
      button.onclick = () => {
        const destination = document.getElementById('adventure-reading-' + button.dataset.adventureJump);
        destination.focus({preventScroll: true});
        destination.scrollIntoView({block: 'start'});
      };
    });
    const copy = document.getElementById('copy-adventure-link');
    copy.onclick = async () => {
      const url = location.origin + location.pathname + route;
      const notice = document.getElementById('adventure-link-status');
      try {
        await navigator.clipboard.writeText(url);
        status(notice, L('Campaign link copied.', 'Enlace de campaña copiado.'));
      } catch {
        const input = document.getElementById('adventure-link');
        if (!input) return;
        input.hidden = false;
        input.value = url;
        input.select();
      }
    };
  }

  function editor(adventure, notice = '') {
    const npcNames = new Map(findReferences('', 'npc').map(entry => [entry.id, entry.title]));
    function npcOptions(selected) {
      const options = [...npcNames].map(([id, name]) =>
        `<option value="${H(id)}" ${id === selected ? 'selected' : ''}>${H(name)}</option>`).join('');
      const existing = selected && !npcNames.has(selected)
        ? `<option value="${H(selected)}" selected>${H(selected)}</option>` : '';
      return `<option value="">${L('None', 'Ninguna')}</option>${existing}${options}`;
    }
    function row(kind, item = {}) {
      let fields;
      if (kind === 'sessions') {
        fields = `<div class="character-basic-grid">
          ${field('number', L('Session number', 'Número de sesión'), item.number ?? '', 'number', numberAttrs)}
          ${field('title', L('Title (optional)', 'Título (opcional)'), item.title, 'text', titleAttrs)}
        </div>${mentionEditor('recap', item.recap, limits.detail, L('Session recap', 'Resumen de la sesión'), 4)}`;
      } else if (kind === 'npcs') {
        fields = `<div class="character-basic-grid">
          ${field('name', L('Name', 'Nombre'), item.name, 'text', requiredTitle)}
          <label>${L('Atlas entry (optional)', 'Ficha del Atlas (opcional)')}<select name="entry_id">${npcOptions(item.entry_id)}</select></label>
        </div>
        ${field('atlas_url', L('Public Atlas link (optional)', 'Enlace del Atlas público (opcional)'), item.atlas_url, 'url', 'maxlength="300"')}
        ${mentionEditor('notes', item.notes, limits.detail, L('What the table knows', 'Lo que sabe la mesa'), 3)}`;
      } else {
        fields = field('title', L('Clue title', 'Título de la pista'), item.title, 'text', requiredTitle)
          + mentionEditor('text', item.text, limits.detail, L('Clue', 'Pista'), 3)
          + `<label>${L('Status', 'Estado')}<select name="status">${clueStatuses.map(value => `<option value="${value}" ${(item.status || 'open') === value ? 'selected' : ''}>${{open: L('Open', 'Abierta'), solved: L('Solved', 'Resuelta'), dropped: L('Dropped', 'Descartada')}[value]}</option>`).join('')}</select></label>`;
      }
      return `<fieldset class="adventure-editor-item" data-adventure-row="${kind}">${fields}
        <button type="button" class="text-link" data-remove-row>${L('Remove this item', 'Quitar esta entrada')}</button>
      </fieldset>`;
    }

    page(L('Edit adventure', 'Editar aventura'),
      L('Save a draft until the session, recap and clues are ready for the table.',
        'Guarda un borrador hasta que la sesión, el resumen y las pistas estén listos para la mesa.'), `
      <div class="adventure-actions">
        <span class="visibility-badge" id="adventure-publish-state">${H(updateLabel())}</span>
      </div>
      ${notice ? `<p class="campaign-status" role="status">${H(notice)}</p>` : ''}
      <details class="campaign-panel adventure-import"><summary>${L('Import adventure', 'Cargar aventura')}</summary>
        <p class="campaign-fine">${L('Load an adventure JSON from Flare or a TXT/Markdown file for the recap.',
          'Carga el JSON de aventura de Flare o un archivo TXT/Markdown para el resumen.')}</p>
        <label>${L('Adventure file', 'Archivo de la aventura')}<input id="adventure-import" type="file" accept=".json,.md,.txt"></label>
        <div class="campaign-actions">
          <button type="button" class="text-link" id="adventure-template">${L('Download JSON for Flare', 'Descargar JSON para Flare')}</button>
          <a class="text-link" href="${root}/guide">${L('Open private guide (PDF)', 'Abrir guía privada (PDF)')} ↗</a>
        </div>
        <p id="adventure-import-status" class="campaign-status" role="status"></p>
      </details>
      <form class="campaign-panel adventure-editor" id="adventure-editor">
        <div class="character-basic-grid" id="adventure-basics">
          ${field('title', L('Adventure title', 'Título de la aventura'), adventure.title, 'text', requiredTitle)}
          ${field('session', L('Current session (optional)', 'Sesión actual (opcional)'), adventure.session ?? '', 'number', `min="1" max="${limits.session}" step="1"`)}
        </div>
        <div id="adventure-premise">${mentionEditor('premise', adventure.premise, limits.premise, L('Campaign premise', 'Premisa de la campaña'), 3)}</div>
        <div id="adventure-recap">${mentionEditor('recap', adventure.recap, limits.recap, L('The story so far', 'Lo que ha pasado'), 6)}</div>
        <div id="adventure-previously">${mentionEditor('previously', adventure.previously ?? '', limits.previously, L('Last time (a short read-aloud; empty uses the latest session recap)', 'La vez anterior (para leer en voz alta; si queda vacío, se usa el resumen de la última sesión)'), 3)}</div>
        ${calendarFields(adventure.calendar)}
        <fieldset class="adventure-editor-item" id="adventure-language">
          <label>${L('Language of this text', 'Idioma de este texto')}<select name="language">
            <option value="en" ${(adventure.language || 'en') === 'en' ? 'selected' : ''}>English</option>
            <option value="es" ${adventure.language === 'es' ? 'selected' : ''}>Español</option></select></label>
          ${adventure.translation ? `<p class="campaign-fine">${L('This adventure also carries a version in the other language (from Flare), shown to readers who use that language.', 'Esta aventura trae también una versión en el otro idioma (de Flare), que ven quienes leen en ese idioma.')}</p>
          <label class="campaign-check-small"><input type="checkbox" name="drop_translation"> ${L('Remove that version', 'Quitar esa versión')}</label>` : ''}
        </fieldset>
        ${rowKinds.map(kind => `<section class="adventure-editor-section">
          <h2>${labels[kind]}</h2>
          <div data-adventure-items="${kind}">${adventure[kind].map(item => row(kind, item)).join('')}</div>
          <button type="button" class="text-link" data-add-row="${kind}">+ ${additions[kind]}</button>
        </section>`).join('')}
        ${formStatus()}
        <div class="campaign-actions">
          <button type="submit" class="button" value="draft">${L('Save draft', 'Guardar borrador')}</button>
          <button type="submit" class="button" value="publish">${table.readers === 'table' ? L('Publish for the table', 'Publicar para la mesa') : L('Publish in the public journal', 'Publicar en la bitácora pública')}</button>
          <a class="text-link" href="${route}">${L('View adventure', 'Ver aventura')} →</a>
        </div>
      </form>`, 'adventure/edit');

    const form = document.getElementById('adventure-editor');
    const formNotice = form.querySelector('[data-form-status]');
    const upload = document.getElementById('adventure-import');
    const importNotice = document.getElementById('adventure-import-status');
    mentions(form);

    const input = (root, name) => root.querySelector(`[name="${name}"]`).value;
    const rows = (kind, read) => [...form.querySelectorAll(`[data-adventure-row="${kind}"]`)].map(read);
    function collect() {
      const basics = form.querySelector('#adventure-basics');
      return {
        ...blankAdventure(input(basics, 'title')),
        session: input(basics, 'session') ? Number(input(basics, 'session')) : null,
        premise: input(form.querySelector('#adventure-premise'), 'premise'),
        recap: input(form.querySelector('#adventure-recap'), 'recap'),
        sessions: rows('sessions', item => ({
          number: Number(input(item, 'number')), title: input(item, 'title'), recap: input(item, 'recap'),
        })),
        npcs: rows('npcs', item => ({
          name: input(item, 'name'), notes: input(item, 'notes'), entry_id: input(item, 'entry_id'), atlas_url: input(item, 'atlas_url'),
        })),
        clues: rows('clues', item => ({title: input(item, 'title'), text: input(item, 'text'), status: input(item, 'status')})),
        previously: input(form.querySelector('#adventure-previously'), 'previously'),
        calendar: readCalendar(form.querySelector('#adventure-calendar')),
        language: input(form.querySelector('#adventure-language'), 'language'),
        translation: form.querySelector('[name="drop_translation"]')?.checked ? null : adventure.translation ?? null,
      };
    }
    form.querySelectorAll('[data-calendar-step]').forEach(button => button.onclick = () => {
      const box = form.querySelector('#adventure-calendar');
      const current = readCalendar(box);
      if (!current) return;
      const next = fromCharterIndex(charterIndex(current) + Number(button.dataset.calendarStep));
      for (const key of ['year', 'month', 'day']) box.querySelector(`[name="cal_${key}"]`).value = next[key];
      box.querySelector('[data-calendar-preview]').textContent = calendarText(readCalendar(box));
    });
    form.addEventListener('click', event => {
      const remove = event.target.closest('[data-remove-row]');
      if (remove) {
        const item = remove.closest('[data-adventure-row]');
        const add = form.querySelector(`[data-add-row="${item.dataset.adventureRow}"]`);
        item.remove();
        add.focus();
        return;
      }
      const add = event.target.closest('[data-add-row]');
      if (!add) return;
      const kind = add.dataset.addRow;
      const container = form.querySelector(`[data-adventure-items="${kind}"]`);
      if (container.children.length >= limits.rows) {
        status(formNotice, L('This section reached its entry limit.', 'Esta sección llegó a su límite de entradas.'), true);
        return;
      }
      container.insertAdjacentHTML('beforeend', row(kind));
      const item = container.lastElementChild;
      mentions(item);
      item.querySelector('input').focus();
    });
    form.addEventListener('change', event => {
      if (!event.target.matches('select[name="entry_id"]')) return;
      const field = event.target.closest('fieldset').querySelector('input[name="name"]');
      if (!field.value.trim()) field.value = npcNames.get(event.target.value) || '';
    });
    form.onsubmit = event => {
      event.preventDefault();
      const publish = event.submitter?.value === 'publish';
      submit(form, async () => {
        const adventure = normalizeAdventure(collect());
        state = await api(endpoint, 'PATCH', {adventure, revision: state.revision, publish});
        document.getElementById('adventure-publish-state').textContent = updateLabel();
        status(formNotice, publish ? L('Adventure published for your players.', 'Aventura publicada para tus jugadores.')
          : L('Draft saved.', 'Borrador guardado.'));
      });
    };
    document.getElementById('adventure-template').onclick = () =>
      download(ctx.stormEdition ? 'year-of-the-storm.json' : 'kalvatar-adventure.json', {
        ...(state.adventure || blankAdventure(table.name)),
        example_items: {
          sessions: {number: 1, title: '', recap: ''},
          npcs: {name: '', notes: '', entry_id: '', atlas_url: ''},
          clues: {title: '', text: ''},
        },
      });

    upload.onchange = async () => {
      const file = upload.files[0];
      if (!file) return;
      upload.disabled = true;
      try {
        if (file.size > limits.document * 4) throw Object.assign(Error(), {code: 'adventure_too_large'});
        const text = await file.text();
        if (!form.isConnected) return;
        const imported = importAdventureText(text, collect(), file.type === 'application/json' || /\.json$/i.test(file.name));
        editor(imported, L('File loaded. Review the draft before publishing.', 'Archivo cargado. Revisa el borrador antes de publicar.'));
      } catch (error) {
        status(importNotice, errorText(error.code ? error : {code: 'invalid_adventure'}), true);
      } finally {
        upload.disabled = false;
        upload.value = '';
      }
    };
  }

  if (editing) editor(state.draft || blankAdventure(table.name));
  else view();
}
