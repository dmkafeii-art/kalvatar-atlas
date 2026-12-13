# World data

Structured data about Kalvatar, built from the published Atlas so that views, tools and checks can read it without parsing prose. Flare keeps these files; Nova's views read them.

| File | What | Built from |
| --- | --- | --- |
| `houses.json` | The noble houses (and the Wingate family): facts, people, kinship, ties, bannermen, rumours, unknowns | `entries.json`, `entries_es.json`, `rumors.json`, `rumors_es.json`, and `tools/world-data/houses-people.mjs` (people and kinship read by hand) |
| `bestiary.json` | The creatures: habitats, regions, stat blocks, keeping, riding, draught work, products, prices, rumours, gaps and inconsistencies | `entries.json`, `entries_es.json`, `statblocks.json`, `trade-catalog.js`, and `tools/world-data/bestiary-uses.mjs` (uses read by hand) |
| `places.json` | Cartography inventory: places, the chart positions that already exist, the sea network, other routes and travel rules, hazards, map needs, checks | entries, `frontier-map.js` (charts), `app.js` (world-map regions), `adventurers.json` (passage tool) |
| `economy.json` | Economy audit: coins, the Price List, every coin amount in the entries, pay, fees and tolls, trade catalogue coverage and estimates, checks | entries (facts, text and tables), `adventurers.json`, `trade-catalog.js`, `tools/world-data/coins.mjs` (reads amounts in Bits) |
| `adventure-tables.json` | Regional tables for play: Atlas hooks, rumours and travel notes by region, plus procedural suggestions marked as not canon | entries, `rumors.json`, `adventurers.json`, and `tools/world-data/tables-procedural.mjs` (suggestions written by hand) |
| `REVIEW.md` | What the Atlas does not say, and questions only Kafeii can answer | |

## Rules

- **Nothing is invented.** A value is copied from the Atlas with its source, or it is listed as unknown or as a gap. Nothing is inferred from a shared surname: people listed together are only "family" until a sentence says how they are related.
- **Every value has its source.** A source is a pointer into the entries: `house-faust#/sections/7/paragraphs/5`, `house-faust#/facts/5`, or a whole section `house-faust#/sections/8`. The same pointer works in `entries.json` and `entries_es.json`, so a view can show the passage in the reader's language. Stat block sources are `statblocks.json#<id>/<n>`; Atlas rumours are `rumors.json#<rumor-id>`.
- **English and Spanish together.** Text is `{ "en": …, "es": … }`, taken from the two published versions. Labels for codes (roles, kinship, sizes, gaps…) are in each file's `vocab` as `[English, Spanish]`. Stat blocks stay in English only, as the Atlas publishes them.
- **No Game Master material.** The builders never read a `secret` field or a "Game Master's secrets" section, and the checks compare the data with every secret passage.
- **Status.** `confirmed` means the Atlas states it; `rumor` means it comes from a Rumors section or the rumour list; unknown things are listed in `unknown` (houses) or `audit.gaps` (bestiary).

## Rebuild and check

After changing entries, stat blocks or the hand-read files:

```
node tools/world-data/build.mjs
node tests/houses-check.mjs
node tests/bestiary-check.mjs
node tests/places-check.mjs
node tests/economy-check.mjs
node tests/tables-check.mjs
```

The checks fail when a file is out of date, when a source does not exist in both languages, when a person is not named in the passages they cite, when a kinship line has no passage naming both people, when a use or product is not written in its source in both languages, or when any run of eight words matches a Game Master secret that is not also public.

## houses.json

```
{ schema, about, vocab, houses: [House], audit: [ { house, kind, note, refs } ] }
```

**House**

