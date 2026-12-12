/* Offline reading for the Living Atlas (service worker; scope /kalvatar-atlas/ on GitHub Pages,
 * / on the signed-in Atlas server).
 *
 * Online, nothing changes: pages, scripts, styles and data always come from the network
 * (so every ?v= update arrives as before) and a copy is kept. Offline, the last copy is used,
 * so the pages and entries a reader has opened keep working at a table without signal.
 * Images and fonts are kept the first time they are shown (their names change when they change).
 *
 * Only this site's own files are handled; other sites on dmkafeii-art.github.io and the old
 * Munitorum copy in /munitorum/ are left alone. To switch it off, replace this file with one
 * that calls self.registration.unregister().
 *
 * Signed-in data is never touched: the campaign API (/api/…), sign-in and sign-out, the OAuth
 * callback and the server's own /_next/ files go straight to the network, and no response
 * marked private or no-store is ever kept. Copies an older version of this file may have kept
 * of such responses are deleted when this version starts.
 */
const CACHE = 'kalvatar-atlas-v2';
const MAX_IMAGES = 400;
const scope = new URL('./', self.location).pathname;
// Server routes that carry an account: never answered by this worker, never kept.
const PRIVATE_ROUTE = /^(?:api|_next|callback|auth|oauth|signin|signout|login|logout)(?:[\/\-_.?]|$)/i;
const isPrivatePath = path => path.startsWith('/api/') || PRIVATE_ROUTE.test(path.startsWith(scope) ? path.slice(scope.length) : path.replace(/^\//, ''));
const isPrivateResponse = response => /\b(?:no-store|private)\b/i.test(response.headers.get('Cache-Control') || '');

self.addEventListener('install', event => {
  self.skipWaiting();
  event.waitUntil(caches.open(CACHE).then(async cache => { const page = await fetch(scope); if (page.ok && !isPrivateResponse(page)) await cache.put(scope, page); }).catch(() => {}));
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) if (key.startsWith('kalvatar-atlas-') && key !== CACHE) await caches.delete(key);
    const cache = await caches.open(CACHE);
    for (const request of await cache.keys()) {
      const kept = isPrivatePath(new URL(request.url).pathname) ? null : await cache.match(request);
      if (!kept || isPrivateResponse(kept)) await cache.delete(request);
    }
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin || !url.pathname.startsWith(scope) || url.pathname.startsWith(scope + 'munitorum/')) return;
  if (isPrivatePath(url.pathname) || request.headers.has('authorization') || request.cache === 'no-store') return;
  if (request.headers.has('range')) return;
  if (/\.(?:mp3|m4a|ogg|opus|wav)$/i.test(url.pathname)) return; // music streams from the network, never into the cache
  const asset = /\.(?:webp|png|jpe?g|gif|svg|woff2?|ttf)$/i.test(url.pathname);
  event.respondWith(asset ? cacheFirst(request) : networkFirst(request));
});

async function networkFirst(request) {
  const cache = await caches.open(CACHE);
  try {
    const response = await fetch(request);
    if (response.ok && response.type === 'basic' && !isPrivateResponse(response)) keepLatest(cache, request, response.clone());
    return response;
  } catch (error) {
    const navigate = request.mode === 'navigate';
    const hit = await cache.match(request, { ignoreSearch: navigate }) || (navigate && await cache.match(scope)) || await sameFile(cache, request);
    if (hit) return hit;
    throw error;
  }
}

async function cacheFirst(request) {
  const cache = await caches.open(CACHE);
  const hit = await cache.match(request);
  if (hit) return hit;
  const response = await fetch(request);
  if (response.ok && response.type === 'basic' && !isPrivateResponse(response)) { await cache.put(request, response.clone()); trimImages(cache); }
  return response;
}

// Keep one copy per file: a new ?v= replaces the old one instead of piling up.
async function keepLatest(cache, request, response) {
  const path = new URL(request.url).pathname;
  for (const old of await cache.keys()) if (old.url !== request.url && new URL(old.url).pathname === path) await cache.delete(old);
  await cache.put(request, response);
}
// Offline, a file asked for with a newer ?v= than the one kept still gets the kept copy.
async function sameFile(cache, request) {
  const path = new URL(request.url).pathname;
  for (const old of await cache.keys()) if (new URL(old.url).pathname === path) return cache.match(old);
  return null;
}
let trimming = false;
async function trimImages(cache) {
  if (trimming) return;
  trimming = true;
  try {
    const images = (await cache.keys()).filter(r => /\.(?:webp|png|jpe?g|gif)$/i.test(new URL(r.url).pathname));
    for (const old of images.slice(0, Math.max(0, images.length - MAX_IMAGES))) await cache.delete(old);
  } finally { trimming = false; }
}
