# DESIGN.md: the look of the Living Atlas

An immersive fantasy encyclopedia: elegant, editorial and tied to exploring the world. Sea-green and navy surfaces, warm paper, brass gold, an engraved serif. **Nova leads the visual language**; this file records what is in the code today. Update it when the look changes.

## Tokens

The base palette is in `styles.css`; `aesthetic.css` refines it and loads later, so its values win.

| Token | `styles.css` | `aesthetic.css` (current) |
| --- | --- | --- |
| `--ink` | `#233c40` | `#244547` |
| `--muted` | `#6e7975` | `#62716a` |
| `--paper` | `#f2f0e7` | `#f4efe2` |
| `--white` | `#fbfaf4` | `#fffcf2` |
| `--line` | `#d8dbcf` | `#d8ceba` |
| `--navy` | `#142b30` | `#153b40` |
| `--deep` | `#102328` | `#102c33` |
| `--gold` | `#b49a61` | `#aa884e` |
| `--sage` | `#72856c` | `#7e8b6d` |
| `--rust` | none | `#a85d41` |
| `--serif` | Georgia | `'Atlas Serif'`, Georgia |
| `--sidebar` | 224px | 232px |

Theme colour (browser bar): `#142b30`. A dark "lantern" theme also exists (`data-theme="lantern"`); new CSS should use the tokens so it works in both themes.

## Type

- **Atlas Serif** (`assets/fonts/atlas-serif.woff`, preloaded): titles and body.
- Courier New and Arial for labels and interface text.

## Marks

- `assets/mark.svg`: compass star in a ring, gold on navy. Favicon and phone icon.

## Editorial article pass (Nova)

Illustrated mastheads use a fine inset border and large unframed ivory title, with a gradient preserving legibility. Normal prose flows between thin rules rather than repeated panels; secret and rumour sections retain their distinct treatment. Reference cards, related links and captions use the existing UX tokens for paper and lantern themes. Touch targets remain at least 44px where adjusted. Reduced-motion preferences are respected. No canon or art assets changed.

## Illustrated exploration (Nova)

Illustrated exploration: filterable connections sourced from AtlasRelations, evidence labels, desktop hover previews for article links, explicit preview buttons for connected entries and map places, and a regional inspector with existing illustrations. Paper/Lantern and EN/ES supported in the code; no new canon, map coordinates or illustrations.

## Chronology and illustrated catalogue (Nova)

Added a searchable dated archive using AtlasTimeline, preserving the original chronicle; period and source filters, approximate/future markers, linked entries. Added a selectable illustrated catalogue layout, default for creatures and houses, with uncropped art and existing filters. No canon or asset changes.

## Cartography tools (Nova)

Cartography: chart layers by existing site kinds, bilingual place finder, independently toggleable place and water labels, world region marker/label controls, detailed-chart shortcuts, and searchable regional inspector. No new locations, routes or coordinates. Separate cartography.js and cartography.css; app.js and art mappings untouched.

## Visual connection atlas (Nova)

Interactive Map of Connections: on article pages, an optional illustrated diagram of up to eight strongest filtered neighbours; recenter by clicking a node, preview or open an entry, inspect directional evidence, and find a chain of up to five links between readable entries. Default uses facts and authored related lists, with region references and text mentions separately opt-in. No changes to data, relations engine or art.
