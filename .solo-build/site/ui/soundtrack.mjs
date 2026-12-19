// Shared approved Atlas recordings. No playback until a user gesture.
const tracks=(window.AtlasSoundtrackTracks||[]).filter(t=>typeof t.id==='string'&&typeof t.title==='string'&&typeof t.region==='string'&&/^assets\/soundtrack\/[a-z0-9-]+\.mp3$/.test(t.src));
const key='kalvatar-solo-soundtrack-v1';
export function playlistFor(tracks,region){const regional=tracks.filter(t=>t.region===region);return regional.length?regional:tracks.filter(t=>t.region==='world')}
export function nextTrack(list,id,direction=1,wrap=true){if(!list.length)return null;const i=list.findIndex(t=>t.id===id);if(i<0)return list[0];const n=i+direction;return list[n]||(wrap?list[(n+list.length)%list.length]:null)}
const $=id=>document.getElementById(id);
const audio=$('soloMusicAudio'),select=$('soloMusicTrack'),repeat=$('soloMusicRepeat'),suggest=$('soloMusicSuggest');
let pref={};try{pref=JSON.parse(localStorage.getItem(key)||'{}')||{}}catch{}
let lang='en',region='world',current=null,mode=['off','all','one'].includes(pref.repeat)?pref.repeat:'all';
const tr=(en,es)=>lang==='es'?es:en;
function persist(){try{localStorage.setItem(key,JSON.stringify({track:current?.id,repeat:mode,volume:audio.volume,muted:audio.muted}))}catch{}}
function status(){const recommended=playlistFor(tracks,region);suggest.hidden=!recommended.length||recommended.some(t=>t.id===current?.id);suggest.textContent=tr('Try regional music','Probar música regional');}
function play(){audio.play().catch(()=>{$('soloMusicStatus').textContent=tr('Tap Play to start music.','Pulsa reproducir para iniciar la música.')})}
function choose(track,autoplay=false){if(!track)return;current=track;select.value=track.id;audio.src='/'+track.src;audio.loop=mode==='one';$('soloMusicStatus').textContent='';persist();status();if(autoplay)play()}
function step(direction,wrap=true,autoplay=!audio.paused){const list=playlistFor(tracks,current?.region||region);const next=nextTrack(list,current?.id,direction,wrap);if(next)choose(next,autoplay)}
export function syncSoundtrack(nextRegion,nextLang){region=nextRegion||'world';lang=nextLang==='es'?'es':'en';$('soloMusicHeading').textContent=tr('Kalvatar soundtrack','Banda sonora de Kalvatar');$('soloMusicPrev').textContent=tr('Previous','Anterior');$('soloMusicNext').textContent=tr('Next','Siguiente');select.setAttribute('aria-label',tr('Soundtrack track','Pista musical'));repeat.setAttribute('aria-label',tr('Repeat mode','Modo de repetición'));audio.setAttribute('aria-label',tr('Music player','Reproductor de música'));for(const [value,en,es] of [['off','Repeat off','Sin repetir'],['all','Repeat playlist','Repetir lista'],['one','Repeat track','Repetir pista']]){const o=[...repeat.options].find(o=>o.value===value);if(o)o.textContent=tr(en,es)}status()}
if(tracks.length){
 for(const t of tracks){const o=document.createElement('option');o.value=t.id;o.textContent=t.title;select.append(o)}
 try{audio.volume=Number.isFinite(pref.volume)?Math.max(0,Math.min(1,pref.volume)):.25}catch{}
 audio.muted=pref.muted===true;repeat.value=mode;
 choose(tracks.find(t=>t.id===pref.track)||playlistFor(tracks,'world')[0]||tracks[0]);
 select.onchange=()=>choose(tracks.find(t=>t.id===select.value),!audio.paused);
 repeat.onchange=()=>{mode=repeat.value;audio.loop=mode==='one';persist()};
 $('soloMusicPrev').onclick=()=>step(-1,true,true);
 $('soloMusicNext').onclick=()=>step(1,true,true);
 suggest.onclick=()=>choose(playlistFor(tracks,region)[0],!audio.paused);
 audio.addEventListener('ended',()=>{if(mode!=='one')step(1,mode==='all',true)});
 audio.addEventListener('volumechange',persist);
 audio.addEventListener('error',()=>{$('soloMusicStatus').textContent=tr('Track unavailable. Choose another.','Pista no disponible. Elige otra.')});
}else $('soloMusic').hidden=true;
syncSoundtrack('world',document.documentElement.lang);