| Field | |
| --- | --- |
| `id`, `name {en,es}`, `type` | Entry id; `type` is `noble` (the Twenty), `minor` (a minor house whose Rank fact starts "minor house", such as Aldermere) or `family` (Wingate) |
| `region {en,es,id}` | The entry's region and its region entry |
| `rankGroup {group, ref}` | `five`, `highlords`, `marchlords` or `warden`, from The Noble Houses overview |
| `facts.<key>` | `{ label {en,es}, value {en,es}, ref }` for `knownAs`, `rank`, `region`, `sigil`, `motto`, `head`, `heir`, `heirPresumptive`, `seat`, `holding`, `dominion`, `trades`, `income`, `bannermen`, `household`, `fullMuster`, `warships`, `merchantHulls`, `frontLevy`, `allies`, `rivals`, `bloodline`, `houseGod`, `notableKin`, `formerlyStyled`, `rulerOfTheCentury`, `office`, `familyMemory`. `allies` and `rivals` add `houses` and `entries` named in them; `seat`, `holding` and `dominion` add `places`. |
| `otherFacts` | Facts with other labels (mostly Wingate) |
| `heir.status` | `named`, `not-named` (the Atlas says so), `heir-presumptive`, `implied` (with `member`: a reading Kafeii approved, see `REVIEW.md`), or `unknown` |
| `holdings` | Refs of the seat, holding and dominion facts |
| `heldBy` | Places whose own facts say the house holds them |
| `members` | People (below) |
| `kinship` | `{ a, rel, b, status, refs }`: `a` is `rel` of `b` (`parent`, `sibling`, `spouse`, `cousin`, `aunt-uncle`, `grandparent`, `adoptive-parent`, `adoptive-sibling`). `status` is `confirmed`, `rumor` or `implied` (the text points to it without saying it; Kafeii approved the reading). Show `implied` apart from `confirmed`. |
| `unnamedKin` | Kin the Atlas counts but does not name: `{ of, kin, count, named?, family?, familyHouse?, deceased?, status, ref }` (Gavriel's three sons, Lord Castor's two children…) |
| `ties` | Documented marriage or kinship with another house, family or person: `{ house | name | entry, kind, status, ref, note? }` |
| `bannermen` | `{ name {en,es}, kind: house|other, rank {en,es}, text {en,es}, ref }` from the Bannermen section |
| `rumors` | `{ text {en,es}, teller {en,es}, status: rumor, ref }` from the Rumors section and `rumors.json` |
| `friendsAndRivals` | Ref of the whole Friends and rivals section |
| `unknown` | Expected fields the Atlas does not give for this house |

**Person** (`members`)

