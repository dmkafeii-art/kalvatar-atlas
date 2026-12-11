# Kalvatar Campaigns

Develop the campaign app from the same repository as the public Atlas. The
standalone Cloudflare Worker serves the current Atlas and its campaign API.
GitHub Pages publishes the static Atlas from `main` and links to the active
campaign rooms.

## Run locally

Use Node.js 24 and run these commands from the repository root.

```sh
node tools/prepare-campaign-site.mjs
npx wrangler@4.92.0 d1 migrations apply DB --local --config server/wrangler.jsonc
npx wrangler@4.92.0 dev --local --ip 127.0.0.1 --port 8787 --config server/wrangler.jsonc
```

Open `http://127.0.0.1:8787/#campaigns`. The build reads tracked public files
and creates the Atlas reference index from the repository's `entries.json`.
Run the packaging command again after changing those files. For local Google
sign-in, register `http://127.0.0.1:8787/auth/google/callback` with your
development OAuth client and set `GOOGLE_CLIENT_ID` and
`GOOGLE_CLIENT_SECRET` in `server/.dev.vars`.

```sh
node tests/campaign-google-auth-check.mjs
node tests/ledger-check.mjs
```

The auth test uses SQLite fixtures and a simulated Google response. It covers
public reading, registration, session revocation, DM account linking and
invitation-based player access.

The GitHub Actions check also builds the site, applies the migrations to a
temporary local database and starts the Worker. It checks which routes are
public and verifies that the Google flow returns players to their invitation.

## Activate the independent site

1. Set `ATLAS_ORIGIN` to the final HTTPS origin and attach that domain to the
   Worker. Register `<ATLAS_ORIGIN>/auth/google/callback` on a Google Cloud web
   OAuth client and set its ID plus the secret in the Worker environment.
   [Google OAuth docs](https://developers.google.com/identity/openid-connect/openid-connect)
2. Provision D1 and private R2 storage for Campaigns. Bind them as `DB` and
   `BUCKET`. Migrate the existing campaign database and uploads through
   private backups, preserving IDs, object keys and migration history. The
   files in `migrations/` also support a fresh database.
3. Confirm control of the current and new accounts before linking an existing
   DM or player. The provisional Google account ID is in the new account's
   authenticated `/api/session` response. Map it from
   `atlas_google_links.google_user_id` to the existing user ID and revoke its
   prior sessions in the same transaction. The next sign-in uses that account's
   memberships, notes and character sheets. An empty installation needs the
   confirmed DM's account in `campaign_dm` slot 1.
4. Test real Google sign-in, the DM room, a player invitation, anonymous
   reading and a private upload. Update the campaign link in `index.html` once
   the new site is ready to receive players.

Keep campaign records, DM material, uploaded character files, OAuth secrets
and backup exports in private runtime storage. The GitHub repository contains
the code, the database schema and material already approved for public reading.
