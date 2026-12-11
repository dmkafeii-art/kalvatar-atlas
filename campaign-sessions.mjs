import {
  cardKinds, hasSessionPlan, normalizeSessionCard, normalizeSessionDetails, parseSessionPackage, publicSessionCard, publicSessionDetails, revealedSessionCard,
  sessionFormat, sessionLimits, sessionNumber,
} from './campaign-session-data.mjs?v=3';
import {mountSessionMarkdown, mountSessionPlan} from './campaign-session-plan.mjs?v=1';

export async function mountSessions(ctx,{studio=false,target}={}) {
  const {api,base,table,page,L,H,rich,makeLink,field,formStatus,status,errorText,
    mentionEditor,mentions,findReferences,download,canUpload,active,onCleanup}=ctx;
  const isDm=table.role==='dm';
  const spectator=table.role==='spectator';
  const editable=isDm&&!table.archived&&!table.preview;
  const root='#table/'+table.id;
  const publicRoute=root+'/sessions';
  const studioRoute=root+'/session-workshop';
  const endpoint=base(table.id)+'/sessions';
  const sharedQuery='?view=player';
  const readLink=number=>publicRoute+(number?'/'+number:'')+(table.preview?'?view='+table.preview:'');
  const $=selector=>document.querySelector(selector);
  const sessionTitle=number=>L('Session ','Sesión ')+number;
  const day=value=>value ? new Intl.DateTimeFormat(L('en','es-PA'),{dateStyle:'long',timeZone:'UTC'}).format(new Date(value+'T00:00:00Z')) : '';
  const typeName={
    clue:L('Clue','Pista'),
    npc:L('NPC or portrait','PNJ o retrato'),
    place:L('Place','Lugar'),
    map:L('Map','Mapa'),
  };
  const definePackage=(number,details={})=>({format:sessionFormat,version:1,number,...normalizeSessionDetails(details),cards:[]});
  const err=code=>Object.assign(Error(code),{code});
  const imageUrl=image=>base(table.id)+'/files/'+encodeURIComponent(image);
  const label=(en,es)=>H(L(en,es));
  const panes=[
    ['plan',L('Private plan','Plan privado')],
    ['cards',L('Revelations','Revelaciones')],
    ['recap',L('Recap','Resumen')],
  ];
  const room={
    list:L('Sessions','Sesiones'),
    studio:L('Prepare sessions','Preparar sesiones'),
    start:L('Prepare a session','Preparar una sesión'),
    listLink:L('All sessions','Todas las sesiones'),
  };

  function watch(load,apply,onLost) {
    let busy=false;
    async function tick() {
      if (!active() || busy || document.visibilityState!=='visible') return;
      busy=true;
      try {
        const fresh=await load();
        if (active()) apply(fresh);
      } catch (error) {
        if (active() && [401,403,404].includes(error.status)) onLost?.(error);
      } finally {
        busy=false;
      }
    }
    const timer=setInterval(tick,spectator?30000:12000);
    document.addEventListener('visibilitychange',tick);
    onCleanup(()=>{
      clearInterval(timer);
      document.removeEventListener('visibilitychange',tick);
    });
  }

  function badge(item) {
    if(item.published)return L('Recap published','Resumen publicado');
    return item.revealed_count?L('Revelations open','Revelaciones abiertas'):L('Private draft','Borrador privado');
  }

  function listRows(sessions,privateList) {
    if(!sessions.length)return `<div class="campaign-empty session-empty">
      <p>${privateList?L('Prepare your first session to build a recap and cue up revelations.','Prepara tu primera sesión para escribir el resumen y dejar pistas listas.'):
        L('Recaps and revelations will appear here as the DM shares them.','Aquí aparecerán los resúmenes y las revelaciones cuando el DM los comparta.')}</p>
    </div>`;
    return sessions.map(item=>`<a class="session-list-item" href="${privateList?studioRoute+'/'+item.number:readLink(item.number)}">
      <span class="session-index-number"><small>${label('Session','Sesión')}</small><strong>${item.number}</strong></span>
      <div>${item.date?`<time class="session-list-meta" datetime="${H(item.date)}">${H(day(item.date))}</time>`:''}
        <h2>${H((privateList&&item.plan_title)||item.title||(item.published?L('Session recap','Resumen de sesión'):
          item.revealed_count?L('What the table knows','Lo que sabe la mesa'):L('Untitled draft','Borrador sin título')))}</h2>
        ${item.excerpt?`<p>${H(item.excerpt).replace(/\[\[(?:entry:)?([^|\]]+)(?:\|([^\]]+))?\]\]/g,(_,id,name)=>name||id)}</p>`:''}
      </div>
      <span class="session-pill" data-live="${Boolean(item.revealed_count&&!item.published)}">${badge(item)}</span>
    </a>`).join('');
  }

  function sessionTabs(sessions, selected) {
    if (!sessions.length) return '';
    return `<nav class="session-tabs-scroll" aria-label="${room.studio}">
      <div>${[...sessions].reverse().map(item => {
        const name=H(sessionTitle(item.number)+(item.plan_title||item.title?' · '+(item.plan_title||item.title):''));
        return `<a href="${studioRoute}/${item.number}" ${item.number===selected?'aria-current="page"':''}
          aria-label="${name}" title="${name}">${sessionTitle(item.number)}</a>`;
      }).join('')}</div>
    </nav>`;
  }

  function bindPanes() {
    const tabs=[...document.querySelectorAll('[data-session-pane]')];
    function activate(next) {
      tabs.forEach(tab=>{
        const selected=tab===next;
        tab.setAttribute('aria-selected',String(selected));
        tab.tabIndex=selected?0:-1;
        document.getElementById(tab.getAttribute('aria-controls')).hidden=!selected;
      });
    }
    tabs.forEach((tab,index)=>{
      tab.onclick=()=>activate(tab);
      tab.onkeydown=event=>{
        const destination={
          ArrowLeft:(index+tabs.length-1)%tabs.length, ArrowRight:(index+1)%tabs.length,
          Home:0, End:tabs.length-1,
        }[event.key];
        if(!Number.isInteger(destination))return;
        event.preventDefault();
        tabs[destination].focus();
        activate(tabs[destination]);
      };
    });
    const current=$('.session-tabs-scroll [aria-current="page"]');
    if(current) {
      const scroll=current.closest('nav');
      scroll.scrollLeft=Math.max(0,current.offsetLeft-scroll.clientWidth/2+current.offsetWidth/2);
    }
  }

  async function saveGuidePlan(pkg,item) {
    const path=endpoint+'/'+pkg.number;
    let existing=item?(await api(path)).session:null;
    if(!existing){
      try {
        await api(endpoint,'POST',pkg);
        return true;
      } catch(error) {
        if(error.code!=='session_exists')throw error;
        existing=(await api(path)).session;
      }
    }
    if(!active()||hasSessionPlan(existing.draft.plan))return false;
    if(existing.revision)await api(path,'PATCH',{action:'plan-save',revision:existing.revision,plan:pkg.plan});
    else await api(endpoint,'POST',{...definePackage(pkg.number,existing.draft),plan:pkg.plan});
    return true;
  }

  function renderList(sessions) {
    const action=studio
      ? `<a class="text-link" href="${publicRoute}">${label('Shared journal','Bitácora de la mesa')}</a>
         ${editable?`<a class="button" href="${studioRoute}/new">${room.start}</a>`:''}`
      : editable?`<a class="text-link" href="${studioRoute}">${label('Session drafts','Borradores de sesión')}</a>
         <a class="button" href="${studioRoute}/new">${room.start}</a>`:'';
    const intro=studio?L('Open a private plan, track what happens and prepare the recap.','Abre un plan privado, marca lo que pasa y prepara el resumen.'):
      L('Catch up on what happened and what the party uncovered.','Ponte al día con lo que pasó y lo que descubrió la mesa.');
    page(studio?room.studio:room.list,intro,`<div class="campaign-actions session-bar">${action}</div>
      ${studio&&editable?'<div id="session-guide-import"></div>':''}
      <div class="session-list" id="campaign-session-list">${listRows(sessions,studio)}</div>`,studio?'session-workshop':'sessions');
    const list=$('#campaign-session-list');
    if(studio){
      if(editable)mountSessionMarkdown($('#session-guide-import'),{
        L,H,status,errorText,active,sessions,save:saveGuidePlan,
        refresh:async()=>{
          const fresh=await api(endpoint);
          if(active())list.innerHTML=listRows(fresh.sessions,true);
        },
      });
      return;
    }
    let previous=JSON.stringify(sessions);
    watch(()=>api(endpoint+sharedQuery),result=>{
      const next=JSON.stringify(result.sessions);
      if(next===previous)return;
      previous=next;
      list.innerHTML=listRows(result.sessions,false);
    },()=>{previous='';list.textContent=L('This journal is unavailable to your account.','Esta bitácora ya no está disponible para tu cuenta.');});
  }

  async function fetchShared(number) {
    try {
      return (await api(endpoint+'/'+number+sharedQuery)).session;
    } catch(error) {
      if(error.status===404 && error.code==='session_not_found')return null;
      throw error;
    }
  }

  function cardDisplay(card) {
    const linkText=L('Open Atlas entry','Abrir ficha en el Atlas');
    const entryLink=card.entry_id ? makeLink(card.entry_id,linkText) : '';
    const link=card.atlas_url
      ? `<a class="wiki-link" target="_blank" rel="noopener noreferrer" href="${H(card.atlas_url)}">${linkText}</a>`
      : entryLink.startsWith('<a ')?entryLink:'';
    const image=card.image_id?imageUrl(card.image_id):'';
    return `${image?`<a class="session-card-image" href="${image}" target="_blank" rel="noopener noreferrer" aria-label="${label('Open full image','Abrir imagen completa')}">
      <img src="${image}" loading="lazy" alt="${H(card.title)}"></a>`:''}
      ${card.text?`<p>${rich(card.text)}</p>`:''}${link}`;
  }

  function sessionReading(view) {
    if(!view)return `<div class="campaign-empty session-empty"><p>${spectator
      ? L('The recap will appear here when the DM publishes it.','Aquí aparecerá el resumen cuando lo publique el DM.')
      : L('The session opens when your DM shares a revelation or publishes the recap.',
        'La sesión se abrirá cuando el DM revele una tarjeta o publique el resumen.')}</p></div>`;
    const details=view.published;
    const cards=view.cards.map(card=>`<article class="session-reveal-card">
      <span class="session-pill">${typeName[card.kind]}</span>
      <h3>${H(card.title)}</h3>
      ${cardDisplay(card)}
    </article>`).join('');
    return `<section class="session-recap-panel campaign-paper">
      <div class="session-panel-heading">
        <h2>${H(details?.title||L('Session recap','Resumen de sesión'))}</h2>
        ${details?.date?`<time datetime="${H(details.date)}">${H(day(details.date))}</time>`:''}
      </div>
      <p>${details?.recap?rich(details.recap):L('Your DM will publish the recap when it is ready.','El DM publicará el resumen cuando esté listo.')}</p>
      </section>
      <section class="session-reveal-section">
        <div class="session-panel-heading">
          <h2>${L('Revelations','Revelaciones')}</h2>
          ${cards&&!details?`<span class="session-pill" data-live="true">${L('Open','Abierta')}</span>`:''}
        </div>
        ${cards?`<div class="session-reveal-grid">${cards}</div>`:`<p class="session-muted">${L('Shared clues, portraits, places and maps will appear here.','Aquí aparecerán las pistas, los retratos, los lugares y los mapas que revele el DM.')}</p>`}
      </section>`;
  }

  function renderRead(number,view) {
    page(sessionTitle(number),'',`<div class="campaign-actions session-bar">
      <a class="text-link" href="${readLink()}">${room.listLink}</a>
      ${editable?`<a class="text-link" href="${studioRoute}/${number}">${label('Edit session','Editar sesión')}</a>`:''}
      <button class="text-link" type="button" id="session-copy">${label('Copy session link','Copiar enlace de sesión')}</button>
      <input type="text" id="session-share-link" aria-label="${label('Session link','Enlace de sesión')}" readonly hidden>
      <span class="campaign-status" id="session-read-status" role="status"></span>
    </div>
    <div id="session-reading">${sessionReading(view)}</div>`,'sessions');
    const reading=$('#session-reading'), notice=$('#session-read-status');
    let previous=JSON.stringify(view);
    $('#session-copy').onclick=async()=>{
      const url=location.origin+location.pathname+publicRoute+'/'+number;
      try{
        await navigator.clipboard.writeText(url);
        status(notice,L('Link copied.','Enlace copiado.'));
      }catch{
        const input=$('#session-share-link');
        if(!input)return;
        input.hidden=false;
        input.value=url;
        input.select();
      }
    };
    watch(()=>fetchShared(number),fresh=>{
      const next=JSON.stringify(fresh);
      if(next===previous)return;
      const hadCards=view?.cards?.map(({id,revealed_at})=>id+revealed_at)||[];
      const newReveal=fresh?.cards.some(({id,revealed_at})=>!hadCards.includes(id+revealed_at));
      view=fresh;
      previous=next;
      reading.innerHTML=sessionReading(fresh);
      if(newReveal)status(notice,L('The DM shared a revelation.','El DM compartió una revelación.'));
    },()=>{view=null;previous='';reading.textContent=L('This session is unavailable to your account.','Esta sesión ya no está disponible para tu cuenta.');});
  }

  function importPane() {
    return `<details class="campaign-panel session-import">
      <summary>${label('Load a session from Flare','Cargar una sesión de Flare')}</summary>
      <p>${L('Load a session JSON as a draft. An included plan fills an empty private plan. Existing cards are kept.',
        'Carga un JSON como borrador. El archivo puede completar un plan privado vacío. Las tarjetas que ya tienes se conservan.')}</p>
      <label>${label('Session JSON','JSON de sesión')} <input type="file" accept=".json,application/json" id="session-json"></label>
      <button type="button" class="text-link" id="session-template">${label('Download template for Flare','Descargar plantilla para Flare')}</button>
      <div id="session-import-confirm" hidden></div>
      <p class="campaign-status" id="session-import-status" role="status"></p>
    </details>`;
  }

  function bindImport(number,onApply) {
    const picker=$('#session-json'),confirm=$('#session-import-confirm'),notice=$('#session-import-status');
    let reading=0;
    $('#session-template').onclick=()=>download('kalvatar-session-'+number+'.json',{
      ...definePackage(number),
      plan:{title:'',intro:'',steps:[]},
      _instructions:L('Use plan for DM-only content. Each step has a title, text and done (false). Card kinds: clue, npc, place, map.',
        'Usa plan para el contenido del DM. Cada paso tiene title, text y done (false). Tipos de tarjeta: clue, npc, place, map.'),
      _example_card:{kind:'clue',title:'',text:'',preparation:'',entry_id:'',atlas_url:''},
    });
    picker.onchange=async()=>{
      const file=picker.files[0];
      if(!file)return;
      const read=++reading;
      confirm.hidden=true;
      status(notice,'');
      try{
        if(file.size>sessionLimits.document*4)throw err('session_too_large');
        const document= parseSessionPackage(await file.text());
        if(!active()||read!==reading)return;
        confirm.hidden=false;
        confirm.innerHTML=`<p><strong>${sessionTitle(document.number)}${document.title?' · '+H(document.title):''}</strong>
          ${document.plan?.title?' · '+H(document.plan.title):''}
          ${document.plan?.steps.length?' · '+document.plan.steps.length+' '+L('steps','pasos'):''}
          ${document.cards.length? ' · '+document.cards.length+' '+L('cards','tarjetas'):''}</p>
          <button class="button" type="button">${label('Load into draft','Cargar al borrador')}</button>`;
        const button=confirm.querySelector('button');
        button.onclick=async()=>{
          button.disabled=true;
          try{
            await onApply(document);
            if(active())confirm.hidden=true;
          }catch(error){
            if(active())status(notice,errorText(error),true);
          }finally{
            button.disabled=false;
          }
        };
      }catch(error){
        if(active()&&read===reading)status(notice,errorText(error),true);
      }finally{
        if(read===reading)picker.value='';
      }
    };
  }

  function renderNew(sessions) {
    const next=Math.min((sessions[0]?.number||0)+1,sessionLimits.number);
    page(room.start,'',`<div class="campaign-actions session-bar">
      <a class="text-link" href="${studioRoute}">${label('Session drafts','Borradores de sesión')}</a>
    </div>
    <form id="session-new" class="campaign-panel session-new">
      <div class="session-detail-short">
        ${field('number',L('Session number','Número de sesión'),next,'number',`required min="1" max="${sessionLimits.number}" step="1"`)}
        ${field('date',L('Session date (optional)','Fecha de la sesión (opcional)'),'','date')}
      </div>
      ${field('title',L('Title (optional)','Título (opcional)'),'','text',`maxlength="${sessionLimits.title}"`)}
      ${formStatus()}<button class="button" type="submit">${label('Create private draft','Crear borrador privado')}</button>
    </form>${importPane()}`,'session-workshop');
    const form=$('#session-new');
    let busy=false;
    async function create(document,merge=false){
      if(busy)throw err('session_busy');
      busy=true;
      try{
        let existing=null;
        if(merge){
          try{
            existing=(await api(endpoint+'/'+document.number)).session;
          }catch(error){
            if(error.code!=='session_not_found')throw error;
          }
        }
        if(existing?.revision)await api(endpoint+'/'+document.number,'PATCH',{action:'import',revision:existing.revision,document});
        else await api(endpoint,'POST',document);
        if(active())location.hash=studioRoute+'/'+document.number;
      }finally{
        busy=false;
      }
    }
    form.onsubmit=async event=>{
      event.preventDefault();
      const button=form.querySelector('button'),notice=form.querySelector('[data-form-status]');
      button.disabled=true;
      try{
        const fields=Object.fromEntries(new FormData(form));
        await create(definePackage(sessionNumber(Number(fields.number)),fields));
      }catch(error){
        if(active())status(notice,errorText(error),true);
      }finally{
        button.disabled=false;
      }
    };
    bindImport(next,document=>create(document,true));
  }

  function renderEditor(view,sessions) {
    const number=view.number;
    const {title,date,recap,preparation}=view.draft;
    page(L('Prepare ','Preparar ')+sessionTitle(number).toLowerCase(),'',
      `<div class="campaign-actions session-bar">
        <a class="text-link" href="${studioRoute}">${label('Session drafts','Borradores de sesión')}</a>
        <a class="text-link" href="${publicRoute}/${number}?view=player">${label('View shared session','Ver sesión de la mesa')}</a>
        <span id="session-edit-state" class="session-pill"></span>
      </div>
      ${sessionTabs(sessions,number)}
      <div class="session-workshop-tabs" role="tablist" aria-label="${label('Session sections','Secciones de la sesión')}">
        ${panes.map(([id,name],index)=>`<button type="button" role="tab" id="session-tab-${id}" data-session-pane
          aria-controls="session-pane-${id}" aria-selected="${index===0}" tabindex="${index===0?0:-1}">${name}</button>`).join('')}
      </div>
      <section id="session-pane-plan" role="tabpanel" tabindex="0" aria-labelledby="session-tab-plan"></section>
      <section id="session-pane-cards" role="tabpanel" tabindex="0" aria-labelledby="session-tab-cards" class="session-card-desk" hidden>
          <div class="session-panel-heading"><h2>${label('Revelations','Revelaciones')}</h2>
            ${editable?`<button class="button" type="button" id="session-add-card">${label('Add a card','Añadir tarjeta')}</button>`:''}
          </div>
          <p class="session-muted">${L('Each card reaches the table when you reveal it. Its text joins the public journal when the recap is published.',
            'Cada tarjeta llega a la mesa cuando la revelas. Su texto aparece en la bitácora pública al publicar el resumen.')}</p>
          <p class="campaign-status" id="session-card-status" role="status"></p>
          <div id="session-card-form"></div>
          <div id="session-card-list" class="session-desk-list"></div>
      </section>
      <section id="session-pane-recap" role="tabpanel" tabindex="0" aria-labelledby="session-tab-recap" class="session-prep-desk" hidden>
          <form id="session-details" class="campaign-panel">
            <h2>${label('Recap and preparation','Resumen y preparación')}</h2>
            <div class="session-detail-short">
              ${field('title',L('Session title','Título de la sesión'),title,'text',`maxlength="${sessionLimits.title}"`)}
              ${field('date',L('Session date','Fecha de la sesión'),date,'date')}
            </div>
            ${mentionEditor('recap',recap,sessionLimits.recap,L('Recap for the table','Resumen para la mesa'),7)}
            <label>${label('DM preparation · private','Preparación del DM · privada')}
              <textarea name="preparation" maxlength="${sessionLimits.notes}" rows="6">${H(preparation)}</textarea>
            </label>
            ${editable?`${formStatus()}<div class="campaign-actions">
              <button type="button" class="text-link" id="session-preview-open">${label('Preview recap','Vista previa del resumen')}</button>
              <button type="submit" class="text-link" value="save">${label('Save draft','Guardar borrador')}</button>
              <button type="submit" class="button" value="publish">${label('Publish recap','Publicar resumen')}</button>
            </div>`:''}
          </form>
          ${editable?importPane():''}
      </section>
      ${editable?`<dialog class="session-preview-dialog" id="session-preview" aria-labelledby="session-preview-title">
        <header class="session-panel-heading">
          <h2 id="session-preview-title">${label('Preview before publishing','Vista previa antes de publicar')}</h2>
          <form method="dialog"><button class="text-link">${label('Close preview','Cerrar vista previa')}</button></form>
        </header>
        <div class="campaign-actions" role="group" aria-label="${label('Journal audience','Audiencia de la bitácora')}">
          <button type="button" class="button" data-preview-audience="player" aria-pressed="true">${label('Players','Jugadores')}</button>
          <button type="button" class="button" data-preview-audience="public" aria-pressed="false">${label('Public readers','Público')}</button>
        </div>
        <p class="campaign-fine">${label('Preview of the current recap and the cards you have already revealed.','Vista del resumen actual y las tarjetas que ya revelaste.')}</p>
        <div id="session-preview-reading"></div>
      </dialog>`:''}`,'session-workshop');

    const details=$('#session-details');
    const summary=details.querySelector('[data-form-status]');
    const cardStatus=$('#session-card-status');
    const panel=$('#session-card-form');
    const list=$('#session-card-list');
    const add=$('#session-add-card');
    let busy=false;

    function syncDetails(){
      for(const [name,value] of Object.entries(normalizeSessionDetails(view.draft)))details.elements.namedItem(name).value=value;
    }
    const prepared=()=> normalizeSessionDetails(Object.fromEntries(new FormData(details)));
    async function write(action,fields={}) {
      const result=await api(endpoint+'/'+number,'PATCH',{action,revision:view.revision,...fields});
      view=result.session;
      if(active())paint();
    }
    async function run(work,notice,reportError=true){
      if(busy){
        const error=err('session_busy');
        if(!reportError)throw error;
        status(notice,errorText(error),true);
        return;
      }
      busy=true;
      status(notice,L('Saving…','Guardando…'));
      try{
        await work();
      }catch(error){
        if(!reportError)throw error;
        if(active())status(notice,errorText(error),true);
      }finally{
        busy=false;
      }
    }

    function paint(){
      if(editable){
        add.disabled=!view.revision;
        details.querySelector('button[value="publish"]').disabled=!view.revision;
      }
      const current=view.published;
      const pending=current&&['title','date','recap'].some(key=>view.draft[key]!==current[key]);
      $('#session-edit-state').textContent=current?
        pending?L('Private edits pending','Cambios privados pendientes'):L('Recap published','Resumen publicado'):
        view.cards.length?L('Recap still in draft','Resumen en borrador'):L('Private draft','Borrador privado');
      const published=new Map(view.cards.map(card=>[card.id,card]));
      list.innerHTML=view.draft.cards.map(card=>{
        const live=published.get(card.id);
        const changed=live&&JSON.stringify(revealedSessionCard(card,live.revealed_at))!==JSON.stringify(live);
        return `<article class="session-desk-card">
         <div class="session-panel-heading"><span class="session-pill">${typeName[card.kind]}</span>
           <small>${live?changed?L('Updated draft','Borrador actualizado'):L('Visible to the table','Visible para la mesa'):L('DM only','Solo DM')}</small></div>
         <h3>${H(card.title)}</h3>
         ${cardDisplay(card)}
         ${card.preparation?`<details><summary>${label('Private notes','Apuntes privados')}</summary><p>${rich(card.preparation)}</p></details>`:''}
         ${editable?`<div class="campaign-actions">
          ${!live||changed?`<button type="button" class="button" data-session-action="reveal" data-card="${card.id}">${live?label('Update revelation','Actualizar revelación'):label('Reveal to the table','Revelar a la mesa')}</button>`:''}
          <button type="button" class="text-link" data-session-action="edit" data-card="${card.id}">${label('Edit card','Editar tarjeta')}</button>
          ${live?`<button type="button" class="text-link" data-session-action="withdraw" data-card="${card.id}">${label('Take off the table','Retirar de la mesa')}</button>`:''}
         </div>`:''}
        </article>`;
      }).join('')||`<div class="campaign-empty session-empty"><p>${view.revision?
        L('Add a clue, NPC, place or map to have it ready for the table.','Añade una pista, un PNJ, un lugar o un mapa para tenerlo listo durante la partida.'):
        L('Save the draft to create cards for this session.','Guarda el borrador para crear tarjetas para esta sesión.')}</p></div>`;
    }

    function cardEditor(value) {
      const card=value||{kind:'clue',title:'',text:'',preparation:'',entry_id:'',atlas_url:'',image_id:''};
      const options=findReferences().map(entry=>`<option value="${H(entry.id)}" ${entry.id===card.entry_id?'selected':''}>${H(entry.title)}</option>`);
      if(card.entry_id&&!options.some(option=>option.startsWith('<option value="'+H(card.entry_id)+'"'))) {
        options.unshift(`<option value="${H(card.entry_id)}" selected>${H(card.entry_id)}</option>`);
      }
      panel.innerHTML=`<form class="campaign-panel session-card-editor">
        <h3>${value?label('Edit card','Editar tarjeta'):label('New card','Nueva tarjeta')}</h3>
        <div class="session-detail-short">
          <label>${label('Type','Tipo')}<select name="kind">${cardKinds.map(kind=>`<option value="${kind}" ${card.kind===kind?'selected':''}>${typeName[kind]}</option>`).join('')}</select></label>
          ${field('title',L('Card title','Título de la tarjeta'),card.title,'text',`required maxlength="${sessionLimits.title}"`)}
        </div>
        ${mentionEditor('text',card.text,sessionLimits.detail,L('Text for the table','Texto para la mesa'),4)}
        <label>${label('Private notes','Apuntes privados')}<textarea name="preparation" maxlength="${sessionLimits.detail}" rows="3">${H(card.preparation)}</textarea></label>
        <details class="session-card-media" ${card.image_id||card.entry_id||card.atlas_url?'open':''}>
          <summary>${label('Image and Atlas link','Imagen y enlace al Atlas')}</summary>
          <label>${label('Discovered Atlas entry','Entrada descubierta del Atlas')}
            <select name="entry_id"><option value="">${label('No entry','Sin entrada')}</option>${options.join('')}</select>
          </label>
          ${field('atlas_url',L('Public Atlas entry URL','Enlace a ficha del Atlas público'),card.atlas_url,'url','maxlength="300"')}
          ${canUpload?`<label>${label('Image · PNG, JPEG or WebP · up to 5 MB','Imagen · PNG, JPEG o WebP · hasta 5 MB')}
            <input type="file" name="image_file" accept="image/png,image/jpeg,image/webp"></label>`:''}
          <p data-card-image-status role="status">${card.image_id?label('Image attached','Imagen adjunta'):''}</p>
          <button type="button" class="text-link" data-card-remove-image ${card.image_id?'':'hidden'}>${label('Remove image from draft','Quitar imagen del borrador')}</button>
        </details>
        <input type="hidden" name="image_id" value="${H(card.image_id)}">
        ${formStatus()}<div class="campaign-actions">
          <button type="submit" class="button">${label('Save card','Guardar tarjeta')}</button>
          <button type="button" data-card-cancel class="text-link">${label('Cancel','Cancelar')}</button>
        </div></form>`;
      const form=panel.querySelector('form'),notice=form.querySelector('[data-form-status]');
      mentions(form);
      form.elements.namedItem('title').focus();
      form.querySelector('[data-card-cancel]').onclick=()=>{if(!busy)panel.replaceChildren();};
      const remove=form.querySelector('[data-card-remove-image]');
      remove.onclick=()=>{
        if(busy)return;
        form.elements.namedItem('image_id').value='';
        form.querySelector('[data-card-image-status]').textContent='';
        remove.hidden=true;
      };
      form.onsubmit=event=>{
        event.preventDefault();
        run(async()=>{
          const fields=Object.fromEntries(new FormData(form));
          const next=normalizeSessionCard(fields);
          const file=fields.image_file;
          if(file?.size){
            if(file.size>5*1024*1024)throw err('file_too_large');
            const response=await fetch(endpoint+'/'+number+'/image',{
              method:'POST',credentials:'same-origin',
              headers:{'content-type':file.type,'x-file-name':encodeURIComponent(file.name),'x-kalvatar-request':'campaign-v1'},
              body:file,
            });
            const body=await response.json();
            if(!response.ok)throw err(body.error);
            if(!active())return;
            next.image_id=body.file.id;
            form.elements.namedItem('image_id').value=next.image_id;
            form.elements.namedItem('image_file').value='';
            form.querySelector('[data-card-image-status]').textContent=L('Image attached','Imagen adjunta');
            remove.hidden=false;
          }
          await write('card-save',{card_id:value?.id,card:next});
          if(!active())return;
          panel.replaceChildren();
          status(cardStatus,L('Card saved.','Tarjeta guardada.'));
          add.focus();
        },notice);
      };
    }

    bindPanes();
    const refreshPlan=mountSessionPlan($('#session-pane-plan'),{
      L,H,status,errorText,editable,active,getPlan:()=>view.draft.plan,
      save:plan=>run(async()=>{
        if(view.revision)await write('plan-save',{plan});
        else{
          const result=await api(endpoint,'POST',{...definePackage(number,view.draft),plan});
          view=result.session;
          if(active())paint();
        }
      },null,false),
    });
    paint();
    if(!editable){
      details.querySelectorAll('input,textarea,select,button').forEach(control=>{control.disabled=true;});
      return;
    }
    mentions(details);
    const previewDialog=$('#session-preview');
    const previewButtons=previewDialog.querySelectorAll('[data-preview-audience]');
    let previewRecap;
    function paintPreview(audience){
      const cards=audience==='public'?view.cards.map(publicSessionCard):view.cards;
      $('#session-preview-reading').innerHTML=sessionReading({published:previewRecap,cards});
      previewButtons.forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.previewAudience===audience)));
    }
    $('#session-preview-open').onclick=()=>{
      try{
        previewRecap=publicSessionDetails(prepared());
        if(!previewRecap.recap)throw err('session_needs_recap');
        paintPreview('player');
        previewDialog.showModal();
      }catch(error){
        status(summary,errorText(error),true);
      }
    };
    previewButtons.forEach(button=>button.onclick=()=>paintPreview(button.dataset.previewAudience));
    add.onclick=()=>{if(!busy)cardEditor();};
    list.onclick=event=>{
      const button=event.target.closest('[data-session-action]');
      if(!button||busy)return;
      const action=button.dataset.sessionAction,card_id=button.dataset.card;
      if(action==='edit'){
        cardEditor(view.draft.cards.find(card=>card.id===card_id));
        return;
      }
      run(async()=>{
        await write(action,{card_id});
        if(active())status(cardStatus,action==='reveal'?L('Shared with the table.','Compartida con la mesa.'):L('Taken off the table.','Retirada de la mesa.'));
      },cardStatus);
    };
    details.onsubmit=event=>{
      event.preventDefault();
      const action=event.submitter?.value||'save';
      run(async()=>{
        const values=prepared();
        if(!view.revision){
          const result=await api(endpoint,'POST',definePackage(number,values));
          view=result.session;
          if(active())paint();
        }else await write(action,{details:values});
        if(active())status(summary,action==='publish'?L('Recap published.','Resumen publicado.'):L('Draft saved.','Borrador guardado.'));
      },summary);
    };
    bindImport(number,document=>{
      if(document.number!==number)throw err('session_number_mismatch');
      if(JSON.stringify(prepared())!==JSON.stringify(normalizeSessionDetails(view.draft)))throw err('save_session_first');
      return run(async()=>{
        if(view.revision)await write('import',{document});
        else{
          const result=await api(endpoint,'POST',document);
          view=result.session;
          if(active())paint();
        }
        if(active()){
          syncDetails();
          refreshPlan();
          status($('#session-import-status'),L('Loaded as a private draft.','Cargada como borrador privado.'));
        }
      },$('#session-import-status'),false);
    });
  }

  if(studio&&!isDm)throw err('dm_only');
  if(studio&&target==='new'&&table.archived)throw err('campaign_archived');
  if(!target||studio&&target==='new'){
    const result=await api(endpoint+(studio?'':sharedQuery));
    if(!active())return;
    if(target==='new')return renderNew(result.sessions);
    return renderList(result.sessions);
  }
  const number=sessionNumber(Number(target));
  if(studio){
    const [result,index]=await Promise.all([api(endpoint+'/'+number),api(endpoint)]);
    if(active())renderEditor(result.session,index.sessions);
  }else{
    const view=await fetchShared(number);
    if(active())renderRead(number,view);
  }
}
