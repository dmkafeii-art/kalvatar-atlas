# What the Atlas does not say yet

Found while building the world data (9 Dec 2026). Nothing below was filled in: each item stays unknown in the data until Kafeii answers or the Atlas says it.

## Decided (9 Dec 2026)

Kafeii asked Flare to take the pending decisions "that make the most sense". Each reading below is marked `implied` in the data (never `confirmed`), with the passages it rests on:

- **Faust.** Gavriel, Lady Eleanor and Wilhelm are Johann's siblings: the "brothers and sisters" who resent him (`house-faust` s0.p2, s7.p2–p4).
- **Emberheart.** Lord Ignatius is Lady Calidra's brother: she "leaves the speaking to her brother", and he "speaks for the house" (s7.l0, s1.l4).
- **Greymoor.** Aren is Lady Imara's heir: wages are paid "by the head of the house or her heir", and Aren stands beside her when she pays them (s6.l4, s7.p0). `heir.status` is `implied`, with `heir.member`.
- **The Crown Route.** A fortnight north and a week home are 20 and 10 days: two ten-day Cycles and one (`bastion` s2.p0, `cycle` facts).
- **The Coral Courts** and **the coral cities** are the courts of the Coral Kingdoms: tidesteed, strider-crab, tide-anemone and lamp-shoal now sit in `coral-kingdoms`.
- **Tip to tip in a cabin.** The Price List now says 45 Anchors, as the passage tool's rates give (45.4). The catalogue note follows.
- **Spanish names.** "Mesas de pesar" everywhere (The Twelve Flags and its rumour now match Ironfort) and "Escribientes Grises" everywhere (the law tool now matches House Holst).
- **Procedural tables** stay, marked procedural, as built.

The other heirs and kinship questions below stay open: the text does not point one way.

## Noble houses: questions for Kafeii

**Heirs.** Fourteen of the twenty noble houses name no heir: Blackstrand, Caelvaron, Holst, Kaldmark, Pelagar, Quillane, Silverthorn, Solenne, Starborn, Stormweaver, Sunforge, Veldane, Vossreth (and Wingate). Faust and Vanris say "not named"; Vol Kaern has an heir presumptive (Lady Vaela).

**Kinship the text suggests but never states.** These people are in the data as "listed among the family", with no kinship line:

