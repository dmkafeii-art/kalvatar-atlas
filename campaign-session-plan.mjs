import {normalizeSessionPlan, sessionLimits} from './campaign-session-data.mjs?v=3';
import {parseSessionMarkdown, sessionGuideLimit} from './campaign-session-markdown.mjs?v=1';

export function mountSessionPlan(root, {L,H,status,errorText,editable,active,getPlan,save}) {
  root.innerHTML = `<article class="campaign-panel session-plan">
    <div class="session-panel-heading">
      <h2 data-plan-title></h2>
      ${editable ? `<button class="text-link" type="button" data-plan-edit>${L('Edit plan','Editar plan')}</button>` : ''}
    </div>
    <div data-plan-body></div>
    <p class="campaign-status" data-plan-status role="status"></p>
  </article>`;
  const title = root.querySelector('[data-plan-title]');
  const body = root.querySelector('[data-plan-body]');
  const edit = root.querySelector('[data-plan-edit]');
  const notice = root.querySelector('[data-plan-status]');
  const defaultTitle = L('Session plan','Plan de sesión');
  let editing = false;
  let saving = false;
  const pending = new Map();

  function updateProgress(steps) {
    const progress = body.querySelector('progress');
    if (!progress) return;
    const done = steps.filter(step => step.done).length;
    progress.value = done;
    body.querySelector('[data-plan-count]').textContent = L(
      `${done} of ${steps.length} checked`, `${done} de ${steps.length} marcados`,
    );
  }

  function render() {
    if (editing) return;
    const plan = normalizeSessionPlan(getPlan());
    title.textContent = plan.title || defaultTitle;
    body.innerHTML = `
      ${plan.intro ? `<p class="session-plan-text">${H(plan.intro)}</p>` : ''}
      ${plan.steps.length ? `<div class="session-plan-progress">
        <span id="session-plan-count" data-plan-count></span>
        <progress max="${plan.steps.length}" aria-labelledby="session-plan-count"></progress>
      </div>
      <ol class="session-plan-checklist">
        ${plan.steps.map((step,index) => `<li>
          <label><input type="checkbox" data-plan-step="${index}" ${step.done ? 'checked' : ''} ${editable ? '' : 'disabled'}>
            <strong>${H(step.title)}</strong>
          </label>
          ${step.text ? `<details><summary>${L('Scene notes','Notas de la escena')}</summary>
            <p class="session-plan-text">${H(step.text)}</p></details>` : ''}
        </li>`).join('')}
      </ol>` : `<p class="session-muted">${L('Add scenes, decisions or clues you want to track.','Añade las escenas, decisiones o pistas que quieras marcar.')}</p>`}`;
    updateProgress(plan.steps);
  }

  async function commit(plan, message) {
    saving = true;
    status(notice,L('Saving…','Guardando…'));
    try {
      await save(plan);
      if (active()) status(notice,message);
      return true;
    } catch (error) {
      if (active()) status(notice,errorText(error),true);
      return false;
    } finally {
      saving = false;
    }
  }

  if (editable) {
    body.addEventListener('change',async event => {
      const box = event.target.closest('[data-plan-step]');
      if (!box) return;
      pending.set(Number(box.dataset.planStep),box.checked);
      if (saving) return;
      while (pending.size && active()) {
        const plan = normalizeSessionPlan(getPlan());
        for (const [index,done] of pending) plan.steps[index].done = done;
        pending.clear();
        const written = await commit(plan,L('Progress saved.','Avance guardado.'));
        if (!written) pending.clear();
      }
      if (!active()) return;
      const {steps} = normalizeSessionPlan(getPlan());
      body.querySelectorAll('[data-plan-step]').forEach(input => {
        input.checked = steps[Number(input.dataset.planStep)].done;
      });
      updateProgress(steps);
    });

    edit.onclick = () => {
      if (saving || editing) return;
      editing = true;
      edit.hidden = true;
      const plan = normalizeSessionPlan(getPlan());
      body.innerHTML = `<form>
        <label>${L('Private title','Título privado')}
          <input name="title" maxlength="${sessionLimits.title}" value="${H(plan.title)}">
        </label>
        <label>${L('Overview','Panorama')}
          <textarea name="intro" maxlength="${sessionLimits.notes}" rows="4">${H(plan.intro)}</textarea>
        </label>
        <div data-plan-fields></div>
        <div class="campaign-actions">
          <button type="button" class="text-link" data-plan-add>${L('Add step','Añadir paso')}</button>
          <button type="button" class="text-link" data-plan-cancel>${L('Cancel','Cancelar')}</button>
          <button type="submit" class="button">${L('Save plan','Guardar plan')}</button>
        </div>
      </form>`;
      const form = body.querySelector('form');
      const list = body.querySelector('[data-plan-fields]');
      const add = body.querySelector('[data-plan-add]');
      const submit = form.querySelector('[type="submit"]');
      const updateAdd = () => { add.disabled = list.children.length >= sessionLimits.steps; };
      function addStep(step = {title:'',text:'',done:false}) {
        const row = document.createElement('fieldset');
        row.dataset.done = step.done;
        row.innerHTML = `<legend>${L('Checklist step','Paso del checklist')}</legend>
          <label>${L('Step title','Título del paso')}
            <input data-step-title required maxlength="${sessionLimits.title}" value="${H(step.title)}">
          </label>
          <label>${L('Scene notes','Notas de la escena')}
            <textarea data-step-text maxlength="${sessionLimits.detail}" rows="3">${H(step.text)}</textarea>
          </label>
          <button type="button" class="text-link">${L('Remove step','Quitar paso')}</button>`;
        row.querySelector('button').onclick = () => {
          if (saving) return;
          row.remove();
          updateAdd();
          add.focus();
        };
        list.append(row);
        updateAdd();
        return row;
      }
      function closeEditor() {
        editing = false;
        edit.hidden = false;
        render();
        edit.focus();
      }
      plan.steps.forEach(addStep);
      add.onclick = () => { if (!saving) addStep().querySelector('input').focus(); };
      body.querySelector('[data-plan-cancel]').onclick = () => { if (!saving) closeEditor(); };
      form.onsubmit = async event => {
        event.preventDefault();
        if (saving) return;
        submit.disabled = true;
        const plan = {
          ...Object.fromEntries(new FormData(form)),
          steps:[...list.children].map(row => ({
            title:row.querySelector('[data-step-title]').value,
            text:row.querySelector('[data-step-text]').value,
            done:row.dataset.done === 'true',
          })),
        };
        const written = await commit(plan,L('Plan saved.','Plan guardado.'));
        if (!active()) return;
        submit.disabled = false;
        if (written) closeEditor();
      };
      form.elements.namedItem('title').focus();
    };
  }

  render();
  return render;
}

