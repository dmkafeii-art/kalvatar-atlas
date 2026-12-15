# Tales of the Isles: solo backend (Alpha 01 foundation)

An isolated Cloudflare Worker and D1 database for the single-player game. Nothing here is deployed, and no paid model is called. The narrator is a free, offline mock until Kafeii authorizes a provider.

```
solo/
  data/build.mjs            public lore projection (see data/README.md)
  server/worker.mjs         Worker entry: /api/solo/*, /auth/*
  server/wrangler.jsonc     local and dry-run config only (kalvatar-solo, D1 kalvatar-solo-dev)
  server/migrations/        D1 schema of the solo database
  server/lib/
    world.mjs               read-only lore access, passages and fares, market, bounded retrieval
    state.mjs               versioned save schema, validation, migrations
    calendar.mjs            the Atlas date, bells and watches
    rng.mjs                 server dice, ids, hashing
    engine.mjs              the rules engine: actions, checks, typed effects, turns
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
node solo/data/build.mjs
node solo/prepare-client.mjs
cd solo/server
npx wrangler@4.92.0 d1 migrations apply SOLO_DB --local --persist-to ../../.wrangler/solo
npx wrangler@4.92.0 d1 execute SOLO_DB --local --persist-to ../../.wrangler/solo \
  --command "INSERT INTO solo_invites (email, invited_at) VALUES ('dev@example.test', 'now')"
npx wrangler@4.92.0 dev --local --persist-to ../../.wrangler/solo --ip 127.0.0.1 --port 8788 \
  --var SOLO_DEV_USER:dev@example.test
```

`SOLO_DEV_USER` signs every request in as that email, and only when `SOLO_ORIGIN` is plain-http loopback; it can never act on an https origin. Open `http://127.0.0.1:8788/` for the connected Alpha 01 interface. Then, for example: `curl http://127.0.0.1:8788/api/solo/session`. Writes need `Origin: http://127.0.0.1:8788` and `Content-Type: application/json`.

This was run on 14 December 2026 against workerd and a local D1: create, four turns, a replayed turn, a stale turn refused, delete.

## Tests

```sh
node solo/data/build.mjs
for f in solo/tests/server-*-check.mjs; do node "$f"; done
node solo/server/tools/eval-narrators.mjs      # mock baseline, offline
```

| Check | Covers |
| --- | --- |
| `server-lore-check` | allowlist, no GM material or sign of it, GM-secret runs against every decoded secret, EN/ES, starts, Castia, the catalog, calendar parity with `pack2.js` over two years |
| `server-state-check` | schema, tampering (money, items, places, training, party, memory, refs), migrations, bells and watches, deterministic and even dice |
| `server-api-check` | sign-in, invites, origin and body limits, idempotent creation, cross-user access, stale writes, replay, reused turn ids, concurrent turns, single reward, journal, export, reload on a fresh server, save limits, rate limit and daily quota |
| `server-narrator-check` | contract, a hostile model, a broken model, an unreachable model, prompt injection (EN/ES), prompt budgets, no GM secret in any prompt, the provider adapter on a fake network, the paid-call switches |
| `server-budget-check` | kill switch, global and per-player ceilings, concurrent reservations, settle once, expired holds, a live-mode turn on a fake provider refused before any call when money is gone, telemetry, no key leaks |
| `server-alpha-e2e-check` | the Alpha 01 loop in English and Spanish, typed and chosen actions, save and reload |

The same checks and a `wrangler deploy --dry-run` of this Worker run in GitHub Actions.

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
- `429 rate_limited | daily_turns_exhausted | user_budget_exhausted | global_budget_exhausted`, `503 ai_disabled | narrator_*`, `502 narrator_invalid`: nothing changed, the dice for that version stay the same.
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
| `history` | Turn count, the last 12 turns, and a rolling summary (4,000 characters at most) |
| `start`, `worldVersion`, `rulesVersion`, `schemaVersion`, `status` | |

Every list has a hard limit (`LIMITS` in `state.mjs`). `migrateState` upgrades older schemas step by step; a newer save is refused.

**Draft mechanics pending Nova** (all in `DRAFT`, `state.mjs`): maximum health `10 + 2 × endurance`; a starting purse of 60 Bits (6 Tides); conditions `bruised, exhausted, soaked, shaken, seasick, wounded`; recruitment at trust 2. In `engine.mjs`: 30 minutes between districts; rest until the first bell; defeat at 0 health (`permanent` ends the save, the other two modes come to at 1 health and exhausted; a real checkpoint restore is still to do). In `world.mjs`: which Price List sections a port of each kind sells (single fixed prices only).

