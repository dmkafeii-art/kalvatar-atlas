# Tales of the Isles: solo backend (Alpha 01)

An isolated Cloudflare Worker and D1 database for the single-player game, serving Nova's connected client from the same origin. Nothing here is deployed, and no paid model is called. The narrator is a free, offline mock until Kafeii authorizes a provider. The private staging steps for Kafeii are at the end of this file.

```
solo/
  data/build.mjs            public lore projection, the Worker's light index and the passage files (see data/README.md)
  prepare-client.mjs        Nova: the allowlisted browser client (.solo-build/client)
  server/prepare-site.mjs   builds everything the Worker serves (.solo-build/site = client + private /_lore passages)
  server/worker.mjs         Worker entry: /api/solo/*, /auth/*, static client; refuses outside /_lore/*
  server/wrangler.jsonc     local and dry-run config only (kalvatar-solo, D1 kalvatar-solo-dev)
  server/prepare-staging.mjs   writes the private staging config (ignored by Git), refusing unsafe settings
  server/tools/staging-admin.mjs  owner commands for staging: invite, revoke, usage, kill switch
  server/migrations/        D1 schema of the solo database (0000 initial, 0001 checkpoints)
  server/lib/
    world.mjs               read-only lore access, passages and fares, market, bounded retrieval
    state.mjs               versioned save schema, validation, migrations
    calendar.mjs            the Atlas date, bells and watches
    rng.mjs                 server dice, ids, hashing
    engine.mjs              the rules engine: actions, checks, typed effects, turns
    continuity.mjs          people, agreements and voices the story confirmed; journal recovery (see CONTINUITY.md)
    deals.mjs               stays, meals, tips, discounts and hired days: what was asked, its price, what is paid
    pack.mjs                what is worn and held, healing, resale, and the player's words for them
    goods.mjs               clothes and boots by quality, from the published price list
    narrator/               contract, prompts, mock, provider adapter, switches
    budget.mjs              rate limits, quotas, reservations, global cutoff
    service.mjs             HTTP API
  server/fixtures/goldwind-alpha.mjs   save-local TEST content for the Goldwind loop (Nova replaces)
  server/tools/eval-narrators.mjs      narrator comparison harness
  tests/server-*-check.mjs  server checks
```

## Isolation

- Its own Worker name (`kalvatar-solo`), its own D1 binding (`SOLO_DB`, database `kalvatar-solo-dev`), its own origin and cookies. No R2. It never opens the Campaigns database or bucket, and the Atlas and Campaigns code are untouched.
- It reuses `server/google-auth.mjs` unchanged against its own database (the migration creates the four auth tables that module expects). A save belongs to one Google account; every query filters by owner, and another account gets 404.
- Private alpha: a signed-in account plays only if its email is in `solo_invites` and not revoked. There is no anonymous AI traffic.
- The player's saves are separate rows with their own seed; nothing from a save is ever written to the Atlas or to another save.

## Run it locally

Node 22 or later. From the repository root:

```sh
node solo/server/prepare-site.mjs
cd solo/server
npx wrangler@4.92.0 d1 migrations apply SOLO_DB --local --persist-to ../../.wrangler/solo
npx wrangler@4.92.0 d1 execute SOLO_DB --local --persist-to ../../.wrangler/solo \
  --command "INSERT INTO solo_invites (email, invited_at) VALUES ('dev@example.test', 'now')"
npx wrangler@4.92.0 dev --local --persist-to ../../.wrangler/solo --ip 127.0.0.1 --port 8788 \
  --var SOLO_DEV_USER:dev@example.test
```

`SOLO_DEV_USER` signs every request in as that email, and only when `SOLO_ORIGIN` is plain-http loopback; it can never act on an https origin. Open `http://127.0.0.1:8788/` for the connected Alpha 01 interface. Then, for example: `curl http://127.0.0.1:8788/api/solo/session`. Writes need `Origin: http://127.0.0.1:8788` and `Content-Type: application/json`.

This was run on 14 December 2026 against workerd and a fresh local D1 (both migrations): the full Chromium smoke test (`node solo/tests/ui-browser-check.mjs`, 23 checks), create, turns, replay, stale turn, checkpoint on rest, outside `/_lore/*` refused, delete.

## Tests

