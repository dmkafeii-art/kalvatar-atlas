// What reaches the browser: the client package built by solo/prepare-client.mjs (Nova) and served as the
// Worker's static assets. Only allowlisted files, no Atlas entries, no lore projection, no server code, no
// credentials, no GM secret, a strict Content-Security-Policy, and the private /_lore passages kept apart.
// Needs the build outputs: node solo/server/prepare-site.mjs
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { LIVING_ASSETS } from '../server/lib/living-world.mjs';
import { makeCounter, secretLeaks, catalog } from './server-helpers.mjs';

const counter = makeCounter(), ok = counter.assert;
const root = new URL('../../', import.meta.url);
const walk = dir => readdirSync(dir).flatMap(n => { const p = new URL(n, dir); return statSync(p).isDirectory() ? walk(new URL(n + '/', dir)).map(x => n + '/' + x) : [n]; });
const client = walk(new URL('.solo-build/client/', root));
const ALLOWED = [/^index\.html$/, /^_headers$/, /^ui\/alpha\.(css|mjs)$/, /^ui\/(soundtrack|portrait)\.mjs$/, /^soundtrack-data\.js$/, /^assets\/soundtrack\/[a-z0-9-]+\.mp3$/, /^rules\.mjs$/, /^character\.mjs$/, /^data\/catalog\.public\.json$/, /^assets\/fonts\/[a-z0-9-]+\.woff2?$/, /^assets\/scenes\/[a-z0-9-]+-(480|960)\.webp$/];
const strays = client.filter(f => !ALLOWED.some(re => re.test(f))&&!LIVING_ASSETS.includes(f));
ok(strays.length === 0, `only allowlisted files in the client (${strays.join(', ')})`);
ok(client.filter(f=>!f.startsWith('assets/soundtrack/')&&f!=='soundtrack-data.js'&&f!=='ui/soundtrack.mjs'&&f!=='ui/portrait.mjs').length < 60, `small client (${client.length} files)`);
const manifest=readFileSync(new URL('soundtrack-data.js',root),'utf8');
const approved=JSON.parse(manifest.slice(manifest.indexOf('['),manifest.lastIndexOf(']')+1));
ok(approved.every(t=>client.includes(t.src))&&client.filter(f=>f.startsWith('assets/soundtrack/')).every(f=>approved.some(t=>t.src===f)), 'only approved soundtrack recordings packaged');
const starts = new Set(catalog().starts.flatMap(s => [s.image?.src, s.image?.thumb]).filter(Boolean));
ok(client.filter(f => f.startsWith('assets/scenes/')).every(f => starts.has(f)||LIVING_ASSETS.includes(f)), 'scene art is published start or allowlisted venue art');

ok(LIVING_ASSETS.every(f=>client.includes(f)), 'approved venue art and portrait packaged');
const texts = client.filter(f => /\.(html|mjs|css|json|_headers)$|^_headers$/.test(f)).map(f => [f, readFileSync(new URL('.solo-build/client/' + f, root), 'utf8')]);
const all = texts.map(([, t]) => t).join('\n');
ok(secretLeaks(texts.map(([, t]) => t)).leaks.length === 0, 'no GM secret anywhere in the client');
for (const bad of ['"secret"', 'Game Master’s secrets', 'GOOGLE_CLIENT_SECRET', 'SOLO_AI_KEY', 'SOLO_DEV_USER', 'google-auth', 'server/lib', 'lore.public', 'lore.index', 'entries.json', '_lore/', 'solo_settings'])
  ok(!all.includes(bad), `client never mentions ${bad}`);
ok(!/\bsk-[A-Za-z0-9_-]{16,}|\bAKIA[0-9A-Z]{16}\b|-----BEGIN [A-Z ]*PRIVATE KEY/.test(all), 'nothing shaped like an API key or private key');
const catalogText = texts.find(([f]) => f === 'data/catalog.public.json')[1];
ok(catalogText === readFileSync(new URL('solo/data/catalog.public.json', root), 'utf8'), 'the catalog served is the committed public catalog');
const imports = [...texts.filter(([f]) => f.endsWith('.mjs')).map(([, t]) => t).join('\n').matchAll(/import[^'"]*['"]([^'"]+)['"]/g)].map(m => m[1]);
ok(imports.every(p => /^\/ui\/(soundtrack|portrait)\.mjs(\?v=\d+)?$/.test(p)||/^\/(rules|character)\.mjs(\?v=\d+)?$|^\.\/rules\.mjs(\?v=\d+)?$/.test(p)), `browser modules import only the shared rules (${imports.join(', ')})`);
const ui = texts.find(([f]) => f === 'ui/alpha.mjs')[1];
ok(!/innerHTML\s*=|insertAdjacentHTML|outerHTML\s*=|document\.write|eval\(|new Function/.test(ui), 'the client never writes HTML from strings or evaluates code');
const fetches = [...ui.matchAll(/fetch\(\s*([^,)]+)/g)].map(m => m[1].trim());
ok(fetches.every(f => /^'\/api\/solo\/'\s*\+|^'\/data\/catalog\.public\.json|^path$/.test(f)), `same-origin fetches only (${fetches.join(' | ')})`);

const headers = texts.find(([f]) => f === '_headers')[1];
ok(/Content-Security-Policy: default-src 'self'/.test(headers) && !/unsafe-inline|unsafe-eval|\*/.test(headers.split('Content-Security-Policy:')[1].split('\n')[0]), 'strict CSP, no inline or eval, no wildcards');
ok(/frame-ancestors 'none'/.test(headers) && /X-Frame-Options: DENY/.test(headers) && /nosniff/.test(headers), 'no framing, no sniffing');

// The site adds only the private passages, under /_lore/, which the Worker refuses to outside requests.
const site = walk(new URL('.solo-build/site/', root));
const extra = site.filter(f => !client.includes(f));
ok(extra.length > 600 && extra.every(f => /^_lore\/w-[0-9a-f]{12}\/[a-z0-9-]+\.json$/.test(f)), 'the site is the client plus /_lore passages only');
const wrangler = readFileSync(new URL('solo/server/wrangler.jsonc', root), 'utf8');
ok(/"run_worker_first":\s*\[[^\]]*"\/_lore\/\*"/.test(wrangler), 'the Worker runs first for /_lore/*');

console.log(`${counter.count} client package assertions passed (${client.length} files to the browser)`);
