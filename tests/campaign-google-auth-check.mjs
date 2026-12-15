import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { createCampaignService } from '../server/lib/campaign-service.mjs';
import { parseSessionMarkdown } from '../campaign-session-markdown.mjs';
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
  assert.equal(redirect, 'manual'); // fail closed on non-2xx; never follow redirects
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
const publicTable = 'public-campaigns/' + campaign.id;
// New campaigns are read by the table only until the DM opens them to the public.
await api(publicTable + '/adventure', null, { status: 404 });
const { campaign: details } = await api(table, linked.user);
assert.equal(details.readers, 'table');
await api(table, linked.user, { method: 'PATCH', body: { version: details.version, readers: 'public' } });
assert.equal((await api(publicTable + '/adventure')).adventure.title, 'Public journal');
await api(table + '/adventure', linked.user, {
  method: 'PATCH', body: { revision: 1, publish: false, adventure: blankAdventure('DM adventure draft') },
});
const dmPlayerAdventure = await api(table + '/adventure?view=player', linked.user);
assert.deepEqual(dmPlayerAdventure, await api(publicTable + '/adventure'));
assert.equal(dmPlayerAdventure.adventure.title, 'Public journal');
assert.equal(Object.hasOwn(dmPlayerAdventure, 'draft'), false);
await api(table, uninvited.user, { status: 404 });
const invite = await api(table + '/invitations', linked.user, {
  method: 'POST', body: { days: 7, max_uses: 1, recipient_email: 'player@example.test' }, status: 201,
});
const invitePath = '/#join/' + invite.token;
const player = await signIn({ sub: 'google-player', email: 'player@example.test' }, invitePath);
await api(table, player.user, { status: 404 });
await api('invitations/' + invite.token, player.user, { method: 'POST', body: {}, status: 201 });
assert.equal((await api(table, player.user)).campaign.role, 'player');
const used = await api('invitations/' + invite.token, player.user);
assert.equal(used.joined, true);
assert.equal(used.available, false);
assert.equal(used.campaign_id, campaign.id);
await api('invitations/' + invite.token, player.user, {method: 'POST', body: {}});
await api('invitations/' + invite.token, uninvited.user, {status: 403});
const openInvite = await api(table + '/invitations', linked.user, {
  method: 'POST', body: {days: 7, max_uses: 1}, status: 201,
});
await api('invitations/' + openInvite.token, uninvited.user, {method: 'POST', body: {}, status: 201});
assert.equal((await api('invitations/' + openInvite.token)).available, false);
sql.prepare('UPDATE invitations SET expires_at=? WHERE id=?').run('2000-01-01T00:00:00.000Z', openInvite.id);
assert.equal((await api('invitations/' + openInvite.token, null, {status: 410})).error, 'invitation_expired');
await api(table + '/invitations/' + invite.id, linked.user, {method: 'PATCH', body: {}});
assert.equal((await api('invitations/' + invite.token, null, {status: 410})).error, 'invitation_closed');

await api(table + '/invitations', player.user, { status: 403 });

const privateTopic = await api(table + '/topics', linked.user, {
  method: 'POST', status: 201, body: {title: 'DM notebook marker', kind: 'note', visibility: 'dm', body: 'Private preparation'},
});
assert.equal((await api(table + '/topics/' + privateTopic.id, linked.user)).topic.visibility, 'dm');
await api(table + '/topics/' + privateTopic.id, player.user, { status: 404 });
await api(publicTable + '/topics/' + privateTopic.id, null, { status: 404 });

