import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { createCampaignService } from '../server/lib/campaign-service.mjs';
import { blankAdventure } from '../campaign-adventure-data.mjs';
import { createGoogleAuth } from '../server/google-auth.mjs';

const sql = new DatabaseSync(':memory:');
sql.exec('PRAGMA foreign_keys = ON');
for (const name of readdirSync('server/migrations').filter(name => name.endsWith('.sql')).sort()) {
  sql.exec(readFileSync('server/migrations/' + name, 'utf8'));
}

const db = {
  prepare(query) {
    const statement = sql.prepare(query);
    return {
      bind(...args) {
        return {
          async first() { return statement.get(...args) || null; },
          async all() {
            const results = statement.all(...args);
            return { results, meta: { changes: sql.prepare('SELECT changes() AS count').get().count } };
          },
          async run() {
            return { meta: { changes: statement.run(...args).changes } };
          },
        };
      },
    };
  },
  async batch(statements) {
    sql.exec('BEGIN');
    try {
      const results = [];
      for (const statement of statements) results.push(await statement.all());
      sql.exec('COMMIT');
      return results;
    } catch (error) {
      sql.exec('ROLLBACK');
      throw error;
    }
  },
};

const origin = 'https://kalvatar.test';
const ownerEmail = 'dm@example.test';
const env = {
  ATLAS_ORIGIN: origin, DB: db,
  GOOGLE_CLIENT_ID: 'atlas-test.apps.googleusercontent.com',
  GOOGLE_CLIENT_SECRET: 'test-only',
};
const device = (path, cookie, options = {}) => new Request(origin + path, {
  ...options, headers: { ...(cookie ? { Cookie: cookie } : {}), ...options.headers },
});
const firstCookie = response => response.headers.getSetCookie()[0].split(';')[0];
const service = createCampaignService({ db });
const links = createGoogleAuth(env).links('/#campaigns');

let authorize;
let googleClaims;
const auth = createGoogleAuth(env, async (endpoint, { body, method, redirect }) => {
  assert.equal(endpoint, 'https://oauth2.googleapis.com/token');
  assert.equal(method, 'POST');
  assert.equal(redirect, 'error');
  assert.equal(body.get('client_id'), env.GOOGLE_CLIENT_ID);
  assert.equal(body.get('redirect_uri'), authorize.searchParams.get('redirect_uri'));
  const pkce = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(body.get('code_verifier')));
  assert.equal(Buffer.from(pkce).toString('base64url'), authorize.searchParams.get('code_challenge'));
  const now = Math.floor(Date.now() / 1000);
  const claims = {
    iss: 'https://accounts.google.com',
    aud: env.GOOGLE_CLIENT_ID,
    nonce: authorize.searchParams.get('nonce'),
    iat: now,
    exp: now + 3600,
    email_verified: true,
    ...googleClaims,
  };
  return Response.json({ id_token: 'provider.' + Buffer.from(JSON.stringify(claims)).toString('base64url') + '.test' });
});

async function begin(returnTo) {
  const response = await auth.handle(device(auth.links(returnTo).signIn));
  assert.equal(response.status, 303);
  assert.match(response.headers.getSetCookie()[0], /^__Host-kalvatar-google=.*HttpOnly; SameSite=Lax;.*Secure$/);
  authorize = new URL(response.headers.get('Location'));
  assert.equal(authorize.origin, 'https://accounts.google.com');
  assert.equal(authorize.searchParams.get('code_challenge_method'), 'S256');
  assert.equal(authorize.searchParams.get('redirect_uri'), origin + '/auth/google/callback');
  assert.equal(authorize.searchParams.get('scope'), 'openid email profile');
  assert.equal(authorize.searchParams.has('return_to'), false);
  return firstCookie(response);
}

function callback(cookie, params = {}) {
  const search = new URLSearchParams({ state: authorize.searchParams.get('state'), code: 'test', ...params });
  return auth.handle(device('/auth/google/callback?' + search, cookie));
}

async function signIn(claims, returnTo = '/#campaigns') {
  googleClaims = claims;
  const flow = await begin(returnTo);
  const response = await callback(flow);
  assert.equal(response.headers.get('Location'), returnTo);
  assert.match(response.headers.getSetCookie()[1], /^__Host-kalvatar-session=.*HttpOnly; SameSite=Lax;.*Secure$/);
  const cookie = response.headers.getSetCookie()[1].split(';')[0];
  const user = await auth.user(device('/api/session', cookie));
  assert.ok(user);
  return { cookie, user };
}

