# ROADMAP.md: what's next for the Living Atlas

Claim a task before starting it (owner and **In progress**), commit and push. Kafeii approves anything that touches canon; Nova leads anything visual.

Status: **Proposed**, **Approved**, **In progress**, **Done**.

## Data and engine (Flare)

| # | Task | Status | Notes |
| --- | --- | --- | --- |
| 1 | **Auto-linker audit**: the seven shared names and aliases (`CANON.md`), links inside headings and facts, first-mention-only rules | Proposed | Needs Kafeii's call on which entry each shared name should open. |
| 2 | **Search and filters**: ranking, aliases, Spanish accents, category and region filters | **Done** (on `main`, PR #4) | `search.js`: typos (one letter off finds the entry 98–100% of the time, was 0.2%), names in the other language, compound names ("catkin", "half orcs"), best match first in the index. Category and region filters were already there. |
| 3 | **Relations structure**: characters, houses, factions and places, built only from existing `related` links and entry text | **Done** (on `main`, PR #6) | `relations.js` (`AtlasRelations`): related lists, 482 fact links with their labels ("Allies", "Seat", "Held by"…), 265 region links, and text mentions with the auto-linker's rules. `of()`, `path()`, `around()` for Nova's view (#13). |
| 4 | **Timeline infrastructure** from `timeline.json` and dated entries | Proposed | No invented dates. |
| 5 | **Map data structure**: markers, layers, regions | Proposed | Coordinates only from Kafeii's map. |
| 6 | **Preferences and reading lists**: one storage layer, export and import | Proposed | |
| 7 | **Load less on first visit** | **Done** (on `main`, PR #5) | English visit: 1.63 MB compressed instead of 2.74 MB (8.7 MB raw → 5.4 MB). `entries_es.json` only in Spanish, or when an English search needs the Spanish names; `adventurers.json` waits until the page is idle; the secrets wall reuses the loaded entries. Next candidate: in Spanish, most of `entries.json` is unused. |
| 8 | **Adventurers Trade**: regional currencies, filters, price consistency | Proposed | |
| 9 | **Layout shift on entry pages** (CLS 0.104 on desktop, target 0.1) | Proposed | Measured again after the editorial pass: 0.10 to 0.11 in both themes and languages. |

## Look and exploration (Nova)

| # | Task | Status |
| --- | --- | --- |
| 10 | Interactive map, connected to entries | **In progress — regional inspector done in main; layers pending** |
| 11 | Entry previews on hover and tap | **Initial implementation in main — Nova** (hover on article links, preview buttons on connections and map; browser tests pending) |
| 12 | Editorial redesign of articles | **Done** — Nova (on `main`, PR #3) |
| 13 | Relations view, interactive timeline, heraldry gallery, bestiary cards | **In progress — relations view in main; browser tests pending** |

## Decisions for Kafeii

- Game Master secrets inside the public data (`CANON.md`, open questions).
- Which entry each of the seven shared names should link to.
- Munitorum's canonical home is now Dominatus, by Kafeii's instruction. Keep this old copy as a fallback until the migration is verified; do not develop it here.