const sessionsPath = table + '/sessions';
const sessionPath = sessionsPath + '/1';
const publicSessionPath = publicTable + '/sessions/1';
const { session: draftSession } = await api(sessionsPath, linked.user, {
  method: 'POST', status: 201, body: {
    format: 'kalvatar-session', version: 1, number: 1,
    title: 'Session recap', recap: 'Text for readers', preparation: 'DM preparation marker',
    cards: [
      {kind: 'clue', title: 'Revealed clue', preparation: 'DM card notes marker'},
      {kind: 'clue', title: 'Unrevealed clue'},
    ],
  },
});
await api(sessionPath + '?view=player', linked.user, { status: 404 });
assert.equal(draftSession.draft.plan, undefined);
const template = [
  '# Introduction', 'Outside-session material',
  '# SESSION 1', '# The sealed library', 'Private overview marker',
  '### First scene', 'Private first scene marker',
  '```', '# SESSION 90', '```',
  '### Optional clue', 'Private clue marker',
  '# SESIÓN 2 — The crossroads', 'Private crossroads marker',
  '# 43. Appendix', 'Excluded appendix',
].join('\r\n');
const [firstPlan, secondPlan] = parseSessionMarkdown(template);
assert.deepEqual([firstPlan.number,secondPlan.number],[1,2]);
assert.equal(firstPlan.plan.steps.length,2);
assert.ok(firstPlan.plan.steps[0].text.includes('# SESSION 90'));
assert.equal(firstPlan.title,'');
assert.equal(firstPlan.recap,'');
assert.deepEqual(secondPlan.plan.steps,[{title:'The crossroads',text:'Private crossroads marker',done:false}]);
assert.throws(()=>parseSessionMarkdown(template+'\n# Session 2: Duplicate'),{code:'invalid_session_guide'});

await api(sessionPath, player.user, {
  method:'PATCH', body:{action:'plan-save',revision:draftSession.revision,plan:firstPlan.plan}, status:403,
});
const {session: planned} = await api(sessionPath, linked.user, {
  method:'PATCH', body:{action:'plan-save',revision:draftSession.revision,plan:firstPlan.plan},
});
assert.deepEqual(planned.draft.plan,firstPlan.plan);
assert.equal(planned.draft.recap,draftSession.draft.recap);
assert.deepEqual(planned.draft.cards,draftSession.draft.cards);
assert.equal(planned.published,null);
await api(sessionPath, player.user, {status:404});
assert.deepEqual((await api(sessionsPath,player.user)).sessions,[]);
assert.equal((await api(sessionsPath,linked.user)).sessions[0].plan_title,firstPlan.plan.title);
const progress = structuredClone(firstPlan.plan);
progress.steps[0].done = true;
const {session: checked} = await api(sessionPath, linked.user, {
  method:'PATCH', body:{action:'plan-save',revision:planned.revision,plan:progress},
});
await api(sessionPath, linked.user, {
  method:'PATCH', body:{action:'plan-save',revision:planned.revision,plan:firstPlan.plan}, status:409,
});
await api(sessionPath, linked.user, {
  method:'PATCH', body:{action:'plan-save',revision:checked.revision}, status:400,
});
const {session: reimported} = await api(sessionPath, linked.user, {
  method:'PATCH', body:{action:'import',revision:checked.revision,document:firstPlan},
});
assert.deepEqual(reimported.draft.plan,progress);
const {session: anotherPlan} = await api(sessionsPath, linked.user, {
  method:'POST', body:secondPlan, status:201,
});
assert.deepEqual(anotherPlan.draft.plan,secondPlan.plan);
assert.equal(anotherPlan.draft.title,'');
await api(sessionsPath+'/2', player.user, {status:404});
await api(publicTable+'/sessions/2', null, {status:404});

const { session: revealed } = await api(sessionPath, linked.user, {
  method: 'PATCH', body: { action: 'reveal', revision: reimported.revision, card_id: draftSession.draft.cards[0].id },
});
await api(publicSessionPath, null, { status: 404 });
const dmPlayerSession = await api(sessionPath + '?view=player', linked.user);
assert.deepEqual(dmPlayerSession, await api(sessionPath, player.user));
assert.deepEqual(dmPlayerSession.session.cards.map(card => card.title), ['Revealed clue']);
assert.equal(Object.hasOwn(dmPlayerSession.session, 'draft'), false);
assert.equal(Object.hasOwn(dmPlayerSession.session.cards[0], 'preparation'), false);

