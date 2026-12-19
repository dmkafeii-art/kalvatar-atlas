// Soundtrack in the connected solo client, in Chromium with phone rules for autoplay (issue #80, P0).
// The four original recordings are packaged unchanged. Nothing plays or downloads until the player taps a
// control. There is one audio element and never more than one track playing. A regional suggestion appears
// in a region with its own music, and track, repeat and volume survive a reload without autoplay.
// Needs the local solo Worker (see ui-browser-check.mjs). No external calls, no real credentials.
import assert from 'node:assert/strict';
import { spawn, execFileSync } from 'node:child_process';
import { mkdtempSync, existsSync, readFileSync, rmSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';

const base = process.env.SOLO_TEST_ORIGIN || 'http://127.0.0.1:8788';
assert.match(base, /^http:\/\/(127\.0\.0\.1|localhost):\d+$/);
const root = new URL('../../', import.meta.url);
let assertions = 0;
const check = (x, msg) => { assert.ok(x, msg); assertions++; };

// The packaged recordings are the approved originals, byte for byte.
const source = readFileSync(new URL('soundtrack-data.js', root), 'utf8');
const tracks = JSON.parse(source.slice(source.indexOf('['), source.lastIndexOf(']') + 1));
check(tracks.length === 4 && tracks.filter(t => t.region === 'world').length === 2 && tracks.filter(t => t.region === 'heartland').length === 2, 'four tracks: two world, two Heartland');
for (const t of tracks) {
  const local = createHash('sha256').update(readFileSync(new URL(t.src, root))).digest('hex');
  const built = createHash('sha256').update(readFileSync(new URL('.solo-build/site/' + t.src, root))).digest('hex');
  check(local === t.sha256 && built === t.sha256, t.id + ' is the approved recording, unchanged in the build');
}

const profile = mkdtempSync(join(tmpdir(), 'solo-music-'));
let chrome, ws, seq = 0;
const outstanding = new Map(), errors = [], mp3 = [];
async function until(fn, msg, ms = 20000) { const end = Date.now() + ms; do { try { const r = await fn(); if (r) return r; } catch {} await delay(150); } while (Date.now() < end); throw Error('Timeout: ' + msg); }
async function rpc(method, params = {}) { const id = ++seq; return new Promise((resolve, reject) => { const t = setTimeout(() => { outstanding.delete(id); reject(Error('CDP timeout: ' + method)); }, 15000); outstanding.set(id, { resolve: v => { clearTimeout(t); resolve(v); }, reject: e => { clearTimeout(t); reject(e); } }); ws.send(JSON.stringify({ id, method, params })); }); }
// userGesture:false is how page scripts run; true is a tap. Phone rules refuse play() without a tap.
async function ev(expression, userGesture = false) { const r = await rpc('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true, userGesture }); if (r.exceptionDetails) throw Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text); return r.result.value; }
const tap = sel => ev(`(()=>{const b=document.querySelector(${JSON.stringify(sel)});if(!b||b.disabled||b.hidden)throw Error('Missing '+${JSON.stringify(sel)});b.click();return true})()`, true);
const audio = "document.querySelector('#soloMusicAudio')";
const playing = `[...document.querySelectorAll('audio,video')].filter(m=>!m.paused).length`;

try {
  const exe = process.env.CHROME_BIN || execFileSync('which', ['google-chrome'], { encoding: 'utf8' }).trim();
  chrome = spawn(exe, ['--headless=new', '--no-sandbox', '--disable-dev-shm-usage', '--disable-background-networking', '--no-first-run', '--autoplay-policy=document-user-activation-required', '--mute-audio', '--remote-debugging-port=0', '--user-data-dir=' + profile, 'about:blank'], { stdio: 'ignore' });
  const portFile = join(profile, 'DevToolsActivePort'); await until(() => existsSync(portFile), 'chrome port');
  const port = readFileSync(portFile, 'utf8').split('\n')[0];
  const pages = await (await fetch('http://127.0.0.1:' + port + '/json/list')).json();
  ws = new WebSocket(pages.find(p => p.type === 'page').webSocketDebuggerUrl);
  await new Promise((resolve, reject) => { ws.addEventListener('open', resolve, { once: true }); ws.addEventListener('error', reject, { once: true }); });
  ws.addEventListener('message', e => {
    const m = JSON.parse(e.data);
    if (m.id && outstanding.has(m.id)) { const p = outstanding.get(m.id); outstanding.delete(m.id); m.error ? p.reject(Error(m.error.message)) : p.resolve(m.result); }
    if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.text);
    if (m.method === 'Network.requestWillBeSent' && /\.mp3(\?|$)/.test(m.params.request.url)) mp3.push(m.params.request.url);
  });
  await rpc('Runtime.enable'); await rpc('Page.enable'); await rpc('Network.enable');
  await rpc('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
  await rpc('Emulation.setTouchEmulationEnabled', { enabled: true });
  await rpc('Page.navigate', { url: base + '/' });
  await until(() => ev("!document.querySelector('#library').hidden"), 'library');

  check(await ev("document.querySelectorAll('audio,video').length===1"), 'one audio element on the page');
  check(await ev(`${audio}.paused && ${audio}.preload==='none' && document.querySelector('#soloMusicTrack').options.length===4`), 'four tracks offered, nothing playing, nothing preloaded');
  const refused = await ev(`${audio}.play().then(()=>'played',e=>e.name)`);
  check(refused === 'NotAllowedError' && await ev(`${audio}.paused`), 'without a tap the phone rules refuse playback (' + refused + ')');
  check(mp3.length === 0, 'no recording downloaded before a tap');

  // A Goldwind game: the Heartland has its own music, so the regional suggestion appears.
  const id = await ev(`fetch('/api/solo/saves',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({requestId:'music-'+Date.now().toString(36)+'-check',startId:'goldwind',language:'en',character:{name:'Music Check',ancestry:'Human',pronouns:'they/them',appearance:'',profession:'sailor',customProfession:'',background:'traveler',customBackground:'',bio:'',goal:'',deathMode:'consequences',attributes:{might:0,finesse:1,endurance:1,intellect:3,insight:2,presence:-1}}})}).then(r=>r.json()).then(b=>b.save?.id||JSON.stringify(b))`);
  check(/^s_[0-9a-f]{32}$/.test(id), 'test save created (' + id + ')');
  await rpc('Page.reload'); await until(() => ev(`!!document.querySelector('[data-save-id="${id}"] button.primary')`), 'save card');
  if (await ev("document.documentElement.lang==='es'")) { await tap('#lang'); await until(() => ev("document.documentElement.lang==='en'"), 'english'); }
  await tap(`[data-save-id="${id}"] button.primary`);
  await until(() => ev("!document.querySelector('#game').hidden && !document.querySelector('#home').disabled"), 'game');
  check(await ev(`${audio}.paused && ${playing}===0`), 'opening a game does not start music');
  check(await ev("!document.querySelector('#soloMusicSuggest').hidden && document.querySelector('#soloMusicSuggest').textContent==='Try regional music'"), 'regional suggestion offered in the Heartland');
  await tap('#soloMusicSuggest');
  check(await ev("['crowns-upon-the-tide','courts-of-the-heartland'].includes(document.querySelector('#soloMusicTrack').value) && document.querySelector('#soloMusicSuggest').hidden"), 'the suggestion selects a Heartland track');
  check(await ev(`${audio}.paused`), 'choosing a track while paused does not start playback');

  await tap('#soloMusicNext');
  await until(() => ev(`!${audio}.paused && ${audio}.currentTime>0`), 'music plays after a tap');
  check(await ev(`${playing}===1 && document.querySelectorAll('audio,video').length===1`), 'one track playing');
  const heard = await ev("document.querySelector('#soloMusicTrack').value");
  check(['crowns-upon-the-tide', 'courts-of-the-heartland'].includes(heard), 'next stays in the Heartland playlist');

  // Leave the game and come back: still one element, one track, and no restart from the interface.
  await tap('#home'); await until(() => ev("!document.querySelector('#library').hidden"), 'library again');
  await tap(`[data-save-id="${id}"] button.primary`); await until(() => ev("!document.querySelector('#game').hidden && !document.querySelector('#home').disabled"), 'game again');
  check(await ev(`${playing}<=1 && document.querySelectorAll('audio,video').length===1`), 'screen changes never add a second player');

  // Preferences persist; a reload never autoplays.
  await ev(`(()=>{const r=document.querySelector('#soloMusicRepeat');r.value='one';r.dispatchEvent(new Event('change'));${audio}.volume=0.4;return true})()`, true);
  await until(() => ev("JSON.parse(localStorage.getItem('kalvatar-solo-soundtrack-v1')||'{}').repeat==='one'"), 'repeat saved');
  await rpc('Page.reload'); await until(() => ev("!document.querySelector('#library').hidden"), 'library after reload');
  check(await ev(`document.querySelector('#soloMusicTrack').value===${JSON.stringify(heard)} && document.querySelector('#soloMusicRepeat').value==='one' && Math.abs(${audio}.volume-0.4)<0.01 && ${audio}.loop`), 'track, repeat and volume restored');
  check(await ev(`${audio}.paused && ${playing}===0`), 'nothing plays after a reload');

  // Served as audio by the Worker's static assets. Byte ranges are reported, not required: see the P0 report.
  const served = await ev("fetch('/assets/soundtrack/beyond-the-horizon.mp3',{headers:{Range:'bytes=0-1'}}).then(r=>({status:r.status,type:r.headers.get('content-type'),range:r.headers.get('content-range')}))");
  check(/^audio\/mpeg/.test(served.type) && [200, 206].includes(served.status), 'recordings served as audio/mpeg');
  console.log('range request: HTTP ' + served.status + (served.range ? ' ' + served.range : ' (whole file)'));
  await ev(`fetch('/api/solo/saves/${id}',{method:'DELETE'}).then(r=>r.status)`);
  check(errors.length === 0, 'no page errors: ' + errors.join(' | '));
  console.log(assertions + ' soundtrack assertions passed');
} finally {
  try { ws?.close(); } catch {}
  chrome?.kill('SIGKILL');
  await delay(200);
  rmSync(profile, { recursive: true, force: true });
}
