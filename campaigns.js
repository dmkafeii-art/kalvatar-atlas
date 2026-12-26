'use strict';
window.Campaigns=(()=>{
 let session=null,table=null,members=[],topics=[],characters=[],serial=0,booted=false;
 let stopPresence=()=>{};
 let stopSessionUpdates=()=>{};
 const L=(en,es)=>Pack2.language==='es'?es:en;
 const H=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const date=s=>new Intl.DateTimeFormat(Pack2.language==='es'?'es-PA':'en-US',{dateStyle:'medium',timeStyle:'short',timeZone:'America/Panama'}).format(new Date(s));
 const base=c=>'/api/campaigns/'+c;
 const publicBase=c=>'/api/public-campaigns/'+c;
 const canPlay=()=>table?.role==='dm'||table?.role==='player';
 const errors={sign_in_required:['Sign in to continue.','Inicia sesión para continuar.'],campaign_not_found:['This campaign is unavailable to your account.','Esta campaña no está disponible para tu cuenta.'],topic_not_found:['This note is private or no longer available.','Esta nota es privada o ya no está disponible.'],character_not_found:['This character is unavailable.','Este personaje no está disponible.'],dm_only:['Only the DM can do that.','Solo el DM puede hacer eso.'],author_only:['You cannot edit this item.','No puedes editar este contenido.'],invalid_fields:['Check the fields and their lengths.','Revisa los campos y sus límites.'],invalid_character:['This character file is not compatible.','Este archivo de personaje no es compatible.'],invalid_entries:['Some entries are outside this atlas.','Algunas entradas no pertenecen a este atlas.'],invalid_json:['This file could not be read.','No se pudo leer este archivo.'],edit_conflict:['Someone saved a newer version. Your draft remains below; copy it before reloading the current version.','Alguien guardó una versión más reciente. Tu borrador sigue aquí; cópialo antes de recargar la versión actual.'],invitation_invalid:['This invitation expired or was revoked. Ask the DM for a new link.','Esta invitación venció o fue revocada. Pide al DM un enlace nuevo.'],invitation_full:['This invitation has no places left.','Esta invitación ya no tiene cupos.'],campaign_archived:['This campaign is archived. Its DM can reopen it.','Esta campaña está archivada. Su DM puede reabrirla.'],topic_archived:['This topic is archived. Restore it to reply.','Este tema está archivado. Restáuralo para responder.'],unsupported_file:['Use a PNG, JPEG, WebP image, or a PDF attachment.','Usa una imagen PNG, JPEG o WebP, o un PDF como adjunto.'],file_too_large:['Images can be up to 5 MB; PDFs up to 10 MB.','Las imágenes admiten hasta 5 MB; los PDF, hasta 10 MB.'],storage_unavailable:['Campaign storage is unavailable. Try again shortly.','El guardado de campañas no está disponible. Intenta de nuevo en un momento.'],files_unavailable:['File storage is unavailable.','El almacenamiento de archivos no está disponible.'],server_error:['The change could not be saved. Your draft is still here.','No se pudo guardar el cambio. Tu borrador sigue aquí.'],invalid_origin:['Reload the page and try again.','Recarga la página e intenta de nuevo.'],owner_cannot_leave:['The campaign DM already has access to every table.','El DM de campañas tiene acceso a todas las mesas.'],campaign_limit:['Your account reached the campaign limit.','Tu cuenta llegó al límite de campañas.'],file_limit:['This campaign reached its attachment limit.','Esta campaña llegó al límite de adjuntos.']};
 const errorText=e=>{const pair=errors[e.code];return pair?L(...pair):L('The request could not be completed. Please try again.','No se pudo completar la solicitud. Intenta de nuevo.')};
 async function api(path,method='GET',body){const routeAtStart=location.hash;let r;try{r=await fetch(path,{method,credentials:'same-origin',headers:{'x-kalvatar-request':'campaign-v1',...(body!==undefined?{'content-type':'application/json'}:{})},body:body===undefined?undefined:JSON.stringify(body)})}catch{const e=Error();e.code='network';throw e}let data;try{data=await r.json()}catch{data={error:'server_error'}}if(routeAtStart!==location.hash){const e=Error();e.code='route_changed';throw e}if(!r.ok&&data.error==='spoiler_warning'&&body&&typeof body==='object'&&!body.confirm_spoilers){if(await confirmSpoilers(data.words||[]))return api(path,method,{...body,confirm_spoilers:true});const e=Error('spoiler_cancelled');e.code='spoiler_cancelled';throw e}if(!r.ok){const e=Error(data.error);Object.assign(e,{code:data.error,status:r.status,...data});throw e}return data}
 function confirmSpoilers(words){return new Promise(resolve=>{const d=document.createElement('dialog');d.className='campaign-spoiler-dialog';d.innerHTML=`<form method="dialog" class="campaign-panel"><h2>${L('Wait: this may spoil a surprise','Espera: esto podría arruinar una sorpresa')}</h2><p>${L('What you are about to show the table contains words from your spoiler list:','Lo que vas a mostrarle a la mesa tiene palabras de tu lista de spoilers:')}</p><ul>${words.map(w=>'<li><strong>'+H(w)+'</strong></li>').join('')}</ul><div class="campaign-actions"><button class="button" value="edit" autofocus>${L('Go back and edit','Volver a editar')}</button><button class="text-link" value="publish">${L('Show it anyway','Mostrarlo de todos modos')}</button></div></form>`;document.body.append(d);d.addEventListener('close',()=>{resolve(d.returnValue==='publish');d.remove()},{once:true});d.showModal()})}
 function download(name,value){const url=URL.createObjectURL(new Blob([JSON.stringify(value,null,2)],{type:'application/json'})),a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}
 function status(el,message,bad=false){if(!el)return;el.textContent=message;el.classList.toggle('bad',bad)}
 async function submit(form,fn){const buttons=form.querySelectorAll('button[type="submit"],button:not([type])');buttons.forEach(b=>b.disabled=true);try{await fn()}catch(e){status(form.querySelector('[data-form-status]'),errorText(e),true)}finally{buttons.forEach(b=>b.disabled=false)}}
 const formStatus=()=>'<p class="campaign-status" data-form-status role="status" aria-live="polite"></p>';
 const isDm=()=>table?.role==='dm';
 Object.assign(errors,{
  spoiler_cancelled:['Nothing was shown to the table. Edit the text and try again.','No se le mostró nada a la mesa. Edita el texto e inténtalo de nuevo.'],
  key_limit:['This campaign already has ten active keys. Revoke one first.','Esta campaña ya tiene diez llaves activas. Revoca una primero.'],
  invalid_adventure:['Check the title, session number and each item in the adventure.','Revisa el título, el número de sesión y los datos de cada entrada.'],
  invalid_atlas_url:['Use a character URL from the public Kalvatar Atlas.','Usa un enlace a una ficha del Atlas público de Kalvatar.'],
  duplicate_session:['Use each session number only once in the recap list.','Usa cada número de sesión una sola vez en la lista de resúmenes.'],
  public_campaign_not_found:['This campaign has no public journal yet.','Esta campaña aún no tiene bitácora pública.'],
  private_guide_only:['Campaign guides belong in the private DM room.','Las guías de campaña se guardan en la sala privada del DM.'],
  invalid_session:['Check the session number, date, plan and cards.','Revisa el número, la fecha, el plan y las tarjetas.'],
  invalid_session_guide:['Use unique numbered Session headings and include a plan under each heading.','Usa encabezados de sesión con números únicos y añade el plan debajo de cada uno.'],
  invalid_session_atlas_url:['Use an entry link from the public Kalvatar Atlas.','Usa un enlace a una ficha del Atlas público de Kalvatar.'],
  invalid_session_image:['Choose an image attached to this session.','Elige una imagen adjunta a esta sesión.'],
  session_exists:['That session is already prepared. Open it from Session drafts.','Esa sesión ya está preparada. Ábrela desde Borradores de sesión.'],
  session_not_found:['That session is unavailable.','Esa sesión no está disponible.'],
  session_card_not_found:['That card is unavailable.','Esa tarjeta no está disponible.'],
  session_needs_recap:['Write a recap before publishing.','Escribe el resumen antes de publicarlo.'],
  session_number_mismatch:['This file belongs to a different session number.','El archivo corresponde a otro número de sesión.'],
  session_too_large:['Shorten the document or split it into smaller files.','Acorta el documento o divídelo en archivos más pequeños.'],
  session_busy:['Wait for the current save to finish.','Espera a que termine el guardado en curso.'],
  save_session_first:['Save the edits in the form before loading the JSON.','Guarda los cambios del formulario antes de cargar el JSON.'],
  adventure_too_large:['This adventure exceeds the allowed size. Shorten the recaps and notes.','La aventura supera el tamaño permitido. Acorta los resúmenes y apuntes.'],
  invitation_closed:['This invitation has been closed. Ask the DM for a new link.','Esta invitación se cerró. Pide un enlace nuevo al DM.'],
  invitation_expired:['This invitation expired. Ask the DM for a new link.','Esta invitación venció. Pide un enlace nuevo al DM.'],
  standing_conflict:['Standing changed. Review the current rank and submit again.','La reputación cambió. Revisa el rango actual y vuelve a guardar.'],
  standing_unchanged:['Choose a different rank to record a change.','Elige otro rango para registrar un cambio.'],
  invalid_email:['Enter the email the player uses to sign in.','Escribe el correo con el que inicia sesión el jugador.'],
  invitation_account_mismatch:['This invitation belongs to another account. Sign in with the invited email.','Esta invitación pertenece a otra cuenta. Entra con el correo invitado.']
 });
 Object.assign(errors,{invalid_music_url:['Use an HTTPS link from Spotify, YouTube, Apple Music, SoundCloud or Bandcamp.','Usa un enlace HTTPS de Spotify, YouTube, Apple Music, SoundCloud o Bandcamp.'],music_limit:['This campaign reached its music-link limit.','Esta campaña llegó al límite de enlaces de música.']});
 function signInLink(viewer, fallback=L('Sign in with ChatGPT','Iniciar sesión con ChatGPT'), fallbackClass='button',changeAccount=false){
  if(viewer.auth_provider!=='google')return `<a class="${fallbackClass}" target="_top" href="${H(viewer.sign_in)}">${H(fallback)}</a>`;
  const messages={
   unavailable:L('Google sign-in is temporarily unavailable.','El acceso con Google no está disponible por ahora.'),
   expired:L('Your sign-in expired. Try again to continue.','Tu solicitud de acceso caducó. Vuelve a intentarlo.'),
   cancelled:L('Sign-in was canceled.','Se canceló el inicio de sesión.'),
   failed:L('Google could not sign you in. Try again.','No se pudo iniciar sesión con Google. Vuelve a intentarlo.'),
  };
  const url=new URL(location.href),status=url.searchParams.get('atlas_auth');
  const feedback=Object.hasOwn(messages,status)?messages[status]:'';
  if(feedback){
   url.searchParams.delete('atlas_auth');
   history.replaceState(history.state,'',url);
  }
  return `<div class="google-sign-in">
   <a href="${H(viewer.sign_in)}" class="google-sign-in-button">
    <img src="https://developers.google.com/static/identity/images/g-logo.png" alt="" width="18" height="18" referrerpolicy="no-referrer">
    ${changeAccount?L('Choose another Google account','Elegir otra cuenta de Google'):L('Continue with Google','Continuar con Google')}
   </a>${feedback?`<p class="campaign-status" role="status">${H(feedback)}</p>`:''}
  </div>`;
 }
 const tags={shared:()=>L('Shared with the table','Toda la mesa'),private:()=>L('Only you','Solo tú'),'player-dm':()=>L('You and the DM','Tú y el DM'),dm:()=>L('DM only','Solo DM')};
 const tag=v=>tags[v]?.()||v;
 const makeLink=(entry,label)=>Pack2.canRead(entry)&&byId[entry]?`<a class="wiki-link" href="#entry/${H(entry)}">${H(label||byId[entry].title)}</a>`:H(label||byId[entry]?.title||entry);
 function rich(body){
  const names=new Map(entries.flatMap(e=>[e.title,...(e.aliases||[])].map(n=>[fold(n).replace(/^the /,''),e.id])));let last=0,out='';const re=/\[\[([^\]\n]{1,200})\]\]|https?:\/\/[^\s<>]+/g;
  for(const m of body.matchAll(re)){out+=H(body.slice(last,m.index));if(m[1]){const [key,label]=m[1].split('|');const entry=key.startsWith('entry:')?key.slice(6):names.get(fold(key).replace(/^the /,''));out+=entry?makeLink(entry,label||byId[entry]?.title||key):H(label||key)}else{let url=m[0];try{const u=new URL(url);out+=['https:','http:'].includes(u.protocol)?`<a class="wiki-link" target="_blank" rel="noopener noreferrer" href="${H(u.href)}">${H(url)}</a>`:H(url)}catch{out+=H(url)}}last=m.index+m[0].length}
  return (out+H(body.slice(last))).replace(/\n/g,'<br>');
 }
 function page(title,intro,body,{immersive=false,scope='',chrome=''}={}){
  setNavigation('campaigns');
  document.title=title+' | Kalvatar';
  $('#breadcrumb').innerHTML=`<a href="#campaigns">${L('Campaigns','Campañas')}</a><span>/</span>${H(title)}`;
  $('#content').innerHTML=`<div class="content-wrap campaign-space${immersive?' campaign-adventure-view':''}" ${scope?`data-campaign-scope="${scope}"`:''}>
   ${chrome}${immersive?'':`<header class="campaign-page-header">
    ${chrome?'':`<p class="eyebrow">KALVATAR / ${L('THE CAMPAIGN JOURNALS','LAS BITÁCORAS DE CAMPAÑA')}</p>`}
    <h1>${H(title)}</h1>${intro?'<p>'+H(intro)+'</p>':''}
   </header>`}${body}</div>`;
  window.scrollTo({top:0,behavior:'instant'});
 }
 function loading(){page(L('Opening the journal…','Abriendo la bitácora…'),L('Finding your table.','Buscando tu mesa.'),'<div class="campaign-loading" role="status">✦</div>')}
 function failPage(e){
  const restricted=e.code==='campaign_not_found';
  page(restricted?L('Table access','Acceso a la mesa'):L('The journal is unavailable','La bitácora no está disponible'),
   restricted?L('The DM’s invitation gives you access to the game.','La invitación del DM te da acceso a la partida.'):errorText(e),
   `<div class="campaign-directory-actions">
     ${restricted?`<a class="button" href="#use-invitation">${L('I have an invitation','Tengo una invitación')}</a>`:''}
     ${e.code==='invitation_account_mismatch'&&session?signInLink(session,L('Use another account','Usar otra cuenta'),'button',true):''}
     ${['invitation_invalid','invitation_closed','invitation_expired'].includes(e.code)?`<a class="button" href="#use-invitation">${L('Open another invitation','Abrir otra invitación')}</a>`:''}
     <a class="text-link" href="#campaigns">${L('Back to campaigns','Volver a Campañas')}</a>
    </div>`);
 }
 async function getSession(){session=await api('/api/session?return_to='+encodeURIComponent('/'+location.hash));if(Pack2.campaign?.server&&Pack2.campaign.user_id!==session.user?.id)Pack2.clearServer();return session}
 function signIn(){
  page(L('Campaigns','Campañas'),
   L('Keep your characters, private notes, and shared adventures together.','Reúne tus personajes, notas privadas y aventuras compartidas.'),
   `<div class="campaign-welcome"><div class="campaign-welcome-mark" aria-hidden="true">${icon('compass')}</div>
     <div><h2>${L('Your Kalvatar account','Tu cuenta de Kalvatar')}</h2>
      ${signInLink(session)}
      <p class="campaign-fine">${L('Join a table with an invitation from the DM.','Únete a la partida con una invitación del DM.')}</p>
     </div>
    </div>
    <div class="campaign-directory-actions">
     <a class="text-link" href="#campaigns">${L('Read the public journals','Leer las bitácoras públicas')}</a>
     <a class="text-link" href="#use-invitation">${L('I have an invitation','Tengo una invitación')}</a>
    </div>`);
 }
 async function signed(){await getSession();if(!session.user){signIn();return false}if(!session.storage_ready){const e=Error();e.code='storage_unavailable';throw e}return true}
 function account(){
  const logout=L('Sign out','Cerrar sesión');
  const signOut=session.auth_provider==='google'
   ?`<form method="post" action="${H(session.sign_out)}"><button class="text-link" data-signout type="submit">${logout}</button></form>`
   :`<a data-signout target="_top" href="${H(session.sign_out)}">${logout}</a>`;
  return `<div class="campaign-account"><span>${H(session.user.name)}${session.can_manage_campaigns?` · <small class="campaign-role">${L('Campaign DM','DM de campañas')}</small>`:''}</span><a href="#account">${L('My profile','Mi perfil')}</a>${signOut}</div>`;
 }
 const isStormCampaign=c=>c.id==='table_year_of_the_storm';
 const presets={goldwind:['kalvatar','goldwind','merla-ciel-tealeaf','mako-rodis-patches','coralie-calloway','heartland','humans','travel','calendar','coinage','hunters','companions','hospitality'],top:['kalvatar','goldwind','heartland','lucy-grant','possum','avalan-grant','albion-tempest','karnivool','brag','emma-lindholm','andy-lodge-clerk','house-aldermere','hunters','hunter-companies','hunters-citadel','the-ranking','reckoners-hall','ecler','tenants','bells-and-watches','travel','calendar','coinage','companions','hospitality'],storm:['robin-faust','crys','araye-moss','kalvatar','travel','calendar','coinage','king-tide','hunters','companions','hospitality','sea-pacts']};
 function directoryCard(c,publicEntry=null){
  const member=c.role==='dm'||c.role==='player';
  const root='#table/'+H(c.id);
  const recap=publicEntry?.latest_session;
  const summary=publicEntry?.description||(member?c.description:'');
  const short=summary?.length>250?summary.slice(0,247)+'…':summary;
  const role=c.role==='dm'?'DM':c.role==='player'?L('Player','Jugador'):L('Public reading','Lectura pública');
  return `<article class="campaign-table-card campaign-directory-card${isStormCampaign(c)?' campaign-table-storm':''}">
   <span class="campaign-directory-badge">${role}${c.archived?' · '+L('Archived','Archivada'):''}</span>
   <h3>${H(c.name)}</h3>
   ${short?`<p>${H(short)}</p>`:''}
   <footer>
    <a class="campaign-directory-read" href="${root}/adventure">${member?L('Open my table','Abrir mi mesa'):L('Read the adventure','Leer aventura')}</a>
    ${recap?`<a href="${root}/sessions/${recap}">${L('Recap','Resumen')} · ${L('Session','Sesión')} ${recap}</a>`:''}
    ${c.role==='dm'&&!c.archived?`<a href="${root}/members?invite=1">${L('Invite to the table','Invitar a la partida')}</a>`:''}
   </footer>
  </article>`;
 }
 async function hub(ticket){
  await getSession();
  if(ticket!==serial)return;
  const [journal,access]=await Promise.all([
   api('/api/public-campaigns'),
   session.user?api('/api/campaigns'):null,
  ]);
  if(ticket!==serial)return;
  const mine=access?.campaigns??[];
  const canManage=session.can_manage_campaigns===true;
  const myIds=new Set(mine.map(c=>c.id));
  const publicById=new Map(journal.campaigns.map(c=>[c.id,c]));
  const otherJournals=journal.campaigns.filter(c=>!myIds.has(c.id));
  const setup=canManage?`<section id="new-table-panel" hidden class="campaign-panel"><h2>${L('New campaign','Nueva campaña')}</h2>
   <form id="new-table"><label>${L('Campaign name','Nombre de la campaña')}<input name="name" required maxlength="100"></label>
   <label>${L('A few words for the invitation','Unas palabras para la invitación')}<textarea name="description" rows="3" maxlength="3000"></textarea></label>
   <label>${L('First discoveries','Primeros descubrimientos')}<select name="preset">
    <option value="goldwind">${L('Begin in Goldwind','Comenzar en Goldwind')}</option>
    <option value="storm">The Year of the Storm</option>     <option value="top">Our Way to the Top!</option>
    <option value="empty">${L('An uncharted beginning','Un comienzo sin cartografiar')}</option>
    ${Pack2.campaign&&!Pack2.campaign.server?`<option value="legacy">${L('Use my current discovery list','Usar mi lista actual de descubrimientos')}</option>`:''}
   </select></label>${formStatus()}<button class="button" type="submit">${L('Create my table','Crear mi mesa')}</button></form>
  </section>`:'';

  page(L('Campaigns','Campañas'),
   L('Follow the adventures and recaps published by the DM. An invitation gives you a seat at the table.',
    'Sigue las aventuras y los resúmenes que publica el DM. Con una invitación puedes unirte a la partida.'),
   (session.user?account():'')+`<div class="campaign-directory-actions">
    <a class="button" href="#use-invitation">${L('I have an invitation','Tengo una invitación')}</a>
    ${session.user?`<a class="text-link" href="#characters">${L('My characters','Mis personajes')}</a>`:
      signInLink(session,L('Sign in','Iniciar sesión'),'text-link')}
    ${canManage?`<button class="text-link" type="button" id="new-table-toggle" aria-expanded="false" aria-controls="new-table-panel">${L('Create campaign','Crear campaña')}</button>`:''}
   </div>${setup}
   ${mine.length?`<section class="campaign-directory"><h2>${L('Your tables','Tus mesas')}</h2>
    <div class="campaign-table-grid">${mine.map(c=>directoryCard(c,publicById.get(c.id))).join('')}</div></section>`:''}
   ${otherJournals.length||!mine.length?`<section class="campaign-directory"><h2>${L('Public journals','Bitácoras públicas')}</h2>
    <div class="campaign-table-grid">${otherJournals.map(c=>directoryCard(c,c)).join('')||
      `<div class="campaign-empty"><p>${L('Published adventures will appear here.','Las aventuras aparecerán aquí al publicarse.')}</p></div>`}</div></section>`:''}`);
  if(!canManage)return;
  const panel=$('#new-table-panel'),form=$('#new-table'),toggle=$('#new-table-toggle');
  toggle.onclick=()=>{
   panel.hidden=!panel.hidden;
   toggle.setAttribute('aria-expanded',String(!panel.hidden));
   if(!panel.hidden)form.querySelector('input').focus();
  };
  form.onsubmit=e=>{
   e.preventDefault();submit(form,async()=>{
    const f=new FormData(form),preset=f.get('preset');
    const unlocked=preset==='legacy'?Pack2.campaign.unlocked:preset==='empty'?[]:presets[preset];
    const result=await api('/api/campaigns','POST',{name:f.get('name'),description:f.get('description'),unlocked});
    location.hash='table/'+result.id+'/adventure/edit';
   });
  };
 }
 async function openTable(c,{canReadPublicly,view,ticket}){
  const preview=session.can_manage_campaigns===true?view:null;
  if(session.user&&view!=='public'){
   try{
    const result=await api(base(c));
    if(ticket!==serial)return;
    table={...result.campaign,featured_music:result.featured_music,preview};
    members=result.members;
    Pack2.activateServer({...table,user_id:session.user.id});
    return;
   }catch(error){
    if(!canReadPublicly||error.code!=='campaign_not_found')throw error;
   }
  }
  let campaign;
  try{
   ({campaign}=await api(publicBase(c)));
  }catch(error){
   if(preview!=='public'||error.code!=='public_campaign_not_found')throw error;
   const {campaign:privateCampaign}=await api(base(c));
   campaign={id:privateCampaign.id,archived:privateCampaign.archived,unpublished:true};
  }
  if(ticket!==serial)return;
  table={...campaign,role:'spectator',preview};
  members=[];
  Pack2.clearServer();
 }
 function useInvitation(){
  page(L('Join a campaign','Unirse a una campaña'),
   L('Paste the invitation you received from the DM.','Pega el enlace de invitación que te compartió el DM.'),
   `<form class="campaign-panel campaign-invite-entry" id="campaign-invite-entry">
    <label>${L('Invitation link','Enlace de invitación')}
     <input name="invitation" type="text" required maxlength="600" autocomplete="off" spellcheck="false">
    </label>${formStatus()}<div class="campaign-actions">
     <button type="submit" class="button">${L('Open invitation','Abrir invitación')}</button>
     <a class="text-link" href="#campaigns">${L('Back to campaigns','Volver a Campañas')}</a>
    </div>
   </form>`);
  const form=$('#campaign-invite-entry');
  form.onsubmit=event=>{
   event.preventDefault();
   const value=form.elements.invitation.value.trim();
   let token=/^[a-f0-9]{48}$/.test(value)?value:'';
   if(!token){
    try{
     const url=new URL(value,location.href);
     if(url.origin===location.origin)token=/^#join\/([a-f0-9]{48})$/.exec(url.hash)?.[1]||'';
    }catch{}
   }
   if(token)location.hash='join/'+token;
   else status(form.querySelector('[data-form-status]'),
    L('Paste the campaign invitation link or its code.','Pega el enlace de invitación a la partida o su código.'),true);
  };
 }

 const sharedTabs=[
  ['adventure','Adventure','Aventura'],['sessions','Sessions','Sesiones'],['board','Forum & notes','Foro y apuntes'],
  ['ledger','Shared ledger','Registro compartido'],
  ['characters','Characters','Personajes'],['company','Company','Compañía'],['music','Soundtrack','Banda sonora'],
  ['discoveries','Atlas references','Referencias del Atlas'],
 ];
 const dmTabs=[
  ['guide','Campaign guide','Guía de campaña'],['session-workshop','Prepare sessions','Preparar sesiones'],['adventure/edit','Edit adventure','Editar aventura'],
  ['dm','DM notebook','Cuaderno del DM'],['chart','Discoveries to share','Descubrimientos por compartir'],
  ['members','Members & invitations','Miembros e invitaciones'],['settings','Settings','Ajustes'],
 ];
 const privateTabs=new Set(dmTabs.map(([path])=>path));
 const lockMark='<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M7 11V8a5 5 0 0 1 10 0v3"/><rect x="5" y="11" width="14" height="10" rx="2"/></svg>';
 const tableMark='<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><circle cx="9" cy="7" r="3"/><path d="M3 20v-2a6 6 0 0 1 12 0v2M16 5a3 3 0 0 1 0 6m2 3a5 5 0 0 1 3 4v2"/></svg>';
 const audience=scope=>({
  table:L('Visible to the table','Visible para la mesa'),
  dm:L('DM only','Solo DM'),
  personal:L('Only you','Solo tú'),
  'player-dm':L('Author and DM','Autor y DM'),
 })[scope];
 function previewNav(tab){
  const root='#table/'+table.id;
  const audience=L('Journal audience','Audiencia de la bitácora');
  const target=location.hash.split('?')[0].split('/')[3];
  const path=tab==='sessions'&&/^[1-9]\d{0,3}$/.test(target||'')?'sessions/'+target:tab;
  const editor=tab==='sessions'?path.replace('sessions','session-workshop'):table.archived?'guide':'adventure/edit';
  const link=(view,label)=>`<a href="${root}/${path}?view=${view}" ${table.preview===view?'aria-current="page"':''}>${label}</a>`;
  return `<div class="campaign-room-chrome no-print">
   <div class="campaign-room-preview">
    <strong>${L('Journal preview','Vista previa de la bitácora')}</strong>
    <a class="text-link" href="${root}/${editor}">${L('Back to the DM room','Volver a la Sala del DM')}</a>
   </div>
   <nav class="campaign-tabs" aria-label="${audience}">
    ${link('player',L('Players','Jugadores'))}
    ${link('public',L('Public readers','Público'))}
   </nav>
   <nav class="campaign-tabs" aria-label="${L('Journal sections','Secciones de la bitácora')}">
    ${sharedTabs.slice(0,2).map(([id,en,es])=>`<a href="${root}/${id}?view=${table.preview}" ${tab===id?'aria-current="page"':''}>${L(en,es)}</a>`).join('')}
   </nav>
  </div>`;
 }
 function tableNav(tab,{scope,mode}){
  if(table.preview)return previewNav(tab);
  const root='#table/'+table.id;

  const tabLink=([id,en,es])=>`<a href="${root}/${id}" ${id===tab?'aria-current="page"':''}>${L(en,es)}</a>`;
  const modeLink=(id,path,label,mark)=>`<a class="campaign-room-switch" data-room="${id}" href="${root}/${path}" ${id===mode?'aria-current="true"':''}>${mark}${label}</a>`;
  const title=L('Who can read this page','Quién puede leer esta página');
  if(!canPlay())return `<div class="campaign-room-chrome campaign-public-chrome no-print">
   <div class="campaign-table-heading">
    <a class="campaign-table-back" href="#campaigns">${L('Campaigns','Campañas')}</a>
    <span class="campaign-table-name">${H(table.name)}</span>
    <span class="campaign-audience">${tableMark}${L('Public reading','Lectura pública')}</span>
   </div>
   <nav class="campaign-tabs" aria-label="${L('Public journal sections','Secciones de la bitácora pública')}">
    ${sharedTabs.slice(0,2).map(tabLink).join('')}
    ${!table.archived?`<a class="campaign-public-join" href="#use-invitation">${L('I have an invitation','Tengo una invitación')}</a>`:''}
   </nav>
  </div>`;
  return `<div class="campaign-room-chrome no-print">
   <div class="campaign-table-heading">
    <a class="campaign-table-back" href="#campaigns">${L('Campaigns','Campañas')}</a>
    <span class="campaign-table-name">${H(table.name)}</span>
    <div class="campaign-viewer-tools">
     <span class="campaign-audience" title="${title}" aria-label="${title}: ${audience(scope)}">
      ${scope==='table'?tableMark:lockMark}<span data-campaign-audience-label>${audience(scope)}</span>
     </span>
     ${isDm()&&mode==='dm'?`<a class="text-link" href="${root}/${tab==='session-workshop'?'sessions':'adventure'}?view=player">${L('Preview journal','Vista previa de la bitácora')}</a>`:''}
     ${isDm()&&!table.archived&&tab!=='members'?`<a class="campaign-invite-action" href="${root}/members?invite=1">${L('Invite to the table','Invitar a la partida')}</a>`:''}
     ${isDm()&&!table.archived? `<details class="campaign-presence" data-campaign-presence>
      <summary>${tableMark}<span>${L('Players online','Jugadores en línea')}</span><b data-viewer-count hidden></b></summary>
      <div class="campaign-presence-pop"><strong>${L('Viewing the shared table','Viendo la mesa compartida')}</strong>
       <p data-viewer-status role="status">${L('Checking presence…','Consultando presencia…')}</p>
       <ul data-viewer-list></ul>
      </div>
     </details>`:''}
    </div>
   </div>
   <nav class="campaign-room-switches" aria-label="${L('Campaign spaces','Espacios de campaña')}">
     ${modeLink('table','adventure',L('Shared table','Mesa compartida'),tableMark)}
     ${modeLink('personal','notes',L('My notes','Mis notas'),lockMark)}
     ${isDm()?modeLink('dm','guide',L('DM room','Sala del DM'),lockMark):''}
     <button class="text-link campaign-full-atlas" type="button" data-leave-reading>${L('Full atlas','Atlas completo')}</button>
    </nav>
    ${mode==='personal'?'':`<nav class="campaign-tabs" aria-label="${L('Campaign sections','Secciones de campaña')}">${(mode==='dm'?dmTabs:sharedTabs).filter(([id])=>!table.archived||id!=='adventure/edit').map(tabLink).join('')}</nav>`}
   ${!isDm()&&!table.archived&&tab==='adventure'?`<p class="campaign-presence-disclosure">${L('Your DM can see when you have the shared table open.','El DM puede ver cuándo tienes abierta la mesa compartida.')}</p>`:''}
   ${table.archived?`<p class="campaign-archive-notice">${L('Archived campaign','Campaña archivada')}</p>`:''}
  </div>
  ${scope==='table'&&table.featured_music?`<div class="campaign-score"><span aria-hidden="true">♫</span><div>
   <span class="eyebrow">${L('FEATURED BY THE DM','DESTACADA POR EL DM')}</span>
   <a target="_blank" rel="noopener noreferrer" href="${H(table.featured_music.url)}">${H(table.featured_music.title)}</a>
   <small>${H(table.featured_music.provider)}${table.featured_music.scene?' · '+H(table.featured_music.scene):''}</small>
  </div></div>`:''}`;
 }
 function watchPresence(scope){
  stopPresence();
  if(table.preview||!canPlay()||table.archived||(!isDm()&&scope!=='table'))return;
  const region=$('[data-campaign-presence]'),root=base(table.id)+'/presence';
  const canRead=Boolean(region);
  let alive=true,pending=false;
  const tick=async()=>{
   if(!alive||pending||document.visibilityState!=='visible')return;
   pending=true;
   try{
    const data=await api(root,canRead?'GET':'POST');
    if(!alive||!region?.isConnected)return;
    const count=region.querySelector('[data-viewer-count]');
    count.hidden=false;
    count.textContent=String(data.viewers.length);
    region.querySelector('[data-viewer-status]').textContent=data.viewers.length?'':L('No players are viewing the table right now.','Ahora mismo no hay jugadores viendo la mesa.');
    region.querySelector('[data-viewer-list]').innerHTML=data.viewers.map(v=>`<li>${H(v.name)}</li>`).join('');
   }catch(e){
    if(alive&&region?.isConnected){
     region.querySelector('[data-viewer-count]').hidden=true;
     region.querySelector('[data-viewer-list]').replaceChildren();
     region.querySelector('[data-viewer-status]').textContent=L('Presence unavailable.','Presencia no disponible.');
    }
   }finally{
    pending=false;
   }
  };
  const timer=setInterval(tick,25000);
  document.addEventListener('visibilitychange',tick);
  stopPresence=()=>{
   alive=false;
   clearInterval(timer);
   document.removeEventListener('visibilitychange',tick);
  };
  tick();
 }
 function tablePage(title,intro,body,tab,immersive=false,options={}){
  const mode=options.mode||(privateTabs.has(tab)?'dm':tab==='notes'?'personal':'table');
  const scope=options.scope||mode;
  page(title,intro,body,{immersive,scope,chrome:tableNav(tab,{scope,mode})});
  watchPresence(scope);
 }
 const topicCard=t=>`<a class="forum-topic ${t.archived?'archived':''}" href="#thread/${table.id}/${t.id}"><div><span class="eyebrow">${t.pinned?'✦ '+L('PINNED','FIJADO')+' · ':''}${H(tag(t.visibility))}${t.session?' · '+H(t.session):''}</span><h3>${H(t.title)}</h3><p>${H(t.body.replace(/\[\[(?:entry:)?([^|\]]+)(?:\|([^\]]+))?\]\]/g,(_,id,label)=>label||byId[id]?.title||id).slice(0,190))}${t.body.length>190?'…':''}</p><span class="forum-topic-by">${H(t.author_name)} · ${date(t.updated_at)}</span></div><span class="forum-topic-replies">${t.reply_count||0}<small>${Number(t.reply_count)===1?L('reply','respuesta'):L('replies','respuestas')}</small></span></a>`;
 async function topicList(tab){topics=(await api(base(table.id)+'/topics')).topics;const title=tab==='board'?L('The table’s notes & forum','Apuntes y foro de la mesa'):tab==='dm'?L('The DM notebook','El cuaderno del DM'):L('My notes','Mis notas');const intro=tab==='board'?L('Share session notes, clues and files. Everyone at the table can read and reply.','Comparte apuntes de sesión, pistas y archivos. Toda la mesa puede leer y responder.'):tab==='dm'?L('Your DM notes and the notes players chose to share with you.','Tus notas de DM y las notas que los jugadores eligieron compartir contigo.'):(isDm()?L('Your personal notes are visible only to your account.','Solo tu cuenta puede leer tus notas personales.'):L('Keep notes for yourself or share a specific note privately with the DM.','Guarda notas para ti o comparte una nota concreta en privado con el DM.'));tablePage(title,intro,`<div class="campaign-toolbar"><label class="campaign-search-label">${L('Find a note or topic','Busca una nota o un tema')}<input id="forum-search" type="search"></label><button class="text-link" id="refresh-forum">${L('Refresh','Actualizar')} ↻</button><a class="button" href="#table/${table.id}/${tab==='board'?'new-thread':tab==='dm'?'new-dm':'new-note'}">${tab==='board'?L('New topic','Nuevo tema'):L('New note','Nueva nota')} +</a></div><label class="campaign-check-small"><input id="show-archived" type="checkbox">${L('Show archived','Mostrar archivados')}</label><div id="forum-topics"></div>`,tab);const draw=()=>{const q=fold($('#forum-search').value);const filtered=topics.filter(t=>!t.is_guide&&(tab==='board'?t.kind==='thread':tab==='dm'?t.visibility==='dm'||(t.visibility==='player-dm'&&t.author_id!==session.user.id):t.kind==='note'&&t.author_id===session.user.id&&t.visibility!=='dm')&&($('#show-archived').checked||!t.archived)&&fold(t.title+' '+t.body+' '+t.author_name+' '+t.session).includes(q));$('#forum-topics').innerHTML=filtered.map(topicCard).join('')||`<div class="campaign-empty"><p>${L('No pages here yet. Start with a first note.','Todavía no hay páginas aquí. Empieza con una primera nota.')}</p></div>`};$('#forum-search').oninput=draw;$('#show-archived').onchange=draw;$('#refresh-forum').onclick=()=>refresh();draw()}
 const field=(name,label,value='',type='text',extra='')=>`<label>${label}<input name="${name}" type="${type}" value="${H(value)}" ${extra}></label>`;
 const entryMention=entry=>`[[entry:${entry.id}|${entry.title}]]`;
 function referenceKind(entry){
  if(regions.some(region=>region.id===entry.id))return 'region';
  if(entry.category==='place')return 'place';
  if(entry.category==='folk')return 'npc';
  if(entry.category==='outlaws'&&entry.facts.some(([label])=>/^(bounty|recompensa|known as|conocid[oa] como|fell|cayó)$/i.test(label)))return 'npc';
  return 'other';
 }
 function findReferences(query='',kind=''){
  const q=fold(query.trim());
  return entries.filter(e=>Pack2.canRead(e.id)&&(!kind||referenceKind(e)===kind)&&
   fold([e.title,...(e.aliases||[]),e.region,Pack2.text(e.region)].join(' ')).includes(q))
   .sort((a,b)=>a.title.localeCompare(b.title,Pack2.language));
 }
 function referenceFilters(){
  return `<div class="campaign-reference-filters">
   <label>${L('Find an entry','Busca una entrada')}<input data-reference-search type="search" autocomplete="off" placeholder="${L('Name or region','Nombre o región')}"></label>
   <label>${L('Type','Tipo')}<select data-reference-kind>
    <option value="">${L('All entries','Todas las entradas')}</option>
    <option value="npc">${L('NPCs','PNJ')}</option>
    <option value="region">${L('Regions','Regiones')}</option>
    <option value="place">${L('Places','Lugares')}</option>
    <option value="other">${L('Other entries','Otras entradas')}</option>
   </select></label>
  </div>`;
 }
 function mentionEditor(name,value,max=50000,label=L('Text','Texto'),rows=10){
  return `<div class="mention-editor">
   <label>${H(label)}<textarea name="${name}" rows="${rows}" maxlength="${max}" data-mentions>${H(value||'')}</textarea></label>
   <div class="mention-suggestions" role="listbox" hidden></div>
   <details class="campaign-reference-picker"><summary>${L('Link an Atlas entry','Enlazar entrada del Atlas')}</summary>
    ${referenceFilters()}<ul data-reference-results></ul><p class="campaign-fine" data-reference-status role="status"></p>
   </details>
   <p class="campaign-fine">${L('Type [[ for suggestions while writing. Web addresses also become links.','Escribe [[ para ver sugerencias mientras escribes. Las direcciones web también se convierten en enlaces.')}</p>
  </div>`;
 }
 function mentions(root){
  root.querySelectorAll('[data-mentions]').forEach(area=>{
   const wrap=area.closest('.mention-editor'),box=wrap.querySelector('.mention-suggestions');
   const picker=wrap.querySelector('.campaign-reference-picker');
   const search=picker.querySelector('[data-reference-search]'),kind=picker.querySelector('[data-reference-kind]');
   const results=picker.querySelector('[data-reference-results]'),notice=picker.querySelector('[data-reference-status]');
   let chosen=0,list=[],match=null;
   const show=()=>{
    box.hidden=!list.length;
    box.innerHTML=list.map((e,i)=>`<button type="button" role="option" aria-selected="${i===chosen}" data-mention-id="${H(e.id)}">${H(e.title)}<small>${H(Pack2.text(e.region))}</small></button>`).join('');
   };
   const draw=()=>{
    match=/\[\[([^\]\n]{0,80})$/.exec(area.value.slice(0,area.selectionStart));
    if(!match||picker.open){box.hidden=true;return}
    list=findReferences(match[1]).slice(0,7);chosen=0;show();
   };
   const insert=(id,start=area.selectionStart)=>{
    const entry=byId[id];if(!entry||!Pack2.canRead(id))return;
    const link=entryMention(entry);
    if(area.value.length-(area.selectionEnd-start)+link.length>area.maxLength){
     toast(L('Shorten the text to make room for the link.','Acorta el texto para hacer espacio para el enlace.'));return;
    }
    area.setRangeText(link,start,area.selectionEnd,'end');picker.open=false;area.focus();
    area.dispatchEvent(new Event('input',{bubbles:true}));
   };
   const insertSuggestion=id=>{if(match)insert(id,area.selectionStart-match[0].length)};
   area.addEventListener('input',draw);
   area.addEventListener('keydown',e=>{
    if(box.hidden)return;
    if(['ArrowDown','ArrowUp'].includes(e.key)){e.preventDefault();chosen=(chosen+(e.key==='ArrowDown'?1:list.length-1))%list.length;show()}
    if(e.key==='Enter'){e.preventDefault();insertSuggestion(list[chosen].id)}
    if(e.key==='Escape'){e.preventDefault();box.hidden=true}
   });
   box.addEventListener('mousedown',e=>e.preventDefault());
   box.onclick=e=>{const b=e.target.closest('[data-mention-id]');if(b)insertSuggestion(b.dataset.mentionId)};
   const drawPicker=()=>{
    const found=findReferences(search.value,kind.value);
    results.innerHTML=found.slice(0,8).map(e=>`<li><button type="button" data-add-reference="${H(e.id)}">${H(e.title)}<small>${H(Pack2.text(e.region))}</small></button></li>`).join('');
    notice.textContent=!found.length?L('No discovered entries match.','Ninguna entrada descubierta coincide.'):
     found.length>8?L('Refine your search to see more matches.','Afina la búsqueda para encontrar más coincidencias.'):'';
   };
   picker.addEventListener('toggle',()=>{if(picker.open){box.hidden=true;drawPicker();search.focus()}});
   search.oninput=drawPicker;kind.onchange=drawPicker;
   search.onkeydown=e=>{if(e.key==='Enter')e.preventDefault()};
   results.onclick=e=>{const button=e.target.closest('[data-add-reference]');if(button)insert(button.dataset.addReference)};
  });
 }
 const draftKey=(kind,id)=>'kalvatar-cloud-draft-v1:'+session.user.id+':'+table.id+':'+kind+':'+id;
 function drafts(form,key,sourceVersion){let saved;try{saved=JSON.parse(localStorage.getItem(key)||'null')}catch{}if(saved&&saved.sourceVersion===sourceVersion){for(const [name,value]of Object.entries(saved.fields||{})){const el=form.elements.namedItem(name);if(el&&el.type!=='checkbox')el.value=value}status(form.querySelector('[data-form-status]'),L('An unfinished draft was restored from this browser.','Se recuperó un borrador pendiente de este navegador.'))}form.addEventListener('input',()=>{const fields=Object.fromEntries(new FormData(form));try{localStorage.setItem(key,JSON.stringify({fields,sourceVersion,at:Date.now()}))}catch{}})}
 async function editor(kind,existing=null,seed=''){
  const thread=existing?existing.kind==='thread':kind==='new-thread';
  const vis=existing?.visibility||(kind==='new-dm'?'dm':thread?'shared':'private');
  const tab=thread?'board':vis==='dm'?'dm':'notes';
  const scope=thread?'table':vis==='private'?'personal':vis;
  const title=existing?L('Edit this page','Editar esta página'):thread?L('Start a topic','Abre un tema'):L('A new note','Una nota nueva');
  const mayShare=!thread&&!isDm();
  tablePage(title,thread?L('Everyone at the table can read and reply.','Todos en la mesa pueden leer y responder.'):'',
   `<form id="topic-editor" class="campaign-panel">
    ${field('title',L('Title','Título'),existing?.title||'','text','required maxlength="160"')}
    ${field('session',L('Session or chapter (optional)','Sesión o capítulo (opcional)'),existing?.session||'','text','maxlength="80"')}
    ${mentionEditor('body',existing?.body||seed)}
    ${mayShare?`<label>${L('Who can read it?','¿Quién puede leerla?')}<select name="visibility">
     <option value="private" ${vis==='private'?'selected':''}>${tag('private')}</option>
     <option value="player-dm" ${vis==='player-dm'?'selected':''}>${tag('player-dm')}</option>
    </select></label>`:''}
    ${isDm()&&thread?`<label class="campaign-check-small"><input name="pinned" type="checkbox" ${existing?.pinned?'checked':''}>${L('Pin for the table','Fijar para la mesa')}</label>`:''}
    ${formStatus()}
    <div class="campaign-actions">
     <button class="button" type="submit">${L('Save online','Guardar en línea')}</button>
     <a class="text-link" href="${existing?'#thread/'+table.id+'/'+existing.id:'#table/'+table.id+'/'+tab}">${L('Back','Volver')}</a>
    </div>
   </form>`,tab,false,{scope,mode:vis==='player-dm'&&isDm()?'dm':undefined});
  const form=$('#topic-editor'),key=draftKey('topic',existing?.id||kind),visibility=form.elements.namedItem('visibility');
  drafts(form,key,existing?.version||0);
  mentions(form);
  if(visibility){
   const label=$('[data-campaign-audience-label]');
   const updateAudience=()=>{
    const reading=audience(visibility.value==='private'?'personal':'player-dm');
    label.textContent=reading;
    label.parentElement.setAttribute('aria-label',L('Who can read this page','Quién puede leer esta página')+': '+reading);
   };
   visibility.addEventListener('change',updateAudience);
   updateAudience();
  }
  form.onsubmit=e=>{
   e.preventDefault();
   submit(form,async()=>{
    const f=new FormData(form),body={title:f.get('title'),body:f.get('body'),session:f.get('session'),kind:thread?'thread':'note',visibility:f.get('visibility')||vis};
    if(isDm()&&thread)body.pinned=f.has('pinned')?1:0;
    const result=await api(base(table.id)+'/topics'+(existing?'/'+existing.id:''),existing?'PATCH':'POST',{...body,...(existing?{version:existing.version}:{})});
    try{localStorage.removeItem(key)}catch{}
    location.hash='thread/'+table.id+'/'+(existing?.id||result.id);
   });
  };
 }
 const filesHtml=files=>files?.length?`<section class="campaign-attachments"><h3>${L('Attachments','Adjuntos')}</h3>${files.map(f=>`<a href="${H(f.url)}" target="_blank" rel="noopener">${f.content_type.startsWith('image/')?`<img src="${H(f.url)}" alt="${H(f.name)}" loading="lazy">`:'<span aria-hidden="true">▤</span>'}<span>${H(f.name)}<small>${(f.size/1024).toFixed(0)} KB ↗</small></span></a>`).join('')}</section>`:'';
 function uploadControl(type,parent){return `<label class="button campaign-upload">${type==='character'?L('Upload a portrait','Subir retrato'):L('Attach a file','Adjuntar archivo')}<input type="file" data-upload="${type}" data-parent="${parent}" accept="${type==='character'?'image/png,image/jpeg,image/webp':'image/png,image/jpeg,image/webp,application/pdf'}"></label><p class="campaign-fine">${type==='character'?L('PNG, JPEG or WebP, up to 5 MB.','PNG, JPEG o WebP, hasta 5 MB.'):L('Images up to 5 MB; PDF up to 10 MB. Attachments keep this page’s visibility.','Imágenes de hasta 5 MB; PDF de hasta 10 MB. Los adjuntos mantienen la visibilidad de esta página.')}</p><p data-upload-status role="status"></p>`}
 function bindUploads(onFile){document.querySelectorAll('[data-upload]').forEach(input=>input.onchange=async()=>{const file=input.files[0];if(!file)return;const statusEl=input.closest('section').querySelector('[data-upload-status]');input.disabled=true;try{const max=file.type==='application/pdf'?10*1024*1024:5*1024*1024;if(file.size>max){const e=Error();e.code='file_too_large';throw e}status(statusEl,L('Uploading…','Subiendo…'));const r=await fetch(base(table.id)+'/'+(({topic:'topics',reply:'replies',character:'characters'})[input.dataset.upload])+'/'+input.dataset.parent+'/files',{method:'POST',headers:{'x-kalvatar-request':'campaign-v1','content-type':file.type,'x-file-name':encodeURIComponent(file.name)},body:file,credentials:'same-origin'});const result=await r.json();if(!r.ok){const e=Error();e.code=result.error;throw e}await onFile(result.file)}catch(e){status(statusEl,errorText(e),true)}finally{input.disabled=false;input.value=''}})}
 async function revisionPanel(type,entity,container,afterRestore){const response=await api(base(table.id)+'/'+(type==='topic'?'topics':type==='reply'?'replies':'characters')+'/'+entity.id+'/history');container.innerHTML=`<h3>${L('Previous versions','Versiones anteriores')}</h3>${response.revisions.map((r,i)=>`<details><summary>${L('Version','Versión')} ${r.version} · ${H(r.editor_name)} · ${date(r.created_at)}</summary><div class="revision-preview">${type==='character'?`<h4>${H(r.snapshot.name)}</h4><p>${H(parseSheet(r.snapshot.sheet).story||'')}</p>`:`<h4>${H(r.snapshot.title||'')}</h4><p>${rich(r.snapshot.body||'')}</p>`}</div>${entity.can_edit&&!table.archived?`<button class="text-link" type="button" data-restore="${i}">${L('Restore as a new version','Restaurar como versión nueva')} ↺</button>`:''}</details>`).join('')||`<p>${L('There are no earlier versions yet.','Todavía no hay versiones anteriores.')}</p>`}`;container.querySelectorAll('[data-restore]').forEach(b=>b.onclick=async()=>{b.disabled=true;try{const old=response.revisions[Number(b.dataset.restore)].snapshot;let body=type==='character'?{name:old.name,sheet:parseSheet(old.sheet),portrait_id:old.portrait_id,archived:old.archived}:type==='topic'?{title:old.title,body:old.body,session:old.session,archived:old.archived,...(entity.author_id===session.user.id?{visibility:old.visibility}:{})}:{body:old.body,archived:old.archived};await api(base(table.id)+'/'+(type==='topic'?'topics':type==='reply'?'replies':'characters')+'/'+entity.id,'PATCH',{...body,version:entity.version});await afterRestore()}catch(e){toast(errorText(e));b.disabled=false}})}
 const parseSheet=s=>{if(typeof s==='object'&&s)return s;try{return JSON.parse(s)}catch{return {}}};
 async function threadPage(id,edit=false,raw=false){const response=await api(base(table.id)+'/topics/'+id),t=response.topic;
  if(!raw&&!edit&&window.KalvatarSharedLedger.isLedger(t)){location.hash='table/'+table.id+'/ledger/'+id;return}
  if(t.is_guide){if(!isDm())throw Object.assign(Error(),{code:'dm_only'});location.hash='table/'+table.id+'/guide/'+id;return}if(edit){if(!t.can_edit){const e=Error();e.code='author_only';throw e}return editor(null,t)}const files=response.files,posts=response.replies;tablePage(t.title,L('A page from your campaign journal.','Una página de la bitácora de tu campaña.'),`<article class="campaign-paper"><header><span class="visibility-badge">${H(tag(t.visibility))}</span><p class="campaign-byline">${H(t.author_name)} · ${date(t.created_at)}${t.session?' · '+H(t.session):''}${t.version>1?' · '+L('version','versión')+' '+t.version:''}</p><div class="campaign-actions">${t.can_edit&&!table.archived?`<a class="text-link" href="#thread/${table.id}/${id}/edit">${L('Edit','Editar')} ✎</a><button type="button" class="text-link" id="archive-topic">${t.archived?L('Restore page','Restaurar página'):L('Archive page','Archivar página')}</button>`:''}<button type="button" class="text-link" id="topic-history">${L('History','Historial')}</button><button type="button" class="text-link" id="export-topic">${L('Export page','Exportar página')}</button></div></header><div class="campaign-rich">${rich(t.body)}</div>${filesHtml(files)}${t.can_edit&&!table.archived?`<section class="attachment-upload">${uploadControl('topic',id)}</section>`:''}<div id="topic-history-panel" class="campaign-history"></div></article><section class="forum-replies"><div class="campaign-toolbar"><h2>${L('Around the table','Alrededor de la mesa')}</h2><button type="button" class="text-link" id="thread-refresh">${L('Refresh replies','Actualizar respuestas')} ↻</button></div>${posts.map(p=>`<article class="forum-reply ${p.archived?'archived':''}" id="reply-${p.id}"><header><strong>${H(p.author_name)}</strong><span>${date(p.created_at)}</span></header><div class="campaign-rich">${p.archived?`<em>${L('Archived reply','Respuesta archivada')}</em>`:rich(p.body)}</div>${p.archived?'':filesHtml(p.files)}${p.can_edit&&!p.archived&&!t.archived&&!table.archived?`<section class="attachment-upload">${uploadControl('reply',p.id)}</section>`:''}${p.can_edit&&!table.archived?`<div class="campaign-actions"><button class="text-link" type="button" data-edit-reply="${p.id}">${L('Edit','Editar')}</button><button class="text-link" type="button" data-archive-reply="${p.id}">${p.archived?L('Restore','Restaurar'):L('Archive','Archivar')}</button><button class="text-link" type="button" data-reply-history="${p.id}">${L('History','Historial')}</button></div>`:''}<div class="reply-editor-slot"></div><div class="campaign-history"></div></article>`).join('')||`<p>${L('The first reply is still to come.','La primera respuesta está por llegar.')}</p>`}${!t.archived&&!table.archived?`<form id="reply-form" class="campaign-panel"><h3>${L('Add your voice','Suma tu voz')}</h3>${mentionEditor('body','',20000)}${formStatus()}<button type="submit" class="button">${L('Post reply','Publicar respuesta')} →</button></form>`:`<p class="campaign-archived-note">${L('This page is archived.','Esta página está archivada.')}</p>`}</section>`,t.kind==='thread'?'board':t.visibility==='dm'?'dm':'notes',false,{
   scope:t.visibility==='shared'?'table':t.visibility==='private'?'personal':t.visibility,
   mode:t.visibility==='player-dm'&&isDm()?'dm':undefined,
  });$('#thread-refresh').onclick=()=>refresh();$('#export-topic').onclick=()=>download('kalvatar-note.json',{format:'kalvatar-note',version:1,title:t.title,body:t.body,session:t.session,visibility:t.visibility,replies:posts.map(p=>({author:p.author_name,body:p.body,created_at:p.created_at}))});$('#topic-history').onclick=async()=>{try{await revisionPanel('topic',t,$('#topic-history-panel'),refresh)}catch(e){toast(errorText(e))}};if($('#archive-topic'))$('#archive-topic').onclick=async()=>{try{await api(base(table.id)+'/topics/'+id,'PATCH',{version:t.version,archived:t.archived?0:1});refresh()}catch(e){toast(errorText(e))}};const form=$('#reply-form');if(form){mentions(form);const key=draftKey('reply',id);drafts(form,key,0);form.onsubmit=e=>{e.preventDefault();submit(form,async()=>{await api(base(table.id)+'/topics/'+id+'/replies','POST',{body:new FormData(form).get('body')});try{localStorage.removeItem(key)}catch{}refresh()})}}
  document.querySelectorAll('[data-edit-reply]').forEach(b=>b.onclick=()=>{const p=posts.find(p=>p.id===b.dataset.editReply),slot=$('#reply-'+p.id+' .reply-editor-slot');slot.innerHTML=`<form>${mentionEditor('body',p.body,20000)}${formStatus()}<button class="button" type="submit">${L('Save reply','Guardar respuesta')}</button></form>`;const f=slot.querySelector('form');mentions(f);f.onsubmit=e=>{e.preventDefault();submit(f,async()=>{await api(base(table.id)+'/replies/'+p.id,'PATCH',{version:p.version,body:new FormData(f).get('body')});refresh()})}});
  document.querySelectorAll('[data-archive-reply]').forEach(b=>b.onclick=async()=>{const p=posts.find(p=>p.id===b.dataset.archiveReply);try{await api(base(table.id)+'/replies/'+p.id,'PATCH',{version:p.version,archived:p.archived?0:1});refresh()}catch(e){toast(errorText(e))}});
  document.querySelectorAll('[data-reply-history]').forEach(b=>b.onclick=async()=>{const p=posts.find(p=>p.id===b.dataset.replyHistory);try{await revisionPanel('reply',p,$('#reply-'+p.id+' .campaign-history'),refresh)}catch(e){toast(errorText(e))}});bindUploads(async()=>refresh());
 }
 const sheetFields=[['manual_summary',()=>L('Manual values','Valores manuales')],['subclass',()=>L('Subclass','Subclase')],['rules_source',()=>L('Rules source','Fuente de reglas')],['attacks',()=>L('Attacks','Ataques')],['proficiencies',()=>L('Proficiencies','Competencias')],['senses',()=>L('Senses','Sentidos')],['resistances',()=>L('Resistances and immunities','Resistencias e inmunidades')],['notes',()=>L('Notes','Notas')],['class',()=>L('Class / vocation','Clase / vocación')],['background',()=>L('Background','Trasfondo')],['heritage',()=>L('Heritage feat','Dote de herencia')],['pronouns',()=>L('Pronouns','Pronombres')],['appearance',()=>L('Appearance','Apariencia')],['story',()=>L('Story','Historia')],['goals',()=>L('Goals & bonds','Objetivos y vínculos')],['traits',()=>L('Personality','Personalidad')],['abilities',()=>L('Ability scores','Características')],['combat',()=>L('HP, defenses & movement','PV, defensas y movimiento')],['skills',()=>L('Skills & proficiencies','Habilidades y competencias')],['equipment',()=>L('Equipment & attacks','Equipo y ataques')],['features',()=>L('Features & abilities','Rasgos y capacidades')],['spells',()=>L('Spells & resources','Conjuros y recursos')],['languages',()=>L('Languages','Idiomas')],['currency',()=>L('Coins','Monedas')]];
 async function characterList(){
  characters=(await api(base(table.id)+'/characters')).characters;
  const root='#table/'+table.id;
  const tools=table.archived?'':`<section class="campaign-character-tools">
   <div><h2>${L('Bring your character to the table','Trae tu personaje a la mesa')}</h2>
    <p>${L('Start with an existing PDF or choose a character from your collection.','Empieza con una ficha PDF o elige un personaje de tu colección.')}</p></div>
   <div class="campaign-character-actions">
    <a class="button" href="${root}/import-character-pdf">${L('Import a PDF sheet','Importar ficha PDF')}</a>
    <a class="text-link" href="#character-select/${table.id}">${L('Choose or create a character','Elegir o crear personaje')}</a>
    <label class="text-link campaign-upload">${L('Import JSON','Importar JSON')}<input id="import-character" type="file" accept="application/json,.json"></label>
   </div>
   <p id="character-import-status" role="status"></p>
  </section>`;
  tablePage(L('Party characters','Personajes de la mesa'),
   L('Everyone at the table can read these sheets. Each player can edit their own, and the DM can help.','Toda la mesa puede leer estas fichas. Cada jugador puede editar la suya y el DM puede ayudar.'),
   tools+`<div class="character-grid">${characters.map(ch=>`<a href="#character-sheet/${table.id}/${ch.id}" class="character-card ${ch.archived?'archived':''}">
    ${ch.portrait_id?`<img src="${base(table.id)+'/files/'+ch.portrait_id}" alt="" loading="lazy">`:`<span class="character-sigil" aria-hidden="true">${icon('leaf')}</span>`}
    <div><p class="eyebrow">${H(ch.owner_name)}${ch.archived?' · '+L('ARCHIVED','ARCHIVADO'):''}</p><h3>${H(ch.name)}</h3>
    <p>${H(byId[ch.sheet.people]?.title||ch.sheet.ancestry_name||'')} · ${L('Level','Nivel')} ${ch.sheet.level||1}</p><p>${H(ch.sheet.class||'')}</p></div>
   </a>`).join('')||`<div class="campaign-empty"><p>${L('The company is still gathering.','La compañía todavía se está reuniendo.')}</p></div>`}</div>`,'characters');
  const filePicker=$('#import-character');
  if(!filePicker)return;
  filePicker.onchange=async e=>{
   const file=e.target.files[0];
   if(!file)return;
   try{
    if(file.size>400000)throw Object.assign(Error(),{code:'invalid_character'});
    const data=JSON.parse(await file.text());
    if(data.format!=='kalvatar-character'||data.version!==1||!data.character?.name||!data.character.sheet)throw Object.assign(Error(),{code:'invalid_character'});
    const result=await api(base(table.id)+'/characters','POST',{name:data.character.name,sheet:data.character.sheet});
    location.hash='character-sheet/'+table.id+'/'+result.id;
   }catch(error){
    status($('#character-import-status'),errorText(error),true);
   }finally{
    filePicker.value='';
   }
  };
 }
 async function campaignPdfImport(ticket){
  if(table.archived)throw Object.assign(Error(),{code:'campaign_archived'});
  const id=table.id,userId=session.user.id;
  const isCurrent=()=>ticket===serial;
  const backHref='#table/'+id+'/characters';
  const draftKey='kalvatar-campaign-pdf:'+userId+':'+id;
  const [intake,manual]=await Promise.all([import('./campaign-character-import.mjs?v=1'),import('./character-manual-ui.mjs?v=24')]);
  if(!isCurrent())return;
  let hasDraft=false;
  try{hasDraft=Boolean(sessionStorage.getItem(draftKey))}catch{}
  const frame=(title,intro,body)=>tablePage(title,intro,body,'characters',false,{scope:'personal'});
  intake.mountCampaignPdf({L,H,page:frame,isCurrent,backHref,hasDraft,onContinue:({name,sheet})=>{
   manual.mountManual({
    page:frame,sourceSheet:sheet,sourceName:name,language:Pack2.language,userId,draftKey,sheetForTable:true,
    people:entries.filter(e=>e.category==='people'&&e.id!=='florians').map(e=>[e.id,e.title]),
    download,isCurrent,backHref,onSave:async body=>{
     const result=await api(base(id)+'/characters','POST',body);
     location.hash='character-sheet/'+id+'/'+result.id;
    },
   });
  }});
 }
 async function characterEditor(ch=null){const s=ch?.sheet||{};tablePage(ch?L('Edit character','Editar personaje'):L('A new traveler','Un nuevo viajero'),L('Fill the sheet in your own words. These fields are editable; they do not calculate game rules.','Completa la ficha con tus palabras. Los campos son editables y no calculan reglas.'),`<form id="character-editor" class="campaign-panel">${s.builder?`<div class="builder-notice"><p>${L('Saving converts this campaign copy into a manual sheet for level advancement. Its guided version remains in history.','Guardar convierte esta copia de campaña en una ficha manual para subir de nivel. Su versión guiada queda en el historial.')}</p><label class="campaign-check-small"><input type="checkbox" required>${L('Use a manual sheet','Usar una ficha manual')}</label></div>`:''}${field('name',L('Character name','Nombre del personaje'),ch?.name||'','text','required maxlength="100"')}<div class="character-basic-grid"><label>${L('People','Pueblo')}<select name="people"><option value="">${L('Choose','Elige')}</option>${s.people&&!byId[s.people]?`<option value="${H(s.people)}" selected>${H(s.ancestry_name||s.people)}</option>`:''}${Pack2.data.tours.make_a_character.paths.map(p=>byId[p.people]).filter(Boolean).map(e=>`<option value="${e.id}" ${s.people===e.id?'selected':''}>${H(e.title)}</option>`).join('')}</select></label>${field('level',L('Level','Nivel'),s.level||1,'number','min="1" max="30" required')}</div><div class="character-fields">${sheetFields.map(([name,label],i)=>i<4?field(name,label(),s[name]||'','text','maxlength="10000"'):`<label>${label()}<textarea name="${name}" rows="${['story','equipment','features'].includes(name)?5:3}" maxlength="10000">${H(s[name]||'')}</textarea></label>`).join('')}</div>${formStatus()}<div class="campaign-actions"><button type="submit" class="button">${L('Save character online','Guardar personaje en línea')} →</button><a class="text-link" href="${ch?'#character-sheet/'+table.id+'/'+ch.id:'#table/'+table.id+'/characters'}">${L('Back','Volver')}</a></div></form>`,'characters');const form=$('#character-editor'),key=draftKey('character',ch?.id||'new');drafts(form,key,ch?.version||0);form.onsubmit=e=>{e.preventDefault();submit(form,async()=>{const f=new FormData(form),sheet={ruleset:s.ruleset||s.builder?.ruleset||'2014',people:f.get('people'),level:Number(f.get('level')),...Object.fromEntries(sheetFields.map(([k])=>[k,f.get(k)||'']))};const result=await api(base(table.id)+'/characters'+(ch?'/'+ch.id:''),ch?'PATCH':'POST',{name:f.get('name'),sheet,...(ch?{version:ch.version}:{})});try{localStorage.removeItem(key)}catch{}location.hash='character-sheet/'+table.id+'/'+(ch?.id||result.id)})}}
 async function characterPage(id,edit){const response=await api(base(table.id)+'/characters/'+id),ch=response.character,s=ch.sheet;if(edit){if(!ch.can_edit){const e=Error();e.code='author_only';throw e}location.hash='manual-character/campaign/'+table.id+'/'+id;return}tablePage(ch.name,L('A character of this company.','Un personaje de esta compañía.'),`<article id="print-character" class="campaign-paper character-sheet"><header class="character-sheet-header">${ch.portrait_id?`<img class="character-portrait" src="${base(table.id)+'/files/'+ch.portrait_id}" alt="${H(ch.name)}">`:''}<div><p class="eyebrow">${H(table.name)}</p><h2>${H(ch.name)}</h2><p>${(byId[s.people]?makeLink(s.people):H(s.ancestry_name||s.people))} · ${s.ruleset==='2024'?'2024':'Legacy (2014)'} · ${L('Level','Nivel')} ${s.level||1}</p><p>${H(s.class||'')}</p><p class="campaign-byline">${H(ch.owner_name)} · ${L('version','versión')} ${ch.version}</p></div></header><div class="campaign-actions no-print">${ch.can_edit&&!table.archived?`${s.builder?`<a class="button" href="#advance-character/${table.id}/${id}">${L('Level up / guided choices','Subir de nivel / elecciones guiadas')} ↗</a>`:''}<a class="text-link" href="#manual-character/campaign/${table.id}/${id}">${L('Edit sheet','Editar ficha')} ✎</a><button class="text-link" id="archive-character">${ch.archived?L('Restore character','Restaurar personaje'):L('Archive character','Archivar personaje')}</button>`:''}${ch.owner_id===session.user.id?`<button class="text-link" id="character-to-library">${L('Copy to my character library','Copiar a mis personajes')}</button>`:''}<button class="text-link" id="character-export">${L('Export JSON','Exportar JSON')}</button><button class="text-link" id="character-print">${L('Print / PDF','Imprimir / PDF')}</button><button class="text-link" id="character-history">${L('History','Historial')}</button></div>${s.builderReview&&s.builderReview!=='ready'?`<p class="builder-notice">${s.builderReview==='manual-review'?L('Manual racial rules: review their effects with the DM.','Reglas raciales manuales: revisa sus efectos con el DM.'):L('Draft: some creator choices remain pending.','Borrador: quedan elecciones pendientes en el creador.')}</p>`:''}<div id="campaign-character-play" class="no-print"></div><dl class="character-details">${sheetFields.filter(([key])=>key!=='class'&&s[key]).map(([key,label])=>`<div><dt>${label()}</dt><dd>${rich(s[key])}</dd></div>`).join('')}</dl><section class="standing-panel" id="campaign-standing"></section></article>${ch.can_edit&&!table.archived?`<section class="campaign-panel attachment-upload no-print"><h3>${L('Character portrait','Retrato del personaje')}</h3>${uploadControl('character',id)}</section>`:''}<div id="character-history-panel" class="campaign-history"></div>`,'characters');if($('#character-to-library'))$('#character-to-library').onclick=async()=>{try{const result=await api('/api/my-characters/from-campaign','POST',{campaign_id:table.id,character_id:id});location.hash='my-character/'+result.id}catch(e){toast(errorText(e))}};import('./character-play.mjs?v=22').then(m=>m.mountPlay({target:'#campaign-character-play',sheet:s,editable:ch.can_edit&&!table.archived&&!ch.archived,language:Pack2.language,onSave:async play=>{const r=await api(base(table.id)+'/characters/'+id,'PATCH',{version:ch.version,sheet:{...s,play}});ch.version=r.character.version;Object.assign(s,r.character.sheet)}}));$('#character-export').onclick=()=>download('kalvatar-character.json',{format:'kalvatar-character',version:1,exported_at:new Date().toISOString(),character:{name:ch.name,sheet:s}});$('#character-print').onclick=()=>{document.body.classList.add('printing-character');window.print()};window.addEventListener('afterprint',()=>document.body.classList.remove('printing-character'),{once:true});$('#character-history').onclick=async()=>{try{await revisionPanel('character',ch,$('#character-history-panel'),refresh)}catch(e){toast(errorText(e))}};if($('#archive-character'))$('#archive-character').onclick=async()=>{try{await api(base(table.id)+'/characters/'+id,'PATCH',{version:ch.version,archived:ch.archived?0:1});refresh()}catch(e){toast(errorText(e))}};bindUploads(async file=>{await api(base(table.id)+'/characters/'+id,'PATCH',{version:ch.version,portrait_id:file.id});refresh()});return showStanding(ch)}
 async function showStanding(character=null){
  const target=$('#campaign-standing');
  const endpoint=base(table.id)+'/standing'+(character?'/'+character.id:'');
  const editable=isDm()&&!table.archived&&!character?.archived;
  const mod=await import('./campaign-standing.mjs?v=1');
  if(target?.isConnected)return mod.mount({target,endpoint,company:!character,editable,api,L,H,date,status,errorText,makeLink,
   name:id=>byId[id]?.title||id});
 }
 function companyPage(){
  tablePage(table.name,L('The company’s standing with the factions of Kalvatar.','La reputación de la compañía ante las facciones de Kalvatar.'),
   '<section class="campaign-panel standing-panel" id="campaign-standing"></section>','company');
  return showStanding();
 }
 async function memberPage(focusInvite=false){
  if(!isDm())throw Object.assign(Error(),{code:'dm_only'});
  const {invitations}=await api(base(table.id)+'/invitations');
  tablePage(L('Members & invitations','Miembros e invitaciones'),
   L('Each player opens your invitation and joins with their own account.','Cada jugador abre tu invitación y entra con su propia cuenta.'),`<section class="campaign-panel">
    <h2>${L('Members','Miembros')}</h2><ul class="campaign-members">${members.map(m=>`<li><span><strong>${H(m.name)}</strong><small>${m.role==='dm'?'DM':L('Player','Jugador')}</small></span>${m.role!=='dm'?`<button class="text-link" data-remove-member="${H(m.user_id)}">${L('Remove access','Retirar acceso')}</button>`:''}</li>`).join('')}</ul>
   </section><section class="campaign-panel">
    <h2 id="campaign-invite-heading" tabindex="-1">${L('Invite to the table','Invitar a la partida')}</h2><form id="invite-form">
     <label>${L('Sign-in email (optional)','Correo de inicio de sesión (opcional)')}
      <input name="recipient_email" type="email" maxlength="254" autocomplete="off" aria-describedby="invite-email-help">
     </label>
     <p id="invite-email-help" class="campaign-fine">${L('Add an email to make the link redeemable only by that account.','Pon un correo para que solo esa cuenta pueda aceptar la invitación.')}</p>
     <div class="character-basic-grid">${field('days',L('Valid for days','Días de validez'),7,'number','min="1" max="30" required')}${field('max_uses',L('Player places','Cupos de jugadores'),1,'number','min="1" max="100" required')}</div>
     ${formStatus()}<button type="submit" class="button">${L('Create invitation link','Crear enlace de invitación')}</button>
    </form><div id="invite-result" aria-live="polite"></div>
   </section><section><h2>${L('Issued invitations','Invitaciones creadas')}</h2><div class="issued-invites" id="issued-invitations">
   </div></section>`,'members');
  const drawInvitations=()=>{
   const state=i=>i.revoked?L('Revoked','Revocada'):
    Date.parse(i.expires_at)<=Date.now()?L('Expired','Vencida'):
    i.uses>=i.max_uses?L('Full','Sin cupos'):L('Open','Abierta');
   $('#issued-invitations').innerHTML=invitations.map(i=>`<div>
    <span>${i.recipient_email?`<strong>${H(i.recipient_email)}</strong><br>`:''}
     ${state(i)} · ${i.uses} / ${i.max_uses} ${L('joined','se unieron')} · ${L('until','hasta')} ${date(i.expires_at)}</span>
    ${!i.revoked&&Date.parse(i.expires_at)>Date.now()?`<button type="button" class="text-link" data-revoke="${H(i.id)}">${L('Revoke','Revocar')}</button>`:''}
   </div>`).join('')||`<p class="campaign-fine">${L('No invitations yet.','Todavía no hay invitaciones.')}</p>`;
  };
  drawInvitations();
  const form=$('#invite-form'),email=form.elements.recipient_email,cups=form.elements.max_uses;
  if(focusInvite)$('#campaign-invite-heading').focus();
  email.oninput=()=>{cups.disabled=!!email.value.trim()};email.oninput();
  form.onsubmit=e=>{
   e.preventDefault();submit(form,async()=>{
    const f=new FormData(form),i=await api(base(table.id)+'/invitations','POST',{
     recipient_email:f.get('recipient_email'),days:Number(f.get('days')),max_uses:Number(f.get('max_uses')??1)
    });
    const url=location.origin+location.pathname+'#join/'+i.token;
    $('#invite-result').innerHTML=`<label>${L('Invitation link','Enlace de invitación')}
      <textarea id="invite-url" readonly rows="2" spellcheck="false">${H(url)}</textarea></label>
     <div class="campaign-actions">
      <button type="button" class="button" id="copy-invite">${L('Copy invitation','Copiar invitación')}</button>
      ${navigator.canShare?.({url})?`<button type="button" class="text-link" id="share-invite">${L('Share link','Compartir enlace')}</button>`:''}
     </div><p class="campaign-status" id="invite-link-status" role="status"></p>`;
    const copy=$('#copy-invite'),share=$('#share-invite'),output=$('#invite-url'),notice=$('#invite-link-status');
    copy.onclick=async()=>{
     try{
      await navigator.clipboard.writeText(url);
      status(notice,L('Invitation copied.','Invitación copiada.'));
     }catch{
      output.focus();output.select();
      status(notice,L('Copy the selected link.','Copia el enlace seleccionado.'));
     }
    };
    if(share)share.onclick=async()=>{
     try{await navigator.share({url})}catch(error){
      if(error.name!=='AbortError')status(notice,L('Use Copy invitation to share the link.','Usa Copiar invitación para compartir el enlace.'),true);
     }
    };
    copy.focus();
    form.reset();email.oninput();invitations.unshift(i);drawInvitations();
   });
  };
  $('#issued-invitations').onclick=async e=>{
   const button=e.target.closest('[data-revoke]');if(!button)return;
   try{await api(base(table.id)+'/invitations/'+button.dataset.revoke,'PATCH',{});invitations.find(i=>i.id===button.dataset.revoke).revoked=1;drawInvitations()}catch(e){toast(errorText(e))}
  };
  document.querySelectorAll('[data-remove-member]').forEach(b=>b.onclick=async()=>{try{await api(base(table.id)+'/members/'+b.dataset.removeMember,'PATCH',{active:0});refresh()}catch(e){toast(errorText(e))}});
 }
 async function joinPage(raw){
  await getSession();const info=await api('/api/invitations/'+raw);
  const closed=!info.available&&!info.joined;
  const title=L('Campaign invitation','Invitación de campaña');
  const intro=info.joined?L('You are already part of this table.','Ya formas parte de esta mesa.'):
   L('Accept your invitation to open the adventure.','Acepta la invitación para abrir la aventura.');
  page(title,intro,`<section class="campaign-welcome">
   <div class="campaign-welcome-mark" aria-hidden="true">${icon('compass')}</div><div>
    ${info.restricted?`<h2>${L('Sign in with the invited account','Inicia sesión con la cuenta invitada')}</h2>`:`<p class="eyebrow">DM · ${H(info.dm_name)}</p><h2>${H(info.name)}</h2><p>${H(info.description)}</p>`}
    <p class="campaign-fine">${L('Invitation valid until','Invitación válida hasta')} ${date(info.expires_at)}</p>
    ${info.joined?`<a class="button" href="#table/${H(info.campaign_id)}/adventure">${L('Open adventure','Abrir aventura')}</a>`:
     `${closed?`<p>${L(...errors.invitation_full)}</p>`:''}
      ${!session.user?`${closed?`<p>${L('Already a member? Sign in to open the adventure.','¿Ya eres miembro? Inicia sesión para abrir la aventura.')}</p>`:''}${signInLink(session)}`:
       closed?'':`<form id="join-table"><p>${L('Join as','Entrar como')} <strong>${H(session.user.name)}</strong></p>${formStatus()}
        <button class="button" type="submit">${L('Accept invitation','Aceptar invitación')} →</button></form>`}`}
    ${closed?`<a class="text-link" href="#use-invitation">${L('Open another invitation','Abrir otra invitación')}</a>`:''}
   </div></section>`);
  const form=$('#join-table');if(form)form.onsubmit=e=>{
   e.preventDefault();submit(form,async()=>{
    const result=await api('/api/invitations/'+raw,'POST',{});location.hash='table/'+result.campaign_id+'/adventure';
   });
  };
 }

 function discoveries(){
  tablePage(L('Atlas references','Referencias del Atlas'),L('Find the NPCs, places and regions your table has discovered.','Busca los PNJ, lugares y regiones que tu mesa ha descubierto.'),`<div class="campaign-toolbar campaign-reference-bar">
   ${referenceFilters()}${isDm()?`<a class="button" href="#table/${table.id}/chart">${L('Update discoveries','Actualizar descubrimientos')} →</a>`:''}
   </div><p class="campaign-fine" id="reference-count" role="status"></p><div class="entry-grid" id="table-references"></div>`,'discoveries');
  const search=$('[data-reference-search]'),kind=$('[data-reference-kind]');
  const draw=()=>{
   const found=findReferences(search.value,kind.value);
   $('#reference-count').textContent=found.length===1?L('1 discovered entry','1 entrada descubierta'):`${found.length} ${L('discovered entries','entradas descubiertas')}`;
   $('#table-references').innerHTML=found.map(e=>articleCard(e,true)).join('')||`<div class="campaign-empty"><p>${table.unlocked.length?L('No discoveries match this search.','Ningún descubrimiento coincide con la búsqueda.'):L('This table has no discoveries yet.','Esta mesa aún no tiene descubrimientos.')}</p></div>`;
  };
  search.oninput=draw;kind.onchange=draw;draw();
 }
 async function chart(){if(!isDm()){const e=Error();e.code='dm_only';throw e}let selected=new Set(table.unlocked);tablePage(L('Chart the next discoveries','Traza los próximos descubrimientos'),L('Save once; every member receives the updated chart on their next visit.','Guarda una vez; toda la mesa recibirá la carta actualizada en su próxima visita.'),`<form id="online-chart" class="campaign-panel"><div class="campaign-toolbar"><label>${L('Find entries','Busca entradas')}<input id="online-chart-search" type="search"></label><label>${L('Category','Categoría')}<select id="online-chart-category"><option value="">${L('All entries','Todas las entradas')}</option>${visibleCategories().map(([id,c])=>`<option value="${id}">${H(Pack2.text(c.name))}</option>`).join('')}</select></label></div><div class="campaign-actions"><button type="button" class="text-link" id="discover-shown">${L('Discover shown entries','Descubrir las entradas mostradas')}</button><button type="button" class="text-link" id="hide-shown">${L('Hide shown entries','Ocultar las entradas mostradas')}</button><span id="online-chart-count" role="status"></span></div><div id="online-chart-list"></div>${formStatus()}<button type="submit" class="button">${L('Save the table’s chart','Guardar la carta de la mesa')} →</button></form>`,'chart');const list=()=>entries.filter(e=>(!$('#online-chart-category').value||e.category===$('#online-chart-category').value)&&matches(e,$('#online-chart-search').value)).sort((a,b)=>a.title.localeCompare(b.title));const draw=()=>{$('#online-chart-count').textContent=selected.size+' / '+entries.length;$('#online-chart-list').innerHTML=list().map(e=>`<label class="campaign-check"><input type="checkbox" data-discover="${e.id}" ${selected.has(e.id)?'checked':''}><span>${H(e.title)}<small>${H(e.region)}</small></span></label>`).join('')};$('#online-chart-search').oninput=draw;$('#online-chart-category').onchange=draw;$('#online-chart-list').onchange=e=>{const id=e.target.dataset.discover;if(id){e.target.checked?selected.add(id):selected.delete(id);$('#online-chart-count').textContent=selected.size+' / '+entries.length}};$('#discover-shown').onclick=()=>{list().forEach(e=>selected.add(e.id));draw()};$('#hide-shown').onclick=()=>{list().forEach(e=>selected.delete(e.id));draw()};$('#online-chart').onsubmit=e=>{e.preventDefault();submit(e.currentTarget,async()=>{await api(base(table.id),'PATCH',{version:table.version,unlocked:[...selected]});location.hash='table/'+table.id+'/discoveries'})};draw()}
 async function settings(){if(!isDm()){const e=Error();e.code='dm_only';throw e}tablePage(L('Keep your table','Cuida tu mesa'),L('Campaign details, an export, and a place to close the book between adventures.','Detalles de la campaña, una exportación y un lugar para cerrar el libro entre aventuras.'),`<form id="campaign-settings" class="campaign-panel">${field('name',L('Name','Nombre'),table.name,'text','required maxlength="100"')}<label>${L('Description','Descripción')}<textarea name="description" maxlength="3000" rows="4">${H(table.description)}</textarea></label>${formStatus()}<button class="button" type="submit">${L('Save details','Guardar detalles')}</button></form><section class="campaign-panel"><h2>${L('A copy of the journal','Una copia de la bitácora')}</h2><p>${L('The ZIP includes the pages your account can read, characters, revision history and attachment files. Other players’ private notes are excluded. A JSON-only export is also available.','El ZIP incluye las páginas que tu cuenta puede leer, personajes, historial y archivos adjuntos. Las notas privadas de otros jugadores quedan fuera. También puedes exportar solo el JSON.')}</p><a class="button" href="${base(table.id)+'/export-archive'}" download>${L('Download campaign ZIP','Descargar campaña ZIP')} ↓</a> <button class="text-link" type="button" id="export-campaign">${L('Export campaign JSON','Exportar campaña JSON')}</button></section><section class="campaign-panel"><h2>${table.archived?L('Open the book again','Abre el libro de nuevo'):L('Between voyages','Entre viajes')}</h2><p>${L('Archived campaigns remain readable and can be reopened.','Las campañas archivadas se pueden leer y reabrir.')}</p><button class="text-link" id="archive-campaign">${table.archived?L('Reopen campaign','Reabrir campaña'):L('Archive campaign','Archivar campaña')}</button></section>`,'settings');$('#campaign-settings').onsubmit=e=>{e.preventDefault();submit(e.currentTarget,async()=>{const f=new FormData(e.target);await api(base(table.id),'PATCH',{version:table.version,name:f.get('name'),description:f.get('description')});refresh()})};$('#export-campaign').onclick=async()=>{try{download('kalvatar-campaign.json',await api(base(table.id)+'/export'))}catch(e){toast(errorText(e))}};$('#archive-campaign').onclick=async()=>{try{await api(base(table.id),'PATCH',{version:table.version,archived:table.archived?0:1});refresh()}catch(e){toast(errorText(e))}};tableTools()}

 // Who can read, the spoiler list and Flare's keys. Shown only when the server supports them.
 async function tableTools(){
  const host=$('#campaign-settings');if(!host)return;
  let html='';
  if(table.readers){html+=`<form id="campaign-readers" class="campaign-panel"><h2>${L('Who can read the journal','Quién puede leer la bitácora')}</h2><p>${L('The adventure and the session journal. Notes and characters never become public.','La aventura y el diario de sesiones. Las notas y los personajes nunca se vuelven públicos.')}</p><label class="campaign-check-small"><input type="radio" name="readers" value="table" ${table.readers!=='public'?'checked':''}> ${L('Only the table','Solo la mesa')}</label><label class="campaign-check-small"><input type="radio" name="readers" value="public" ${table.readers==='public'?'checked':''}> ${L('Anyone with the link: the public journal','Cualquiera con el enlace: la bitácora pública')}</label>${formStatus()}<button class="button" type="submit">${L('Save','Guardar')}</button></form>`}
  if(Array.isArray(table.spoiler_words)){html+=`<form id="campaign-spoilers" class="campaign-panel"><h2>${L('Spoiler list','Lista de spoilers')}</h2><p>${L('Only you see this list. One word or phrase per line. Before anything with one of them reaches the table (adventure, sessions, cards, the forum), the page asks you first.','Solo tú ves esta lista. Una palabra o frase por línea. Antes de que algo que tenga una de ellas llegue a la mesa (aventura, sesiones, tarjetas, el foro), la página te pregunta.')}</p><label>${L('Words and phrases','Palabras y frases')}<textarea name="words" rows="6" maxlength="16000">${H(table.spoiler_words.join('\n'))}</textarea></label>${formStatus()}<button class="button" type="submit">${L('Save list','Guardar lista')}</button></form>`}
  let keys=null;try{keys=(await api(base(table.id)+'/keys')).keys}catch{}
  if(keys){html+=`<section id="campaign-keys" class="campaign-panel"><h2>${L('Keys for Flare','Llaves para Flare')}</h2><p>${L('A key lets Flare write drafts and DM notes for this campaign without your browser. It cannot publish, reveal cards, invite anyone or change settings. Revoke it whenever you like.','Una llave deja que Flare escriba borradores y notas de DM de esta campaña sin tu navegador. No puede publicar, revelar tarjetas, invitar a nadie ni cambiar ajustes. Revócala cuando quieras.')}</p><ul class="campaign-key-list">${keys.map(k=>`<li><strong>${H(k.label)}</strong> · ${H(date(k.created_at))}${k.last_used_at?' · '+L('last used','último uso')+' '+H(date(k.last_used_at)):''}${k.revoked_at?' · '+L('revoked','revocada'):` <button class="text-link" type="button" data-revoke-key="${H(k.id)}">${L('Revoke','Revocar')}</button>`}</li>`).join('')||`<li>${L('No keys yet.','Todavía no hay llaves.')}</li>`}</ul><button class="button" type="button" id="new-campaign-key">${L('Create a key for Flare','Crear una llave para Flare')}</button><div id="campaign-key-once" hidden><p class="campaign-status">${L('Copy it now: it will not be shown again. Then paste it to Flare.','Cópiala ahora: no se vuelve a mostrar. Luego pégasela a Flare.')}</p><input type="text" readonly id="campaign-key-value" aria-label="${L('New key','Llave nueva')}"> <button class="text-link" type="button" id="copy-campaign-key">${L('Copy','Copiar')}</button></div></section>`}
  host.insertAdjacentHTML('afterend',html);
  const readers=$('#campaign-readers');if(readers)readers.onsubmit=e=>{e.preventDefault();submit(readers,async()=>{await api(base(table.id),'PATCH',{version:table.version,readers:new FormData(readers).get('readers')});refresh()})};
  const spoilers=$('#campaign-spoilers');if(spoilers)spoilers.onsubmit=e=>{e.preventDefault();submit(spoilers,async()=>{const words=String(new FormData(spoilers).get('words')).split('\n').map(w=>w.trim()).filter(Boolean);await api(base(table.id),'PATCH',{version:table.version,spoiler_words:words});refresh()})};
  const make=$('#new-campaign-key');if(make)make.onclick=async()=>{make.disabled=true;try{const k=await api(base(table.id)+'/keys','POST',{label:'Flare'});$('#campaign-key-once').hidden=false;const input=$('#campaign-key-value');input.value=k.token;input.select()}catch(e){toast(errorText(e))}finally{make.disabled=false}};
  const copy=$('#copy-campaign-key');if(copy)copy.onclick=async()=>{const input=$('#campaign-key-value');try{await navigator.clipboard.writeText(input.value);toast(L('Key copied.','Llave copiada.'))}catch{input.select()}};
  document.querySelectorAll('[data-revoke-key]').forEach(b=>b.onclick=async()=>{b.disabled=true;try{await api(base(table.id)+'/keys/'+b.dataset.revokeKey,'DELETE');refresh()}catch(e){toast(errorText(e));b.disabled=false}});
 }
 async function soundtrack(){
  const songs=(await api(base(table.id)+'/music')).music;let editing=null;
  tablePage(L('The campaign soundtrack','La banda sonora de la campaña'),L('Keep tracks, playlists and atmospheres for your adventures. Each listener opens the link in their own music service.','Guarda pistas, playlists y ambientes para tus aventuras. Cada persona abre el enlace en su servicio de música.'),`<p class="campaign-fine">${L('Everyone can suggest music. The DM can feature one link for the session. Playback is personal and does not start automatically or synchronize between devices.','Todos pueden proponer música. El DM puede destacar un enlace para la sesión. La reproducción es personal: no comienza automáticamente ni se sincroniza entre dispositivos.')}</p>${!table.archived?`<details id="music-editor-details" class="campaign-panel"><summary>${L('Add music','Agregar música')} +</summary><form id="music-editor">${field('title',L('Title','Título'),'','text','required maxlength="160"')}${field('url',L('Track or playlist link','Enlace a la pista o playlist'),'','url','required maxlength="2000" placeholder="https://…"')}${field('scene',L('Scene, mood or session (optional)','Escena, ambiente o sesión (opcional)'),'','text','maxlength="120"')}<p class="campaign-fine">Spotify · YouTube · Apple Music · SoundCloud · Bandcamp</p>${formStatus()}<div class="campaign-actions"><button class="button" type="submit" id="music-save">${L('Save music link','Guardar enlace de música')}</button><button class="text-link" type="button" id="music-cancel" hidden>${L('Cancel edit','Cancelar edición')}</button></div></form></details>`:''}<div class="campaign-toolbar"><label class="campaign-search-label">${L('Find a title, scene or player','Busca un título, escena o jugador')}<input type="search" id="music-search"></label><button class="text-link" type="button" id="refresh-music">${L('Refresh','Actualizar')} ↻</button></div><label class="campaign-check-small"><input id="music-archived" type="checkbox">${L('Show archived','Mostrar archivados')}</label><div id="campaign-music-list" class="campaign-music-grid"></div><details class="campaign-panel atlas-music-suggestions"><summary>${L('Music from the atlas','Música sugerida en el atlas')}</summary><label>${L('Choose a region or power','Elige una región o poder')}<select id="atlas-music-region">${Object.keys(Pack2.data.music.regions).filter(id=>Pack2.canRead(id)).map(id=>`<option value="${id}">${H(byId[id]?.title||id)}</option>`).join('')}</select></label><div id="atlas-music-tracks"></div></details>`,'music');
  const draw=()=>{const q=fold($('#music-search').value),selected=songs.filter(s=>($('#music-archived').checked||!s.archived)&&fold(s.title+' '+s.scene+' '+s.author_name+' '+s.provider).includes(q));$('#campaign-music-list').innerHTML=selected.map(s=>`<article class="campaign-music-card ${s.featured?'featured':''} ${s.archived?'archived':''}"><p class="eyebrow">${s.featured?'✦ '+L('FEATURED BY THE DM','DESTACADA POR EL DM'):H(s.provider)}</p><h3><a href="${H(s.url)}" target="_blank" rel="noopener noreferrer">${H(s.title)} ↗</a></h3>${s.scene?`<p class="music-scene">${H(s.scene)}</p>`:''}<p class="campaign-fine">${H(s.author_name)} · ${H(new URL(s.url).hostname)}</p><div class="campaign-actions"><a class="text-link" href="${H(s.url)}" target="_blank" rel="noopener noreferrer">${L('Listen','Escuchar')} ↗</a>${!table.archived&&isDm()&&!s.archived?`<button type="button" class="text-link" data-feature-music="${s.id}">${s.featured?L('Unfeature','Quitar destacado'):L('Feature for the session','Destacar para la sesión')}</button>`:''}${!table.archived&&(isDm()||s.author_id===session.user.id)?`<button class="text-link" type="button" data-edit-music="${s.id}">${L('Edit','Editar')}</button><button class="text-link" type="button" data-archive-music="${s.id}">${s.archived?L('Restore','Restaurar'):L('Archive','Archivar')}</button>`:''}</div></article>`).join('')||`<div class="campaign-empty"><p>${L('The first song is still to come.','La primera canción está por llegar.')}</p></div>`;
   document.querySelectorAll('[data-feature-music]').forEach(b=>b.onclick=async()=>{const s=songs.find(s=>s.id===b.dataset.featureMusic);try{await api(base(table.id)+'/music/'+s.id,'PATCH',{version:s.version,featured:s.featured?0:1});refresh()}catch(e){toast(errorText(e))}});
   document.querySelectorAll('[data-archive-music]').forEach(b=>b.onclick=async()=>{const s=songs.find(s=>s.id===b.dataset.archiveMusic);try{await api(base(table.id)+'/music/'+s.id,'PATCH',{version:s.version,archived:s.archived?0:1});refresh()}catch(e){toast(errorText(e))}});
   document.querySelectorAll('[data-edit-music]').forEach(b=>b.onclick=()=>{editing=songs.find(s=>s.id===b.dataset.editMusic);const form=$('#music-editor');for(const name of ['title','url','scene'])form.elements.namedItem(name).value=editing[name];$('#music-editor-details').open=true;$('#music-save').textContent=L('Save changes','Guardar cambios');$('#music-cancel').hidden=false;form.querySelector('input').focus()});
  };
  $('#music-search').oninput=draw;$('#music-archived').onchange=draw;$('#refresh-music').onclick=()=>refresh();draw();
  const form=$('#music-editor');if(form){form.onsubmit=e=>{e.preventDefault();submit(form,async()=>{const f=new FormData(form);await api(base(table.id)+'/music'+(editing?'/'+editing.id:''),editing?'PATCH':'POST',{title:f.get('title'),url:f.get('url'),scene:f.get('scene'),...(editing?{version:editing.version}:{})});refresh()})};$('#music-cancel').onclick=()=>{editing=null;form.reset();$('#music-save').textContent=L('Save music link','Guardar enlace de música');$('#music-cancel').hidden=true}};
  const suggestions=()=>{const tracks=Pack2.data.music.regions[$('#atlas-music-region').value]||[];$('#atlas-music-tracks').innerHTML=tracks.map(t=>{const q=encodeURIComponent(t.title+' '+t.from);return `<article class="atlas-music-track"><h3>${H(t.title)}</h3><p>${H(t.from)}</p><div class="campaign-actions"><a class="text-link" target="_blank" rel="noopener noreferrer" href="https://open.spotify.com/search/${q}">Spotify ↗</a><a class="text-link" target="_blank" rel="noopener noreferrer" href="https://www.youtube.com/results?search_query=${q}">YouTube ↗</a></div></article>`}).join('')};$('#atlas-music-region').onchange=suggestions;suggestions();
 }
 async function profile(){if(!await signed())return;page(L('My profile','Mi perfil'),L('The name your table sees.','El nombre que ve tu mesa.'),account()+`<form id="profile-form" class="campaign-panel">${field('name',L('Display name','Nombre visible'),session.user.name,'text','required maxlength="80"')}<p class="campaign-fine">${H(session.user.email)}</p>${formStatus()}<button class="button" type="submit">${L('Save name','Guardar nombre')}</button></form>`);$('#profile-form').onsubmit=e=>{e.preventDefault();submit(e.currentTarget,async()=>{session.user=await api('/api/profile','PATCH',{name:new FormData(e.target).get('name')});toast(L('Name saved.','Nombre guardado.'));refresh()})}}
 async function dispatch(parts,ticket){
  if(['tables','campaigns'].includes(parts[0]))return hub(ticket);
  if(parts[0]==='account')return profile();
  if(parts[0]==='join')return joinPage(parts[1]);
  if(parts[0]==='use-invitation')return useInvitation();
  const tab=parts[2]||'adventure';
  const legacyPreview=tab==='adventure'&&parts[3]==='player';
  const canReadPublicly=parts[0]==='table'&&(tab==='sessions'||(tab==='adventure'&&(!parts[3]||legacyPreview)));
  const query=new URLSearchParams(location.hash.split('?')[1]||'');
  if(canReadPublicly)await getSession();
  else if(!await signed())return;
  if(ticket!==serial)return;
  const audience=query.get('view')||(legacyPreview?'player':null);
  const view=canReadPublicly&&['player','public'].includes(audience)?audience:null;
  await openTable(parts[1],{canReadPublicly,view,ticket});
  if(ticket!==serial)return;
  if(parts[0]==='thread')return threadPage(parts[2],parts[3]==='edit',parts[3]==='raw');
  if(parts[0]==='character-sheet')return characterPage(parts[2],parts[3]==='edit');
  if(table.unpublished)return tablePage(L('Public journal','Bitácora pública'),'',
   `<div class="campaign-empty"><p>${L(...errors.public_campaign_not_found)}</p></div>`,tab);
  const readingBase=canPlay()?base:publicBase;
  if(tab==='adventure'){
   const mod=await import('./campaign-adventure.mjs?v=9');
   if(ticket!==serial)return;
   const action=parts[3];
   const atlasPortrait=(id,publicLink)=>(publicLink||Pack2.canRead(id))?byId[id]?.illustration:null;
   return mod.mount({api,base:readingBase,table,stormEdition:isStormCampaign(table),page:tablePage,L,H,date,rich,makeLink,field,formStatus,submit,status,errorText,mentionEditor,mentions,findReferences,download,atlasPortrait},
    action==='edit');
  }
  if(!isDm()&&(privateTabs.has(tab)||tab==='new-dm'))throw Object.assign(Error(),{code:'dm_only'});
  if(tab==='sessions'||tab==='session-workshop'){
   const mod=await import('./campaign-sessions.mjs?v=4');
   if(ticket!==serial)return;
   return mod.mountSessions({api,base:readingBase,table,page:tablePage,L,H,rich,makeLink,field,formStatus,status,errorText,
    mentionEditor,mentions,findReferences,download,canUpload:session.files_ready,
    active:()=>ticket===serial,onCleanup:stop=>{stopSessionUpdates=stop;}},
    {studio:tab==='session-workshop',target:parts[3]});
  }
  if(tab==='ledger')return window.KalvatarSharedLedger.mount({api,base,table,page:tablePage,L,H,date,errorText},parts[3]);
  if(['board','notes','dm'].includes(tab))return topicList(tab);
  if(['new-thread','new-note','new-dm'].includes(tab)){
   const entry=byId[new URLSearchParams(location.hash.split('?')[1]).get('entry')];
   return editor(tab,null,entry&&Pack2.canRead(entry.id)?entryMention(entry)+'\n':'');
  }
  if(tab==='guide'){
   const mod=await import('./campaign-guide.mjs?v=2');
   if(ticket!==serial)return;
   return mod.mount({api,base,table,page:tablePage},parts[3],parts[4]);
  }
  if(tab==='music')return soundtrack();
  if(tab==='characters')return characterList();
  if(tab==='company')return companyPage();
  if(tab==='import-character-pdf')return campaignPdfImport(ticket);
  if(tab==='new-character')return characterEditor();
  if(tab==='members')return memberPage(query.get('invite')==='1');
  if(tab==='discoveries')return discoveries();
  if(tab==='chart')return chart();
  if(tab==='settings')return settings();
  throw Object.assign(Error(),{code:'not_found'});
 }
 function route(parts){
  stopPresence();
  stopSessionUpdates();
  stopSessionUpdates=()=>{};
  const ticket=++serial;
  if(window.CharacterBook?.route(parts))return true;
  if(!['tables','campaigns','table','thread','character-sheet','join','use-invitation','account'].includes(parts[0]))return false;
  loading();
  const normalized=parts.map(p=>p.split('?')[0]);
  dispatch(normalized,ticket).catch(e=>{if(ticket===serial&&e.code!=='route_changed')failPage(e)});
  return true;
 }
 function refresh(){route(location.hash.slice(1).split('/'))}
 function nav(){window.CharacterBook?.nav();let button=$('#campaign-hub');if(!button){$('.topbar-right').insertAdjacentHTML('afterbegin',`<a id="campaign-hub" class="campaign-hub-link" href="#campaigns" aria-label="${L('Campaigns','Campañas')}"><span aria-hidden="true">⚑</span><span class="campaign-hub-label">${L('Campaigns','Campañas')}</span></a>`)}else{button.setAttribute('aria-label',L('Campaigns','Campañas'));button.querySelector('.campaign-hub-label').textContent=L('Campaigns','Campañas')}if(!booted){booted=true;getSession().catch(()=>{})}}
 function articlePanel(e){return `<section class="table-notes online-entry-notes" data-online-entry="${e.id}"><p class="eyebrow">${L('YOUR CAMPAIGN JOURNAL','LA BITÁCORA DE TU CAMPAÑA')}</p><h2>${H(Pack2.campaign.name)}</h2><div id="online-entry-links"><p>${L('Opening the journal…','Abriendo la bitácora…')}</p></div></section>`}
 function afterRoute(){if(!location.hash.startsWith('#entry/')||!Pack2.campaign?.server)return;const entry=location.hash.slice(7),c=Pack2.campaign.id;api(base(c)+'/entry-notes/'+entry).then(result=>{const el=$('#online-entry-links');if(!el||el.closest('[data-online-entry]')?.dataset.onlineEntry!==entry)return;el.innerHTML=`<div class="campaign-actions"><a class="button" href="#table/${c}/new-note?entry=${encodeURIComponent(entry)}">${L('A private note on this entry','Una nota privada sobre esta entrada')} +</a><a class="text-link" href="#table/${c}/new-thread?entry=${encodeURIComponent(entry)}">${L('Share a note about this entry','Compartir un apunte sobre esta entrada')} +</a><a class="text-link" href="#table/${c}/discoveries">${L('Atlas references','Referencias del Atlas')} →</a></div>${result.topics.length?`<ul class="entry-backlinks">${result.topics.map(t=>`<li><a href="#thread/${c}/${t.id}">${H(t.title)}</a><span>${H(tag(t.visibility))}</span></li>`).join('')}</ul>`:`<p>${L('No campaign pages mention this entry yet.','Todavía no hay páginas de campaña que mencionen esta entrada.')}</p>`}`}).catch(e=>{const el=$('#online-entry-links');if(el)el.innerHTML=`<p>${H(errorText(e))}</p><a class="text-link" href="#campaigns">${L('Campaigns','Campañas')} →</a>`})}
 document.addEventListener('click',e=>{if(e.target.closest('[data-signout]'))Pack2.clearServer();if(e.target.closest('[data-leave-reading]')){Pack2.clearServer();location.hash='browse'}});
 document.addEventListener('kalvatar-language',()=>nav());
 return {route,nav,afterRoute,articlePanel,rich,refresh,signInLink,get current(){return table}};
})();

