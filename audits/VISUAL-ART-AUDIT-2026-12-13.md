# Visual & artistic audit — 2026-12-13

Owner: Nova. Scope: public Atlas only. See [cinematic art skill](../skills/kalvatar-cinematic-art/SKILL.md) and [inventory](visual-art-inventory.json). This is an inventory plus the first direct visual review, not an assertion that every artwork has passed QA.

## Coverage

664 base entries + 18 unique Table of Twelve public entries + 1 runtime food entry = 683 catalog entries if the public pack loads. Counts are derived from the base and public pack, the app's entryIllustrations/galleryScenes tables and direct entry illustration/gallery fields. They are registration counts, not a filesystem audit. Related images borrowed by houses are not counted as own art; field-guide plates, availability and actual cover selection need a separate check. 54 entries have a registered gallery (including entries with covers).

| Category | Total | Registered primary | Gallery only | No own art registered |
| --- | ---: | ---: | ---: | ---: |
| Culture | 67 | 58 | 0 | 9 |
| Places | 103 | 92 | 0 | 11 |
| Peoples | 33 | 32 | 0 | 1 |
| Creatures | 90 | 90 | 0 | 0 |
| Powers | 38 | 28 | 1 | 9 |
| Houses | 22 | 14 | 0 | 8 |
| Gods | 85 | 41 | 0 | 44 |
| Savage Lords | 12 | 12 | 0 | 0 |
| History | 9 | 2 | 0 | 7 |
| Folk | 142 | 112 | 0 | 30 |
| Outlaws | 37 | 23 | 0 | 14 |
| Foes | 14 | 12 | 0 | 2 |
| Trade | 31 | 11 | 0 | 20 |
| Total | 683 | 527 | 1 | 155 |

## Status rules

A: approved art inspected and recommended for preservation; final live layout may still need verification. B: specific non-destructive adjustment recommended. C: replacement candidate with evidence; do not replace approved original without owner approval. D: no own art registered (check related images, previous approved originals and assets before commissioning). U: registered art but not visually inspected in this round. U is not approval or rejection. Never classify an image from its caption alone.

## Round 1 — Folk

Six portraits were fetched directly from the repository at both 480 and full-size resolutions and visually inspected against the available public descriptions and approved directions. The English/Spanish share pages for each were also fetched; each points to its corresponding 960 WebP in both languages.

| Entry | Status | Observations | Action |
| --- | --- | --- | --- |
| Possum | A | Right arm wooden, left wrapped, amber eyes, wooden antlers and wrapped bare feet. Clear silhouette, soft woodland light; good reference for semi-realism. | Preserve. |
| Hellion Veyr | A | Deliberate low angle, blond hair, ornate armor, wings and halo; strong motivated golden backlight. Wings intentionally extend outside frame. | Preserve approved artwork; distinguish depicted moment from everyday attire when designing future scenes. |
| Evelyne Vaelmont | A | Violet scholarly costume, seated pose, hand under chin, credible window/candle contrast and armillary foreground. | Preserve. |
| Rovan Ashkar | A | Grounded hand on map, cool storm light and warm practical lighting; distinct silhouette. | Preserve; check face contrast on small mobile display. |
| Renna Quill | A | Copper hair, cobalt uniform, convincing writing/leaning pose; warm window light. | Preserve. |
| Ser Lucan Pomfrey | A | Pompous expression, sculpted hair, gold/blue clothing, white gloves, mirror, rapier and full-body stance. | Preserve. |

No evidenced B/C image replacement in this sample. 106 of the 112 Folk covers remain uninspected; their status is U. The 30 missing Folk entries are individually recorded in the inventory. Some have previously commissioned but unpublished art (e.g. Agari and Crys); inspect Drive and prior approved references before generating.

## Concrete technical findings

1. Current atlas-ux.css already overrides article artwork to object-fit:contain and taller portrait covers. Preserve this non-destructive behavior and the title overlay. Code inspection is not a real mobile/desktop screenshot: verify at 390x844 and 1280x800 in both languages, including the lower gradient/title covering full-body feet, gallery/lightbox and cards. Do not globally revert to object-fit:cover.
2. The share generator currently reads entries.json/entries_es.json, while app.js also loads data/table-of-twelve-public.json and injects fishbread-food. Confirmed both e/bess-fenwick.html and es/bess-fenwick.html return NOT_FOUND in the repository; the same is true for fishbread-food. Audit remaining dynamic entries. Recommended follow-up: share one canonical public catalog assembly between app/serializer/tests or provide a pure generator input adapter; retain public-pack translations and duplicate-ID rules, and ensure no private material is packaged. Add regression tests for all public dynamic entries. Do not add stale hand-written HTML pages.
3. Verify actual responsive WebP dimensions rather than assuming filenames imply width: approved native-width full art can legitimately be named -1536. Check all srcset descriptors, OG image dimensions/weight, missing paths and unused art. Six checked share references resolve to the intended names; full binary validation of all variants and previews remains pending.
4. Approved artwork must stay intact. Avoid relabeling prior drafts as named characters merely because the style is appealing; recover the correct owner-approved reference first.

## Production queue (first four proposed, not generated here)

- Brag: dwarf cook of the Karnivool; broad, short, older than he admits. Show a working galley and a natural cooking pose, warm local practical light, no unsafe or anatomically impossible grip.
- Emma Lindholm: half-elf, Silver Hunter ranked 30th among Silvers, Goldwind Lodge front desk. Show an active contract desk rather than another generic warrior portrait. Read the complete entry and confirm badge design before generation.
- Rhona Cravoch: Tarvan Warden of the Saltborn Nine; broad, silent professional. Read the Tarvan species entry; use actual bovine face and pale horns, not a human with horns. Earlier collage is not a full-resolution approved asset.
- Sandros Magnus: mage-captain of the Zephyr, one hand on wheel, other open filling sails with spellwork. Confirm physical ship/wind geometry and hand anatomy. Earlier collage is not a full-resolution approved asset.

Before each image: reopen complete public entry and relevant related entries, check both language registries and prior approved art in private Drive, apply the cinematic skill twice, and publish only approved versions. No private DM content in the repository or images. Silas Sarrow (Outlaws) and Granny Ylva also remain candidates, but their previous draft art must be reviewed before regenerating.

## Limits and follow-up

This round does not modify site CSS, assets, canon or data. It inspected 6 actual images, their 12 share-page records, and four missing share-page paths. No browser screenshot testing, exhaustive pixel review, all-variant asset integrity check, or full deployment validation was performed. Next: prioritize existing Folk covers for visual QA, complete share coverage as a separate tested change, then move to Places, Creatures and Houses.
