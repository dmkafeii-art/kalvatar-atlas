// The Worker as it runs: the light lore index plus private passage files gives the same retrieval as the full
// projection, stays small enough for the Free plan, and the real worker.mjs refuses outside requests for
// passages, reads them through ASSETS, and only trusts the development sign-in on plain-http loopback.
// Needs the build outputs: node solo/server/prepare-site.mjs
import { readFileSync, existsSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { buildRuntime } from '../data/build.mjs';
import { createWorld } from '../server/lib/world.mjs';
import { lore, makeCounter, secretLeaks, createD1, CHARACTER, rid, signIn } from './server-helpers.mjs';

const counter = makeCounter(), ok = counter.assert;
const root = new URL('../../', import.meta.url);
const L = lore();
const { index, passages } = buildRuntime(L);
ok(JSON.stringify(index.demographics) === JSON.stringify(L.demographics || {}), 'runtime keeps public regional NPC weights');
const byId = new Map(passages.map(p => [p.id, p]));

// Shape and size.
ok(index.schema === 'kalvatar-solo-lore-index/1' && index.worldVersion === L.worldVersion, 'index schema and world version');
ok(index.entries.every(e => e.sections.every(s => Object.keys(s).sort().join() === 'ref,title')) && index.entries.every(e => !('images' in e)), 'index carries section titles and refs only');
ok(passages.length === L.entries.length && L.entries.every(e => JSON.stringify(byId.get(e.id).sections.map(s => s.text)) === JSON.stringify(e.sections.map(s => s.text))), 'passages hold exactly the public section text');
const indexGzip = gzipSync(JSON.stringify(index)).length;
ok(indexGzip < 1_000_000, `index ${Math.round(indexGzip / 1024)} KB gzipped, well under the Free plan's 3 MB Worker limit`);
ok(secretLeaks(index).leaks.length === 0 && secretLeaks(passages).leaks.length === 0, 'no GM secret in the index or the passages');
for (const k of ['npcs', 'creatures', 'encounterTables', 'occupations', 'religions', 'policy']) ok(!(k in index), `${k} not carried by the Worker`);

// Same retrieval from the index with passages as from the full projection, in both languages.
let loads = 0;
const full = createWorld(L);
const light = createWorld(index, { passages: async id => { loads++; return structuredClone(byId.get(id)); } });
const QUERIES = [
  { placeId: 'goldwind', siteId: 'sovereign-harbor', text: '', language: 'en' },
  { placeId: 'goldwind', siteId: 'sentinel-docks', text: 'I ask about the Reckoners Hall and the Sentinel light', language: 'en' },
  { placeId: 'goldwind', siteId: null, text: 'Pregunto por la Casa de los Tesoreros y los Cazadores', language: 'es' },
  { placeId: 'duskmire-haven', siteId: null, text: 'Where do the smugglers drink?', language: 'en' },
  { placeId: 'kaskan', siteId: null, text: 'Busco noticias de Jakupur y de House Holst', language: 'es', entryIds: ['jakupur'] },
];
for (const q of QUERIES) {
  const a = await full.retrieve(q), b = await light.retrieve(q);
  ok(JSON.stringify(a) === JSON.stringify(b) && a.length > 0, `same lore for ${q.placeId} ${q.language} "${q.text.slice(0, 24)}"`);
}
// Factual questions must survive crowded scenes and a deliberately small public lore budget.
const crowdedIds=L.entries.filter(e=>e.id!=='hunters'&&e.id!=='the-ranking'&&e.id!=='goldwind').slice(0,4).map(e=>e.id);
for(const [language,text,expected] of [
  ['en','What are the Hunters and what are their ranks?','hunters'],
  ['es','¿Qué son los Cazadores y cuáles son sus rangos?','hunters'],
  ['en','Tell me about the Hunters Ranking','the-ranking'],
  ['es','¿Cómo funcionan las compañías de Cazadores?','hunter-companies'],
]){
  const q={placeId:'goldwind',text,language,priorityIds:crowdedIds,budgetChars:1800};
  const a=await full.retrieve(q),b=await light.retrieve(q);
  ok(!!full.entry(expected),expected+' exists in published lore');
  ok(a[0]?.entry===expected&&a[0]?.query===true,expected+' is grounded before crowded place lore ('+language+')');
  ok(JSON.stringify(a)===JSON.stringify(b),expected+' same priority in Worker index');
  ok(a.reduce((n,s)=>n+s.text.length+s.title.length+8,0)<=q.budgetChars,expected+' respects retrieval cap');
}
const before = loads;
await light.retrieve(QUERIES[1]);
ok(loads === before, 'passages are cached after the first load');
ok(JSON.stringify(full.mentioned('Ask at the Reckoners’ Hall about the Widow’s Teeth')) === JSON.stringify(full.mentioned("ask at the reckoners' hall about the widows teeth")), 'names match with either apostrophe');
const failing = createWorld(index, { passages: async () => { throw new Error('offline'); } });
const degraded = await failing.retrieve(QUERIES[1]);
ok(degraded.length > 0 && degraded.every(s => s.ref.endsWith('#/summary') || s.kind === 'rumor'), 'a missing passage degrades to summaries, never an error');
let threw = false; try { createWorld(index); } catch { threw = true; }
ok(threw, 'the index cannot be used without a passage loader');

// The real worker.mjs, against an in-memory D1 and the built static site.
const site = new URL('.solo-build/site/', root);
ok(existsSync(new URL('index.html', site)) && existsSync(new URL(`_lore/${L.worldVersion}/goldwind.json`, site)), 'site built with client and passages');
const worker = (await import('../server/worker.mjs')).default;
let assetReads = [];
const ASSETS = { async fetch(req) {
  const path = new URL(req.url).pathname.replace(/^\//, '') || 'index.html';
  assetReads.push(path);
  const file = new URL(path, site);
  return existsSync(file) && !path.includes('..') ? new Response(readFileSync(file)) : new Response('missing', { status: 404 });
} };
const db = createD1();
db.sql.prepare("INSERT INTO solo_invites (email, invited_at) VALUES ('dev@example.test', 'now')").run();
const local = { SOLO_DB: db, ASSETS, SOLO_ORIGIN: 'http://127.0.0.1:8788', SOLO_DEV_USER: 'dev@example.test', SOLO_AI_MODE: 'mock', SOLO_USER_TURNS_PER_MINUTE: '1000' };
const call = (env, path, init = {}) => worker.fetch(new Request(env.SOLO_ORIGIN + path, init), env);

const outside = await call(local, `/_lore/${L.worldVersion}/goldwind.json`);
ok(outside.status === 404 && !assetReads.length, 'outside requests for passages are refused before any read');
ok((await call(local, '/')).status === 200, 'the client is served');
ok((await call({ ...local, SOLO_DB: undefined }, '/api/solo/session')).status === 503, 'no database, no API');
const session = await (await call(local, '/api/solo/session')).json();
ok(session.signedIn && session.alpha && session.narrator.mode === 'mock', 'loopback development sign-in, mock narrator');
const post = (env, path, body) => call(env, path, { method: 'POST', headers: { Origin: env.SOLO_ORIGIN, 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
const created = await (await post(local, '/api/solo/saves', { requestId: rid(), character: CHARACTER, startId: 'goldwind', language: 'en' })).json();
assetReads = [];
const turn = await (await post(local, `/api/solo/saves/${created.save.id}/turns`, { turnId: rid('t'), expectedVersion: 1, action: { type: 'free', text: 'I ask about the Reckoners Hall' } })).json();
ok(turn.turn.lore.some(l => l.ref.startsWith('goldwind#/sections/')) && turn.turn.lore.some(l => l.ref.startsWith('reckoners-hall#/sections/')), 'passages reach the narrator context');
ok(assetReads.length > 0 && assetReads.every(p => p.startsWith(`_lore/${L.worldVersion}/`)), 'the Worker read passages through ASSETS only');

// The development sign-in never works on an https origin, nor from another origin.
const https = { ...local, SOLO_ORIGIN: 'https://solo.example.test', GOOGLE_CLIENT_ID: 'x.apps.googleusercontent.com', GOOGLE_CLIENT_SECRET: 'test-only' };
ok((await (await call(https, '/api/solo/session')).json()).signedIn === false, 'SOLO_DEV_USER ignored on https');
ok((await call(https, '/api/solo/saves')).status === 401, 'https requires a real session');
const wrongOrigin = await worker.fetch(new Request('http://localhost:9999/api/solo/session'), local);
ok((await wrongOrigin.json()).signedIn === false, 'SOLO_DEV_USER ignored from another origin');

// Staging-like: Google sessions only, and only invited emails play.
const gdb = createD1();
const staging = { SOLO_DB: gdb, ASSETS, SOLO_ORIGIN: 'https://solo.example.test', GOOGLE_CLIENT_ID: 'x.apps.googleusercontent.com', GOOGLE_CLIENT_SECRET: 'test-only', SOLO_AI_MODE: 'mock' };
const invitedUser = signIn(gdb, { email: 'invited@example.test' }), stranger = signIn(gdb, { email: 'stranger@example.test', invite: false });
const asUser = (u, path, init = {}) => worker.fetch(new Request(staging.SOLO_ORIGIN + path, { ...init, headers: { Cookie: u.cookie, ...(init.headers || {}) } }), staging);
ok((await asUser(invitedUser, '/api/solo/saves')).status === 200, 'an invited Google account plays');
ok((await asUser(stranger, '/api/solo/saves')).status === 403, 'a signed-in stranger is refused');
const strangerSession = await (await asUser(stranger, '/api/solo/session')).json();
ok(strangerSession.signedIn && !strangerSession.alpha && strangerSession.quotas === null, 'the stranger learns only that they are not invited');
const strangerCreate = await asUser(stranger, '/api/solo/saves', { method: 'POST', headers: { Origin: staging.SOLO_ORIGIN, 'Content-Type': 'application/json' }, body: JSON.stringify({ requestId: rid(), character: CHARACTER, startId: 'goldwind', language: 'en' }) });
ok(strangerCreate.status === 403 && gdb.sql.prepare('SELECT COUNT(*) AS n FROM solo_saves').get().n === 0, 'a stranger cannot create a save');
ok(secretLeaks(turn).leaks.length === 0, 'no GM secret in a turn built from passages');

console.log(`${counter.count} runtime assertions passed (Worker lore index ${Math.round(indexGzip / 1024)} KB gzipped, ${passages.length} private passages)`);
