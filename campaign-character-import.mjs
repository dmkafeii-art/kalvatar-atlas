import {readCharacterPdf} from './character-pdf.mjs?v=2';

export function mountCampaignPdf({L,H,page,isCurrent,backHref,hasDraft,onContinue}) {
  const errorMessages = {
    pdf_size: L('Choose a PDF up to 15 MB.', 'Elige un PDF de hasta 15 MB.'),
    pdf_pages: L('Choose a PDF with up to 30 pages.', 'Elige un PDF de hasta 30 páginas.'),
    pdf_password: L('Choose a copy without a password.', 'Elige una copia sin contraseña.'),
    pdf_invalid: L('This file is not a readable PDF.', 'El archivo no es un PDF legible.'),
  };
  page(L('Import a character sheet', 'Importar ficha de personaje'), '', `
    <div class="campaign-pdf-intake">
      <section class="campaign-pdf-picker">
        <label class="campaign-pdf-drop" id="campaign-pdf-drop">
          <span class="campaign-pdf-file-mark" aria-hidden="true">PDF</span>
          <strong>${L('Choose a PDF', 'Elegir un PDF')}</strong>
          <small>${L('Or drop a sheet here · up to 15 MB and 30 pages', 'O arrastra una ficha aquí · hasta 15 MB y 30 páginas')}</small>
          <input id="campaign-pdf-file" type="file" accept="application/pdf,.pdf" aria-describedby="campaign-pdf-privacy">
        </label>
        <p id="campaign-pdf-status" class="campaign-status" role="status"></p>
      </section>
      <aside class="campaign-pdf-brief">
        <h2>${L('Review before sharing', 'Revisa antes de compartir')}</h2>
        <p id="campaign-pdf-privacy">${L('The Atlas reads fillable fields and selectable text in your browser. When you share, the table gets the editable sheet.', 'El Atlas lee los campos rellenables y el texto seleccionable en tu navegador. Al compartir, la mesa recibe la ficha editable.')}</p>
        ${hasDraft ? `<button class="button" type="button" id="campaign-pdf-resume">${L('Resume my draft', 'Retomar mi borrador')}</button>` : ''}
        <button class="text-link" type="button" id="campaign-pdf-manual">${L('Fill in a blank sheet', 'Completar una ficha a mano')}</button>
        <a class="text-link" href="${H(backHref)}">${L('Back to characters', 'Volver a Personajes')}</a>
      </aside>
    </div>
    <div id="campaign-pdf-result"></div>`);

  const $ = selector => document.querySelector(selector);
  const input = $('#campaign-pdf-file');
  const drop = $('#campaign-pdf-drop');
  const output = $('#campaign-pdf-result');
  const status = $('#campaign-pdf-status');
  let busy = false;

  const showStatus = (message, error = false) => {
    status.textContent = message;
    status.classList.toggle('bad', error);
  };
  function readout(result) {
    const sheet = result.sheet;
    const facts = [
      [L('Name', 'Nombre'), result.name],
      [L('Class', 'Clase'), sheet.class],
      [L('Subclass', 'Subclase'), sheet.subclass],
      [L('Ancestry', 'Especie'), sheet.ancestry_name],
      [L('Level', 'Nivel'), result.levelDetected ? sheet.level : null],
      [L('Armor Class', 'Clase de armadura'), sheet.manual.stats.ac],
      [L('Maximum HP', 'PG máximos'), sheet.manual.stats.hpMax],
      [L('Speed', 'Velocidad'), sheet.manual.movement.walk === null ? null : sheet.manual.movement.walk + ' ft'],
    ].filter(([, value]) => value !== null && value !== undefined && value !== '');
    output.innerHTML = `<section class="campaign-pdf-result campaign-panel" tabindex="-1">
      <h2>${L('What the Atlas read', 'Lo que leyó el Atlas')}</h2>
      <p>${result.recognized.length} ${result.recognized.length === 1 ? L('field detected', 'campo detectado') : L('fields detected', 'campos detectados')}</p>
      ${facts.length ? `<dl class="campaign-pdf-facts">${facts.map(([label,value])=>`<div><dt>${label}</dt><dd>${H(value)}</dd></div>`).join('')}</dl>` : ''}
      ${!result.hasText ? `<p>${L('This PDF has no readable text. Use a text version or enter the sheet by hand.', 'Este PDF no tiene texto legible. Usa una versión con texto o completa la ficha a mano.')}</p>`
        : !result.recognized.length ? `<p>${L('The PDF has readable text but its fields need manual entry.', 'El PDF tiene texto legible. Los campos de esta ficha requieren entrada manual.')}</p>` : ''}
      ${result.hasText ? `<details><summary>${L('Extracted text, visible only here', 'Texto extraído, visible solo aquí')}</summary>
        <pre class="campaign-pdf-source">${H(sheet.import_text)}</pre></details>` : ''}
      <div class="campaign-actions">
        <button class="button" type="button" id="campaign-pdf-continue">${result.recognized.length ? L('Review and edit sheet', 'Revisar y editar ficha') : L('Fill in the sheet', 'Completar la ficha')}</button>
      </div>
    </section>`;
    $('#campaign-pdf-continue').onclick = () => {
      const {import_text,import_filename,...reviewedFields}=sheet;
      onContinue({name:result.name,sheet:reviewedFields});
    };
    output.firstElementChild.focus({preventScroll:true});
    output.firstElementChild.scrollIntoView({block:'nearest'});
  }
  async function read(file) {
    if(!file||busy)return;
    busy=true;
    input.disabled=true;
    output.replaceChildren();
    showStatus(L('Reading your PDF…', 'Leyendo tu PDF…'));
    try{
      const result=await readCharacterPdf(file,{onProgress:(pageNum,total)=>{
        if(isCurrent())showStatus(L('Reading page ', 'Leyendo página ')+pageNum+' / '+total);
      }});
      if(!isCurrent())return;
      showStatus('');
      readout(result);
    }catch(error){
      if(isCurrent())showStatus(errorMessages[error.message] || L('The PDF could not be read. Try a text PDF or fill in the sheet by hand.', 'No se pudo leer el PDF. Prueba con un PDF de texto o completa la ficha a mano.'),true);
    }finally{
      busy=false;
      input.disabled=false;
      input.value='';
    }
  }

  input.onchange=()=>read(input.files[0]);
  drop.ondragover=event=>{
    event.preventDefault();
    if(!busy)drop.classList.add('is-dragging');
  };
  drop.ondragleave=event=>{
    if(!drop.contains(event.relatedTarget))drop.classList.remove('is-dragging');
  };
  drop.ondrop=event=>{
    event.preventDefault();
    drop.classList.remove('is-dragging');
    read(event.dataTransfer.files[0]);
  };
  $('#campaign-pdf-manual').onclick=()=>onContinue({sheet:{ruleset:'2024'}});
  if(hasDraft)$('#campaign-pdf-resume').onclick=()=>onContinue({});
}
