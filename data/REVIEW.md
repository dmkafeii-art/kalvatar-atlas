# What the Atlas does not say yet

Found while building `houses.json` and `bestiary.json` (9 Dec 2026). Nothing below was filled in: each item stays unknown in the data until Kafeii answers or the Atlas says it.

## Noble houses: questions for Kafeii

**Heirs.** Fifteen of the twenty noble houses name no heir: Blackstrand, Caelvaron, Greymoor, Holst, Kaldmark, Pelagar, Quillane, Silverthorn, Solenne, Starborn, Stormweaver, Sunforge, Veldane, Vossreth (and Wingate). Faust and Vanris say "not named"; Vol Kaern has an heir presumptive (Lady Vaela).

**Kinship the text suggests but never states.** These people are in the data as "listed among the family", with no kinship line:

- **Faust.** Gavriel, Lady Eleanor and Wilhelm. The entry speaks of Johann's resentful "brothers and sisters" and calls Seraphina "the only sibling who stands with Johann". Are the three his siblings?
- **Emberheart.** Lady Calidra "leaves the speaking to her brother", and Lord Ignatius "speaks for the house". Is Ignatius her brother?
- **Greymoor.** Is Aren, Lady Imara's eleven-year-old son, her heir? (The wage-day custom says "the head of the house or her heir".)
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
- **Habitat names no place with an entry (9):** ink-octopus, bookmark-silverfish, bubble-seahorse, tide-anemone, glint-mole (the Krysta mines), herd-otter (the Nine Mouths), strider-crab, tidesteed and lamp-shoal (the Coral Courts and coral cities).
- **Products:** only 13 creatures say what people take from them; prices appear in the text of 7 creatures, in the facts of 2 (one says "never sold") and in 4 stat block notes; 11 creatures match goods of the trade catalogue.

**Inconsistencies** (listed in `audit.inconsistencies`):

- The Spanish is shorter in two sections: Craghorn, "Form and character" (2 English paragraphs, 1 Spanish) and Songcrest, "Vesna" (2 and 1).
- All 84 creature stat blocks pass the arithmetic check (XP and proficiency by challenge rating, ability modifiers, Hit Points and hit dice by size, Constitution bonus, Initiative, Passive Perception, attack bonuses, damage averages). The same check over all 144 non-ship blocks, foes and Savage Lords included, finds nothing either.

**Question for Kafeii.** Are "the Coral Courts" the courts of the Coral Kingdoms (the region `coral-kingdoms`)? If so, four creatures can be placed on the map.