```sh
node solo/server/prepare-site.mjs
for f in solo/tests/server-*-check.mjs; do node "$f"; done
node solo/tests/ui-browser-check.mjs           # Nova's Chromium smoke test, with the local Worker running
node solo/server/tools/eval-narrators.mjs      # mock baseline, offline
```

| Check | Covers |
| --- | --- |
| `server-lore-check` | allowlist, no GM material or sign of it, GM-secret runs against every decoded secret, EN/ES, starts, Castia, the catalog, calendar parity with `pack2.js` over two years |
| `server-state-check` | schema, tampering (money, items, places, training, party, memory, refs), migrations, bells and watches, deterministic and even dice |
| `server-api-check` | sign-in, invites, origin and body limits, idempotent creation, cross-user access, stale writes, replay, reused turn ids, concurrent turns, single reward, journal, export, reload on a fresh server, save limits, minute rate limit and absence of a daily turn ceiling |
| `server-narrator-check` | contract, a hostile model, a broken model, an unreachable model, prompt injection (EN/ES), prompt budgets, no GM secret in any prompt, the provider adapter on a fake network, the paid-call switches |
| `server-budget-check` | kill switch, global and per-player ceilings, concurrent reservations, settle once, expired holds, a live-mode turn on a fake provider refused before any call when money is gone, telemetry, no key leaks |
| `server-alpha-e2e-check` | the Alpha 01 loop in English and Spanish, typed and chosen actions, save and reload, no GM material in any response |
| `server-checkpoint-check` | checkpoints at start, arrival, rest and quest; restore on defeat (exact state back, turns and versions go on, replay safe); tampered snapshots refused; consequences and permanent modes; saves without a snapshot |
| `server-runtime-check` | the light index plus passages retrieves exactly what the full projection does; size; the real `worker.mjs`: `/_lore/*` refused from outside, passages read through ASSETS, development sign-in only on loopback, Google sessions and invites enforced |
| `server-client-check` | the browser package: allowlisted files only, no lore files, server code, credentials or GM secret, strict CSP, same-origin fetches, no HTML injection paths |
| `server-narrative-continuity-check` | improvised people, hires, single payments, who answers, bookkeeping talk, company across districts, older saves recovered from their journal without repeating anything, Retcon, provider repair within its allowance, objectives, loops (EN/ES) |
| `server-deals-check` | several nights in one charge, a cycle of ten days, change, tips, discounts by Persuasion, meals and companions included, returning to a paid room, refusals, retries, ordinary talk that is not an order, first-sight reactions (EN/ES) |
| `server-pack-check` | places on the body, one or two hands, healing only when hurt, offers before sales, gifts remembered, healers, richer sentences left to the story, forged equipment refused (EN/ES) |
| `server-shopping-voice-check` | purchases as people say them in either language, notes that hold one back, never above the named figure, real goods in every refusal, the DM never speaking as a program |
| `server-clothing-check` | clothes, dresses, suits and boots by quality, prices in Anchors and halves, quotes, wearing them, smaller ports |
| `server-transitions-check` | going down, out and in between room, hall, shop and street, typos, what moves nobody, no false veto (EN/ES) |
| `server-young-check` | people under age, by name, notes or looks: no romance, fight or shared room, and nothing private while they are here (EN/ES) |
| `server-upstairs-check` | going up to the paid room in many wordings, with whom, what moves nobody, a yes to the proposal, no bookkeeping in the prose (EN/ES) |
| `server-presence-check` | leaving somebody behind, goodbyes in the story, absent voices removed, coming back when called, ordinary words that move nobody, hidden moods (EN/ES) |
| `server-loop-check` | a private moment ends when the player moves on, cues never repeat, replies that circle back, a yes happens, the player's signals, unasked moves (EN/ES) |
| `server-heart-check` | natures, longing, unasked first steps with air between them, refusals respected, word from a partner away, who is never a romance (EN/ES) |
| `server-closeness-check` | a long private scene that varies, keepsakes kept and echoed, refusals, couples in ordinary life (EN/ES) |
| `server-staging-check` | the staging config and all its refusals; a fresh database with paid calls off and no invites; admin commands validated |

The same checks, dry-run builds of the development and staging configs, and Nova's Chromium smoke test against a local Worker and D1 run in GitHub Actions.

## API

All routes are JSON, `Cache-Control: private, no-store`. Writes need the configured `Origin` and `application/json`, bodies up to 16 KB.

