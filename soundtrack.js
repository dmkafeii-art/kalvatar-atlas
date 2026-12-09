/* Kalvatar's soundtrack, played through one audio element across Atlas routes. */
window.AtlasSoundtrack = (() => {
 'use strict';

 const storage = 'kalvatar-soundtrack-v1';
 const t = (en, es) => window.Pack2?.text(en, es) || en;
 const normalize = value => String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
 const regionNames = {
  'central heartland': 'heartland', 'northern frontier': 'northern-frontier',
  'southern wilds': 'southern-wilds', 'icy expanse': 'icy-expanse',
  'coral kingdoms': 'coral-kingdoms', below: 'below', 'the below': 'below'
 };
 const regionLabels = {
  world: ['The world', 'El mundo'], heartland: ['Central Heartland', 'Corazón Central'],
  'northern-frontier': ['Northern Frontier', 'Frontera del Norte'],
  'southern-wilds': ['Southern Wilds', 'Tierras Salvajes del Sur'],
  'icy-expanse': ['Icy Expanse', 'Extensión Helada'],
  'coral-kingdoms': ['The Coral Kingdoms', 'Los Reinos Coralinos'], below: ['Below', 'Abajo']
 };
 const regionLabel = region => regionLabels[region] ? t(...regionLabels[region]) : region;
 function regionFor(hash, lookup, readable, where) {
  const [path, query] = String(hash || '').replace(/^#/, '').split('?');
  const [route, id] = path.split('/');
  if (route === 'adventurers') {
   const region = new URLSearchParams(query).get('region');
   return region && readable(region) ? region : null;
  }
  if (!route || (route === 'entry' && id === 'kalvatar' && readable(id))) return 'world';
  if (!id || !readable(id)) return null;
  if (route === 'atlas' || route === 'map') return id === 'goldwind' ? 'heartland' : id;
  if (route !== 'entry') return null;
  return where?.(id)?.regionId || regionNames[normalize(lookup(id)?.region)] || null;
 }
 function playlistFor(tracks, region) {
  const regional = tracks.filter(track => track.region === region);
  return regional.length ? regional : tracks.filter(track => track.region === 'world');
 }
 function preferences() {
  try { return JSON.parse(localStorage.getItem(storage)) || {}; }
  catch { return {}; }
 }
 function clock(seconds) {
  const value = Number.isFinite(seconds) ? Math.max(0, Math.floor(seconds)) : 0;
  return Math.floor(value / 60) + ':' + String(value % 60).padStart(2, '0');
 }
 function init() {
  const tracks = (window.AtlasSoundtrackTracks || []).filter(track => track.id && track.title && track.src && track.region);
  if (!tracks.length) return;

  const pref = preferences();
  const audio = document.createElement('audio');
  const session = navigator.mediaSession;
  audio.preload = 'none';
  audio.setAttribute('aria-hidden', 'true');
  audio.volume = .5;
  const adjustableVolume = Math.abs(audio.volume - .5) < .01;
  let level = Number.isFinite(pref.volume) ? Math.max(0, Math.min(1, pref.volume)) : .25;
  let muted = pref.muted === true;
  let repeat = ['off', 'all', 'one'].includes(pref.repeat) ? pref.repeat : 'all';
  let current = null, recommendation = null, external = null;
  let desired = true, blocked = false, failed = false, loadVersion = 0;
  let pending = null, internalPauses = 0;
  let lastMetadata = '';
  audio.volume = level;
  audio.loop = repeat === 'one';

  const ui = document.createElement('div');
  ui.className = 'atlas-soundtrack';
  ui.dataset.contentLang = 'true';
  ui.innerHTML = `
   <div class="ost-nudge" hidden>
    <button class="ost-nudge-choice" type="button" aria-controls="ost-panel"><span></span><strong></strong></button>
    <button class="ost-dismiss" type="button"><span aria-hidden="true">×</span></button>
   </div>
   <div class="ost-dock">
    <button class="ost-toggle" type="button" aria-expanded="false" aria-controls="ost-panel">
     <span aria-hidden="true" class="ost-icon">♫</span><span class="ost-toggle-label"></span>
    </button>
    <button class="ost-quick" type="button"><span aria-hidden="true" class="ost-play-icon"></span><span class="ost-sr"></span></button>
   </div>
   <section class="ost-panel" id="ost-panel" aria-labelledby="ost-heading" hidden>
    <header class="ost-heading-row">
     <h2 id="ost-heading"></h2>
     <button class="ost-close" type="button"><span aria-hidden="true">×</span></button>
    </header>
    <strong class="ost-track"></strong>
    <p class="ost-state" role="status"></p>
    <div class="ost-seek">
     <span class="ost-elapsed" aria-hidden="true">0:00</span>
     <input class="ost-position" type="range" min="0" max="1" step="1" value="0" disabled>
     <span class="ost-length" aria-hidden="true">0:00</span>
    </div>
    <div class="ost-transport">
     <button class="ost-prev" type="button"><span aria-hidden="true" class="ost-step-icon"></span><span class="ost-sr"></span></button>
     <button class="ost-play" type="button"><span aria-hidden="true" class="ost-play-icon"></span><span></span></button>
     <button class="ost-next" type="button"><span aria-hidden="true" class="ost-step-icon"></span><span class="ost-sr"></span></button>
    </div>
    <div class="ost-settings">
     <label class="ost-repeat-label"><span></span><select class="ost-repeat"></select></label>
     <button class="ost-mute" type="button"></button>
    </div>
    <label class="ost-volume-label"><span></span><input class="ost-volume" type="range" min="0" max="1" step=".05"></label>
    <div class="ost-suggestion" hidden>
     <span></span><button class="ost-use-suggestion" type="button"></button>
    </div>
    <h3 class="ost-list-heading"></h3>
    <ol class="ost-playlist"></ol>
   </section>`;
  document.body.append(audio, ui);
  const get = selector => ui.querySelector(selector);
  const toggle = get('.ost-toggle'), panel = get('.ost-panel'), quick = get('.ost-quick');
  const playButton = get('.ost-play'), position = get('.ost-position'), volume = get('.ost-volume');
  const repeatSelect = get('.ost-repeat'), nudge = get('.ost-nudge'), suggestion = get('.ost-suggestion');
  const list = get('.ost-playlist'), state = get('.ost-state');
  let dismissed = null, lastRegion = null;

  volume.value = String(level);
  get('.ost-volume-label').hidden = !adjustableVolume;
  get('.ost-prev').disabled = tracks.length < 2;
  get('.ost-next').disabled = tracks.length < 2;
  const playlist = tracks.map(track => {
   const item = document.createElement('li');
   const button = document.createElement('button');
   button.type = 'button';
   button.className = 'ost-list-track';
   button.dataset.track = track.id;
   const name = document.createElement('strong');
   name.textContent = track.title;
   const region = document.createElement('small');
   const length = document.createElement('span');
   length.textContent = clock(track.duration);
   button.append(name, region, length);
   button.addEventListener('click', () => choose(track, true));
   item.append(button);
   list.append(item);
   return {track, button, region};
  });

  function save() {
   try { localStorage.setItem(storage, JSON.stringify({muted, volume: level, repeat})); }
   catch {}
  }
  function halt() {
   if (audio.paused) return;
   internalPauses++;
   audio.pause();
  }
  function setPanel(open, restore = false) {
   panel.hidden = !open;
   toggle.setAttribute('aria-expanded', String(open));
   drawRecommendation();
   if (open) get('.ost-close').focus();
   else if (restore) toggle.focus();
  }
  function drawRecommendation() {
   const show = recommendation && recommendation.region !== current?.region && dismissed !== recommendation.region;
   nudge.hidden = !show || !panel.hidden;
   suggestion.hidden = !show;
   if (!show) return;
   const region = regionLabel(recommendation.region);
   get('.ost-nudge-choice span').textContent = t('Suggested music','Música sugerida') + ' · ' + region;
   get('.ost-nudge-choice strong').textContent = recommendation.title;
   get('.ost-dismiss').setAttribute('aria-label', t('Dismiss suggestion','Descartar sugerencia'));
   get('.ost-suggestion span').textContent = t('Suggested music','Música sugerida') + ' · ' + region;
   get('.ost-use-suggestion').textContent = t('Play','Reproducir') + ' “' + recommendation.title + '”';
  }
  function drawPosition() {
   const duration = Number.isFinite(audio.duration) ? audio.duration : current?.duration;
   position.disabled = !Number.isFinite(audio.duration) || failed;
   position.max = Number.isFinite(duration) ? String(duration) : '1';
   position.value = String(audio.currentTime || 0);
   get('.ost-elapsed').textContent = clock(audio.currentTime);
   get('.ost-length').textContent = clock(duration);
   position.setAttribute('aria-valuetext', clock(audio.currentTime) + ' / ' + clock(duration));
   if (session?.setPositionState && !position.disabled && audio.duration > 0) {
    try { session.setPositionState({duration:audio.duration, position:Math.min(audio.duration,audio.currentTime), playbackRate:audio.playbackRate}); }
    catch {}
   }
  }
  function render() {
   const playing = !audio.paused && !audio.ended && !muted && !external;
   const pauseLabel = playing ? t('Pause','Pausar') : t('Play','Reproducir');
   for (const button of [quick, playButton]) {
    button.dataset.playing = String(playing);
    button.lastElementChild.textContent = pauseLabel;
   }
   get('.ost-track').textContent = current?.title || t('Original soundtrack','Banda sonora original');
   const message = failed ? t('Track unavailable. Choose another track.','Pista no disponible. Elige otra.') :
    muted ? t('Sound muted','Música silenciada') :
    external ? t('Paused for other media','En pausa por otro contenido') :
    blocked ? t('Tap play to start listening','Toca reproducir para empezar') :
    playing ? t('Playing','Reproduciendo') : t('Paused','En pausa');
   if (state.textContent !== message) state.textContent = message;
   get('.ost-mute').textContent = muted ? t('Unmute','Activar sonido') : t('Mute','Silenciar');
   for (const item of playlist) {
    if (item.track === current) item.button.setAttribute('aria-current', 'true');
    else item.button.removeAttribute('aria-current');
   }
   drawRecommendation();
   drawPosition();
   if (!session || external || !current) return;
   session.playbackState = playing ? 'playing' : 'paused';
   const metaKey = current.id + document.documentElement.lang;
   if (lastMetadata === metaKey) return;
   lastMetadata = metaKey;
   try {
    session.metadata = new MediaMetadata({
     title:current.title, artist:'Kalvatar', album:t('Original soundtrack','Banda sonora original'),
     artwork:[{src:new URL('assets/icons/apple-touch-icon-180.png',location.href).href, sizes:'180x180', type:'image/png'}]
    });
   } catch {}
  }
  function labels() {
   get('.ost-toggle-label').textContent = t('Soundtrack','Banda sonora');
   get('#ost-heading').textContent = t('Soundtrack','Banda sonora');
   get('.ost-close').setAttribute('aria-label', t('Close player','Cerrar reproductor'));
   get('.ost-prev .ost-sr').textContent = t('Previous track','Pista anterior');
   get('.ost-next .ost-sr').textContent = t('Next track','Pista siguiente');
   get('.ost-list-heading').textContent = t('Playlist','Lista de reproducción');
   get('.ost-volume-label span').textContent = t('Volume','Volumen');
   position.setAttribute('aria-label', t('Playback position','Posición de reproducción'));
   get('.ost-repeat-label span').textContent = t('Repeat','Repetición');
   repeatSelect.replaceChildren(
    new Option(t('Off','Desactivada'),'off'), new Option(t('All tracks','Toda la lista'),'all'), new Option(t('Current track','Pista actual'),'one')
   );
   repeatSelect.value = repeat;
   for (const item of playlist) item.region.textContent = regionLabel(item.track.region);
   render();
  }
  async function attempt() {
   if (!desired || muted || external || failed || !current || !audio.paused || pending !== null) return;
   const version = loadVersion;
   pending = version;
   try {
    await audio.play();
    if (version === loadVersion) blocked = false;
   } catch (error) {
    if (version === loadVersion && desired && !muted && !external && error?.name !== 'AbortError') {
     blocked = error?.name === 'NotAllowedError';
     failed = !blocked;
    }
   } finally {
    if (pending === version) pending = null;
    render();
   }
  }
  function choose(track, forcePlay = false) {
   if (forcePlay) {
    desired = true;
    if (muted) { muted = false; save(); }
    if (external) {
     const other = external;
     external = null;
     other.pause();
    }
   }
   if (current !== track || failed) {
    loadVersion++;
    pending = null;
    halt();
    current = track;
    failed = blocked = false;
    audio.src = track.src;
   }
   attempt();
   render();
  }
  function move(offset) {
   if (!current || tracks.length < 2) return;
   const index = tracks.indexOf(current);
   choose(tracks[(index + offset + tracks.length) % tracks.length]);
  }
  function seek(value) {
   if (!Number.isFinite(audio.duration) || !Number.isFinite(value)) return;
   audio.currentTime = Math.max(0, Math.min(audio.duration, value));
   drawPosition();
  }
  function previous() {
   if (audio.currentTime >= 3) seek(0);
   else move(-1);
  }
  function pause() {
   desired = false;
   halt();
   render();
  }
  function togglePlayback() {
   if (!audio.paused && !audio.ended) pause();
   else if (current) choose(current, true);
  }
  function syncRoute() {
   const lookup = id => typeof byId !== 'undefined' ? byId[id] : null;
   const readable = id => !!lookup(id) && (!window.Pack2 || Pack2.canRead(id));
   const region = regionFor(location.hash, lookup, readable, id => window.AtlasMap?.whereIs(id));
   if (lastRegion !== region) dismissed = null;
   lastRegion = region;
   recommendation = region ? tracks.find(track => track.region === region) : null;
   if (!current) {
    const hasLoaded = typeof byId !== 'undefined' && Object.keys(byId).length > 0;
    const waiting = /^#(?:atlas|map|entry)\//.test(location.hash) && !hasLoaded;
    if (!waiting) choose(playlistFor(tracks, region)[0] || tracks[0]);
   }
   drawRecommendation();
  }

  toggle.addEventListener('click', () => setPanel(panel.hidden, true));
  get('.ost-close').addEventListener('click', () => setPanel(false, true));
  get('.ost-nudge-choice').addEventListener('click', () => {
   setPanel(true);
   get('.ost-use-suggestion').focus();
  });
  get('.ost-dismiss').addEventListener('click', () => {
   dismissed = recommendation?.region;
   drawRecommendation();
   toggle.focus();
  });
  get('.ost-use-suggestion').addEventListener('click', () => {
   if (!recommendation) return;
   choose(recommendation, true);
   playButton.focus();
  });
  quick.addEventListener('click', togglePlayback);
  playButton.addEventListener('click', togglePlayback);
  get('.ost-prev').addEventListener('click', previous);
  get('.ost-next').addEventListener('click', () => move(1));
  get('.ost-mute').addEventListener('click', () => {
   muted = !muted;
   if (muted) halt();
   else if (current && desired) choose(current);
   save();
   render();
  });
  repeatSelect.addEventListener('change', () => {
   repeat = repeatSelect.value;
   audio.loop = repeat === 'one';
   save();
  });
  position.addEventListener('input', () => seek(Number(position.value)));
  volume.addEventListener('input', () => {
   level = Number(volume.value);
   audio.volume = level;
   save();
  });
  audio.addEventListener('ended', () => {
   if (repeat === 'one' || (repeat === 'all' && tracks.length === 1)) {
    seek(0);
    attempt();
   } else if (repeat === 'all' || current !== tracks.at(-1)) move(1);
   else pause();
  });
  audio.addEventListener('play', render);
  audio.addEventListener('playing', render);
  audio.addEventListener('pause', () => {
   if (internalPauses) internalPauses--;
   else if (audio.paused && !audio.ended && !external && !failed && !audio.error) desired = false;
   render();
  });
  audio.addEventListener('error', () => {
   if (!audio.error) return;
   failed = true;
   blocked = false;
   render();
  });
  for (const event of ['timeupdate', 'durationchange', 'loadedmetadata', 'seeked']) audio.addEventListener(event, drawPosition);

  function unlock(event) {
   if (blocked && !ui.contains(event.target)) attempt();
  }
  document.addEventListener('click', unlock, true);
  document.addEventListener('keydown', unlock, true);
  document.addEventListener('keydown', event => {
   if (event.key === 'Escape' && !panel.hidden && !document.querySelector('dialog[open]')) setPanel(false, ui.contains(document.activeElement));
  });
  document.addEventListener('play', event => {
   if (event.target === audio || !(event.target instanceof HTMLMediaElement)) return;
   external = event.target;
   halt();
   render();
  }, true);
  function resumeAfterMedia() {
   external = null;
   lastMetadata = '';
   attempt();
   render();
  }
  for (const name of ['pause','ended']) document.addEventListener(name, event => {
   if (event.target === external) resumeAfterMedia();
  }, true);
  if (session) {
   const action = (name, callback) => { try { session.setActionHandler(name, callback); } catch {} };
   action('play', () => current && choose(current, true));
   action('pause', pause);
   action('previoustrack', previous);
   action('nexttrack', () => move(1));
   action('seekto', event => seek(event.seekTime));
   action('seekbackward', event => seek(audio.currentTime - (event.seekOffset || 10)));
   action('seekforward', event => seek(audio.currentTime + (event.seekOffset || 10)));
  }
  window.addEventListener('hashchange', syncRoute);
  document.addEventListener('kalvatar-language', labels);
  const root = document.getElementById('content');
  if (root) new MutationObserver(() => {
   syncRoute();
   if (external && !external.isConnected) resumeAfterMedia();
  }).observe(root, {childList:true});
  document.addEventListener('change', event => {
   if (event.target.id === 'atlas-region') queueMicrotask(syncRoute);
  });
  document.addEventListener('click', event => {
   if (event.target.closest?.('[data-region]')) queueMicrotask(syncRoute);
  });
  labels();
  syncRoute();
 }
 init();
 return {regionFor, playlistFor};
})();
