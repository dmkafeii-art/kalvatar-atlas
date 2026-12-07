# CANON.md: canon rules for the Living Atlas

## Sources, in order of authority

1. Kafeii's word.
2. **The Atlas itself** (`entries.json` and its companions) is the canonical, current record of Kalvatar for players.
3. Kafeii's source library (outside this repository) for material not yet in the Atlas.

Older documents, earlier drafts and summaries never overwrite what the Atlas says now. If an older source disagrees, the Atlas wins until Kafeii decides otherwise.

## Integrity rules

- Do not invent coordinates, borders, relationships, dates, names or events. Mark gaps as gaps.
- New relationships, timeline events and map markers are added only from text that already exists in the Atlas or from Kafeii.
- English and Spanish say the same thing. Keep ids identical and sections aligned.
- A name should point to one entry. When two entries share a name or alias, the auto-linker has to guess: resolve it by renaming the alias or marking the main entry.

## Data check (2026-12-07)

- 630 entries, no duplicate ids; English and Spanish match one to one (ids and section counts).
- Every `related` link, every `#entry/` link in the text, and every entry referenced by the glossary, rumours, timeline and library points to an existing entry.
- Every image referenced by an entry exists.
- Seven names or aliases are shared by two entries:
  - "Fairweather": `trade-of-the-icy-expanse`, `varan-port`
  - "Shade Serpentfang": `admiral-blackheart`, `shade-serpentfang`
  - "Sharin Bloodblade": `admiral-blackheart`, `sharin-bloodblade`
  - "Inkers' Circle": `arbiters`, `inkers-circle`
  - "Reefpurple": `luxuries-of-the-isles`, `trade-of-the-coral-courts`
  - "Ranking cards": `patches`, `ranking-cards`
  - "Pattern-book": `inkers-circle`, `patches`

## Open questions for Kafeii

- **Game Master secrets in a player-facing repository.** 207 entry sections carry a `secret` field. They are encoded, not encrypted: anyone who opens `entries.json` or the repository can read them. The README says GM material must never be added here. Keep the secrets wall as a deliberate game, or move the secrets out of the public data?