await api(sessionPath, linked.user, {
  method: 'PATCH', body: { action: 'publish', revision: revealed.revision, details: draftSession.draft },
});
const publicSession = await api(publicSessionPath);
const sharedSession = await api(sessionPath + '?view=player', linked.user);
assert.deepEqual(sharedSession, await api(sessionPath, player.user));
assert.equal(publicSession.session.published.recap, 'Text for readers');
assert.deepEqual(publicSession.session.published, sharedSession.session.published);
assert.deepEqual(publicSession.session.cards.map(card => card.title), ['Revealed clue']);
assert.equal(Object.hasOwn(publicSession.session.cards[0], 'image_id'), false);
assert.equal(Object.hasOwn(publicSession.session.cards[0], 'preparation'), false);
assert.equal(Object.hasOwn(publicSession.session, 'draft'), false);
assert.deepEqual((await api(sessionPath,linked.user)).session.draft.plan,progress);
for (const endpoint of [sessionsPath,sessionsPath+'/1',table+'/export']) {
  assert.doesNotMatch(JSON.stringify(await api(endpoint,player.user)), /Private (?:first|clue|overview|crossroads)|The sealed library/);
}
assert.doesNotMatch(JSON.stringify(publicSession), /Private (?:first|clue|overview|crossroads)|The sealed library/);
assert.deepEqual((await api(table+'/export',linked.user)).sessions.find(s=>s.number===1).draft.plan,progress);

const companyStanding = table + '/standing';
const firstStanding = {faction_id: 'hunters', level: 15, reason: 'Saved the charter', expected_id: 0};
const {event: firstChange} = await api(companyStanding, linked.user, {
  method: 'POST', body: firstStanding, status: 201,
});
assert.equal(firstChange.previous_level, 0);
assert.deepEqual((await api(companyStanding, player.user)).current, [
  {id: firstChange.id, faction_id: 'hunters', level: 15},
]);
await api(companyStanding, null, {status: 401});
await api(publicTable + '/standing', null, {status: 404});
await api(companyStanding, player.user, {method: 'POST', body: firstStanding, status: 403});
assert.equal((await api(companyStanding, linked.user, {
  method: 'POST', body: firstStanding, status: 409,
})).error, 'standing_conflict');

const {id: character} = await api(table + '/characters', player.user, {
  method: 'POST', body: {name: 'Player fixture', sheet: {}}, status: 201,
});
const personalStanding = companyStanding + '/' + character;
await api(personalStanding, player.user, {method: 'POST', body: firstStanding, status: 403});
await api(personalStanding, linked.user, {method: 'POST', body: firstStanding, status: 400});
const {event: characterChange} = await api(personalStanding, linked.user, {
  method: 'POST', body: {...firstStanding, level: 4}, status: 201,
});
assert.equal(characterChange.character_id, character);
assert.equal((await api(personalStanding, player.user)).current[0].level, 4);
assert.equal((await api(companyStanding, player.user)).current[0].level, 15);
const secondCampaign = await api('campaigns', linked.user, {
  method: 'POST', body: {name: 'Other campaign'}, status: 201,
});
await api('campaigns/' + secondCampaign.id + '/standing/' + character, linked.user, {status: 404});
const next = await api(companyStanding, linked.user, {
  method: 'POST', body: {...firstStanding, level: -2, expected_id: firstChange.id}, status: 201,
});
assert.equal(next.event.previous_level, 15);
assert.equal((await api(companyStanding + '?before=' + next.event.id, player.user)).events[0].id, firstChange.id);

assert.equal((await auth.handle(device('/auth/signout', player.cookie))).status, 405);
assert.equal((await auth.handle(device('/auth/signout', player.cookie, {
  method: 'POST', headers: { Origin: 'https://other.test' },
}))).status, 403);
assert.equal((await auth.handle(device('/auth/signout', player.cookie, {
  method: 'POST', headers: { Origin: origin },
}))).status, 303);
assert.equal(await auth.user(device('/api/session', player.cookie)), null);
console.log('Google sign-in with a simulated provider, session revocation, DM linking, audience previews, private session plans, invitations, and faction standing passed.');
