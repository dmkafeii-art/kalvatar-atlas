// Who can read a campaign, the DM's spoiler guard, and draft-only campaign keys.
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { createCampaignService, spoilerHits } from '../server/lib/campaign-service.mjs';
import { blankAdventure, charterDay, charterIndex, fromCharterIndex, localizedAdventure, normalizeAdventure } from '../campaign-adventure-data.mjs';

const sql = new DatabaseSync(':memory:');
sql.exec('PRAGMA foreign_keys = ON');
for (const name of readdirSync('server/migrations').filter(name => name.endsWith('.sql')).sort()) {
  sql.exec(readFileSync('server/migrations/' + name, 'utf8'));
}
const db = {
  prepare(query) {
    const statement = sql.prepare(query);
    return { bind(...args) { return {
      async first() { return statement.get(...args) || null; },
      async all() { return { results: statement.all(...args), meta: { changes: sql.prepare('SELECT changes() AS count').get().count } }; },
      async run() { return { meta: { changes: statement.run(...args).changes } }; },
    }; } };
  },
  async batch(statements) {
    sql.exec('BEGIN');
    try { const results = []; for (const statement of statements) results.push(await statement.all()); sql.exec('COMMIT'); return results; }
    catch (error) { sql.exec('ROLLBACK'); throw error; }
  },
};
const origin = 'https://kalvatar.test';
const service = createCampaignService({ db });
const links = { signIn: '/auth/google', signOut: '/auth/signout', provider: 'google' };
const dm = { userId: 'dm-1', email: 'dm@example.test', fullName: 'DM' };
const player = { userId: 'player-1', email: 'player@example.test', fullName: 'Player' };
sql.prepare('INSERT INTO users VALUES (?,?,?,?,?)').run('dm-1', 'DM', 'dm@example.test', 'today', 'today');
sql.prepare('INSERT INTO campaign_dm VALUES (?,?,?)').run(1, 'dm-1', 'today');

async function api(path, user, { method = 'GET', body, status = 200, key } = {}) {
  const response = await service.handle(new Request(origin + '/api/' + path, {
    method,
    headers: { 'Content-Type': 'application/json', 'X-Kalvatar-Request': 'campaign-v1', ...(key ? { Authorization: 'Bearer ' + key } : {}) },
    body: body === undefined ? undefined : JSON.stringify(body),
  }), user, links);
  const data = await response.json();
  assert.equal(response.status, status, method + ' ' + path + ' ' + JSON.stringify(data));
  return data;
}

// Spoiler matching: case- and accent-blind, phrases, plurals.
assert.deepEqual(spoilerHits(['dragón', 'hijo de Rostan', 'Trueborn', 'Ione'], ['Rovan es un DRAGON.', 'el hijo  de rostan', 'two Trueborns', 'Lione']),
  ['dragón', 'hijo de Rostan', 'Trueborn']);

// 1. Readers: new campaigns are table-only; the DM can open them to the public.
const { id } = await api('campaigns', dm, { method: 'POST', body: { name: 'Round two' }, status: 201 });
const table = 'campaigns/' + id;
sql.prepare('INSERT INTO users VALUES (?,?,?,?,?) ON CONFLICT DO NOTHING').run('player-1', 'Player', 'player@example.test', 'today', 'today');
sql.prepare("INSERT INTO members (campaign_id,user_id,role,active,joined_at) VALUES (?,?,'player',1,'today')").run(id, 'player-1');
let { campaign } = await api(table, dm);
assert.equal(campaign.readers, 'table');
await api(table + '/adventure', dm, { method: 'PATCH', body: { revision: 0, publish: true, adventure: blankAdventure('For the table') } });
assert.equal((await api('public-campaigns', null)).campaigns.length, 0);
await api('public-campaigns/' + id + '/adventure', null, { status: 404 });
assert.equal((await api(table + '/adventure', player)).adventure.title, 'For the table');
await api(table, dm, { method: 'PATCH', body: { version: campaign.version, readers: 'everyone' }, status: 400 });
await api(table, dm, { method: 'PATCH', body: { version: campaign.version, readers: 'public' } });
assert.equal((await api('public-campaigns', null)).campaigns.length, 1);
assert.equal((await api('public-campaigns/' + id + '/adventure', null)).adventure.title, 'For the table');

