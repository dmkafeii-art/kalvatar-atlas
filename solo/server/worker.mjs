// Kalvatar: Tales of the Isles, the solo RPG Worker. Isolated from the Atlas and from Campaigns:
// its own Worker name, its own D1 database (binding SOLO_DB), its own origin and cookies.
// Build the lore first: node solo/data/build.mjs (writes .solo-build/lore.public.json).
import lore from '../../.solo-build/lore.public.json' with { type: 'json' };
import scenario from './fixtures/goldwind-alpha.mjs';
import { createGoogleAuth } from '../../server/google-auth.mjs';
import { createWorld } from './lib/world.mjs';
import { createEngine } from './lib/engine.mjs';
import { createBudget, limitsFrom } from './lib/budget.mjs';
import { createNarrator, narratorConfig } from './lib/narrator/index.mjs';
import { createSoloService } from './lib/service.mjs';

let engine; // built once per isolate
const engineFor = () => (engine ||= createEngine({ world: createWorld(lore), scenarios: [scenario] }));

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
  async fetch(request, env) {
    const url = new URL(request.url);
    if (!env.SOLO_DB) return new Response('{"error":"not_configured"}', { status: 503, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });
    const authEnv = { ...env, DB: env.SOLO_DB, ATLAS_ORIGIN: env.SOLO_ORIGIN };
    const auth = devAuth(env) || createGoogleAuth(authEnv);
    if (url.pathname.startsWith('/auth/')) return auth.handle ? auth.handle(request) : new Response(null, { status: 404 });
    if (!url.pathname.startsWith('/api/solo/')) {
      return env.ASSETS ? env.ASSETS.fetch(request) : new Response('Not found', { status: 404, headers: { 'Cache-Control': 'no-store' } });
    }
    const cfg = narratorConfig(env);
    const limits = limitsFrom(env);
    const service = createSoloService({
      db: env.SOLO_DB, engine: engineFor(), auth, origin: env.SOLO_ORIGIN,
      narrator: createNarrator(env), pricing: cfg.live ? cfg.pricing : null,
      limits, budget: createBudget({ db: env.SOLO_DB, limits }),
    });
    return service.handle(request);
  },
};
