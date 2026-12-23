// Kalvatar: Tales of the Isles, the solo RPG Worker. Isolated from the Atlas and from Campaigns:
// its own Worker name, its own D1 database (binding SOLO_DB), its own origin and cookies.
// Build first: node solo/server/prepare-site.mjs (lore index, private passages, Nova's client).
import index from '../../.solo-build/lore.index.json' with { type: 'json' };
import scenario from './fixtures/goldwind-alpha.mjs';
import { createGoogleAuth } from '../../server/google-auth.mjs';
import { createWorld } from './lib/world.mjs';
import { createEngine } from './lib/engine.mjs';
import { createBudget, limitsFrom } from './lib/budget.mjs';
import { createNarrator, narratorConfig } from './lib/narrator/index.mjs';
import { warmUp } from './lib/warm-up.mjs';
import { createSoloService } from './lib/service.mjs';

// Section text lives in the Worker's static assets under /_lore/<worldVersion>/<id>.json. Outside requests for
// /_lore/* are refused below; the Worker reads them only through its own ASSETS binding.
let assets = null;
async function loadPassage(id) {
  if (!assets || !/^[a-z0-9-]+$/.test(id)) throw new Error('passage unavailable');
  const res = await assets.fetch(new Request(`https://solo.assets/_lore/${index.worldVersion}/${id}.json`));
  if (!res.ok) throw new Error('passage unavailable');
  return res.json();
}
// Built once, at startup, so the index work never counts against a request's CPU time.
const engine = createEngine({ world: createWorld(index, { passages: loadPassage }), scenarios: [scenario] });
// Compile the text patterns now, on the startup allowance, not inside the first player's turn.
await warmUp(engine);

// Local development only: a fixed user when the origin is plain-http loopback. Never active on https.
export function devAuth(env) {
  const origin = env.SOLO_ORIGIN || '';
  const loopback = /^http:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/.test(origin);
  if (!loopback || !env.SOLO_DEV_USER) return null;
  const email = String(env.SOLO_DEV_USER).toLowerCase();
  return {
    async user(request) {
      if (new URL(request.url).origin !== origin) return null;
      const userId = 'dev_' + email.replace(/[^a-z0-9]/g, '-'), stamp = new Date().toISOString();
      await env.SOLO_DB.prepare('INSERT INTO users (id, name, email, created_at, updated_at) VALUES (?, ?, ?, ?, ?) ON CONFLICT(id) DO NOTHING').bind(userId, 'Local tester', email, stamp, stamp).run();
      return { userId, email, displayName: 'Local tester' };
    },
    links: () => ({ provider: 'dev', signIn: null, signOut: null }),
  };
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (url.pathname.startsWith('/_lore/')) return new Response('Not found', { status: 404, headers: { 'Cache-Control': 'no-store' } });
    if (!env.SOLO_DB) return new Response('{"error":"not_configured"}', { status: 503, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });
    assets = env.ASSETS || null;
    const authEnv = { ...env, DB: env.SOLO_DB, ATLAS_ORIGIN: env.SOLO_ORIGIN };
    const localAuth = devAuth(env);
    const googleAuth = createGoogleAuth(authEnv, fetch, { detailedErrors: true });
    const auth = localAuth || { ...googleAuth, links: returnTo => ({
      ...googleAuth.links(returnTo),
      configured: Boolean(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET && env.SOLO_ORIGIN === url.origin),
    }) };
    if (url.pathname.startsWith('/auth/')) return auth.handle ? auth.handle(request) : new Response(null, { status: 404 });
    if (!url.pathname.startsWith('/api/solo/')) {
      return env.ASSETS ? env.ASSETS.fetch(request) : new Response('Not found', { status: 404, headers: { 'Cache-Control': 'no-store' } });
    }
    const cfg = narratorConfig(env);
    const limits = limitsFrom(env);
    const service = createSoloService({
      db: env.SOLO_DB, engine, auth, origin: env.SOLO_ORIGIN,
      narrator: createNarrator(env), pricing: cfg.live ? cfg.pricing : null,
      limits, ownerEmail: env.SOLO_OWNER_EMAIL, budget: createBudget({ db: env.SOLO_DB, limits, ownerEmail: env.SOLO_OWNER_EMAIL }),
    });
    // A phone that sleeps or changes network drops the connection. The turn still finishes and is saved, so the
    // player finds it instead of a lease that nobody will release.
    const answer = service.handle(request);
    ctx?.waitUntil?.(answer.then(() => {}, () => {}));
    return answer;
  },
};
