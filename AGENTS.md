# AGENTS.md: how to work on Kalvatar: The Living Atlas

Shared instructions for **Nova** (ChatGPT) and **Flare** (Claude). Read this file, `CANON.md` and `HANDOFF.md` before you change anything.

## The project

The player-facing atlas of Kalvatar, Kafeii's original world: an immersive, editorial encyclopedia of more than 600 entries with search, maps, calendar, rumours, a trade catalogue, character tools and the library. Published by GitHub Pages from `main` at https://dmkafeii-art.github.io/kalvatar-atlas/.

**This is Nova and Flare's shared repository for the Atlas and campaign app code.** It is public. Campaign drafts, Game Master notes, member records, private uploads and credentials belong in private runtime storage. See the open question about the existing secrets feature in `CANON.md`.

## Team and roles

| Who | Role | Leads |
| --- | --- | --- |
| **Kafeii** | Project Owner & Creative Authority | Vision, canon and final approval |
| **Nova** (ChatGPT) | Creative Director & Product Designer | Visual language, article presentation, maps, heraldry, illustrations, new ways to explore |
| **Flare** (Claude) | Technical Lead & Software Architect | Auto-linker, search and filters, data structure and integrity, EN/ES parity, image references, relations, timeline and map data, preferences, performance, Adventurers Trade |

Roles are specialisations, not limits. Priority when in doubt: Kafeii's instructions, canon, function and stability, visual identity, user experience, performance, Modern Web Guidance.

## Before you start

1. `git fetch origin` and check open branches (`git ls-remote --heads origin`). Rebase on `main` if it moved.
2. Read `HANDOFF.md`, claim your task in `ROADMAP.md`, commit and push the claim.
3. If the other assistant is touching the same files, work in a `nova/…` or `flare/…` branch (art branches named `codex/…` also exist) and test-merge before merging.
4. No global visual redesign without coordinating with Nova and Kafeii.
5. When you stop, update `HANDOFF.md`.

## Rules

- **Never force-push `main`.** Small commits, clear messages.
- **The Atlas is the canonical source.** Never overwrite current entries with older sources. Do not invent coordinates, borders, relationships, dates or story. See `CANON.md`.
- **People have birthdays:** every new entry about a person carries a `Birthday` / `Cumpleaños` fact written as `Liora · Dove · 18th` / `Liora · Paloma · 18`, plus the rising god if the day is another god's (tables in the `birth-signs` entry).
- **English and Spanish move together:** every change to `entries.json` has its twin in `entries_es.json` (same ids, same number of sections). The same goes for `glossary`, `rumors`, `timeline`, `tours` and `calendar`.
- **Approved illustrations are not regenerated or replaced** without Kafeii's approval. Image conventions are in `ASSETS.md`. **When Kafeii asks for a character's picture by name, start from `ART-BRIEFS.md`:** it holds a ready prompt for everyone without art and the approved reference for everyone who has it. A new entry about a person adds its prompt there. Before generating, editing, reviewing or publishing artwork, follow [`skills/kalvatar-cinematic-art/SKILL.md`](skills/kalvatar-cinematic-art/SKILL.md): canon first, semi-realistic cinematic art, two visual QA passes, and verified responsive framing.
- **Bump the `?v=` query** on any CSS, JS or JSON file you change, so phones don't keep the old copy.
- **No frameworks, no build step for GitHub Pages, no new dependencies** without Kafeii's approval. The standalone campaign deployment packages the same static Atlas and its Worker.

## Where things live

