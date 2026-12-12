import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const origin = 'http://127.0.0.1:8787';
const read = (path, options = {}) => fetch(origin + path, {
  signal: AbortSignal.timeout(5000),
  redirect: 'manual',
  ...options,
});

const atlas = await read('/');
assert.equal(atlas.status, 200);
const page = await atlas.text();
assert.match(page, /<meta name="campaigns-url" content="#campaigns">/);
assert.match(page, /<script src="campaigns\.js\?v=\d+" defer><\/script>/);
const sourceEntries = JSON.parse(readFileSync(new URL('../entries.json', import.meta.url), 'utf8'));
const assets = await read('/entries.json');
assert.equal(assets.status, 200);
assert.equal((await assets.json()).length, sourceEntries.length);
assert.equal((await read('/server/wrangler.jsonc')).status, 404);

const invite = '/#join/local-test';
const session = await read('/api/session?return_to=' + encodeURIComponent(invite), {
  headers: { 'oai-authenticated-user-id': 'legacy-test', 'oai-authenticated-user-email': 'fixture@example.test' },
});
assert.equal(session.status, 200);
assert.match(session.headers.get('Cache-Control'), /private.*no-store/);
const guest = await session.json();
assert.equal(guest.auth_provider, 'google');
assert.equal(guest.user, null);
assert.equal((await read('/api/campaigns')).status, 401);
const publicCampaigns = await read('/api/public-campaigns');
assert.equal(publicCampaigns.status, 200);
assert.ok(Array.isArray((await publicCampaigns.json()).campaigns));

const start = await read(guest.sign_in);
assert.equal(start.status, 303);
const google = new URL(start.headers.get('Location'));
assert.equal(google.origin, 'https://accounts.google.com');
assert.equal(google.searchParams.get('redirect_uri'), origin + '/auth/google/callback');
assert.equal(google.searchParams.get('code_challenge_method'), 'S256');
const state = google.searchParams.get('state');
assert.match(state, /^[A-Za-z0-9_-]{43}$/);
const flow = start.headers.getSetCookie().find(cookie => cookie.startsWith('kalvatar-dev-google='));
assert.match(flow, /HttpOnly; SameSite=Lax/);
const cancelled = await read('/auth/google/callback?' + new URLSearchParams({
  state,
  error: 'access_denied',
}), { headers: { Cookie: flow.split(';')[0] } });
assert.equal(cancelled.status, 303);
assert.equal(cancelled.headers.get('Location'), '/?atlas_auth=cancelled#join/local-test');
console.log('The local Worker serves the current Atlas and protects campaign routes. The Google flow returns to the invitation.');

const denied = await read('/api/gm/secrets?lang=en');
assert.equal(denied.status,403);
assert.equal(denied.headers.get('Cache-Control'),'private, no-store');
assert.deepEqual(await denied.json(),{});