| Route | |
| --- | --- |
| `GET /api/solo/session` | `{ signedIn, alpha, user, links, narrator: { mode }, quotas }` |
| `GET /api/solo/starts` | Public start list (no sign-in) and the blocked starts with their findings |
| `GET /api/solo/saves` | My saves |
| `POST /api/solo/saves` | `{ requestId, character, origin?: { people, homeland, faith }, startId, language }`. Same `requestId` returns the same save. `character` is exactly Nova's `createCharacter` input. |
| `GET /api/solo/saves/:id` | `{ save, view }` |
| `DELETE /api/solo/saves/:id` | Deletes the save and its turns |
| `GET /api/solo/saves/:id/turns?before=&limit=` | Journal of committed turns |
| `GET /api/solo/saves/:id/export` | Everything the player may see, as a download |
| `POST /api/solo/saves/:id/turns` | One turn, below |

### A turn (contract for Nova's interface)

Request:

```json
{ "turnId": "client-made-unique-id", "expectedVersion": 7,
  "action": { "type": "choice", "choiceId": "beat:satchel-search" } }
```

or `"action": { "type": "free", "text": "I ask the clerk about the Sentinel light" }` (up to 500 characters).

Response `200`:

```json
{ "saveId": "s_…", "version": 8, "replayed": false,
  "turn": {
    "turn": 7, "narration": "…", "speaker": { "id": "local:nell", "name": { "en": "…", "es": "…" } },
    "action": { "id": "beat:satchel-search", "kind": "quest", "label": { "en": "…", "es": "…" } },
    "check": { "skill": "investigation", "attribute": "intellect", "dice": [14], "die": 14, "modifier": 5, "dc": 13, "total": 19, "success": true, "natural": null, "mode": "normal" },
    "delta": { "bits": 0, "items": [], "health": 0, "conditions": { "added": [], "removed": [] }, "location": null, "minutes": 30,
               "quests": [], "relationships": [], "party": null, "met": [], "discovered": [], "status": null },
    "choices": [ { "id": "beat:satchel-return", "label": "…" } ],
    "lore": [ { "ref": "goldwind#/sections/6", "title": "…", "kind": "atlas" } ],
    "clock": { "year": 175, "month": 9, "day": 24, "cycle": 7, "time": { "phase": "day", "bell": 3, "half": false } },
    "status": "active" },
  "view": { "…": "the whole player view after the turn" } }
```

- Make a new `turnId` per player action and resend the same body to retry. A retry returns the stored answer with `replayed: true`; the same `turnId` with another body is `409 turn_id_reused`.
- `409 stale_version` carries `currentVersion`; reload the save. `409 turn_in_progress` means another request holds the turn.
- `429 rate_limited | user_budget_exhausted | global_budget_exhausted`, `503 ai_disabled | narrator_*`, `502 narrator_invalid`: nothing changed, the dice for that version stay the same.
- `view.choices` holds up to five suggestions; `view.actions` lists every action the engine accepts now (`kind`: quest, talk, recruit, dismiss, look, wait, move, buy, rest, travel, recover), with `available`, `reason`, `price`, `days` and `check`. Build markets and the passage menu from it.
- `view.npcs` lists only people the player has met. Render every string as text, never as HTML.
- `clock.time` is codes, not words: use the Atlas's bells-and-watches terms in each language.

## State (schema 1)

`solo_saves.state` is what the player may see; `solo_saves.secret` (the dice seed and hidden scene truths) never leaves the server.

| Field | |
| --- | --- |
| `character` | Nova's validated character (attributes, trained skills, profession, background, bio, goal, death mode) plus `origin { people, homeland, faith }` from the catalog. Training is re-derived on every load. |
| `health` | `{ current, max, conditions[] }` |
| `purse.bits`, `inventory[]` | Integer Bits; items with their Price List source or `save-local:<scenario>` |
| `location`, `time` | `{ placeId, siteId }`; `{ epoch, elapsedMinutes }`, the epoch being the Atlas date at creation |
| `party`, `npcs` | Up to three companions; NPCs with `saveLocal`, `met`, place, `relationship { trust, respect, affection, grievances }` and up to 20 memories |
| `factions`, `quests` | Standing −10…10 by public faction id; save-local quests with status, stage, log and `rewarded` |
| `discovered`, `events`, `flags` | Public refs learned (atlas or rumour); save-local happenings; scenario flags |
| `history` | Turn count, the last 12 turns, a rolling summary (4,000 characters at most), and `restores` (checkpoint returns) |
| `checkpoint` | `{ turn, reason, placeId }` of the last safe snapshot; reason `start`, `arrival`, `rest` or `quest` |
| `start`, `worldVersion`, `rulesVersion`, `schemaVersion`, `status` | `status` is `active`, `defeated` or `ended` |

