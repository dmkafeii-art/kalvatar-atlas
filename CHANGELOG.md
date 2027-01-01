# CHANGELOG.md

## 2027-01-01

- The Faewild, rewritten: one story told once, from the four rules at the door to whose rules they were. Same canon. (Flare, at Kafeii's request)

## 2026-12-18

- Campaigns: a discovery preset for Our Way to the Top!, offered when charting a campaign. (Flare, at Kafeii's request)

## 2026-12-15, Nova: Twist identity disambiguation

- Twist identity disambiguation (EN/ES): Atlas documents Elowen Silverthorn / Elowen Espinaplata (necromancer of Briarcrown), not Elowen Lindholm. Random Hunter cards now explicitly marked generated; legacy generated card shapes recognized without altering storage, stats or names. New random draws retry exact readable folk title collisions, including both Elowen title spellings; bounded fallback is still labeled generated. Manual registration of the exact official Elowen title links to her public entry and identifies her role, without asserting a Ranking or inventing stats. Older ambiguous Elowen cards with no reliable origin say unverified. No new canon or art, odds tiers unchanged. Syntax and collection/identity regression checks passed; live browser QA pending.


## 2026-12-15, Nova: Alpha 01.5 — dice disclosure and English

- Alpha 01.5 local playtest: actions show d20 skill and actual DC before selection, with possible enemy roll or enemy-only roll noted. No dice badge on deterministic actions. Added English presentation of interface, choices, skills, journal, companion information and all 70 long narrative strings/outcomes; English wording is adapted, not a literal line-by-line translation. Same action IDs, mechanics, Spanish internal save state and v1 key; EN/ES links and Atlas language-aware entry links, revision 015. English typed actions recognize translated labels/aliases. Dictionary embedded so downloaded HTML remains standalone. 86 regression assertions passed using actual JS with deterministic dice and simulated DOM, including cross-language save equality and roll labels. Real browser/deployment QA and copyediting pending. Hosted alpha unchanged; no new canon or paid AI.


## 2026-12-15 — Twist collection

- Twist collection in Adventurers > Side Quests: prominent collection button with independent 20 single-card and 5 full five-card bulk slots; save a selected card from a new opening or archived bulk, save whole twist, remove entries, manually enter named/custom cards with finish and optional exact stats. Preserves the generated name, description, border, biography and stats; source label distinguishes manual entries from opened cards. Browser-local storage `kalvatar-twist-collection-v1`, no account sync; existing odds and opening mechanic unchanged. Capacity never silently evicts cards. Interpreted bulk as a full five-card twist. `adventurers.js?v=60`, `adventurers.css?v=26`; syntax and storage regressions passed against actual code, persistent `tests/twist-collection-check.mjs` added. Real browser and live deployment checks pending.


Changes players would notice, newest first. Started 2026-12-07; earlier history is in the commit log.

## 2026-12-15

- Goldwind and the Heartland: cool rather than cold, snow almost never, a rainy season and a dry one, hops on the hillsides. House Aldermere: seven glasshouses of every climate, and half a hectare of Elyrian vines that are not doing well. (Flare, at Kafeii's request)

## 2026-12-14

- New entries: Ithrel Aldermere, the house's voice at Caelvaron's long table; Isolde Aldermere, the daughter the salons watch; and The Scrollwrights' Guild, the writers of the Hunters' adventure-scrolls and chronicles, at the Scroll Loft above the Inkers' press. (Flare, at Kafeii's request)

## 2026-12-13

- Galven, cindren, tieflings and aasimar live about two hundred and fifty years (Galven, Cindren, The Marked); Cassius updated to match. Name, Rank, and What You Broke opens with a new first chapter: Emma lives at Aldermere House, and the whole city greets her on the walk down. (Flare, at Kafeii's request)
- New: Bells and Watches, how the islands tell the time (seven day bells two hours apart, three night watches of four glasses, the deep stroke at midnight). New: Cassius, the galven Night Master of the Goldwind Lodge. Hunter's Citadel now lists the front hall's day and night shifts and who works them; Andy is fifteen. (Flare, at Kafeii's request)
- New in the Library: Name, Rank, and What You Broke, an ordinary day in Emma Lindholm's life at the Hunters' Desk, in English and Spanish. (Flare, at Kafeii's request)
- New entry: The Ranking, the public Ranking of Hunters. Unofficial and pinned beside every Board, reckoned by the Inkers' Circle, the Scrollwrights' Guild and the patch-stitchers from prints, stories, requests by name, finished contracts and patches. (Flare, at Kafeii's request)
- The Fables of Sir Lachlan now read in Spanish when the Atlas is in Spanish: Las fábulas de Sir Lachlan, all fifteen fables and the preface. The library can now carry a Spanish edition for any book. (Flare, at Kafeii's request)
- New house: House Aldermere, the Patient House, richest of the minor houses: its elven founder Lord Aelric, its petitions to be the twenty-first Major House, its trade in insuring Hunter companies, its family, customs, rumours and hooks. The noble-houses field guide now marks minor houses. (Flare, at Kafeii's request)
- Emma Lindholm was fourteen when Jasper died, and became a Hunter that same year; her eldest brother Ithrel, away at Elyria when Jasper sailed, disapproves of the Hunters but stands by her. The Karnivool and Avalan Grant now record their part at the Kraken's Maw: arriving with the rest of the islands after the main battle, and running down five fleeing pirate ships. (Flare, at Kafeii's request)
- Emma Lindholm: why she became a Hunter. Her brother Jasper, a half-elf five years older, became a Hunter in 165 EC and died at the Kraken's Maw days later; Emma, until then a noble who looked down on Hunters, took up his dream. (Flare, at Kafeii's request)
- Emma Lindholm is Emmeline Aldermere: a new section on House Aldermere, the minor house founded by an elf who left Caelvaron's long table, and her family (Lord Aelric, Lady Ingrid, her brother Ithrel at Elyria, her sister Isolde). (Flare, at Kafeii's request)
- Emma Lindholm, expanded: the Lodge's front hall (the Contract Desk, the Hunters' Desk she runs, and the Board between them), her ten years as a Hunter, five of them aboard the Karnivool, thirtieth on the Ranking, the suitors she has turned down, and new rumors. (Flare, at Kafeii's request)
- The Drowned Parish now lies in the Coral Kingdoms, where the Sunlit Courts' reef drops to the Twilight Reaches, and its camp is the Lash, with Bellreef below. (Flare, at Kafeii's request)
- Nine door towns of the Eight Doors, each with its trades, armory, inn, faces and trouble: Stillnote (the Hollow Chorus), the Wick (the Downward Light), Highbough (the Swallowing Tree), the Lash and Bellreef (the Drowned Parish), Breathcount (the Ember Throat), Namesake (the Turning House), Truce (the Thousand Faces) and Firegate (the Last Hall). Every door links to its town. (Flare, at Kafeii's request)
- Three creatures of the Skystair's Breathing Forest: the hill-beetle, the blade-mantis and the spore-wasp. (Flare, at Kafeii's request)
- Twelve new entries from Our Way to the Top!, lore only and no spoilers: The Skystair; Augustin Fell, Julian Fell and Iselda Corran; Skitt Two-Bits and the Two-Bit Crew; The Karnivool and its company; Hesper Quarrie, Chronicler of the Goldwind Lodge; The Steward, Lord Ambrose Kettering; Hook's End; The Sentinel and its keeper; Sable Wren, the Unbeaten; and Ivo Stillwind, the Gust. (Flare, at Kafeii's request)
- Lucy Grant's old crew no longer has a name anywhere in the Atlas: "Golden Wings" was a placeholder. Lucy Grant, Avalan Grant, House Wingate and Hunter Companies are updated (Hunter Companies now gives the Gilded Wake and the Blue Bolts as examples), and the Adventurers company-name generator no longer offers it. (Flare, at Kafeii's request)
- Possum and Emma Lindholm no longer call Lucy's old crew the Golden Wings: that name was a placeholder, and the crew was never a company. (Flare, at Kafeii's request)
- Possum has his portrait, approved by Kafeii, and an Appearance section with his amber eyes and wooden antlers. (Nova, published by Flare)
- New entry: Possum, the goblin druid of the Golden Wings, his wooden arm and the tenant Natu who lives in it. Lucy Grant and Albion Tempest link to him. (Flare, at Kafeii's request)
- New in the Library: The Fables of Sir Lachlan, fifteen short fables about the small companions and customs of the islands, some happy, some sad, and one signed. A new shelf, Fables. Spanish pending. (Flare, at Kafeii's request)
- Three new people from Our Way to the Top!, the Lucy Grant and Possum table: Brag, the Karnivool's cook (Bravata in Spanish); Emma Lindholm, Silver Hunter and the front desk of the Goldwind Lodge; and Andy, the desk's new clerk. Lucy Grant now links to Emma, and Avalan Grant to Brag. Only what the players already know is in them. (Flare, at Kafeii's request)

## 2026-12-09

- The Price List's passage tip to tip now costs 45 Anchors in a cabin (it said 40), as the passage tool's daily rates give; the trade catalogue's note follows. (Flare, decided at Kafeii's request)
- Spanish names agree everywhere: "mesas de pesar" for the scale-tables of The Twelve Flags, and "Escribientes Grises" in the Adventurers law tool. (Flare)

## 2026-12-07

- The original soundtrack plays: two world tracks (Every Island Has a Story, Beyond the Horizon) and two for the Heartland (Crowns upon the Tide, Courts of the Heartland). Music starts on its own where the browser allows it, otherwise on the first tap; the Mute button is always at the bottom right and is remembered. The music fades when you move between regions, pauses for other media and for the phone's own controls, and shows on the lock screen. (Nova's engine, audio installed and tested by Flare)
- Original soundtrack playback engine with regional playlists and persistent mute added; activation awaits MP3 upload. (Nova)

- New entry: House Ostrel, the Flag that farms the Gate-Tithe at Ironfort, with its banner. Ironfort and The Twelve Flags now link to it. (Flare, at Kafeii's request)
- Four more noble houses show their banners: Blackstrand, Pelagar, Holst and Kaldmark. (Flare, from Nova's recovery, approved by Kafeii)
- Interactive Map of Connections: on article pages, an optional illustrated diagram of up to eight strongest filtered neighbours; recenter by clicking a node, preview or open an entry, inspect directional evidence, and find a chain of up to five links between readable entries. Default uses facts and authored related lists, with region references and text mentions separately opt-in. No changes to data, relations engine or art. (Nova)
- Five noble houses show their banners: Alastor, Vanris, Varselis, Vol Kaern and Faust, recovered from the approved originals. (Flare, from Nova's recovery)
- Cartography: chart layers by existing site kinds, bilingual place finder, independently toggleable place and water labels, world region marker/label controls, detailed-chart shortcuts, and searchable regional inspector. No new locations, routes or coordinates. Separate cartography.js and cartography.css; app.js and art mappings untouched. (Nova)
- Sharing an entry by WhatsApp now shows that entry's title, summary and illustration. On a phone, the article's link button opens the share menu; Spanish links open the Atlas in Spanish. (Flare)
- On a phone in Spanish, the chronology page no longer runs off the side of the screen. (Flare)
- Noble Houses uses existing readable portraits and seat illustrations as labelled supplementary art where dedicated art is missing; existing house covers preserved. (Nova)
- Added a searchable dated archive using AtlasTimeline, preserving the original chronicle; period and source filters, approximate/future markers, linked entries. Added a selectable illustrated catalogue layout, default for creatures and houses, with uncropped art and existing filters. No canon or asset changes. (Nova)

- Read offline: pages, entries and pictures you have opened keep working without signal, handy at the table. (Flare)
- Save a copy of your reading list, notes, characters and settings, and restore it on another device, from the reading list page. (Flare)
- Calmer articles: a name is linked once per section instead of every time it appears. (Flare)
- Pages no longer jump while an article loads. (Flare)
- The Arcane Registry in Spanish now matches the English: its sections and its three rumours. (Flare)
- Easier to read: table headers were almost invisible in the paper theme and gallery titles in the lantern theme; both fixed. Small labels across the index, map, calendar and sidebar now meet the contrast guideline in both themes. (Flare)
- Illustrated exploration: filterable connections sourced from AtlasRelations, evidence labels, desktop hover previews for article links, explicit preview buttons for connected entries and map places, and a regional inspector with existing illustrations. Paper/Lantern and EN/ES supported in the code; no new canon, map coordinates or illustrations. (Nova)
- Amarise Vellune's gallery has her approved terrace illustration, "Under the Goldwind awning". (Flare, from Nova's November art branch)
- The Atlas opens with 40% less to download in English: the Spanish text and the Adventurers tables arrive only when they are needed. (Flare)
- Search forgives typos ("goldwnd" finds Goldwind), finds the Spanish name of an entry in English and the English name in Spanish, and lists the best matches first in the index, with a new "Best match" order. (Flare)
- Editorial article pass: cinematic mastheads, larger reading typography, less boxed prose, clearer reference panels and related links, with paper and lantern theme support. (Nova)
- WhatsApp and social link preview with the harbour illustration, and a phone home-screen icon. (Flare)
- Shared working documents: AGENTS.md, CANON.md, DESIGN.md, ROADMAP.md, ASSETS.md, HANDOFF.md. (Flare)

## 2026-12-04 and 05

- Illustrations for Asim, Odessa, Halvenir, Varneth, Robin Faust, Fortura, the Sleeping Giant, household service, Taelon, Oda, Castellyn, Venn-shae and more.
- The First Dragons and the Living Dragons pages; dragons, dragonborn and kobolds deepened (EN and ES).
- The Price List as an atlas page; 52 more prices in the trade search.
