/* Back up and restore everything the Atlas keeps in this browser: reading list, notes, characters,
 * library progress, theme, language and tool settings (every localStorage key that starts with
 * "kalvatar"). Other sites on dmkafeii-art.github.io share this storage, so only Atlas keys are read
 * or written. A backup is a JSON file the reader downloads; restoring writes its keys back and
 * reloads the page. Keys that are not in the backup are left alone.
 * The controls appear on the reading list page (#saved).
 */
window.AtlasBackup = (() => {
  'use strict';
  const PREFIX = 'kalvatar';
  const t = (en, es) => window.Pack2 ? window.Pack2.text(en, es) : en;
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  function collect() {
    const data = {};
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && k.startsWith(PREFIX)) data[k] = localStorage.getItem(k);
      }
    } catch { /* storage blocked: nothing to back up */ }
    return data;
  }
  function exportFile() {
    const data = collect();
    const blob = new Blob([JSON.stringify({ app: 'kalvatar-atlas', version: 1, saved: new Date().toISOString(), data }, null, 1)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'kalvatar-atlas-backup-' + new Date().toISOString().slice(0, 10) + '.json';
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    return Object.keys(data).length;
  }
  // Reads a backup file; returns {saved, data} or throws with a reader-facing message.
  async function readFile(file) {
    if (!file || file.size > 5e6) throw Error(t('That file is too large to be an Atlas backup.', 'Ese archivo es demasiado grande para ser una copia del Atlas.'));
    let obj;
    try { obj = JSON.parse(await file.text()); } catch { throw Error(t('That file is not an Atlas backup.', 'Ese archivo no es una copia del Atlas.')); }
    if (!obj || obj.app !== 'kalvatar-atlas' || obj.version !== 1 || typeof obj.data !== 'object' || Array.isArray(obj.data)) throw Error(t('That file is not an Atlas backup.', 'Ese archivo no es una copia del Atlas.'));
    const data = Object.fromEntries(Object.entries(obj.data).filter(([k, v]) => k.startsWith(PREFIX) && typeof v === 'string'));
    return { saved: obj.saved, data };
  }
  function restore(data) {
    let written = 0;
    for (const [k, v] of Object.entries(data)) { try { localStorage.setItem(k, v); written++; } catch { /* full or blocked */ } }
    return written;
  }

  const date = iso => { try { return new Date(iso).toLocaleDateString(window.Pack2?.language === 'es' ? 'es' : 'en', { day: 'numeric', month: 'long', year: 'numeric' }); } catch { return ''; } };
  function panel() {
    const box = document.createElement('div');
    box.className = 'atlas-backup';
    box.innerHTML = `<p>${esc(t('Your reading list, notes, characters and settings are kept in this browser only. Save a copy to keep them safe or to move them to another device.', 'Tu lista de lectura, tus notas, tus personajes y tus ajustes se guardan solo en este navegador. Guarda una copia para no perderlos o para pasarlos a otro dispositivo.'))}</p>
      <div class="atlas-backup-actions"><button type="button" class="button" data-backup-save>${esc(t('Save a copy', 'Guardar una copia'))}</button>
      <label class="button atlas-backup-restore">${esc(t('Restore a copy', 'Restaurar una copia'))}<input type="file" accept="application/json,.json" data-backup-file hidden></label></div>
      <p class="atlas-backup-status" role="status" aria-live="polite"></p>`;
    const status = box.querySelector('.atlas-backup-status');
    box.querySelector('[data-backup-save]').addEventListener('click', () => {
      const n = exportFile();
      status.textContent = t(`Saved a copy with ${n} item${n === 1 ? '' : 's'}.`, `Copia guardada con ${n} elemento${n === 1 ? '' : 's'}.`);
    });
    box.querySelector('[data-backup-file]').addEventListener('change', async event => {
      const file = event.target.files[0]; event.target.value = '';
      try {
        const { saved, data } = await readFile(file);
        const n = Object.keys(data).length;
        status.innerHTML = `${esc(t(`This copy from ${date(saved)} has ${n} item${n === 1 ? '' : 's'}. Restoring replaces the same items in this browser.`, `Esta copia del ${date(saved)} tiene ${n} elemento${n === 1 ? '' : 's'}. Restaurarla reemplaza esos mismos elementos en este navegador.`))}
          <button type="button" class="button" data-backup-confirm>${esc(t('Restore', 'Restaurar'))}</button> <button type="button" class="button" data-backup-cancel>${esc(t('Cancel', 'Cancelar'))}</button>`;
        status.querySelector('[data-backup-confirm]').onclick = () => { restore(data); location.reload(); };
        status.querySelector('[data-backup-cancel]').onclick = () => { status.textContent = ''; };
      } catch (error) { status.textContent = error.message; }
    });
    return box;
  }
  // Show the panel on the reading list page whenever that page is drawn.
  function place() {
    if (location.hash !== '#saved') return;
    const intro = document.querySelector('#content .directory-heading .page-intro');
    if (intro && !intro.querySelector('.atlas-backup')) intro.append(panel());
  }
  const content = document.getElementById('content');
  if (content) new MutationObserver(place).observe(content, { childList: true });
  place();

  return { collect, exportFile, readFile, restore };
})();
