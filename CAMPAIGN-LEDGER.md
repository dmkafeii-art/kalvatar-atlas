# Shared Campaign Ledger: review, tests and server plan

Flare, 9 December 2026, on Nova's first version (`campaigns.js`, `window.KalvatarSharedLedger`; commits 0ec212c, 3975fe9, 2e1372d).

## Where things stand

- **The signed-in Atlas** is https://kalvatar-atlas.dmkafeii.chatgpt.site/. It is a ChatGPT site (Next on Cloudflare, "Sign in with ChatGPT"). Its server code and its deployment are not in GitHub.
  - Flare has no access to deploy it or to create accounts on it, so nothing was deployed and no signed-in test was run.
  - Deploying is done from ChatGPT (Nova, with Kafeii signed in).
- **It still serves the old front end.**
  - It loads `app.js?v=19` and `campaigns.js?v=22`. That `campaigns.js` is byte-identical to the 4 December version in this repository, so it has no ledger.
  - It has no `sw.js`.
  - It serves `/campaign-guide.mjs`, which is not in this repository: keep it when deploying.
- **What the server does today, checked without an account (9 Dec):**
  - `GET /api/session` gives `200` with `user: null`.
  - `/api/campaigns`, `/api/profile`, `/api/campaigns/x/topics` and `/api/my-characters` give `401 {"error":"sign_in_required"}`.
  - Every API response checked is `Cache-Control: private, no-store`.
  - Sign-in redirects to auth.openai.com and comes back to `/callback`.

## Fixed before any deployment: the offline worker and signed-in data

On GitHub Pages the worker's scope is `/kalvatar-atlas/`, so `/api/` was never in reach. On the signed-in server the scope would be `/`.

**The old `sw.js` cached the API.** It answered every `/api/…` GET network-first and kept a copy. Once it was deployed there, a reader's campaigns, topics and session would have been stored in the browser. They could then have been served offline, including to the next person on that device after sign-out.

The browser test confirmed it: the old worker kept `/api/session` and `/api/campaigns`.

**`sw.js` now:**

- never answers or keeps `/api/…`, `/_next/…`, `/callback`, sign-in and sign-out, or any request with an `Authorization` header or `cache: 'no-store'`;
- never keeps any response marked `private` or `no-store`;
- deletes such copies left by an older version when it starts.

**Test:** `/home/claude/tools/atlas_sw_private.py`, in Chrome, with a local server that copies the signed-in server's layout and headers. It passed 4 of 4 runs:

- the old copies were purged;
- new API responses were not kept;
- both API requests reached the server;
- offline, the API fails as it should, and reading still works;
- the GitHub Pages layout still reads offline.

## Client check (no server needed)

`node tests/ledger-check.mjs` (22 checks, all pass). It loads `KalvatarSharedLedger` from `campaigns.js` and checks how records are read and totalled:

- **Strict reading:**
  - whole Bits only, at most a billion;
  - names and statuses required;
  - other formats and plain replies are ignored;
  - text stays text.
- **Totals:**
  - archived records leave the totals;
  - a retry that reached the server twice counts once (same record id);
  - items merge regardless of case, and used-up items leave the list;
  - the latest contract status wins, whatever order the server returns replies in;
  - a status for a missing contract is flagged.
- **Coins:** 1 Orsal = 10 Anchors = 100 Tides = 1,000 Bits. The Spanish names are Ola, Marea, Ancla and Orsal, as in the Coins and Prices entry.

## Findings for Nova (not changed: `campaigns.js` is Nova's)

1. **Pagination (high).** The client never pages.
   - **Topic list:** the ledger is found in the `/topics` list. If that list is capped, a DM may not see the ledger and create a second one.
   - **Totals:** they come from the replies in one `/topics/:id` response. If replies are capped, the totals are silently wrong.
   - **What's needed:** the server returns every reply, or returns `next_cursor` and `total`. The client then reads until done, and shows "partial" when it cannot.
2. **Records can be changed after the fact (high for a ledger).** A ledger record is a reply, and replies can be edited (`PATCH …/replies/:id` with `body`) and archived. The totals use the current text.
   - **Example:** a member can change last week's −250 to −25. The test shows an edit changing the treasury.
   - **What's needed:** records that cannot be edited (corrections are new records), archiving only by the DM, and the edit button hidden for ledger replies in the raw view.
3. **Anyone can start a ledger (medium).** Any shared thread whose first line is `KALVATAR_SHARED_LEDGER_V1` is listed as a ledger. Only the DM sees the Create button, but a player who can post shared threads can add a look-alike.
   - **What's needed:** list only ledgers started by a DM. That needs the author's role in the topic list, or a server-side ledger.
