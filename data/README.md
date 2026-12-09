# World data

Structured data about Kalvatar, built from the published Atlas so that views, tools and checks can read it without parsing prose. Flare keeps these files; Nova's views read them.

| File | What | Built from |
| --- | --- | --- |
| `houses.json` | The noble houses (and the Wingate family): facts, people, kinship, ties, bannermen, rumours, unknowns | `entries.json`, `entries_es.json`, `rumors.json`, `rumors_es.json`, and `tools/world-data/houses-people.mjs` (people and kinship read by hand) |
| `bestiary.json` | The creatures: habitats, regions, stat blocks, keeping, riding, draught work, products, prices, rumours, gaps and inconsistencies | `entries.json`, `entries_es.json`, `statblocks.json`, `trade-catalog.js`, and `tools/world-data/bestiary-uses.mjs` (uses read by hand) |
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
```

The checks fail when a file is out of date, when a source does not exist in both languages, when a person is not named in the passages they cite, when a kinship line has no passage naming both people, when a use or product is not written in its source in both languages, or when any run of eight words matches a Game Master secret that is not also public.

## houses.json

```
{ schema, about, vocab, houses: [House], audit: [ { house, kind, note, refs } ] }
```

**House**

| Field | |
| --- | --- |
| `id`, `name {en,es}`, `type` | Entry id; `type` is `noble` or `family` (Wingate) |
| `region {en,es,id}` | The entry's region and its region entry |
| `rankGroup {group, ref}` | `five`, `highlords`, `marchlords` or `warden`, from The Noble Houses overview |
| `facts.<key>` | `{ label {en,es}, value {en,es}, ref }` for `knownAs`, `rank`, `region`, `sigil`, `motto`, `head`, `heir`, `heirPresumptive`, `seat`, `holding`, `dominion`, `trades`, `income`, `bannermen`, `household`, `fullMuster`, `warships`, `merchantHulls`, `frontLevy`, `allies`, `rivals`, `bloodline`, `houseGod`, `notableKin`, `formerlyStyled`, `rulerOfTheCentury`, `office`, `familyMemory`. `allies` and `rivals` add `houses` and `entries` named in them; `seat`, `holding` and `dominion` add `places`. |
| `otherFacts` | Facts with other labels (mostly Wingate) |
| `heir.status` | `named`, `not-named` (the Atlas says so), `heir-presumptive`, or `unknown` |
| `holdings` | Refs of the seat, holding and dominion facts |
| `heldBy` | Places whose own facts say the house holds them |
| `members` | People (below) |
| `kinship` | `{ a, rel, b, status, refs }`: `a` is `rel` of `b` (`parent`, `sibling`, `spouse`, `cousin`, `aunt-uncle`, `grandparent`, `adoptive-parent`, `adoptive-sibling`) |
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