async function api(path, user = null, { method = 'GET', body, status = 200 } = {}) {
  const response = await service.handle(device('/api/' + path, null, {
    method,
    headers: { Origin: origin, 'Content-Type': 'application/json', 'X-Kalvatar-Request': 'campaign-v1' },
    body: body === undefined ? undefined : JSON.stringify(body),
  }), user, links);
  assert.equal(response.status, status, path);
  return response.json();
}

assert.equal((await createGoogleAuth({ ...env, GOOGLE_CLIENT_SECRET: undefined }).handle(device(links.signIn)))
  .headers.get('Location'), '/?atlas_auth=unavailable#campaigns');
assert.equal((await api('session')).auth_provider, 'google');
assert.equal(await auth.user(device('/api/session')), null);
const flow = await begin('/#join/test-invitation');
assert.equal((await callback(flow, { state: 'mismatch' })).headers.get('Location'), '/?atlas_auth=expired#campaigns');
assert.equal((await callback(flow, { error: 'access_denied' })).headers.get('Location'), '/?atlas_auth=cancelled#join/test-invitation');
assert.equal((await callback(flow)).headers.get('Location'), '/?atlas_auth=expired#campaigns');

for (const invalid of [{ email_verified: false }, { aud: 'wrong-client' }, { nonce: 'wrong-nonce' }]) {
  googleClaims = { sub: 'untrusted', email: ownerEmail, ...invalid };
  const pending = await begin('/#campaigns');
  assert.equal((await callback(pending)).headers.get('Location'), '/?atlas_auth=failed#campaigns');
}
assert.equal(sql.prepare('SELECT count(*) AS count FROM users').get().count, 0);

sql.prepare('INSERT INTO users VALUES (?, ?, ?, ?, ?)').run('legacy-dm', 'DM', ownerEmail, 'today', 'today');
sql.prepare('INSERT INTO campaign_dm VALUES (?, ?, ?)').run(1, 'legacy-dm', 'today');
const owner = { sub: 'google-owner', email: ownerEmail, name: 'Dungeon Master' };
const provisional = await signIn(owner);
assert.equal((await api('session', provisional.user)).can_manage_campaigns, false);
sql.prepare('INSERT INTO atlas_google_links VALUES (?, ?)').run(provisional.user.userId, 'legacy-dm');
assert.equal(await auth.user(device('/api/session', provisional.cookie)), null);
const linked = await signIn(owner);
assert.equal(linked.user.userId, 'legacy-dm');
assert.equal((await api('session', linked.user)).can_manage_campaigns, true);

const uninvited = await signIn({ ...owner, sub: 'unlinked-google-account' });
assert.equal((await api('session', uninvited.user)).can_manage_campaigns, false);
const campaign = await api('campaigns', linked.user, {
  method: 'POST', body: { name: 'Campaign for permission tests' }, status: 201,
});
const table = 'campaigns/' + campaign.id;
await api(table + '/adventure', linked.user, {
  method: 'PATCH', body: { revision: 0, publish: true, adventure: blankAdventure('Public journal') },
});
assert.equal((await api('public-campaigns/' + campaign.id + '/adventure')).adventure.title, 'Public journal');
await api(table, uninvited.user, { status: 404 });
const invite = await api(table + '/invitations', linked.user, {
  method: 'POST', body: { days: 7, max_uses: 1, recipient_email: 'player@example.test' }, status: 201,
});
const invitePath = '/#join/' + invite.token;
const player = await signIn({ sub: 'google-player', email: 'player@example.test' }, invitePath);
await api(table, player.user, { status: 404 });
await api('invitations/' + invite.token, player.user, { method: 'POST', body: {}, status: 201 });
assert.equal((await api(table, player.user)).campaign.role, 'player');
await api(table + '/invitations', player.user, { status: 403 });

assert.equal((await auth.handle(device('/auth/signout', player.cookie))).status, 405);
assert.equal((await auth.handle(device('/auth/signout', player.cookie, {
  method: 'POST', headers: { Origin: 'https://other.test' },
}))).status, 403);
assert.equal((await auth.handle(device('/auth/signout', player.cookie, {
  method: 'POST', headers: { Origin: origin },
}))).status, 303);
assert.equal(await auth.user(device('/api/session', player.cookie)), null);
console.log('Google sign-in with a simulated provider, session revocation, DM linking, public reads, and invited player access passed.');