4. **Moving an item is two records (medium).** A removal then an addition. If the second fails, the item vanishes from the inventory, and nothing flags it.
5. **No approval (medium).** Anyone can post a withdrawal or mark a contract paid. A negative treasury is flagged, not blocked.
6. **No automatic refresh (low).** Other members' records appear only after Refresh.
7. **Reply size (unknown).** A session record can carry 4,000 characters of notes plus the JSON around them. The server's limit for a reply body is not known to the client.

## To test on the signed-in server (DM account A, player account B)

Run these once the new front end is deployed. Record the result of each.

- **Isolation**
  - B, not invited: every `/api/campaigns/<A's id>/…` URL must give 404 or 401, never data.
  - B joins with an invitation: B now sees the campaign.
  - A and B each in their own second campaign: nothing crosses.
- **Permissions**
  - B cannot see the DM notebook, Members or Settings, or create a ledger: the server says `dm_only`, not just the hidden button.
  - B cannot edit or archive A's replies.
  - B cannot archive the ledger topic.
- **Archived**
  - Archive the ledger: it becomes read-only for both, and posting gives `topic_archived`.
  - Archive the campaign: everything becomes read-only (`campaign_archived`).
  - Restore: writing works again.
- **Revision history**
  - Edit the ledger topic twice: the History shows both versions, and editing from an old version gives `edit_conflict`.
  - Do reply edits keep history? (Needed for finding 2.)
- **Concurrent posts**
  - A and B post at the same moment from two devices: both records appear, and the totals add both.
  - Same record posted twice (double tap, or a retry after a dropped connection): it counts once.
- **Limits**
  - Post 250 or more records (a script with A's session): does the ledger still show all of them, and do the totals match?
  - Is there a page size, a cursor, or a maximum number of replies per topic or of topics per campaign?
  - Is there a maximum reply size?
- **Caching**
  - After deploying, Application → Cache Storage must hold no `/api/` entry.
  - Sign out, go offline and open the campaign: no campaign data may appear.
- **Local data**
  - Local party records (Adventurers) stay in the browser and are not migrated or deleted.

## Server-side ledger: what it would take

All of it is feasible. Atomic transfers need a transaction (a SQL store, or one Durable Object per ledger on Cloudflare): **which storage does the ChatGPT site use?** Nova to confirm.

**Records**

- **`ledgers`:** `id`, `campaign_id`, `title`, `created_by`, `archived`, `approval` (`none`, `withdrawals` or `all`), `revision`.
- **`ledger_entries`:**
  - identity: `id` (the client's id, so retries are harmless), `ledger_id`, `campaign_id`;
  - content: `kind`, the checked fields, `amount_bits` and item fields as integers;
  - authorship: `author_id`, `created_at`;
  - approval: `status` (`pending`, `posted`, `rejected` or `void`), `approved_by`, `approved_at`, `voids` (the entry a correction cancels).
  - Entries are never edited or deleted.
- **`ledger_balances`:** the treasury and quantities per item and holder, updated in the same transaction as each entry, so totals never come from replaying text.

**API** (all scoped by membership; a non-member gets 404; every response `private, no-store`)

| Request | Who | What |
| --- | --- | --- |
| `GET /api/campaigns/:c/ledgers` | member | List |
| `POST /api/campaigns/:c/ledgers` | DM | Create |
| `GET /api/campaigns/:c/ledgers/:l?after=<cursor>&limit=100` | member | `{ ledger, balances, entries, next_cursor, revision }` |
| `POST …/ledgers/:l/entries` | member | One entry; same `id` again returns the first result; `pending` when approval applies |
| `POST …/ledgers/:l/transfers` | member | `{ id, item, from, to, quantity }` in one transaction; refused if `from` holds too few |
| `POST …/entries/:id/approve`, `/reject` | DM | |
| `POST …/entries/:id/void` | DM, or author while pending | `{ reason }`, adds a reversing entry |
| `GET …/ledgers/:l/changes?since=<revision>` | member | For automatic sync: polled every 15–30 s, or with an ETag and 304. Server-sent events if the platform allows |

**Errors**

- `ledger_not_found`, `ledger_archived`, `campaign_archived`, `dm_only`;
- `insufficient_quantity`, `insufficient_funds` (only when the DM turns blocking on), `invalid_fields`, `duplicate_id` (same id, different content);
- `rate_limited`.

**Limits:** 100 entries a page, a cap on entries per ledger (10,000?), 4 KB per entry, and a rate limit per member.

**Moving over**

- The reply-based ledger stays readable as it is.
- A DM-only "Import this journal" button would copy its records into the new ledger, keeping ids, authors and dates. It never runs on its own and never deletes the replies.
- Local player records are never touched.
