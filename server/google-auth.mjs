const startPath = '/auth/google';
const callbackPath = '/auth/google/callback';
const logoutPath = '/auth/signout';
const defaultReturn = '/#campaigns';
const flowLifetime = 600;
const sessionLifetime = 7 * 24 * 60 * 60;
const encoder = new TextEncoder();
const tokenFormat = /^[A-Za-z0-9_-]{43}$/;

const base64url = bytes => btoa(String.fromCharCode(...bytes))
  .replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');
const randomToken = () => base64url(crypto.getRandomValues(new Uint8Array(32)));
const digest = async value => base64url(new Uint8Array(
  await crypto.subtle.digest('SHA-256', encoder.encode(value)),
));
const clock = () => Math.floor(Date.now() / 1000);
const noStore = { 'Cache-Control': 'private, no-store', 'Referrer-Policy': 'no-referrer' };

function siteOrigin(value) {
  try {
    const url = new URL(value);
    const loopback = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
    return url.origin === value && (url.protocol === 'https:' || (url.protocol === 'http:' && loopback))
      ? url.origin : null;
  } catch {
    return null;
  }
}

function returnPath(value) {
  if (!value || value.length > 2048 || !value.startsWith('/')) return defaultReturn;
  try {
    const url = new URL(value, 'https://atlas.invalid');
    if (url.origin !== 'https://atlas.invalid' || url.pathname !== '/') return defaultReturn;
    url.searchParams.delete('atlas_auth');
    return url.pathname + url.search + url.hash;
  } catch {
    return defaultReturn;
  }
}

function failurePath(returnTo, status) {
  const url = new URL(returnTo, 'https://atlas.invalid');
  url.searchParams.set('atlas_auth', status);
  return url.pathname + url.search + url.hash;
}

function redirect(location, ...cookies) {
  const headers = new Headers({ ...noStore, Location: location });
  for (const cookie of cookies) headers.append('Set-Cookie', cookie);
  return new Response(null, { status: 303, headers });
}

function readToken(request, name) {
  const prefix = name + '=';
  const value = (request.headers.get('Cookie') || '').split(';')
    .map(part => part.trim()).find(part => part.startsWith(prefix))?.slice(prefix.length);
  return tokenFormat.test(value || '') ? value : null;
}

class OAuthFailure extends Error {
  constructor(status) { super('OAuth callback failed'); this.status = status; }
}
async function exchangeCode(fetchToken, code, attempt, clientId, clientSecret, redirectUri) {
  const response = await fetchToken('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: clientId,
      client_secret: clientSecret,
      code,
      code_verifier: attempt.verifier,
      grant_type: 'authorization_code',
      redirect_uri: redirectUri,
    }),
    // Older Workers compatibility dates reject redirect:error before sending.
    // Manual mode never follows redirects; the non-2xx guard below fails closed.
    redirect: 'manual',
    signal: AbortSignal.timeout(10000),
  });
  if (!response.ok) {
    const body = await response.json().catch(() => null);
    const status = body?.error === 'invalid_client' || body?.error === 'unauthorized_client'
      ? 'google_client' : body?.error === 'invalid_grant' ? 'google_grant' : 'google_exchange';
    throw new OAuthFailure(status);
  }

  // Google supplies this token over the direct HTTPS code exchange. No
  // browser-supplied ID token is accepted by this app.
  const { id_token: idToken } = await response.json();
  const parts = typeof idToken === 'string' ? idToken.split('.') : [];
  if (parts.length !== 3 || !parts.every(Boolean)) throw new OAuthFailure('google_identity');
  const claims = JSON.parse(new TextDecoder().decode(
    Uint8Array.from(atob(parts[1].replaceAll('-', '+').replaceAll('_', '/')), c => c.charCodeAt(0)),
  ));
  const now = clock();
  const {
    iss, aud, azp, exp, iat, nonce, sub, email, email_verified: emailVerified, name,
  } = claims;
  if (!['https://accounts.google.com', 'accounts.google.com'].includes(iss)
    || aud !== clientId || (azp !== undefined && azp !== clientId)
    || !Number.isInteger(exp) || exp <= now || !Number.isInteger(iat) || iat > now + 60
    || nonce !== attempt.nonce
    || typeof sub !== 'string' || !/^[!-~]{1,255}$/.test(sub)
    || emailVerified !== true || typeof email !== 'string' || email.length > 254
    || !/^[^@\s]+@[^@\s]+$/.test(email)) {
    throw new OAuthFailure('google_identity');
  }
  return {
    googleUserId: 'google_' + await digest('accounts.google.com:' + sub),
    email,
    name: (typeof name === 'string' ? name.trim().slice(0, 120) : '') || email.split('@')[0],
  };
}