- **Holst.** How are Reinhardt and his late sister Corina related to Lord Edran, who has two sons in the Armada and a daughter?
- **Starborn.** Lady Astraea has two sons, both astronomers. Are they among Lord Orion, Altair and Relbic ("the youngest")?
- **Varselis.** Are Lady Octavia, Julius, Calista and Aelius Lord Linus's children? (A rumour has Aelius asking "his father" for a frigate.)
- **Vol Kaern.** Lord Arkos is "the one sibling who argues with him", so Kastan has more siblings than Vaela and Arkos. Are Nyssara and Draven among them?
- **Alastor.** Valthor, Azrakel, Nemeia and Selena sit under "The family"; only Agari is said to be "not of the blood". Are the four of the blood, and how? (Hyacinth's entry names her tutors "Valthor and Nemeia Alastor".) And what was Lucan Alastor, of the Second Sons, to the house before it stopped counting him?
- **Silverthorn, Stormweaver, Sunforge.** How are the listed family related to Lord Silas (a widower with no known children), Lady Elara (eleven grandchildren) and Lord Eamon (four children, all minors)?
- **Veldane.** How is Grand Dame Ottilie related to Lady Mirabel?
- **Caelvaron.** Two chairs stand empty for kin in the Faewild; Lord Aenar holds one. Whose is the other?
- **Wingate.** Who heads the family? The parents are not named.

**Places without an entry.** Seats and holdings the houses name but the Atlas has no entry for: Rosemarch (Alastor; Alastor also has no Seat fact), Tollmark (Holst), Nacre (Pelagar), Laurelmere (Veldane), Fairhand (Greymoor), Varhall and Lesser Varhall (Varselis), the Kaern Isles (Vol Kaern), Redhand (Vossreth), Emberhold (Emberheart), Rimewatch (Kaldmark).

**Still open from before.** Kafeii's October world document gives House Ostrel bannermen (the Brask scale-men, House Greycastle, the Tannick carters) and a correspondence with Vol Kaern; they are not in the Atlas.

## Bestiary

**Gaps** (listed in `audit.gaps`, with Spanish labels):

- **No stat block (2):** saurians and common-beasts, which are group entries (common beasts use the 2024 rules' own blocks by name).
- **No habitat or home (8):** aurocs, chartback-tortoise, grommoth, twincrest, songcrest, packthumb, giant-betta, common-beasts.
- **No kind (23):** mostly the southern saurians, which have a Tradition instead of Companion or Working beast.
- **Nothing on keeping or taming (24):** the same saurians, plus giant-betta and common-beasts.
- **Habitat names no place with an entry (5):** ink-octopus, bookmark-silverfish, bubble-seahorse, glint-mole (the Krysta mines) and herd-otter (the Nine Mouths).
- **Products:** only 13 creatures say what people take from them; prices appear in the text of 7 creatures, in the facts of 2 (one says "never sold") and in 4 stat block notes; 11 creatures match goods of the trade catalogue.

**Inconsistencies** (listed in `audit.inconsistencies`):

- The Spanish is shorter in two sections: Craghorn, "Form and character" (2 English paragraphs, 1 Spanish) and Songcrest, "Vesna" (2 and 1).
- All 84 creature stat blocks pass the arithmetic check (XP and proficiency by challenge rating, ability modifiers, Hit Points and hit dice by size, Constitution bonus, Initiative, Passive Perception, attack bonuses, damage averages). The same check over all 144 non-ship blocks, foes and Savage Lords included, finds nothing either.


## Cartography (`places.json`)

**Coordinates.** Only the Northern Frontier chart puts places on the world grid (11 places); the Goldwind chart places 15 districts in the city. No other region has coordinates.

- **Places without coordinates:** the Heartland 28, the Southern Wilds 19, the Sea 15, the Icy Expanse 8.
- **Ports of the passage tool with no chart position:** 20.

**Maps most needed, by the numbers** (ports with no city chart, great ports first, then by links and sea legs):

- Southhaven
- Ironfort
- Varan Port
- Aurelion
- Silverport
- Sunhold
- Jakupur
- Everfall

**What agrees:**

- The Travel entry's five fair passages match the passage tool's legs, counting a week as a ten-day Cycle, as the Cycle entry says.
- Ironfort to Snowvah by the main legs is 205 days (5.7 months), within "five to six months".
- Southhaven's fare (3 Anchors on deck, 12 in a cabin) matches the tool's daily rates.

**Decided.** The Crown Route is 20 days north and 10 home (see "Decided" above).

## Economy (`economy.json`)

**What agrees:**

- The four coins, between Coinage and Coins and Prices.
- The Price List's daily fares, against the passage tool.
- The fares Ironfort to Goldwind and Goldwind to Southhaven.
- 53 trade catalogue goods, against the Price List.
- The merchant ledger's wage presets, against Jobs and Wages.

**Rounded, as written:**

- **Tip to tip in a cabin.** 45 Anchors on the list against 45.4 by the rates (the list said 40 until 9 Dec 2026).
- **Southhaven to Varan Port on deck.** 4 Anchors on the list against 3.75 by the rates.
- **A laborer's month.** 1 Anchor (100 Bits), while 3 Bits a day over a 36-day month is 108.

**Gaps:**

- **Missing regional prices.** Of the 78 catalogue goods with regional prices:
  - 52 have no Frontier price;
  - 18 have no Heartland price;
  - 51 have no South price;
  - 61 have no Ice price.
- **No regional split.** 172 goods have one reference price only.
- **Estimates.** 48 prices are DM estimates that the tools mark as such. Approving any of them as canon is Kafeii's call.

**Spanish naming:** settled on 9 Dec 2026 ("mesas de pesar", "Escribientes Grises").

## Adventure tables (`adventure-tables.json`)

**Atlas rows:** 1,850 by region, quoted word for word.

- 487 hooks from "At the table" and "Adventure hooks";
- 1,344 rumours, from the Rumors sections and the rumour list;
- the passage tool's way-lights and port notes.

**Procedural rows:** 53 suggestions for the four land regions (contracts, notices, roads, travel events). Each is grounded in entries that name what the row names, in both languages.

**For Kafeii:** read the procedural rows (`tools/world-data/tables-procedural.mjs`) and strike any you don't want at the table.
