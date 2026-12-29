# ROADMAP.md: what's next for the Living Atlas

- **Done (source) — Nova (29 Dec):** owner-approved Albion Tempest portrait replacement and four new gallery illustrations, including the final hair correction. Prior portrait archived; existing Library covers preserved.

- **Done (source) — Nova (29 Dec):** all seven owner-approved missing Library story covers, including the final Hyacinth/Reinhardt and Albion revisions; six prior covers retained.

- **Done — Nova (27 Dec)** Realistic portraits and gallery scenes for Didi, Merit and Nell.

- **Done — Nova (27 Dec)** Three photorealistic tavern portraits.

- **Done — Nova (27 Dec)** Approved tavern scene for Didi, Merit and Nell.

- **Done — Nova (27 Dec)** Didi and Merit portraits and shared dock scene with Nell.

- **Implemented — Nova (22 Dec, owner-approved):** approved-only local places/people directory in city articles. Branch `nova/atlas-local-discoveries`; CI/deploy pending.

- **Done (source) — Nova (21 Dec):** owner-approved canonical Araye Moss portrait: young-appearing fae with star-black skin, platinum-white hair, cross-legged levitation and independent shadow. EN/ES entry, responsive art, and share previews updated; CI and live verification pending.

- **Done (source) — Nova (21 Dec):** owner-requested Campaigns custom-domain cutover. Static Atlas, portal and README use `campaigns.kalvatar.com`; hosted packaging keeps same-origin nav. DNS/TLS active and anonymous hall verified. Seven route assertions and fixture package check passed. Pages deployment and owner sign-in verification pending.

- **Implemented in review branch — Nova (20 Dec):** owner-approved Origins UX/UI refinement: illustrated responsive choices, compact catalog navigation, accessible progress, sticky action bar, and redesigned review sheet. Branch `nova/atlas-origins-ux`.

- **Implemented in review branch — Nova (20 Dec):** owner-approved Story Origins quiz, race and life choices, editable bilingual character summary, deterministic balanced training and no paid AI. Branch `nova/atlas-origins-quiz`.

- **Done (source) — Nova:** recalibrated Ranking points while preserving all Thirty positions; updated EN/ES rules, example, ordered totals and regression check. Public-data integrity review and cache updates; live CI/deployment pending.

- **Done (source) — Nova:** Nell Brackwater's approved portrait and bilingual public character entry, with responsive assets and share pages. Full CI and deployment validation pending.

- **Implemented (branch) — Nova:** dedicated bilingual portal Campaigns section, existing public journal / member hall and invitation entry points, 90 static checks passed. `campaigns.kalvatar.com` requested on the existing host; DNS/TLS and signed-in permission validation pending before link cutover. No private campaign data or storage changes.

- **Implemented in review branch — Nova:** bilingual public Dante Hunter profile. No private campaign details; no inferred affiliations, dates or location beyond owner-provided public facts.

- **Implemented and preview live — Nova:** official Kalvatar portal at `https://atlas.kalvatar.com/portal/`, EN/ES, three destination URLs, original approved artwork and opt-in soundtrack. Standalone build, static checks, desktop browser QA and playback controls passed. Apex Cloudflare Pages attachment and mobile browser QA pending.

- **Done (source) — Nova:** bilingual public RPG links now use owner-verified `https://play.kalvatar.com/`; offline mode and invitation gating unchanged. Pages/browser validation pending.

- **Implemented (branch) — Nova:** The Sacred Orders: 49 bilingual records, 551 source checks passed; browser/deployment pending.

- **Implemented (branch) — Nova:** sacred identities for 8 pantheons (vector marks, palettes, clothing, materials, architecture, recognition), 13 triad symbol concepts and individual canonical symbols. Source checks passed; visual browser QA pending.

- **Implemented (branch) — Nova:** divine covenants and religious catalogue, 8 pantheons, 13 triads, 1 seasonal circle, 55 counterpart pairs covering all 81 individual powers; proposed affiliations explicitly labeled. Source checks passed; browser and hosted RPG integration pending.

- **Implemented (branch) — Nova:** regional religious presence filters for Gods & Powers; 34 documented entries, unknowns kept explicit, EN/ES and regression assertions passed; browser/deployment pending.

- **Implemented on main — Nova:** bilingual hosted RPG banner, standalone offline fallback and landing page; source checks passed, Pages/browser and Worker verification pending.