export function createGoogleAuth(env, fetchToken = fetch, { detailedErrors = false } = {}) {
  const { DB: db, GOOGLE_CLIENT_ID: clientId, GOOGLE_CLIENT_SECRET: clientSecret } = env;
  const origin = siteOrigin(env.ATLAS_ORIGIN);
  const ready = Boolean(origin && clientId && clientSecret && db);
  const secure = origin?.startsWith('https://') ?? false;
  const prefix = secure ? '__Host-kalvatar-' : 'kalvatar-dev-';
  const flowCookie = prefix + 'google';
  const sessionCookie = prefix + 'session';
  const cookie = (name, value, maxAge) =>
    `${name}=${value}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${secure ? '; Secure' : ''}`;
  const redirectUri = origin + callbackPath;
  const stmt = (sql, ...args) => db.prepare(sql).bind(...args);

  async function start(url) {
    const returnTo = returnPath(url.searchParams.get('return_to'));
    const token = randomToken();
    const state = randomToken();
    const verifier = randomToken();
    const nonce = randomToken();
    const now = clock();
    await db.batch([
      stmt('DELETE FROM atlas_oauth_attempts WHERE expires_at <= ?', now),
      stmt(
        `INSERT INTO atlas_oauth_attempts (token_hash, state, verifier, nonce, return_to, expires_at)
         VALUES (?, ?, ?, ?, ?, ?)`,
        await digest(token), state, verifier, nonce, returnTo, now + flowLifetime,
      ),
    ]);
    const authorize = new URL('https://accounts.google.com/o/oauth2/v2/auth');
    authorize.search = new URLSearchParams({
      client_id: clientId,
      redirect_uri: redirectUri,
      response_type: 'code',
      scope: 'openid email profile',
      prompt: 'select_account',
      state,
      nonce,
      code_challenge: await digest(verifier),
      code_challenge_method: 'S256',
    }).toString();
    return redirect(authorize.href, cookie(flowCookie, token, flowLifetime));
  }

  async function callback(request, url) {
    const token = readToken(request, flowCookie);
    const state = url.searchParams.get('state');
    const attempt = token && tokenFormat.test(state || '') ? await stmt(
      `DELETE FROM atlas_oauth_attempts WHERE token_hash = ? AND state = ? AND expires_at > ?
       RETURNING verifier, nonce, return_to`,
      await digest(token), state, clock(),
    ).first() : null;
    if (!attempt) return redirect(failurePath(defaultReturn, 'expired'));

    const clearFlow = cookie(flowCookie, '', 0);
    const failSignIn = status => redirect(failurePath(attempt.return_to, status), clearFlow);
    const code = url.searchParams.get('code');
    if (url.searchParams.get('error') === 'access_denied') return failSignIn('cancelled');
    if (url.searchParams.has('error') || !code || code.length > 2048) return failSignIn('failed');

    let stage = 'google_exchange';
    try {
      const { googleUserId, email, name } = await exchangeCode(
        fetchToken, code, attempt, clientId, clientSecret, redirectUri,
      );
      stage = 'session_store';
      const sessionToken = randomToken();
      const priorToken = readToken(request, sessionCookie);
      const timestamp = new Date().toISOString();
      const now = clock();
      const previousHash = priorToken ? await digest(priorToken) : '';
      await db.batch([
        stmt(
          `INSERT INTO users (id, name, email, created_at, updated_at) VALUES (?, ?, ?, ?, ?)
           ON CONFLICT(id) DO UPDATE SET email = excluded.email`,
          googleUserId, name, email, timestamp, timestamp,
        ),
        stmt(
          'UPDATE users SET email = ? WHERE id = (SELECT user_id FROM atlas_google_links WHERE google_user_id = ?)',
          email, googleUserId,
        ),
        stmt('DELETE FROM atlas_sessions WHERE expires_at <= ? OR token_hash = ?', now, previousHash),
        stmt(
          `INSERT INTO atlas_sessions (token_hash, google_user_id, user_id, expires_at)
           VALUES (?, ?, COALESCE((SELECT user_id FROM atlas_google_links WHERE google_user_id = ?), ?), ?)`,
          await digest(sessionToken), googleUserId, googleUserId, googleUserId, now + sessionLifetime,
        ),
      ]);
      return redirect(attempt.return_to, clearFlow, cookie(sessionCookie, sessionToken, sessionLifetime));
    } catch (err) {
      const status = err instanceof OAuthFailure ? err.status : stage;
      return failSignIn(detailedErrors ? status : 'failed');
    }
  }

  return {
    links(returnTo) {
      return {
        provider: 'google',
        signIn: startPath + '?return_to=' + encodeURIComponent(returnPath(returnTo)),
        signOut: logoutPath,
      };
    },
    async user(request) {
      if (!ready || new URL(request.url).origin !== origin) return null;
      const token = readToken(request, sessionCookie);
      if (!token) return null;
      const row = await stmt(
        `SELECT u.id, u.name, u.email FROM atlas_sessions s
         JOIN users u ON u.id = s.user_id
         LEFT JOIN atlas_google_links g ON g.google_user_id = s.google_user_id
         WHERE s.token_hash = ? AND s.expires_at > ? AND s.user_id = COALESCE(g.user_id, s.google_user_id)`,
        await digest(token), clock(),
      ).first();
      return row ? { userId: row.id, fullName: row.name, displayName: row.name, email: row.email } : null;
    },
    async handle(request) {
      const url = new URL(request.url);
      const path = url.pathname;
      if (![startPath, callbackPath, logoutPath].includes(path)) {
        return new Response(null, { status: 404, headers: noStore });
      }
      const method = path === logoutPath ? 'POST' : 'GET';
      if (request.method !== method) {
        return new Response(null, { status: 405, headers: { ...noStore, Allow: method } });
      }
      if (!ready) return redirect(failurePath(returnPath(url.searchParams.get('return_to')), 'unavailable'));
      if (url.origin !== origin || (method === 'POST' && request.headers.get('Origin') !== origin)) {
        return new Response(null, { status: 403, headers: noStore });
      }
      try {
        if (path === startPath) return await start(url);
        if (path === callbackPath) return await callback(request, url);
        const token = readToken(request, sessionCookie);
        if (token) await stmt('DELETE FROM atlas_sessions WHERE token_hash = ?', await digest(token)).run();
        return redirect('/', cookie(sessionCookie, '', 0));
      } catch {
        return redirect(failurePath(returnPath(url.searchParams.get('return_to')), 'unavailable'));
      }
    },
  };
}
