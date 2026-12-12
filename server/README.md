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
node tests/campaign-migration-check.mjs
node tests/ledger-check.mjs
```

The auth test uses SQLite fixtures and a simulated Google response. It covers
public reading, registration, session revocation, DM account linking and
invitation-based player access.

The GitHub Actions check also builds the site, applies the migrations to a
temporary local database and starts the Worker. It checks which routes are
public and verifies that the Google flow returns players to their invitation.

## Activate the independent site

1. Choose the final HTTPS origin in a Cloudflare zone you control. Provision
   D1 and private R2 storage, then generate the release configuration from
   the repository root using those resource names and the D1 database ID.

   ```sh
   ATLAS_ORIGIN=https://atlas.example.com \
   ATLAS_D1_ID=12345678-1234-1234-1234-123456789abc \
   ATLAS_D1_NAME=kalvatar-atlas \
   ATLAS_R2_BUCKET=kalvatar-atlas-files \
   node tools/prepare-campaign-release.mjs
   node tools/prepare-campaign-site.mjs
   ```

   The generated `server/wrangler.production.json` stays outside Git. It keeps
   previews disabled and requires both Google OAuth settings on deployment.
   Register the printed callback URI on a Google Cloud web OAuth client.
   Store `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` as Worker secrets. For
   the first deployment, they can be supplied together in a private file
   excluded from Git. [Google OAuth docs](https://developers.google.com/identity/openid-connect/openid-connect)

2. Restore the campaign into a fresh D1 database and private R2 bucket.
   Take a complete SQLite snapshot or D1 SQL export and a private copy of
   the uploaded objects. Keep the relative paths of the objects equal to
   their R2 object keys. Use a consistent source snapshot when the table
   is between sessions. Store the backups outside the repository.

   ```sh
   node tools/campaign-migration.mjs prepare \
     /private/transfer/source.sql /private/transfer/source-uploads /private/transfer/restore.sql

   npx wrangler@4.92.0 d1 migrations apply DB --remote --config server/wrangler.production.json
   npx wrangler@4.92.0 d1 execute DB --remote --config server/wrangler.production.json --file /private/transfer/restore.sql
   ```

   The import retains record IDs, ownership, revisions, permissions and
   object keys. The fresh database records the applied Wrangler migrations.
   Presence and active sessions start fresh. For a new campaign installation,
   apply the migrations to the empty target.

   Copy the objects to the private bucket with an authenticated R2
   client. Export the restored D1 database and download a private mirror
   of the target bucket before anyone signs in or makes changes. Verify
   both sides before the cutover.

   ```sh
   npx wrangler@4.92.0 d1 export DB --remote --config server/wrangler.production.json --output /private/transfer/restored.sql
   node tools/campaign-migration.mjs verify \
     /private/transfer/source.sql /private/transfer/source-uploads \
     /private/transfer/restored.sql /private/transfer/restored-uploads
   ```

   The check compares rows, migration history and SHA-256 hashes and
   reports counts or affected tables. A difference indicates a restore
   or attachment to review before switching the public link.
   [D1 exports](https://developers.cloudflare.com/d1/best-practices/import-export-data/) ·
   [R2 storage](https://developers.cloudflare.com/r2/get-started/s3/)

   Deploy with the production config and attach the final domain as a
   Cloudflare Custom Domain.

   ```sh
   npx wrangler@4.92.0 deploy --config server/wrangler.production.json --secrets-file server/.env.production
   ```

   Omit `--secrets-file` for later deploys with the secrets already set.
   [Cloudflare Worker secrets](https://developers.cloudflare.com/workers/configuration/secrets/)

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

## Replace the private Atlas notes

Use the production setup above. Confirm that the private R2 bucket has no public
domain or public development URL and that your signed-in account owns the
single DM slot in D1. Keep the previous export in your private library for rollback.

From the root of the clean Atlas checkout, signed into Wrangler, run this once
per update. Replace the path with your private export outside this repository.

    node tools/replace-gm.mjs "/path/to/private/library/gm-secrets.json"

The command checks the bilingual file and public checkout before replacing
the whole object in the bucket named in server/wrangler.production.json.
Reload an article on Campaigns after signing in. To roll back, run the same
command with the previous file. For a check without uploading, run
`GM_SECRETS_FILE=/path/to/gm-secrets.json node tests/public-export-check.mjs`.
Never upload the file as a campaign attachment or commit it to GitHub.