Every list has a hard limit (`LIMITS` in `state.mjs`). `migrateState` upgrades older schemas step by step; a newer save is refused.

**Draft mechanics pending Nova** (all in `DRAFT`, `state.mjs`): maximum health `10 + 2 × endurance`; a starting purse of 60 Bits (6 Tides); conditions `bruised, exhausted, soaked, shaken, seasick, wounded`; recruitment at trust 2. In `engine.mjs`: 30 minutes between districts; rest until the first bell; defeat at 0 health; which moments make a checkpoint. In `world.mjs`: which Price List sections a port of each kind sells (single fixed prices only).

## Defeat and checkpoints

Character PDF import is a browser-local review flow, not a file upload API. Creation and the versioned owner-only `POST /api/solo/saves/:id/profile` support an optional `sheetReference` string of at most 2,400 characters (empty clears it). Only confirmed text is stored, not the PDF or filename. Original equipment, spells, currency and scores are narrative reference, never mechanical grants; optional relevant excerpts fit the existing model prompt budget. Text/fillable PDFs only; scanned images require manual entry.

The character's defeat mode decides what happens at 0 health:

| Mode | At defeat | Way on |
| --- | --- | --- |
| `checkpoint` | `status: defeated` | The only action is `restore`: the world returns exactly to the last checkpoint (place, time, purse, pack, health, quests, people and what they remember, standing, discoveries). The journal keeps the defeat; turn numbers and save versions keep counting. |
| `consequences` | `status: defeated` | The only action is `recover`: 1 health, exhausted, eight hours later. |
| `permanent` | `status: ended` | The save takes no more turns; it can still be read and exported. |

A checkpoint is a full snapshot taken at the start, on arriving by passage, after a night at an inn and when a quest is completed, only while the character is up. It is written to `solo_saves.checkpoint_state` by the same statement that commits that turn, so it can never be half-written. A restore checks that the snapshot belongs to this save and character (anything else is `409 checkpoint_invalid`), takes no narrator proposals, and replays safely. A save without a snapshot falls back to `recover`. The save meta carries `checkpoint { version, reason, at }`; the turn response carries `checkpoint` and, on a restore, `restored { turn, reason, placeId }`.

## The engine and the narrator

The engine owns every authoritative change. Each turn:

