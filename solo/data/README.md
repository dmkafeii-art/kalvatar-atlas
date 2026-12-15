# Public lore projection for Tales of the Isles

The solo game never reads `entries.json` or any other Atlas file directly. `build.mjs` copies an explicit allowlist of public fields into one projection, and the engine, the narrator and the player interface read only that.

```
node solo/data/build.mjs          # writes, under .solo-build/ (not in Git):
                                  #   lore.public.json   the full projection (tests and tools)
                                  #   lore.index.json    the light index bundled into the Worker
                                  #   passages/<worldVersion>/<id>.json   each entry's public section text
                                  # and solo/data/catalog.public.json (committed, small)
node solo/data/build.mjs --check  # fails if the committed catalog is out of date
node solo/server/prepare-site.mjs # also packages the client and the private passages for the Worker
node solo/tests/server-lore-check.mjs
```

The index and the passages hold the same public data as the full projection, split so the Worker stays small (`buildRuntime` in `build.mjs`; `server-runtime-check.mjs` proves retrieval is identical). The passages are served from the Worker's static assets under `/_lore/`, which the Worker refuses to outside requests.

Rebuild after any change to entries, rumours, the calendar, `adventurers.json`, `frontier-map.js` or `data/*.json`.

## What goes in, what never does

**Sources** (`SOURCES` in `build.mjs`, nothing else is opened): `entries.json`, `entries_es.json`, `rumors*.json`, `calendar*.json`, `adventurers.json`, `frontier-map.js` (district names of chart sites), `data/places.json`, `data/economy.json`, `data/bestiary.json`, `data/houses.json`, `data/adventure-tables.json`, `audits/visual-art-inventory.json` (review codes of published art).

**Allowlisted entry fields:** id, category, region, title, subtitle, summary, aliases, related, facts, sections (title, paragraphs, list, table), illustration and gallery (src, thumb, full, width, height, alt, caption).

**Never included, and no sign left behind:**

- every section with a `secret` field or a "Game Master…" title in either language: the section is dropped, with no placeholder, count, flag or title;
- `dossier`, `epigraph`, translation status and every other field not on the list;
- campaign files (`data/table-of-twelve-public.json`, `campaign-*.mjs`), `server/`, private storage.

`server-lore-check.mjs` decodes every GM secret in memory and fails if any run of eight words from one reaches the projection, the catalog or (in `server-narrator-check.mjs`) any narrator prompt, unless that run is also public text. It also checks the exact key set of every entry, that public sections are kept one for one, and that nothing private appears anywhere in the JSON.

## Shape of `lore.public.json`

| Key | What |
| --- | --- |
| `schema`, `worldVersion`, `sources` | `kalvatar-solo-lore/1`; a hash of the source files; each file's SHA-256. A save records the `worldVersion` it started on. |
| `entries[]` | `{ id, category, region, title{en,es}, subtitle, summary, aliases{en[],es[]}, related[], facts[{label,value,ref}], sections[{ref,title,text,table?}], images[{…, review}] }`. `ref` points into the Atlas (`goldwind#/sections/3`). Spanish glosses `[[es|en]]` keep the Spanish. |
| `rumors[]` | Every Atlas rumour, `status: 'rumor'`, never merged into facts |
| `places[]` | From `data/places.json`, with chart `sites[{id, kind, name, label}]` |
| `travel` | Passage legs and stops, fares by mode (`bitsPerDay`, `timeFactor`), stated routes with status, rules (Graveday, convoys), hazards, `iceFactor` |
| `economy` | Coins, the Price List with stable item ids (`pl-<section>-<row>`) and prices in Bits, pay mentions |
| `peoples`, `homelands`, `demographics` | Peoples (30 playable), homelands, the folk weights by region |
| `occupations` | The Downtime work table (pay and savings) |
| `factions`, `religions`, `npcs`, `creatures` | Public summaries; house members from `houses.json` |
| `encounterTables` | Regional hooks, rumours, roads, sea, travel; procedural rows are `status: 'suggestion'` |
| `calendar` | Months, Still Days, the Cycle, feasts, the site rule for "today", the bells-and-watches facts |
| `starts[]` | Every published port as a start (status `alpha`, `prototype` or `candidate`), and Castia as `blocked` |

`catalog.public.json` is the small slice a character creator needs (starts, peoples, homelands, faiths, factions, occupations, coins, calendar), so the static prototype can read it from GitHub Pages without the server.

## Starts and Castia (verified 14 December 2026)

- **28 starts** are published ports with entries: Goldwind is `alpha` (the complete path), Duskmire Haven, Slatemouth (`ironport`) and Kaskan are `prototype` (Nova's slice), the rest `candidate`. Three are hidden harbors (Black Harbor, Hollowkey, Serpent's Coil).
- **Castia has no Atlas entry.** The Atlas names it only inside other entries: the Free Cities' port city and great embarkation of the Exodus (`exodus-and-the-landing#/sections/1/paragraphs/0`), "a fortnight up the Crown Route to Castia" (`long-war#/facts/7`), and the Crown Route from Bastion and Ironfort, a fortnight north against the Crown Current and a week home (`bastion#/sections/2/paragraphs/0`). There are no named settlements on its coast facing Kalvatar, no coordinates and no art. The start is listed as `blocked` with those sources; it opens when Kafeii publishes the place.

## Statuses are build metadata

`alpha`, `prototype`, `candidate` and `blocked` describe the game's readiness, not the world. Nothing in this folder is canon.
