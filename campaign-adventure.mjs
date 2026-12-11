import {adventureLimits as limits, blankAdventure, importAdventureText, normalizeAdventure, publicAtlasEntry} from './campaign-adventure-data.mjs?v=2';

const rowKinds = ['sessions', 'npcs', 'clues'];
const numberAttrs = `min="1" max="${limits.session}" step="1" required`;
const titleAttrs = `maxlength="${limits.title}"`;
const requiredTitle = `${titleAttrs} required`;

export async function mount(ctx, editing, preview = false) {
  const {
    api, base, table, page, L, H, rich, makeLink, field,
    formStatus, submit, status, errorText, mentionEditor, mentions, findReferences, download,
  } = ctx;
  const isDm = table.role === 'dm' && !preview;
  const root = '#table/' + table.id;
  const publicSuffix = table.publicPreview ? '?view=public' : '';
  const route = root + '/adventure';
  const endpoint = base(table.id) + '/adventure';
  if (editing && !isDm) throw Object.assign(Error(), {code: 'dm_only'});
  if (editing && table.archived) throw Object.assign(Error(), {code: 'campaign_archived'});
  let [state,sessionIndex] = await Promise.all([
    api(endpoint + (preview ? '?view=player' : '')),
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

  function view() {
    const adventure = state.adventure;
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
      </div>
    </header>`;
    const actions = `<div class="adventure-actions">
      ${isDm && !table.archived ? `<a class="button" href="${route}/edit">${state.draft
        ? L('Edit adventure', 'Editar aventura') : L('Create or import adventure', 'Crear o cargar aventura')}</a>
        <a class="text-link" href="${route}/player">${L('View as a player', 'Ver como jugador')}</a>
        ${hasPublicStory?`<a class="text-link" href="${route}?view=public">${L('View public journal','Ver lectura pública')}</a>`:''}` : ''}
      <button type="button" class="text-link" id="copy-adventure-link">${hasPublicStory?L('Copy public link','Copiar enlace público'):L('Copy campaign link','Copiar enlace de campaña')}</button>
      ${isDm && adventure && JSON.stringify(state.draft) !== JSON.stringify(adventure)
        ? `<span class="campaign-fine">${H(updateLabel())}</span>` : ''}
      <input type="text" id="adventure-link" aria-label="${L('Campaign link', 'Enlace de campaña')}" readonly hidden>
      <span id="adventure-link-status" class="campaign-fine" role="status"></span>
    </div>`;
    const section = (id, heading, content) => `<section class="adventure-section" id="adventure-reading-${id}" tabindex="-1">
      <h2>${heading}</h2>${content}
    </section>`;
    const pending = message => `<p class="adventure-empty-state">${message}</p>`;
    const sessionsLink = `<a class="text-link adventure-session-index-link" href="${root}/sessions${publicSuffix}">${L('Open the session journal','Abrir la bitácora de sesiones')}</a>`;
    const latestSessions = sessionIndex?.slice(0,4).map(item=>`<a class="adventure-session-brief" href="${root}/sessions/${item.number}${publicSuffix}">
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
      const name = destination
        ? `<a class="wiki-link" href="${H(destination)}" target="_blank" rel="noopener noreferrer">${H(npc.name)} ↗</a>`
        : npc.entry_id ? makeLink(npc.entry_id, npc.name) : H(npc.name);
      const glyph = npc.name.trim().split(/\s+/).slice(0, 2).map(word => word[0]).join('');
      return `<article class="adventure-record adventure-npc">
        <span class="adventure-npc-mark" aria-hidden="true">${H(glyph)}</span>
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
              ? adventure.clues.map(clue => `<article class="adventure-record adventure-clue">
                  <h3>${H(clue.title)}</h3><p>${rich(clue.text)}</p>
                </article>`).join('')
              : pending(L('No clues published yet.', 'Todavía no hay pistas publicadas.')))}
          </div>
        </div>`
      : latestSessions ? sessionSection :
        `<div class="campaign-empty"><p>${L('The adventure is awaiting publication by the DM.', 'La aventura está pendiente de publicación por el DM.')}</p>
          ${sessionsLink}</div>`;
    page(adventure?.title || table.name, '', hero + actions + body, 'adventure', true, {preview});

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
          + mentionEditor('text', item.text, limits.detail, L('Clue', 'Pista'), 3);
      }
      return `<fieldset class="adventure-editor-item" data-adventure-row="${kind}">${fields}
        <button type="button" class="text-link" data-remove-row>${L('Remove this item', 'Quitar esta entrada')}</button>
      </fieldset>`;
    }

    page(L('Edit adventure', 'Editar aventura'),
      L('Save a draft until the session, recap and clues are ready for the table.',
        'Guarda un borrador hasta que la sesión, el resumen y las pistas estén listos para la mesa.'), `
      <div class="adventure-actions">
        <a class="text-link" href="${route}/player">${L('View as a player', 'Ver como jugador')}</a>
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
        ${rowKinds.map(kind => `<section class="adventure-editor-section">
          <h2>${labels[kind]}</h2>
          <div data-adventure-items="${kind}">${adventure[kind].map(item => row(kind, item)).join('')}</div>
          <button type="button" class="text-link" data-add-row="${kind}">+ ${additions[kind]}</button>
        </section>`).join('')}
        ${formStatus()}
        <div class="campaign-actions">
          <button type="submit" class="button" value="draft">${L('Save draft', 'Guardar borrador')}</button>
          <button type="submit" class="button" value="publish">${L('Publish in the public journal', 'Publicar en la bitácora pública')}</button>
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
        clues: rows('clues', item => ({title: input(item, 'title'), text: input(item, 'text')})),
      };
    }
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