## The engine and the narrator

The engine owns every authoritative change. Each turn:

1. The engine lists the actions it accepts now (scenario beats, districts, people, recruit, market, inn, passages from the Atlas legs with fares, look, wait).
2. A chosen action skips the model. A typed action goes to `narrator.interpret`, which may only name one of those actions, or ask for a check with an allowed skill, a DC from 10/13/16/19/22, a mode and stakes.
3. The server rolls (`rng.mjs`: HMAC of the save's secret seed, save id and version; a retry sees the same dice) and resolves through Nova's `skillCheck`.
4. The engine applies its typed effects (all checked first: purse never negative, items from the Price List or the scenario, rewards once).
5. `narrator.narrate` tells the result. It may add only small soft effects: an NPC memory, trust or respect ±1 for a present NPC, a public ref it was shown, a save-local event, up to 60 minutes, and harm 1 to 2 only after a failed check it asked for with stakes `harm`. Anything else is dropped and recorded.
6. The state is validated and committed atomically with the turn record.

`narrator/index.mjs` chooses the narrator. The mock is used unless **all** are set: `SOLO_AI_MODE=live`, `SOLO_AI_FORMAT` (`anthropic` or `openai`), `SOLO_AI_MODEL`, `SOLO_AI_KEY` (a Worker secret), `SOLO_PRICE_INPUT_PER_MTOK` and `SOLO_PRICE_OUTPUT_PER_MTOK` (confirmed by the owner at activation) and `SOLO_GLOBAL_MONTHLY_MICROUSD` above zero. Even then, every turn needs `solo_settings.ai_enabled = '1'` and a budget reservation. Both wire formats are written from the providers' public APIs and are tested only against a fake network; check them against current documentation before the first authorized call.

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

- Per player per minute (8) and per day (150 turns), for the mock too.
- Per player per day (USD 0.20) and per month (USD 2); global per month (USD 0 by default, so nothing paid can run).
- Reservations are atomic in D1 (one statement checks all three ceilings and the kill switch); settlement happens once; a hold never settled expires after ten minutes and is charged in full.
- A lease on the save stops two requests from spending on the same turn.
- Telemetry: `solo_usage` has one row per call (tokens, cached tokens, cost, latency, outcome; no text). Mock rows carry the estimated tokens a live prompt would have had.
- The owner's kill switch: `UPDATE solo_settings SET value = '0' WHERE key = 'ai_enabled'`.
- Use a provider project with a prepaid balance and auto-reload off as a second wall; the app's own budget is the first, since a provider's cutoff can lag.

Model comparison: `MODEL-EVALUATION.md`.

## Performance

The bundled Worker is 7.1 MB (2.1 MB gzipped), almost all of it the public lore (5.3 MB of section text in two languages). In Node: parsing the lore about 27 ms, building the world index about 9 ms, retrieval under 1 ms per call. Under `wrangler dev` the first request took about 0.9 s and later turns 10 to 25 ms with the mock.

Cloudflare's published limits (checked 14 December 2026, [Workers limits](https://developers.cloudflare.com/workers/platform/limits/)): Free allows a 3 MB Worker and 10 ms of CPU per request; Paid allows 10 MB and 30 seconds by default; startup is limited to 1 second on both. The bundle fits Free's size limit with little room, but the first request on a new isolate (index build plus a turn) can exceed 10 ms of CPU, so staging should run on Workers Paid. To stay on Free instead, keep the index in the bundle and serve passages from static assets or R2. Either way, it is Kafeii's decision; nothing has been bought.

## Before any deployment (not authorized)

1. Kafeii approves the staging account, plan and origin.
2. Create a D1 database for solo staging, write `wrangler.staging.json` outside Git (ignored), apply `migrations/`, insert invites.
3. Register the staging callback on a Google OAuth client; set `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` as Worker secrets.
4. Keep `SOLO_AI_MODE=mock` until a provider, model, prices and budget are authorized; then set the key as a secret, the prices and `SOLO_GLOBAL_MONTHLY_MICROUSD`, and turn `ai_enabled` on.
5. Build the allowlisted UI with `node solo/prepare-client.mjs`; keep the `ASSETS` binding to `.solo-build/client` and serve it from the same origin so cookies and `Origin` match. Verify invite-only access before staging.