// 2. Spoiler words: DM only, checked on everything that reaches the players.
({ campaign } = await api(table, dm));
await api(table, dm, { method: 'PATCH', body: { version: campaign.version, spoiler_words: ['dragón', 'hijo de Rostan', ''] } });
assert.deepEqual((await api(table, dm)).campaign.spoiler_words, ['dragón', 'hijo de Rostan']);
assert.equal(Object.hasOwn((await api(table, player)).campaign, 'spoiler_words'), false);
const spoiled = { ...blankAdventure('For the table'), recap: 'Rovan es un dragon.' };
let state = await api(table + '/adventure', dm);
const warning = await api(table + '/adventure', dm, { method: 'PATCH', body: { revision: state.revision, publish: true, adventure: spoiled }, status: 409 });
assert.equal(warning.error, 'spoiler_warning');
assert.deepEqual(warning.words, ['dragón']);
state = await api(table + '/adventure', dm, { method: 'PATCH', body: { revision: state.revision, publish: false, adventure: spoiled } });
assert.equal(state.adventure.recap, '');
state = await api(table + '/adventure', dm, { method: 'PATCH', body: { revision: state.revision, publish: true, adventure: spoiled, confirm_spoilers: true } });
assert.equal(state.adventure.recap, 'Rovan es un dragon.');
assert.equal((await api(table + '/topics', dm, { method: 'POST', status: 409, body: { title: 'Avalan', kind: 'thread', visibility: 'shared', body: 'Es el hijo de Rostan' } })).error, 'spoiler_warning');
await api(table + '/topics', dm, { method: 'POST', status: 201, body: { title: 'Avalan', kind: 'note', visibility: 'dm', body: 'Es el hijo de Rostan' } });
await api(table + '/topics', player, { method: 'POST', status: 201, body: { title: 'Theory', kind: 'thread', visibility: 'shared', body: '¿Será un dragón?' } });
let { session } = await api(table + '/sessions', dm, { method: 'POST', status: 201, body: {
  format: 'kalvatar-session', version: 1, number: 1, title: 'One', recap: 'El hijo de Rostan llega.',
  cards: [{ kind: 'clue', title: 'Scales', text: 'Escamas de dragón' }] } });
assert.equal((await api(table + '/sessions/1', dm, { method: 'PATCH', status: 409, body: { action: 'publish', revision: session.revision, details: { title: 'One', recap: 'El hijo de Rostan llega.' } } })).error, 'spoiler_warning');
({ session } = await api(table + '/sessions/1', dm, { method: 'PATCH', body: { action: 'save', revision: session.revision, details: { title: 'One', recap: 'Avalan llega.' } } }));
({ session } = await api(table + '/sessions/1', dm, { method: 'PATCH', body: { action: 'publish', revision: session.revision, details: { title: 'One', recap: 'Avalan llega.' } } }));
const card = session.draft.cards[0];
assert.deepEqual((await api(table + '/sessions/1', dm, { method: 'PATCH', status: 409, body: { action: 'reveal', revision: session.revision, card_id: card.id } })).words, ['dragón']);

