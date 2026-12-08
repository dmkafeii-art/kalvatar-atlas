/* Nova: regional soundtrack. One audio element, opt-out saved, no playback before assets are installed. */
window.AtlasSoundtrack=(()=>{
'use strict';
const STORAGE='kalvatar-soundtrack-v1';
const getPrefs=()=>{try{return JSON.parse(localStorage.getItem(STORAGE)||'{}')||{}}catch{return {}}};
const t=(en,es)=>window.Pack2?.text(en,es)||en;
const normalize=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const regionNames={'central heartland':'heartland','northern frontier':'northern-frontier','southern wilds':'southern-wilds','icy expanse':'icy-expanse','coral kingdoms':'coral-kingdoms','below':'below','the below':'below'};
function regionFor(hash,lookup,readable,where){
 const [route,id]=String(hash||'').replace(/^#/,'').split('/');
 if(!id)return 'world';
 if(route==='atlas'||route==='map')return readable(id)?(id==='goldwind'?'heartland':id):'world';
 if(route!=='entry'||!readable(id))return 'world';
 const region=where?.(id)?.regionId||regionNames[normalize(lookup(id)?.region)];
 return region||'world';
}
const playlistFor=(tracks,region)=>{const local=tracks.filter(x=>x.region===region);return local.length?local:tracks.filter(x=>x.region==='world')};
function init(){
 const tracks=(window.AtlasSoundtrackTracks||[]).filter(x=>x.id&&x.title&&x.src&&x.region);
 if(!tracks.length)return;
 const pref=getPrefs(),audio=document.createElement('audio');
 audio.preload='none';audio.volume=Number.isFinite(pref.volume)?Math.max(0,Math.min(1,pref.volume)):.25;audio.setAttribute('aria-hidden','true');
 document.body.append(audio);
 let muted=pref.muted===true,region='world',queue=[],index=0,current=null,blocked=false,failed=false,external=null,generation=0;
 const save=()=>{try{localStorage.setItem(STORAGE,JSON.stringify({muted,volume:audio.volume}))}catch{}};
 const ui=document.createElement('div');ui.className='atlas-soundtrack';ui.dataset.contentLang='true';
 ui.innerHTML='<button type="button" class="ost-toggle"><span aria-hidden="true" class="ost-icon">♫</span><span class="ost-toggle-label"></span></button><details class="ost-details"><summary aria-label="Soundtrack details" title="Soundtrack">⋯</summary><div class="ost-panel"><p class="ost-heading">KALVATAR / ORIGINAL SOUNDTRACK</p><strong class="ost-track"></strong><p class="ost-state" role="status"></p><div class="ost-controls"><button type="button" class="ost-start"></button><button type="button" class="ost-next"></button><label class="ost-volume-label"><span></span><input type="range" min="0" max="1" step=".05"></label></div></div></details>';
 document.body.append(ui);
 const toggle=ui.querySelector('.ost-toggle'),label=ui.querySelector('.ost-toggle-label'),state=ui.querySelector('.ost-state'),name=ui.querySelector('.ost-track'),next=ui.querySelector('.ost-next'),volume=ui.querySelector('input'),start=ui.querySelector('.ost-start'),detail=ui.querySelector('summary');
 volume.value=String(audio.volume);
 function render(){
  const playing=!audio.paused&&!muted&&!external;
  label.textContent=muted?t('Play music','Activar música'):t('Mute','Silenciar');
  toggle.setAttribute('aria-label',label.textContent);toggle.setAttribute('aria-pressed',String(!muted));
  ui.querySelector('.ost-icon').textContent=playing?'♫':'♪';
  name.textContent=current?.title||t('Original soundtrack','Banda sonora original');
  state.textContent=failed?t('Track unavailable. Try the next track.','Pista no disponible. Prueba la siguiente.'):muted?t('Music silenced','Música silenciada'):external?t('Paused for other media','En pausa por otro contenido'):blocked?t('Tap to start music','Toca para activar la música'):playing?t('Playing','Reproduciendo'):t('Ready','Lista para reproducir');
  start.textContent=t('Start playback','Iniciar reproducción');start.hidden=!blocked||muted;next.textContent=t('Next track','Siguiente pista');next.disabled=queue.length<2;ui.querySelector('.ost-volume-label span').textContent=t('Volume','Volumen');
  detail.setAttribute('aria-label',t('Soundtrack settings','Ajustes de banda sonora'));detail.title=t('Soundtrack','Banda sonora');
 }
 async function attempt(){
  if(muted||external||failed||!current||!audio.paused)return;
  const token=generation;
  try{await audio.play();if(token===generation)blocked=false}catch(e){if(token===generation&&!muted){blocked=e?.name==='NotAllowedError';failed=!blocked&&e?.name!=='AbortError'}}finally{render()}
 }
 function select(i,autostart=true){
  if(!queue.length)return;
  index=(i+queue.length)%queue.length;const target=queue[index];
  if(current?.id!==target.id){generation++;audio.pause();current=target;audio.src=target.src;blocked=false;failed=false}
  if(autostart)attempt();render();
 }
 function sync(){
  const lookup=id=>typeof byId!=='undefined'?byId[id]:null;
  const readable=id=>!!lookup(id)&&(!window.Pack2||Pack2.canRead(id));
  region=regionFor(location.hash,lookup,readable,id=>window.AtlasMap?.whereIs(id));
  const target=playlistFor(tracks,region);
  if(target.map(x=>x.id).join('|')!==queue.map(x=>x.id).join('|')){queue=target;select(0)}
  else if(!muted&&!blocked&&!failed)attempt();
  render();
 }
 toggle.addEventListener('click',()=>{
  if(!muted){muted=true;generation++;audio.pause()}
  else{muted=false;failed=false;blocked=false;attempt()}
  save();render();
 });
 start.addEventListener('click',()=>{blocked=false;attempt()});
 next.addEventListener('click',()=>select(index+1,!muted));
 volume.addEventListener('input',()=>{audio.volume=Number(volume.value);save()});
 audio.addEventListener('ended',()=>select(index+1));audio.addEventListener('play',render);audio.addEventListener('pause',render);
 audio.addEventListener('error',()=>{failed=true;blocked=false;render()});
 const unlock=e=>{if(!muted&&blocked&&!external&&!ui.contains(e.target))attempt()};
 document.addEventListener('click',unlock,{capture:true});document.addEventListener('keydown',unlock,{capture:true});
 document.addEventListener('play',e=>{if(e.target!==audio&&e.target instanceof HTMLMediaElement){external=e.target;generation++;audio.pause();render()}},true);
 for(const event of ['pause','ended'])document.addEventListener(event,e=>{if(e.target===external){external=null;attempt();render()}},true);
 window.addEventListener('hashchange',sync);
 const root=document.getElementById('content');
 if(root)new MutationObserver(()=>{sync();if(external&&!external.isConnected){external=null;attempt()}}).observe(root,{childList:true});
 document.addEventListener('change',e=>{if(e.target.id==='atlas-region')queueMicrotask(sync)});
 document.addEventListener('click',e=>{if(e.target.closest?.('[data-region]'))queueMicrotask(sync)});
 sync();
}
init();
return {regionFor,playlistFor};
})();