- **Implemented — Nova:** Alpha 01.5 bilingual local RPG and pre-action dice disclosure; 86 regression checks passed; live browser QA pending.

Claim a task before starting it (owner and **In progress**), commit and push. Kafeii approves anything that touches canon; Nova leads anything visual.

Status: **Proposed**, **Approved**, **In progress**, **Done**.

## Active art task (Nova)
- **Done (branch) — Nova:** Nell Brackwater: three owner-approved new gallery illustrations, retaining her official portrait and Flare’s revised entry.
- **Done (branch) — Nova:** Seraphine Vasseur: curated owner-approved official portrait and three distinct gallery illustrations; repetitive variants kept as unlisted source assets.

- **Done (branch)** — Sir Lachlan approved library cover with portrait framing; browser and deployment QA pending.

- **Done (branch)** — Emma Lindholm: added approved balcony illustration, keeping the primary portrait and fountain scene. Browser and deployment QA pending.

- **Done (branch)** — Emma Lindholm: added Kafeii-approved songbird garden illustration to her existing gallery, EN/ES; retained her portrait. Browser and deployment QA pending.

## Data and engine (Flare)

| # | Task | Status | Notes |
| --- | --- | --- | --- |
| 1 | **Auto-linker audit**: the seven shared names and aliases (`CANON.md`), links inside headings and facts, first-mention-only rules | **Done** except the shared names | A name now links once per section (repeat links fell from 40% to 29% of all links; what remains is one link per section). The seven shared names still wait for Kafeii. |
| 2 | **Search and filters**: ranking, aliases, Spanish accents, category and region filters | **Done** (on `main`, PR #4) | `search.js`: typos (one letter off finds the entry 98–100% of the time, was 0.2%), names in the other language, compound names ("catkin", "half orcs"), best match first in the index. Category and region filters were already there. |
| 3 | **Relations structure**: characters, houses, factions and places, built only from existing `related` links and entry text | **Done** (on `main`, PR #6) | `relations.js` (`AtlasRelations`): related lists, 482 fact links with their labels ("Allies", "Seat", "Held by"…), 265 region links, and text mentions with the auto-linker's rules. `of()`, `path()`, `around()` for Nova's view (#13). |
| 4 | **Timeline infrastructure** from `timeline.json` and dated entries | **Done** | `world-data.js` → `AtlasTimeline`: the 8 timeline events plus 64 facts with an EC year, oldest first, approximate years and years still to come marked. No date added. |
| 5 | **Map data structure**: markers, layers, regions | **Done** | `world-data.js` → `AtlasMap`: world-map regions, the Frontier and Goldwind charts with their sites, and `whereIs(id)`. Only the coordinates already in `app.js` and `frontier-map.js`. |
| 6 | **Preferences and reading lists**: one storage layer, export and import | **Done** | `backup.js`: "Save a copy" and "Restore a copy" on the reading list page, covering every `kalvatar-…` key (reading list, notes, characters, library, theme, language, tools). |
| 7 | **Load less on first visit** | **Done** (on `main`, PR #5) | English visit: 1.63 MB compressed instead of 2.74 MB (8.7 MB raw → 5.4 MB). `entries_es.json` only in Spanish, or when an English search needs the Spanish names; `adventurers.json` waits until the page is idle; the secrets wall reuses the loaded entries. Next candidate: in Spanish, most of `entries.json` is unused. |
| 8 | **Adventurers Trade**: regional currencies, filters, price consistency | Checks **done** | `node tests/trade-check.mjs`: 254 goods, names in both languages, sources, four regional prices, ranges. No problem found. |
| 9 | **Layout shift on entry pages** (CLS 0.104 on desktop, target 0.1) | **Done** | 0.003 to 0.009 now: the loading screen keeps the page tall, so the footer no longer jumps. |

| 14 | **Offline reading** | **Done** | `sw.js` + `offline.js`: pages, data and pictures already opened work without signal; online, everything still comes from the network first. |
| 16 | **Share pages**: a link to an entry shows its own title, summary and picture in WhatsApp and other apps | **Done** | `e/<id>` and `es/<id>` (1,260 small pages) made by `node tools/share-pages.mjs`; the article's link button shares them (system share menu on phones). `tests/data-check.mjs` fails while they are out of date. |
| 18 | **World data expansion, P1: noble houses** (members, kinship, seats, allies, rivals, heraldry, bannermen; confirmed vs rumour vs unknown; EN/ES) | **Done (data) — Flare** | `data/houses.json`: 21 houses, 92 people, 26 kinship lines, 32 unnamed kin, 7 ties, 95 bannermen, 124 rumours, every value with its source. `node tests/houses-check.mjs`. Open questions in `data/REVIEW.md`. | Identity disambiguation: **Implemented — Nova; regression checks passed**.
| 19 | **World data expansion, P2: bestiary** (habitats, size, type, regions, keeping, uses, materials; gaps and inconsistencies apart) | **Done (data) — Flare** | `data/bestiary.json`: 85 creatures, 84 parsed stat blocks (all pass the arithmetic check), habitats and regions, keeping, 11 mounts, 14 draught beasts, 13 with products, prices; 70 gaps and 2 inconsistencies apart. `node tests/bestiary-check.mjs`. |
| 20 | World data expansion, P3–P5: cartography inventory, regional adventurer tables, economy audit | **Done (data) — Flare** | `data/places.json` (places, existing coordinates, sea network, routes, hazards, map needs), `data/economy.json` (coins, Price List, 740 amounts, pay, fees, catalogue coverage, checks), `data/adventure-tables.json` (1,850 Atlas rows and 53 procedural rows by region). Checks: `places-check`, `economy-check`, `tables-check`. Questions in `data/REVIEW.md`. |
| 21 | **Shared campaign ledger: offline safety, review and server plan** | **Review done — Flare; deployment and signed-in tests with Nova** | `sw.js` never keeps signed-in data; `tests/ledger-check.mjs`; findings, test plan and API plan in `CAMPAIGN-LEDGER.md`. |
| 22 | **Old entries audit**: rewrite the entries imported from the Library (one Overview, label lines, no facts) from what the Atlas already says, EN/ES | **In progress — Flare** | Batch 1, the Hunters (crews, Sigil, Trials, iron, Citadel, lodge hound, Hunters, Eliol): PR `flare/atlas-entry-audit`. Next batches and questions for Kafeii in `audits/OLD-ENTRIES-AUDIT-2026-12-18.md`. |
| 23 | **Krysta appraiser** in Adventurers (Crafting & downtime): price a stone from its size, craft, purity, color, maker and papers, from the Atlas prices and the color rules | **Done — Flare** | `adventurers-krysta.js`, `#adventurers/krysta`, check `tests/krysta-check.mjs`. Kafeii asked for it, 20 Dec |
| 24 | **NPC personality pass**: a public "Personality" section (temperament, voice, habits, what wins or loses their respect) plus the inner side behind the secrets wall | **In progress — Flare** | Done: Albion, the Ranking Hunters with entries (Lactinius, Titania, Khaz'Aimar, Johann Faust, Bramgard, Avalan Grant, Cassius, Emma) and the Council (Halsof, Horace, Alina Fafner, Thessaly), approved by Kafeii 20 Dec. Next: the 16 captains |

## Look and exploration (Nova)

- **Done (Nova)** — Emma Lindholm: approved cover portrait, responsive WebP assets and bilingual share previews; browser QA pending.

- **Phase 1 done (Nova)** — Visual/art inventory of 683 entries, six direct Folk reviews, 30 missing Folk covers and dynamic share-page issue; see `audits/VISUAL-ART-AUDIT-2026-12-13.md`. Further visual QA and share-page repair remain open.

- **Done (Nova, published by Flare)** — Possum: approved portrait and appearance added to the existing bilingual entry.

- **Done (Nova, documentation)** — Cinematic illustration skill: canon-first art direction, optical and anatomical checks, responsive publication standards; see `skills/kalvatar-cinematic-art/SKILL.md`.

- **Done (Nova)** — Published Hyacinth’s three scenes and illustrated the garden chapter of A Midsummer Gala.

- **Done (Nova)** — Published Kafeii’s official butterfly portrait as Hyacinth Alastor’s sole illustration.

| # | Task | Status |
| --- | --- | --- |
| 10 | Interactive map, connected to entries | **Implemented in main — regional inspector, chart layers and locator; browser checks pending** |
| 11 | Entry previews on hover and tap | **Initial implementation in main — Nova** (hover on article links, preview buttons on connections and map; browser tests pending) |
| 12 | Editorial redesign of articles | **Done** — Nova (on `main`, PR #3) |
| 13 | Relations view, interactive timeline, heraldry gallery, bestiary cards | **Diagram, chain finder, chronology and illustrated catalogue implemented in main — browser checks pending for diagram; dedicated heraldry gallery pending** |
| 15 | Recover existing house art and expose it in the catalogue | **Done: ten banners on main.** Nine noble houses (Alastor, Vanris, Varselis, Vol Kaern, Faust, Blackstrand, Pelagar, Holst, Kaldmark) and House Ostrel, whose entry was written for it at Kafeii's request. |

| 17 | Original regional soundtrack | **Done: four tracks live (world and Heartland). Other regions use the world playlist until they get their own tracks.** Nova (engine, design), Flare (audio, checks) |

| 22 | Family trees, creature size comparison, mount and companion finder, and political atlas | **Implemented — Nova** (browser checks passed) |

| 23 | Expeditions: regional itinerary and table handout | **Implemented — Nova** |

| 24 | Soundtrack playlist, playback controls and opt-in regional suggestions | **Implemented — Nova** |

| 25 | Merchant simulator powered by the Atlas economy audit and trade catalogue | **Implemented — Nova** |

| 26 | Chart layers for documented passages and hazards | **Implemented — Nova** |

| 27 | Campaigns entry below Adventurers in the public Atlas navigation | **Done — Nova** |

| 28 | Campaigns and Google sign-in in the shared GitHub repository | **Source and tests ready — Nova** | The standalone server uses the current Atlas. Production deployment and campaign data migration are pending. |

| 29 | Prepare the independent Campaigns release and verify the deployment configuration | **Done — Nova** | Production config and domain cutover supported. See `server/README.md`. |

| 30 | Preview the campaign journal for players and public readers from the DM room | **Implemented — Nova** | Journal audience views and a recap preview before publication. |

| 31 | Mobile invitations and account handoff | **Implemented — Nova** | Copy and share, sign-in return, expired and used invitations. |
| 32 | Faction standing on campaign character and company sheets | **Implemented — Nova** | DM-recorded changes and shared history. |

| 33 | The Eight Doors in Adventurers | **Implemented — Nova** | Bilingual rolls for all eight doors, with Atlas references and selective Expedition handouts. |

| 34 | Rehearse the private Campaigns migration | **Rehearsed locally — Nova** | Wrangler D1 and R2 restore and privacy checks passed. Production export and cutover are pending. |

## Campaigns, round two (Kafeii approved all of it, 11 December)

| # | Task | Owner | Status | Notes |
| --- | --- | --- | --- | --- |
| 35 | Auto-linker stoplist: no more "sword", "veil", "sigil", "below", "lights" (EN) or "cariño", "los nueve", "la guerra", "cambiado", "El Hierro" (ES) turning into entries | Flare | **Done — Flare** | Atlas-wide, `app.js` |
| 36 | Spoiler guard: a DM-only list of forbidden words per campaign; publishing text that contains one asks first | Flare | **Done — Flare** | Server check on publish, list in Settings |
| 37 | Who can read: each campaign chooses "the table only" or "public" for its adventure and journal | Flare | **Done — Flare** | `/api/public-campaigns` lists only public campaigns |
| 38 | Flare key: a revocable, draft-only key per campaign, so Flare can write drafts and DM notes without Kafeii's browser | Flare | **Done — Flare** | Never publishes; Kafeii publishes |
| 39 | Clue status: open, solved or dropped | Flare (data), Nova (look) | **Done — Flare** | |
| 40 | Adventure in both languages: an optional Spanish version inside the same adventure | Flare (data), Nova (look) | **Done — Flare** | Readers see their language |
| 41 | "Last time": a short read-aloud recap of the latest session, with a copy button for WhatsApp | Flare (data), Nova (look) | **Done — Flare** | |
| 42 | Campaign calendar and moons: the table's in-game day on the Atlas calendar, with Valtaire and Ciel | Flare (data), Nova (look) | **Done — Flare** | |
| 43 | Redeploy the live Campaigns host from GitHub `main` | Nova | **Done** | Site version 107 serves 657 entries. Migration 0010 and the new Campaigns tools are live. |
| 44 | Party map: where each table has been, on the Atlas map | Nova | **Proposed** | |
| 45 | Portraits on NPC cards | Nova (images and look), Flare (prompts) | **Done in GitHub — Nova** | Sixteen Storm Atlas covers, six gallery illustrations and portrait support in Campaigns. |
| 46 | Private campaign pages: table-only NPC and place pages that never reach the public Atlas | Nova (look), Flare (server) | **Proposed** | |
| 47 | Whole-dungeon generator and private campaign session tabs | Nova | **Implemented** | Full delves and copyable routes in the Atlas. Private plans and Markdown import are ready in the standalone Campaigns Worker. |
| 48 | Hellion Veyr and Evelyne Vaelmont: Kalvatar integration, Sevenfold Custody and Library tale | Nova | **Done — Nova** | Bilingual folk entries, four share pages and the Library tale *Seventy-Three Anchors* are ready on `nova/hellion-vaelmont`. |

| 18 | Twist collection | **Implemented in main — persistent 20 singles and 5 bulks, manual registration; browser QA pending** |

## Decisions for Kafeii

- Game Master secrets inside the public data (`CANON.md`, open questions).
- Which entry each of the seven shared names should link to.
- Munitorum's canonical home is now Dominatus, by Kafeii's instruction. Keep this old copy as a fallback until the migration is verified; do not develop it here.
- **Implemented — Nova**: Tales of the Isles public sidebar teaser beneath search, bilingual, using existing Atlas art; standalone preview page, no private alpha access or game code. 14 static checks passed; full browser/deployment QA pending.

- **Implemented — Nova**: standalone Spanish RPG playtest published as `tales-playtest.html`, direct bilingual Atlas sidebar CTA and landing download. 13 source checks passed; live Pages verification pending. No server, paid API or private alpha publication.

- **Implemented — Nova**: narrative playtest 01.1, expanded opening, six district arrival/observation scenes with quest/companion context, fuller dialogue, success/failure, voyage, collapsible journal. 1,191 simulated before/after action comparisons preserve mechanics. Browser/deployment QA pending.

- **Implemented — Nova**: Alpha 01.2 Stories of the Ports: three optional encounters, 24 new action identifiers, local reputation, companions, economy, two-way passage, v1 save migration. 27 client simulation checks passed; real browser/deployment QA pending.

- **Implemented — Nova**: Alpha 01.3 The Adventurer: two encounters, nonlethal practice, negotiation/retreat, companion assistance, three defeat modes, milestone XP and five talents, equipment and oilskin protection. 30 persistent regression assertions plus DOM validation; production browser QA pending.

- **Implemented — Nova**: Alpha 01.4 Faces of Goldwind: Eryndor, optional folio quest, branching personal dialogue, four relationship measures, companion-specific solutions, two-person banter and companion profile UI. 55 regression assertions pass in JS isolate; production browser verification pending.

- **Implemented — Nova**: Alpha 01.5.1 two-tap choice confirmation with gold pulse, cancel/switch, automatic scroll to page top, EN/ES and reduced motion. 100 simulated client regression assertions passed; live browser QA pending.

- **Implemented — Nova**: Alpha 01.5.2 contextual movement encounters; seven initial events plus basket spill follow-up, day/night/terrain filters, cooldown, no repeats per timeline, skill/equipment options, saved pending encounter. 128 simulated regression assertions passed; browser QA pending.

- **Implemented — Nova**: Alpha 01.6 A Living World (first daily-life pass): randomized starting possessions, sex selection, two-tap discard, food/rest status, rations, everyday actions, elapsed time and calendar. 156 simulated regression assertions pass; browser QA pending.

- **Implemented — Nova (owner approval, 19 Dec):** test-merged Flare's Hunter-cluster audit (#100), synchronized the Iron price and bell counts in Anchors, Spanish contract Board terminology, rebuilt derived world data; full CI and publication pending.

- **Implemented — Nova (20 Dec):** Living Origins, 39 extra bilingual choices and potential personal connections in dossier/export. 3,840 bilingual paths tested locally; CI/live pending.

- **Done — Flare (29 Dec):** Library tale *A Beautiful Day!* (EN/ES), from the April 2023 Discord scene. Cover art open for Nova.

- **Done — Flare (29 Dec):** entries `urgo` and `kirith` (EN/ES), with prompts in `ART-BRIEFS.md`. Portraits open for Nova.

- **Done — Flare (29 Dec):** Library tale *Where the Magic Happens* (EN/ES). Cover art open for Nova.

- **Done — Flare (29 Dec):** Library tale *Echoes* and entry `crystalmaw` (EN/ES). Art open for Nova.

- **Done — Flare (29 Dec):** Library tale *The Invitation* (EN/ES). Cover art open for Nova.