1. The engine lists the actions it accepts now (scenario beats, districts, people, recruit, market, inn, passages from the Atlas legs with fares, look, wait).
2. A chosen action skips the model. A typed action goes to `narrator.interpret`, which may only name one of those actions, or ask for a check with an allowed skill, a DC from 10/13/16/19/22, a mode and stakes.
3. The server rolls (`rng.mjs`: HMAC of the save's secret seed, save id and version; a retry sees the same dice) and resolves through Nova's `skillCheck`.
4. The engine applies its typed effects (all checked first: purse never negative, items from the Price List or the scenario, rewards once).
5. `narrator.narrate` tells the result. It may add only small soft effects: an NPC memory, trust or respect ±1 for a present NPC, a public ref it was shown, a save-local event, up to 60 minutes, and harm 1 to 2 only after a failed check it asked for with stakes `harm`. Anything else is dropped and recorded.
6. The state is validated and committed atomically with the turn record.

`narrator/index.mjs` chooses the narrator. The mock is used unless **all** are set: `SOLO_AI_MODE=live`, `SOLO_AI_FORMAT` (`anthropic` or `openai`), `SOLO_AI_MODEL`, `SOLO_AI_KEY` (a Worker secret), `SOLO_PRICE_INPUT_PER_MTOK` and `SOLO_PRICE_OUTPUT_PER_MTOK` (confirmed by the owner at activation) and either `SOLO_BUDGET_MODE=unlimited` or `SOLO_GLOBAL_MONTHLY_MICROUSD` above zero. Even then, every turn needs `solo_settings.ai_enabled = '1'` and a budget reservation. Both wire formats are written from the providers' public APIs and are tested only against a fake network; check them against current documentation before the first authorized call.

Prompts (`narrator/prompt.mjs`) are three segments, most stable first, so prefix caching can reuse them: the rules (identical for everyone), the scene (place, public lore with refs, people present), the turn (character, history, offered actions, and the player's words as a JSON string inside `player_action`). Each segment has a character budget; lore and history are trimmed to fit.

### Scenario content (for Nova's authored openings)

A scenario is save-local content attached to one start (`fixtures/goldwind-alpha.mjs` is the test example; replace its content, keep its shape). `loadScenario` validates it at startup and refuses anything outside these rules:

- `npcs[]`: `local:` ids, a place and district that exist in the lore, bilingual name and role, `recruitable`, `recruitTrust`.
- `items{}`: `local:` ids for story objects. Anything sold or bought uses Price List ids.
- `quests{}`: `local:` ids, bilingual title, one `reward { bits (0 to 10,000), relationships[] }`, paid once by a `reward` effect.
- `beats[]`: `beat:` ids, `at { placeId, siteId }`, `when` (quest stage, has item, met or not met, flag or not flag), a bilingual `label` and `keywords`, then either `outcome` or a `check { skill, dc }` with `success` and `failure`. Each branch has bilingual `text` and `effects` from: time, item_add, item_remove, health, condition_add, condition_remove, quest, reward, relationship, npc_memory, meet, flag, event, faction. A scenario cannot pay coin except through its quest rewards, and a failed check should still move the story.

## Cost

**Per turn.** Typed action: two calls (interpret, narrate). Chosen action: one call (narrate). Each call may retry once on invalid JSON.

| | Calls | Input tokens | Output tokens |
| --- | --- | --- | --- |
| Worst case, typed action | 4 | 19,376 | 2,400 |
| Worst case, chosen action | 2 | 10,626 | 1,800 |
| Measured on the mock (estimated), per call | 1 | interpret about 3,600, narrate about 4,100 | capped at 300 and 900 |

The rules segment (about 580 tokens for interpret, 740 for narrate) is identical on every call, and the scene segment (up to about 2,000 tokens) repeats while the player stays in one place. Both are marked as the cacheable prefix; providers that only cache prefixes above a minimum length will cache rules and scene together rather than the rules alone.

**Cost of a turn** in micro-dollars = input tokens × input price + output tokens × output price, with prices in US dollars per million tokens. The budget reserves the worst case before the first call and settles at the measured cost after. No price is assumed in code: they come from the owner's configuration.

**Controls**

- Per player per minute (8), for the mock too. No daily turn ceiling; daily, monthly and global monetary ceilings still apply. Existing `SOLO_USER_DAILY_TURNS` settings are ignored.
- Explicit production profile `openai-pilot`: GPT-6.2 Sol interprets typed actions (USD 2 input / 10 output / 0.10 cached read / 2.50 cache write per million tokens); GPT-6.3 Astra narrates resolved actions (USD 8 / 40 / 0.40 / 10). Both use standard tier, low reasoning effort and combined caps of 800 interpretation / 1800 narration tokens. Choice and resolved-roll actions skip the interpreter. The server reserves each phase at its own price, including combined reasoning and retry allowance; if only one attempt fits, it reserves that without switching models. Missing cache-write telemetry and uncertain failures are estimated conservatively; D1 separately records model, phase and cost. The owner-approved global monthly cap is USD 30, ordinary per-player USD 3/day and USD 6/month; owner USD 3/day and USD 10/month; existing explicit individual overrides are unchanged. Mock default is still USD 0; no new secret, payment, migration or balance reset. Manual alternatives `openai-sol-pilot` (both phases Sol) and `openai-astra-pilot` (both phases Astra) are not automatic; retired mini is no longer a staging profile. Redeploying retains monthly spending and holds in the same D1 database. The app's estimated reservation is not a guarantee of the provider's invoice or prepaid balance; measure real latency and actual billed costs during playtesting.
- Reservations are atomic in D1 (one statement checks all three ceilings and the kill switch); settlement happens once; a hold never settled expires after ten minutes and is charged in full.
- A lease on the save stops two requests from spending on the same turn.
- Telemetry: `solo_usage` has one row per call (tokens, cached tokens, cost, latency, outcome; no text). Mock rows carry the estimated tokens a live prompt would have had.
- The owner's kill switch: `UPDATE solo_settings SET value = '0' WHERE key = 'ai_enabled'`.
- Use a provider project with a prepaid balance and auto-reload off as a second wall; the app's own budget is the first, since a provider's cutoff can lag.

Model comparison: `MODEL-EVALUATION.md`.

## Performance and the Free plan

The Worker bundle carries a light lore index (titles, summaries, facts, section titles and refs, places, passages and fares, prices, rumours, starts): **1.9 MB, 452 KB gzipped** (it was 7.1 MB and 2.1 MB). The section text of each entry is a separate file under `/_lore/<worldVersion>/` in the Worker's static assets; the Worker refuses outside requests for it and reads a file through its `ASSETS` binding only when a scene needs it, keeping up to 300 entries per isolate. Retrieval with the index and passages is checked to give exactly the same lore as the full projection.

- **Startup:** the index is parsed and the world built at module load (about 30 to 40 ms in Node), which counts against the 1 second startup limit, not against a request.
- **Per turn, warm:** about 1 to 3 ms of engine CPU in Node for a chosen or typed action (state load and validation, actions, retrieval, mock narration, new state and view). Name matching now uses a word n-gram index and section text is folded once and cached; the Panama date formatter is built once.
- **Locally under `wrangler dev`:** first request about 0.6 s (a cold local start), later requests 10 to 25 ms of wall time with the mock.

Cloudflare's published limits (checked 14 December 2026, [Workers limits](https://developers.cloudflare.com/workers/platform/limits/)): the Free plan allows a 3 MB Worker, 10 ms of CPU per request and 100,000 requests a day; startup is limited to 1 second. The bundle fits, but processor time is tight: on 23 December a line of talk measured about 11 ms in Node on a slow machine (it had grown to 38). If Workers Logs ever show CPU-limit errors (error 1102), Workers Paid is the fallback, and that is Kafeii's decision.

## Private staging: what Kafeii does

Everything below is free on Cloudflare's and Google's free tiers, and nothing is deployed until step 6. The staging site plays only the mock narrator, with an AI budget of zero; only invited Google accounts can play.

1. **Choose the staging address.** Use a subdomain of a domain whose DNS is on Cloudflare, attached as a Worker Custom Domain (for example `solo-staging.<your-domain>`). A `*.workers.dev` address also works for the Worker, but developers report that Google refuses `workers.dev` as an OAuth redirect domain, so plan on a custom domain.
2. **Create the staging database** (signed in with `npx wrangler@4.92.0 login`):
   `npx wrangler@4.92.0 d1 create kalvatar-solo-staging` and keep the `database_id` it prints.
3. **Create a Google OAuth client just for staging** (not the Campaigns one). In Google Cloud's Google Auth Platform: audience External with publishing status **Testing**, and add each alpha player's Gmail as a test user (Google then lets only those accounts sign in, a second lock besides our invites). Create a client of type *Web application* with:
   - Authorized JavaScript origin: `https://<staging address>`
   - Authorized redirect URI: `https://<staging address>/auth/google/callback`
4. **Write the config and build** from the repository root:
   ```sh
   SOLO_STAGING_ORIGIN=https://<staging address> SOLO_STAGING_D1_ID=<database_id> node solo/server/prepare-staging.mjs
   node solo/server/prepare-site.mjs
   ```
   `prepare-staging.mjs` writes `solo/server/wrangler.staging.json` (ignored by Git) and refuses anything unsafe: http, a shared database, the development sign-in, a live narrator or an AI key.
5. **Set up the database and secrets:**
   ```sh
   cd solo/server
   npx wrangler@4.92.0 d1 migrations apply SOLO_DB --remote --config wrangler.staging.json
   printf 'GOOGLE_CLIENT_ID=%s\nGOOGLE_CLIENT_SECRET=%s\n' '<client id>' '<client secret>' > .env.staging   # ignored by Git
   ```
6. **Deploy staging (Kafeii's go-ahead):**
   `npx wrangler@4.92.0 deploy --config wrangler.staging.json --secrets-file .env.staging`
   then delete `.env.staging`, or keep it outside the repository. Later deploys do not need the secrets file.
7. **Invite players**, one email at a time (same emails as the Google test users):
   `node solo/server/tools/staging-admin.mjs invite player@example.com` (also `revoke`, `invites`, `saves`, `usage`, `ai-status`, `ai-off`; add `--print` to see the command first).
8. **Check before sharing the link:** an invited account reaches the save library; a non-invited Google account sees the invite notice; `staging-admin.mjs ai-status` shows `0`; the page says "Mock narrator".

Optional extra lock: Cloudflare Access (Zero Trust, free for small teams) in front of the whole staging address, allowing only the alpha emails.

Paid narration stays off: the staging config forces `SOLO_AI_MODE=mock` and `SOLO_GLOBAL_MONTHLY_MICROUSD=0`, the database starts with `ai_enabled = '0'`, and `staging-admin.mjs` has no command to turn it on. Turning it on later needs Kafeii's decision on provider, model, prices and budget (see Cost and `MODEL-EVALUATION.md`).

## Budget modes and provider refusals

- **Unlimited (production, approved by Kafeii 24 Dec 2026).** No global, daily or monthly ceiling is applied. A top-up at the provider needs no change here. Reservations, settlement and `solo_usage` are written exactly as before, so the ledger stays complete.
- **Limited.** The owner turns it on and off in the panel (`POST /api/solo/admin` with `{action:'budget_mode', mode}` and `{action:'global_budget', monthlyMicro}`). The choice is stored in `solo_settings` (`budget.mode`, `budget.global_monthly`) and wins over the environment. Personal limits are kept while unlimited and return as saved. `SOLO_BUDGET_MODE` and the `*_MICROUSD` variables are only starting values.
- **Always on:** turns per minute, one turn at a time per save, idempotent turn ids, two attempts per model phase, token caps, sign-in and invitation, and the `ai_enabled` switch.
- **Refusals** (all `503` with `notCommitted: true`; the save, dice and turn are untouched and nothing is retried): `narrator_provider_credit` (no balance), `narrator_provider_limit` (a spend limit set at OpenAI, which a top-up does not lift), `narrator_provider_access` (key or permissions). `narrator_rate_limited` is temporary and carries `retryAfter`. Each leaves a zero-cost `refused` row that the panel lists apart from usage. The provider's balance is never queried.

## Owner administration and personal budgets

Configure the Worker runtime secret `SOLO_OWNER_EMAIL` with the owner's exact invited, verified Google email. Never put the address in Git. Without this setting the admin screen and endpoint are inaccessible. The owner still needs an active game invitation and valid Google session. The hosted UI shows Administration only to that account; `GET /api/solo/admin` and same-origin `POST /api/solo/admin` also enforce the owner server-side. Invite/revoke, set daily/monthly amounts, restore defaults, see recorded usage by save and global held/spent/remaining. Invitation in Google OAuth Testing must still be added in Google Cloud separately. No read access to other players' narration or save contents is introduced. Existing `solo_settings` stores per-email overrides; no migration required. Default player $0.50/day and $3/month, owner $2/day and $10/month; explicit Worker player variables take precedence over defaults and should be updated to 500000/3000000 microdollars. Individual overrides supersede these personal ceilings. The global environment cap and D1 AI kill switch remain authoritative for everyone. The generated pilot still has $1 global/month unless the owner explicitly changes its runtime/build configuration. No API credit balance is fetched; the dashboard displays internal usage and limits only. Resets use UTC. All costs are integer microdollars and reservations count held money. No automatic purchases or budget resets.


### Owner-only DM Testing Lab

`GET /api/solo/admin/lab` returns seven fixed bilingual fictional scenes, supported styles and the configured narration models with maximum per-run reservation. `POST` accepts only `{requestId, scenario, language, style, model, maxMicro}`; the provider, context and prices are server-owned. One explicit run calls only the selected configured model once (or the offline mock), using the ordinary narration prompt and output contract. The existing AI kill switch and monetary budgets apply, plus a separate four/minute admission and duplicate protection; max USD 0.20 reservation per run, not a new allowance. No real save is read or changed; effects are discarded. Results and manual review stay in the browser; the existing monetary ledger records only usage under `dm-lab`. A provider boundary ends the run without repair/retry. Contract checks are technical signals, not a guarantee of moderation or narrative quality.
