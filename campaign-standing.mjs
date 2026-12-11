import { factions, standingRanks } from './faction-standing-data.mjs?v=1';

export async function mount({ target, endpoint, company, editable, api, L, H, date, status, errorText, makeLink, name }) {
  const label = L('Faction standing', 'Reputación con facciones');
  const rank = (faction, level) => {
    if (level < 0) return L('Enmity', 'Enemistad') + ' ' + level;
    if (!level) return L('Neutral', 'Neutral');
    return standingRanks(faction, company, L('en', 'es'))[level - 1];
  };
  const factionsByName = [...factions].sort((a, b) => name(a).localeCompare(name(b), L('en', 'es')));
  target.innerHTML = `<h2>${label}</h2><p class="campaign-fine">${makeLink('faction-standing', L('Standing in the Atlas', 'La reputación en el Atlas'))}</p>
    <p class="campaign-status" data-standing-load role="status">${L('Loading standing…','Cargando reputación…')}</p>
    <dl class="standing-ranks" hidden></dl>
    ${editable ? `<details data-standing-editor class="no-print" hidden>
      <summary>${L('Record a change', 'Registrar un cambio')}</summary>
      <form class="standing-form">
        <div class="character-basic-grid">
          <label>${L('Faction', 'Facción')}<select name="faction_id">${factionsByName.map(id => `<option value="${id}">${H(name(id))}</option>`).join('')}</select></label>
          <label>${L('New standing', 'Nueva reputación')}<select name="level"></select></label>
        </div>
        <label>${L('Reason visible to the table', 'Motivo visible para la mesa')}
          <textarea name="reason" rows="2" maxlength="500" required></textarea>
        </label>
        <p class="campaign-status" data-standing-status role="status"></p>
        <button class="button" type="submit">${L('Save standing', 'Guardar reputación')}</button>
      </form>
    </details>` : ''}
    <details class="standing-history no-print" hidden>
      <summary>${L('Change history', 'Historial de cambios')}</summary>
      <ol data-standing-events></ol>
      <button class="text-link" type="button" data-standing-more hidden>${L('Load earlier changes','Cargar cambios anteriores')}</button>
    </details>`;

  const currentList = target.querySelector('.standing-ranks');
  const editor = target.querySelector('[data-standing-editor]');
  const history = target.querySelector('.standing-history');
  const list = target.querySelector('[data-standing-events]');
  const more = target.querySelector('[data-standing-more]');
  const loading = target.querySelector('[data-standing-load]');
  const form = editor?.querySelector('form');
  const factionSelect = form?.elements.faction_id;
  const levelSelect = form?.elements.level;
  const notice = form?.querySelector('[data-standing-status]');
  let current = new Map();
  let cursor = null;

  function selectLevels() {
    const faction = factionSelect.value;
    const level = current.get(faction)?.level ?? 0;
    const count = standingRanks(faction, company, L('en', 'es')).length;
    levelSelect.innerHTML = Array.from({length: count + 4}, (_, i) => {
      const value = i - 3;
      return `<option value="${value}" ${value === level ? 'selected' : ''}>${H(rank(faction, value))}</option>`;
    }).join('');
  }

  function drawCurrent(rows) {
    current = new Map(rows.map(row => [row.faction_id, row]));
    const visible = factionsByName.filter(id => current.has(id));
    currentList.hidden = !visible.length;
    currentList.innerHTML = visible.map(id => `<div><dt>${makeLink(id, name(id))}</dt>
      <dd>${H(rank(id, current.get(id).level))}</dd></div>`).join('');
    status(loading, visible.length ? '' : L('No standing recorded yet.', 'Aún no hay reputación registrada.'));
    if (form) selectLevels();
  }

  function drawHistory(result, append = false) {
    if (!append) list.replaceChildren();
    list.insertAdjacentHTML('beforeend', result.events.map(event => `<li>
      <strong>${H(name(event.faction_id))}</strong>
      <p>${H(rank(event.faction_id, event.previous_level))} → ${H(rank(event.faction_id, event.level))}</p>
      <p>${H(event.reason)}</p><time datetime="${H(event.created_at)}">${H(date(event.created_at))}</time>
    </li>`).join(''));
    cursor = result.next_before;
    more.hidden = !cursor;
    history.hidden = !list.children.length;
  }

  async function load() {
    const result = await api(endpoint);
    if (!target.isConnected) return;
    drawCurrent(result.current);
    drawHistory(result);
  }

  try {
    await load();
  } catch (error) {
    if (target.isConnected) status(loading, errorText(error), true);
    return;
  }

  more.onclick = async () => {
    more.disabled = true;
    try {
      const page = await api(endpoint + '?before=' + cursor);
      if (target.isConnected) drawHistory(page, true);
    } catch (error) {
      if (target.isConnected) status(loading, errorText(error), true);
    } finally {
      more.disabled = false;
    }
  };
  if (!form) return;
  editor.hidden = false;
  factionSelect.onchange = selectLevels;
  form.onsubmit = async event => {
    event.preventDefault();
    const values = new FormData(form);
    const faction = values.get('faction_id');
    const button = form.querySelector('button[type="submit"]');
    button.disabled = true;
    try {
      await api(endpoint, 'POST', {
        faction_id: faction,
        level: Number(values.get('level')),
        reason: values.get('reason'),
        expected_id: current.get(faction)?.id ?? 0,
      });
      form.elements.reason.value = '';
      await load();
      if (target.isConnected) status(notice, L('Standing saved.', 'Reputación guardada.'));
    } catch (error) {
      if (error.code === 'standing_conflict') {
        const selectedLevel = levelSelect.value;
        try {
          await load();
          if (factionSelect.value === faction) levelSelect.value = selectedLevel;
        } catch {}
      }
      if (target.isConnected) status(notice, errorText(error), true);
    } finally {
      button.disabled = false;
    }
  };
}