/* Shared campaign ledger v1. Uses existing authenticated shared-thread / reply API.
   Records are journal entries, not authoritative bank transactions. No local fallback. */
window.KalvatarSharedLedger=(()=>{
'use strict';
const marker='KALVATAR_SHARED_LEDGER_V1',format='kalvatar-ledger-event-v1';
const kinds=['cash','item','contract','contract-status','session'];
const states=['accepted','progress','completed','paid','cancelled'];
const isLedger=x=>x?.kind==='thread'&&x.visibility==='shared'&&typeof x.body==='string'&&x.body.split('\n')[0]===marker;
const str=(x,n=160)=>typeof x==='string'?x.trim().slice(0,n):'';
const int=(x,min,max)=>Number.isSafeInteger(x)&&x>=min&&x<=max?x:null;
const idok=x=>typeof x==='string'&&/^[a-zA-Z0-9_-]{1,100}$/.test(x);
const uid=()=>crypto.randomUUID();
function parse(body){
 try{
  const x=JSON.parse(body);if(!x||x.format!==format||!idok(x.id)||!kinds.includes(x.kind))return null;
  const e={id:x.id,kind:x.kind,description:str(x.description,500),date:str(x.date,80)};
  if(x.kind==='cash'){e.amount=int(x.amount,-1000000000,1000000000);if(!e.description||!e.amount)return null}
  if(x.kind==='item'){e.name=str(x.name);e.holder=str(x.holder,100);e.quantity=int(x.quantity,-1000000,1000000);if(!e.name||!e.quantity)return null}
  if(x.kind==='contract'){e.title=str(x.title);e.client=str(x.client,100);e.deadline=str(x.deadline,80);e.reward=int(x.reward,0,1000000000);if(!e.title||e.reward===null)return null}
  if(x.kind==='contract-status'){e.contract=str(x.contract,100);e.status=x.status;if(!idok(e.contract)||!states.includes(e.status))return null}
  if(x.kind==='session'){e.title=str(x.title);e.notes=str(x.notes,4000);if(!e.title||!e.notes)return null}
  return e
 }catch{return null}
}
function project(replies){
 const seen=new Set(),items=new Map(),contracts=new Map(),events=[],sessions=[],issues=[];
 let cash=0,duplicates=0,unrecognized=0,archived=0;
 const sorted=[...(replies||[])].sort((a,b)=>String(a.created_at||'').localeCompare(String(b.created_at||'')));
 for(const p of sorted){
  if(p.archived){archived++;continue}
  const e=parse(p.body);if(!e){unrecognized++;continue}
  if(seen.has(e.id)){duplicates++;continue}seen.add(e.id);
  const record={...e,author:str(p.author_name,160),createdAt:p.created_at,replyId:p.id,version:p.version};
  events.push(record);
  if(e.kind==='cash')cash+=e.amount;
  if(e.kind==='item'){
   const key=JSON.stringify([e.name.toLocaleLowerCase('en'),e.holder.toLocaleLowerCase('en')]);
   const row=items.get(key)||{name:e.name,holder:e.holder,quantity:0};row.quantity+=e.quantity;items.set(key,row);
  }
  if(e.kind==='contract')contracts.set(e.id,{...record,status:'accepted'});
  if(e.kind==='session')sessions.push(record);
 }
 for(const e of events.filter(x=>x.kind==='contract-status')){const c=contracts.get(e.contract);if(c){c.status=e.status;c.statusBy=e.author;c.statusAt=e.createdAt}else issues.push(e.id)}
 return {cash,items:[...items.values()].filter(i=>i.quantity!==0),contracts:[...contracts.values()],events,sessions,issues,duplicates,unrecognized,archived}
}
const money=(v,L)=>{let n=Math.abs(v),parts=[];for(const [size,en,es,ens,ess] of [[1000,'Orsal','Orsal','Orsals','Orsales'],[100,'Anchor','Ancla','Anchors','Anclas'],[10,'Tide','Marea','Tides','Mareas'],[1,'Bit','Ola','Bits','Olas']]){const q=Math.floor(n/size);n%=size;if(q)parts.push(q.toLocaleString()+' '+(q===1?L(en,es):L(ens,ess)))}return (v<0?'−':'')+(parts.join(' · ')||'0')};
async function mount(ctx,ledgerId){
 const {api,base,table,page,L,H,date,errorText}=ctx;
 const endpoint=base(table.id)+'/topics',hash='#table/'+encodeURIComponent(table.id)+'/ledger',routeAtStart=location.hash;
 const active=()=>location.hash===routeAtStart;
 const safeDate=s=>{try{return s?date(s):''}catch{return ''}};
 const stateLabels={accepted:['Accepted','Aceptado'],progress:['In progress','En curso'],completed:['Completed','Completado'],paid:['Paid','Cobrado'],cancelled:['Cancelled','Cancelado']};
 const tstate=s=>L(...stateLabels[s]),statusEl=()=>document.querySelector('#shared-ledger-status');
 const status=(msg,bad=false)=>{const e=statusEl();if(e&&active()){e.textContent=msg;e.classList.toggle('bad',bad)}};
 const field=(n,label,max=160,required=false)=>'<label>'+H(label)+'<input name="'+n+'" maxlength="'+max+'"'+(required?' required':'')+'></label>';
 const number=(n,label,min,max,value=0)=>'<label>'+H(label)+'<input name="'+n+'" type="number" inputmode="numeric" min="'+min+'" max="'+max+'" value="'+value+'" required></label>';
 const textArea=(n,label,max)=>'<label>'+H(label)+'<textarea name="'+n+'" rows="3" maxlength="'+max+'"></textarea></label>';
 const selector=(n,label,options)=>'<label>'+H(label)+'<select name="'+n+'">'+options.map(([k,v])=>'<option value="'+H(k)+'">'+H(v)+'</option>').join('')+'</select></label>';
 const shell=(body)=>page(L('Shared campaign ledger','Registro compartido de campaña'),L('One record for the company. Every signed-in member of this table can read it.','Un registro para la compañía. Cada miembro de esta mesa con sesión iniciada puede leerlo.'),'<section class="campaign-panel" id="shared-ledger"><p id="shared-ledger-status" class="campaign-status" role="status" aria-live="polite"></p>'+body+'</section>','ledger');
 const warning='<p class="campaign-fine">'+L('Online journal, using the existing campaign permissions. Balances are calculated from posted records; negative amounts are flagged rather than blocked. Do not post private notes here.','Bitácora en línea con los permisos existentes de campaña. Los saldos se calculan a partir de los registros publicados; los negativos se señalan, no se bloquean. No publiques notas privadas aquí.')+'</p>';
 const list=await api(endpoint);if(!active())return;
 const ledgers=(list.topics||[]).filter(isLedger);
 if(!ledgerId){
  const open=ledgers.filter(x=>!x.archived);
  shell(warning+(ledgers.length?'<div class="campaign-toolbar">'+ledgers.map(x=>'<a class="button cream" href="'+hash+'/'+encodeURIComponent(x.id)+'">'+H(x.title)+(x.archived?' · '+L('Archived','Archivado'):'')+'</a>').join('')+'</div>':'<p>'+L('No shared ledger has been created yet.','Todavía no se ha creado un registro compartido.')+'</p>')+(!open.length&&table.role==='dm'&&!table.archived?'<button type="button" class="button" id="shared-ledger-create">'+L('Create shared ledger','Crear registro compartido')+'</button>':!open.length?'<p>'+L('Ask the DM to create or restore the ledger.','Pide al DM que cree o restaure el registro.')+'</p>':''));
  const b=document.querySelector('#shared-ledger-create');if(b)b.onclick=async()=>{b.disabled=true;try{
   const latest=await api(endpoint),existing=(latest.topics||[]).filter(x=>isLedger(x)&&!x.archived);
   if(existing.length){if(active())location.hash=hash.slice(1)+'/'+encodeURIComponent(existing[0].id);return}
   const result=await api(endpoint,'POST',{title:'Party Ledger / Registro del grupo',body:marker+'\nShared campaign records / Registro compartido de campaña.',session:'',kind:'thread',visibility:'shared'});
   if(active()){if(!result.id)throw Error('No ledger ID');location.hash=hash.slice(1)+'/'+encodeURIComponent(result.id)}
  }catch(e){status(errorText(e),true);b.disabled=false}};
  return;
 }
 const selected=ledgers.find(x=>x.id===ledgerId);if(!selected){shell('<p>'+L('This ledger is unavailable.','Este registro no está disponible.')+'</p><a href="'+hash+'">'+L('All ledgers','Todos los registros')+'</a>');return}
 const url=endpoint+'/'+encodeURIComponent(ledgerId),response=await api(url);
 if(!active())return;if(!isLedger(response.topic)){shell('<p>'+L('Invalid ledger.','Registro no válido.')+'</p>');return}
 const topic=response.topic,replies=response.replies||[],data=project(replies),writable=!table.archived&&!topic.archived;
 const pending=data.contracts.filter(x=>['accepted','progress','completed'].includes(x.status)).reduce((sum,x)=>sum+x.reward,0);
 const paid=data.contracts.filter(x=>x.status==='paid').reduce((sum,x)=>sum+x.reward,0);
 const submitLabel=L('Publish to the table','Publicar para la mesa');
 const form=(kind,title,fields)=>'<details class="ledger-form"><summary>'+H(title)+'</summary><form data-ledger-kind="'+kind+'">'+fields+field('date',L('In-world date (optional)','Fecha en el mundo (opcional)'),80)+'<button class="button" type="submit">'+submitLabel+'</button><p class="campaign-status" data-entry-status role="status"></p></form></details>';
 const common=field('description',L('Reason / description','Motivo / descripción'),500,true);
 const choices=data.contracts.map(c=>[c.id,c.title+' · '+tstate(c.status)]);
 const forms=writable?'<div class="ledger-forms">'+
 form('cash',L('Record income or expense','Registrar ingreso o gasto'),selector('direction',L('Movement','Movimiento'),[['in',L('Deposit','Ingreso')],['out',L('Withdrawal','Retiro')]])+number('amount',L('Amount in Bits / Olas','Importe en Olas'),1,1000000000,1)+common)+
 form('item',L('Add or remove supplies','Añadir o retirar objetos'),selector('direction',L('Movement','Movimiento'),[['in',L('Add','Añadir')],['out',L('Remove','Retirar')]])+field('name',L('Item (use the same name as the ledger)','Objeto (usa el mismo nombre del registro)'),160,true)+field('holder',L('Carried by / storage (optional)','Portador / almacén (opcional)'),100)+number('quantity',L('Quantity','Cantidad'),1,1000000,1)+field('description',L('Reason (optional)','Motivo (opcional)'),500))+
 form('contract',L('Accept a contract','Aceptar un contrato'),field('title',L('Contract','Contrato'),160,true)+field('client',L('Client','Cliente'),100)+field('deadline',L('Deadline','Plazo'),80)+number('reward',L('Agreed reward in Bits','Paga acordada en Olas'),0,1000000000)+field('description',L('Details','Detalles'),500))+
 (choices.length?form('contract-status',L('Update contract status','Actualizar estado de contrato'),selector('contract',L('Contract','Contrato'),choices)+selector('status',L('New status','Nuevo estado'),states.map(x=>[x,tstate(x)]))+field('description',L('Comment (optional)','Comentario (opcional)'),500)):'')+
 form('session',L('Record a session or discovery','Registrar una sesión o descubrimiento'),field('title',L('Title','Título'),160,true)+textArea('notes',L('Shared summary','Resumen compartido'),4000))+'</div>':'<p>'+L('Archived ledger or campaign: read-only.','Registro o campaña archivados: solo lectura.')+'</p>';
 const kpi=(label,value)=>'<div><small>'+H(label)+'</small><strong>'+H(money(value,L))+'</strong></div>';
 const row=(cells)=>'<tr>'+cells.map(x=>'<td>'+H(x)+'</td>').join('')+'</tr>';
 const grid=(heads,rows)=>'<div class="merchant-table"><table><thead><tr>'+heads.map(x=>'<th scope="col">'+H(x)+'</th>').join('')+'</tr></thead><tbody>'+rows.join('')+'</tbody></table></div>';
 const empty=L('No records yet.','Todavía no hay registros.');
 const eventText=e=>e.kind==='cash'?money(e.amount,L)+' · '+e.description:e.kind==='item'?(e.quantity>0?'+':'')+e.quantity+' × '+e.name+(e.holder?' ('+e.holder+')':'')+(e.description?' · '+e.description:''):e.kind==='contract'?e.title+' · '+money(e.reward,L):e.kind==='contract-status'?(data.contracts.find(c=>c.id===e.contract)?.title||L('Unknown contract','Contrato desconocido'))+' · '+tstate(e.status):e.title;
 const flagged=data.cash<0||data.items.some(x=>x.quantity<0)||data.issues.length||data.duplicates||data.unrecognized;
 shell('<div class="campaign-toolbar"><a class="text-link" href="'+hash+'">'+L('All ledgers','Todos los registros')+'</a><button type="button" class="button cream" id="ledger-refresh">'+L('Refresh from server','Actualizar desde el servidor')+' ↻</button><a class="text-link" href="#thread/'+encodeURIComponent(table.id)+'/'+encodeURIComponent(topic.id)+'/raw">'+L('Original journal & revision history','Bitácora original e historial de versiones')+' ↗</a></div>'+warning+
 '<div class="merchant-kpis">'+kpi(L('Shared treasury','Tesorería común'),data.cash)+kpi(L('Pending rewards','Pagas pendientes'),pending)+kpi(L('Marked paid','Marcadas como cobradas'),paid)+'</div>'+
 (flagged?'<p class="campaign-status bad">'+L('Review required: a negative balance, duplicate, unrecognized record or missing contract was detected.','Revisión necesaria: se detectó un saldo negativo, duplicado, registro no reconocido o contrato faltante.')+'</p>':'')+
 '<h3>'+L('Post a record','Publicar un registro')+'</h3>'+forms+
 '<h3>'+L('Shared inventory','Inventario compartido')+'</h3>'+(data.items.length?grid([L('Item','Objeto'),L('Holder','Portador'),L('Quantity','Cantidad')],data.items.map(i=>row([i.name,i.holder||L('Shared storage','Almacén común'),i.quantity]))):'<p>'+empty+'</p>')+
 '<h3>'+L('Contracts','Contratos')+'</h3>'+(data.contracts.length?grid([L('Contract','Contrato'),L('Client / deadline','Cliente / plazo'),L('Status','Estado'),L('Reward','Paga')],data.contracts.map(c=>row([c.title,[c.client,c.deadline].filter(Boolean).join(' · '),tstate(c.status),money(c.reward,L)]))):'<p>'+empty+'</p>')+
 '<p class="campaign-fine">'+L('Marking a contract paid does not add a cash deposit. Record the receipt separately. Moving an item between holders requires a removal and an addition.','Marcar un contrato como cobrado no añade dinero. Registra el ingreso por separado. Transferir un objeto entre portadores requiere una retirada y una adición.')+'</p>'+
 '<h3>'+L('Session journal','Diario de sesiones')+'</h3>'+([...data.sessions].reverse().map(e=>'<article class="campaign-paper"><h4>'+H(e.title)+'</h4><p class="campaign-byline">'+H([e.author,e.date||safeDate(e.createdAt)].filter(Boolean).join(' · '))+'</p><p class="ledger-notes">'+H(e.notes)+'</p></article>').join('')||'<p>'+empty+'</p>')+
 '<h3>'+L('Activity','Actividad')+' ('+data.events.length+')</h3>'+([...data.events].reverse().map(e=>'<article class="forum-reply"><header><strong>'+H(e.author||L('Member','Miembro'))+'</strong><span>'+H(safeDate(e.createdAt))+'</span></header><p>'+H(eventText(e))+'</p>'+(e.date?'<small>'+H(e.date)+'</small>':'')+'</article>').join('')||'<p>'+empty+'</p>')+
 '<p class="campaign-fine">'+L('This view includes the replies returned by the server; archived records do not affect totals. Refresh to see new entries from other members.','Esta vista incluye las respuestas que devuelve el servidor; los registros archivados no afectan los totales. Actualiza para ver nuevas entradas de otros miembros.')+'</p>');
 const host=document.querySelector('#shared-ledger');host.querySelector('#ledger-refresh').onclick=()=>{mount(ctx,ledgerId).catch(e=>status(errorText(e),true))};
 const drafts=new WeakMap();let saving=false;
 host.querySelectorAll('[data-ledger-kind]').forEach(f=>f.onsubmit=async ev=>{
  ev.preventDefault();if(saving)return;const d=new FormData(f),kind=f.dataset.ledgerKind,read=k=>String(d.get(k)||'').trim(),num=k=>Number(d.get(k));
  const previous=drafts.get(f);const event={format,id:previous?.id||uid(),kind,date:read('date'),description:read('description')};
  if(kind==='cash')event.amount=num('amount')*(read('direction')==='out'?-1:1);
  if(kind==='item')Object.assign(event,{name:read('name'),holder:read('holder'),quantity:num('quantity')*(read('direction')==='out'?-1:1)});
  if(kind==='contract')Object.assign(event,{title:read('title'),client:read('client'),deadline:read('deadline'),reward:num('reward')});
  if(kind==='contract-status')Object.assign(event,{contract:read('contract'),status:read('status')});
  if(kind==='session')Object.assign(event,{title:read('title'),notes:read('notes')});
  const out=f.querySelector('[data-entry-status]'),button=f.querySelector('button[type=submit]'),body=JSON.stringify(event);
  if(!parse(body)){out.textContent=L('Check required fields and numbers.','Revisa los campos obligatorios y números.');return}
  if(previous&&previous.body!==body){out.textContent=L('The previous save may have succeeded. Restore the original fields and retry, or refresh the ledger before posting a new record.','El guardado anterior pudo haber tenido éxito. Restaura los campos originales y reintenta, o actualiza el registro antes de publicar otro movimiento.');return}
  drafts.set(f,{id:event.id,body});saving=true;const controls=[...host.querySelectorAll('input,select,textarea,button')].filter(x=>!x.disabled);controls.forEach(x=>x.disabled=true);out.textContent=L('Saving online…','Guardando en línea…');
  try{
   // Check a previous uncertain request before retrying; identical IDs are also deduplicated on read.
   const current=await api(url);
   if(!current.replies?.some(r=>!r.archived&&parse(r.body)?.id===event.id))await api(url+'/replies','POST',{body});
   if(!active())return;drafts.delete(f);f.reset();out.textContent=L('Saved online.','Guardado en línea.');
   await mount(ctx,ledgerId);
  }catch(e){if(active()){out.textContent=errorText(e);controls.forEach(x=>x.disabled=false)}}finally{saving=false}
 });
}
return {mount,isLedger,parse,project,money};
})();