| Field | |
| --- | --- |
| `id`, `key` | `house-alastor/xanthea` |
| `name {en,es}`, `fullName? {en,es}`, `also?`, `title? {en,es}` | As written in the Atlas (Spanish surnames follow the Spanish house name: Imara Paramogrís) |
| `entry` | Their own Atlas entry, if any |
| `roles` | Codes in `vocab.roles`: `head`, `heir`, `heir-presumptive`, `next-of-blood`, `family`, `kin`, `cousin-of-house`, `married-in`, `household`, `struck`, `adopted`, `founder`, `historical`, `external` |
| `implied?` | Roles in `roles` that the text points to without stating (Greymoor's `heir`); Kafeii approved the reading, see `REVIEW.md` |
| `deceased?`, `status`, `refs` | |
| `text? {en,es}` | The passage that introduces them, when it is about them alone |
| `note?` | For editors (e.g. "Not Lucan Alastor") |

## bestiary.json

```
{ schema, about, vocab, creatures: [Creature], audit: { gaps: [ { creature, gap } ], inconsistencies: [ { creature | block, kind, note, ref? } ] } }
```

**Creature**

| Field | |
| --- | --- |
| `id`, `name {en,es}`, `region {en,es,id}` | |
| `kind` | `{ label {en,es}, ref }` from the Kind fact (Companion, Working beast…) or null |
| `facts.<English label>` | Every other fact, `{ label, value, ref }` |
| `habitat` | `{ facts, places, regions }`: the Found in and Home facts, the place entries they name, and the regions of those places and of the entry |
| `sizes`, `types`, `cr` | Summaries of the stat blocks |
| `statBlocks` | Parsed 2024 blocks: `name`, `size`, `type`, `alignment`, `ac`, `initiative`, `hp {average, formula}`, `speed {walk, swim, fly, climb, burrow, raw}`, `cr {label, value, xp, pb}`, `abilities`, `skills`, `senses`, `languages`, immunities, `traits` (names by heading), `notes` (English), `source` |
| `sections` | Whole text of `keeping` (Can an adventurer keep one?), `trust` (Earning its trust), `gift` (Its gift) and `work` (The work), `{ title {en,es}, text {en,es}, ref }` |
| `mount`, `draught` | Refs where the Atlas says it is ridden, or carries and pulls for people |
| `products` | `{ material, refs }`: what people take from it or raise it for (labels in `vocab.materials`) |
| `tradeGoods` | Goods of the Adventurers trade catalogue that are this creature or come from it, with their prices in Bits (Frontier, Heartland, South, Ice) and source |
| `prices`, `pricesInText`, `priceNotes` | Prices the Atlas states: in facts (both languages), in the text (the sentence, when each language has one), in stat block notes (English) |
| `rumors` | As for houses |
| `gaps` | Codes in `vocab.gaps` |

The stat block check recomputes XP and proficiency from the challenge rating, ability modifiers, Hit Points from the dice (and the hit die from the size, and the Constitution bonus), Initiative, Passive Perception, attack bonuses and damage averages. Every creature block passes; mismatches would be listed in `audit.inconsistencies` and are never corrected by the builder.

## places.json

```
{ schema, about, vocab, places: [Place], network, routes, rules, hazards, mapNeeds, audit }
```

| Field | |
| --- | --- |
| `places[]` | Every place entry and every port of the passage tool: `id`, `name`, `category`, `region`, selected `facts` (Kind, Where, Held by, Founded…), `port { kind: great | legal | hidden, source }`, `chart[]` (positions copied from `frontier-map.js`, `approximate: true`; `grid` is `world` for the Frontier chart and `goldwind` for the city chart), `worldMap` (a featured place on the world chart), `linkedFrom` (entries that list it as related) |
| `network.legs[]` | The passage tool's legs: `from`, `to`, `days`, `main`, `stops[] { id, day, entry, name }`, `source` |
| `network.ways`, `modes`, `notes`, `iceFactor` | Way-lights, fares (`bitsPerDay`, `timeFactor`), port notes, and the cabin surcharge to and from the ice |
| `network.fairPassages[]` | The Travel entry's table, in days (a week is a ten-day Cycle), checked against the legs |
| `routes[]` | Other routes the entries state (`days` when the text gives them, `returnDays` when the way back differs), `status` (`confirmed`, `rumor`, or `implied` when the days are read from the text, such as a fortnight as two ten-day Cycles), `refs`, `text {en,es}` |
| `rules[]` | Fast hulls, convoys, the King Tide, Graveday, the ten-day week |
| `hazards[]` | `place`, `text {en,es}`, `sources` |
| `mapNeeds` | `regions[]` (places, places with coordinates, ports) and `cities[]` (ports without a city chart, ranked by port rank, links and legs) |
| `audit[]` | `kind` (`consistent`, `inconsistent`, `unclear`, `gap`), `note`, `refs`, `question?` |

## economy.json

```
{ schema, about, vocab, coins, priceList, tables, mentions, pay, fees, trade, audit }
```

| Field | |
| --- | --- |
| `coins` | The coin facts, the Coinage table and the regional names of the coins |
| `priceList[]` | Every Price List row: `section`, `item`, `prices[] { header, value {en,es}, bits }`, `bits` (all ranges), `ref` |
| `tables[]` | Rows with coin amounts from every other table (contracts by rank, the five makes…) |
| `mentions[]` | Every coin amount in facts and text: `entry`, `kind` (`documented` or `rumor`), `text {en,es}` (the sentence; the whole Spanish passage when the sentences do not pair, with `esScope: passage`), `bits` ([low, high] per amount), `ref` |
| `pay[]` | The mentions about wages, fees for work or income, with `period` (day, Cycle, month, year, voyage, race, visit) |
| `fees[]` | Tithes and tolls with `rate` (`percent`, or `bits` and `per`), `kind` (`documented` or `tool`), `text`, `refs` |
| `trade` | The trade catalogue's coverage (`missingByRegion`) and its marked `estimates` (never canon) |
| `audit[]` | `consistent`, `rounded`, `inconsistent`, `unclear` or `gap`, with `note` and `refs` |

All amounts are in Bits: 1 Tide = 10, 1 Anchor = 100, 1 Orsal = 1,000.

## adventure-tables.json

```
{ schema, about, vocab, tables: { <region>: { <table>: [Row] } }, counts }
```

- **Regions:** `northern-frontier`, `heartland`, `southern-wilds`, `icy-expanse`, `the-sea`, `anywhere`, `below`, `beyond-the-veil`.
- **Tables:** `hooks`, `rumors`, `sea`, `contracts`, `notices`, `roads`, `travel`.
- **Atlas row** (`kind: atlas`): `text {en,es}`, `teller {en,es}` for rumours, `entry`, `category`, `ref`. A hook is an idea for a scene and a rumour is what people say, not what happened.
- **Procedural row** (`kind: procedural`): `id`, `text {en,es}`, `grounds` (the entries it is written from), `terms` (each name with its Atlas Spanish). The check proves each name is in a grounding entry in both languages. Show these as suggestions, never as canon.