// 3. Campaign keys: drafts and DM notes only, one campaign, revocable.
const other = await api('campaigns', dm, { method: 'POST', body: { name: 'Other table' }, status: 201 });
await api(table + '/keys', player, { method: 'POST', body: { label: 'Flare' }, status: 403 });
const created = await api(table + '/keys', dm, { method: 'POST', body: { label: 'Flare' }, status: 201 });
assert.match(created.token, /^kvk_[a-f0-9]{48}$/);
const listed = (await api(table + '/keys', dm)).keys;
assert.equal(listed.length, 1);
assert.equal(Object.hasOwn(listed[0], 'token'), false);
assert.equal(Object.hasOwn(listed[0], 'token_hash'), false);
const key = created.token;
assert.equal((await api(table, null, { key })).campaign.role, 'key');
state = await api(table + '/adventure', null, { key });
assert.equal(state.draft.recap, 'Rovan es un dragon.');
await api(table + '/adventure', null, { key, method: 'PATCH', status: 403, body: { revision: state.revision, publish: true, adventure: blankAdventure('Key publish') } });
const keyDraft = await api(table + '/adventure', null, { key, method: 'PATCH', body: { revision: state.revision, publish: false, adventure: blankAdventure('Key draft') } });
assert.equal(keyDraft.draft.title, 'Key draft');
assert.equal(keyDraft.adventure.title, 'For the table');
const note = await api(table + '/topics', null, { key, method: 'POST', status: 201, body: { title: 'From Flare', kind: 'note', visibility: 'dm', body: 'Secrets' } });
assert.equal((await api(table + '/topics/' + note.id, dm)).topic.author_name, 'Flare');
await api(table + '/topics', null, { key, method: 'POST', status: 403, body: { title: 'Shared', kind: 'thread', visibility: 'shared', body: 'x' } });
await api(table + '/topics', player, { method: 'POST', status: 201, body: { title: 'Mine', kind: 'note', visibility: 'private', body: 'player only' } });
await api(table + '/topics', player, { method: 'POST', status: 201, body: { title: 'For the DM', kind: 'note', visibility: 'player-dm', body: 'to the DM' } });
const keyTopics = (await api(table + '/topics', null, { key })).topics.map(t => t.visibility);
assert.ok(keyTopics.length >= 3 && keyTopics.every(v => v === 'dm' || v === 'shared'), keyTopics.join());
const keyNote = (await api(table + '/topics/' + note.id, null, { key })).topic;
await api(table + '/topics/' + note.id, null, { key, method: 'PATCH', body: { version: keyNote.version, body: 'More secrets' } });
({ session } = await api(table + '/sessions/1', dm));
await api(table + '/sessions/1', null, { key, method: 'PATCH', status: 403, body: { action: 'reveal', revision: session.revision, card_id: card.id } });
await api(table + '/sessions/1', null, { key, method: 'PATCH', body: { action: 'save', revision: session.revision, details: { title: 'One, revised', recap: 'Avalan llega.' } } });
await api(table + '/sessions/1/image', null, { key, method: 'POST', status: 403, body: {} });
await api('campaigns/' + other.id, null, { key, status: 403 });
await api('campaigns', null, { key, status: 403 });
await api(table + '/invitations', null, { key, method: 'POST', status: 403, body: { days: 7, max_uses: 1 } });
await api(table + '/keys', null, { key, method: 'POST', status: 403, body: { label: 'More' } });
await api(table, null, { key, method: 'PATCH', status: 403, body: { version: 1, readers: 'public' } });
await api(table, null, { key: 'kvk_' + '0'.repeat(48), status: 401 });
await api(table, null, { key: 'not-a-key', status: 401 });
await api(table + '/keys/' + created.id, dm, { method: 'DELETE' });
await api(table, null, { key, status: 401 });
assert.ok((await api(table + '/keys', dm)).keys[0].revoked_at);

// 4. Adventure extras: clue status, last time, calendar and moons, a version in the other language.
const extras = normalizeAdventure({ ...blankAdventure('La Mesa'), language: 'es', previously: 'La vez anterior',
  clues: [{ title: 'A', text: 'a' }, { title: 'B', text: 'b', status: 'solved' }],
  calendar: { year: 175, month: 4, day: 18, ciel_full: { year: 175, month: 4, day: 18 } },
  translation: { title: 'The Table', clues: [{ title: 'A en', text: '' }] } });
assert.equal(Object.hasOwn(extras.clues[0], 'status'), false);
assert.equal(extras.clues[1].status, 'solved');
assert.deepEqual(charterDay(extras.calendar), { weekday: 'Greenday', date: 'Liora 18th, 175 EC', valtaire: 'full', ciel: 'full' });
assert.equal(charterDay({ year: 175, month: 1, day: 1 }, 'es').weekday, 'Albasol');
assert.deepEqual(fromCharterIndex(charterIndex({ year: 176, month: 11, day: 3 })), { year: 176, month: 11, day: 3 });
assert.equal(localizedAdventure(extras, 'en').title, 'The Table');
assert.equal(localizedAdventure(extras, 'en').clues[0].text, 'a');
assert.equal(localizedAdventure(extras, 'es').title, 'La Mesa');
assert.deepEqual(normalizeAdventure(blankAdventure('Old')), blankAdventure('Old'));
assert.throws(() => normalizeAdventure({ ...blankAdventure('X'), calendar: { year: 175, month: 11, day: 6 } }));
assert.throws(() => normalizeAdventure({ ...blankAdventure('X'), clues: [{ title: 'c', text: 't', status: 'maybe' }] }));

console.log('Campaign readers, spoiler guard, draft-only keys and adventure extras passed.');