| File | What |
| --- | --- |
| `entries.json` / `entries_es.json` | All entries: id, title, category, region, sections, facts, aliases, related (Spanish keyed by id) |
| `app.js` | Core app: routing (`#entry/<id>`), rendering, auto-linking, illustrations |
| `search.js` | Search: ranking, aliases, accents, typos, names in the other language. Used by the search window, the index and every filter box. Check: `node tests/search-check.mjs` |
| `relations.js` | Relations between entries (`AtlasRelations.of`, `path`, `around`, `check`), read-only, built from `related`, facts, regions and text mentions. Check: `node tests/relations-check.mjs` |
| `world-data.js` | `AtlasTimeline` (dated events from `timeline.json` and facts) and `AtlasMap` (regions, charts, sites, `whereIs`), read-only. Check: `node tests/world-data-check.mjs` |
| `backup.js` | Save and restore every `kalvatar-…` key in this browser (reading list page) |
| `sw.js`, `offline.js` | Offline reading (service worker, network first). Never cache-first anything but images and fonts. Audio is never cached. Signed-in routes (`/api/`, sign-in and sign-out, `/callback`, `/_next/`) and `private` or `no-store` responses are never answered or kept. |
| `CAMPAIGN-LEDGER.md` | Shared campaign ledger: review, test plan for the signed-in server (https://kalvatar-atlas.dmkafeii.chatgpt.site/), server-side ledger plan |
| `server/`, `tools/prepare-campaign-site.mjs` | Google sign-in, campaign API, database migrations, and packaging the current Atlas for standalone hosting. See `server/README.md`. |
| `soundtrack.js`, `soundtrack-data.js`, `assets/soundtrack/` | Original soundtrack: one audio element, a playlist per region (`world` when a region has none), mute and volume saved in `kalvatar-soundtrack-v1`. To add a track, put the MP3 in `assets/soundtrack/` unchanged and add its line (with `sha256`) to `soundtrack-data.js`. |
| `data/`, `tools/world-data/` | Structured world data built from the published entries: `data/houses.json`, `data/bestiary.json`, `data/places.json`, `data/economy.json`, `data/adventure-tables.json` (schema in `data/README.md`, open questions in `data/REVIEW.md`). Rebuild with `node tools/world-data/build.mjs` after changing entries or stat blocks; people, kinship and creature uses read by hand are in `tools/world-data/houses-people.mjs` and `bestiary-uses.mjs`. Procedural table rows are in `tables-procedural.mjs`. Checks: `houses-check`, `bestiary-check`, `places-check`, `economy-check`, `tables-check` in `tests/`. |
| `e/`, `es/`, `tools/share-pages.mjs` | Share pages, one per entry and language, for link previews. **After adding or renaming entries, or changing a title, summary or illustration, run `node tools/share-pages.mjs`** (the data check fails until you do). |
| `tests/` | `data-check.mjs` (EN/ES parity, links, images), `search-check.mjs`, `relations-check.mjs`, `world-data-check.mjs`, `trade-check.mjs`, `houses-check.mjs`, `bestiary-check.mjs`, `places-check.mjs`, `economy-check.mjs`, `tables-check.mjs`, `ledger-check.mjs` (shared campaign ledger, client side): run them all before pushing data changes |
| `pack2.js`, `pack3.js` | Spanish, glossary, tours, calendar, music, reading list and more. `entries_es.json` is loaded only in Spanish (or by `Pack2.loadSpanishNames()` when an English search needs it): in English, `Pack2.data.entries_es` starts empty. |
| `welcome.js` | Landing screen |
| `secrets.js` | Game Master secrets wall and counter |
| `adventurers.js` / `adventurers.json`, `trade-catalog.js` | Adventurers tools and the trade catalogue |
| `library.js` / `library.json` | Library of longer works |
| `frontier-map.js`, `campaigns.js`, `character-book.js`, `folk-directory.js`, `statblocks.js` | Feature modules |
| `assets/` | Illustrations by topic (`scenes/`, `folk/`, `creatures/`, `peoples/`, `powers/`…) and fonts |

## Test before you push

At 1280×800 and 390×844, in English and Spanish: the landing screen, a few entries (`#entry/kalvatar`, `#entry/goldwind`), search, and every feature you touched. No console errors, no missing images, no horizontal scroll on mobile.