export function mountSessionMarkdown(root, {L,H,status,errorText,active,sessions,save,refresh}) {
  root.innerHTML = `<details class="campaign-panel session-import">
    <summary>${L('Import sessions from Markdown','Importar sesiones desde Markdown')}</summary>
    <p>${L('Choose a guide with numbered Session headings. Its sections become private checklist steps.',
      'Elige una guía con encabezados de sesión numerados. Sus secciones se convierten en pasos del checklist privado.')}</p>
    <label>${L('Guide (.md)','Guía (.md)')}
      <input type="file" accept=".md,.markdown,text/markdown" data-guide-file>
    </label>
    <div data-guide-preview hidden></div>
    <p class="campaign-status" data-guide-status role="status"></p>
  </details>`;
  const picker = root.querySelector('[data-guide-file]');
  const preview = root.querySelector('[data-guide-preview]');
  const notice = root.querySelector('[data-guide-status]');
  const known = new Map(sessions.map(item => [item.number,item]));
  let read = 0;

  picker.onchange = async () => {
    const file = picker.files[0];
    if (!file) return;
    const ticket = ++read;
    picker.value = '';
    preview.hidden = true;
    status(notice,'');
    try {
      if (file.size > sessionGuideLimit) throw Object.assign(Error(),{code:'session_too_large'});
      const packages = parseSessionMarkdown(await file.text());
      if (!active() || ticket !== read) return;
      if (!packages.length) throw Object.assign(Error(),{code:'invalid_session_guide'});
      preview.innerHTML = `
        <div class="campaign-actions">
          <button type="button" class="text-link" data-guide-select></button>
          <button type="button" class="button" data-guide-save>${L('Import selected plans','Importar planes seleccionados')}</button>
        </div>
        <ul class="session-guide-list">
          ${packages.map(({number,plan},index) => {
            const planned = known.get(number)?.planned;
            return `<li>
              <label><input type="checkbox" data-guide-session="${index}" ${planned ? 'disabled' : 'checked'}>
                <strong>${L('Session','Sesión')} ${number}</strong> ${H(plan.title)}
              </label>
              <small>${planned ? L('Plan already saved','Plan ya guardado') : L(`${plan.steps.length} steps`,`${plan.steps.length} pasos`)}</small>
            </li>`;
          }).join('')}
        </ul>`;
      preview.hidden = false;
      const checks = [...preview.querySelectorAll('[data-guide-session]')];
      const toggle = preview.querySelector('[data-guide-select]');
      const submit = preview.querySelector('[data-guide-save]');
      const available = () => checks.filter(box => !box.disabled);
      function updateSelection() {
        const open = available();
        toggle.textContent = open.some(box => box.checked) ? L('Clear selection','Limpiar selección') : L('Select all','Seleccionar todo');
        toggle.disabled = !open.length;
        submit.disabled = !open.some(box => box.checked);
      }
      toggle.onclick = () => {
        const open = available();
        const select = !open.some(box => box.checked);
        open.forEach(box => { box.checked = select; });
        updateSelection();
      };
      preview.onchange = updateSelection;
      updateSelection();

      submit.onclick = async () => {
        const selected = available().filter(box => box.checked);
        let saved = 0;
        let failed = 0;
        picker.disabled = submit.disabled = toggle.disabled = true;
        available().forEach(box => { box.disabled = true; });
        status(notice,L('Importing…','Importando…'));
        for (const box of selected) {
          if (!active()) return;
          const pkg = packages[Number(box.dataset.guideSession)];
          const result = box.closest('li').querySelector('small');
          try {
            const written = await save(pkg,known.get(pkg.number));
            if (written) saved++;
            known.set(pkg.number,{number:pkg.number,prepared:true,planned:true});
            result.textContent = written ? L('Plan saved','Plan guardado') : L('Plan already saved','Plan ya guardado');
            box.checked = false;
          } catch (error) {
            failed++;
            result.textContent = errorText(error);
          }
        }
        if (!active()) return;
        try {
          if (saved) await refresh();
          status(notice,L(`${saved} plans imported · ${failed} failed`,`${saved} planes importados · ${failed} fallaron`),Boolean(failed));
        } catch (error) {
          status(notice,errorText(error),true);
        } finally {
          if (active()) {
            picker.disabled = false;
            checks.forEach(box => { box.disabled = Boolean(known.get(packages[Number(box.dataset.guideSession)].number)?.planned); });
            updateSelection();
          }
        }
      };
    } catch (error) {
      if (active() && ticket === read) status(notice,errorText(error),true);
    }
  };
}
