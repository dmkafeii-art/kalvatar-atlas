// Test harness for the solo Worker: an in-memory D1 (node:sqlite) with the solo migrations, the real
// Google-auth module with sessions written directly, and the public lore built in memory.
import { readFileSync, readdirSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { createHash, randomBytes } from 'node:crypto';
import { buildProjection } from '../data/build.mjs';
import { createWorld } from '../server/lib/world.mjs';
import { createEngine } from '../server/lib/engine.mjs';
import { createBudget, limitsFrom } from '../server/lib/budget.mjs';
import { createSoloService } from '../server/lib/service.mjs';
import { createMockNarrator } from '../server/lib/narrator/mock.mjs';
import { createGoogleAuth } from '../../server/google-auth.mjs';
import scenario from '../server/fixtures/goldwind-alpha.mjs';

export const ORIGIN = 'https://solo.kalvatar.test';
const MIGRATIONS = new URL('../server/migrations/', import.meta.url);

let cached;
export function lore() { return (cached ||= buildProjection()).lore; }
export function catalog() { return (cached ||= buildProjection()).catalog; }
export const world = () => createWorld(lore());
export const engine = () => createEngine({ world: world(), scenarios: [scenario] });

// D1-compatible wrapper: prepare().bind().first/all/run, batch() as one transaction, meta.changes per statement.
export function createD1() {
  const sql = new DatabaseSync(':memory:');
  sql.exec('PRAGMA foreign_keys = ON');
  for (const name of readdirSync(MIGRATIONS).filter(n => n.endsWith('.sql')).sort()) sql.exec(readFileSync(new URL(name, MIGRATIONS), 'utf8'));
  const returnsRows = q => /^\s*(SELECT|WITH|PRAGMA)\b/i.test(q) || /\bRETURNING\b/i.test(q);
  const exec = (query, args, mode) => {
    const s = sql.prepare(query);
    if (mode === 'first') return s.get(...args) || null;
    if (returnsRows(query)) { const results = s.all(...args); return { results, success: true, meta: { changes: 0 } }; }
    const r = s.run(...args);
    return { results: [], success: true, meta: { changes: Number(r.changes), last_row_id: Number(r.lastInsertRowid) } };
  };
  const prepare = query => ({
    bind: (...args) => ({
      _q: query, _a: args,
      async first() { return exec(query, args, 'first'); },
      async all() { return exec(query, args, 'all'); },
      async run() { return exec(query, args, 'run'); },
    }),
  });
  return {
    sql,
    prepare(query) { const p = prepare(query); return { ...p.bind(), bind: p.bind }; },
    async batch(statements) {
      sql.exec('BEGIN');
      try {
        const out = statements.map(st => exec(st._q, st._a, 'all'));
        sql.exec('COMMIT');
        return out;
      } catch (e) { sql.exec('ROLLBACK'); throw e; }
    },
  };
}

const digest = v => createHash('sha256').update(v).digest('base64url');

export function signIn(db, { email, name = 'Tester', invite = true }) {
  const id = 'google_' + digest('accounts.google.com:' + email);
  const now = new Date().toISOString();
  db.sql.prepare('INSERT OR IGNORE INTO users (id, name, email, created_at, updated_at) VALUES (?, ?, ?, ?, ?)').run(id, name, email, now, now);
  const token = randomBytes(32).toString('base64url');
  db.sql.prepare('INSERT INTO atlas_sessions (token_hash, google_user_id, user_id, expires_at) VALUES (?, ?, ?, ?)').run(digest(token), id, id, Math.floor(Date.now() / 1000) + 3600);
  if (invite) db.sql.prepare('INSERT OR IGNORE INTO solo_invites (email, invited_at) VALUES (?, ?)').run(email.toLowerCase(), now);
  return { userId: id, cookie: `__Host-kalvatar-session=${token}` };
}

export function makeService({ db = createD1(), narrator = createMockNarrator(), env = {}, now, pricing = null, sharedEngine } = {}) {
  const limits = limitsFrom(env);
  const auth = createGoogleAuth({ DB: db, ATLAS_ORIGIN: ORIGIN, GOOGLE_CLIENT_ID: 'solo-test.apps.googleusercontent.com', GOOGLE_CLIENT_SECRET: 'test-only' });
  const budget = createBudget({ db, limits, now, ownerEmail: env.SOLO_OWNER_EMAIL });
  const service = createSoloService({ db, engine: sharedEngine || engine(), auth, origin: ORIGIN, narrator, pricing, limits, budget, now, ownerEmail: env.SOLO_OWNER_EMAIL });
  return { db, service, budget, limits };
}

export function client(service, cookie, origin = ORIGIN) {
  const call = async (method, path, body, headers = {}) => {
    const init = { method, headers: { ...(cookie ? { Cookie: cookie } : {}), ...headers } };
    if (body !== undefined) { init.body = typeof body === 'string' ? body : JSON.stringify(body); init.headers['Content-Type'] ??= 'application/json'; }
    if (method !== 'GET') init.headers.Origin ??= origin;
    const res = await service.handle(new Request(ORIGIN + path, init));
    const text = await res.text();
    return { status: res.status, headers: res.headers, body: text ? JSON.parse(text) : null };
  };
  return {
    get: (p, h) => call('GET', p, undefined, h),
    post: (p, b, h) => call('POST', p, b, h),
    del: (p, h) => call('DELETE', p, undefined, h),
  };
}

export const CHARACTER = Object.freeze({
  name: 'Ilse Varrow', ancestry: 'Human', pronouns: 'she/her', appearance: 'Salt-stiff coat, ink on her fingers.',
  profession: 'scholar', customProfession: '', background: 'traveler', customBackground: '', bio: 'Came south to read old charts.',
  goal: 'See the University archives.', deathMode: 'consequences',
  attributes: { might: 0, finesse: 1, endurance: 1, intellect: 3, insight: 2, presence: -1 },
});

let n = 0;
export const rid = (p = 'r') => `${p}-${Date.now().toString(36)}-${(n++).toString(36)}-${randomBytes(3).toString('hex')}`;

export function makeCounter() {
  let count = 0;
  const assert = (ok, label) => { if (!ok) throw new Error('FAILED: ' + label); count++; };
  return { assert, get count() { return count; } };
}

// GM-secret leak detector. Decodes every `secret` field (and drops every "Game Master…" section) of the published
// entries, then reports any run of eight words that appears in `data` and in a secret but nowhere in public text
// (titles, summaries, facts, sections, rumours, in either language). Nothing decoded is written anywhere.
let secretIndex;
function buildSecretIndex() {
  const read = f => JSON.parse(readFileSync(new URL('../../' + f, import.meta.url), 'utf8'));
  const fold = s => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  const plain = s => String(s ?? '').replace(/\[\[([^|\]]+)\|[^\]]*\]\]/g, '$1').replace(/\*\*|\*/g, '');
  const words = s => fold(plain(s)).replace(/[^\p{L}\p{N}' ]/gu, ' ').split(/\s+/).filter(Boolean);
  const decode = s => { try { const out = []; JSON.stringify(JSON.parse(Buffer.from(s, 'base64').toString('utf8')), (k, v) => { if (typeof v === 'string') out.push(v); return v; }); return out; } catch { return []; } };
  const gm = s => /^(Game Master|Secretos del)/i.test(s?.title || '');
  const secrets = [], visible = [];
  for (const list of [read('entries.json'), Object.values(read('entries_es.json'))]) for (const e of list) {
    JSON.stringify(e, (k, v) => {
      if (v && typeof v === 'object' && !Array.isArray(v) && ('secret' in v || gm(v))) { if (typeof v.secret === 'string') secrets.push(...decode(v.secret)); return undefined; }
      if (typeof v === 'string') visible.push(v);
      return v;
    });
  }
  for (const f of ['rumors.json', 'rumors_es.json']) for (const r of read(f)) visible.push(r.text, r.heardAt);
  const shingles = list => { const set = new Set(); for (const p of list) { const w = words(p); for (let i = 0; i + 8 <= w.length; i++) set.add(w.slice(i, i + 8).join(' ')); } return set; };
  const secret = shingles(secrets);
  for (const s of shingles(visible)) secret.delete(s);
  return { secret, words, compared: secrets.length };
}
export function secretLeaks(data) {
  const { secret, words, compared } = (secretIndex ||= buildSecretIndex());
  const leaks = [];
  JSON.stringify(data, (k, v) => { if (typeof v === 'string') { const w = words(v); for (let i = 0; i + 8 <= w.length; i++) { const s = w.slice(i, i + 8).join(' '); if (secret.has(s)) leaks.push(s); } } return v; });
  return { compared, leaks };
}
// A private place that is really one: a home of the player's, the two of them inside and nobody else. Since closeness.mjs
// a private moment cannot begin anywhere else.
export function atHome(state, id) {
  const n = state.npcs[id]; n.placeId = state.location.placeId; n.siteId = state.location.siteId;
  state.personalPlaces = [{ id: 'local:place:1', name: 'Test home', kind: 'home', placeId: state.location.placeId, siteId: state.location.siteId, terms: 'Yours.', guestsAllowed: true, inside: true, guestId: id, invitedId: null }];
  return state;
}
