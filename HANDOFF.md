# HANDOFF.md: who is doing what right now

## 31 Dec 2026 — Nova, direct group reunion (`nova/solo-group-reunions`)

- Based on Flare's merged #353 tree, including the existing `meeting.mjs` and kept-word retry. The previous repair recognizes compound arrivals and feeds their confirmed presence to the GM; a bare, unequivocal group meetup now uses the existing local-meeting receipt instead, so a contradictory reply or new NPC initiative cannot replace that result.
- `standaloneMeeting` requires a standalone EN/ES first-person meeting action naming two or more uniquely matched known people. It does not consume dialogue, questions, future plans, destination suffixes or subsequent actions. Those continue through existing paths. `settleNamedMeeting` reuses `comeBack`, `joinHere` and `localReceipt`; already present people stay, available people join, unavailable people are accounted for. A pending appointment is respected: time and named venue if known, with no automatic clock skip, transfer from another town, money, consent, or private-scene change. No new AI calls, prompts, loose truth filters, or state fields.
- Regression fixtures are synthetic: the same group-meeting request and a GM that would redirect the player to ask the keeper and dance while waiting. Check first request, repeated request, early/late appointment, wrong venue, and mixed local/distant members. `server-meeting-check.mjs` 89 assertions; `server-presence-check.mjs` 309; `server-kept-word-check.mjs` 95. No production game, journal or live-model output accessed. A bare receipt is intentionally brief. All 164 non-browser checks passed, including the 1,800-turn truth soak (181 assertions); 827 rules and 476 character assertions, catalog, solo and campaign builds and staging preparation passed. The two focused scripts were rerun after final venue wording and regression additions. Connected Chromium/Worker and deploy remain for GitHub CI; no paid real-model test.

## 29 Dec 2026 — Nova, preferences that survive the conversation (`nova/solo-npc-preferences`)

- Integrated #344 and Flare's #342 shared ship market; client cache key advanced to 115, preserving Flare's changes.
- `npc-preferences.mjs` accepts short, explicit first-person EN/ES statements about ordinary foods, drinks, desserts, hobbies, simple recurring habits and likes/dislikes. The final quoted line must have unique validated attribution to a known, named NPC present both before and after; no summary, private moment, absent cast, cut or misvoiced narration, or mixed OOC turn establishes a preference.
- `socialContinuity.bonds[id].preferences` is optional and capped by seven fixed categories. Keep the first explicitly witnessed taste, allow a clear temporal update (now/ahora), and remove a directly reversed like/dislike only with an explicit update. The exact words are not Atlas canon, a commitment or a schedule. Old saves require no migration; the existing identity quarantine also removes ghost bonds.
- A relevant preference competes for an existing NPC memory slot. The per-person four-memory maximum, system prompt, context budgets and model calls are unchanged; the existing packer can omit it under pressure. Relationship cards show the original quote in a collapsed Tastes & habits section (ES/EN).
- `npc-wishes.mjs` now also considers a present familiar noncompanion with at least five recorded interactions and trust of at least two, not currently hired. Existing pulse, daily cooldown, quiet-scene exclusions, truth gate and request priority remain. No money, items, travel, consent or obligation created.
- The grammar is deliberately restricted to everyday vocabulary; novel regional foods, implicit tastes, and many natural phrasings may not be captured. Only one memory per category, not a complete personality biography. No real model tests or private saves/journals. All 160 non-browser check scripts passed on the integrated tree (the search latency benchmark failed under parallel load only, then passed on an isolated rerun at 5.5 ms EN / 3.8 ms ES). This includes 84 new preference assertions, 160 no-dead-end assertions (58 requests in 70 tries), and the 1,800-turn truth soak (181 assertions); 827 rules and 476 character assertions plus catalog, client and staging preparation passed. Local connected Chromium/Worker test not run (Wrangler unavailable); GitHub CI must pass before merging.

## 29 Dec 2026 — Nova, ordinary personal wishes (`nova/solo-npc-wishes`)

- #343 passed GitHub Atlas checks and merged; this work includes its exact merged tree.
- `npc-wishes.mjs` chooses one present, known companion's optional personal wish (a walk, friendly game, rest, existing trade practice, known-family visit, celebration of a recent completed quest, or choosing a gift for a known cordial NPC). Temperament affects ordinary choices; family and gift require save-local evidence, no secret-tie disclosure or invented relatives. Rotation shares opportunities; once a wish was actually voiced, no other wish that day from that person.
- The existing quiet public scene pulse alternates with the existing pair exchange, never adds a second beat, and yields to specific requests, private/romantic scenes, business, law, fighting, checks, pending offers, already-scheduled initiatives and absent cast. No new calls, prompt templates or budget. Only a short first-person attributed line matching the intended activity can be remembered; no unused cue becomes a fact.
- `socialContinuity.bonds[id].wish` is an optional bounded last **expressed** wish (kind, exact line, day, turn), not a pending quest or commitment; displayed on the relationship card in the story language. Old saves need no migration. A wish never selects an action; it cannot authorize money, travel, purchases or a promise. The existing truth gate also rejects a companion departure recognized by the existing presence parser in a wish-only pulse, before the prose is used for presence; if anything is cut the wish is not persisted. Ordinary actual departures outside that pulse are unchanged.
- Tests: `server-npc-wishes-check.mjs` (70 assertions including EN/ES actual engine-to-prompt delivery, rotation, family evidence, ambiguous attribution, same-day cooldown, absent/private/commerce exclusions and a fabricated departure). All 159 non-browser checks passed, including the 1,800-turn truth soak (181 assertions), plus 827 rule and 476 character assertions, catalog, client and staging preparation. The grammar is intentionally conservative; implicit or unusually phrased wishes may not be remembered. Live model, production deployment and local browser not verified. No private saves or journals.

## 29 Dec 2026 — Nova, emotional autonomy between NPCs (`nova/solo-npc-emotional-life`)

- #337 (identity) and #341 (voices and public NPC exchanges) both passed GitHub Atlas checks and were merged. This branch includes their exact merged tree. Production deployment not independently verified.
- `npc-exchange.mjs` requires **two mutually directed, adjacent, attributed quotes** from met, present NPCs in the final narration before a model `npc_tie` proposal can alter rapport. A unique vocative or explicit named attribution in the adjacent gap establishes the direction. No ambiguous names, independent replies to the player, missing quotes, summaries, or duplicated labels. Existing adjacent dialogue and travel counts describe shared presence, not evidence of friendship.
- In `social-continuity.mjs`, optional save-local `discord` holds a witnessed unresolved tension independently of the numerical rapport; ordinary warm talk does not erase it. An explicit apology followed by explicit acceptance in the other person's directed line can clear it, even on the same day without awarding another point. `repairedAt` supports a brief civil aftermath, not instant full trust. One numerical tone adjustment per day remains. The public pulse leaves room for respectful distance rather than repeated apologies. No private, intimate, cut, misattributed, OOC or restored scene may change pair tone.
- Relationship network shows unresolved disagreement or the last accepted apology (EN/ES); old saves remain valid without either optional field. No new romance, consent, commitments, money, or NPC location/presence fields. No added AI calls, system prompt, or budget changes.
- Tests: `server-npc-emotional-life-check.mjs` (50 assertions, including engine EN/ES parallel replies, tension and same-day accepted repair). All 158 non-browser checks passed, including 1,800-turn truth soak (181 assertions); 827 rules and 476 character assertions plus catalog, client and staging preparation passed. The evidence grammar is intentionally conservative: ambiguous or implicit dialogue may be missed. Actual-model behaviour, production saves and local browser were not tested. No private save/journal data.

## 29 Dec 2026 — Nova, distinct voices and life between companions (`nova/solo-npc-social-life`)

- `dialogue-voice.mjs` retains canonical portrayals and serious registers; improvised speakers with the same temperament gain a stable cadence based on identity, not a new backstory or catchphrase.
- `social-continuity.mjs` supplies a short, optional exchange between two **present, met** NPCs: a pair with witnessed exchanges/shared travel, or two current companions who can start with first impressions. Tone comes from the witnessed tie; pair rotation gives other companions room. No automatic friendship or romance, no invented shared incident or retroactive memory, no secret-tie disclosure. Existing social initiative no longer claims an old joke already exists.
- The existing quiet public scene pulse (every fifth beat, no recent progress) selects the pair in place of its ambient text/roll, never when a different initiative already owns the slot. Deliberately narrow EN/ES passive-action cues, not questions, requests or mixed actions. Existing scene, private/romantic, check, commerce, law and travel exclusions remain authoritative. Not a separate filter or model call. No prompt templates or budgets changed; no state schema changes.
- `server-npc-social-life-check.mjs`: 42 assertions, including actual engine-to-prompt delivery in both languages, distinct same-temperament cues, pair rotation, secret ties, blocked requests and no extra model calls. All 157 non-browser check scripts passed, including 1,800-turn truth soak (181 assertions); 827 rule and 476 character assertions, catalog and client/staging preparation passed. The cue is optional; it does not guarantee the real model produces the desired lines. Live model samples and local browser/deployment remain untested. No private save or diary material.
- Identity work stays separate in #337. Integrated Flare #340; test-merge clean.



## 29 Dec 2026 — Nova, NPC identity and household speech (`nova/solo-npc-identity`)

- Kafeii observed a parent's line attributed to the daughter and lexical fragments in Relationships. No player save or transcript has been committed; tests use synthetic dialogue.
- `npc-names.mjs` owns the narrow EN/ES invalid-name vocabulary; `continuity.mjs` rejects it both when parsing names and when registering a named improvised person, including journal recovery. An actual unnamed stranger can still be registered by role and later introduce themselves.
- `truth.mjs` quarantines an unestablished improvised record bearing an exact invalid name and generic role: keep its ID and memory, remove it from the live cast and social list, discard its derived social activity and clear invalid focus. Preserve real unnamed actors, family, named people, party, agreements, bonds, possessions, contacts, debts, notes, ties, occupants, combat and explicit player history. A read-only view hides the ghosts on refresh; a normal turn persists the repair. No direct edits to private production saves, no deletion of journal entries. Protected ambiguous records require player confirmation.
- `household.mjs`: stable save-local names from the reserved NPC pool for relatives whose actual names were not established, with their original role as an alias. Retain names already told; never create Atlas canon entries. Existing household visits get names on the next normal turn. The attribution path resolves explicitly named family roles or a narrow continuation where a parent speaks of their child and the child reacts afterward. No guessing absent people; unrelated or ambiguous dialogue stays as given.
- No new AI calls, prompts, or required state fields. 38 new EN/ES assertions cover false names, protected real people, persistence, family naming and voice. All 153 non-browser Node checks passed (including 1,800-turn truth soak); the focused household and identity checks were repeated after the final small adjustments. Catalog and site preparation passed. Old transcript labels are not rewritten. Live model and production data remain untested.

## 29 Dec 2026: Flare, a kept word (`flare/solo-kept-word`)

Kafeii: make sure it does not happen again. The cause was wider than one name: of 23 ordinary things a player may state in an aside about their people ("Dessa is left-handed", "Nell y yo estamos casados"), 18 were answered "understood" and gone sixteen turns later. Now none are.

- **`stated.mjs`:** a plain statement in an aside about somebody of the save, or the player's own character, goes to the notebook by itself, with one line saying so. It can be read and removed in the Journal. Questions, wishes, orders for the scene, conditions, and whatever the engine counts (coins, things, hours, places, who is here) are not facts and keep their own repairs. Nothing said aloud in the story is kept this way.
- Room for 100 notes of the player's (was 40); a full notebook is said, never silent. The GM is now given the notes about whoever is present, not only whoever is named.
- **Asked twice:** if whoever is named could come, they come, however it was worded. For anything else the engine did not manage, it says so itself, once, with a way out. Ordinary talk never triggers it.
- Nova: please do not answer an aside with a promise to remember; the server's line already says what is kept. No prompt text, model or budget change.
- Tests: `server-kept-word-check.mjs`, with a GM that always says "understood" and never helps. Not measured with the real model.

## 29 Dec 2026: Flare, days of the adventure (`flare/solo-days`)

- The HUD shows, under the time, the day of the adventure and how many days have passed (`#hudDays`, from `clock.dayOfStory`). Client only.

## 29 Dec 2026: Flare, Accounts in the journal (`flare/solo-accounts`)

- New journal tab, Cuentas / Accounts: credit by house and place, work paid and until which day, hired services, debts, and the last 40 movements. Client in `renderAccounts`, view in `playerView().accounts` and `.credit`.
- `server/lib/accounts.mjs`: optional `state.accounts {wages,log}`, validated; older saves open with an empty tab.
- Wages are read in the story for one person or several ("1 Ancla a cada una … por un mes de trabajo") and paid all or nothing. Before, "each" charged one share to a single bill. An amount that could be shared either way moves nothing and asks.
- "(hoy le pagué a X y a Y un mes de trabajo)" records without charging, and repeating it does not add time. A new real payment extends the time.
- Wages promised ("te voy a pagar…") were charged on the spot as a month of rent; work is no longer read as rent or as goods from a stall (`readWork`, `wagesPromised`). Somebody already paid is not hired and charged by the day on top.
- The GM sees `wages.paid` with the days left for whoever is present.
- An NPC memory no longer says "Received undefined Bits".
- Check: `node solo/tests/server-accounts-check.mjs`.

## 29 Dec 2026: Flare, real accounts with keepers (`flare/solo-tabs`)

- Credit left with an innkeeper lived only in the prose: the GM honoured it in words and the table charged the purse again. `server/lib/tabs.mjs` makes it state: `state.tabs [{npc,name,placeId,bits,turn}]`, optional, at most 12. Older saves are unchanged.
- Opened by leaving coins on account, by the keeper stating a balance after at least that much was really paid to the house in the last turns, or by the player's aside. No model decides an amount.
- It pays before the purse for what that keeper sells: food at the table, meals, a room, a service (`coverByTab`, an allow-list of effect reasons). Wagers, tips, gifts, market clothes, passages and debts stay on the purse.
- An aside about credit is a free local receipt: it sets the balance, returns coins already charged at the current table once, or says plainly that no credit is on record.
- New effect `credit_back` pays out only the exact recorded balance; `bits` still refuses any positive amount.
- The GM sees `credit.accounts`; the purse panel shows it. Known limit: a button's "purse too small" check does not count credit.
- Check: `node solo/tests/server-tabs-check.mjs`.

## 29 Dec 2026: Flare, asked three times, and forgotten corrections (`flare/solo-meet-fix`)

Kafeii wrote "nos encontramos con X y Y en el salón" three times and somebody present kept proposing to wait; and a correction about whether a person is a woman was answered "understood" and lost.

- **`meeting.mjs`:** who the player says is joining, joins, in the same turn. Before, only "me reúno con" was read: 16 of 19 ordinary ways of saying it failed in Spanish, 8 of 9 in English; now none of those do. Questions, plans for later, memories and quoted speech bring nobody. As a private note it is settled at once and free. Somebody in another town or at sea does not walk in: the player is told where they are.
- **`known-as.mjs`:** "X es mujer / X is a man", in a note or as narration, is kept on the person (`npc.knownAs`, this save only, validated) and sent every turn as `conversation.genders`, above lore, roles and earlier lines. Corrections still in the save's recent asides are recovered. A slip in finished prose is mended only where the pronoun cannot be anybody else's.
- Nova: when `conversation.genders` is present, it wins over the lore passage. No prompt text, model or budget change. The Atlas is not touched.
- Tests: `server-meeting-check.mjs`. Not measured with the real model.

## 29 Dec 2026: Flare, one market for all of a player's ships (`flare/solo-ship-market`)

Kafeii plans to run three sloops. Until now each ship sold as if the others did not exist. He chose a shared market, on condition that three still pay.

- **One ledger**, `holdings.sold`, read by every ship and by the player's own sales. Each sale is forgotten on its own after two months (before, a steady trade never recovered). The old `ship.sold` is still read until it runs out.
- **Captains of one owner tell each other** where they are going and what they mean to load next, and spread out. Voyages are settled in calendar order, so a day at a time or two years at once give the same result. With nothing worth making, a captain waits in port (free) up to two months before handing the ship back.
- **More to trade near Goldwind:** great-year wine, Silverport scent, Pearl Groove bells and Aurelion tool-rolls, at the Atlas's own prices, eight lots before the price falls. Everyday brightleaf sells three times as many.
- **The figure shown is what this ship adds**, with its sisters playing the same year. It goes down for each new ship, and none is offered below what letting it brings.
- Measured, sloops together from Goldwind, clean a month: one 11 Anchors, two 18, three 24½, four 30. The sums told beforehand were 11, 18½, 24 and 29.
- **For Kafeii to confirm:** how many lots a port takes before prices fall. No prompt, model or budget change.

## 29 Dec 2026: Flare, a ship must not be a losing bargain (`flare/solo-ship-fair`)

Kafeii: prices and charges must be fair, make sense, and an investment must not turn out a loss. Measured, #339 failed that: "close to home" **always lost money** with a coaster or an ocean merchantman (only the sloop had been measured), and the figures shown were gross.

- **Wages by voyage**, as `work-at-sea` says crews sign on: days at sea plus two in port. A moored ship costs nothing. The sloop's master draws 3 Anchors a month (was 4).
- **The Hall's bond** (`reckoners-hall`, `house-blackstrand`): proposed voyages, ships trading alone and let hulls sail insured. The premium is what a storm costs on average there, plus a quarter. A storm under bond never costs hull, cargo or purse. Sailing on one's own account from the travel list is still uninsured, and says so.
- **Everything shown is clean:** after wages, bond and rations; an empty crossing says what it costs and what the next one leaves. The crew is paid on the quay out of the sale.
- **The monthly figure is played out, not estimated:** `yearOf` runs the same captain for a year on a light copy (about 10 to 30 ms, cached). Nothing is offered that does not beat letting the hull, and an order whose year would end in a loss is refused with the coins untouched.
- **Let hulls** advertised a fortieth a month, but storms took nearly half of it. Insured now: a storm costs that Cycle's earnings only, so the figure is true within 6%.
- Measured, 150 saves per hull over two years: no loss at 6, 12 or 24 months. At 3 months a big hull is still on its first long voyage, with the money in the hold; the player is told.
- Clean a month, from Goldwind with enough chest: sloop about 4½ Anchors (let: 1), coaster 13 Orsals (let: 5), merchantman 35 (let: 25).
- **For Kafeii to confirm:** the premium's quarter for the Hall, two paid days in port, the sloop master's 3 Anchors.

## 29 Dec 2026: Flare, the captain decides (`flare/solo-ship-master`)

Kafeii should never have to work out a trade route. `ship-master.mjs`, on top of `ship.mjs`.

- **Proposals:** from any port, up to three voyages worked out by the engine from the published prices, the hold, the money and the next voyage after it. One tap (`voyage:<hull>:<port>`) loads, sails with the player aboard and sells on arrival. They are in the ship card, in the action list, and lead the story buttons when the player asks about the ship, hires somebody or lands.
- **Trading alone:** the captain takes the ship with a chest of the player's money and chooses ports, near home or wherever pays best, while the player lives elsewhere (days let go by included). Wages and repairs come out of the chest; profit reaches the savings at each port less the captain's tenth. "Que vuelva" brings it to where the player is, and the chest returns to the savings.
- **Somebody you know:** any present or travelling person of the save whose role, notes or memories say they know the sea can be asked to captain. Not children, traders, Atlas people, or anybody with a grievance. A companion leaves the party while the ship trades alone.
- **In words, with no extra GM call to decide:** "Oswin, elige tú el rumbo", "encárgate del barco", "contrato un capitán", "quiero que Nell sea la capitana". Somebody who does not know the sea is told so plainly.
- **For the GM:** `resolution.shipAdvice` (the captain's options, to be said in their own voice) and `resolution.shipOrder` (what was just settled). No prompt text, model or budget change. If the story makes somebody a sailor (role or memory), the engine notices.
- **Flare's inventions, for Kafeii to confirm:** the captain's tenth, two days in port, the sloop's hold is now 12 and the big ships' 300, ports take twice as much before prices drop. Measured over five years: a captain alone brings about 6% (sloop), 8% (coaster) and 5% (merchantman) of the hull's price a month, against 2.5% let.
- Tests: `server-ship-master-check.mjs`. Not measured with the real model. Known limit: a crossing is still one turn.

## 28 Dec 2026: Flare, a ship of one's own (`flare/solo-ship`)

A hull bought under Property can now be the player's to command, not only an investment. `ship.mjs`, on top of `holdings.mjs`; older saves and hulls that "sail for you" are unchanged.

- **Command:** name it (in the panel, or by christening it in the story), and its **cabin** becomes a personal place, private, that moves with the ship. The hull stops earning by itself. It can be given back or sold when the hold is empty and wages are paid.
- **People:** a crew (required to sail) and a hired captain, a real person of the save who lies where the ship lies. Wages by the day, settled each Coinsday **from savings only**, never the purse; what is missing stays owed and is paid with a button. More than a month owed and the crew will not leave port.
- **Sailing:** `travel:<to>:own` on every Atlas route, at the Atlas's rations (two Bits a head a day). Never on Graveday. "Zarpamos hacia Bastión del Sol" is an order resolved locally; if it cannot be done, the player is told why. A sloop only makes crossings of up to 10 days.
- **Trade:** 25 goods, bought where the `trade-of-…` entries say they come from and sold at those entries' prices (Goldwind a third above a common port, a tenth to factor and harbor). A port that has had enough of one thing pays less for two months.
- **Weather:** the server's dice. A storm costs a tenth of the hull (Atlas) and a quarter of the hold; a captain halves the odds or better; a Vanris storm-hull does not break. The GM receives the facts in `resolution.voyage` and may add no other damage.
- **The gate now knows the islands:** arriving at another town or port that the engine did not sail to is cut, on land and at the end of a crossing (this closes the gap listed in TRUTH.md). Dialogue, maps, paintings and memories stand.
- **Flare's inventions, for Kafeii to confirm:** lot and hold sizes, crew sizes of the smaller hulls, storm odds, glut, that furs, masts and tartan are sold at Greyhaven, Stormreach or Ironfort (Northreach is not a port in the route data), and the eight captains' names. They are save-local, not canon.
- Tests: `server-ship-check.mjs`, both languages. A full hold from Southhaven to Goldwind leaves about 8% of a coaster's price a month after wages, 4.5% for a merchantman. No prompt, model or budget change. Not measured with the real model. Known limits: a crossing is still one turn (no scenes day by day at sea); no insurance yet.

## 28 Dec 2026: Flare, the small things people give you (`flare/solo-mementos`)

A note, a flower, a ribbon or a shell somebody gives the player in the story is now really among their things. `mementos.mjs` reads it from the finished prose, just before the gate, so "you put the note in your pocket" is true and stays.

- **What counts:** a closed list of small things (flowers, note, letter, poem, drawing, ribbon, bracelet, handkerchief, shell, pebble, feather, button, figurine...). Given outright, or held out and then taken by the player. A refusal, a condition, a quote, a painting, a trader, a price, a precious material or an errand ("a letter for the captain") keeps nothing.
- **What it is:** a custom inventory item, "Note from Nell" / "Nota de Nell", with the phrase of the prose, who and which day. No price, no power. The words on a note are kept with it, when given or the first time it is read. Optional `item.memento {kind, npc, day}`, validated; older saves load unchanged.
- **One in a scene** (four turns apart). The giver remembers it. The player sees one line: "Among your things: Note from Nell."
- No prompt, model or budget change. Nova: no new proposal is needed; just let the giving happen in the prose, in the present ("Nell gives you...", "Nell te da...").
- Tests: `server-mementos-check.mjs`. Not measured with the real model. Known limit: only the listed things; something the player picks up alone is not kept.

## 28 Dec 2026 — Nova, three-adult shared romance (`nova/solo-group-relationships`)

- Based on #334, Flare's unified closeness gate. `private-group` is a real private interior with exactly two established adult NPC partners and the adult player; it is not consent. `closeness.mjs` alone opens/continues/closes: explicit shared invitation, separately attributed affirmative words from both partners in that reply, no hesitation, no paused or hurt partner. Neither a bond, a model cue, nor entering a room is agreement. Non-graphic romance and player-chosen fade only. An extra person, absence or refusal stops the shared moment; no automatic conversion to a pair.
- `history.intimate.participants` optionally records both NPC IDs (legacy pair shape unchanged); `truth.mjs` requires the exact present cast. Fade/aftermath and same-day memory apply to both, once per day. No private act details stored by the new field.
- Paid lodging now has an explicit "Go to your room with A and B" choice for two eligible established traveling partners, at the already-paid room's normal return cost (free). `lodging.secondGuestId` is physical occupancy, not consent; clears on leaving or absence, with the remaining guest preserved. Registered homes with resident host plus guest also support a group. Ordinary solo or pair return is unchanged; third-party guests are not auto-invited. Story-only homes remain public. A relationship between NPCs is still their separate tie; no forced commitment between them.
- `romance:group` explicitly invites both; plain EN/ES shared requests also work. The narrator's existing rule is replaced for this situation; system text is shorter, budgets unchanged, no new AI calls. False, incomplete, ambiguous, duplicate or unattributed agreement is rejected. Conservative phrase recognition may require the explicit invitation button and a clearer answer. Does not expand to four or more people, or to unregistered interiors.
- Tests: 80 new EN/ES synthetic assertions, including actual paid-room entry, private hosting, individual agreement, rejected cue, young/romance off, paused participant, either side stopping, fade memory, and leave cleanup. All 152 non-browser Node check scripts passed, including 1,800-turn truth soak; catalog current and site preparation succeeded. Existing pair and scene-boundary checks retained. No private saves or journals committed. Live model voice/quality and browser checks not measured here (no Wrangler available); no new live loop observed because no real calls were made.

## 28 Dec 2026: Flare, relationships and the private moment (`flare/solo-bonds`)

Includes Nova's #332 and #333, merged into this branch and checked together with it.

**P0, the authorization gap Nova reproduced, is closed.** `closeness.mjs` is now the only place that decides whether a private moment opens, goes on or closes. It needs, all at once and in the same turn: `relationshipSetting` private-two (a real interior, the two of them, nobody else); two adults, romance private, the bond not ended, nobody asking for room; the player wanting it in that line (an act or an invitation; not a question about the evening, a peck or a hug); and the other person agreeing in that reply, in their own attributed words or act. The model's `interlude` cue opens nothing by itself. A "not yet" from either side stops it at once, with or without a cue. The fade is only offered inside such a moment. An old save with a moment left open in public lets go of it (`truth.mjs`). Nova's case, in the street and at home, is a test.
- Nine older checks assumed moments could begin in the street, or on "I would like that". They now use `atHome` in `server-helpers.mjs`.

**Audit of what there was.** Good and kept: age protection, refusals and pauses, the morning after, keepsakes, private notes, secret ties. Superficial: eight temperaments shared one list of gestures, so a shy person could back the player against a wall. Missing: anger alongside love, jealousy, making up, asking for room, and any memory of which gestures really happened.

- `affection.mjs`: eight temperaments, each with ten gestures of their own (company and alone), humor, jealousy, hurt, making up, need for room and vulnerability; plus what affection is to them (words, touch, deeds, time). An act is not offered again until the others have had their turn.
- `feelings.mjs`: a pending hurt, jealousy or need for room, kept in `relationship.grievances`, a field every save had and nobody used. Love and anger are told together. An apology is heard at each one's pace. Jealousy only for what a partner saw. Hurt and unheard means no closeness: their limit counts like the player's. Attraction, trust, love, friendship, respect and commitment are read apart from fields that already existed (`tiesOf`).
- New saved field, optional: `npc.feelings` (gestures shared with their first and last day, what this scene already had, the last acts offered, the last matter made up). Never the act of a private scene.
- Open couples among NPCs have habits of their own; friends show it by who they are.
- DM Lab: twelve `bond-` scenes in both languages, built by the game's own rules (`lab-bonds.mjs`).
- `server-bonds-life-check.mjs`: 353 assertions. No new AI calls and no larger budgets. **Flare's gestures and phrasings are new writing, not canon.**

**Limits.** Consent is read from plain English and Spanish; when unsure, nothing opens. Houses reached only by the story (somebody's mother's house) count as public. Harsh words, jealousy and gestures are read by patterns and can miss an unusual line. Promises, confidences, nicknames and plans keep using what existed (`said`, `keepsakes`, notebook). Not tried with the real model.

**For Nova:** `prompt.mjs`, `narrative-director.mjs` and `scene-boundaries.mjs` are as you left them. A new gesture goes in `affection.mjs`; anything about permission goes in `closeness.mjs` only.

## 28 Dec 2026 — Nova, visible presence and responsive adult romance (`nova/solo-character-presence`)

- Based on nova/solo-rpg at #331 (6b39ab7); no changes to consent, age gates, romance/heart or engine effects. Ordinary affectionate words/gestures get a specific in-character movement or comment, grounded in bond, mood and setting; refusal still takes priority. Non-graphic only.
- CHA 18+ / modifier +4 draws attention from new onlookers, never guaranteed beauty, attraction, success or consent. STR 18+ / +4 is noticed when apparent, not equated with height. Existing familiarity, species and known-player handling remain; visible saved appearance is used without inventing measurements. Known NPCs need not repeat first impressions.
- Public Atlas projection and light Worker index expose only STR/CHA from exact named public folk/outlaw statblocks; no notes, combat data or ship stats. Azhani 18 CHA and Hellion 20 CHA/STR are grounded examples. Emma's publicly approved portrayal and looks apply, not an invented score. NPCs without scores retain their known descriptions. No canon edits.
- Reused existing bounded context, director tone and prompt rules; no new model calls, budget increase, playTurn guards or saved fields. Preserve first impressions and visible facts during first-stage stranger packing; very crowded scenes still obey existing caps. No private saves or journals committed.
- Offline: all 149 non-browser Node check scripts passed, including 32 new EN/ES character presence assertions, 47 director assertions, 6,144 public lore checks and 181 truth soak assertions / 1,800 turns. Catalog current and site preparation succeeded. No live model key; qualitative response and any live loop remain unmeasured. Browser suites not rerun: Wrangler 4.92.0 is not installed or cached here, and npm registry is outside permitted network; no client changes.

## 28 Dec 2026 — Nova, explicit relationship scene scope (`nova/solo-scene-boundaries`)

- Based on #331 independently of #332, to avoid making this PR depend on the character presence work. No new state fields, model calls, budget ceilings or loose playTurn filters. In the narrator's existing localScene context, `relationshipSetting` is computed from real interior and full present cast before prompt packing. Values: family (young person present), platonic (off or player not adult), public, private-company (alone or more than two together), private-two (one present NPC in an established interior). Privacy is a description of the setting, never agreement.
- System rules explicitly scope ordinary public/company affection, family/platonic interaction, and non-graphic private romance. A privacy cue requires explicit current agreement in private; aftermath only on an authorized player fade; never override a refusal or invent an act, presence, time or place. The shared rule and narration-style line are shorter than their previous versions (same budgets).
- DM Lab now has five additional EN/ES fixtures: public date, shared room, family company, private conversation without agreement, next morning. Existing privacy fixture now explicitly chooses a fade. Lab result rejects unexpected privacy cue even with no aftermath, and requires private-two plus explicit fade choice in its one authorized fixture. No real game or live calls.
- **For Flare — known engine authorization gap, not fixed in this narrator/Lab PR.** Existing `privatePartner` and `intimateWith` in romance.mjs do not require a real private interior; the narrative contract checks preferences, not actual agreement or location. Existing romance tests make public mock cues activate the fade button. Reproduced on a synthetic adult couple in the street: player `«¿Te gustaría quedarte conmigo esta noche, Nell?»`; mock `«Sí, me gustaría», dice Nell.` plus `interlude:"privacy"`. Actual result: setting public, lodging inside false, history.intimate set, romance:fade offered. No actual user save or paid model involved. Flare should unify eligibility/active scene and explicit consent in the domain, update relevant fixtures to establish privacy and agreement, keep ordinary affection working, reject fabricated cues and do not record a private outcome based on a model flag alone. Also align the existing romance_rule with system scope; it still includes wording about seeking privacy in public. Do not merge as a claim that the engine gate is fixed.
- Test status: 108 new scene boundary assertions (last focused rerun); DM Lab and 252 narrator assertions pass. All 149 non-browser Node check scripts passed (181 truth soak assertions / 1,800 long turns). Catalog and site preparation succeeded. No browser rerun (Wrangler unavailable) or live model evaluation.

## 28 Dec 2026: Flare, the gate reads what a sentence is about (`flare/solo-gate-fiction`)

- Answers Nova's audit of #325. All eight reproduced false positives now stay word for word, and the same words still go when they are a real false claim.
- **`fiction.mjs` (new)** decides two things for every guard: whether the words found belong to a world inside the story (a picture, song, dream, memory, comparison, metaphor), and whether a verb really takes that amount as its object. It reads grammar, not the kind of scene: there is no exception for romance.
- Used by `gate.mjs`, by the hour check of `narrator/review.mjs` and by `dropWrongHour` in `compound.mjs`. Nothing was added to `playTurn`. Prompts, the Narrative Director and the intimacy rules are untouched.
- Payments and income: the coins must be the object of the verb. "A kiss worth ten Bits" is a kiss; "a kiss and ten Bits" is a kiss and a payment. More ways of handing over coins are also recognised now.
- Items: parts of the body, things said or felt, and "your ..." are not loot.
- **Measured.** `server-gate-fiction-check.mjs`, both languages, both sides of each rule. After writing the rules, a first round of 40 unseen sentences: 13 of 24 legitimate ones kept, 12 of 16 false ones caught, so the rules were generalised. A second round of 40 new ones: 22 of 24 kept, 16 of 16 caught; the two misses were fixed. Truth soak: 1,800 turns, no lie shown or remembered, nothing true cut.
- **Limits.** It is grammar by patterns, so an unusual turn of phrase can still be misread either way; about one legitimate sentence in twelve of that second round was. "You walk away ten Bits poorer" passes. "You slip the note she wrote you into your pocket" is still cut: the pack would not have the note when the player looks for it. Letting the GM hand over small keepsakes is a design decision for Kafeii.
- **Not tried with the real model:** that spends paid calls and needs Kafeii's yes.

## 28 Dec 2026: Flare, no more chases (`flare/solo-no-dead-ends`)

- Kafeii asked that the apple pie never happens again with anything else. Measured first: of 44 ordinary requests (flowers, a book, a massage, the park, a cafe), 37 got nowhere in three tries when the GM did not help.
- The rule is turned round. The price list and the place list say what is special; **anything else ordinary can be had unless there is a reason why not.**
- `wants.mjs`: an ordinary thing or small service nobody priced is named, priced and offered by the engine, with the pay button first. Purchases at once; services and wishes the second time. Never a charge without a yes. Not sold: valuables, weapons, animals, people, buildings, ideas. **Prices are Flare's play values, not canon.**
- `trips.mjs` `namedAgain`: an ordinary place named twice is reached. The list for the first time is longer.
- `request-stall.mjs`: a wish said in other words, or with a "yes" in between, is the same wish; being liked more does not count as getting it.
- `server-no-dead-ends-check.mjs` plays all this with a GM that always says "try another stall". Add a case there when something new gets stuck.

## 28 Dec 2026: Flare, an apple pie can be bought (`flare/solo-small-buys`)

- Kafeii spent several turns trying to buy an apple pie: the price list has none, so the sale depended on the GM proposing a bill, and in the end the GM said it "did not have the action available".
- `treats.mjs`: the engine sells small baked things, fruit, sweets, honey, jam and cheese at once and at a fixed small price (pie 3 Bits, large 5). Only on a clear buying line; a wish still goes to the GM to price. **The prices are Flare's play values, not Atlas canon.**
- "Compramos la tarta y vamos a casa de su mamá" does both. "Busquemos otra pastelería" and "visitemos a la mamá de Nell" are trips.
- `withoutMachineTalk` also removes talk of actions that are not available. Check: `server-treats-check.mjs`.

## 28 Dec — Nova, narrative compatibility audit of #325 (`nova/solo-truth-narrative-review`)

- Read TRUTH.md at the merged branch, reviewed the gate, narrative director, private-moment/next-day memory and refusal paths. No prompt, intimacy, director, gate or truth implementation changes. Added EN/ES verbatim gate regression cases for legitimate gestures, limits, confidences, dialogue, promises, memories and a committed next morning; added engine-level assertions for a directed reply and a refusal in server-narrative-director-check.mjs.
- **For Flare — reproduced false positives in gate.mjs directly, at 11:00, 5-minute turn, no coins moved, interior, owned only rope.** Exact synthetic sentences that are cut (not reports from a live game):
  - `item`: “You slip your fingers into your pocket.” / “Metes los dedos en tu bolsillo. Nell se ríe.” (the fingers are part of the actor, not inventory; the Spanish laugh survives.)
  - `paid`: “You give her a kiss worth ten Bits.” / “Le das un beso que ella dice que vale diez Olas.” (metaphorical value, not payment.)
  - `gained`: “Nell gives you a kiss; her necklace costs ten Bits.” / “Nell te da un beso, su collar cuesta diez Olas.” (separate price mention, not money received.)
  - `time`: “Moonlight glimmers in the painting above the bed.” / “En el cuadro, las lunas brillan sobre el agua.” (depicted light, not the present sky; check the existing dropWrongHour path too.)
  - `item`: “You slip the note she wrote you into your pocket.” (possible legitimate incidental prop, but whether notes should be inventory is a design question; do not broadly exempt letters.)
- These are intentional audit findings, NOT new exemptions or assertions that current false positives are correct. Money, clock and inventory guard narrowing should be coordinated with Flare; keep real payments, false hours and fabricated loot blocked. The existing full suite includes the 1,800-turn truth soak and private-scene checks. No live-model calls or player save edits.

## 28 Dec 2026: Flare, one truth per save (`flare/solo-truth-audit`)

- Architecture audit asked by Kafeii. Read `solo/TRUTH.md` before touching continuity: causes, what decides each matter, numbers and limits.
- `truth.mjs`: one order of authority between place, interior, party, absences and conversation. `playTurn` is now a door around `resolveTurn`: it settles the save before reading it and before keeping it. No migration.
- `gate.mjs`: the final prose, its summary and the GM's notes are checked against what the engine committed before being shown or remembered. It runs after Nova's scene guard, which stays as it was. A cut the player was waiting for is explained in one line.
- Story corrections in an aside become the player's notes and strike the line they correct. Loops are counted by act, not wording.
- `server-truth-soak-check.mjs`: 1,800 turns with a lying GM. No new AI calls, no prompt changes. Intimacy and the narrative director are untouched.
- **For Nova:** a new false claim goes in `gate.mjs`, a new presence or place field gets a rule in `truth.mjs`. `server-narration-review-check.mjs` changed on purpose: a false payment or hour is now cut, not only marked.
- Not tried with the real model yet. Also removed leftover conflict markers from this file and `ROADMAP.md`.

## 28 Dec — Nova, scene continuity before narrator effects (`nova/solo-continuity-guard`)

- Live cast and named venue override old staging. Absent group assertions and explicit stale rented-room prose are removed before narrator-generated bills/wages; rejected prose cannot introduce a new NPC or proposals, and its summary is replaced. Both languages have regressions for the evening rendezvous, valid future references, and room staging. No save migration or additional AI calls.

## 27 Dec — Nova, a meeting tonight is not an immediate reunion (`nova/solo-rendezvous`)

- The shared inn was being treated as an instant reunion spot for companions away shopping. Store an optional `offDuty.appointment` marker using the existing `until` clock, with evening beginning at 18:00 when no precise hour was given. A group given the afternoon off or explicitly meeting tonight cannot automatically return before then; a visit to the shared inn at the due time (or a later turn there) reunites them. Explicit summons can change plans. Unscheduled shopping no longer invents an immediate reunion spot; older matching grouped departures cannot auto-rejoin early.
- Explicit wait for a group at the meeting spot advances to the scheduled time. A mention of tonight is not itself a summons. No party removal, extra payment or production save edit. `server-presence-check.mjs` covers the existing-save private correction, early inn exit, later reunion and explicit wait in both languages.

## 27 Dec — Nova, same-district story arrivals leave the room (`nova/solo-scene-position`)

- `go:story` commits a new scene even if district coordinates do not change. Close rented-room and personal-interior occupancy (including guest/invitation), and prior shop context; keep the paid booking. Previously `storyHere` hid the new destination behind stale private occupancy and the next turn could delete it.
- Current place/interior outranks older exchanges; a paid room with `inside:false` is not the player’s current scene. Regression in `server-trips-check.mjs` covers leaving the paid room for a house, retaining the booking and continued conversation in both languages. No live saves altered.

## 27 Dec 2026: Flare, several people part ways (`flare/solo-part-ways`)

- Two companions were meant to go shopping while the player walked home with a third. The GM kept them in the scene and, corrected in a note, could only apologise: "they still need to be separated from the group".
- `presence.mjs` only read one person at a time. It now reads lists and groups: "Didi y Merit se fueron de compras", "me despido de Didi y Merit", "solo Nell y yo", "Nell y yo regresamos solos", and in a note also "¿no que tenían la tarde libre?", "separa a Didi y a Merit del grupo".
- A note that only corrects who is here is settled at once by the server, free (`settleParting`). They stay in the party (`offDuty.stays`) and return when called, met, waited for, or found at the shared inn.
- Fixed on the way: "se quedan conmigo" was read as "se queda".
- Tests: `server-presence-check.mjs`. Server only.

## 27 Dec — Nova, pay several people in one action (`nova/solo-group-payment`)

- The ordinary payment reader used to reject two coin amounts. A narrowly parsed leading action or standalone line now maps each explicitly named amount to a unique present known non-shop NPC. Exact coin values in both languages; all-or-nothing debit, individual debt settlement and receipt memories. The rest of a marked roleplay line remains dialogue; no implied relationship, purchase or ownership. The server prints the actual handover. Missing funds, absent or duplicate recipients change no coins.
- `server-group-payment-check.mjs` reproduces the two-recipient mixed dialogue case and covers both languages, insufficient funds, missing and duplicate recipients, rejecting questions and conditional/quoted payments. No production save edited.

## 27 Dec 2026: Flare, the purse shows the coins one carries (`flare/solo-real-coins`)

- Kafeii changed coins and saw nothing: the large figure was the value in the chosen unit ("7 Orsales"), and the real coins (49 Anchors, 111 Tides, 1,015 Bits) were in the small print.
- When coins are tracked, the sheet and the top bar show those coins; the unit picker now gives the small "Equivale a ..." line. Untracked purses look as before.
- "(cambia todo a Orsales)" works as a private note, anywhere.

## 27 Dec 2026: Flare, an exchange told but never made (`flare/solo-coin-fix`)

- Kafeii's exchange was told by the GM just before coin changes in words went live. The note asking to put it right got "I cannot edit the coins".
- A private note now does it, free and anywhere: "(no se actualizaron las monedas en mi inventario)" finds the exchange in the last replies; "(-2 Orsales, +10 Anclas, +50 Mareas, +500 Olas)" or "(quita 2 Orsales y pon ...)" says it outright. Both sides must be worth the same, so no coin is ever created, and one already made is not repeated.
- Tests: `server-coin-change-check.mjs`. Server only.

## 27 Dec — Nova, arrive and let the world breathe (`nova/solo-living-scene-v2`)

- A resolved arrival is derived from the actual new district/venue/story place, never model prose. It reaches the narrator as a resolved fact and the client as a bilingual arrival label (v107). No changes to fares, travel times, private scenes or saves in production.
- A narrow bilingual walking continuation can finish an immediately preceding explicit, still-ongoing free route to a known destination. No recovery from hypothetical/quoted/arrived prose, pending transaction, private scene or stale exchange; no paid travel, new invented destination or arbitrary relocation.
- Every fifth calm public scene beat without recent structural progress can prompt one observable background happening (using the existing Atlas table or NPC initiative when possible). The player gets their answer first; no forced time skip, mechanical effect, departure, task, relationship change or extra model call. Private/romance, business, quest, combat, check and correction rules win. The narrator is encouraged to ask a single necessary question rather than having everybody interview the PC. No new save fields.
- Regression coverage in `server-scene-flow-check.mjs`: both languages, actual arrival, continuation and rejection of hypothetical travel; periodic calm pacing. Model-independent tests do not guarantee live prose compliance.

## 27 Dec 2026: Flare, coins changed in words (`flare/solo-coin-change`)

- Kafeii asked Didi to change 2 Orsals outside the Reckoners'. She agreed and got the sum right, but only the bank panel could move the coins.
- New `coin-change.mjs`: "cámbiame 2 Orsales por 10 Anclas, 50 Mareas y 500 Olas", "un Orsal en Anclas", "todo a Anclas", or "cámbiame eso" and "sí, dale" after it was agreed in the last exchange. In the Banking Quarter it happens before the telling, and the server prints it. In parentheses it is free.
- Both sides must be worth the same and the coins must be in the purse. Otherwise, or elsewhere, nothing moves and the GM is told so (`resolution.coinExchange`).
- Tests: `server-coin-change-check.mjs`. Server only.

## 27 Dec — Nova, personal promises that survive the scene (`nova/solo-personal-promises`)

- Reuse `history.notebook` rather than add another ledger: an explicit, ordinary-life personal promise can carry `personal:{npc,from}` and an optional `dueDay` (only explicit tomorrow). Captured from the committed turn and present addressee; NPC pledges require an attributed quote in a one-on-one encounter. No inferred consent, payment, service, travel, trust effects or private-scene changes.
- Scoped notes are recalled for the actual addressee after cast filtering, not for other NPCs; the prompt says to keep details discreet in company and never let reminders take over the answer. Existing generic notebook and legacy saves remain valid. Never close a scoped promise from a model proposal alone: the owner opens/closes it in Journal → Notes. A due day is not a failure; the game does not punish or advance the scene automatically.
- Client v106 shows due day on open notes. The narrow bilingual detector deliberately skips ambiguous, conditional or commercial lines; the general GM notebook remains available for other plans. No retroactive inference.
- Tests: `server-personal-promises-check.mjs` (also imported by `server-ties-check.mjs`), both languages, capture, date, deduplication, scope, manual completion and existing notes. Integration checks assert real addressee recall vs other NPC, no location change or charge. Local parser/validation checks passed; verify full CI and live behavior before calling the integration proven.

## 27 Dec 2026: Flare, bonds that grow and more to do with free days (`flare/solo-bonds`)

- **Why the numbers barely moved:** the only source was a GM proposal, one point per person and story day. A save with hundreds of turns in a few story days stayed near zero.
- **Shared life now counts by itself** (`growBond` in `social-continuity.mjs`): encounters raise trust and affection, journeys raise respect, by steps, once each (`bonds[id].grown`). Old saves catch up on the next contact. No growth while trust is negative; Atlas people gain no affection from time alone; neighbors stop early. GM nudges: up to three a day per person, four turns apart.
- The card shows what is missing for the next point. Nova's labels and date editor (#310) are untouched.
- **Free days**: practise a skill, spend time with someone, gather rumors, go carousing, besides resting and working. Happenings from the third day on (`downtime-events.mjs`): coins, name, a bruise, a moment with a companion; none repeats within the last eight.
- **Practice** (`practice.mjs`, `state.practice`): ten days +1, thirty +2, added to every roll of that skill. Bounds in `rules.mjs` widened by two.
- Rumors are the Atlas's own, near ones first, never one already discovered.
- **Flare's inventions, for Kafeii to judge:** the 21 happenings (no names, no canon), the steps, and drinks at 1 Bit a night for rumors and 4 for carousing.
- Tests: `server-bonds-growth-check.mjs`, `server-downtime-check.mjs`. Not yet played with the live GM.

## 27 Dec 2026: Flare, days let go by (`flare/solo-downtime`)

- Kafeii does not want to play every day one by one. New `solo/server/lib/downtime.mjs`: rest or work for 1 to 36 days, until Coinsday, or until the next fixed feast.
- **Panel** "Dejar pasar los días" (Actions pane, plus a quick shortcut): choices `downtime:<n|coinsday|feast>:<rest|work>`, local, no model call. "Que lo cuente el DM" sends the same thing as an ordinary turn with a note of what the player does.
- **In words**: "Dejo pasar 5 días entrenando con Nell" is told by the GM as a short montage (`resolution.downtime`), figures printed by the server. A private note, "(adelanta tres días)", is free.
- One pure plan (`planDowntime`) is shown, charged and told. Rest pays a shared bed per night unless the player has a home or a paid room there. Work pays the Atlas's monthly wage for the character's own trade, bed and board included. Reckoners' accounts and property income are settled for every Coinsday crossed.
- It stops early for a debt that falls due or when the purse runs out, and refuses in a fight, a pending roll, or before the law.
- The light Worker index now carries the fixed feasts (`solo/data/build.mjs`). The full projection had them, the live server did not.
- **Flare's reading, for Kafeii to judge:** wages by trade (day laborer 1 Anchor a month, sailor and guard 1.5, artisan and healer's assistant 2, clerk, scribe and counter clerk 3); three days clear bruised, shaken and seasick, ten days of rest clear wounded.
- Tests: `server-downtime-check.mjs`. Not yet played with the live GM.

## 27 Dec — Nova, companion labels and relationship dates (`nova/solo-bond-dates`)

- Client v103 labels neutral relationships using actual party membership and existing partnerships. No stat, romance gate or NPC tie changes.
- Correct the current stage date from the card via the versioned owner-only contacts editor. An existing couple, same stage and a valid story day are required. No invented first meeting date or automatic save rewrite. Tests in server-ties-check and ui-browser-check.

## 27 Dec 2026: Flare, the GM hears the Coinsday accounts (`flare/solo-accounts-told`)

- Real GM test: the payment was right, but the GM had just written "you have received no payment". The accounts are closed after the telling.
- `resolution.accounts` now carries the same lines, worked out on a copy of the state before the GM writes. The real ones still close on the final clock.
- Tests: `server-holdings-check.mjs`. Server only.

## 27 Dec 2026: Flare, a wait before a line of talk (`flare/solo-wait-and-talk`)

- Real GM test: "Espero una hora. \"Ceryn, ...?\"" was read as talk and the clock moved one minute.
- `minutesBeforeTalk` in `scene-time.mjs`: when the player's own act fills time and a line follows, that time goes by first. A wait only promised, asked or spoken ("le digo que espero una hora") still counts as talk. "Hasta después de la campana del mediodía" is understood.
- Tests: `server-evening-check.mjs`. Server only.

## 27 Dec 2026: Flare, signing the deed where the story agrees (`flare/solo-live-check`)

- Real GM test with property: the seller agreed and no coin was lost, but the player had to guess that the purchase lived in the Properties panel.
- `storySale` in `holdings.mjs` reads the last exchange. When it is a sale of something sold right there and affordable, `view.properties.sale` puts one button first in the story: "Compra: Un balandro de pesca · 4 Orsales". Only that button moves coins, after its confirmation.
- The GM gets prices in words ("15 Orsales", not 15000 Bits) and where hulls are sold, also while the player is still elsewhere in Goldwind.
- Text after a speech card no longer starts with a space (`tidyBeats`).
- Tests: `server-holdings-check.mjs`. Client `alpha.mjs` v102.

## 27 Dec — Nova, authorizing wages (`nova/solo-guide-pay`)

- A companion’s occupation and a duration do not authorize wages. Require an explicit hire or service payment in the same clause as the duration. Keep a quoted hire with its worker. EN/ES regression in server-deals-check.
- No changes to historical saves. A one-turn Retcon restores both purse and prior service when available.

## 27 Dec — Nova, inn and companion errands (`nova/solo-inn-whereabouts`)

- Protect the player’s venue from clothing errands addressed to companions, including short assent to the reply. Test the actual tavern exit, return to the counter, and explicit player travel in both languages.

## 27 Dec 2026: Flare, houses, workshops and ships that pay (`flare/solo-holdings`)

- Kafeii asked for property that earns. `solo/server/lib/holdings.mjs` owns it: `holding:buy|sell|use` choices, settled locally without a model call, like the bank.
- From the Atlas: every price, the rents (`houses-and-rents`, `price-list`), rent collected each Coinsday, repairs at a tenth of the hull, the journeyman's wage. **Game design by Flare, not canon:** a hull leaves a fortieth of its price in an ordinary month after wages, a workshop takes 5 Anchors a month (175 Bits in a town), the 2d6 bands, resale at nine tenths, the towns and ports with a market, the limit of 12.
- Where: houses anywhere in Goldwind, a workshop in eleven towns, hulls at the Sentinel Docks and in seven ports, the Vanris storm-hull in Stormreach only.
- `runHoldings` pays at the noon bell of each Coinsday into the Reckoners savings. Repairs come out of later earnings, never out of the purse.
- "Live there" makes a personal place of kind `home`. The Commons now counts as a district for personal places.
- The GM gets `properties` (what is owned, and real prices when the player talks of buying). It never moves coins. The old note that told the GM the investment books were not active is corrected.
- Tests: `server-holdings-check.mjs`; the panel checked at 390 px. Client `alpha.mjs` v101, `alpha.css` v49.

## 26 Dec 2026: Flare, the captain, the gentleman and the room in the game (`flare/solo-atlas-captain`)

- `main` merged in: 713 entries. The GM now knows Captain Farlight, Sebran Wellgrace, the room over the sail-loft and Didi's fee, with their walls as private lore. What was lived in a save still wins.

## 27 Dec — Nova, shopping without the player (`nova/solo-shopping-party`)

- After the invitation, an explicit party departure at the inn uses offDuty and the existing group wait. An optional named handover is a single gift, never a purchase. No inferred spending or inventory change. A served table with nothing pending permits the wait.
- EN/ES coverage in server-ties-check includes insufficient funds, unknown recipient, repeat while away and reunion.

## 26 Dec — Nova, asking someone else to take friends shopping (`nova/solo-shopping-request`)

- A social request to take others shopping keeps the group here. Resolve the addressee using the request clause, a directed glance and an established partner where unambiguous. Let them answer before any separation or purchase.
- EN/ES server-ties-check covers the change of speaker at an inn, packed prompt, money, group and inventory. Direct price questions still use the market.

## 26 Dec — Nova, journal-backed table corrections (`nova/solo-table-journal`)

- The same explicit meal review now reads up to 160 committed turns of this save and timeline. Stop at a break in the visit or the last successful review. Match each single generic delivery to its actual negative delta and dispute. No narration or claimed credit amount determines a refund.
- Server-deals-check exercises the API with two old disputed deliveries, expired short history and a second request. The correction is local and does not require narrator funding.

## 26 Dec — Nova, duplicate meal charge (`nova/solo-prepaid-table`)

- A private or spoken correction about a paid meal drops pending generic meal lines, leaving other courses alone. No free delivery. A request to bring the paid meal should not queue another.
- Legacy review via "(Corrige el cobro duplicado de la comida)" or "(Reverse the duplicate meal charge)" checks a separate bill and a subsequent single generic delivery right after an OOC turn at this inn. Only confirmed outcomes authorize a credit. No narrator-supplied amounts. Tests in server-deals-check and server-table-orders-check.

## 26 Dec 2026: Flare, walking to people the story has placed (`flare/solo-walk-to-them`)

- Verified live on the test save: a job accepted and done now pays the player (+5 Bits) and the employer stays an employer.
- "Camino hasta donde están las pescaderas" used to be answered with directions. `groupOf` reads the trade, `toldPlace` finds the one district the story named beside them (last replies, then the journal), and `walkToThem` takes the player there. One of them answers, through `awaited`.
- Two districts named together, or none, settle nothing: the turn goes to the interpreter as before.
- Whoever is told goodbye is no longer read as invited along (`parting`).
- Test: `server-real-dm-check.mjs` (EN and ES).

## 26 Dec 2026: Flare, who works for whom (`flare/solo-deal-direction`)

- Real GM test, turn 17: an NPC offered 5 Bits for a job, the player said "De acuerdo", did the work and asked for "Mis 5 Olas". The local agreement reader took it as the player hiring her: 5 Bits charged and the employer joined as a companion.
- `worksForThem(text, before)` in `wages.mjs` tells the direction of a deal. When the other side offered the pay, or the player asks for theirs, `agreementFor` stands aside. An explicit hire ("te contrato", "I will pay you") still works as before.
- `claimsPay` opens the wage rule for "Mis 5 Olas, por favor". A message that holds the whole job and its hours goes to the narrator, which pays through the `wage` proposal.
- Test: `server-real-dm-check.mjs` (EN and ES).

## 26 Dec 2026: Flare, first test with the real GM (`flare/solo-real-dm`)

- Kafeii authorized up to 5 USD. Fourteen turns in a new save of his ("Prueba Flare"), 0.79 USD, 5.6 cents a turn. No other save was opened.
- **Good:** the voice, wages by the Atlas, the full name of Merit, the fishwives as a lead, and Nell quoting a grandfather mentioned eleven turns before.
- **Fixed** (`compound.mjs`, check `server-real-dm-check.mjs`):
  - "Goodbye, A." *I walk back to the docks* "B, tell me...": only the goodbye happened. A walk to a district inside a longer message is now taken, and whoever is spoken to on arrival answers. "I go there and look for A" meets A in the same turn when the lead was there.
  - "Whoever pays the crews" was mentioned four times and never came. Gone to, looked for or waited for, an ordinary person known by their role is now met in that reply (`resolution.awaited`). Culprits and mysteries are left alone.
  - Checked again with the real GM: a question said aloud ("Deal?") had switched the rule above off. Only what the player does is read for it now.
  - A contact's lead pointed at the first district of the list. It now follows the contact's own notes, then the Atlas.
  - The GM added a walk's hour twice ("Son las diez" at 9:38). `resolution.clockRule`, and a wrong hour told as narration is dropped.
  - "11 de Albatros, en Ezra": birthdays reach the GM as "11 de Ezra (signo: Albatros)".
  - The Threadgolds speak of Didi by name only, unless the save already knows more.
- **Cost:** the rules are already read from the cache. What costs is the part that changes every turn, so there is no easy saving left there.

## 26 Dec 2026: Flare, Merit's full name in the game (`flare/solo-merita`)

- `main` merged again: Didi and Merit's newest entries and the family name. From Kafeii: in the game too, her real name is Merita Threadgold (Hilodoro) and Merit is what people call her.
- `loreFor` in `engine.mjs` now matches people of a save to Atlas folk by alias as well as by title, tells the GM the full name, and brings the entry when somebody is asked their name, family or birthday. What happened in the save still wins.
- Check: `node solo/tests/server-atlas-sync-check.mjs`.

## 26 Dec — Nova, help when stuck (`nova/solo-frustration`)

- The third scene button opens a local search over actual actions. It starts with the draft or a recent free action and shows available reasons and checks. No action, diagnostics or report is sent on opening. Choosing follows the ordinary confirmation flow. Short payment retries now count in the existing scene detector.
- A separate one-turn direction requests a concrete hint about the last turn. It uses the previous same-site attempt as context only. Never treat it as the exit signal. See server-told-check and ui-browser-check.

## 26 Dec — Nova, social recall (`nova/solo-social-recall`)

- Existing personal NPC memory holds short ES/EN disclosures to a focused listener. A quiet ownMove can use one in a one-on-one scene, or engage a present acquaintance on the strength of witnessed rapport and journeys. No extra narrator call or changes to intimate state.
- Secret ties remain player-authored per save. An attempted hint has a cooldown even when skipped. Only a cue naming both in one passage counts, and opening requires an affirmative admission naming the other. These text checks can miss paraphrases.
- Coverage in server-social-continuity-check and server-ties-check.

## 26 Dec — Nova, wait for the group and recover invalid turns (`nova/solo-wait-recovery`)

- A free wait until the group arrives, including a private pacing note after a brief wait line, uses the existing local join transition for companions temporarily apart in the same town. No new people or generated reply. See server-presence-check.
- Both narrator validation errors already released the lease before writing. Return notCommitted so the client keeps the draft and offers editing or the same retry. Provider usage can still apply. No save migration.

## 26 Dec 2026: Flare, the game's Atlas brought up to date (`flare/solo-atlas-sync`)

- `main` merged into `nova/solo-rpg`. The game had 696 of the Atlas's 710 entries; it now has all of them, and every later edit. Each solo change to `entries*.json` was already on `main`, so `main`'s files were taken whole. No reference held by an old save disappears.
- **Do this again whenever `main` gains entries**: merge `main`, take its `entries.json` and `entries_es.json` after checking that the solo branch holds nothing newer, run `node solo/server/prepare-site.mjs`, then the checks.
- Ages: everybody the Atlas gives an age under eighteen (Pip, Tavi, Andy of the Lodge, Ivo and others) is now protected by entry, as Didi was by name. `learnAges` in `romance.mjs` reads it from the Atlas, so new children need no code. Tob and Emmet by name.
- What was lived in a save wins: an Atlas entry that shares a name with somebody the player knows reaches the GM with that note. Local Nell answers questions about herself from her published entry (`loreFor` in `engine.mjs`). A birthday asked for goes first in the summary.
- `krysta-appraisal.mjs` read the Krysta article by line position; it now looks for the dark-glass line.
- Check: `node solo/tests/server-atlas-sync-check.mjs`. Simulated GM only.

## 26 Dec 2026: Flare, the Working Account in the solo RPG (`flare/solo-working-account`)

- Kafeii asked to invest and found nothing to press. The rules were already in the Atlas (`working-account`, approved 21 December, on `main`; the solo branch's copy of the Atlas does not have that entry yet). They are now in the game, in `solo/server/lib/working-account.mjs`: ten books, 250 Anchors to open and 50 in each book, 2d6 per book at the two Share-outs (last Coinsday of Idel and of Okram, noon), the Hall's tenth, the eleven agents with their gifts, the letters, taking money out free at a Share-out or in ten days for one in ten, and the "under 250" rule.
- Opened and managed in person in Goldwind's banking quarter, in Character > Bank. Dice are the server's own; the narrator never sets a result, it only hears about it (`reckonersInvestment`).
- Losses reduce the book; gains go to the savings, less the tenth and the fee. A corrected clock never repeats a Share-out.
- Two readings of the entry to confirm if they ever matter: a fee that nothing can cover comes out of savings, then the books; money leaving at a Share-out still works that day.
- Left for later: the black line, the Krysta checkbook and the black signet.
- Check: `node solo/tests/server-working-account-check.mjs` (EN/ES, includes the entry's own worked example). Simulated GM only.

## 26 Dec — Flare: paid for work done in the story (`flare/solo-wages`)

- Owner screenshot (another player's save): the GM admitted that four Bits had been earned and that it could not pay them. Only fixed harbor jobs and quests could pay the player. When an NPC paid in the prose, the engine removed the sentence as a payment that had not happened, so the NPC kept stalling.
- `wages.mjs`. When work or pay is spoken of, `wage_rule` lets the GM add `{"type":"wage","bits","npc"}`. The engine moves the coins if the person is here, the sum is 1–500 a day, and anything over 10 Bits had already been said in the story. Never twice for the same work.
- The player can also collect ("Oswin, pay me my four Bits", "(no me pagó)"): `wageRequest`. The figure is always the GM's, from the story or the journal since the last pay (60 turns); from an aside, up to 100 Bits. The player's own figure never counts by itself.
- Saves: optional `history.wages` (last 20) and `history.gained`. No migration.
- Bank panel: the investment account now says that it is registered in person at the banking quarter, and that it moves no money until Kafeii approves the Atlas terms. There are no such terms in the Atlas yet.
- `server-wages-check.mjs`. Not tried with the live GM.

## 26 Dec — Nova, remember GM diagnostics (`nova/solo-remember-diagnostics`)

- The client now remembers the optional diagnostic checkbox by save ID in this browser. Off by default. Only an on flag is stored. Other tabs update on change. No change to server data or pending request retries. Browser checks cover opt-in, a roll, and opt-out across reloads.

## 26 Dec — Nova, paying a separate lunch at the inn (`nova/inn-meal-payment`)

- At the counter, a simple payment after a single meal total takes the existing bill path before the old lodging receipt. After the old nights refusal or a board shortfall, retry with an explicit matching amount and meal. Check the original quote and rejected tender. Count servings of lunch and porciones del almuerzo in both languages. Added the missing spoken teens in both languages. See server-deals-check.

## 26 Dec — Nova, continue a named search (`nova/solo-find-person`)

- For known improvised people who faded from the active cast, allow an explicit local search at their saved site via returnToScene. Do not bring a remote, dismissed or scheduled NPC into the scene. Show a known district even for an away NPC.
- Read the last same-site player line for a follow-up on existing saves. Prefer the relevant action before unrelated reunions. No migrations or production save changes. Synthetic tests in server-presence-check.

## 26 Dec — Nova, find the innkeeper at work (`nova/solo-keeper-search`)

- Visit the actual saved keeper through the inn entry action when the player looks for them by name in this district. A counter request prefers the paid room's keeper. A previous search shows the name on the entry button. No new keeper, room purchase or forced reunion. Bilingual server-presence-check covers a courtyard, two inns, and a group farewell.

## 26 Dec — Nova, farewell and next conversation (`nova/solo-goodbye-focus`)

- A direct group farewell followed by looking for a known person is resolved together, including “when they leave” in Spanish and English. The group steps away temporarily. Only a physically present target can take focus. A remote contact gets a location hint if available. No fabricated speech.
- The out signal can recover the immediately preceding matching player action in the same place. Otherwise release stale focus and ground narration at the resolved location. Keep combat, guard, room and shop exits. No changes to saved schema, intimacy, or player data. Synthetic coverage in server-presence-check.

## 26 Dec — Flare: sleep, ordinary words and long games (`flare/solo-long-play`)

- Kafeii asked for a hunt for faults. About 1,700 random turns with a simulated GM found no crash, broken save, hidden charge or clock going back. The faults were in the words. A short version stays as `server-long-play-check.mjs`, with the same acts in English and Spanish.
- **Sleep** (`bedtime.mjs`). In a paid room, "nos vamos a dormir", "me acuesto a dormir hasta mañana" or "good night, Nell. *I put out the lamp*" let 5 minutes pass, so the GM could tell a morning while the clock said night. They now use the room's own rest. At nightfall a night ends at the first bell, otherwise eight hours. A nap is an hour. Outside an inn the night goes by without the recovery of a paid bed. With no room paid (`resolution.no_bed`) nobody sleeps at the counter.
- **Rooms.** Asking the price of a room anywhere in town answers it (it said "nobody here sells that"). "Alquilo una habitación para dos" rents. "Pago otra noche" from inside the room is told to be paid downstairs (`resolution.room_counter`).
- **Words.** "Juego cartas por 20 Olas", "raciones de viaje", "I order two beers", "I want to buy food", "I look for a healer", "I try to pick his pocket", "I get up and go down to breakfast".
- Includes #259 (a gesture after a line is not its owner).
- No migration, prompt, budget or client change. Not tried with the live GM.

## 26 Dec — Nova, notebook filters (`nova/solo-notebook-filters`)

- Client v95. Search note text with accent folding, combine type and completion filters, clear on save switch or successful addition. Filters live in the UI only. No engine or storage changes.
- Node syntax and isolated rendering checks passed. Browser regression added to ui-browser-check, pending Chromium CI.

## 26 Dec — Flare: what stays after a private moment (`flare/solo-morning-after`)

- **Gap.** When the player faded to black, the GM wrote what the two said afterwards (a confidence, a plan), the player read it, and it was never sent back to the GM. Private scenes also stay out of recall and of the memory archive, on purpose.
- **Now** (`night.mjs`): `npc.night = { day, text?, met? }` keeps only that `aftermath`, up to 420 characters in whole sentences, without any that names the act or the body. One per person, the latest. Leaving without fading keeps the day and no invented words. A no leaves nothing.
- **Used** in `romanceRule`: the same night; at the first meeting of the next three days, once, with a gesture by nature (`MORNING`, eight of them); and later only when the player speaks of it. With others present, nothing is said aloud. Never after a no, on the way out, in business or a fight, near a young person, with romance off or an ended bond.
- The fade also asks for a notebook `note` when a plan is made there.
- `rewindClock` now moves the dates of `bond`, `night` and `said` back with the clock.
- Recall, archive, budgets, models and client unchanged. No migration. `server-night-check.mjs`. Not tried with the live GM.

## 26 Dec — Nova, personal initiative (`nova/solo-emotional-initiative`)

- Replace an existing ownMove slot only for an established adult couple alone in a private interior, private romance enabled. The last confidence, apology or declaration can shape one optional follow-up within the next three story days. No assumed loose end, escalation or action. Direct questions, requests, pauses, ties in dates and newer refusals suppress it.
- Optional npc.said[k].offered marks a chance given to a speaking partner, never a claim the model mentioned it. A fresh statement resets that topic. Old saves load as usual. Keep the validator when deploying saves with this field. No changes to romance.mjs, model, calls or system text.
- Synthetic EN/ES engine scenario in server-psychology-check and isolated server-personal-initiative-check. No live narration or player saves.

## 26 Dec — Nova, dialogue rhythm (`nova/solo-prose-rhythm`)

- Based on Flare #268. No edits to scene state, romance, memory or consent. For free dialogue, prose.mjs checks up to four recent replies in the same scene for recurring narration and consecutive closing questions. Personal lines favor a direct answer with room for the player. Possible stops and pace changes suppress the hint.
- The optional rhythm field follows voice in the narration turn budget. Only fixed hints travel, with no additional calls or system text. May add a few input tokens when space allows.
- Run solo/tests/server-prose-rhythm-check.mjs. Lab fixture prose-rhythm uses a spare key and a promise in English and Spanish. Synthetic coverage only, no paid narration or live saves.

## 26 Dec — Flare: natural ways back to a paused scene (`flare/solo-resume-scene`)

- Follow-up to #266. Its matcher knew "Quiero retomar la intimidad" and missed "¿Seguimos donde lo dejamos?", "ven a la cama conmigo", "I'm ready now" and most natural lines. Blunt lines were lost too, because the matcher read them after they had been reworded.
- `asksToResume(text, {heard})` reads each sentence. Outright invitations count, as question or statement. Short ones ("ahora sí", "I'm ready") count only when the line or the last exchange was about closeness. A no, a limit ("solo dormir"), later, a memory, a dream or a doubt never counts. Something done now with a blunt word (`bold`) is the player's own step and counts.
- **Kept:** only the player lifts the pause, a kiss or "te amo" alone does not, and the partner's valid `interlude` is still required. New optional `said.refusal.asked` (turn): for two turns after asking, closeness from the player still belongs to that question. A new no clears it, and so does resuming.
- `RESUME_RULE` lets the partner be glad, unsure, want to talk or say not tonight, with no reproach, and begin again slowly from now.
- More pauses recognised ("mejor otro día", "can we just cuddle?", "I'm not in the mood"). In a scene under way "espera" or "estoy cansada" is enough.
- "Más despacio / slow down" is now `pace`, not a refusal: the scene goes on at that pace.
- No migration, prompt, budget or client change. `server-resume-scene-check.mjs`. Not tried with the live GM.

## 26 Dec — Nova, dialogue voices

- Branch `nova/solo-dialogue-voices` from #266. In free dialogue the resolved speaker gets a short delivery cue in `resolution.dialogue_director.voice`. Fourteen authored cues cover twelve approved Atlas identities plus local Nell and Oswin. Personal contacts use atlasRef. Never match display names. Others follow the eight existing natures. Adapts to narrator style and serious messages. No cue on a refusal, check, direction or ambiguous speaker.
- Pack voice only in spare narration space after journal, dialogue and actions. System text, limits, saved state, romance gates and provider call count unchanged. Optional cue adds a small amount of input when it fits.
- Two synthetic Lab fixtures share the ferry question. Compare reserved and playful runs using the same language, narrator style and model. Check the direct answer, distinct cadence, no forced departure and no invented facts. The 52 offline assertions verify cues and equivalent inputs across both languages and five styles. Actual listener recognition and live model quality remain unmeasured. Flare may continue work on intimate-voice independently.

## 26 Dec — Nova, NPC psychology and continuity

- Branch `nova/solo-npc-psychology` from #265. Per-person reply priorities use the existing eight natures, trust and journeys. Only the present addressed partner's prior emotional facts influence private relationship direction. The current message comes first. No extra model call or system prompt change.
- Extend #264's `npc.said` with optional bounded distinct day counts. Old entries retain first/last and count only known days. Never duplicate player text. A new refusal can carry `paused:true`. Quiet time expiry, ordinary affection and a narrator interlude alone cannot lift it. A clear new invitation from the player plus a valid partner response is required. Examples include “Quiero retomar la intimidad” and “I want to be intimate with you”. The bilingual invitation matcher is conservative and may miss paraphrases. Old saves with dated refusals alone do not establish whether the pair later resumed.
- Flare retains `heart.mjs` and `romance.mjs`. Changes in engine, intimate-voice, narrative-director and Lab. Synthetic EN/ES regression in server-psychology-check and new relationship-trust Lab scenario. No paid tests or production data edits. Follow up with prose profiles and measured live comparison.

## 26 Dec — Nova: Narrative Director phase 2 (scene progression)

- Branch `nova/solo-scene-progression`, based on merged #263 (`d43ed43`), then merged #264 (`b69f53e`) from `nova/solo-rpg`. New `scene-flow.mjs` scopes anti-loop signals by timeline, real location/interior and present interlocutor. Even two different venues in the same district or changing interlocutor start a new scope. Only committed turns update optional bounded `history.sceneFlow` and scoped request counters; older saves start safely without migration. Checkpoint restoration clears transient progression signals.
- Keep the existing short global reply history for household, rent, past facts and transaction readers; count only the current scene's appended replies for echo detection and narrator anti-loop guidance. No duplicated transcript. Removed the old inference that three free turns alone mean a stall. Repeated requests or replies get a small turn-only `resolution.scene_director`: resolve where authorized, give a real available step or precise blocker, answer the present subject, never invent a mechanical outcome or force a scene ending. Guard inferred onward acceptance against hesitation, refusal, questions and conditions.
- Added bilingual Lab fixture `scene-progress` and 68 synthetic regression assertions. Household, trips, transitions, loop and new scene-flow checks passed after preserving the existing global reply history. Full repository/server and Chromium CI required; partial scratch checkout lacks build artifacts and world-data helpers. No live provider calls, prices, budgets, client assets, canon or production save rewrites. `romance.mjs`, `heart.mjs` and prompt text untouched by Nova; #264 merged intact, with its 103 intimate-voice assertions passing alongside all 68 scene-flow checks. Flare retains parser ownership.
- Next: coordinate personal NPC motives and bounded emotional/relationship context, extending Flare’s existing `npc.said` instead of duplicating it, followed by prose profiles and measured bilingual DM Lab comparison. Do not equate synthetic compliance with live quality.

## 26 Dec — Flare: what is said between two adults keeps its meaning (`flare/solo-intimate-voice`)

- **Audit of `suggestive()` (asked for in #263).** It reworded any clause with a blunt word as desire. "No quiero tener sexo esta noche, solo abrázame" reached the GM as "no quiero que quede ni un dedo de aire entre tú y yo". Questions, memories, plans and whatever followed an "y / and" were lost too.
- **Now** (`intimate-voice.mjs`): only something done now is told in suggestive words. A no, a question, a request, a memory or a plan keeps its sentence, tense and person, with one quieter word. Clauses joined by y / and / pero / but are kept apart. "No puedo dejar de…" is not a no.
- **A no.** `refusesCloseness` reads the player's no or not yet. It ends the private scene, removes any `interlude` the GM adds, keeps it from starting again by itself, and replaces the whole romance rule with `NO_RULE`. The heart stays, so each nature takes a no its own way.
- **Answer first.** `lineHolds` names what the line holds (refusal, confidence, love, apology, question, request; kinds only, no copied text). When there is something, `romanceRule` asks for it to be answered and leaves out beats, `lead`, `heat` and first steps for that reply. This is the detail under your `dialogue_director`, which is untouched.
- **Voices.** Each of the 8 natures in `heart.mjs` has `answers` and `takesNo`.
- **Emotional memory.** `npc.said` = {love, confidence, refusal, sorry: {first, last}} in days, only with a bond and only for what the player said. From the next day it is one line in the rule. Nova: it is there for the persistent psychology to read; please extend it rather than keep a second one.
- Unchanged: adult and young-person gates, unwilling words, non-explicit register, fade as the player's button, budgets, models, client. No migration. `server-intimate-voice-check.mjs`. Not tried with the live GM.

## 26 Dec — Nova: Narrative Director phase 1 (dialogue responsiveness)

- Branch `nova/solo-narrative-director`, based on `b10d2a4` (#262). Owner's priority is romance and relationship scenes: the current player message deserves an actual reply from the depicted person before any rotating cue, compliment, new topic or initiative.
- New pure `narrative-director.mjs` produces a bounded, turn-local `resolution.dialogue_director` with the actual present NPC ID; resolve after cast changes. Explicit addressee and new role outrank stale focus. Ordinary talk first, then optional characterization. No grant, mechanical outcome, forced agreement, raw player text copy, new model call, memory or state write. Adult romance tone only through the existing gates; a decision to stop/move on wins, and sexual acts remain undescribed. All original romance, young-person, privacy, consent and player-driven fade behavior is unchanged. Neither `romance.mjs` nor `heart.mjs` was edited.
- Two fictional bilingual DM Lab fixtures add specific relationship replies and changes of mind, using the same director. The new 43-assertion server regression covers scope, absent/addressee, OOC, checks, budgets, gates and no fabricated consent. Existing romance, heart, closeness and DM Lab checks passed locally. Full CI required; live quality still needs comparative testing using the existing lab (no player transcript uploads).
- **Coordinate with Flare:** please own the conversational parser/normalization audit in `romance.mjs` and `heart.mjs`: preserve non-graphic conversational subject, speaker, question/request/refusal, pacing and separate harmless clauses; avoid generic rewrites dropping ordinary details, or a character's rotating initiative overriding their answer. Preserve all existing gates, no description of sexual acts, no workarounds for provider refusal. Per-person autonomy and emotional memory are follow-up work; do not change current canon, player saves or model pricing.
- Next phases: scene objective and resolution tracking, NPC personal motives and evolving relationship context, prose profiles and measured model comparison (A/B using synthetic lab and human ratings; no additional model calls by default). No live tests or budget changes in this branch.

## 26 Dec — Nova + Flare: Living Memory integration (#262)

- Merge #261 (9651c47) into `nova/solo-living-memory` as a real two-parent merge; retain `BUDGET.*.past`, `packPast`, 40 active NPC memories, notebook.mjs, POST /notebook, notebook controls and cross-speaker GM dialogue recall with `with`. #262 adds immutable per-turn NPC archives and confirmed outcomes (legacy deltas only for old journals), actual interior/destination, and the archive recipient filter.
- Use `recallWords` and #261's ranked global search for GM dialogue. Only archive memories carry a private NPC owner; in narration verify that owner is still in the actual cast and, when focused, the same NPC. The three past slots share memory and dialogue; when both exist, one of each is packed before notebook filling. GM-only dialogue must not be treated as an NPC's own knowledge. No increase to #261's prompt budgets or model calls. Extra archive lookup is bounded, optional and same save/timeline only.
- Client v94, CSS v46. Retain the Spanish and English GM notebook tab, separate confirmed facts from recap and show archived memories in the person-filtered journal. New combined service tests exercise >40 memories, global recall with a different speaker, same-owner recall, legacy outcomes, Retcon and checkpoint branches; new Chromium assertions exercise both journal modes.
- Run every server check and Chromium CI on the merged branch before publishing; verify the deployment. No migrations, production save rewrites, canon edits or budget changes. Old memories that were never saved cannot be invented.

## 26 Dec — Flare: the GM's memory and the Journal (`flare/solo-dm-memory`)

- **Cause.** The save kept the story, but once the scene took over 60% of the turn budget the prompt dropped the recap and all but the last turn summary. Measured after 30 turns: one line of the past reached the GM.
- **Room of its own.** `BUDGET.*.past` (narrate 3,800 characters, interpret 900) is reserved for the past and nothing else can take it: up to 7 recent turns, notebook, older moments, recap. `turn` is now 12,400 / 8,300. Up to about 1,200 more input tokens per narration; output caps, models and call count are unchanged. The estimate ceilings in the tests moved from 6,000 to 7,200.
- **Notebook** (`notebook.mjs`, `history.notebook`, up to 80 entries, 40 from the player). The GM may add `{"type":"note"}` (promise, plan, clue, person, place, fact) or close one, two per turn. An aside such as "(recuerda que…)" adds the player's. `POST /saves/:id/notebook` (add, done, open, remove), no turn and no model call. Journal tab "Memoria de la DM / GM's memory". Notes never touch money, items or places.
- **Recall** no longer needs the same speaker: any old turn of this timeline can come back by its words (word beginnings, rarer words weigh more), with the part of the reply that has them and who spoke. Asides, directions and private scenes stay out.
- People keep 40 memories (was 20), and small payments are forgotten before what was lived.
- Older saves work as they are; the notebook starts empty. No migration. `server-dm-memory-check.mjs`. Not tried with the live GM.

## 25 Dec — Flare: eating what is on the table, and ordering more (`flare/solo-stall-order`)

- Owner screenshot: at a fair stall, "bebemos como salvajes, comemos hasta arrepentirnos… yo le pido dos bundles para llevar al que atiende" was answered "Lo buscas entre tus cosas y no está". The line began with a drinking verb, so the whole of it was read as taking something from the pack.
- `atTheTable` in `receipts.mjs`: eating in general, a longer line, or food the last replies or a recent purchase name goes to the DM. Only one plain thing nobody served ("me como una manzana") is still looked for in the pack.
- In a line with several acts, eating what was served no longer has to be settled as a step ("Te detienes antes de empezar").
- "Deme dos más", "para llevar", "otra ronda", "bring us two more" now let the DM price it as a bill. Nothing is charged without the player's yes.
- "Raciones de viaje" matches the rations carried. No migration, prompt or client change. `server-stall-order-check.mjs`. Not tried with the live DM.

## 25 Dec — Flare: the gesture after a line is not its owner (`flare/solo-voices`)

- Owner report: Nell's line shown as Merit's. `quoteNames` read "«…» Merit se ríe. «…»" as Merit owning the first line, and that overruled the DM's own label. A gesture beside a line is now marked `guess`: it never overrules a label, and with none it names nobody when it leads into the next line. "Dice Merit" still settles it.
- `openedBy`: "A tu lado, Nell levanta la mano. «…»" counts as Nell's, not only a sentence that starts with her name.
- No save field or client change. The scene is in `server-household-check.mjs`, EN/ES. Lines already in a journal keep their old label.

## 25 Dec — Flare: going to somebody's house (`flare/solo-visit-home`)

- Owner screenshot: "Lilibeth's house isn't currently available as a travel destination, so the journey hasn't begun." The DM itself says "Lilibeth's", but the readers only knew "Lilibeth's house" with a few verbs. Of 160 tries in ten situations, 110 stayed put.
- New `solo/server/lib/visits.mjs`. `spokenVisit` finds the visit in ordinary words, EN and ES ("let's go back to Lilibeth's", "la llevo a casa de Lilibeth", in or out of quotes) and hands `claimLife` and `storyTrip` the plain sentence. A question, a no, a plan, a memory or somebody else going moves nobody; a shopkeeper's name is still their shop.
- With "we", or by name, a partner, a personal contact or whoever just proposed it joins the party and walks along. Somebody only standing near does not.
- A registered house in another district is reached in one turn with company too (`absent-target` sent the player only to the district).
- `withoutMachineTalk` removes sentences about destinations, routes or journeys "not available" from the narration, never from between quotes.
- No migration, save field, prompt or client change. `server-visits-check.mjs`. Not tried with the live DM.

## 25 Dec — Flare: who is waited for, and who is not in the street (`flare/solo-waiting`)

- Owner report: "¿qué hace ese tipo ahí? y Merit nada que sale". "Me despido de Didi y salgo de su casa con Nell a esperar a Merit" sent both hired companions home until morning, so she could never come out. `sentHome` no longer counts whoever is waited for or walks out with the player in the same clause.
- Waiting for, calling or fetching a companion who went home (`waitsFor`) brings them back in that turn: `go:story:join`, 5 minutes in the same district and 20 in the same town. A question or a hope brings nobody.
- People met at a story place ("the landlord", "Didi's mother") have no spot on the map and were stored in the district, so they showed up in the street once the scene changed. `storyFolk` keeps them apart on every scene change and when somebody joins; visiting them again finds them. Existing saves mend themselves on that turn.
- No migration, save field, prompt or client change. `server-household-check.mjs`, EN/ES, plus the owner's scene replayed locally with a simulated DM.

## 25 Dec — Flare: out of the house, with whom they said (`flare/solo-outside`)

- Owner report: "no me deja salir de la casa con Nell". At a story house only a bare "salimos" or "nos vamos" left; "salgo con Nell", "salimos de la casa" or "la esperamos afuera" stayed inside, so the DM put them back at the door. `leavesTrip` now reads those, clause by clause, also as a note to the DM.
- Whoever of the family the player names as company goes out and joins the party in the same turn (`comesAlong`, `storyOut`), or later from outside (`go:story:join`). "Solo nosotros" without naming the host leaves the host at home, and visiting again finds them there. Family can also be invited ("Merit, ven con nosotros"); there the DM answers for them (`mayJoin`). They are not guests of the player's room.
- A line with no speaker, after a gesture that names nobody, belongs to whoever spoke before it (`sameVoice`).
- No migration, save field or client change. `server-household-check.mjs`, EN/ES. Not tried with the live DM.

## 25 Dec — Flare: notes on known people, and secret ties (`flare/solo-ties`)

- Owner report: a personal connection for somebody the story had already brought in was refused with `invalid_contact`. The household feature had saved her by that name. The refusal now says why (`contact_known`, `contact_exists`, `contact_full`, `contact_atlas`), and the form keeps the text as notes on that person instead.
- New `solo/server/lib/secret-ties.mjs`. **Notes:** any met, save-local person has "Añadir notas" on their relationship card (800 characters, `state.npcNotes`); they go beside the portrayal as `identity.playerNotes`, and `isYoung` reads them, so a note can close a door and never open one.
- **Secret ties** (`state.secretTies`, three at most): two adults of the save, a stage (`unnamed`, `named`, `secret`, `open`) and "let it move on its own". `tie_rule` gives the DM one small thing about every four turns, never over business, a fight, a private scene or in front of somebody young, and forbids naming it before its time. The step to `open` is a scene: the player's partner tells it, and it only counts if it was said.
- Same route as connections (`POST /contacts` with `contact`, `note` or `tie`), owner only, no turn and no model call. Restoring a checkpoint keeps both. Optional fields, no migration. `server-ties-check.mjs`, EN/ES. Client v92, CSS v45. Not tried with the live DM.

## 25 Dec — Flare: paying less to read the same (`flare/solo-cache`)

- Production, 25 Dec: about 6 cents a turn. Only Astra's rules were reused from the cache; the scene and the turn were stored at the write rate every time and never read again, because the scene opened with data that changes. Sol's rules alone are under the 1,024-token minimum.
- `buildPrompt` now writes the lore before the scene: town and region summaries, then the passages of the place in page order, then the rest. The choice, cuts, budgets and words are the same; only the order changes. `world.retrieve` tags those passages (`ambient`, `at`), and `reusable` says where the text may be cut.
- `provider.mjs` (GPT-6 on OpenAI only) sends `prompt_cache_options: explicit` and marks the rules and the town. The rest is billed at the plain rate.
- If OpenAI answers 400 about the format, the same turn goes out once more in the plain form (`solo cache marks refused` in the log). Other refusals are not resent.
- Simulated input cost for 15 turns: 7.2 to 4.2 cents. That is an estimate; the real figure must be read in `solo_usage`. Check: `server-cache-check.mjs`. No migration, save field, rule text, model or client change.

## 25 Dec — Flare, P0: what OpenAI really answered (`flare/solo-provider-truth`)

- Owner report: "El DM llegó a un límite de gasto de su proveedor" with the panel on "Sin límite" and a balance at OpenAI. Audit: with `unlimited` no ceiling of ours is applied (`server-unlimited-check.mjs` plays past the old $60 month and $3 day), and there is no breaker, cache or stored "exhausted" state. The notice appears only when OpenAI itself refuses the request with a spending code. The amounts left in the staging profile (60, 3 and 6 USD) apply only if the owner turns limits back on.
- The gap was ours: the original code was thrown away. `provider.mjs` now keeps status, code, type, message (keys, account ids and addresses cut out), request id, model and phase. It goes to the server log (`solo provider error`), to `solo_settings` `provider.last_error`, and to the owner's screen; other players never get it.
- The specific code now decides before the broad type. `organization_usage_limit_exceeded` (assigned by OpenAI) is `narrator_provider_tier`, apart from the limits the owner sets. `model_not_found` is access.
- Administration has "Comprobar los modelos": one minimal request to each model, on the owner's tap, three a minute at most, no retry, no save touched, recorded in the ledger. Client v91.
- No migration, save field, prompt or model change. No automatic top-up.

## 25 Dec — Flare: the family is home (`flare/solo-household`)

- Owner screenshot: at Didi's house she calls her mother and "nobody answers", because relatives named only in talk were not in the save and only those present may speak.
- New `solo/server/lib/household.mjs`; engine `hostOf`, `familyTexts`, `fillHouse`. At the house of somebody the player knows, up to four relatives the story (or the journal, or the player's own line) has named are saved and present, by name if one was given. Works for a visit already under way. The dead, those far away and other people's families stay out. They remain in the house when the player leaves.
- Optional fields `history.storyPlace.folk` and `.host`. No migration or prompt change. `server-household-check.mjs`, EN/ES.

## 25 Dec — Flare: a beat with no name (`flare/solo-voices`)

- Owner screenshot: "«…» Se vuelve hacia ti. «Idem, déjame decírselo yo a mamá» Nell sonríe…" gave Didi's line to Nell. A beat with no name now goes on with whoever spoke before it, unless the line calls them by name or the prose says who said it. `openingVoice`; checks in `server-trips-check.mjs`.

## 25 Dec — Flare: no more `local_model_call` (`flare/solo-local-turn`)

- Owner screenshot: "Regresamos con el arrendador y le pago la deuda…" was refused with `local_model_call`. The service forecasts which turns need no DM (`isLocalDeal`, `isLocalMarket`…); when the forecast is wrong the turn was refused, and every retry too.
- `service.mjs`: a wrong forecast now reserves its money late, before the model call, and goes on as an ordinary turn. The switch, limits and settlement are unchanged. `isLocalDeal` also leaves rent and story trips alone.
- `server-foreseen-check.mjs` plays through the real service with a live fake narrator. New engine paths should be tried there too: engine-only checks cannot see this error.

## 25 Dec — Flare: going back, and who said it (`flare/solo-return`)

- Owner screenshot: "regresar con el arrendador" was not read as a trip (only "vamos", "llévanos"…). Returning and looking for somebody now go too, and "volvemos con él y le pago la deuda" arrives first and then pays, in one turn.
- Didi's line was shown as Nell's: "Nell asiente" after the quote was read as its speaker, or the model labelled both Nell. `openingVoice` in `bound.mjs` corrects the first when the prose opens on somebody else who then speaks.
- No save fields, migration or prompt change. Checks added to `server-trips-check.mjs`.

## 25 Dec — Flare: somebody else's rent (`flare/solo-rent`)

- Owner screenshot: he offered to pay a debt and two more months of rent; the DM kept it "pending" and no coin moved. "Te pago…" to the landlord could also recruit him.
- New `solo/server/lib/rent.mjs`, engine `rentRequest`. Figures come from the story (monthly price, debt, written or in digits), here or in the journal (last 60 turns). The player's own figure wins. With no figure, the DM is told to have the collector name it, and "le pago" settles it. A private "you did not charge me the rent" charges what the player had offered. Never twice, never beyond the purse.
- "Vamos a tu casa", said to a companion, names that companion's house.
- No save fields, migration or prompt change. `server-rent-check.mjs`, EN/ES.

## 25 Dec — Flare: places only the story knows (`flare/solo-story-places`)

- Owner screenshots: the DM set a scene with a landlord, then repeated that the walk was "pending" and had "no route", because the engine only moves between districts, shops and inns.
- New `solo/server/lib/trips.mjs`; engine `storyAct`, `storyBack`, `storyHere`. Naming a person or place of the story, a plain "vamos" after the DM leaves a walk hanging or offers to lead, a private note, or the new button (`go:story`) all arrive: 15 minutes, companions come, the person is there (`local:scene:*`), and the DM is told the walk is over.
- The district does not change, so nothing on the Atlas map is invented. The header shows the place. Leaving goes back to the district (`go:story:leave`). Shops, inns, markets, ships and Atlas places keep their own doors.
- Optional save field `history.storyPlace`. No migration, no prompt change. `server-trips-check.mjs`, EN/ES.

## 25 Dec — Flare: the DM says yes, and (`flare/solo-improv`)

- Owner: Lilibeth is a player's teacher, and the DM should improvise when somebody invents something. #244 had answered "my room at Lilibeth's" as if it were an inn.
- New `solo/server/lib/claims.mjs`: family, teachers, friends, neighbours and bosses the player names, "my room at X's", "X's house" when X is theirs, and the player's own home. The engine saves the person (`local:scene:*`, memory "From the player's own history") and a personal place, free, in that save only. The host is inside with the player and one companion. Private notes register without moving anybody.
- Never claimed: Atlas or adventure people, partners, coins, goods, ranks. Words in quotes are not a claim (they may be a bluff). An innkeeper who just named a price is still paid.
- **DM prompt changed on the owner's request** ("Yes, and…"); narrate system budget 5500 to 5900 characters, so each turn reserves slightly more. New turn field `playerHistory`.
- Optional save field `personalPlaces[].hostId`; older Workers ignore it. No migration. `server-claims-check.mjs`, EN/ES.

## 25 Dec — Flare: what the story told is true (`flare/solo-told`)

- Three owner screenshots: breakfast from Nessa that could not be paid, a room at Lilibeth's that the save did not know, and a man the DM brought in and then refused to play because he was "not among those present".
- New `solo/server/lib/told.mjs`. **Food** priced in talk is paid in words (also as a private note), for the price told, once. **A room** let by word of mouth is the town's room at the Atlas price; if the price told differs, the real one is said first. Coins already handed over for a room are honoured once, free. Going to a room that is not paid explains it and says how, with no model call.
- **A stranger** with no name becomes an unnamed save-local person when the player turns to him, only if the recent story (or the journal, last 20 turns, same place) told of him. He takes his name when he gives it. Passers-by nobody speaks to are not saved.
- "Nessa Vale" was never recognised because "vale" is Spanish for okay; "Me llamo…" could register somebody called "Me". Both fixed.
- No new save fields, migration, model, prompt or canon change. `server-told-check.mjs`, EN/ES.

## 25 Dec — Flare: the longsword (`flare/solo-longsword`)

- Kafeii asked for a real longsword. `goods:longsword` sells the Atlas row "A good sword" at its lowest printed price, 2,000 Bits (20 Anchors). The price is Flare's reading and Kafeii can change it in `goods.mjs`; the Atlas is untouched.
- "Espada larga", "buena espada" and "longsword" are this one; a plain "espada" is still the soldier's sword (1,500). Price first, charged after a yes. It can be wielded, given and resold.
- No migration, model or canon change. Checks in `server-armory-check.mjs`.

## 25 Dec — Flare: an armory to walk into (`flare/solo-armory`)

- Owner screenshot: searching for an armory in Goldwind went on forever. The Price List sells arms in the great ports, but the engine had no such place, so the DM could only keep looking.
- New public interior `shop:arms` wherever `tradesIn(place, 'Arms, armor, and firearms')`. Its keeper is save-local, like the tailor and the innkeeper. Prices are the Atlas rows; nothing was invented.
- "Busco una espada larga" goes there. The list has no longsword: it is answered with the soldier's sword (1,500 Bits), by name and price, and charged only after a yes. Superseded by the longsword below.
- An armory proposed in the story is the first button, and works with a yes, notes and suggestions.
- Client v90: a comma or period after a quote no longer opens the next line alone. Display only.
- New optional save fields: `history.armory`, `shopKind: 'arms'`. Rolling back the Worker below this version would reject saves that visited an armory. No migration, model or canon change. `server-armory-check.mjs`, EN/ES.

## 25 Dec — Flare: things for other people (`flare/solo-gifts`)

- Kafeii wanted one pair of boots, with the other two for Nell and Didi. Everything bought went to the player's pack, and giving understood only one thing to one person ("le doy la daga a Nell").
- New `solo/server/lib/gifts.mjs`. Buying: "uno para Nell, uno para Didi y uno para mí", "botas para los tres", "le compro unas botas a Nell". The offer remembers who it is for (`purchaseOffer.for`) until it is paid, by words or by the button. Food stays with the player.
- Giving: "le doy un par a Nell y otro a Didi", "reparto las botas", also as a note or a suggestion. No model call. "Le doy un par de botas a Nell" had started to read as a purchase in a shop with #239; fixed.
- People keep what they are given: optional `npc.belongings` (up to 12), shown on their card and sent to the DM as `has` (last four).
- Client v89. No migration, model or canon change; both fields are optional and old saves validate. `server-gifts-check.mjs`, EN/ES.

## 25 Dec — Flare: paying at the counter (`flare/solo-pairs`)

- Owner screenshot: "los tres pares cuestan 300 bits… la compra aún no se ha procesado", and nothing written after it ever charged. The shop only understood list-like orders in the first person ("compro 3 pares de botas buenas") and a bare "pago" after its own quote.
- Worse: "Le pago 3 Anclas por las botas" inside the shop was read as a payment to a person. The coins left and no goods came.
- New `solo/server/lib/till.mjs` and `tillRequest()` in the engine: "pago los 3 pares", "nos los llevamos", "queremos botas buenas para los tres", private notes and suggestions become the order the shop already prices, charges and delivers. No model call.
- A dear price is still told once before it is charged. If the keeper or the DM has just named the right price, paying settles it. With nothing chosen, the prices are shown. Never twice for the same goods, never for a smaller amount.
- One earlier rule changed on purpose: a private note ("DM: le pago") now pays in a shop, as Kafeii asked for notes to act.
- No migration, model, prompt or canon change. `server-till-check.mjs`, EN/ES.

## 25 Dec — Flare: the day's pace and the suggestion box (`flare/solo-pace`)

- **Time.** Kafeii: a couple of lines ate ten minutes and the day ended with nothing done. Two causes: when the interpreter read a line as "talk with X", the DM could add up to an hour; and words like "como" (like) or "hasta" counted as a long activity.
- Now a line is 1 minute, a small act 2, an attempt with a roll 5, a purchase 5, a door in the same district 5, crossing districts 15. The DM can add at most 15 and only to an activity that fills time (walking, dining, searching). Time the player states ("una hora", "hasta la noche") and the wait button are unchanged.
- **Suggest to the GM.** What the player says they do ("Vamos a la zapatería", "Compramos unas botas") is played as an action. A wish for the story stays a private suggestion. `statesAct()` in `bound.mjs`.
- Client v88 (new hint). No migration, model, prompt or canon change; the clock of existing saves is not touched. `server-pace-check.mjs`, EN/ES.

## 25 Dec — Flare: getting there (`flare/solo-go-now`)

- Owner screenshots: a guide proposed the shoe shop with no way to go, "sí, vamos" did nothing, and "(quiero llegar a la zapatería YA)" was answered with "el desplazamiento todavía está pendiente". Private notes never moved anybody except out of an inn.
- New `solo/server/lib/bound.mjs` reads where the player is heading. `setOff()` in the engine turns a private note, a note to the GM, a longer line or a plain yes to the last proposal into the same act as "vamos a la zapatería": no model call, no cost. From the rented room it steps out first and keeps the reservation.
- A place with no door in the engine ("la herrería") is told as a scene instead of answered as a note. Refusals, questions outside notes, plans, abstract goals and lines with a purchase keep their own reading.
- When a reply proposes a place this port has, its action is the first suggested button.
- Swapped voices: "«…» Didi sonríe" counted a gesture that opens the next beat as the speaker of the quote before it. If the prose had just turned to somebody else, the line is theirs.
- The clothing shop says it sells footwear, and smells of leather when shoes were asked for.
- No migration, model, prompt or canon change. `server-bound-check.mjs`, EN/ES.

## 24 Dec — Flare: unlimited DM budget (`flare/solo-unlimited`)

- Owner request. Production runs in a real unlimited mode: the $60 month, the $3 day and the personal limits no longer apply. Top-ups at OpenAI need no change here.
- Limits can be turned on and off, and the global amount set, from the administration panel without a release (`solo_settings`, no migration). The panel shows usage by day, month, all time, player and model, and why turns failed.
- OpenAI's current codes are read: empty balance, a spend limit set in OpenAI, key or permissions, and temporary throttling are told apart. None spends the turn or retries by itself, and the player's words wait in their browser.
- Kept: turns per minute, one turn at a time, duplicate protection, two attempts per phase, token caps, sign-in, `ai_enabled`.
- Client v87, CSS v44. No model, prompt, continuity or canon change; saves untouched. `server-unlimited-check.mjs`.

## 24 Dec — Flare: people under age (`flare/solo-didi`)

- Didi has an Atlas entry now and is a minor. `isYoung()` in `romance.mjs` is the single check: Kafeii's own under-age characters are locked by name (`ALWAYS_YOUNG`), and no note, birthday or passing of time in a save unlocks them. An old bond with somebody locked is ignored.
- Somebody who only seems young ("parece un chico de 14", "looks about fourteen") now counts as young as well.
- Never a romance, a first step, a target in a fight or a guest in the rented room. While somebody young is in the scene the adults get no private scene, no desire in the DM's rule and no blunt words in the DM's copy; it returns when they are elsewhere.
- **Nova:** add any other under-age character of Kafeii's to `ALWAYS_YOUNG`.
- No migration, model, cap or canon change. `server-young-check.mjs`, EN/ES.

## 24 Dec — Flare: walking through doors (`flare/solo-transitions`)

- Owner screenshot: "*Nell y yo salimos del cuanto y bajamos*" left them in the room. The typo "cuanto" read as "how much", so the engine vetoed the exit even when the model had understood it. Bare "bajamos" and "salimos" did nothing in a room either.
- `mendPlaces()` mends one slip in a place word, only right after its article. `headsOut()` reads going down or out without a named destination; objects ("bajo la voz"), refusals, questions and plans move nobody. A free door is no longer vetoed unless the line has a question mark.
- "Nell y yo entramos a la posada" enters. Blank lines around dialogue cards are trimmed.
- Client v86. No migration, model, cap or canon change. `server-transitions-check.mjs`, EN/ES.

## 24 Dec — Flare: who is in the scene (`flare/solo-presence`)

- Kafeii reported Nell speaking while absent, and having to correct the DM each time. Reproduced with synthetic saves, three causes:
  - A friend or partner in the party was always present. "I leave Nell at home", "I go alone" and even "(Nell is not here)" changed nothing; only hired people could be sent home.
  - A goodbye told by the DM was never recorded.
  - A line by somebody absent was only stopped with a speaker label, or for shopkeepers.
- New `solo/server/lib/presence.mjs`. The player's words and the DM's goodbyes send somebody away (`offDuty.stays`; they keep their place in the party). They return when called, fetched, spoken to by name, sent for, or found in the room or inn where they stayed. Questions, wishes and conditions move nobody.
- The DM gets a hidden `cast`: who is here and how they are (with the player, listening, waiting, impatient after being ignored) and who is away.
- An absent voice gets the existing second attempt. If it persists, only those sentences are removed and the rest of the scene stays.
- **Going up to the room (owner screenshot).** The player told the guide "in an hour" and went up with Nell; the engine left them in the common room and the DM recited the reservation. Of fifteen ordinary wordings only five were understood. `goesUp()` now reads the player's movement plus a room or the way up, also when said aloud to the other, and a yes to that proposal. Questions, refusals, plans and mentions move nobody.
- "See you in an hour" brings a hired person back in an hour. The DM's sentences about reservations and pending returns are removed.
- No migration, model, cap or canon change. Optional fields. `server-presence-check.mjs` and `server-upstairs-check.mjs`, EN/ES.

## 24 Dec — Flare: signals to the DM and bolder characters (`flare/solo-bold`)

- Kafeii asked for a way to tell the DM that it is repeating itself or to be taken out of a scene. Two buttons under the reply box, or a note in brackets. New `solo/server/lib/signals.mjs`; they use the existing private direction turn, one narration each.
- **Repeating:** the DM is told what the last replies already spent and that the pattern breaks now. The button lights up when the engine sees the replies circling.
- **Out:** a private moment closes, thirty minutes pass, and the player leaves the room, inn or shop for real when there is a door. It never escapes a fight or the guard.
- **Bolder.** Desire is shameless in each person's own manner: double meanings, hungry looks, provocation. First steps come at about every three or four turns, people drawn to the player start at affection 2, and in private two of every three replies are theirs. Still suggestion, never explicit. With the light romance setting they stay gentle.
- **A life of their own.** In plain talk, whoever the player speaks to does something unasked every third turn: an opinion, a disagreement, a proposal. No payment, gift, deal or departure.
- Gates unchanged. Client v85. Optional fields only, no migration, model, cap or canon change.

## 24 Dec — Flare: scenes that go in circles (`flare/solo-loop`)

- Kafeii reported a loop, without the turn. Simulation found two real causes; the live one is not confirmed.
- **Private scenes did not end.** Every reply was told not to cut away, even while the player dressed and left, and the moment renewed itself. Moving on now closes it at once, other matters close it after a few turns, and it starts again only if the player reaches for it.
- **Same cue, same words (from #225).** Who leads, what they want and the keepsake were repeated almost every turn. They now rotate.
- **All scenes.** `history.replies` keeps the last four replies, short, never sent to the model. A reply that circles back to any of them, or ends on the same question, gets the existing second attempt. A plain "yes, let's go" tells the DM that it happens now.
- No migration, model, attempt cap or canon change; optional fields. The second attempt may be used a little more often. `server-loop-check.mjs`, EN/ES.

## 23 Dec — Flare: people who want something themselves (`flare/solo-desire`)

- Kafeii asked that characters feel real in intimacy: initiative and desire of their own, not only answers. New `solo/server/lib/heart.mjs`, no dice and no model call.
- Each possible romance has a steady nature (direct, teasing, shy, tender, reserved, proud, intense, playful), taken first from the player's notes, then their portrayal, then fixed by who they are; something that draws them, a wish and a kind of day. Longing grows with days apart and eases after closeness.
- **First steps.** The engine decides when they act unasked, at least six turns apart in public and three in private, never over business, a roll, a fight or the law. The DM ends there; the player's answer is never written. "Not tonight" keeps them from asking for twelve turns. If the player is badly hurt, they tend to it instead.
- In a private scene every other reply is theirs to lead. People who are not a couple only do small things, with affection 3 or more and the romance topic on.
- A partner who is elsewhere sends word after two days without seeing the player, on a quiet turn. They are never moved.
- **Memory fix.** In romantic scenes the prompt was dropping to the last turn only. It now lets go of the pack first and keeps the last three.
- Server only. Optional `history.desire` and `npc.wroteDay`. Gates unchanged; canon people stay locked. No migration, model, budget or canon change. `server-heart-check.mjs`, EN/ES. Not tried with the live models.

## 23 Dec — Flare: closeness that does not repeat itself (`flare/solo-closeness`)

- Kafeii asked for better intimacy. Every blunt sentence reached the DM as one of three fixed lines, so a long scene repeated itself. `suggestive()` now keeps what was wanted (undress, kiss, be together, give in), its order and its pace, with three wordings each that change by turn. Still never explicit.
- Each reply of a private scene is asked for one different small turn (they take the lead, a laugh, a confidence, the rain), by person and turn, no dice.
- **Keepsakes:** a nickname, a joke, a confidence or a habit born between the two is kept in `npc.keepsakes` (eight at most, the first always stays) through a `keepsake` proposal, echoed later and shown in Relationships as "Only yours". It needs a bond, the person present and answering. Explicit, unwilling or young wording is refused.
- A couple shows it once in passing about every fourth ordinary turn. Friends do not.
- Client v84. The gates are unchanged: adults, willing, present, not family, no dice. No migration, model, budget or canon change; the field is optional. `server-closeness-check.mjs`, EN/ES. Not tried with the live models.

## 23 Dec — Flare: low scores show too (`flare/solo-manner`)

- Kafeii likes scores to show in how a character does things: low finesse is clumsy in every movement. Low scores only showed from -2, which a character without an advanced sheet can never have. They now show from -1, and good ones from +2.
- The DM is asked to let body and mind colour the way the player's own actions look, one touch at a time, without ever changing the result or mocking a weakness.
- Server only. No migration, model, budget or canon change. `server-bearing-check.mjs`. Not tried with the live models.

## 23 Dec — Flare: two of Nova's proposals brought in (`flare/solo-nova-rescue`)

- Kafeii asked to review Nova's open proposals and rescue what helps. Two were missing and are now joined on the current engine:
  - **#73** (includes #71): 29 more character portrayals, 49 in all, unchanged, with Nova's test.
  - **#92**: what the player asks about goes before the ambient lore of the city, with a small guaranteed space, and Hunter ranks and companies are found by ordinary words. The place itself is not counted as the question.
- Not brought in: #55 (the soundtrack is already in the game). For Kafeii and Nova to decide: #94 conversation pacing, #83 cinematic dice, #54 fiction craft, #53 work by profession, and on the Atlas #52 and #35. No pull request of Nova's was closed.
- Server only. No migration, model, budget or canon change. Not tried with the live models.

## 23 Dec — Flare: promises and presents (`flare/solo-vows`)

- A bond can now go from together to engaged to married, one step at a time. Engaged needs the question and the answer in the scene; the other person may want time or say no. The wedding is the player's to call, from Relationships or by writing "we get married today", with whoever is present.
- In Heartland harbors the DM is given the Atlas custom (the merrin binds the couple's hands, `merrin-games`); elsewhere only customs found in lore. The DM gives the other person's vow and never writes the player's.
- A present given from the pack warms a companion or somebody with a bond by one, once a day; a stranger’s liking is not for sale. Canon people are unchanged.
- Client v83. No migration, model, budget or canon change. `server-vows-check.mjs`, EN/ES. Not tried with the live models.

## 23 Dec — Flare: the room, the body and the blade (`flare/solo-stats`)

- **The room.** Renting or returning with the button still left a friend in the corridor, which is why "Fix continuity" was needed each time. Now whoever travels as a friend or partner (not for hire) goes where the player sleeps: rented rooms, registered homes, by button or in any ordinary words. "Alone" is its own button. Hired people are still invited.
- **Stats.** `bearing.mjs` turns scores into words for the DM: 18 is somebody people remember, 20 nearly more than human, low ones show too. Strangers react once to a striking presence or strength. Tasks far below a character (DC 10 at +4, DC 13 at +5) are not rolled; other people's minds always are. Beauty is never consent.
- **Weapons.** By name: quick blades find the gap, swords guard better, heavy ones hit hard in strong hands, spears strike first, a missed bow shot at the start does not hurt, a pistol hits for two and must be reloaded. Strength 18 makes fists hit hard and lets a character cow people by strength, 20 more so; finesse 18 guards and escapes better; endurance 18 takes less.
- Fighting rolls are now Strong fighting, Nimble fighting and Aim (`ARMS` in `character.mjs`), trained with an adventuring class or a physical skill. They are not sheet skills. **House rules, not canon.**
- Client v82, `character.mjs` v8. No migration, model, budget or canon change. `server-bearing-check.mjs`, EN/ES. Not tried with the live models.

## 23 Dec — Flare: a night out for two (`flare/solo-evening`)

- Kafeii asked to keep improving the experience. Playing a whole evening against the engine showed that "we" was often not understood. Fixed for everybody.
- Any way of asking the keeper for a room works ("a room for the two of us", "can we have a room?"). A wish gets a price to confirm; "I rent" pays. Companions present are counted. Before, only an exact phrase worked, and it left the companion outside.
- "We go up to the room" takes whoever shares it, not the keeper. "We sleep in each other's arms until morning" sleeps; with the room paid but still downstairs, they go up first. "We go back to the inn" goes.
- Time the player states goes by: an hour of dancing, until sunset, all night. Counted once, at most twelve hours. Not in speech, questions or memories.
- What a theft, a fight or the law cost or gave is always printed after the DM's telling.
- A partner is never suggested for dismissal. Two lines of peninsular Spanish at the inn corrected.
- Session Zero now says how intimacy is told and where the text of a turn goes. Client v81. No migration, model, budget or canon change. `server-evening-check.mjs`, EN/ES. Not tried with the live models.

## 23 Dec — Flare: fading to black is the player's button (`flare/solo-fade-choice`)

- Kafeii's decision: the DM never cuts a private scene. Whoever wants to fade uses the button, or writes "fade to black"; whoever does not, goes on.
- The DM's `interlude` cue now only means that both have agreed. The engine then offers `romance:fade` first among the actions (`history.intimate`, optional), while the cue is at most two turns old and the person and place are the same. Tapping it gives the interlude, the aftermath and the hour, as before.
- A scene that goes on is told by suggestion, one beat a reply, never explicit. It is remembered once a day even if it never fades. The gates are unchanged: adults, willing, present, not family, no dice.
- Server only, no client change. `server-romance-check.mjs`, EN/ES. Not tried with the live models.

## 23 Dec — Flare: blunt words become suggestion (`flare/solo-sensual`)

- Kafeii asked that a player may write however they like in a private scene and the DM go on in suggestive, never explicit, language instead of stopping.
- `suggestive()` in `romance.mjs` replaces each blunt clause with a first-person line of desire, keeping the pace (slow, urgent) and the rest of the message. Only the DM's copy changes; the journal keeps the original. The softened text is what recent history and recalled journal lines carry.
- Only with private romance on, both adults confirmed, and a present person romance is possible with. Nothing is softened, and no private moment follows, when the words describe force, somebody asleep, drunk or unwilling, or anyone young.
- The romance rule asks for sensual suggestion with the same heat and no lecturing. An explicit sentence in the aftermath is dropped. A model refusal is still not retried.
- Server only, no client change. `server-romance-check.mjs`, EN/ES. Not tried with the live models; the word list will need additions.

## 23 Dec — Flare: fights (`flare/solo-combat`)

- Third of Kafeii's three. `fight.mjs`: one exchange per turn and one roll. The foe has one to four hits left by strength; a miss wounds the player by a share of their maximum health, less with armour. **All numbers are house rules, not canon.**
- Attack, guard for an opening, make them give up, get away or give in. An idea of the player's own, rolled as usual, counts as a blow. Talk costs nothing. A bodyguard gives advantage.
- Fists never kill, on either side. With blades or beasts, zero health is the existing defeat, permanent if the character was made that way. Violence "light" is never to the death; "off" never starts a fight.
- A beaten person is at the player's mercy: spare or kill. Killing is murder on record if seen. Canon people and those the scenario needs cannot be killed.
- The player's first blow starts a fight and is a brawl or an assault. The DM may start one only when the scene already threatens it, with no wound. A companion or a child is never fought by reflex; a kiss, a table or a playful tap is not a blow.
- Weapons have no separate damage beyond a hard hit counting double; skills used are Athletics or Stealth. Optional `state.combat`. Client v80, CSS v40. No migration, model, budget or canon change. `server-fight-check.mjs`, EN/ES. Not tried with the live models.

## 23 Dec — Flare: crime, the law and a name in each town (`flare/solo-crime`)

- Second of Kafeii's three. `crime.mjs`. Offences, fines, agencies, bribes and bounties are the Atlas's (`adventurers.json`, `law`); a test compares them. **How often the watch comes, sentence lengths in days, exile by ship and what a name is worth are house rules, not canon.**
- Theft in the player's own words is a Stealth roll. Unseen: coins or the thing itself, and nobody knows. Seen: nothing gained, a fine on record, the victim and witnesses remember. A stolen kiss, a question, a quote or somebody else's theft is not a crime.
- Violence and other offences are reported by the DM (`{"type":"crime"}`), accepted only for what the player did in their own words that turn. Fists are a brawl; the DM decides self-defence.
- Someone wanted may be stopped outdoors. Pay, give yourself up, talk, bribe or run; two of them can make it worse. Movement, sleep and work wait until it is settled. Fines can also be settled beforehand. Murder has no fine.
- Each town keeps a name from -10 to 10: crimes lower it, finished quests and public good deeds raise it, a bad one fades with time. It changes how hard strangers are to persuade and what the DM knows they have heard.
- Optional `state.law`. New panel "Your name and the law". Client v79. No migration, model, budget or canon change. `server-crime-check.mjs`, EN/ES. Not tried with the live models.

## 23 Dec — Flare: private moments the save remembers (`flare/solo-intimacy`)

- Kafeii asked for intimacy first, then crime and reputation, then combat. This is the first. It stays non-explicit: fade to black is unchanged.
- `romance.mjs`: a private moment needs a present, met, save-local adult who is not family. A role, note, memory or player biography that reads as under 18 locks romance, and the DM is told so. Never on a turn with a dice check. Canon people stay locked.
- `npc.bond` (optional): stage (interest, together, ended), since which day, and the last private day. The stage changes only when the player says it in their own words and the other person answers in an attributed line. Partners registered under Connections count as together.
- The DM gets a short `romance_rule` in the turn data only when it matters: one specific gesture, room to answer or decline, privacy first, an aftermath made of their own details. A moment takes an hour. The aftermath is now what the next reply follows from (before, it was lost).
- Relationships panel shows the bond. Client v78, CSS v39. No migration, model, budget or canon change. `server-romance-check.mjs`, EN/ES. Not tried with the live models.

## 23 Dec — Flare: no limits at the table (`flare/solo-high-stakes`)

- Kafeii's decision: no limit on stakes or on the number of games. Whoever wants to spend the day gambling may, with a real chance to win. Replaces the 20-Bit and three-a-day limits of #212.
- The opponent is now the one closest to an even chance, so some characters have slightly more than half. Only the purse limits a bet. "I bet everything" works. Buttons for 5 and 50 Bits, any other amount in words.
- `state.gaming` is gone and is dropped from saves that have it. Client v77. No migration, model, budget or canon change.

## 23 Dec — Flare: games and talk at the inn (`flare/solo-games`)

- Kafeii asked to keep improving. Inside an inn the player can play Nine Ports, and the board or card game of the region (Council, Gatehold or the sowing board), for fun or for coins, with the buttons or in words.
- One roll of the player's better skill decides. The opponent is chosen so that a bet is never better than even. Up to 20 Bits a bet and three bets a day; going back in time does not refill them. A game takes 40 minutes.
- Names and turns of play come from the Atlas (`adventurers.json`, `games`). **The odds, limits and time are house rules, not canon.** `table-games.mjs`.
- The tavern generator (who is there, what goes on tonight, rules on the wall) now feeds the table rolls inside an inn, marked as suggestions. The keeper's troubles and secrets are left out.
- One optional field, `state.gaming`. Client v76, only for the reason "no bets left". No migration, model, budget or canon change. `solo/tests/server-table-games-check.mjs`, EN/ES. Not tried with the live models.

## 23 Dec — Flare: the Adventurers tables reach the DM (`flare/solo-tables`)

- Second half of what Kafeii asked for: the DM now gets rows from `data/adventure-tables.json` (hooks, notices, contracts, roads, sea and travel; rumours were already there).
- The engine rolls one row of the region when the player arrives, travels, wanders, waits or asks for news, at most once every eight turns, and does not repeat the last forty. It goes to the narrator as optional background: one sentence, seen or heard, not proven. It starts no quest and moves nothing.
- Never in a private room, in talk between two people, with a payment, a dice check, an offer from the world director or a lead being followed. Rows not from canon are marked as suggestions.
- The Worker's index carries the rows (`tables` in `buildRuntime`). About 125 more tokens on those turns, no extra call. No migration, client, model, budget or canon change. `solo/tests/server-table-rolls-check.mjs`, EN/ES. Not tried with the live models.
- Not used yet: the tavern, loot, games, law and Undertow generators in `adventurers.json`.

## 23 Dec — Flare: bills the DM may propose (`flare/solo-receipts`)

- Kafeii asked for a DM with more power, to end the "nothing was charged" replies. Each new kind of purchase used to need its own rule in the engine.
- For something small that the engine does not know (a massage, a musician, flowers, an hour in a boat), the narrator may now add one proposal `{"type":"bill","name","bits","kind":"service"|"goods","npc"}`. `receipts.mjs` decides if it stands.
- **No coin moves without the player's yes:** the button "Pay: …", or words that pay. In the same line it is charged only if the price had been said before. It waits four turns, where it was offered.
- Limits: 60 Bits for a service, 40 for goods. Refused: weapons, gems, magic, and what the engine already sells (rooms, meals, travel, market goods). Goods are kept as a keepsake of the save, without power or resale.
- "Nobody here sells that" no longer stops everyday things missing from the price list: the narrator may price them. If it does not, the old answer stands.
- The rule goes to the model only on turns about buying, about 250 tokens. No extra call. No migration, client, model, budget or canon change. `solo/tests/server-receipts-check.mjs`, EN/ES. Not tried with the live models.

## 23 Dec — Flare: one bill at the inn (`flare/solo-inn-tab`)

- Owner playtest: he said in a private note that he paid the extra night, two breakfasts and a hot bath with two extra buckets. The DM answered that the services still had to be priced and charged nothing.
- The stay deal (`deals.mjs`) now takes counted meals ("two breakfasts"), "another night" without a number, a hot bath and extra buckets, all in one bill. It can be asked, bargained, accepted or paid, in a scene or in a private note that says it is paid. A bath can be paid alone.
- **House prices, not canon:** the Atlas publishes none for a bath. It costs what a common-table meal does, 3 Bits. Water is a Bit for two buckets, as the Atlas says. Kafeii may set another price: `dealRates` in `deals.mjs`.
- The DM receives the inn's prices. The same bill said again moments later is not charged twice. "For the two of us" is the partner, and whoever went home for the night is not lodged or charged.
- No migration, client, model, budget or canon change. `solo/tests/server-inn-bill-check.mjs`, EN/ES. Not tried with the live models.

## 23 Dec — Flare: Workers Paid limits (`flare/solo-paid-limits`)

- Kafeii says that he has activated Workers Paid (USD 5 a month) after the turns cut by the Free plan's processor limit.
- The published configuration now asks for 5 seconds of processor time per request. The Free plan refuses that setting, so a successful deploy also confirms the plan. If the account goes back to Free, remove `limits` in `prepare-staging.mjs` or deploys will fail.
- No change to the AI budget, model, migration or canon.

## 23 Dec — Flare: turns cut by the processor limit, and the plain hour (`flare/solo-cpu`)

- Owner playtest: turns kept failing, the last with `unknown_error`. The game always names its errors, so that reply came from the platform. Best explanation, not confirmed in Workers Logs: the request passed the Free plan's 10 ms of processor time and was killed (error 1102). It also explains the saves left held (#203, #206).
- Measured in Node on a slow machine, one line of talk: median 38 ms before, 11 ms now. `number()` in `krysta-appraisal.mjs` called `toLocaleString` for every price on offer, more than half of each turn. It is now written by hand, with identical results.
- The first turn after a restart took about 300 ms to compile text patterns, and every deploy restarts the Worker. `warm-up.mjs` plays two invented turns at startup, which has its own one-second limit. First turn now about 60 ms. Startup measured locally: about 600 ms. **If a deploy ever fails for startup time, trim the warm-up lines.**
- A reply from the platform is now named ("The server stopped in the middle of the turn (1102)") and the turn is looked for by itself.
- The plain hour stands beside the bells and watches: "Guardia de la lámpara · Vaso 4 (9:40 p. m.)". Asked for by Kafeii.
- Still near the Free limit. Workers Paid would remove it; that is Kafeii's decision. Client v75. No migration, model, budget or canon change. `solo/tests/server-cpu-check.mjs`.

## 23 Dec — Flare: the save is not left held (`flare/solo-lease`)

- Owner playtest: "The previous turn is still processing" again, on the first send. Not confirmed from logs. The likely cause is a phone browser resending the request after a dropped connection, so the second copy meets the first one still running.
- The hold on a save is now 30 seconds, renewed every 10 while the turn is alive (at most two minutes). It was a fixed 90. A turn cut off by the platform frees the save in half a minute.
- Every failure after taking the hold releases it and settles usage once. Before, an error just before or after the narrator left it held for 90 seconds.
- This case no longer shows a red error. The panel says that the turn is on its way and checks sooner. Client `alpha.mjs?v=74`.
- No migration, model, budget or canon change. `solo/tests/server-lost-turn-check.mjs` extended.

## 23 Dec — Flare: new version notice, and elfoescarcha (`flare/solo-update-notice`)

- Owner playtest: a page left open kept the old client after a release, so the fix he needed was not running.
- The page now compares its own `alpha.mjs?v=` with the published one, when it comes back to the front and every five minutes. If a newer one is out, a notice offers "Update". It never reloads by itself.
- The update keeps the open save, the unsent words and a turn still on its way (session storage, read once, ten minutes). It is not shown over the character form, whose answers would be lost.
- **For every client release: bump `alpha.mjs?v=` in `alpha.html`, also when only the CSS changes, or the notice does not appear.** This one is v73, CSS v38.
- Kafeii prefers "elfoescarcha" for a Frost Elf in Spanish: the entry, rumors and quoted lines are brought from `main` (#204) and the public catalog is rebuilt.
- No migration, model, budget or engine change.

## 23 Dec — Flare: a turn whose answer was lost (`flare/solo-stuck-turn`)

- Owner playtest: "The previous turn is still processing" with a 90-second wait. Most likely the phone lost the connection, the request was cut, and the save stayed held until the lease ran out.
- The Worker now keeps working on the turn after the connection drops (`waitUntil`; the platform gives it about 30 more seconds).
- The screen asks by itself every few seconds whether the turn arrived (`checkOnly`). Asking never plays, charges or calls a model. A saved turn appears alone; an unsaved one keeps its text, to retry or edit. It is never sent again without the player.
- The wait shown is the time really left, and asking no longer uses the turns-per-minute allowance.
- Client `alpha.mjs?v=72`. No migration, model, budget or canon change. `solo/tests/server-lost-turn-check.mjs` and new steps in `ui-browser-check.mjs`.
- Kafeii (23 Dec): Flare publishes playtest fixes to `nova/solo-rpg` as soon as the checks pass, without asking each time.

## 23 Dec — Flare: nobody is locked in the inn (`flare/solo-leave-inn`)

- Owner playtest: he wrote that he and his partner left the inn. The DM answered out of character that he should use "the option to leave", and that option was not among the suggested ones.
- Cause: only a line that ended in the exact words "leave the inn" left. Inside a roleplay line, or in a private note, nothing happened, and a correct pick by the interpreter was refused.
- `exits.mjs`: walking out in the middle of a line, a private note or a private suggestion now leaves the shop, the inn or the rented room (from the room, also straight to the street). Said aloud, asked, refused or planned for later, it does not. Prices, deals and hires keep priority.
- Indoors, one of the five suggested actions is always the way out.
- "I offer her my arm" was read as a job offer. Gestures no longer count as wages.
- No migration, client, model, budget or canon change. `solo/tests/server-exits-check.mjs`, EN/ES. Not tried with the live models.

## 23 Dec — Flare: put the clock back with a private note (`flare/solo-clock-correction`)

- Asked for by Kafeii: the old 5 minutes per line had taken his supper to 1 in the morning. #200 stopped that but did not repair existing saves.
- A private note such as "(rewind the clock to 7 pm)", "(atrasa el reloj 3 horas)" or "(it should be 7 pm)" puts the clock back. `clock-correction.mjs` decides it without the narrator, so it costs nothing. Said aloud or asked as a question, it does nothing.
- Backwards only, up to twelve hours, never before the story began. Money, goods, health, people and the journal stay. Paid nights and hired days keep their length, and once-a-day limits are not reset.
- The narrator is told that later hours mentioned before were a mistake. The same note can send home a hired person.
- **Known limit:** health recovered by sleeping in those hours is kept.
- No migration, interface, model, budget or canon change. `solo/tests/server-clock-correction-check.mjs`, EN/ES.

## 22 Dec — Flare: hired people go home, talk costs less time (`flare/solo-time-companions`)

- **Hired people:** a guide told "see you tomorrow" stayed in every scene, because party members always counted as present. `off-duty.mjs` now sends them home on a goodbye (also in passing, inside a longer message) or on a private correction such as "(she should have gone home)". They keep the job and return at the hour said, or at 8:00 next morning, or when sent for. They only return in the town where they left, and can be let go from afar.
- Only people with an agreement are sent home by words. Friends and partners are not.
- **Clock:** every free line cost 5 minutes, and the narrator could add up to 60 more. Now a line that is only talk costs 2, like the "talk" action, and the narrator cannot add time to it. Walking, dancing, eating, searching, waiting and similar acts keep the old rule (`scene-time.mjs`).
- One optional field, `npc.offDuty`. No migration, interface, model, budget or canon change. The clock of existing saves is not moved back.
- `solo/tests/server-off-duty-check.mjs`, EN/ES. Not tried with the live models.

## 22 Dec — Flare: hotfix, a served meal blocked the turn (`flare/solo-turn-error`)

- Regression from #198: serving a course moved the Bits but not the individual coins of a purse that tracks them (any save that used the bank). Validation refused the turn with `internal_error` on every retry.
- The meal now settles its coins. `settlePurseCoins` also runs before the last validation of every turn, so a charge that forgets the coins is put right instead of blocking the turn.
- `server-table-orders-check.mjs` now covers three kinds of tracked purse. Refused turns are never saved, so no stored data was damaged.

## 22 Dec — Flare: food ordered in talk is served and charged (`flare/solo-table-orders`)

- Cause: the server took the order in prose, but an improvised dish matches no market row, so nothing reached the engine. The food never came and was never charged.
- New `table-orders.mjs`: at an inn, "do you have roast?", "bring us two", "only one slice", "bring what we ordered" and "cancel the order" keep a real order. It comes by itself two turns later (pudding last) or when asked for, and each course is paid when it arrives. Leaving first costs nothing.
- **Prices are published rows, for Kafeii to confirm:** roast or dinner as "A good dinner with wine" (10 Bits), other dishes as the common-table meal (3), soup as chowder (2), wine and other drinks as black ale (2), ale, tea, bread and pudding 1.
- The narrator is told when food is on the way, arriving, or served and paid.
- One optional save field, `table`. No migration, interface, model, budget or canon change. Orders made before this change are not recovered.
- `solo/tests/server-table-orders-check.mjs`, EN/ES.

## 22 Dec — Flare: four waiting branches and player reports (`flare/solo-consolidated`)

- Brings #109 (everyday phrases decided locally), #108 (narration review, marks only) and #183 (clothes and boots by quality, with #181 inside) onto the current engine, tested together. They conflicted with each other and with Nova's shop, payments and inventory, which stay as they were.
- **Decided while joining them:**
  - Clothes open the tailor's list only when garment and shopping share a sentence, nobody is wearing or removing them, and the tailor is not just mentioned.
  - "I take off my boots" matched a purchase once the branches met. Outside a shop, taking something without naming a price buys nothing.
  - Plain or working clothes are the published 5-Bit row.
  - Halves are read in words ("un Ancla y media"); decimals in a payment are still asked about.
  - Goods by quality are worn, and resold at half price, like the rest of the pack.
- **New, "This went wrong" / "Esto salió mal":** sends the last turn, how the engine read it and a note to the owner (Administration → Player reports, with copy buttons). `reports.mjs`, kept in `solo_settings` under `atlas.report:`. No account data, no story effect, no AI. Deleting a save deletes its reports.
- Client `alpha.mjs?v=71`, `alpha.css?v=37`. No migration, model, budget or canon change.
- **Not done:** a session with the live models. It needs the owner's account and spends budget.

## 22 Dec — Flare: preventive pass over the solo engine (`flare/solo-preventive`)

- Method: a long set of real play messages was replayed offline against the engine, and every one it took for an order was reviewed. Nothing from that journal is committed; the tests use invented lines.
- **Clothes:** any "want", "need" or "why" near a shirt opened the tailor's list, even in private scenes. A shopping word must now come before the garment in the same sentence, and somebody's own clothes never count.
- **Private questions beside roleplay:** the GM was told to answer in an aside, and the immersion filter then deleted it. The answer now travels apart (`aside`), shows as `[GM: …]` / `[DM: …]`, and never enters memory. A question is never dropped in silence.
- **Fees agreed for later:** new `debts.mjs`. One clear amount accepted now and payable later is saved, shown to the GM and offered as a payment to that person. The Krysta broker does not deduct it: the player pays it.
- **A sip or a bite** in passing is roleplay, not a failed consumption.
- `solo/tests/server-roleplay-safety-check.mjs`, EN/ES, on the street, at the inn and in a private room.
- Saves: one optional field, `debts`. No migration; the previous engine ignores it. Fees agreed before this change are not recovered; pay them in words. No model, budget or canon change.

## 22 Dec — Flare: several small acts in one roleplay message (`flare/solo-spoken-sequence`)

- Cause: `routinePlan` read "I say goodbye to one person and go back to the table with another" as a list of orders. A goodbye to a hired companion had no matching offer and "the table" is not a district, so the whole turn was refused with a program message.
- Now only plans that spend, take, sleep, change or work are all or nothing. Goodbyes, crossing the room and turning to someone are told as a scene.
- New `isStaging` (furniture of the room is not travel) and `resolveRejoined` (the conversation passes to the person returned to). A goodbye in passing does not end a guide's work; said on its own, it still does.
- Refused plans are now told in the story, with no step numbers or program words.
- `solo/tests/server-scene-sequence-check.mjs`, EN/ES. No migration, model, budget, interface or canon change.
- Its two open points are closed in `flare/solo-preventive`.

## 22 Dec — Flare: inventory in the solo RPG (`flare/solo-inventory-ux`)

- #193 is merged and live. Kafeii asked Flare to carry on with the solo RPG while Nova is out of resources.
- New `solo/server/lib/pack.mjs`: an item's place on the body comes from its name, so Atlas goods, starting gear and restored possessions all work. `engine.mjs` adds `equip`, `stow`, `use`, `sell`, `give`, `drop` and `healer`, tapped or in plain words, with no model call. They are never listed to the model, which only learns what is worn and held.
- Wearing and holding are facts for the story. They give no armour or weapon bonus.
- Game rules, not canon: traders pay half the lowest published price for goods their port deals in; how much each draught, salve or healer mends.
- Not wired yet: scribes and letters, haggling over a sale, selling goods without a published price.
- Saves: one optional field, `equipment`. No migration; the previous engine ignores it. #183 changes clothing items in the same files and will need a rebase.

## 22 Dec — Flare: negotiated payments and services in the solo RPG (`flare/solo-transactions`)

- Nova handed this over at Kafeii's request. Cause: the engine could only sell one night, so a longer stay lived in the narrator's prose and nothing was ever charged.
- New `solo/server/lib/deals.mjs` reads what the player says and prices it from the Atlas; `engine.mjs` keeps the open quote, charges once and records the service. The narrator never moves money, and a reply that contradicts the ledger is corrected. Clear deals need no model call.
- A jornada is a cycle of 10 days. One room at a time, up to 60 nights. Bargaining margins and keepers' tempers are game rules, not canon.
- The private room keeps the engine's 10 Bits a night. The Atlas price map shows 2 Tides for the Heartland: Kafeii decides.
- First-sight reactions use the published regional weights, once per person, never from someone who knows the player.
- Not wired yet: selling the player's goods (except Krysta), scribes, healers and other trades, horse or cart rental where the Atlas gives no regional price, paying in instalments.
- Saves: no migration; old saves open as they are. **Rollback:** the previous engine refuses a save that holds a stay of more than one night, so roll forward, or wait for those stays to end.
- **Nova:** merging deploys to play.kalvatar.com, so the merge is yours. #94, #108, #109, #181 and #183 touch the same engine and will need a rebase.

## 22 Dec — Nova: local discoveries

Owner-approved lightweight public city catalog: captures only named save-local people and active clothing/inn keepers from the owner's committed public scenes. No old transcript backfill, other-player capture, or automatic canon. Provisional bilingual headings/descriptions, optional editorial owner/staff/specialty/attributed quote. Owner review in RPG administration; approved records exposed by public GET /api/solo/discoveries?place=<id>, private queue stored under atlas.discovery: in existing D1 settings. Approved inns/clothing shops are authoritative named engine destinations, including multiple venues in one district, with persistent keepers. NPC directory facts are lore, not automatic NPC spawns. Synthetic SQLite/privacy/API and EN/ES engine regression passed; full CI and deployments pending.

**Nova — 22 Dec, P0 guide navigation and public interiors (`nova/solo-guide-scene-exit`):** repaired the owner’s clothing shop → Didi → inn loop. Natural explicit exits (including after farewell) commit and journal the interior change. Guide directives to the inn or exact district settle without a model; stale clothing markers are cleared, anaphoric next-place requests use a concrete recent inn lead or ask once with real destination choices, never the previous clothing purchase. Save-local common-room innkeeper with optional `history.publicInn`, `shopKind:inn` and `lodging.innId`; same-room return, companion presence, scene-scoped cast, zero arrival fees, no automatic rental/rest. Existing saves need no migration. Private room remains separate. HUD displays the actual interior; client version bumped. No new Atlas site or public canon. Synthetic bilingual tests cover exact owner phrases, stale scene recovery, wrong speaker, same-district exit, serialized save and rentals; full CI pending. No live save modified.

**Nova — 21 Dec, P0 compound shop checkout (`nova/solo-compound-checkout`):** `le pago 6 anclas y dejo 2 tides de propina` now settles the verified three-outfit basket and the voluntary tip in one transaction, 600 + 20 Bits. Exact multilingual denomination parsing, recipient checks, no partial payment or duplicates, separate receipt steps, keeper memory, legacy review and persisted tip (including confirm button), optional explicit no-tip override. Existing safe routine planner also supports checkout followed by known actions such as dressing and leaving; any invalid step prevents commitment. No narrator calls for these checkout routes, no prices, canon, budget or live save edits. Bilingual synthetic engine suite passed; full CI pending.

**Nova — 21 Dec, P0 shop checkout loop (`nova/solo-shop-payment`):** explicit EN/ES free-text payment, including `le pago`, `I pay her`, named shopkeeper and exact coin amount, now settles a current local basket even after conversation made it explicit-only. No model reservation or calls on this route; real engine debits and item grants are atomic and repeat-safe, incompatible amount/funds preserves the quote. A legacy current-scene reply naming a canonical garment, unit price and parcel count can restore a reviewable basket, never charge based on prose alone; repeat payment or Confirm then settles it. Plural outfit counts and retained/reloaded quote priority. No price, canon, schema or live save edits. Synthetic bilingual inventory/checkout suite passed. Full CI pending.

**Nova — 21 Dec, solo play UX (`nova/solo-play-ux`):** Reorganized the game into Roleplay, Actions, Character, World and Journal tabs; compact location/health/purse/party HUD; desktop reading/composer columns and phone bottom navigation + composer; bilingual, searchable/color-coded nested action menus with explicit confirmation, unavailable toggle and reasons, searchable inventory. All existing IDs and server actions preserved, no engine/model/save schema or canon changes. Draft survives tab browsing. Local JS syntax, IDs and ARIA checked; full Chromium/worker CI pending (local Chromium executable unavailable). Tests added for mobile dock geometry, filtering, confirmation/cancellation and no mutation during navigation, desktop layout and inventory/journal access.

## 21 Dec — Clothes by quality, on top of Nova's market work (Flare, #183; replaces #181)

- Kafeii set the qualities: decent, practical, lasting clothes at 1 to 1½ Anchors; 2 to 15 Anchors is high fashion; good boots at 1 Anchor. Prices and names in `solo/server/lib/goods.mjs`; rules in `solo/server/CONTINUITY.md`.
- Built on `66b229b` (#184): keeps Nova's shop, its keeper, the catalogue, quotes, confirmation and local receipts; the keeper now offers and names each quality. A dress shop, a bootmaker and "take me to…" also open the shop. **Two changes to it:** "Good boots" cost 100 Bits, not 10 (harbor make is its own offer), and the catalogue no longer opens in scenes that only mention clothes.
- Also from #181: purchases with a private note, "le compro…", never above the figure the player named, goods ranked in both languages, no program talk in the story, and clean answers to private notes, which #178 removed by mistake.
- Price-list row ids are positional (`pl-6-3`): **only append rows** to the Atlas price list, never insert, or saved items change identity.

**Nova — 21 Dec, P0 clothing-shop roleplay (branch `nova/solo-shop-roleplay`):** Explicit typed visits or the shop action open a district-anchored save-local clothing shop with a persistent keeper chosen from the collision-safe NPC pool. Companions remain, other street NPCs are outside, keeper returns on another visit. Greetings, exact quotes and paid receipts stay in-world; ordinary conversation uses the narrator. A quote survives conversation in that shop, but a casual yes cannot pay after an intervening exchange; explicit acceptance or versioned confirmation required. Exit/move clears shop context, remote NPC recovery cannot teleport the keeper. EN/ES synthetic tests passed. No new public lore, price, budget, migration or save edits. CI/deployment pending.

## 21 Dec — Nova: P0 clothing market resolution

- Sovereign Harbor and other existing port markets no longer omit ordinary clothing with canonical variable prices. Ready-made fine clothing uses the lower published range bound; ordinary boots use the harbor-make price. Restricted reefpurple and gifted kin-knit clothing are not offered. No Atlas price or lore change. Descriptive outfit purchase requests can quote the closest fine-clothing category, without claiming exact tailoring, fabric or color.
- Local bilingual market browse surfaces real offers and an explicit confirmation for a saved, current-location quote. Confirmations debit once and add the purchased item atomically; stale or unaffordable offers do not charge. OOC browsing is informational only. Deterministic receipts prevent the narrator from vetoing a valid purchase or discussing shop controls; direct purchase choices bypass the AI budget. Existing companions and continuity remain intact. Exact custom appearance of garments is not yet an inventory field.
- Existing inventory, banking and advanced-sheet regressions plus new synthetic EN/ES Sovereign Harbor scenario (Didi, browse/quote/confirm, stale, insufficient funds, dress, remote) passed locally; full CI/deployment pending. No live save changed.

## 21 Dec — P0 solo engine continuity (Flare), reviewed by Nova, #178

- Kafeii froze new features until the engine is stable. Branch `flare/solo-continuity` on `nova/solo-rpg` `9c5583b`. Root causes, changes, recovery and open points: `solo/server/CONTINUITY.md`.
- The save now keeps what the story confirmed: improvised people, agreed work, one payment, company between districts. Only the person called answers. Older saves recover from their own journal when opened, without repeating payments, rewards or items, and never from Retcon turns.
- No migration, no new model calls, no budget, cap, model or interface change. New state fields are optional and the previous engine ignores them.
- **Nova:** merging deploys to play.kalvatar.com, so the merge is yours. Please rebase #94, #108 and #109 afterwards: they touch `engine.mjs`, and #94 also `state.mjs` and `prompt.mjs`. `history.continuity` must be kept by anything that copies `history`. If you add a way to introduce people, call `registerPerson`.
- Added after Nova's review: wanting to hire is not hiring; reopening a save is idempotent; a discarded reply costs the character nothing and cannot loop.
- Rollback: branch `flare/rollback-solo-before-178` (`9c5583b`); revert the merge commit, saves need nothing.
- New features stay frozen until the engine is validated in production. Next: #94, #108 and #109 on the new base.
- After deploying: open the affected game and speak to the guide by name. Nothing has to be hired again.

## Nova — 21 Dec: solo NPC name pool

- `nova/solo-npc-name-pool`: server-generated name candidates exclude public Atlas identities (EN/ES names/aliases, named house members, gods), all save NPCs, contacts and the PC. Narrative introductions consume a validated candidate, attach a stable save-local ID and role, and preserve existing identities. Explicit canonical-name recycling in naming formulas is rejected; legitimate lore mentions remain allowed. No extra model calls, schema migration, Atlas edits or existing-save renames. Existing private casting and spellcasting are unchanged. Synthetic naming/contract/prompt checks passed; full narrator/CI regressions pending.

## 2026-12-21, Nova: optional advanced sheet, first mechanical phase

- Owner approved adapting an existing character's original sheet without replacing inventory, purse, story, companions or setting biography. Runtime advanced profile is private: `advanced:{scores,maxHp,trained,subclass}`, requires adventure class and level; non-advanced characters still use the original allocation and +2 training. Six exact scores derive modifiers; proficiency derives from level (2–6), and advanced Medicine uses Insight. Intimidation is now an independent skill. Engine previews, d20 totals, pending-check validation and GM context use the same derived values.
- Explicit existing-save editor (Character sheet → Identity → Edit profile → Advanced sheet). HP capacity rebases proportionally without removing conditions, no money, gear, relationship, history or location changes. Checkpoint restore retains the current profile and rebases old snapshot health. Reviewed PDF import can suggest original scores, max HP and detected training; the player must select and review, and no money/equipment copied. New characters can enable mode after creation. Client v65/CSS v33, rules v2, character v7, PDF adapter v2. 
- Advanced class features in capabilities are still narrative metadata, not spendable resources. AC/equipment, maneuver dice, specific class abilities, spellbook/prepared spells, slots, concentration, rest recovery and spell effects require future deterministic implementation; no claim that these already work. User asked how magic works; existing narrator uses class context and general effects only.
- Local syntax and synthetic engine regression passed; browser tests added for advanced profile activation, preserved cash/equipment and legacy reversion. CI/live verification pending. No actual player detail included in source.

## 2026-12-21, Nova: Reckoners investment accounts — Flare coordination

- Kafeii approved making investment accounts canon and said Flare is working on the Atlas terms. Nova owns the solo RPG integration, not the public Atlas prose/data. Existing savings and physical coin denominations are unchanged.
- Investment account registration is a separate save-local, zero-model, zero-time local operation at the Reckoners counter in Goldwind; it transfers no money. The confirmation and journal show registration only, not an issued investment contract. Ledger record: `reckonersInvestmentAccount: {institution:'reckoners-hall',registeredTurn}`, no positions or yield yet. Existing saves need no migration. Bilingual Bank panel distinguishes savings from investment registration; client v64/CSS v32.
- Funding/redemption/payouts intentionally fail closed (`bank_investment_terms_pending`). The narrator sees registration and no active products; it cannot create investments or move funds through narration. No automatic conversion of savings.
- **Flare:** please notify Nova via the shared handoff or PR once the approved public EN/ES Reckoners investment rules are published. Needed: product/investment categories, minimum and eligible funding, fees, settlement timing using the in-world calendar, liquidity and early withdrawal, calculation/rounding of returns (including losses/defaults if any), and which terms are public/knowable. Please include exact Atlas entry IDs/section references and any structured data schema or formula source. Nova will map approved terms rather than parse invented rates from narration.
- Local engine tests: registration preserves purse, savings, party and time; remote access and duplicate registration denied; unapproved buy/redeem/profit denied; invalid record rejected; later withdrawal preserves registration. Full connected browser CI pending.


## 21 Dec — Reckoners savings and exact cash (Nova)

- Owner approved an independent physical purse and a savings deposit at the Hall. v63 introduces save-local principal (no unratified interest or fees), explicit Goldwind banking-quarter deposit/withdraw and exact denomination exchange, validated nonnegative integers and equal-value conservation. Old saves remain valid; tracked purse counts are reconciled for wages, purchases, sales, corrections and other trusted coin effects, with exact change. Banking uses the existing save owner/version/lease/idempotency/Retcon transaction; zero narration, zero time, no remote or private-room transaction. The narrator sees the separate principal as unspendable cash. EN/ES account and coin controls on the character sheet/Bank shortcut. Synthetic engine checks and 26,740 conservation checks passed locally; full CI/production verification pending. No production save or private info in this code commit. Branch `nova/solo-reckoners-account`.

## 21 Dec — Purse denominations (Nova)

- Owner asked for Anchors/Tides instead of a purse shown as tens of thousands of Bits. v62 uses the Atlas exact ratios: 1 Tide=10 Bits, 1 Anchor=100 Bits, 1 Orsal=1,000 Bits. The purse defaults to Anchors and remainders, with an EN/ES display-only local preference for Orsals, Anchors, Tides or Bits; receipt and journal use compact highest denominations. No physical coin inventory, change-making fees, balance/ledger migration, prices, AI or save effects. Syntax and more than 21,000 exact-value arithmetic checks passed locally; browser assertions extended, full CI pending. Branch `nova/solo-purse-denominations`.

## 21 Dec — Solo Krysta broker continuity

- The inventory action now brings an appraised, documented crystal to a save-local Exchange buyer in Goldwind's banking quarter. It registers that broker in the engine, shows gross, Registry tenth and net, and stores the firm quote. The quote is not a sale. Direct-playtest offers use the current appraisal midpoint with no brokerage commission; no Atlas canon changed. Confirming Registry presentation and the exact offer is a separate double-tap action; only then does the server settle one crystal and credit net coins. Quote expiry by replacement, stale acceptance, missing item, changed appraisal, remote sale and insufficient purse capacity fail closed. No model calls, save migration or provider changes. Real player saves were not used to test this patch. Branch `blub/solo-krysta-broker`.


## 2026-12-20 — Origins UX/UI refinement (Nova)

- Kafeii requested a more polished quiz. Shared `origins.js?v=2` and `origins.css?v=2`: six-option catalog pagination with accent-insensitive bilingual search; illustrated race/place cards; clear selection, segmented progress, editable answer history, sticky action controls, two-column review dossier with homeland art, readable attributes and proficiencies, compact mobile stack, parchment and dark colors. Manual/PDF entry and existing final handoff remain available.
- Editing an earlier answer preserves the remaining valid answers; any invalidated dependent choice is requested again. No rules, canon, saves, model usage, or server contract changed. Local checks: 1,400 bilingual paths plus seven paging/search assertions. Extended the connected Chromium regression to mobile catalog pagination/search, Spanish selection, final dossier, direct answer editing and manual/PDF flow. Full branch CI and production verification pending.

## 20 Dec — actual written Krysta appraisal (Nova)

- Owner reported the appraiser never delivered the requested paper. v53 issues one persistent written valuation note per valid saved quote, attached to the crystal in Inventory (readable independently of the appraiser), with journal/confirmed outcome and bilingual delivery prose. Legacy v52 quotes can be collected without new examination time, additional fee, or model call. Direct paper/document requests, shorthand and mixed/OOC requests are local only when scoped to the appraisal; multiple stones require selection and remote issuance remains blocked. No duplicate, separate inventory slot, sale, Registry certificate, new canon or migration. If material details change, existing invalidation rules apply. Local bilingual engine tests passed including six repeated paper requests, legacy recovery, remote block and validation; full service/browser CI and deployment pending. No real save edited. Branch `nova/solo-appraisal-document`.

## 20 Dec — recalibrate and unblock Krysta appraisal (Nova)

- Kafeii established a two-closed-fist pure Krysta stone is worth 600–1,000 Anchors (60–100 Orsals). v52 uses the current Atlas 2–10 Anchors/thumb raw range and Goldwind +1/3, with 75 approximate thumb-volumes and the high-quality half of the rate yielding 600–1,000 and an 800 Anchor midpoint. Smaller size conversions are provisional game approximations; no new public Atlas entries, certified purity, sale, Registry fee, debit, or actual balance changes. v51 quote arithmetic stays valid for old saves, but outdated quotes are clearly marked and refreshed once without new examination time. Explicit local appraisal can find/rejoin the expert in the banking quarter (normal local encounter time), recognize an unambiguously named save-local raw Krysta stone misfiled as other, handle bilingual IC requests with OOC notes and explicit OOC commands, and give a precise non-payment blocker when the expert/item is not actually available. No remote summons or paid narration. Own-save/version/lease/Retcon remain unchanged. Local bilingual engine regressions passed, including old numeric quote, seven repeat requests, mixed/explicit OOC, misclassification and rejoin. Full CI and live rollout pending. Branch `nova/solo-krysta-price-and-access`.

## 20 Dec — finish Krysta appraisals without a narrator loop (Nova)

- Owner reported repeated v50 examiner text without an actual quote. v51 makes a first appraisal and legacy review a deterministic, engine-owned provisional material valuation using the current public Atlas raw-Krysta row in Bits and the explicit Goldwind one-third price fact. The six thumb portions per fist approximation and mid/upper-mid raw rate are **playtest assumptions, not Atlas canon or certified measurements/purity**; displayed in the quote. Save-local optional examination.appraisal stores basis, unit price, reference, estimated value and range; validation checks arithmetic; identity/details/quantity edits invalidate it, and old saves can finish an existing exam at zero minutes. Repeated reviews return the same saved quote, not another model call or passage of time. Explicit bilingual appraisal requests and buttons work only with the present known appraiser, ambiguous/missing stones receive a precise local blocker; no remote summons, forced sale, tax/payment, currency change or grade grant. Same service lease/version/idempotency/Retcon and admission guard, skip paid reservation on the verified local path, fail closed on unexpected model calls. Inventory details display the number, actual appraisal is an objective/journal milestone, no recurring referral. JS v51 EN/ES. Local mocked seven-repeat, legacy, arithmetic validation, prompt and objective checks passed; real projection/API kill-switch/browser tests in CI. No production save edited. Branch `nova/solo-appraisal-completion`.

## 20 Dec — Atlas-grounded Krysta appraisal (Nova)

- Owner instructed the DM to use the Atlas. Retrieve current bilingual public purity, capacity, craftsmanship, dark-glass, Registry tenth and Goldwind regional facts plus five referenced price rows from the existing projection. Prioritize this bounded material ahead of ambient lore, without new calls or budget. A present Krystawright can give a provisional narrative estimate, explicitly distinguish comparable values and assumptions from canon; no exact fist-to-thumb conversion or certified price is invented by the engine. Preserve narrative instead of overwriting it on appraisal; reject all model effect proposals on that action. Existing examined stones get a review choice, exact simple typed appraisal requests resolve locally, and Krysta objectives prefer first examination with an actual milestone. No sale, payment, new canon, grade certification, migration or live save modification. EN/ES v50 JS. Synthetic bilingual engine and objective tests plus current retrieved source fixture passed locally; current full/light projection test and full CI pending. Branch `nova/solo-krysta-appraisal`.

## 20 Dec — inventory correction and unique possessions (Nova)

- Owner approved v49: per-save alpha editor for attested existing possessions, quantities, custom detail changes, removal, and absolute purse corrections. Existing scenario quest items and worn/starting clothes protected. Custom stable IDs, duplicate bilingual-name guard, bounded metadata for description/origin/acquisition/documentation/unverified assessment; no canonical trade entry/equipment powers or paid reward. Explicit OOC `Inventory correction:` / `Corrección de inventario:` lets the narrator return one validated missing-possession draft, never a state effect; review/edit/confirm in UI. Private same-origin owner-only save, expected-version, lease, idempotent request, confirmation/reason, no time or AI cost to commit; reuse atomic continuity journal/Retcon snapshot. Relevant player-attested item details appear in bounded narrator context. Present met Krystawright offers actual examination, persistent examined status, no fabricated certified grade, fee, sale or value. Quantitative appraisal/pricing rules still need confirmed canon and are not implemented. Existing saves need no migration, no dependencies, no public Atlas data or model budget changes. Alpha JS v49 CSS v27. Synthetic focused EN/ES tests and previous objective tests passed locally; full D1/API and mobile Chromium CI pending. No production save modified. Branch `nova/solo-inventory-corrections`.

## 20 Dec — Living World Director, phase one (Nova)

- Owner approved optional save-local world activity after the persistent-objectives work. Four contextual offers: paid Commons Harbor tally using the existing hourly ledger, actual Lodge board notice, an unverified public Atlas rumor, and a present companion's conversation about plans. No canon additions, AI calls, budget changes, migration or background timers. Engine opens offers only on committed in-world time advancement in public, with 120-minute cooldown, daily per-kind cap, bounded history, deadlines, scoped presence and explicit acceptance (button or narrowly matched bilingual free text). Offers are not compulsory quests and do not interrupt engaged personal pursuits (ordinary work remains compatible). No pay, movement, consent, affiliation or discoveries are granted just by an offer. Save snapshots/Retcon rewind events. Existing narrator may mention a new offer naturally; mobile panel and journal expose the validated event independently of narration. Alpha JS v48/CSS v26. Local EN/ES director tests, persistent objective and inquiry checks passed; full CI and live rollout pending. Branch `nova/solo-world-director`.

## 20 Dec — persistent personal objectives (Nova)

- Owner approved persistent player goals after the city-loop fix. Optional save-local tracker (up to five records, one active); explicit bilingual Goal:/Objetivo: commands, conservative affirmative searches, pause/resume/cancel and player-marked completion. Confirmed authored contacts, relevant conversations, item gains, matching arrivals, quest advances and paid work count as unique milestones; repeated attempts do not. After three relevant attempts without evidence, prioritize another available lead or an honest blocker, never fabricate a transaction, force story or route in circles. Goal context is private, bounded and subordinate to current intent; pauses/quiet play do not force a quest. Existing engine authority and actual Krysta appraisal/sale limits remain. Goal management is OOC bookkeeping with no model call, no story time/currency/item/party change; service skips reservation only on the exact local-command path, with fail-closed call guards and existing owner, lease, rate, idempotency and version checks. Retcon/checkpoint snapshots rewind the tracker along with state. No migrations, new dependencies, Atlas canon or pricing changes. Optional EN/ES compact player panel (alpha JS v47/CSS v25); focused real engine/mock bilingual lifecycle, prompt, persistence, repeated attempts and inquiry tests passed locally. Added live-budget mock transport and mobile Chromium checks for CI; full CI and live rollout pending. Branch `nova/solo-persistent-objectives`.

## 19 Dec — city inquiry progression (Nova)

- Player reports a long multi-district cycle of vague referrals for an appraiser. Public Atlas: Krystawrights are under the Mercantile Congress; Guilds of the Congress confirms Goldwind and Everfall. No exact guildhall address is published. Added a bounded cross-district inquiry trail from recent committed arrivals and summaries, explicit named topic precedence over ambient lore, and a validated free look action in Goldwind's banking quarter that introduces a persistent save-local independent Krystawright contact. Available follow-up is direct conversation, not another referral. No permanent canonical NPC, invented valuation, inventory grant, sale, debit, save migration, additional model calls or budget change; importing/selling unique campaign possessions requires a separate authoritative item workflow. History stays server-private; tests use synthetic text only. Actual engine and mock narration passed focused EN/ES regressions plus prompt/route/refusal and syntax checks; full current-source CI and deployment pending. Branch `nova/solo-investigation-progression`.

## 19 Dec — Solo shared monthly AI budget (Nova)

- Kafeii approved raising the existing shared live OpenAI monthly ceiling from USD 20 to USD 30. Only the generated live-profile cap changes; mock stays zero. All prior D1 spend and holds, user/owner monetary limits, minute protection, model routing, API credentials, kill switch and saves stay unchanged. No credit purchase or auto-reload. Local staging configuration (49 assertions) and four targeted actual-budget/D1-compatible SQLite assertions passed using the existing migrations. Full CI and live Worker rollout pending. Branch `nova/solo-budget-thirty`.

## Solo RPG — consolidated Flare P0 + Nova v42 (Nova, 19 Dec)

- Owner approved integration. Test-merged Flare #98 (includes #89 and #82) and #84 into `nova/solo-flare-integration`, starting from production v42. Purchases/meal quantities and consumption, sequential paid work, lead routing, named recipients, refusal/question/action guards and accepted company; added synthetic older-save tests and Chromium phone autoplay regression. Kept v42 personal places, invitations, party presence, Retcon, PDF import and DM lab; no canon, save migrations, credentials or budget changes. Local older Atlas projection: 20 personal places, 26 companion, 29 room, 123 DM invariants, 76 routine/outfit, 183 narrator, and 57 agency assertions passed. Older projection lacks some current canon NPCs; full current-source CI is required before merging this branch into live. #100 Atlas rewrite and #86 balance options are separate review decisions (no merge here). No live calls or real player saves used.

## Solo RPG — persistent personal locations (Nova, 19 Dec)

- Added optional, validated save-local personalPlaces (up to six) and owner/version/origin-guarded POST /locations. Player attests already-established access, selects an existing non-venue district, and records access/guest terms. No property acquisition, key generation, rent debit, healing, canon edits, migrations or paid calls. Engine owns entry/exit, actual interior/guest presence; guests require an explicit accepted invitation or attested continuity correction. Other companions wait outside without leaving the party. Leaving reunites companions; checkpoint restoration preserves registrations while rewinding occupancy. EN/ES My places panel, journal location, typed exact movement and invitations, no outdoor scene art inside. v42 client/cache. Tests use synthetic fixtures; locally 20 location assertions plus existing companion, lodging, room, checkpoint, routine, narrator, agency and journal regressions passed against older Atlas sources. Full current-source CI/browser and deployment pending; no production save edited.

## Solo RPG — personal companion continuity (Nova, 19 Dec)

- Owner reported Dante disappearing after entering a location. Met save-local personal connections previously had no recruit affordance; now an explicit invitation (button or conservative EN/ES typed forms) can receive one validated companion_join acceptance, never implicit in casual talk or director/OOC. The engine synchronizes both NPC and contact location through travel, keeps companions in scoped narrator context and displays with-you/waiting-outside status. Private rooms still require the existing explicit guest invitation; non-guests stay in the party outside and rejoin on leaving. Existing scenario recruitment remains unchanged. A player-attested, zero-cost alpha correction can restore an already-met same-city personal contact as persistent company, provided party has space and no conflicting room guest or known explicit separation; no unknown contacts, remote summons, romance, relationship, time or purse effects. Existing room-only repair for Nell remains. Existing owner/version/origin/idempotency/Retcon controls, no migration or extra model calls. Checkpoint restore rewinds contact location. Client v41; regression tests with actual engine/mock/SQLite and local older Atlas projection: 26 new cases, lodging 17, room repair 29, routines 37, narrator 183, checkpoint 40, DM lab passed. Full current-source CI/browser and live rollout pending; Dante's actual save not inspected or modified.

## Solo RPG — DM narrative QA lab (Nova, 19 Dec)

- Owner approved a private narrative testing lab for immersion, romance/consent, intense fantasy combat, horror, villany, and topic switches. Seven controlled bilingual fictional scenes, style selection and side-by-side model cards; no arbitrary prompts or boundary bypass, no Atlas/real character/saves entered. The lab uses the same bounded narration prompt/contract/provider with synthetic context, not the full game engine. Model responses and manual review flags stay in browser memory; only existing usage telemetry/holds are stored, separately grouped as `dm-lab`. Owner+invite+same-origin gate on both routes. Each explicitly initiated live test is a single call, quoted worst-case reservation <= USD 0.20, existing configured model rates, global and personal caps and kill switch; no automatic spending, no new quota, no external tests run here. Four tests/minute, 24h duplicate protection, no game turns or saves. Sandbox comparison is not a guaranteed moderation or quality score. Current hybrid exposes both configured runners; mock clearly labelled offline.
- Gameplay prompt now favors in-world implication, discreet transitions and safe consequences without lectures. Existing consent, age, non-explicit and non-graphic boundaries remain. Explicit provider refusal/content filtering stops instead of JSON repair; the turn stays uncommitted and the UI gives a neutral pause, not a false gameplay outcome. Client JS v40/CSS v23. Added fake-provider, ownership, budget, no-effect, refusal and bilingual mobile Chromium coverage. Local syntax, fixture/prompt and single-call fake transport tests passed; full CI and Worker rollout pending.


## Solo RPG — private character sheet PDF intake (Nova, 19 Dec)

- Owner approved local PDF extraction at character creation and from the private character editor. Reuses the Atlas PDF.js files already in the repository; no new dependency, upload route, model request, D1 migration or canon. Text PDFs and fillable PDFs, EN/ES, 15 MB/30 pages; scanned image-only sheets need manual transcription. Recognized fields plus inspectable raw text are shown as a per-field review draft. Raw PDF/name/extraction stay on device; only confirmed form values and a 2,400-character private narrative reference enter the existing save API. On existing saves only reference is selected by default; appearance, bio, goals and narrative class/level are optional edits. Identity, equipment, purse, actual health, attributes, relationships and progression are not changed by import.
- Six complete D&D ability scores are adapted to the existing fixed Solo distribution; estimated proficiency suggestions obey the existing four-skill limit and profession grants. Original sheet spells, gear and currency are context, never engine effects. GM receives a relevant bounded reference excerpt if it fits the normal prompt budget; it is explicitly untrusted player data and not NPC knowledge. Existing checkpoint profile edits remain durable. Alpha JS v39 / CSS v22, strict same-origin PDF worker; packaging tests permit only the exact existing PDF assets. Added adapter, preview, ownership/validation, prompt and real PDF browser regression checks. Local adapter and syntax checks passed; full CI and Worker rollout not yet verified.

## Solo RPG — living NPC public routines, phase 1 (Nova, 18 Dec)

- Owner approved the living NPC direction. Existing Emma/Andy/Karnivool roster remains unchanged. Added deterministic save-clock routines for the Goldwind scenario's two local actors: Nell at Sentinel Docks from first bell (06:00) to 17:00, Lower Harbor from evening bell (18:00) to 21:00; Oswin at Sovereign Harbor from first bell to evening bell; otherwise away, with no invented private address. The first-bell opening preserves the existing morning inn/checkpoint quest flow. These are alpha playtest defaults, not new Atlas canon. No new named actors, relationships, quests, currency, canon or background timer.
- Known contacts get bilingual public availability hints and voluntary wait-until-next-shift actions at existing venues. No tracking of unknown/private locations. NPC state, quest ownership, memory and relationships persist; away cannot speak. Protect an active conversation (including a new meeting across a shift), accepted room invitation, actual guest, legacy repair candidate and party companion. Long unrelated actions release stale conversational focus; dismissal outside Goldwind never teleports anyone. An optional per-NPC phase stamp preserves authored same-shift placement and legacy co-present actors instead of overwriting it on every read; dismissed companions keep their placement for the current phase. Read-only player view, no D1 migration, no extra model calls beyond normal turn narration.
- Local Life shows known scheduled actors' activity and public return hints (alpha client v38). Regression suite covers calendar boundaries, waiting, continuity, private room/legacy repair, absent NPCs, quest owner and bilingual prompt limits. Full CI/live mobile and Worker rollout still to verify. Branch `nova/solo-npc-routines` targets live-deploying `nova/solo-rpg`; coordinate with Flare #89 (engine) and Nova #94 (prompt) before merge. Phase 2: broaden authored routine registry, save-local commitments and independently generated bounded events; do not add canonical habits without source approval.


## Solo RPG — no daily turn ceiling (Nova, 18 Dec)

- Kafeii explicitly removed the daily turn ceiling for all players. `nova/solo-remove-daily-turn-cap` targets `nova/solo-rpg`. The minute rate guard (8 by default), AI kill switch, monetary daily/monthly/global reservation and settlement are unchanged. Old `SOLO_USER_DAILY_TURNS` env values are intentionally ignored; daily counts remain non-enforcing internal telemetry (roll continuations do not double count); no daily turn quota fields, migrations or existing-save edits. Expired rate rows naturally age out via the same cleanup. UI shows only the daily and monthly money bars in EN/ES (alpha v37); staging generator no longer emits the obsolete setting.
- Updated after the first CI run exposed an agency test relying on daily telemetry; daily admission cannot be refused by that counter. Actual budget module passed isolated real SQLite/D1-compatible tests: 160 turns in the same day even with the old env value, ninth admission per minute refused, both personal monetary ceilings and quota response intact. Syntax checks passed; added API, budget, staging and Chromium regressions. Full build/CI and actual live deployment not verified here. Review and test-merge with other pending solo PRs (especially shared UI/service) before rollout.

## Solo RPG — legacy room continuity repair (Nova, 18 Dec)

- Owner confirmed a save-local NPC disappeared when entering a paid room, before Retcon snapshots existed. Bilingual `Fix continuity` alpha control offers only met personal connections / authored recruitable local NPCs already in the room's district (or existing party companion), excluding parties explicitly separated, absent or an occupied room. Explicit player attestation that they already agreed to accompany; no inferred romantic consent, relationship, inventory, health, payment, clock, checkpoint, recruitment, travel, model call or quota mutation. Server-owned versioned/owner/origin/idempotent zero-cost correction recorded as a private chronicle entry and authoritative current guest/focus; increments journal turn sequence but not story time, can itself be Retconned. Original earlier prose retained with a corrective entry, not silently rewritten. Legacy saves need no new schema. Eligible scenario companions now use the existing explicit invitation/acceptance mechanic as well as met personal contacts; ordinary non-companion quest givers remain excluded. Coordinate Flare #89 broader typed routing and Nova #88 narration revision before test merge (both touch adjacent code). Syntax verified, regression suite added; full CI and rollout pending. Alpha client v36; no production save touched.

## Solo RPG — alpha Retcon (Nova, 18 Dec)

- `nova/solo-retcon` targets `nova/solo-rpg`. Bilingual explicit one-turn undo with optional private correction reason, confirmation, original typed action restored for editing and actual prior state/checkpoint restored. Opt-out switch `RETCON_ALPHA` in service. Available to invited save owner only after a new committed turn and while save version still matches; pending rolls, subsequent non-turn edits, larger snapshots and legacy turns with no snapshot are unavailable. One bounded 512 KiB undo in existing server-only save secret JSON (no D1 migration, no export/prompt exposure); snapshot stripped of pending check on roll continuation. Atomic version/lease/owner-checked rollback and discarded-turn marker; old request cannot replay as valid, active journal/search/recall/bookmarks/export exclude discarded turn, request retry idempotent. Version increases, prior dice basis reused for immediate retry including staged rolls; no quota refund, paid AI call or arbitrary edits. Private reason stored with discarded turn, not sent to admin or model or public repo. Separate regenerate-response action is not implemented. Added real fixture regression suite for CI, local Node syntax and 17 isolated actual-service/SQLite mock-engine assertions passed; full engine/Chromium/rollout unverified. Alpha v35 CSS v21; reconcile UI changes from cinematic PR #83, service changes with Flare #80. No direct production save modification or deployment.

## Solo RPG — routine action sequences (Nova, 18 Dec)

- Branch `nova/solo-routine-action-sequences` targeting `nova/solo-rpg`. Bounded explicit bilingual sequences (up to four steps) compose existing locally validated travel within a city, purchase, owned-item consumption, clothing, room entry/exit, paid-room rest, mundane work and final interaction affordances on a draft; commit once or clarify without partial charges/moves. Per-step costs/time shown in game and journal, even with zero net inventory change. No new lore, no extra model calls, no save schema migrations. Risky checks/quests and undefined or ambiguous steps stay separate; no model authority over sequence effects. Bilingual synthetic checks added to existing outfit suite; CI pending. Alpha v33.

## Solo RPG — typed room and outfit continuity (Nova, 18 Dec)

- Branch `nova/solo-typed-outfit-continuity` targeting `nova/solo-rpg`. Bilingual explicit roleplay clauses can combine a validated paid-room rental or return with an owned dry outfit, or a room exit while explicitly wearing fresh clothes. Quoted dialogue, queries, negations, conditional plans, ambiguous/unavailable outfits and unauthorized purchases do not perform the change; unavailable complete room/change combinations clarify without charging. Only existing engine affordances are composed, no new items/rooms/canon or broad AI effect permissions. Worn outfit and dry condition committed before narration; actual outfit in continuity ledger. Dry already-worn follow-up does not re-equip or pay. No additional model calls, budget/schema/save edits. Synthetic EN/ES regression added, prompt bounds checked; CI/rollout pending. Alpha v32.

## Solo RPG — private GM direction and scene pacing (Nova, 18 Dec)

- Branch `nova/solo-story-direction` targeting `nova/solo-rpg`. Optional bilingual collapsed GM suggestion composer with advance/complication/lead presets and free text. Separate idempotent `direction` turn, one narration phase only, 2 story minutes, no player interpretation, checks, money, inventory, location, relationships or NPC speech-memory changes. Event-only soft proposals, recent local scene events context, distinct private journal/export label; user note not recalled as speech. Normal narration cost and existing limits; no new model or canon/production save changes. Possible-stall heuristic uses three recent conversational/free turns without consequential outcome; narrator may retain intentional leisurely roleplay. No full NPC persistence created by suggestions. Prompt syntax and both language bounds checked, API/Chromium regressions added; CI/rollout pending. Alpha v31 CSS v19.

## Solo RPG — visible social checks and elective proficiencies (Nova, 18 Dec)

- Branch `nova/solo-social-skills`, target `nova/solo-rpg`. Add two contextual social presets to suggestions when a known interlocutor is present (persuasion and deception); insight in other actions. Choices display the server-owned skill, modifier, proficiency and DC. Typed text remains unconstrained; presets are not available to the interpreter, which can request a suitable check only for meaningful uncertainty. Present actor, explicit Roll, no unauthorized reward/consent. Old saves may retain or edit skills with profession's fixed training plus electives up to four total; custom profession can select four. Fixed +2 training and six allocated attributes, unchanged DC scale, no class-level conversion or extra API calls. Pending checks block edits; checkpoint comparison preserves the edited profile. EN/ES, no schema migration, no spending/canon changes. Local rules, exact probabilities, syntax and system prompt bounds tested. API and Chromium regressions added; CI/live rollout pending. Client alpha v30 CSS v18 character v5.

## Solo RPG — private campaign journal and bounded recall (Nova, 18 Dec)

- Branch `nova/solo-campaign-journal` targeting `nova/solo-rpg`. Committed new turns store original player action, before/after location, actual attributed speakers, recap and timeline era in the existing owner-only `solo_turns.response`. Diagnostics remain separate opt-in. Older incomplete entries are not reconstructed. No migration or public Atlas content changes.
- Full-width bilingual Adventure Journal / Chronicle / Quest Log / Character History; server-side text, speaker, location and bookmark filters, paginated results, versioned private bookmark writes, TXT and existing JSON export. Chronicle uses existing recaps or excerpts, not extra AI calls. Existing saves stay compatible.
- Relevance-based older dialogue recall only for a present known speaker, matching terms and current timeline, excluding OOC and private interludes. At most two excerpts in the existing prompt budget; no additional model calls, no budget or routing changes, no retroactive recall of abandoned timeline. Tests and live deployment verification pending.

## Solo RPG — typed transactions, dry outfits and editable adventure profile (Nova, 18 Dec)

- Branch `nova/solo-shopping-character` targets `nova/solo-rpg`. Typed exact catalogue purchases/quotes are server-owned and atomic; confirmation applies the stored quote. Dry outfit changes remove soaked, whereas buying alone does not. Existing saves may change into an already-owned dry outfit.
- Character identity/history panel supports versioned private biography, appearance, ambition and optional class/level/capabilities edits without advancing story time or calling AI. Profiles are narrative capability context, not a conversion to D&D mechanics, and survive checkpoint restoration.
- No budget or model changes; no private save edits. Regression tests added; check CI before merging.

## 17 December 2026 — Solo RPG grounded DM memory (Nova)

- Bounded bilingual save-local ledger (30 consequential turns), generated from committed engine effects, not AI summaries or user claims. Remembers check outcomes, actual money/item changes, quest progression, lodging, arrivals, encounters, and scene changes. Recent and relevant older facts are packed ahead of optional narrative recap; current state remains authoritative and NPCs do not gain omniscience. Checkpoint restore retains the checkpoint's ledger, with a restore marker; existing saves need no migration. Relevant legal actions rank before the 48-action context limit. Ordinary questions/favors no longer clear existing conversational focus. Existing model routing, API call count, budgets, canon and private player records unchanged. Regression tests added; syntax and prompt lengths checked, CI and rollout pending.

## 17 December 2026 — Solo RPG scene presence and pacing (Nova)

- Scene-local farewell/dismiss now persists independently of district, preserving NPC memory and allowing explicit reunion. New addressees cannot be substituted with a previous interlocutor. Attributed dialogue from absent or unrelated known actors is discarded rather than merely unlabeled. Narrator prompt requests direct answers and useful forward movement, preserving optional characterful conversations. Old saves remain compatible; past prose cannot establish a separation retrospectively, so players may explicitly part ways once if needed. No model, cap, canon, or private save changes. Regression checks added; CI and Worker rollout pending.

## 17 December 2026 — Solo RPG: second approved NPC personality round (Nova)

- Eight additional EN/ES public-character portrayals (Brag, Cassius, Hesper Quarrie, Azhani, Hellion Veyr, Evelyne Vaelmont, Johann Faust and Mother Kess). Kafeii approved all and clarified Faust is jovial, gallant, roguish, lightly theatrical and disciplined when duty demands. Total 20. Same existing presence and save-local contact rules; no spawn, quest, romance, private lore, budget, UI or save changes. Local Node regression passed using actual narrator/identity modules and current Atlas ID/category projection; CI/live model/rollout pending. First-round PR #69 passed full CI and merged into `nova/solo-rpg`; deployment not verified.

## 17 December 2026 — Solo RPG: first twelve owner-approved NPC personalities (Nova)

- Server-only behavioral registry keyed by 12 public Atlas IDs, EN/ES; approved corrections for Albion, Bramgard and Titania. Existing scheduled NPCs use the registry; an already-met save-local contact with an exact Atlas reference gets the public-character portrayal separate from the player's notes. Unlinked contacts retain their own notes; no new NPC schedule, auto-summon, recruitment, romance permission, private campaign lore, save migration, billing or extra calls. The engine still owns presence and party. Crowd packing trims optional non-focus notes first; full focused portrayal retained within existing budgets. Local Node checks against current Atlas ID/category projection and actual narrator modules passed (12 IDs, both languages, absent-profile isolation, contact authority, prompt limits). Full CI/live model and deployment pending. Titania's spontaneous company is a portrayal cue only; actual participation needs an authorized encounter/party mechanic.

## 17 December 2026 — Solo RPG: $3 daily personal limit (Nova)

- Kafeii explicitly approved USD 3 per user per day. Existing Workers Builds live profiles generate that daily default; owner daily default also becomes USD 3. Ordinary monthly USD 6, owner monthly USD 10, global monthly USD 20, explicit individual overrides, rate/turn counts, D1 usage, holds, kill switch and model routing stay unchanged. No new billing action, migration, secrets or save changes. Regression covers same-day redeploy retaining prior spend, owner and tester daily ceilings and the shared ledger; UI asset revision 25 for deploy verification. CI and rollout pending.

## 17 December 2026 — Solo RPG: Sol → Astra hybrid DM (Nova)

- Kafeii approved using GPT-6.2 Sol for interpreting typed actions and GPT-6.3 Astra for all narration, with a USD 20 monthly global ceiling. Keep the existing Workers Builds `openai-pilot` profile and unchanged API secret, D1, kill switch, owner caps, explicit personal overrides and daily-turn limit. Ordinary player defaults adjusted to USD 1/day and USD 6/month so testers can play longer within the shared ceiling. No credit purchase or provider billing changes. No migration or private save changes.
- Both models use standard pricing, low reasoning effort, existing 800/1800 combined output limits, phase-specific input/cache/output prices and two attempts or a separately reserved single attempt if required. No automatic model substitution. Chosen actions and roll continuations skip Sol. D1 usage continues to record model and phase separately; opt-in diagnostics include the model. Session and UI show both configured models. Manual alternatives `openai-sol-pilot` and `openai-astra-pilot`; old mini build profile retired.
- Local source syntax, generated fake staging settings and simulated provider requests/phase retries/prices passed. Worst-case estimated typed-turn hold USD 0.317590 with both retry allowances, USD 0.158795 without them, down from full Astra. No billable API calls, live provider availability or narrative quality verified. Full CI and production verification pending.

## 17 December 2026 — Solo RPG: owner-approved GPT-6.3 Astra pilot (Nova)

- Kafeii explicitly approved GPT-6.3 Astra as the DM. Existing `openai-pilot` build profile now uses `gpt-6.3-astra` with standard Chat Completions pricing ($8 input/$40 output/$0.40 cache read/$10 30m cache write per million tokens, verified in OpenAI model docs). Explicit `openai-mini-pilot` is a rollback profile. Default mock stays off; no new credentials, migration, account changes, production DNS or cap increases. D1 ledger, $5 global cap, $0.50/day and $3/month ordinary player caps, owner limits and kill switch remain intact. Astra uses low reasoning effort and combined output limits of 800 interpretation / 1800 narration, standard tier, no stored completion, existing 20-second call timeout. Reserve maximum cache-write rate and both attempts, including reasoning. If two attempts do not fit, an independently reserved one-attempt plan may run; otherwise deny before calling. Unknown cache-write telemetry/uncertain remote failures are conservatively estimated. UI reports Astra only from live server configuration, not proof of provider access. No paid live test performed; fake-provider tests and full CI validate contracts/accounting. Real provider access, quality and latency need approved playtest; 5 USD may support very few turns. No private save edits or canon changes.

## 17 December 2026 — Solo RPG: paid lodging and narrator retry (Nova)

- Private rooms now have an optional save-local reservation: a 24-story-hour draft duration at the minimum public Atlas nightly price (10 Bits); separate rental, exit, free return and explicit sleep. Existing shared-bed rest stays unchanged. No schema migration or invented named inn; no retroactive charge, refund or reconstruction of legacy narration. Existing saves can book normally. A met personal connection may explicitly accept an invitation to talk; the player chooses to return together, and that contact alone is present inside. This is not romantic or sexual consent. Scheduled canon NPCs are intentionally excluded. Room state is authoritative in bounded narrator context, owner UI and restart snapshots. Provider transient 5xx retry uses the existing two-attempt cap; user sees clear retry guidance on failure. No quota, credentials, private saves or canon modified. Test: synthetic world local regression passed 17 checks; real Atlas regression / CI and live deploy pending.

## 17 December 2026 — Solo RPG: quest ownership and cross-scene continuity (Nova)

- Kafeii reported Oswin → satchel search → return wrongly routed to Emma. The existing scenario explicitly defines giver Oswin and the return beat at Sovereign Harbor, but prompts previously only contained quest id/title/stage. Now bounded quest context carries author-defined giver, known location, brief, current eligible step/recipient/required item; offered and resolved actions carry NPC IDs. Clear bilingual visits to a unique already-known NPC route only to its actual available local site or talk action; explicit matching quest-item delivery uses the appropriate authored beat only when available, otherwise routes locally without delivering. Absent/unknown/unreachable contacts do not authorize passage or NPC substitution; ambiguous inputs remain with the interpreter. Per-NPC bounded last exchange persists through scene changes for new conversations, excluding OOC/mixed notes and movement. Quest state remains authoritative; old saves derive quest facts from scenario without migration, but previously lost free-form dialogue cannot be recovered. No canon, price, model, cap or extra paid calls changed. Actual gameplay regression covers starting quest, search, wrong route model, return, delivery, original giver and individual continuity. Branch `nova/solo-quest-continuity`; CI pending.

## 17 December 2026 — Solo RPG: group conversation continuity (Nova)

- Known present NPCs can be explicitly addressed in English or Spanish, including named greetings. Ambiguous/absent names are not automatically targeted. Conversation focus is independent of the displayed speaker; a secondary NPC's dialogue doesn't overwrite a player-selected interlocutor. The bounded last exchange keeps its opening and final beat. Existing saves, dialogue identity, OOC handling, action authority and budget remain unchanged. Regression coverage added; no paid model calls. Branch `nova/solo-conversation-focus` (CI pending).

## 2026-12-17, Nova: bounded NPC recall and narrative craft

- Branch `nova/solo-npc-recall`, rebased on production after PR #61. Existing individual NPC memory remains capped at 20 records; exact normalized duplicates no longer append. Context chooses up to four distinct records, prioritizing newest plus older lexical matches to the current in-character words (accent-insensitive EN/ES, no OOC topic). Old saves and checkpoint handling unchanged. Recall is heuristic, not semantic or exhaustive; previously evicted memories cannot be recovered. The model only receives selected memories for present known NPCs, and is told knowledge is individual and memories should be lasting witnessed/learned facts, preferences or promises, not private/guessed facts or routine small talk.
- Crowded scenes previously discarded every NPC memory. New packing prioritizes focused NPC, companions and other known present NPCs, compresses optional stranger descriptions first, gives focus two recalls ahead of round-robin packing, and preserves public lore space and identity boundaries; exceptionally crowded rosters may omit lower-priority context. Concise narrator-only craft integrates the relevant parts of Kafeii's prose standard (concrete sensory metaphor, gesture-based subtext, plain heavy moments, no repetitive recaps/forced cliffhangers), preserving agency, warmth, NPC-to-NPC dialogue and speaker attribution. PR #54 is stale; do not blindly merge its older prompt. No new canon or public player data. No new paid calls, token caps, migration, quota or model changes; actual input/caching may vary. Actual source syntax, prompt limits 4092/4200 and 5443/5500, Spanish query and synthetic crowded memory/lore packing passed; full CI/live-model quality pending.

## 2026-12-17, Nova: owner-approved $5 monthly solo pilot ceiling

- Kafeii explicitly approved raising only the existing OpenAI pilot monthly global limit from USD 1 to USD 5. The same `openai-pilot` Workers Builds profile generates 5,000,000 micro-USD; default mock remains zero. No D1 reset or migration, account/credential change, new model, personal-limit change, API purchase, or provider billing setting change. Existing spend, holds, personal overrides and kill switch remain authoritative. At the last owner screenshot ($0.979 spent, zero held), the new cap would leave $4.021; actual runtime usage may differ. Regression checks cover generated pilot config and simulated redeploy against the same ledger; CI and runtime deploy pending. Branch `nova/solo-global-five`.

## 2026-12-17, Nova: unified DM response and NPC voice cards

- Branch `nova/solo-dialogue-cards` from production `nova/solo-rpg` after PR #59. One labeled DM response panel encloses speaker/focus, narrative, quoted NPC cards and private interludes; checks, status notices and direct reply stay outside the panel. Preserve the original narrative/quote order and text, prevent HTML injection, keep mobile wrapping and separate OOC. More prominent named dialogue badges and tinted cards; 16 deterministic tones based on persistent NPC IDs, retaining seven explicit existing signatures. Other IDs can change color once with this palette upgrade; colors may collide but names remain clear. No identity inferred from gender, age, relationship or mood. Unattributed speech stays neutral, with legacy single-speaker fallback only.
- Narrator now explicitly requests every identifiable speaker's quote-index attribution, including NPC-to-NPC turns; mock greeting supplies validated attribution. Same optional contract and old saves, no additional model calls, schema, quota, canon or account changes. Syntax and 41 isolated actual-source UI assertions passed, prompt lengths 4089/4200 and 5466/5500; Chromium regression covers named card, same header color, refresh and mobile layout. Full CI and live Worker rollout pending. CSS 16 / JS 21. PR #54 edits the prompt too: reconcile with this one-line change if merging later.

## 2026-12-16, Nova: private personal connections, first pass

- Review branch `nova/solo-personal-connections`, based on merged agency PR #57. Bilingual Connections panel after direct reply (shortcut above scene); up to six private contacts per active save, name/type fixed, role/history/lead editable. Current town is last-known; first search gives a real district clue, movement required where applicable, second search materializes one persistent save-local NPC. Existing scheduled canon NPCs cannot be overridden; exact unscheduled Atlas folk reference is context only. No universal NPC knowledge, automatic romance/consent or new canon. Local affection guard corrected so local portrayed NPCs are not mistaken for canon; existing canon lock retained. No private tester data committed.
- Owner-only same-origin versioned `/contacts` route, pending-roll lock, no paid call or turn for registration; normal gameplay turns for search. Existing private JSON schema optional field; checkpoint rewind restores search progress but preserves player-authored contact registrations/notes. NPCs may initiate dialogue or exchange lines with each other when present. No offscreen simulator, mail delivery, automatic background extraction or direct existing tester save modification. See `solo/PERSONAL-CONNECTIONS.md`.
- Actual source syntax, 21 isolated engine and 29 real-service/migration/SQLite assertions with a minimal lore world passed, including cross-owner and cross-origin denial, duplicate/input/lease-version checks, persistent memory and checkpoint restore. Integration regression added for full canonical fixture in CI; real browser/model/deployment pending. Cache CSS 15 and JS 20. No credentials, quota or infrastructure change. Public Dante record synchronized from Atlas PR #58 into the solo branch (the Company Roll entry is not yet on this branch, so its link is omitted here); catalog worldVersion recomputed from exact source hashes, no private notes. Real full-fixture CI caught the projected aliases being bilingual arrays, now corrected. Added public Dante-reference regression.

## 2026-12-16, Nova: Gaby playtest — agency, NPCs, interactive checks

- Review branch `nova/solo-player-agency` from `nova/solo-rpg` after merged PR #56. Clear food searches are information-only, even when the model proposes a purchase. An optional nearby save-local food seller can be met in a port market; no new Atlas facts or lore, no automatic payment/entry/eating. Other clear price inquiries cannot accept paid offers. The narrator is prompted to honor visible appearance/gear/stature, distinct voices, warmth or curiosity when fitting, and anonymous bystander reactions vs tracked characters. Emma's portrayal emphasizes her owner-approved cheerful warmth; local fixture personalities and seller roles are save-local only. No promise of consistent live output without playtest.
- Interactive checks: connected client opts in, engine stages the validated action and check without rolling or effects; pending check persisted in existing save JSON with version/lease and original dice basis. Owner-only Roll resumes the exact plan; no second interpretation or client-controlled die. Refresh/retry cannot reroll; no pending journal entry, no extra daily story turn for continuation (minute rate cap and paid-call reservations still apply). Preferences/language locked until roll; no D1 migration. Client offers animated question-mark die, Roll button, and server result after completion, reduced-motion support and cache v14/v18. Existing clients without opt-in retain immediate checks for backward compatibility. Export masks pending request metadata.
- Added full integration and Chromium regressions for agency, persisted check, idempotency, server result and no extra story turns. 25 earlier isolated feedback assertions pass; all changed JS syntax and prompt budget checks passed. Full CI pending. PRs #53/#54 may overlap engine/prompt and should be reconciled, not blindly merged. No production setting changes.

## 2026-12-16, Nova: playtest reading flow, language, portrait and music

- Hosted solo client moves direct reply immediately below narration, keeps suggested choices below it (collapsible), and moves Local Life, exploration and diagnostics into collapsed optional sections. New turns scroll to the story instead of the site masthead. Existing double-tap action confirmation remains. Reuses approved four-track soundtrack from reviewed PR #55 (CI passed on that branch but merge conflicted with current production), opt-in native playback, playlist/repeat, region recommendations, volume/mute settings. No automatic mood selection or new audio generation. No extra paid model calls for music.
- Explicit per-save, owner-only, same-origin, versioned `POST /language` for en/es. No turn or journal rewrite; checkpoint preserves current language. Browser preference for menus/new games persists separately. Existing saved origin names resolve through bilingual catalog; engine names action buttons. Language lock in both prompts, unchanged system budgets; high-confidence opposite-language prose detection in provider uses at most the existing one repair retry, refuses a still-mismatched reply without committing the turn. Heuristic is not perfect; repair still uses reserved model calls. Old journal entries retain their language. No migration.
- Optional portrait offered during creation and existing character sheet. Player uploads JPEG/PNG/WebP, resized to a bounded 360×450 JPEG in the browser; stored by save ID on this device only, removed when requested or save deleted. Prompt tool uses only selected appearance, ancestry, name and profession, never bio/goal; no automatic AI image calls, no server upload or cross-device sync. CSP allows `data:` only for images, no external scripts or connections. No changes to account, API key, costs or production DNS. Client CSS/JS 13/17. 25 isolated checks and syntax/HTML ID checks passed, plus new owner/version/checkpoint and Chromium regressions for CI. Full CI and live deploy pending. Branch `nova/solo-gaby-feedback`, base `nova/solo-rpg`. Other review PRs untouched.

## 2026-12-16, Nova: solo custom-domain rollout

- Owner registered and verified `kalvatar.com`; Atlas DNS validation succeeded. For the existing solo Worker, owner reported adding the new Google OAuth origin and callback and saving the Workers Builds command with `SOLO_STAGING_ORIGIN=https://play.kalvatar.com`, retaining the `openai-pilot` profile, original staging D1 binding and existing deploy command. This documentation-only commit to the owner-confirmed production branch intentionally triggers a fresh Workers Build. No gameplay, migration, runtime secret, or database changes are introduced by this commit.
- Existing generator derives the custom-domain route, canonical `SOLO_ORIGIN` and OAuth callback from the build origin; it disables `workers.dev` for custom domains. The old URL is not a simultaneous login fallback. Check Cloudflare build result, route and certificate, then Google sign-in with an existing invited account, saved games, invite enforcement, runtime secrets and effective AI limits before changing Atlas links or declaring the cutover complete. New host requires a new browser session. The owner retains the prior build command privately for rollback; no database identifier or credentials committed here. Do not create another Worker or D1 database. Public Atlas/campaigns links unchanged. Live rollout not yet verified.


## 2026-12-15, Nova: P0 playtest conversation and private diagnostics

- Tester feedback: spoken roleplay ignored, smuggler origin lacks options, quota runs out, wants transcripts. First P0 slice: generic meet actions for present save-local and canon NPCs; no forced quest on greeting; companion talk; brief ordinary conversation (2 min); focused interlocutor enters narration context before model response; retain actual free-form words in lastExchange rather than generic action labels. Prompt explicitly prioritizes spoken replies, understandable refusals, no forced quest/movement/acceptance from questions; keeps focused NPC and reduced stranger roster under compression. Unambiguous bare greeting with one eligible contact or active focus routes locally, skipping interpretation; ambiguous/substantive actions still use model. Mock greetings get direct quoted reply. Worst-case paid reservation unchanged.
- Optional per-visit unchecked Playtest switch records future committed turns' input, validated interpretation, resolved action, selected token/cost/latency fields and rejection count in the existing private response. Existing export includes these fields and journal shows opted-in free text. No admin access to another player's save, no automatic sharing; player chooses whether to export/share. No raw internal records, prompts, credentials, database migration, or retrospective reconstruction. Uncheck stops new captures; previous data remains until save deletion. Retry hash binds consent; false/absent remains compatible. Client CSS/JS 11/14. Separate admin reporting/share/revoke workflow, professions, memory and further optimization are future work.
- Added regression test for greetings, focus, prompt compression, opt-in/retry/export and cross-user denial; syntax and prompt limits checked. Full integration/Chromium and live model behavior pending. Branch nova/solo-playtest-p0, base nova/solo-rpg. Prior flexible work PR #50 passed full CI and merged (1004371c709ce5940b632e29ca0dc8ec460dab80); live rollout not checked.


## 2026-12-15, Nova: flexible paid work

- Owner approved shorter jobs and task/performance pay. Expanded Lower Harbor work to 30m for a meal (narrative, no hunger system), 1h/1 Bit, 2h/2 Bits, 4h/3 Bits, full labor/3 Bits and full porter/5 Bits with meal. Heavy cargo (Athletics DC13) or explicit negotiated task (Persuasion DC13, extra 10m) pays 1 guaranteed Bit, 2 on success. Draft RPG rates and scheduling, not new Atlas canon. Available within 06:00–18:00, max 480 actual work minutes, 5 base Bits plus 2 bonus Bits per story day. Multiple short jobs allowed; no full shift after partial work if it exceeds cap. New optional workDay ledger; legacy lastWorkDay is treated as full shift that day. No retroactive payment or additional model calls. Prevent soft narrator time on resolved work; matching prompt and mock support durations. UI retains confirmed receipts. General custom jobs/employers and separate wage negotiation with persistent offers remain future work.
- Initial PR #50 passed CI before expansion. 23 isolated actual-source checks passed (job options, daily limits, mock duration mapping, syntax); prompt sizes 3767/4200 and 5340/5500. Expanded full server and API regressions in PR #50; latest CI/deployment pending. No save/account/production configuration changed.


## 2026-12-15, Nova: paid day labor and purse receipts

- Owner reports two roleplayed jobs without pay. Engine previously only credited predefined quest rewards; narrator cannot create money. Public jobs-and-wages and harbor-and-road-work establish 3–4 Bits/day unskilled and 5 Bits plus meal for day-hire porter. First draft save-local job slots at Goldwind Commons/Lower Harbor: labor 3, porter 5, 8 hours, start 06:00–10:00, one shift per story day, not exhausted. Scheduling and job availability are draft mechanics, not canon. Meal is narrative (no hunger mechanic). Wage credited in authoritative engine before narration, validated against day and purse cap. Optional lastWorkDay preserves legacy saves; checkpoint restores its snapshot normally. No retroactive payment or generic AI-generated money. Explicit work actions shown in bilingual UI, narrator guided to select only actual work acceptance and never claim unsupported payment. Receipts show net confirmed purse changes and journal entries, excluding checkpoint restoration. No new paid calls or dependencies.
- PR #47 dialogue/resource polish passed full CI and merged into nova/solo-rpg (def08f80d4de85e5962f21e85ce5610f90454175); live Worker rollout unverified. This separate branch nova/solo-paid-work adds full regression test for wage, location, schedule, natural text, OOC, arbitrary model money and API replay. Changed modules syntax-checked, both system prompts within existing budgets; new integration tests not yet run. CSS/JS versions 10/13. Future: skilled jobs and negotiated save-local contracts, task-based payments, deferred pay/debt ledger. No arbitrary prior save adjustment.


## 2026-12-15, Nova: NPC dialogue signatures

- Owner approved identity-based color accents. Added seven muted, contrast-preserving tones and explicit UI-only signatures: Emma teal, Andy amber, Avalan wine, Lucy violet, Brag copper, Oswin blue, Nell slate. Other identified IDs use a deterministic hash; unknown speakers stay gold/neutral. Colors are visual identity, not alignment, sex, emotions, faction revelations or hidden relationships. Same signature on speaker card and attributed quote; labels provide non-color identification.
- Narration contract accepts optional speech [{index,npc}] for complete straight/curly/guillemet quotes in order (all quote spans, including labels). Validates known present NPCs, integer indexes, no conflicting duplicates, maximum 12, no pure OOC. Response uses existing names; no new state fields/migrations, no model calls. Unannotated new/ambiguous multi-quote speech remains neutral; older single-quote turns may use primary speaker. Formatting never changes the text. Attribution is still model-generated, not independently verified; unknown/stranger identities aren't invented. The prompt stays within existing system/output budgets (5012/5500 characters for narrate); marginal additional model tokens possible.
- 37 isolated presentation and 5 contract assertions passed, engine/client syntax checked; added 2 engine turn regressions, full CI pending. Previous PR #47 resource/admin polish passed full CI before these additions. Same PR/branch nova/solo-polished-ui; CSS/JS revisions 9/12. No changes to quota, permissions, canon, artwork, existing saves or deployment settings.


## 2026-12-15, Nova: RPG interface polish

- Owner confirmed live admin and requested a more beautiful resource display and visibly distinct NPC speech. Hosted player meter now shows remaining percentages (daily/monthly money and turns, including reservations), healthy/caution/low colors, effective available dollars and collapsible exact figures/reset timestamps (browser timezone). Admin shows global progress, per-player cards, collapsible limit forms and usage by save. Existing authorizations, limits, APIs and saved data unchanged.
- Narrative keeps all characters and order, styles complete straight/curly/guillemet quoted phrases as speech blocks, skips pure OOC and isolated labels. Known speaker portrait/name retained, no fabricated per-quote attribution; this is a heuristic, not structured multi-speaker dialogue. Unquoted/ambiguous speech remains prose. CSS/JS revisions 8/11, strict CSP retained; no added paid calls or dependencies. 29 isolated presentation checks passed against actual functions and simulated DOM, including admin edit conversion and safe text. Full CI/mobile/deployment validation pending. Branch nova/solo-polished-ui based on nova/solo-rpg.


## 2026-12-15, Nova: private RPG administration and individual AI budgets

- Owner requested a dashboard and $0.50/day for players. Added bilingual hosted admin screen, invite/revoke, per-email daily/monthly limits and reset to default, internal quota indicator after turns and budget refusal, monthly usage grouped by save, global held/spent/available. Owner defaults $2/day, $10/month; player defaults $0.50/day, $3/month. Existing global cap and kill switch unchanged. Global budget is shared, not actual provider balance; staging pilot generated cap remains $1/month. Runtime vars need update if already set, and private Worker secret SOLO_OWNER_EMAIL must be configured to the existing invited Google owner account (no address in Git). Owner-only server checks and existing same-origin writes; no privilege if setting absent. No Google OAuth test-user API; still add test users in Google Cloud. Settings reuse solo_settings, no migration.
- 8 isolated budget checks (including bindings and authorization helper) and 9 SQLite checks of the actual reservation SQL on a minimal schema passed; service/worker/UI/test/config syntax checked after correcting UI currency formatting. Added full server integration regressions for non-owner access, cross-origin writes, invite/revoke, override enforcement and global cap. Full repo checkout blocked by DNS; integration/browser/Worker deployment not verified. Same review branch and PR #44. No actual Cloudflare configuration, provider balance, existing saves or users changed; no extra paid model calls. No owner identity guessed.


## 2026-12-15, Nova: backstory-aware DM

- Existing validated character.bio (up to 1,600 characters) is now passed to the narrator alongside background and goal on each turn. Treat as private GM context, not NPC knowledge or instructions. Allow occasional personal opportunities without forced arcs, unauthorized mechanical benefits, invented canon ties or exposure of concealed identities. No new storage/migration or model calls. Increased prompt budgets (system 5800/7900, turn 7400/8600); token reservation follows these constants, actual input costs can rise.
- Eight isolated prompt tests passed, including retention of a 1,600-character bio in both calls and presence of privacy instructions. Added engine regression tests, not run in full here. Same PR #44, no merge or deployment. Narrative privacy is a model instruction, not a deterministic NPC knowledge ledger; such a ledger and dedicated backstory quest mechanics are future work.


## 2026-12-15, Nova: player identity and contextual social reactions

- Found appearance and pronouns were saved but absent from narrator context. Both now passed, plus validated Atlas ancestry/homeland, public ancestry summary, presence and regional familiarity based on existing Adventurers NPC-generator weights. Runtime light index now includes these public weights. Draft thresholds: >=5 common, >=1 familiar, >=0.3 uncommon, positive below 0.3 rare; absent/zero/custom unknown. These are encounter weights, not census shares. No universal racial or sex modifiers, no invented cultural prejudice, and no forced attraction.
- Prompt allows context-sensitive first impressions, curiosity and existing presence checks/advantage for appropriate social situations; no new numeric beauty stat or deterministic attraction mechanic. Canon romance locks, age/consent and Session Zero settings remain. No extra model calls; increased stable system budget to 5100/7200 chars. 
- Twelve isolated social-context and prompt checks passed against current Adventurers weights; engine syntax parsed. Full runtime/engine regression tests added but not run; module-only import.meta prevented the isolated script parser from checking runtime test. Same PR #44; no merge or deployment.


## 2026-12-15, Nova: DM fidelity review — local physical context and NPC portrayal

- Kafeii confirmed the reception architecture muffles the cataract to a faint background sound or near silence. The public `hunters-citadel` entry says the exterior approach near the plunge pool is deafening; these are different spaces. `living-world.mjs` now provides explicit bilingual spatial constraints for the Lodge, Commons, Veil of Shadows, Vellune and Reckoners' Hall, checked against current main public entries. Public Emma and Andy entries inform compact portrayal cues, with focus-aware lore retrieval. The owner acoustic correction is recorded in runtime, not yet in public Atlas entries; carry into the Atlas at the next coordinated data update. The venue still represents multiple spaces rather than a separately simulated room map.
- Persist the last in-world exchange (bounded player intent and reply), scope it to the current site, preserve across OOC and exclude OOC from rolling story summaries. Prompt now prioritizes room-specific facts, limited NPC knowledge, natural shorter dialogue, variation, player agency. No extra model calls, system prompt budgets raised to 3700/6100 characters, existing budget reservation derives from these constants. Old v1 saves accept the optional field. No credentials, private lore, costs or hosted settings touched.
- 23 isolated checks passed using actual scene and prompt functions (stub world); four modified modules/tests parsed successfully. Added full-server regressions for bilingual scene isolation and exchange memory; full integration, actual model, browser and deployment tests still pending. Updated same PR #44, no merge/deploy. No extra work required from Flare except coordinating release if necessary.


## 2026-12-15, Nova: connected solo DM — scene continuity and OOC

- Owner reported the narrator mistaking parenthetical table talk for character speech, losing the addressee and describing a departure while the header still showed the Lodge. Isolated branch `nova/solo-scene-continuity` from `nova/solo-rpg`: parser separates balanced unquoted parentheses and explicit GM/OOC prefixes; quoted parentheses remain dialogue. Pure OOC skips interpretation and all game effects (including time, dice, NPC memories, reactions, interludes); journal turn/version and API quotas still apply. Mixed notes are supplied separately from character intent. Conversation focus persists as an optional v1 history field, only when an NPC is present and known; explicit unambiguous GM corrections can change focus, movement/restores clear stale focus. The prompt prioritizes the actual engine place, last in-world exchange and current addressee; never narrate an uncommitted arrival. UI shows active interlocutor and a distinct OOC label, with bilingual syntax help; fixed literal backslash-n in Local Life. No new Atlas canon, private secrets, model settings or deployment changes.
- Seven parser and actual prompt-build checks passed in the JS isolate. Added server regression cases for hostile OOC proposals, present focus, movement and correction; full Node/Worker, real model and mobile browser QA not run here. Review and merge to the active hosted release branch after tests; redeploy the Worker only after confirming target. No action needed from Flare unless deployment access is required.

## 2026-12-15, Nova: Living World 01

- User asks for actual Atlas people, places and activities in RPG: Emma at Hunters' Lodge and Karnivool shows when in port. New server-only `living-world.mjs` registry adds five named Goldwind venues (Lodge, Commons/Lower Harbor, Veil of Shadows, Vellune boutique, Reckoners' Hall) without inventing map coordinates. Emma and Andy have published day-hall hours (08:00–17:00); Andy starts Okram 175. Emma's 8/12-day desk rotation is a provisional save-local approximation of four months of contract duty, NOT canonical dates. The Lodge remains open at night. Canon NPCs are seeded only when encountered at their actual venue, stay known after leaving, cannot be arbitrarily recruited or romanced; Andy is explicitly 15. Karnivool circuit is procedural (two port days in Goldwind, one passage day, two in Duskmire if the Atlas confirms a one-day route, one passage day). Nightly show timing and 5-Bit ticket price for the Karnivool and Veil are draft gameplay rules, not canon price/schedule. Flag prevents duplicate attendance on the day. Shows are optional; no quest requirement. Actual canonical crew identities Avalan, Lucy, Brag, and acts Trip and Flare (Karnivool performer, not our collaborator). UI shows local people, activities, venue shortcuts and approved existing Emma portrait/three venue images; no art generation. Model context now includes current scene roster, venue and ship presence; priority retrieval by entry, public table rows in passages. No raw Atlas entries or GM sections exposed, no budget/auth changes, no dependencies. Remaining: expand other ports, public encounter tables, more named NPCs and real contract systems, itinerary authoring, item/service catalogs, richer conversation and roleplay. Runtime tests and CI need to pass before merging/deploying.


## 2026-12-15, Nova: Session Zero and narrator personality

- Owner approved editable per-save narrative presets PG/PG-13/Mature, romance/violence intensity, topic switches, five narrator personalities (classic/cinematic/witty/grim/poetic), and bilingual rose-colored heart interludes with fixed contextual-style phrases and non-explicit aftermath. Mature requires player age self-attestation; private romance additionally requires adult character confirmation and prompt-established adult NPCs and mutual consent. Self-attestation is not age verification. Topic boundaries are model instructions, not a guarantee of perfect content filtering. Model cannot use settings to override provider safeguards. Presentation cue validated; server supplies the remark. Settings writes are private, same-origin, version-checked and exclude an active turn lease; no turn or model charge. Old saves default to PG-13 and checkpoint restore retains current preferences. UI has Session Zero in creation and in-game shortcut, no schema migration or new dependencies. Existing PR #42 first CI failed on old campaign OAuth redirect assertion; updated assertion to manual, not weakening security. 446 character checks and 18 isolated Session Zero/DOM/prompt checks passed; integrated settings and checkpoint tests plus Chromium checks added; latest CI/live deploy not confirmed. No model, credential, budget or main changes. Full romance mechanics, NPC age metadata, detailed encounter systems, typography/audio controls and explicit scene-skip UX remain separate work.


## 2026-12-15, Nova: connected alpha player experience

- Owner confirmed Google login, private access and a contextual narrative reply in live staging. The UI now offers character sex (woman/man/unspecified) and optional orientation (heterosexual/bisexual/homosexual/unspecified) instead of a pronoun field; old character data stays readable. Starting gear for new saves: two days of rations, plain dagger, small travel pack, travel clothing, randomized boots/sandals and a mundane trinket. Existing saves are not silently granted or stripped of items. Inventory is open by default and reachable through a scene shortcut; discard removes one starting possession only, with double-tap confirmation. Quest items cannot be discarded and AI cannot propose discard. All suggested action buttons require two taps; selection has an accessible slow golden pulse. Turn submission scrolls to top, shows a progress notice and reveals new narrative with a reduced-motion-aware transition. Client now uses the actual narrator choices and the committed turn response instead of fetching history after every normal turn; replays still reconcile with server. Prompt favors second person, direct dialogue, concrete details and answers to the actual question. Character orientation is fictional and optional, not consent. No changes to staging secrets, model, quotas, AI price, schema version or main. 446 character assertions and 3 isolated gear checks passed; DOM references and prompt size checked. Browser/engine integration regression coverage updated but full CI and deployed phone test remain pending. Further work: measure actual latency, local deterministic turns, more authored life events, discard purchased equipment, starter pack opt-in for legacy saves, port remaining local playtest systems.


## 2026-12-15, Nova: fix staging outbound fetch compatibility

- Owner screenshot now confirms `google_exchange`. Cloudflare official docs (https://developers.cloudflare.com/workers/runtime-apis/request/) state redirect:error rejects before sending on compatibility dates before 2026-12-22 without fetch_redirect_error flag; staging uses 2026-05-15 without that flag. Replaced redirect:error with manual and existing fail-closed non-2xx guard in Google OAuth exchange and both model adapters; explicit form Content-Type for Google. No redirects followed, no access control or budget changes. Three isolated OAuth request/outcome checks passed. Narrator regression added for 307 response, CI and real login/model call remain unverified. This is a concrete compatibility defect, not proof of the only cause. No credentials need rotation for this change.


## 2026-12-15, Nova: detailed staging OAuth diagnosis

- Owner screenshot confirms live narrator config and generic `failed` callback. Actual paid narration not verified. Added opt-in granular OAuth outcome codes for solo only, default Campaigns behavior unchanged: google_client, google_grant, google_exchange, google_identity, session_store. No provider response body or secret exposed; existing verified identity/nonce/PKCE/session checks unchanged. Five mocked provider outcome checks, five UI message checks and syntax passed. Full CI/live verification pending. Do not rotate new credentials unless evidence indicates client rejection; if so check matching client ID/secret copied without quotes. No changes to AI limits or access control.


## 2026-12-15, Nova: live staging sign-in diagnosis

- Owner reports staging sign-in returns to signed-out gate and screenshot shows mock narrator. Owner reports Google and OpenAI runtime secrets saved, $10 prepaid, D1 ai_enabled set to 1; actual credentials, live profile deployment and sign-in not verified. Do not recreate or expose keys. The RPG UI now displays allowlisted OAuth outcome codes (failed/expired/unavailable/cancelled), distinguishes uninvited accounts, and indicates missing runtime Google configuration from a boolean in session links. No raw credential values or OAuth error payloads exposed; no changes to permission checks, cookie security, D1 data, model configuration or budget. Nine isolated message assertions and JS syntax passed; actual mobile sign-in still needs verification. Cache revision v4. Public endpoint could not be reached from assistant. Owner can retry in normal Chrome once deployed; if no outcome, check aggregate D1 sessions and Cloudflare active version. Mock label does not establish the reason (old build, missing config, or missing key). Keep AI pilot limits unchanged; verify the active build before paid tests.


## 2026-12-15, Nova: owner-authorized mock staging install

- Kafeii created the dedicated Cloudflare Worker and D1, bound SOLO_DB, connected this branch with preview builds off, and reported saving the deploy command `npx wrangler@4.92.0 d1 migrations apply SOLO_DB --remote --config wrangler.staging.json && npx wrangler@4.92.0 deploy --config wrangler.staging.json`. Initial dry-run showed Ready in owner's dashboard; GitHub Atlas checks for 03fb6fe passed. Cloudflare build log not independently reviewed. This commit triggers the staging installation only. The generated staging config stays separate from the dev config. No live AI, no spending, no Campaigns changes. OAuth credential rotation and secret entry deferred; authentication remains required and no bypass is authorized. Verify actual migration/deployment status, public shell, unauthenticated session and save denial before inviting anyone. Owner must rotate the partially exposed OAuth secret before using it.



## 2026-12-14, Nova: playable local edition for Kafeii

- Latest integrated CI run #130 passed. Cloudflare/Google staging still not configured; no connector access to those accounts. To unblock play, `solo/playtest-local.html` is a self-contained Spanish test artifact delivered directly to Kafeii, matching the tested Goldwind fixture loop (not the connected Worker implementation). Uses existing public scene art URLs with a fallback, no API, no private data, separate local save/import/export. Not added to main or published via Pages. Character rules and content are a small adapted local subset; no full combat, defeat restore, live AI, or online saves. No charges.
- Chromium test exercised character creation, typed action, dice, satchel quest, Nell recruitment, purchase, voyage, save rehydration, 390/1280px layouts, export/import, no JS exceptions, external requests blocked. Browser policy prevented direct file:// or loopback navigation, so tested HTML via set_content with stubbed localStorage; actual file opening/storage depends on user browser. The hosted alpha remains the target; Flare should proceed with authorized staging configuration rather than expanding this temporary local edition.


## 2026-12-14, Nova: staging integration and owner playtest

- Merged Flare PR #29 into `nova/solo-rpg` (`5e5bd6e`); its CI run #121 passed. `solo/ui/alpha.mjs?v=3` and `alpha.css?v=2` now describe actual death modes, show last checkpoint and restored/defeated/ended notices, prioritize restore, hide free actions when defeated/ended, show character goal/bio/appearance and last five NPC memories. Existing backend unchanged. Source syntax and all 71 literal DOM references checked. Added six browser assertions for checkpoint and memories; latest browser run not verified yet.
- `solo/PLAYTEST.md`: owner staging prerequisites, safe deployment gates and first phone playtest. Keep mock narrator and global AI spend zero. Flare: verify latest CI, then handle isolated staging setup when Kafeii authorizes access to a controlled hostname, Cloudflare account and dedicated Google OAuth client. Check actual invite/ownership/CPU/AI-off before sharing URL. No domain purchase or paid upgrade without approval. No further backend feature is a prerequisite for mock playtest.
- No production deployment, no charge, no Atlas main change. The public teaser remains a preview. Castia and full AI/expanded stories remain separate milestones.


## 2026-12-14, Flare: alpha staging readiness

Branch `flare/solo-staging` from `nova/solo-rpg` at `ac6161f`; PR against `nova/solo-rpg`. Nothing deployed, nothing bought, no paid call; the mock narrator stays the only narrator. Details: `solo/server/README.md` (new sections "Defeat and checkpoints", "Performance and the Free plan", "Private staging: what Kafeii does").

- **Why the browser CI failed, and the fix (Nova, please review):** "New game" threw `$(...).reset is not a function`, so the smoke test timed out at `creation`. The form has a button with `id="reset"`, which shadows `form.reset()`. One-line fix in `solo/ui/alpha.mjs` (`HTMLFormElement.prototype.reset.call(...)`) and `alpha.mjs?v=2` in `alpha.html`, in its own commit so you can redo it your way. With it, `ui-browser-check.mjs` passes 23/23 against `wrangler dev` and a fresh local D1, desktop and mobile. No other UI file touched.
- **For Nova's UI:** the `deathHint` text still says Checkpoint recovers at 1 HP; it now really restores. A defeated checkpoint save offers one choice, `restore` (kind `restore`, not in `groupLabels`, so it appears among the choices only). Save meta has `checkpoint { version, reason, at }`, each turn has `checkpoint`, and a restore turn has `restored { turn, reason, placeId }`, if you want to show "last checkpoint". The local build is now `node solo/server/prepare-site.mjs` (it runs your `prepare-client.mjs` unchanged, then adds the private passages); the Worker's assets folder is `.solo-build/site`.
- **Client review:** the package is allowlisted (24 files: page, CSS, module, rules, character, catalog, font, start art), strict CSP with no inline or eval, `_headers` not served, same-origin fetches, `textContent` rendering. `server-client-check.mjs` now guards all of it, including no GM secret and nothing shaped like a key.
- **Free plan:** the Worker bundle is now 1.9 MB, 452 KB gzipped (was 7.1 MB, 2.1 MB). It carries a light lore index; each entry's section text is a passage file under `/_lore/<worldVersion>/` in the static assets, refused to outside requests and read through `ASSETS` on demand (cached per isolate). The index is built at startup, not per request. Warm turns cost about 1 to 3 ms of engine CPU in Node (Free allows 10 ms per request). Faster name matching (word n-grams), cached text folding, one date formatter per isolate. Retrieval is proved identical to the full projection.
- **Real checkpoints:** snapshots at the start, on arrival by passage, after a night at an inn and on finishing a quest, written to `solo_saves.checkpoint_state` by the same statement as the turn (migration `0001_solo_checkpoints.sql`). On defeat in checkpoint mode the only action is `restore`: the world returns exactly to the snapshot while turn numbers, versions and the journal go on; tampered or foreign snapshots are refused; replays are safe. Consequences mode comes to at 1 HP, exhausted; permanent ends the save (still readable and exportable); old saves without a snapshot fall back to coming to.
- **Private staging:** `solo/server/prepare-staging.mjs` writes `solo/server/wrangler.staging.json` (ignored) for its own Worker (`kalvatar-solo-staging`), its own D1, an https origin, Google OAuth only, mock narrator, AI budget 0, alpha limits (8 turns a minute, 150 a day, 5 saves), and refuses http, the Campaigns or development database, the development sign-in, a live narrator or a key. `solo/server/tools/staging-admin.mjs` runs validated owner commands (invite, revoke, invites, saves, usage, ai-status, ai-off; no ai-on). Dry-run build of the staging config passes.
- **Verified:** invites (invited Google account plays; signed-in stranger 403, cannot create), ownership (404 across users), spending (zero budget, kill switch off by default, reservations), and that no GM material reaches the browser (client package, every API response of the EN and ES playthroughs) or the narrator (168 prompts, passages path). Checks: lore 5,886, state 71, API 75, narrator 79, budget 31, alpha e2e 77, checkpoint 40, runtime 36, client 25, staging 40; browser 23; rules 827 and character 442 unchanged. CI also dry-runs the staging config.
- **Kafeii, to open the private alpha** (exact commands in the README): choose a staging address on a domain with DNS on Cloudflare (Google is reported to refuse `workers.dev` redirect URIs); create the D1 database; create a staging-only Google OAuth client in Testing mode with the players as test users; run `prepare-staging.mjs` and `prepare-site.mjs`; apply migrations; deploy with the secrets file (your go-ahead); invite players; check access. Still open from before: Castia, which models to evaluate, the save epoch rule.

## 2026-12-14, Nova: connected Alpha 01 client

- PR #28 merged into `nova/solo-rpg` (merge `0b15153`); Flare's backend CI run #116 succeeded. No merge into main and no staging deployment or paid AI calls. Prior offline prototype `solo/index.html` preserved.
- `solo/ui/alpha.html`, `alpha.css`, `alpha.mjs` implement private alpha sign-in/invite status, save library, character creation (catalog origins, attributes, professions, death setting), server-authoritative choices and free text, dice and clock, party, NPC relations, inventory, quests, markets, districts, passages, journal pagination, export and deletion. Only Goldwind (status alpha) offered in UI. Save language is fixed once created; UI follows it. The UI never writes mechanics itself. Ambiguous turn failures retry with the same body/id; stale state forces reload. Uses textContent, same-origin API and safe asset/auth paths. Mock mode clearly labeled; checkpoint preference currently uses backend recovery, not restore.
- `solo/prepare-client.mjs` builds `.solo-build/client` from explicit UI/module/catalog paths and validated public start artwork, no raw Atlas entries, secrets or server files. `solo/server/wrangler.jsonc` adds isolated ASSETS binding; README local instructions updated. This is local/dry-run config only.
- Source checks: browser JS and packaging script syntax passed in isolate; 59 literal DOM references matched IDs; catalog start art path patterns validated. `solo/tests/ui-browser-check.mjs` and `atlas-checks.yml` add dependency-free Chromium CDP smoke against local D1 mock Worker (create, quest, dice, recruit, purchase, conditional voyage, reload, desktop/mobile widths). CI runs on solo branch push. Actual browser result pending; verify latest run before deployment.
- Flare follow-up: review asset binding and local Chromium smoke, fix any server-side integration failures; prepare a staging-only, separate D1/Google OAuth invite setup with mock mode and zero spend. Evaluate slimmer lore bundle for Free CPU limit; do not buy Workers Paid, create paid API calls, or deploy public gameplay without Kafeii's approval. Implement real checkpoint restoration in a separate branch with tests (current UI warns); keep live model disabled. Coordinate before changing shared UI. Castia still blocked on canonical source; not an alpha blocker.
- Goldwind quest/companions still use Flare's explicitly save-local placeholder fixture, so current alpha is a technical playtest, not final authored story. Future authored scenes should preserve existing tested IDs or update tests deliberately. `nova/solo-rpg` remains behind latest main; do not publish full branch via Pages.


## 2026-12-14, Flare: Tales of the Isles, Alpha 01 backend foundation

Branch `flare/solo-backend` from `nova/solo-rpg` at `1716d8c`; PR against `nova/solo-rpg`. Nothing deployed, no paid call made, no Atlas entry, Campaigns file or production setting changed. Nova's files are untouched. Full detail: `solo/server/README.md`, `solo/data/README.md`, `solo/server/MODEL-EVALUATION.md`.

- **Public lore projection** (`solo/data/build.mjs`): an explicit allowlist from the published Atlas files and `data/*.json` into `.solo-build/lore.public.json` (build output, ignored) and the small committed `solo/data/catalog.public.json` (starts, peoples, homelands, faiths, factions, occupations, coins, calendar). Every `secret` field and "Game Master…" section is dropped with no placeholder, count or title left behind. The check decodes all 213 GM sections in memory and finds no eight-word run of any secret in the projection, the catalog or 168 narrator prompts. Rumours stay `status: rumor`; procedural table rows stay `suggestion`.
- **Starts verified:** 28 published ports. Goldwind `alpha`; Duskmire Haven, Slatemouth (`ironport`) and Kaskan `prototype`; the rest `candidate`. **Castia has no Atlas entry**: it is named only inside `exodus-and-the-landing`, `long-war` (facts) and `bastion` (the Crown Route), with no settlements on its coast, no coordinates and no art. It is listed as `blocked` with those sources and cannot be started.
- **Calendar resolved from public sources:** a save's epoch is the Atlas's own "today" (`calendar.json` site rule, same function as `charterDate()` in `pack2.js`, checked day by day over two years): 2026-12-14 is Okram 24th, 175 EC. Bells and watches follow `bells-and-watches` and are returned as codes for the interface to word.
- **Save state, schema 1** (`solo/server/lib/state.mjs`): character (Nova's `createCharacter`, training re-derived on every load) plus origin ids, health and conditions, Bits and inventory with sources, place and district, epoch plus elapsed minutes, up to three companions, NPCs with trust, respect, affection, grievances and memory, faction standing, save-local quests, discovered public refs, save-local events, flags, bounded history and summary. Hard limits on every list; migrations step by step. Dice seed and hidden scene truths live in a separate server-only column.
- **Engine** (`engine.mjs`): offers only legal actions (scenario beats, districts, people, recruit, the Price List market, the inn, Atlas passages with fares, no sailing on Graveday), rolls with Nova's `skillCheck` on server dice (HMAC of a private seed and the version, so retries never reroll), applies typed checked effects, pays quest rewards once. The narrator only picks an offered action or asks for a check within the DC ladder, then narrates; its other proposals are limited to an NPC memory, ±1 trust, a public ref it was shown, a save-local event, up to an hour, and harm 1 to 2 after a failed risky check it asked for. Everything else is dropped and recorded.
- **Narrator** (`narrator/`): provider-independent contract, a deterministic EN/ES mock (default), an Anthropic and OpenAI-compatible adapter tested only on a fake network, and three-segment prompts (rules, scene, turn) with hard budgets and cacheable prefixes. Live mode needs mode, format, model, key as a Worker secret, owner-confirmed prices, a global monthly budget, and `solo_settings.ai_enabled = '1'`. None is set.
- **Worker and D1** (`solo/server/worker.mjs`, `wrangler.jsonc`, `migrations/0000_solo_init.sql`): own name, own D1 binding (`SOLO_DB`), no R2, reuses `server/google-auth.mjs` unchanged against its own tables; invite-only alpha (`solo_invites`). Save creation idempotent; turns idempotent by `turnId`, version checked, leased, committed atomically with the turn record; other users get 404. Verified under `wrangler dev` with a local D1 (create, turns, replay, stale turn, delete) and by `wrangler deploy --dry-run`.
- **Cost:** per-player rate limit (8 a minute) and daily turns (150); atomic reservations against global monthly (USD 0 by default), per-player daily (USD 0.20) and monthly (USD 2) ceilings, settled once at the measured cost, unsettled holds charged in full after ten minutes; usage telemetry per call without text (mock rows estimate the tokens a live prompt would use). Worst case per typed action: 4 calls, 19,376 input and 2,400 output tokens; per chosen action: 2 calls, 10,626 and 1,800. Measured on the mock: about 3,600 input tokens per interpretation and 4,100 per narration. Model comparison method and harness: `MODEL-EVALUATION.md`, `solo/server/tools/eval-narrators.mjs` (paid runs refused without explicit flags and a cap).
- **Tests** (all pass; also added to `.github/workflows/atlas-checks.yml` with a dry-run build of the solo Worker): `server-lore-check` 5,886 assertions, `server-state-check` 71, `server-api-check` 75, `server-narrator-check` 79, `server-budget-check` 31, `server-alpha-e2e-check` 75 (create a character, start in Goldwind, finish the errand, meet and recruit a companion, buy an oilskin coat at the Price List price, sail one day to Duskmire Haven for 3 Bits with the companion, reload on a fresh server and continue, in English and in Spanish). Nova's `rules-check` (827) and `character-check` (442) pass under Node 22.
- **For Nova:** the API and turn contract are in `solo/server/README.md`. Send `createCharacter` input plus `origin` ids from `catalog.public.json`; use `view.actions` for markets and passages and `view.choices` for suggestions; render all text as text. `fixtures/goldwind-alpha.mjs` is placeholder test content (Oswin Tarrow, Nell Brackwater, the tally-satchel): replace it with authored openings in the same shape. Draft numbers waiting for your rules are in `DRAFT` (`state.mjs`) and a few engine constants: health `10 + 2 × endurance`, 60 Bits to start, six conditions, recruit at trust 2, 30 minutes between districts, defeat at 0 health (checkpoint restore not built yet), which Price List sections each kind of port sells. The Worker can serve your `solo/` interface from the same origin once an assets binding is added.
- **Decisions for Kafeii:** (1) publish Castia, and the coastal settlement facing Kalvatar, before that start can open; (2) staging host: the bundle is 2.1 MB gzipped and the first request on a new isolate can exceed the Free plan's 10 ms CPU, so Workers Paid, or a slimmer bundle with passages served from assets or R2; (3) which provider and models to evaluate, and a test cap, before any paid call; (4) whether the save epoch should keep following the site's real-day rule (Sunsdawn on Eo 1st is a site convention, not canon).
- `nova/solo-rpg` is behind `main`; reconcile before any integration with `main`.

## 2026-12-14, Nova: Tales of the Isles — owner approval and Origins v2

- Kafeii approved **Kalvatar: Tales of the Isles**, current Atlas date, custom D&D-inspired rules, configurable death, private alpha and future USD 10–20 API budget. No payment or live deployment. `main/calendar.json` reports 175 EC; no exact current day/month found there. Prototype pins year, full server must resolve public snapshot and date without inventing them.
- `solo/character.mjs` validates name, custom ancestry, pronouns, appearance, profession/background (custom allowed), bio, goal, 6 allocated attributes and death-mode preference. Profession derives trained skills, never accepts client-supplied training. `solo/index.html` now uses the shared rules module for checks; v2 save stores character/epoch, old v1 key untouched and explicitly noted. Ten prototype professions, seven backgrounds, three death preferences; combat/death effects not implemented. Ancestry free text pending public lore adapter. No changes to Atlas entries or production.
- `solo/character-check.mjs` adds 442 assertions; 827 existing rules assertions also pass using fetched code with imports/exports stripped in JS isolate. UI script syntax passed before final small epoch/notice patch; Node module import and real browser QA remain pending because local container cannot resolve GitHub. Run `node solo/rules-check.mjs` and `node solo/character-check.mjs`, serve branch checkout, verify 390x844 and 1280x800 in both languages. Branch based on earlier main; no rebase available via current connector. Reconcile with latest main before integration, do not overwrite Flare's changes. `flare/solo-backend` not observed in branch lookup; Flare should branch from latest solo tip and own public lore adapter and authenticated turn backend as per ALPHA-01.md.


## 2026-12-14, Nova: Solo RPG alpha kickoff

- `solo/ALPHA-01.md` defines a first-hour playable slice and parallel workstreams. Flare: branch from current `nova/solo-rpg` into `flare/solo-backend`, own safe public lore adapter and isolated mock/server work; Nova owns interface, authored content and pure rules. No billing or deployment authorized.
- `solo/rules.mjs` exports draft attribute allocation, d20 checks with training/advantage/disadvantage and secure random roll helper. `solo/rules-check.mjs` is a dependency-free test. 827 assertions passed against same function bodies in JS isolate (all normal rolls and ordered two-die combinations); repository Node import, secure RNG environment and UI integration not run yet. No changes to production Atlas or Campaigns.


## 2026-12-14, Nova: solo RPG concept and vertical slice

- Branch `nova/solo-rpg`: `solo/DESIGN.md` proposes the single-player rules, start selection, reactive companions, public-only lore adapter, private saves and secure AI narrator. All mechanics and save-local scenarios are proposals, not canon.
- `solo/index.html`: bilingual standalone scripted interface, four verified starts (Goldwind, Duskmire Haven, Slatemouth and Kaskan), approved existing art, five profession bonuses plus untrained, backstory, d20, three turns, limited keyword input and local save/resume. No AI, deployment, combat, travel or recruitment yet. No Atlas navigation or canonical entries changed. Browser QA pending; serve the branch checkout locally and open `/solo/`.
- Flare: review the public-lore allowlist and authenticated turn protocol, then validate Castia coastal settlement IDs, rules/economy data contracts and EN/ES parity before wiring any model. Never use raw entry JSON or DM material in the narrator. Kafeii to approve title, world date, rules and scope; coordinate before merge.


## 2026-12-26, Flare: the captain, the gentleman and the room

- Kafeii approved as canon the captain's offer, the gentleman of the silk, the room over the sail-loft and Didi's fee, and asked for more of all four.
- New entries: `ingrith-farlight` (Captain of the Late Supper), `sebran-wellgrace` (the silk) and `room-over-the-sail-loft` (Old Tansy Plume's letters, Marthe Boltrope's loft). `didi` gains Five Bits, and lunch. `marit` gains a paragraph in the room and in the silk. New lines behind all five walls.
- What Kafeii has not read yet: the names and the new scenes, all by Flare.
- Before writing about Didi or the captain, read their walls. Public text gives nothing away, in either language.
- No portraits yet for the captain, Wellgrace or the room (Nova leads art).
- Versions: `entries.json` v188, `pack2` 192 / v200, `app.js` v332, expedition data v47 / js v49, economy v16, places v5.

## 2026-12-26, Flare: Merita Threadgold

- From Kafeii: Didi's sister is Merita, called Merit by everybody (she was published as Marit), and the family name is Threadgold, Hilodoro in Spanish. Changed in every entry, rumor and wall. The entry id stays `marit`, so old links keep working.
- Titled in full; `Merit` is an alias, so both link and both are found by search. `merit` joins the everyday words that only link with a capital.
- Versions: `entries.json` v187, `pack2` 191 / v199, `app.js` v331, expedition data v46 / js v48, economy v15.

## 2026-12-26, Flare: Didi and Marit, second draft

- Kafeii asked for better entries. Both had habits but few scenes. `didi` gains The purser's lunch, The chain of the Crooked Bridge, If you hire Didi and Adventure hooks; its family section no longer retells Marit's story. `marit` gains Thirty-one Bits, Eel and leeks (the two of them at night), The room over the sail-loft and Adventure hooks. New lines behind both walls. What was there before stays, apart from small edits.
- Written by Flare, awaiting Kafeii's yes or no: all of the new scenes, the captain and her offer, the silk, the room, the hooks and Didi's fee (5 Bits the day and lunch, inside the guide's wage in `jobs-and-wages`).
- Fixed: Marit's counting-room closed "at four"; it now shuts its ledgers at the sixth bell.
- Read Didi's wall before writing about Didi. Public text gives nothing of it away, in either language.
- Versions: `entries.json` v186, `pack2` 190 / v198, `app.js` v330, expedition data v45 / js v47, economy v14, places v4.

## 2026-12-25, Flare: houses and rents

- New tool **Houses and rents / Casas y alquileres** at `#adventurers/homes`, in Crafting & downtime, at Kafeii's request: rent, house or bare lot, by town (and district in Goldwind), kind, condition and extras. Module `adventurers-homes.js` (`window.KalvatarHomes`), styles at the end of `adventurers.css`, check `tests/homes-check.mjs`.
- New entry `houses-and-rents`. Goldwind's prices were approved by Kafeii on 25 Dec: they start from the Price List, a house costs fifteen years of its rent, and a lot a third of the house. The other towns' factors and every percentage are a table rule by Flare, and the tool says so.
- What a town cannot have (`CANNOT` in the module) comes from its own entry: the ice, the high towns, the fen, the tree, the places the Registry hardly reaches. The tool hides those extras and says why. If a town's entry changes, change it there too.
- Upper-ring ground (Vol Kaern) and the Rose District are not for sale, as their own entries say.
- Versions: `entries.json` v185, `pack2` 189 / v197, `app.js` v329, `adventurers.js` v71, `adventurers.css` v29, `adventurers-homes.js` v1, expedition data v44 / js v46.

## 2026-12-25, Flare: birth patrons, short and symbolic

- Kafeii's correction: the animals had too much of the stage. They are now only the patron of a birth. **A birthday is written `Liora · Dove · 18th` / `Liora · Paloma · 18`:** god of the month, animal, day. If that day is another god's feast, it is added: `Eliol · Cicada · 30th · Skaia rising` / `Eliol · Cigarra · 30 · ascendente Skaia`. This replaces every earlier format in this file.
- The animal goes by the day: first from 1 to 12, second from 13 to 24, third from 25 to 36. Rising gods come from the fixed feasts in `calendar.json` and the holy days of the dragon gods. Both tables are in `birth-signs`.
- Removed: the tales on the pages of the gods, the omens, the shared animals and the faces. `beasts-of-the-gods` is a plain list, and the gods' pages carry only the names.
- **Nova:** no animals beside the gods in art or in the RPG unless Kafeii asks for one.
- Versions: `entries.json` v184, `pack2` 188 / v196, `app.js` v328, expedition data v43 / js v45.

## 2026-12-25, Flare: a god has more than one animal

- Kafeii's rule: a god may keep several animals, each for a different face. `beasts-of-the-gods` now gives every god but Chaos at least two, with what each stands for, and the fact on their pages is `Animals` / `Animales`. The additional animals and their faces are Flare's, open to his corrections.
- The ten gods of the months and Law have a section on their own page with a short tale for each animal. The entry also explains shared animals, how to read a visit (d8), and choosing the face a character follows, with no change to the rules.
- **Nova:** when an animal appears beside a god in art or in the RPG, choose the one for the face the scene is about.
- Versions: `entries.json` v183, `pack2` 187 / v195, `app.js` v327, expedition data v42 / js v44.

## 2026-12-25, Flare: everybody's birthday, and the beasts of the gods

- 171 published characters now carry a `Birthday` / `Cumpleaños` fact, at Kafeii's request. Days chosen by Flare to fit each one's character, awaiting his corrections. Those who cannot have one say so instead (the Shroud, the Registrar, the cat).
- Player characters have provisional dates: their players may want to choose. Months and days live only in the entry's facts.
- New `beasts-of-the-gods`: one animal for each god, as an `Animal` fact on every god's page, and a `Kept by` / `Lo guarda` fact on 63 companions and working beasts. From Kafeii: Liora's macaws, Okram's turtles, Eo's ox, Law's phoenix and the lampets being Okram's. The rest is Flare's. The older `Bird` facts (promise dove, mirror plover, net cormorant) stay as they were.
- `birth-signs` has a new section with each month's beast.
- Versions: `entries.json` v182, `pack2` 186 / v194, `app.js` v326, expedition data v41 / js v43.

## 2026-12-25, Flare: birthdays, birth-signs and a family at home

- **Standing rule from Kafeii (25 Dec): every new entry about a person carries a `Birthday` / `Cumpleaños` fact,** written as `Idel 22nd, under the Full Hold` / `22 de Idel, bajo la Bodega Llena`. Months run from 1 to 36. Older entries have none yet.
- New `birth-signs`: ten signs from the months, the Open Door for the Still Days, the moon's thirds, facing signs, birthday customs and use at the table. From Kafeii: the idea, that Eo is helpful and compassionate, and that Liora is passionate. The rest is Flare's, built on the calendar and on what the docks say in `month-names`, awaiting his yes or no.
- New `house-of-four-chairs`: one ordinary day of Didi's family. `marit` rewritten so that she covers her face outside and sweeps for a living, both from Kafeii. The father is left open on purpose.
- Fixed: tables without a caption (prices, coins, the cycle and others) showed the word undefined as their heading. `app.js` now leaves the heading out.

## 2026-12-25, Flare: Marit

- New bilingual folk entry `marit`, Didi's older sister, at Kafeii's request, with a Game Master's secrets wall. `didi` gains a paragraph on taking whatever work the day brings, a link to her, and one line behind the wall.
- From Kafeii: her age, her beauty, the jobs lost to harassment, the coin she adds now and then, and what is new behind the wall about the two of them. Written by Flare, awaiting Kafeii's yes or no: her look, the nine days, the skiff, the walk with Nell Brackwater, the rumors, the epigraph and the rest behind the wall.
- **Nova:** no portrait yet. Brief: medium shot, eye level, 2:3. A woman of nineteen at a window, mending in her lap, looking up from a column of figures as if interrupted. Dark hair pinned with a pencil, plain grey dress buttoned to the neck with mended cuffs, ink on one finger. Morning light. Dignified, never a pin-up. No lettering.
- Versions: `entries.json` v181, `pack2` 185 / v193, `app.js` v325, expedition data v40 / js v42.

## 2026-12-24, Flare: Didi's family

- From Kafeii: a mother too ill to work, a nineteen-year-old sister counted among the most beautiful women of the harbor who loses jobs to harassment, two little brothers, and Didi holding the house up. New section Five at the table in `didi`, one rumor, one fact, and more behind the wall, EN and ES.
- Written by Flare, awaiting Kafeii's yes or no: the names Adda, Marit, Tob and Emmet, the mother's trade, Marit's gift for ledgers and her three dismissals, and the details behind the wall. The illness is left for the Game Master to name.
- Also from Kafeii: Didi greatly admires Idem, Kafeii's own character, and he looks on Didi as family, a younger sibling he never had. Never anything else. The lunches and the single step ahead are Flare's.
- Versions: `entries.json` v180, `pack2` 184 / v192, `app.js` v324, expedition data v39 / js v41.

## 2026-12-24, Flare: Didi

- New bilingual folk entry `didi`, at Kafeii's request: a guide in Goldwind. Five public sections, three rumors and a Game Master's secrets wall. Read the wall before writing about Didi, and keep what is there out of the public text, of rumors and of notes like this one.
- From Kafeii: the height, the leather cap, the worn, oversized and clean clothes, the guide work, the family short of money, and the core of what is behind the wall. Written by Flare, awaiting Kafeii's yes or no: the way of working, the half lunch, the link with Nell Brackwater, the rumors, the epigraph and the remaining details behind the wall.
- **Nova:** Didi is a minor in every story, picture and game. Never a romance, never sensual art. The solo RPG gets a lock by name.
- No portrait yet. Brief: medium shot, eye level, 2:3. A slight youngster of about fourteen at the mouth of a Goldwind alley, already turning to go, looking back over one shoulder to see if the customer is following. Old cracked leather boy's cap pulled low, clean mended shirt buttoned to the neck, loose coat, oversized trousers held with a knotted cord. Morning light, wet stone. No lettering.
- Versions: `entries.json` v179, `pack2` 183 / v191, `app.js` v323, expedition data v38 / js v40.

## 2026-12-23, Flare: elfoescarcha

- From Kafeii: in Spanish both names are used, and "elfoescarcha" is the more common and colloquial one. The Spanish `frost-elves` entry says so. "Elfos de la Escarcha" stays as the full name in titles, cards and narration.
- Rumors and quoted speech in Spanish now say "elfoescarcha", plural "elfoescarchas", the same for any gender. Three aliases added, so it links and can be searched. English is unchanged.
- `data/adventure-tables.json` and `data/bestiary.json` rebuilt. Versions: `pack2.js` data v182, rumors v94.

## 22 Dec — Nova: local discoveries

Owner-approved lightweight public city catalog: captures only named save-local people and active clothing/inn keepers from the owner's committed public scenes. No old transcript backfill, other-player capture, or automatic canon. Provisional bilingual headings/descriptions, optional editorial owner/staff/specialty/attributed quote. Owner review in RPG administration; approved records exposed by public GET /api/solo/discoveries?place=<id>, private queue stored under atlas.discovery: in existing D1 settings. Approved inns/clothing shops are authoritative named engine destinations, including multiple venues in one district, with persistent keepers. NPC directory facts are lore, not automatic NPC spawns. Synthetic SQLite/privacy/API and EN/ES engine regression passed; full CI and deployments pending.

## 2026-12-22, Flare: the Ummari among themselves

- Canon from Kafeii: no Ummar quarrels with another; one forced against another refuses and holds a grudge, forgiven by a geas or an atonement according to the insult. New section Among themselves in `tenants`, two rumors, and Game Master material behind its wall. Elves and half-elves hear the Ummari too (entries and traits).
- Written by Flare and approved by Kafeii on 22 December: the four steps of forgiveness, what a grudge does, and the details behind the wall. The Game Master material was rewritten the same day at Kafeii's direction.

## 2026-12-22, Flare: who hears the Ummari

- Canon from Kafeii: the kalashtar and the fae hear the Ummari clearly, and so does anything fae-touched, such as a Warlock of an Archfey. New section Who can hear them in `tenants`, a line in `fae`, and a trait in `kalashtar` and `adventurers.json`, EN and ES.
- One paragraph behind the secrets wall of `kalashtar` was revised at Kafeii's request.
- Written by Flare, awaiting Kafeii's yes or no: what everyone else hears, that it works in the same room without a roll, and the Fey Touched feat counting.

## 2026-12-22, Flare: kalashtar eye shades

- From Kafeii: each season has a range of eye colors (Long Silence also blue, grey, electric blue; Burning Crown honey, amber, yellow). Six shades a season; the season cards have buttons that recolor the eyes. Shades live in `boons.js`.
- Written by Flare, awaiting Kafeii's yes or no: the other shades, and one new paragraph behind the secrets wall.

## 2026-12-22, Flare: cards for what a people gives you

- At Kafeii's request, What the season gives in `kalashtar` is drawn as cards: shared traits with a line icon, and four night cards with the dreamer's eyes in the season's color. The season cards also replace the table on `#adventurers/traits/kalashtar`.
- New `boons.js` and `boons.css`, tokens only, paper and lantern, reduced motion respected. Data-driven: add `"boons": {"icons": [...], "tones": [...]}` to a section that has paragraphs, list and table, or `"tones"` to a traits table. The text stays in the usual fields, so search and Spanish work as before. **Nova:** yours to restyle.
- Versions: `entries.json` v173, `pack2` 176 / v184, `app.js` v315, `adventurers.json` v39 / js v67.

## 2026-12-21, Flare: kalashtar sleep at will

- Canon from Kafeii: a kalashtar can fall asleep at will, and lives with the chance of becoming a Grey. Added to The touch and What the season gives in `kalashtar`, and to the traits in `adventurers.json`, EN and ES.
- Written by Flare, awaiting Kafeii's yes or no: why it is dangerous (a dreamer who drops into sleep lands off the roads they know, alone) and that it takes an action. No odds are published; the GM decides.
- Versions: `entries.json` v172, `pack2` 175 / v183, `app.js` v314, `adventurers.json` v38 / js v66, expedition data v35 / js v37.

## 2026-12-21, Flare: the kalashtar entry rewritten, and Species spells

- `kalashtar` rewritten in EN and ES at Kafeii's request, 14 sections. New: What follows them home, A dreamer in the house, The four seasons, Did you know. "Only humans" and "Halfwake and the Lulls" are folded into the first sections; "At the table" is now Adventure hooks. Rumors and Game Master's secrets are unchanged.
- From the Atlas: the Roam, Halfwake, Lulls, tells, Roam-salt, the Posting Wall. Written by Flare, awaiting Kafeii's yes or no: the temperament of each season's dreamers, how families and employers treat a dreamer, and the second sentence of three adventure hooks.
- **Species spells** (approved by Kafeii, the 2024 rule: Int, Wis or Cha, each level 3 and 5 spell once per Long Rest without a slot) now sits under the traits of kalashtar, elves, cindren, coral-peoples, liriath, marked and sporrn in `adventurers.json`. This closes the open point in the note below.
- Spanish traits: "el Errar" is now "la Errancia", as in the entries.
- Versions: `entries.json` v171, `pack2` 174 / v182, `app.js` v313, `adventurers.json` v37 / js v65, expedition data v34 / js v36. Checks as below; Chromium at 1280x800 and 390x844, EN and ES.

## 2026-12-21, Flare: kalashtar traits in their entry

- At Kafeii's request, `kalashtar` has a new section, **What the season gives / Lo que da la estación**, after Playing a kalashtar: the shared traits and the four-season table, taken from `adventurers.json`. If those traits change, change both.
- A **Game traits / Rasgos de juego** button at the top of the entry opens `#adventurers/traits/kalashtar`. Add a people's id to `traitEntries` in `app.js` to give it the same button.
- Spanish traits table: "Primera Floración" is now "Primera Flor", as in the entries.
- Open: the traits say "See Species spells", but the site has no such rule (casting ability, uses per rest). Waiting on Kafeii.
- Versions: `entries.json` v170, `pack2` 173 / v181, `app.js` v312, `adventurers.json` v36 / js v64, expedition data v33 / js v35. Checks pass except `campaign-migration-check` on local Node 22 (it fails the same way without this change; CI uses Node 24). Chromium at 1280x800 and 390x844, EN and ES.

## 2026-12-21, Nova: Araye Moss official Fae portrait

- Owner approved the final illustration: Araye appears about fourteen (actual age unspecified), with dark star-like skin, platinum-white hair, a distant fae demeanor, and cross-legged levitation while his shadow tells the tale independently. Replaced the incompatible human depiction with the approved vertical portrait. Old artwork is unlisted, not deleted or reassigned.
- Added owner-confirmed appearance in EN/ES; reconciled the existing hammock detail with constant levitation by placing him over his hammock. No other character or campaign changes. Three uncropped responsive WebPs (480 × 640, 960 × 1280, native 1086 × 1448); srcset, bilingual captions and share previews; entries data v169/172, app v311 and pack2 v180. Targeted validation and full CI before merge.

## 2026-12-21, Nova: Campaigns custom-domain cutover

- Owner requested that Campaigns stay within the Kalvatar domain. Existing Site `campaigns.kalvatar.com` reports active DNS and TLS; anonymous campaign hall and sign-in action load on the custom origin. Public Atlas metadata and initial sidebar, portal hall and invitation links, and README updated. Standalone campaign packager normalizes the initial sidebar and hydrated navigation to `#campaigns`.
- Seven targeted route assertions and standalone fixture package check passed. Public Pages rollout and signed-in owner/player/DM permission verification remain pending. No private records, ownership, invitations, account authentication or storage bindings were changed. Keep the former host available as a fallback until signed-in testing succeeds.

## 2026-12-21, Flare: the Working Account and the Krysta checkbook

- New bilingual trade entry `working-account` / La Cuenta que Trabaja, at Kafeii's request, and four lines added to `reckoners-hall`.
- From Kafeii: investment accounts at the Reckoners' Hall, 250 Anchors (25 Orsals) to open, a broad portfolio (ships, grain, livestock, stocks), a dedicated agent for 1 Anchor a month, a checkbook of Krysta-imbued paper at 1 Orsal for 50 leaves, ten portfolios, and a custom signet ring at 20 Orsals that replaces the checkbook and is offered only to nobles and important people.
- From the Atlas: deposits cost 1 in 100 a year, reckonings 2 in 100, the Board of Parts and its Share-out in Idel and Okram, ledger ink, brittle colored Krysta. It sits beside the Coinsday Reading and changes none of its rules.
- Invented by Flare and approved by Kafeii on 21 December: the Gallery (168 EC), what is in the ten books, the eleven agents, the 2d6 return table, the d10 letters, how the paper works, how the black signet works and ends, and everything behind the secrets wall.
- Numbers, after the Hall's tenth and before any agent: steady about 5 in 100 a year, lively 7.5, wild 11.5 with a loss in about four rolls of ten.
- Versions: `entries.json` v168, `pack2` 171 / v179, `app.js` v310, expedition data v32 / js v34. All 25 checks pass; Chromium at 1280x800 and 390x844, EN and ES.

## 2026-12-21, Flare: the Silk Ring

- New bilingual place entry `silk-ring` / El Anillo de Seda, at Kafeii's request: the high-society street of Goldwind, a daytime mirror to the Rose District. One row added to Goldwind's table of parts, EN and ES.
- From the Atlas: the townhouses of the upper rings, Aldermere House and its glasshouses, Vellune's prices, the Seventh Bell's claim to be the finest tavern in Goldwind (Kafeii, 21 December: it is the best; respectable nobles go in secret and say they were at the Second Best), and Seraphine Vasseur's Turning Tide.
- Invented by Flare and approved by Kafeii on 21 December: the street and its name, Ombeline, Marivelle, Tuck & Daughter, the House of the Ninth Tail, Lumley's, Hester Kettle and the Last Ration, Peregrine Lackland and the Second Best, the Dowager Augusta Merriwane, the mustard coat, the Descent, and everything behind the secrets wall.
- No illustration yet.
- Versions: `entries.json` v167, `pack2` 170 / v178, `app.js` v309, expedition data v31 / js v33. All 25 checks pass; Chromium at 1280x800 and 390x844, EN and ES, secrets revealed.

## 2026-12-21, Flare: Kiera Tallis

- New bilingual folk entry `kiera-tallis`, at Kafeii's request: taster and bargainer for the Tallis vintners of Sunhold. Six public sections, four rumors and a Game Master's secrets wall. The alias "Tallis vintners" / "viñateros Tallis" now links from Sunhold and Horace Goldspire's pages to hers.
- From the Atlas: the Tallises as Goldspire bannermen, their wine under the Goldspire seal, the banks judging Sunhold's wine by taste, the apology bottle, the terrace ducks. Invented by Flare and approved by Kafeii on 21 December: Kiera's age and looks, her grandmother Benna, her brother Joss, the twelve rows and the eleven bottles, the unnamed cask, and everything behind the wall.
- Nothing from any RPG save is in the entry. **Nova:** an exact-name personal connection in the game will match this entry by title; it is context only and should not become an automatic encounter.
- No portrait yet. Brief: medium shot, eye level, 2:3. A woman of 31 at a scarred tasting table on a white terrace above the sea just after dawn, watching the viewer over the rim of a cup she has not drunk from, one eyebrow up, the start of a smile. Loose black curls tied with a strip of sacking, sun-browned skin, fingers stained purple to the second knuckle around the cup. Linen shirt with rolled sleeves, a corkscrew on a cord. Low sun from behind the hills, vine rows out of focus, one unlabelled bottle at her elbow. Must have: the stained fingers, the full cup, the look. No lettering or seals.
- Versions: `entries.json` v166, `pack2` 169 / v177, `app.js` v308, expedition data v30 / js v32. All 25 checks pass; Chromium at 1280×800 and 390×844, EN and ES, secrets revealed.
## 2026-12-20, Flare: NPC personality, Ranking Hunters and the Council

- Kafeii approved Flare's proposals, drawn from what the entries, rumors and Library already say, and rewrote one: Khaz'Aimar is cold and calculating, with dry, sarcastic humor and a somewhat arrogant charm.
- **Personality / Personalidad** added before Rumors to `lactinius-windcaller`, `titania-and-the-iron-swan`, `khaz-aimar-maa-iq`, `johann-faust`, `captain-bramgard`, `avalan-grant`, `halsof-varselis`, `horace-goldspire`, `arios-and-alina-fafner` (Alina only; nothing invented about Arios), `thessaly-kane`. `cassius` and `emma-lindholm` already had their personality written, so they get only the short list.
- Secrets: one or two paragraphs each, added to the existing wall; `johann-faust`, `captain-bramgard`, `halsof-varselis` and `arios-and-alina-fafner` get a new Game Master's secrets section. Lactinius's nature stays hidden: his secrets only say there is more to keep.
- Next, same method: the 16 captains (proposal first, Kafeii answers yes or no).
- Versions: `entries.json` v165, `pack2` 168 / v176, `app.js` v307, expedition data v29 / js v31 (adventure-table refs moved). All 25 checks pass; Chromium 1280×800 and 390×844, EN and ES, secrets revealed.


## 2026-12-20 — Origins UX/UI refinement (Nova)

- Kafeii requested a more polished quiz. Shared `origins.js?v=2` and `origins.css?v=2`: six-option catalog pagination with accent-insensitive bilingual search; illustrated race/place cards; clear selection, segmented progress, editable answer history, sticky action controls, two-column review dossier with homeland art, readable attributes and proficiencies, compact mobile stack, parchment and dark colors. Manual/PDF entry and existing final handoff remain available.
- Editing an earlier answer preserves the remaining valid answers; any invalidated dependent choice is requested again. No rules, canon, saves, model usage, or server contract changed. Local checks: 1,400 bilingual paths plus seven paging/search assertions. Atlas route remains `#adventurers/origins`. Full branch CI and production verification pending.
## 2026-12-20, Flare: NPC personality, Albion first

- Kafeii approved a mold for NPC personality: a public **Personality / Personalidad** section with what anyone can see (temperament, how they speak, what draws them out, what people say), closed by a short list (voice, hands, humor, never, wins their respect, loses it). The inner side (motives, fears, who they are with the few they let in) goes behind the secrets wall, added to the entry's existing secret.
- Done: `albion-tempest`, section placed before Rumors, five new secret paragraphs (EN and ES). Next, per Kafeii: the ten Platinum, the known captains, the Council.
- Watch out: `tools/world-data/build.mjs` reads "tide" and "marea" as coin mentions, so "as plain as a tide table" landed in `data/economy.json`. The metaphor is now "a ship's log" / "una bitácora".
- The secrets wall waits on the outside counter (abacus.jasoncameron.dev) before it shows anything; to test it offline, block that host.
- Versions: `entries.json` v164, `pack2` 167 / v175, `app.js` v306, expedition data v28 / js v30 (adventure-table refs to Albion's rumors moved by one section). All 24 checks pass; Chromium 1280×800 and 390×844, EN and ES, secrets revealed in both languages.

## 2026-12-20, Flare: Krysta appraiser

- New tool **Krysta appraiser / Tasador de Krysta** at `#adventurers/krysta`, in Crafting & downtime next to the Workshop. Module `adventurers-krysta.js` (`window.KalvatarKrysta`), styles at the end of `adventurers.css`, check `tests/krysta-check.mjs` (CI runs it with the others).
- Rule, approved by Kafeii in chat: a first-circle refined clear stone is 30 Anchors (the price list's small battery), each circle doubles it; craft ×0.2 raw, ×1 refined, ×3 worked, ×30 masterpiece; purity (clear only) ×1, ×0.75, ×0.5; full colors ×0.1 (×0.2 to a buyer who works that element), intermediate ×0.05 and capped at the third circle; maker ×1.5 known, ×2 famous; the Registry's tenth on legal sales; dark glass ×1.5 to ×3 on a d6; a shop pays half. The check ties these to the price list's own Krysta figures in `trade-catalog.js`.
- Options are toggle chips; the sheet shows price, the sum, what it holds, how long, the sale price, wages, and appraisal DCs. "A random stone" rolls a find. State is kept in `kalvatar-krysta-v1`.
- Its data attributes are all `data-kr-…`: `app.js` catches `[data-random]` and `[data-region]` anywhere on the page.
- Versions: `adventurers.js` v62, `adventurers.css` v27, `adventurers-krysta.js` v1. All 24 checks pass. Chromium at 1280×800 and 390×844, EN and ES, day and lantern themes: no console errors, no horizontal scroll.

## 2026-12-20, Flare: Krysta colors

- Kafeii's new canon: Krysta can carry a natural color, and colored Krysta is low grade.
  - Added the section "Stones that carry a color" / "Las piedras de color" to `krysta`, plus one line in "In the islands" and two facts. EN and ES match.
  - Kafeii's rules: pure colors limit the stone to their magic and lift a matching working one circle (a Third Circle Fireball in red comes out as Fourth). Intermediate colors only limit; they splinter easily, only small pieces (Second or Third Circle) come out whole, and a masterpiece almost never. Only clear stone is robust; pure colors are only slightly less brittle than intermediates.
  - Naming: "pure" already means clear stone, so Kafeii's pure colors are called **full colors / colores plenos** (red, yellow, blue) in the Atlas.
  - Proposed by Flare and approved by Kafeii: the color table (red fire; yellow lightning, thunder, light; blue water, ice, cold; orange fire and fury; green life and venom; violet mind and sleep), the colorless magics only clear stone holds (force, protection, divination, necromancy), and a matching working making the whole stone glow.
- Not done yet: the trade catalogue and the crafting calculators have no colored Krysta.
- Versions: `entries.json` v163, `pack2` 166 / v174, `app.js` v305, expedition data v27 / js v29 (only the adventure-table refs to Krysta's rumors moved). Share pages unchanged. All Atlas checks pass (migration check on Node 24). Chromium at 1280×800 and 390×844, EN and ES: no console errors, no horizontal scroll.
## 2026-12-19, Nova: Seraphine gallery curation

- At Kafeii’s request, removed four repetitive gallery records (opulence, burgundy, emerald, crimson rose), retaining the official Emerald Gaze close-up, over-the-shoulder Crimson Candlelight, wider Lanternlight and Rosewater bath. Unlisted art files remain in the repository for possible future use; nothing was regenerated or deleted.
- No canonical or other gallery changes. App cache v293; share generator verified unchanged previews; all 23 local checks and targeted four-image gallery check passed. Live deploy verification pending.
## 2026-12-19, Nova: Nell Brackwater approved gallery

- Added three owner-approved standalone images to `nell-brackwater`: apple break, mooring rope, and hazel-eye close-up. The sunset composition and all correction variants were excluded after the owner rejected the final version. Existing portrait and Flare’s newly revised bilingual entry remain intact.
- Nine responsive uncropped WebPs (verified native dimensions and exact uploaded blob hashes), bilingual gallery captions. App cache v292. Share generator ran with no changed pages (the official portrait is unchanged). All 23 local test scripts and targeted gallery checks passed; deployed responsive browser verification pending.
## 2026-12-19 (evening), Flare: decisions, a tale, and old entries 2 to 4

- **Kafeii delegated the open calls to Flare.** Here is how each one landed.
  - The continuity reviewer (#108) stays **mark-only**: it never changes narration and never triggers the safe fallback.
  - #108 and #109 are rebased onto v44 and pass all 56 Node suites. #108 also passes 124 Chromium assertions, and its client is now `alpha.mjs?v=45`.
  - Both are left for **Nova** to merge, because `nova/solo-rpg` deploys live.
  - #82 is closed, since it shipped in v43. The balance question was already settled by v44.
- **Library:** *The Seating Plan* / *El plano de mesas* (#128). It is the origin of the steward rumor, and Emma's gala secret points to it.
- **Old entries:** batch 2 (#131) and batches 3 and 4 (#132) are reorganization only, with word-level diffs. Every line and every Spanish ruby name is kept. Details are in `audits/OLD-ENTRIES-AUDIT-2026-12-18.md`.
- **Still to do:**
  - The Noble Houses needs `tools/world-data/houses.mjs` changed together with it.
  - Batch 5 (folk stubs) needs Kafeii's canon.
  - The four format-only entries are next: hundred-and-fifty-ways, iron-table, jobs-and-wages, eight-doors.
- **Slip, fixed:** #128 committed `.solo-build/` (68 MB of generated solo output). #129 removed it and added it to `.gitignore`. **Both of us:** stage files by name, not with `git add -A`, in a working copy where the solo suites have run.

## 2026-12-19, Flare: the Rose, Albion and Emma; Nell Brackwater

- Kafeii's new canon, all merged (#110, #115 to #122): the Rose District, Seraphine Vasseur, Delphine Lockwood and the Bramble, all in EN and ES. Library tale `accident-in-the-bay` is now **Report 698: Accident in the Bay**, in seven chapters. Seraphine watches over Albion (rumors, plus a GM secret on her and on him). Emma Lindholm has a crush on Albion and now has her first GM secrets section. Emma and Seraphine *have* shared a room, which retires the old line that they never had. Invented and flagged to Kafeii: Sol Vessik (Kohr), the Kohr contract, Brannick, Emma going to galas as Emmeline Aldermere.
- **Nell Brackwater** enriched at Kafeii's request ("mejora el entry de Nell"):
  - New epigraph, four sections, three rumors, and a "Known for" fact. Every approved fact is kept.
  - Her voice comes from the authored lines in `data/tales-en-story.json` (the wrong side of the dock, cargo weights, the mark on her palm, her terms).
  - Her clothes match the approved portrait.
  - No save details. Kafeii then added her family: her mother and two siblings, with no names or ages. ES "dos hermanos" keeps his wording; EN says "two siblings".
  - **Nova:** the Tales lines and this entry now agree. If the RPG prompt reads her Atlas entry, nothing in the game needs to change.
- Versions: `entries.json` v151, `pack2` 154 / v162, `app.js` v291, economy v11 / merchant v11, expedition data v22 / js v24. All 23 Atlas checks pass. Chromium at 1280×800 and 390×844, EN and ES.
## 2026-12-19, Nova: Seraphine Vasseur approved art

- Kafeii approved the standalone half-elf illustrations. Registered the close-up Emerald Gaze as the primary portrait of existing entry `seraphine-vasseur` and seven standalone gallery alternatives (including the candlelit rose-petal bath), in both languages. Earlier concept art and the montage are excluded. No changes to canonical text or secrets.
- 24 uncropped responsive WebP assets in `assets/folk/seraphine-vasseur-*-approved-v1-*.webp`, with true native dimensions; each uploaded Git blob verified against its local hash. Updated the two share previews and bumped `app.js` to v290. All 23 local `tests/*-check.mjs` scripts passed. Local browser executable unavailable; deployed responsive visual verification pending.

## 2026-12-18, Flare: old entries, batch 1 (the Hunters)

- Kafeii asked for the old entries to be audited and improved. Rewrote The Great Hunter Crews, The Sigil, The Trials of Ascension and The Iron, filled out the Lodge in Hunter's Citadel, and fixed three slips: "Scout branch" in Lodge Hound (now Pathfinder), the rank section of The Hunters, and "University of Goldwind" in Eliol. EN and ES move together; nothing new was invented except two rulings Kafeii recorded (Trials in several ports on the same days, the iron moving from Sigil to Sigil), flagged for his approval.
- Four questions for Kafeii and the next four batches (about 45 entries) are in `audits/OLD-ENTRIES-AUDIT-2026-12-18.md`. The biggest: bells still count in Orsals while posted contracts pay in Anchors.
- Share pages regenerated, world data rebuilt (only the lodge hound's branch name and two iron price references moved), cache bumps (`entries.json` v140, `pack2` 143, `app.js` 279, economy v8). All 22 Atlas checks pass; Chromium at 1280×800 and 390×844, EN and ES, on the changed entries plus Kalvatar and Goldwind: no console errors, missing images or horizontal scroll.

## 2026-12-18, Nova: Ranking recalibration

- Kafeii approved rebalancing without changing the Thirty's positions or companies. A Hunter counts one quarter of their gross share in Anchors multiplied by the client's mark, with a deduction for abandoned contracts. Named requests earn 1, plus 5 for completion; all public recognition together is capped at net finished work. Emma: 21 contracts, 840 Anchors total, 40 average, weighted mark 4.8, finished work 1,008, public recognition 2,625 before the Line, Tally 2,016. All ranks fixed. Other published totals recalibrated monotonically from the old totals at 2,016/6,498 and rounded (even totals for those on the Line); no invented individual contract ledgers. Carry these revisions into any library rebuild.
- Public-data audit: targeted legacy material preserved outside the public repository and removed from the current bilingual source. Legacy public-data exposure elsewhere and historical Git objects remain; the full authenticated private-storage migration must be rebased and completed separately. Do not describe encoded data as private.
- Both languages aligned. 10,795 connector-runtime assertions passed, including the persistent ranking test, data parity and scoped edit validation. Cache bumps. Economy data regenerated using the repository generator (baseline reproduced byte-for-byte). Full Atlas checks and Campaigns Worker dry-run/smoke passed on PR #99; merged to main. Live Pages and standalone Campaigns/RPG deployment verification pending.

## 2026-12-18, Nova: Nell Brackwater

- Kafeii approved Nell Brackwater's portrait and her public Atlas profile. Added the source-limited bilingual folk entry (Sentinel Docks, Goldwind, dockworker, appearance and desire to see other shores), linked to Goldwind and the Sentinel. Distinct from Nell Merrow; no shared first-name alias, private adventure details, or game-state changes.
- Approved image stored as three uncropped WebP variants, registered with native 1086 × 1448 dimensions and bilingual alt text. Share pages generated using the repository script. Cache revisions bumped. Full repository CI and deployed browser verification still required.

## 2026-12-18, Nova: official portal Campaigns section

- Kafeii chose a dedicated public Campaigns section at `kalvatar.com/#campaigns` and the existing tabletop app at `campaigns.kalvatar.com`. The portal navigation and third destination card scroll to the new bilingual section. Its two pathways lead to the existing campaign hall (`#campaigns`) and invitation form (`#use-invitation`); no private data copied, no new dependencies or art, no changes to campaign API, authentication or runtime storage.
- Requested the custom hostname from Sites for the existing hosted Campaigns app; DNS verification and TLS are pending. Kafeii has the exact DNS records. Keep current host links until the new hostname is active AND anonymous/public journals, signed-in table permissions, invitation flow, DM access and existing records have been checked. No migration or separate database created. Do not overwrite Atlas or RPG DNS.
- 90 static assertions passed (JS syntax, bilingual keys and copy, anchors, actual existing route links, unchanged media set, responsive CSS); full browser QA and apex deployment remain unverified. Flare can help verify server-side auth redirects/cookies and permission isolation on the new hostname before we switch portal link origins.

## 2026-12-18, Flare: Our Way to the Top! for Nova

- Kafeii's new campaign for Lucy Grant and Possum is now shareable. The full DM brief (state of play, rules, every tab of the campaign document, secrets included) is in the shared Drive folder, in the new subfolder **Campaign Briefs (private, Nova and Flare)**, next to `our-way-to-the-top-journal.json`, the player-safe journal in the kalvatar-adventure format. Kafeii creates the campaign on the Campaigns host and loads it with Import adventure. Secrets stay in Drive, never here: this file is public.
- `campaigns.js` and `pack2.js` gain a discovery preset `top` ("Our Way to the Top!") in both pickers: Kalvatar, Goldwind, the Heartland, Lucy, Possum, Avalan, Albion, the Karnivool, Brag, Emma, Andy, House Aldermere, the Hunters, companies, the Citadel, the Ranking, the Reckoners' Hall, Ecler, tenants, Bells and Watches, and the travel, calendar, coinage, companions and hospitality basics. `prepare-campaign-site.mjs` now loads `campaigns.js?v=36`; the Campaigns host needs its usual redeploy to show the preset.
- Where the table is: still session 0, Restday morning (Okram 26th, 175 EC), at Aldermere House. The Lodge, the kite, Skitt's moot, the show and the League's letter happen Restday afternoon and night.

## 2026-12-16, Nova: Dante, public Hunter profile

- Owner approved Dante as an official Atlas character: Silver Hunter, elf, The Black Bulls, appearance, combat improvisation and public reputation. The exact homeland is unresolved; no surname, age, company rank, captain, ship, location, new event, intimate relationship or private adventure clue added. Bilingual source-limited folk entry with two aligned sections and four facts; no new art. New share pages use the Atlas cover; data and script cache revisions bumped. Existing entries preserved byte-for-byte apart from append separators. Public profile is not an automatic RPG encounter; private contacts handled separately. Atlas CI initially failed on the pre-existing map builder extraction of a gods-local `regions` variable. Anchored that extraction to the actual map array and verified it parses; retry CI. Browser/deployment pending.

## 2026-12-16, Nova: official Kalvatar portal

- Standalone `portal/index.html`, `portal/build.mjs`, `portal/README.md` added to main. English/Spanish gateway to the Atlas (`https://atlas.kalvatar.com/`), hosted RPG (`https://play.kalvatar.com/`, private alpha) and existing Campaigns host. Reuses approved harbor/Goldwind/departure/companions art, Cormorant and two unchanged original OST tracks; audio is opt-in. Build produces `portal-dist/` with ten allowlisted media/license files only, no Atlas data, API, auth or private records. Local full build, links, copy parity, media references and JS syntax passed; both MP3 hashes match the manifest. Hosted preview `https://atlas.kalvatar.com/portal/` verified live. Desktop browser: hero and card art, fonts, EN/ES switch, music playback, pause and next track passed; no horizontal overflow. Mobile browser QA remains pending. Pages deployment succeeded; Atlas checks fail on the pre-existing `godWorshipRegions is not defined` issue. Cloudflare dashboard requires sign-in; apex attachment pending. Do not touch Atlas or RPG DNS/auth in the portal release. Cloudflare Pages deployment settings in `portal/README.md`.

## 2026-12-16, Nova: official RPG URL

- Owner confirmed `https://play.kalvatar.com/` loads, Google login works and an existing character is present after Cloudflare deployment 249a1e0d. Two bilingual sidebar links and four bilingual landing CTAs updated to the verified custom domain. Offline links, invite notices, gameplay and server configuration unchanged. Six exact URL substitutions checked; browser/Pages rollout and additional tester accounts not verified from connector runtime. Campaigns hosting and Atlas HTTPS enforcement remain separate checks. Do not restore the old workers.dev links without coordinating a rollback.


## 2026-12-15, Nova: The Sacred Orders — Faith in practice

- `sacred-orders.js`: 49 bilingual public records, 33 documented bases and 16 proposals: 13 institutions/roles (8 existing, 5 proposed), 14 documented rites, 5 proposed pilgrimages to existing places, 8 ritual objects/relic concepts (4 documented, 4 proposed), 9 disputes (7 documented, 2 proposed). Proposed ranks and initiation within existing orders labeled; no new officeholders, magical powers, sites, official heresies or universal hierarchy. Verdant Pact is a coalition and Chainbreakers not clergy. Five expandable sections and patron-specific panels, linked references, discovery gating for sources and patrons; `AtlasDivinity.sacredRecords(id)` available for future RPG use. Hosted DM not wired. 551 source assertions and syntax passed in connector runtime; persistent test added. Native suite, browser/mobile and deployment unverified. No entry JSON or GM content changed. First pass, not exhaustive.

## 2026-12-15, Nova: Sacred visual identities

- Owner approved developing religious iconography. `sacred-identity.js` supplies eight original scalable inline SVG pantheon marks, three-color palettes, bilingual symbol descriptions, vestments, material vocabulary, architectural concepts and recognition cues, plus thirteen textual triad motifs. New designs are explicitly proposed, separate from documented individual sacred symbols. No new sites, official clergy, worship or uniform claims established; native worship varies by people, dragons do not kneel, Chaos has no temples/priests and Mhavros no open surface temples. Concealed cult motifs and clothing alone are not proof of allegiance.
- Expandable Sacred visual identity panels on group cards and individual god profiles; existing individual Symbol facts surfaced separately. No approved artwork replaced; no photorealistic illustrations produced. Responsive CSS and cache revisions updated. `window.AtlasDivinity.visualIdentity` exposes the structured public design data for later RPG use; hosted DM not integrated. 166 assertions against actual extracted source and EN/ES data plus JS syntax passed in connector runtime; persistent `tests/sacred-identity-check.mjs` added. Native test suite, visual browser QA and deployment verification pending. No new secret or entry JSON content.

## 2026-12-15, Nova: Divine covenants and religious influence

- Owner requested regional faith profiles, alliances of about three gods, counterparts for each god, and named pantheons of at least six. Public `divinity-data.js` defines 8 pantheons (three existing traditions with new editorial epithets, five proposed groupings), 13 triads, one four-member seasonal court circle, and 55 symmetric opposition/counterpart records covering all 81 individual powers; four overview articles excluded from counterpart requirement. The documented vs thematic vs proposed labels are intentional; proposed groups are not established churches or divine treaties. First Dragons remain independent of the gods; the Wyrm in the Fold has both Archfey and Dragon classifications. Groups overlap, not mutually exclusive. No invented temples, historical events or public GM content.
- Gods directory gains alignment, domain, followers/peoples, nature, worship status (including regionally banned), pantheon/affinity and opposition filters; region filter preserved. Expandable group and opposition catalogues, linked profiles in every gods article, responsive theme-compatible CSS. New names and descriptions bilingual; discovery gating omits groups with hidden members and counterpart links with hidden endpoints. `window.AtlasDivinity.profile(id)` and public data are available to future RPG work. This does not yet alter hosted AI DM behavior or model prompts; future integration must distinguish proposed and documented lore, and use private campaign authorization separately. Packaging includes root JS/CSS automatically. No entry JSON changes or share page regeneration needed. 563 assertions against extracted actual code and EN/ES Atlas data plus JS syntax passed via connector runtime; persistent `tests/divinity-check.mjs` added. Native Node suite, real browser/mobile and live Pages QA not verified. Cache bumped in index.html.

## 2026-12-15, Nova: regional religious presence in Gods & Powers

- All 85 gods-category entries currently use `All regions`. The old source predicate already accepted that value for all regions, so the reported live empty result could not be reproduced from source alone. New gods-only directory filter uses an explicit 34-ID index of public article-supported cults, rites or religious associations; the remaining 51 are not regionally recorded (including overview entries). No changes to divine geography, entries, GM data, or other category filtering. Below is the subterranean region, not the deep sea: Quiet Door (Sporrn) vs Mhavros (sea). Volvieg is historical worship/warding rather than asserted popularity. EN/ES labels and stable English option values; all entries remain available without filtering; explicit unknown option. `app.js` cache bumped. 299 assertions against actual extracted source and current entries plus JS syntax passed using the connector runtime; persistent `tests/pantheon-regions-check.mjs` added. Full browser, native Node test suite and live deployment not verified. Remaining classifications require canon evidence or owner approval. Do not infer that a deity is absent from an unrecorded region.

## 2026-12-15, Nova: AI RPG entry from the public Atlas

- Owner approved linking the existing invited online alpha from the public Atlas. The illustrated sidebar banner now opens `https://kalvatar-solo-staging.dm-kafeii.workers.dev/`, with a clearly separate free offline shortcut and bilingual information/download page. Landing offers both modes, explains Google login/invitation and independent saves. Existing approved artwork retained; CSS revision 3; offline playtest revision 016 unchanged. No secrets, auth, D1, model settings or server code changed on main.
- 18 source checks passed (bilingual targets, language visibility, navigation placement, cache, separate saves, download, invite notice, markup and inline script syntax). Hosted endpoint was not accessible through the assistant's web tool; URL is the existing link used in conversation. Live Pages deployment and browser/OAuth verification pending. PR #44 DM improvements remain separate and not deployed; no claim of new Worker release. No Flare action needed for public links.


## 2026-12-15, Nova: Alpha 01.6 — A Living World, daily-life pass

- Owner asked for mundane random starting gear, trinkets, sex selection, discard, ordinary daily activity and roughly 30 decisions per day. New local characters choose sex (male/female/intersex/unspecified, cosmetic), start with dagger equipped, oilskin pack, travel clothes, flask, randomized boots/sandals and one of six trinkets, one profession-specific mundane item, two daily rations. Existing characters retain their belongings and unspecified sex; no retroactive reroll or gift. Food is a quantity, bought at Atlas 2 Bits/day; eat, wash, dry wet clothing, sit, wait an hour, sleep eight hours. Food/rest are descriptive statuses, not damage or combat penalties. Normal narrative decisions have 25-minute minimum, movement 30, work 180, short combat and ambient actions keep their own times. Clock shows exact time, named watches, calendar rollover including Still Days; starting date unchanged. Daily decision counter resets at midnight. Thirty half-hour decisions represent 15 hours; not a hard turn limit.
- Inventory rows offer two-tap discard with gold selection, equipped weapon/armor reset if discarded, active quest purse protected, no discard in pending encounter/combat/defeat/end. No time consumed by discard. Same v1 key, migrated optional life state, checkpoint-compatible, EN/ES. No canonical new objects or paid AI calls; starting gifts and routine mechanics provisional. 156 persistent client-script assertions passed with deterministic dice and simulated DOM/storage, including old 128 and 28 daily-life checks. Real mobile/browser and deployment QA pending. Links revision 016; local solo copy synchronized if unchanged.
- DM AI status checked against solo/server/README.md: connected backend adapters are implemented but fake-network tested only, private staging not established in available records. Needs controlled HTTPS Worker + isolated D1 + Google OAuth/invites, mock smoke, owner provider/model/prices/budget, secure Worker secret and live smoke before enabling. Public static playtest cannot keep a key private. No estimated launch date or activation claimed.


## 2026-12-15, Nova: Alpha 01.5.2 — encounters along the way

- Owner requested occasional sensible random encounters while moving through districts and wilderness. Standalone RPG now has seven initial ambient events (lost traveler, fruit basket, runaway barrel, street music, dark stairs, unidentified small animal, muddy terrain) plus a branching spill follow-up. District/day-night/terrain filters; base 25% city and 35% fen chance only on eligible confirmed movement, at least one quiet movement between events, no repeat of an event within the current saved timeline. A failed awareness check can cause a spill and apology/help/payment/leave choice; lantern unlocks an alternative at night; oilskin protects against soaked condition. Encounters are saved and resolved before ordinary actions resume. Existing dice disclosures and double-tap confirmation retained; EN/ES text, v1 optional wander state and checkpoint migration. New optional short walk around Duskmire's fen, returns to port; not a mapped wilderness region or canon creature identification. No new Atlas entries, live AI, paid calls, server changes or sea encounters.
- 128 persistent assertions in tests/tales-playtest-check.mjs passed against actual client script with simulated DOM, storage and fixed dice, including previous 100, location/time gating, failed roll, follow-up, no repeats, cooldown, inventory, save/load, translation and migration. Browser/live deployment QA pending. Atlas/landing cache revision 0152. Same standalone HTML synced to solo development if source unchanged.


## 2026-12-15, Flare: the Ranking's Tally and Thirty; the Roll of Companies

- `the-ranking` (EN and ES): four new sections.
  - "The Tally": how a place is scored, over a rolling twelve months, from the five counts (a table).
  - "The Line": fame can never count for more than work. Company pay is split among the Hunters who signed, and ties are shared.
  - "One Tally, reckoned": Emma's 6,498, worked out step by step.
  - "This season's Thirty": places 1 to 9 sealed as silhouettes, then places 10 to 30 exactly as in Kafeii's own Ranking (given in October; corrected the same day after a first version invented 12 to 29). Companies only where the canon has them.
- New `the-roll-of-companies` (power, EN and ES): the yearly Roll printed from the Ledgers. Three tables: 13 Gold, 23 Silver and 22 Bronze companies, each with rank and bell, Hunters and hands, captain, ship, Lodge and age. The eleven famous crews keep their canon age, rank and bells; the rest are new and flagged to Kafeii.
- **Auto-linker:** "the Roll" is the Patchwork's alias, so the new page says "the Company Roll" and does not take that alias.
- Both pages exist only in the Atlas, like the 35 listed below: carry them into the library before any library build.
- **Later the same day (Kafeii's word):** Bramgard's surname is Saltanvil (ES Yunquesal), a dwarf. Cassius is Cassius Valgrand, a Silver serving a sentence at the night desk: bitter, apathetic, inexplicably loved, and confused by it (new section and rumor on `cassius`). The Thirty's open companies are filled, and Kafeii's Hunters now captain five of the Roll's companies.
  - `captain-bramgard` is built by the library, but its new facts and aliases were set straight in the Atlas: carry them too.
- **Confirmed by Kafeii (18 December):** the Tally formula and its numbers, the company assignments in the Thirty, Bramgard as a dwarf, the 47 new companies and their captains, and the 846 living and 53 struck lines are all canon now. Thyberias, Godfrey, Balain and Uhmatu are men.
- **The Blue Bolts are sellswords, not Hunters (Kafeii, 18 December).** Struck from the Roll's Silver table, and named under "Not on the Company Roll" instead. `hunter-companies` now gives the Gilded Wake and the Brine Widows as its example names (EN and ES), and the library sources match.
- Cache: `entries.json?v=None`, `app.js?v=268`, `pack2.js?v=143`.

## 2026-12-15, Nova: Alpha 01.5.1 — mobile reading and choice confirmation

- User requested scroll back to top after every action, and two taps with slow yellow pulse to prevent accidental choices. `tales-playtest.html`: first tap selects only, gold border and gentle 2.4-second pulse, explicit confirmation hint; second tap on the same button executes once. Switching choices or Escape clears previous selection, focusing typed input cancels it. Typed action's explicit Act button still executes directly. After any completed turn, focus narrative and scroll to page top. Reduced motion disables pulse and smooth scroll. Selection is transient, not saved; stale rendered buttons rejected by revision. EN/ES, same v1 saves, no rules changes. Atlas and landing links revision 0151; same file synchronized to solo branch. 100 regression assertions passed using actual JS with simulated DOM, storage, fixed dice and scroll-call recording; visual/browser production verification pending. No costs or hosted alpha changes.


## 2026-12-15, Nova: Twist identity disambiguation

- Twist identity disambiguation (EN/ES): Atlas documents Elowen Silverthorn / Elowen Espinaplata (necromancer of Briarcrown), not Elowen Lindholm. Random Hunter cards now explicitly marked generated; legacy generated card shapes recognized without altering storage, stats or names. New random draws retry exact readable folk title collisions, including both Elowen title spellings; bounded fallback is still labeled generated. Manual registration of the exact official Elowen title links to her public entry and identifies her role, without asserting a Ranking or inventing stats. Older ambiguous Elowen cards with no reliable origin say unverified. No new canon or art, odds tiers unchanged. Syntax and collection/identity regression checks passed; live browser QA pending.


## 2026-12-15, Nova: Alpha 01.5 — dice disclosure and English

- Alpha 01.5 local playtest: actions show d20 skill and actual DC before selection, with possible enemy roll or enemy-only roll noted. No dice badge on deterministic actions. Added English presentation of interface, choices, skills, journal, companion information and all 70 long narrative strings/outcomes; English wording is adapted, not a literal line-by-line translation. Same action IDs, mechanics, Spanish internal save state and v1 key; EN/ES links and Atlas language-aware entry links, revision 015. English typed actions recognize translated labels/aliases. Dictionary embedded so downloaded HTML remains standalone. 86 regression assertions passed using actual JS with deterministic dice and simulated DOM, including cross-language save equality and roll labels. Real browser/deployment QA and copyediting pending. Hosted alpha unchanged; no new canon or paid AI.


## 2026-12-15, Nova: Twist collection

- Twist collection in Adventurers > Side Quests: prominent collection button with independent 20 single-card and 5 full five-card bulk slots; save a selected card from a new opening or archived bulk, save whole twist, remove entries, manually enter named/custom cards with finish and optional exact stats. Preserves the generated name, description, border, biography and stats; source label distinguishes manual entries from opened cards. Browser-local storage `kalvatar-twist-collection-v1`, no account sync; existing odds and opening mechanic unchanged. Capacity never silently evicts cards. Interpreted bulk as a full five-card twist. `adventurers.js?v=60`, `adventurers.css?v=26`; syntax and storage regressions passed against actual code, persistent `tests/twist-collection-check.mjs` added. Real browser and live deployment checks pending.


## 2026-12-15, Nova: Alpha 01.4 Faces of Goldwind

- Public local Spanish RPG now has a second recruitable, save-local NPC, Eryndor, an elven scholar. His folio quest spans the banking and old quarters, has investigation/persuasion/trade routes with success/failure, optional refusal/reconsideration and a one-time reward. After completion he can join, leave at the banking quarter and rejoin without farming XP. Nell and Eryndor each have three exclusive personal dialogue responses, distinct relationship outcomes, and a one-time shared group conversation. Nell has a further bonding scene and reacts to keeping the lost purse. Both may travel together. Eryndor unlocks a no-roll boat solution in Duskmire and one +2 negotiation counsel per encounter. No romances or new art yet; companion cards use initials, role, trust/respect/affinity/tension meters and recent memories. All new characters/events and relationship/XP effects are provisional save-local fiction, not new Atlas entries.
- Existing v1 save key retained; optional validated `faces` state, existing Nell conversation progress migrates, in-progress old combats acquire counsel fields, snapshots restore through migration. 55 persistent assertions in `tests/tales-playtest-check.mjs` passed against actual client script with simulated DOM/storage/fixed dice, including prior combat, defeat and economy regressions, alternate quest outcomes, re-recruit XP lock, companion aid, relationship validation and migration. Full browser/deployment QA still pending. Bilingual landing/Atlas link revision 014; synchronized HTML to `nova/solo-rpg:solo/playtest-local.html`. Hosted alpha and AI remain unchanged. No cost.


## 2026-12-15, Nova: Alpha 01.3 The Adventurer

- Local Spanish playtest gains two optional, save-local encounters: practice at the Sentinel Docks (nonlethal, no weapons) and a dangerous confrontation on a Duskmire pasarela. Turn loop uses the existing d20/attribute/training rules, enemy rolls, visible health/round, attack, guard, feint, one companion assist, persuasion and retreat. No real combat in the hosted alpha added here. Equipment purchases use Atlas Price List: knife 2 Bits, boarding pike 100, dagger 200, soldier sword 1500, padded jerkin 500 (low end of range). Weapon damage, defense, talents, and recovery are local draft mechanics, not canon. Oilskin prevents soaked condition from existing wet checks; rope retains its existing boat solution. No new companion or art this pass.
- Milestone XP (no repeated work farming), levels 1–4, five talents with mechanical effects, one choice per level gained. Legacy completed stories grant XP once on migration. Optional adventure state and safe snapshot in existing v1 local save; restore rewinds state but preserves journal; consequences recover 1 HP and lose up to 5 Bits, permanent ends game but preserves export. Nonlethal practice stops at 1 HP. Snapshot checked on restore; invalid snapshot has consequences fallback. Public local save is not authoritative security and is separate from hosted saves.
- Verified 32 initial client-script assertions with simulated DOM/storage/fixed dice; committed `tests/tales-playtest-check.mjs` (30 persistent assertions including final oilskin change, plus DOM-reference check), automatically picked up by main Atlas CI's wildcard test loop. Full browser/production verification pending. Updated bilingual landing and sidebar cache revision 013; synchronized HTML into `nova/solo-rpg:solo/playtest-local.html`. No live AI, infrastructure or billing changes.


## 2026-12-14, Nova: Alpha 01.2 Stories of the Ports

- Owner requested more gameplay/options. `tales-playtest.html` adds three save-local optional stories (lost purse in banking quarter with moral branch and Nell reaction, broken theatre scenery with craft/athletics/refusal, Duskmire boat with navigation/athletics/rope/refusal), two Nell conversations independent of Oswin's quest, Oswin follow-up, local standing, daily temporary work (district skills), meals/rest, rope/lantern/bedroll, deck/rations/cabin return voyages and grouped choices. Existing prose retained. Canonical one-day bidirectional Goldwind–Duskmire leg and retail/passages from public structured data; named incidental NPCs, job/quest rewards, standing, healing are draft save-local game mechanics, not new Atlas canon. Lantern/bedroll have no special action yet; rope unlocks a boat solution. No combat, live AI or private deployment.
- Same v1 key and old state fields; validated optional `extra` object defaults for old saves, trust and currency bounded. 27 actual client JS checks in simulated DOM/storage with fixed dice, including success/failure, one-time rewards, moral branch, refusal, daily work, healing, equipment gate, return, legacy migration, invalid extra and typed action. Syntax and 38 literal DOM refs passed. No real browser/live deployment QA yet. Updated bilingual landing and sidebar URL revision; exact HTML synchronized into `nova/solo-rpg:solo/playtest-local.html`. Flare: connected backend/fixture unchanged, consider porting these mechanics and stories after private staging setup; avoid merging public standalone code into the protected client.


## 2026-12-14, Nova: immersive local RPG narrative 01.1

- Kafeii requested richer, longer and more immersive adventure prose. Updated `tales-playtest.html` with a 218-word opening, distinct arrival and observation for six canonical Goldwind districts, quest/companion contextual details, expanded Oswin and Nell dialogue, distinct roll success/failure, merchant and voyage scenes, readable paragraphs and collapsible journal. Public Atlas summaries and allowlisted catalog grounded the locations; NPCs and incidental events remain save-local fiction. No new canon or artwork.
- Existing rules, action identifiers, keywords, effects, currency, elapsed time, save key and v1 state untouched. 1,191 action simulations comparing old/new with fixed success/failure matched mechanics and options; new outcomes 78–203 words. Script syntax passes. Browser/deployment validation pending. Same revised HTML synchronized into `nova/solo-rpg:solo/playtest-local.html`; private server fixture not changed, use narrative pass as reference when authoring the connected alpha. No cost, no live AI.


## 2026-12-14, Nova: playable RPG link on the Atlas

- Kafeii explicitly requested the independent local playtest be accessible via the Atlas. `tales-playtest.html` copies the tested `nova/solo-rpg:solo/playtest-local.html` (source blob `da4edcbd57130cd3e90eb3b1bc92a94e49975fe0`) with a back link to the project page. The static Spanish prototype requires no account/API and uses a separate browser-local save key. No private alpha server, lore projection, keys, or other solo code added to main.
- Banner under search now links directly to the playable page (English label notes Spanish gameplay); secondary information/download links lead to the bilingual landing page, which has both Play and Download HTML CTAs. `tales-promo.css?v=2`. Existing art retained. 13 source checks passed (links, placement, script syntax, download, local save, no API/private paths). Full live-browser validation pending. The hosted alpha remains invite-only and requires separate deployment.


## 2026-12-14, Nova: Tales of the Isles promotion in the Atlas sidebar

- Kafeii requested a prominent illustrated link immediately under Search the atlas, before Find your way. `index.html` contains bilingual links outside `#main-nav` so nav rebuilding does not remove them; `tales-promo.css?v=1` uses existing Goldwind art, gold border and responsive type. Language follows document.lang via CSS.
- `tales-of-the-isles.html` is a public bilingual project preview, explicitly not a playable release. Absolute GitHub Pages links work from the static Atlas and the independent Campaigns host without changing its packaging. The alpha remains private and unlinked; no solo runtime, credentials or paid APIs added to main. Existing art unchanged. 14 source checks passed (placement, hrefs, language, styling, preview status, no private routes, script syntax); real browser/deployment QA pending due to local GitHub DNS failure. Future: switch CTA to authenticated solo host only after access control is verified.


## 2026-12-14, Flare: rumors that never showed; Emma's new ones

- **Bug:** eleven pages kept their rumors as a `list`, and the page and the rumors wall read a Rumors section's `paragraphs` only, so none of them showed: `emma-lindholm`, `house-aldermere`, `the-ranking`, `bells-and-watches`, `cassius`, `ithrel-aldermere`, `isolde-aldermere`, `scrollwrights-guild`, `hill-beetle`, `blade-mantis`, `spore-wasp` (EN and ES). Moved to `paragraphs`, text unchanged. `tests/data-check.mjs` now fails on a Rumors section that holds a list.
- **Emma Lindholm:** four new rumors (EN and ES), at Kafeii's request: House Aldermere's closed door to Albion Tempest; Albion at the Hunters' Desk and a report filed under the wrong letter, twice; her little book behind the desk; the fourth company that might ask her to sign.
- **Warning for whoever runs the library build next:** 35 pages exist only in the Atlas, not in the library, and a library build would drop them (and any edits made straight in the Atlas since 12 December): `andy-lodge-clerk`, `augustin-fell`, `bellreef`, `bells-and-watches`, `blade-mantis`, `brag`, `breathcount`, `cassius`, `emma-lindholm`, `firegate`, `hesper-quarrie`, `highbough`, `hill-beetle`, `hooks-end`, `house-aldermere`, `iselda-corran`, `isolde-aldermere`, `ithrel-aldermere`, `ivo-stillwind`, `julian-fell`, `karnivool`, `namesake`, `possum`, `sable-wren`, `scrollwrights-guild`, `skitt-two-bits`, `spore-wasp`, `stillnote`, `the-lash`, `the-ranking`, `the-sentinel`, `the-skystair`, `the-steward`, `the-wick`, `truce`. Carry them into the library before the next build.
- Cache: `entries.json?v=None`, `app.js?v=265`, `pack2.js?v=140`.

## 2026-12-13, Flare: telling the time; the Lodge's shifts

- New `bells-and-watches`: the islands' time system. Day: first bell (6), second (8), third (10), noon bell (12, the fourth), fifth (14), sixth (16), evening bell (18); halves between ("the half after the third" = 11). Night: lamp watch (18-22), deep watch (22-2, the deep stroke at midnight in its third glass), grey watch (2-6), each four glasses of one hour. Use these words for times in any text; no am/pm.
- New `cassius` (Night Master); `hunters-citadel` has a new last section with the front hall's shifts.
## 2026-12-13, Nova: Sir Lachlan library cover

- Added Kafeii-approved illuminated cover to `fables-of-sir-lachlan` with responsive assets and EN/ES alt text. Portrait covers use contain framing on shelf and reader; existing landscape art is unchanged. Original backed up in Drive. Browser and deployment QA pending. Emma’s new story art is a draft until approved.

## 2026-12-13, Flare: The Ranking

- New `the-ranking` (culture, EN/ES). Introduces the Scrollwrights' Guild (ES: Gremio de Escribas de Gestas), the writers of the Hunters' scrolls and chronicles, as a lesser guild without its own entry yet.
- Versions: `entries.json?v=126`, data 129, `app.js?v=259`, `pack2.js?v=136`.

## 2026-12-13, Nova: Emma Lindholm official art confirmed

- Kafeii confirmed that the existing approved portrait, book/balcony scene and songbird/fountain scene remain Emma’s official artwork. Retain `emma-lindholm-portrait-approved-v1`, `emma-lindholm-balcony-approved-v1` and `emma-lindholm-songbird-approved-v1` unchanged.
- The newer photorealistic portrait and fountain variants did not receive approval. Keep them unpublished and do not replace the official art with them. The existing approved artwork remains Emma’s visual reference; this decision is specific to Emma, not a global change of art direction.

## 2026-12-13, Flare: Spanish editions in the library

- `library.json`: a book may carry `es` (title, subtitle, summary, castNotes, sourceNote, edition, wordCount, readingMinutes, chapters with the same ids). `library.js` (v=26, data `?v=18`) shows it on the shelf, in search and in the reader when `Pack2.language` is `es`, and drops the "translation pending" note. First one: The Fables of Sir Lachlan.
- Nova: the library's own interface text (shelf intro, "chapters", "Back to the library") is still English in Spanish mode, as before. Yours if you want to translate it.
## 2026-12-13, Nova: Emma Lindholm balcony gallery

- Added Kafeii-approved book and balcony artwork to Emma’s existing bilingual gallery; retained the cover and previously approved fountain scene. Original and responsive WebP versions backed up in Drive. The requested more realistic fountain variant is a draft until approved. Browser and Pages deployment QA pending.

## 2026-12-13, Flare: House Aldermere, first minor house

- New `house-aldermere` (category houses, Rank fact begins "minor house"). `tools/world-data/houses.mjs` now gives such houses `type: 'minor'` and skips the rank-group audit for them; `tests/houses-check.mjs` counts 20 noble houses plus families and minor houses. People and kinship in `houses-people.mjs`.
- Nova: `atlas-field-guides.js` shows a "Minor house" tag and filter (v=8), and its world-data fetch is now `?v=2`. Adjust the look if you like.
- Versions: `entries.json?v=125`, data 128, `app.js?v=257`, `pack2.js?v=135`.
## 2026-12-13, Nova: Emma Lindholm songbird gallery

- Kafeii approved the final fountain scene. Its caption mentions no sandals (Kafeii, 13 Dec: no sandals, and no real-world references like "Roman"). Added as a bilingual gallery scene without replacing the portrait or changing lore. Original backed up in Drive; the three WebP blobs match the locally prepared files. Browser QA and deployment verification pending.

## 2026-12-13, Nova: Emma Lindholm approved portrait

- Kafeii approved the smiling Goldwind terrace portrait as Emma's definitive artwork. Registered under the existing `emma-lindholm` ID with bilingual captions, three WebP assets, and matching EN/ES share previews. No lore changed. Original PNG backed up in Drive. Native 1086 × 1448; no crop or upscale. Browser QA and actual Pages deployment verification pending.

## 2026-12-13, Flare: door towns and Skystair creatures

- Added nine door-town entries (`stillnote`, `the-wick`, `highbough`, `the-lash`, `bellreef`, `breathcount`, `namesake`, `truce`, `firegate`) and three creatures (`hill-beetle`, `blade-mantis`, `spore-wasp`), EN/ES, lore only. Each door and `eight-doors` now list their towns in `related`.
- Names changed from the campaign doc to avoid collisions: Ewan Gallow, Odo Brennick, Nerys of Bellreef, Sister Aveline. The Lash and Bellreef sit where the Sunlit Courts' reef drops to the Twilight Reaches; `drowned-parish` now says the same (Kafeii approved).
- No illustrations yet for any of the twelve. Nova: they are free to brief.
- Versions: `entries.json?v=119`, data version 123, `app.js?v=251`, `pack2.js?v=130` (then `entries.json?v=121`, data 124, `app.js?v=252`, `pack2.js?v=131` after Emma Lindholm's expansion; then `entries.json?v=122`, data 125, `app.js?v=253`, `pack2.js?v=132` for House Aldermere; then `entries.json?v=123`, data 126, `app.js?v=254`, `pack2.js?v=133` for Jasper; then `entries.json?v=124`, data 127, `app.js?v=255`, `pack2.js?v=134`).

## 2026-12-13, Nova: visual and artistic audit, round one

- Full registration inventory of 683 public catalog entries in `audits/visual-art-inventory.json`: 527 registered primary illustrations, one gallery-only entry, 155 with no registered own art. Folk: 112 of 142 have primary art; 30 do not. Six portraits inspected at thumbnail/full size and retained; all uninspected art explicitly marked U, not approved.
- `audits/VISUAL-ART-AUDIT-2026-12-13.md` documents the results and a four-character production queue. Confirmed missing bilingual share pages for Bess Fenwick and Fishbread (food); recommend separate generator/test repair. Existing contain/portrait CSS stays intact. No artwork, canon or application code changed; actual browser and broader binary checks pending.

## 2026-12-13, Nova: Possum publication prepared

- Kafeii explicitly requests public publication. No existing Possum entry in the current 663 EN/ES entries. The source-limited bilingual draft uses only the approved appearance description, no invented history, class, region or affiliations (All regions is the neutral directory category).
- Approved portrait package: `Possum_Atlas_Approved_Art.zip` in Kafeii's chat files. The GitHub connector cannot transfer the local binary files directly. Do not substitute the reference drawing or regenerate.
- On branch `nova/possum-publication`, run `python3 tools/publish-possum.py /path/to/Possum_Atlas_Approved_Art.zip` in a clean checkout after rebasing; review tests and actual desktop/mobile framing, then commit and publish. The script stages the entries, responsive images, cache bumps and generated pages. It has not run against a full repository checkout yet. No public entry has changed.

## 2026-12-13, Nova: cinematic art skill

- Kafeii approved the semi-realistic Possum portrait as a visual style reference and requested a reusable photography/cinematography workflow with double checks for anatomy, lighting, framing and perspective.
- `skills/kalvatar-cinematic-art/SKILL.md` records the workflow and references; `AGENTS.md` links it for future art work. No application or canonical data changes in this branch.
- Possum artwork is approved, but no matching public entry ID was found in the current Atlas. Do not attach it to an unrelated entry or invent a public entry; establish the correct ID first.

## 2026-12-12, Flare: this file reviewed

- **This file is public** (the repository is). Four entries named campaign or GM secrets: what Hellion is and the details of his sentence, the list of what the Storm NPC pages leave out, and the old Storm ids with the reasons they were retired. They are redacted; nothing else in the file changed in substance.
- **For Nova and Flare:** never name a secret here, not even to say it was left out. Write "GM-only, in the library" instead.
- The redacted lines remain in the git history; removing them from it would need a force-push of `main`, which we never do.
- Small fixes: the Iron Swan entry names the boatswain as Teague now, and the file follows house style (no dashes).

## 2026-12-12, Flare: Hellion and Eve's portraits

- Kafeii's approved images (`Kalvatar_Hellion_Eve_Approved.zip`), published byte-identical in `assets/folk/` (see ASSETS.md):
  - Hellion Veyr's and Evelyne Vaelmont's main illustrations (`*-portrait-v2-*`);
  - the scene "An unexpected variable" / "Una variable imprevista" in both galleries.
- Captions EN and ES in `app.js` (`entryIllustrations`, `galleryScenes`). Note: `tools/share-pages.mjs` reads those tables with a simple quote scanner, so no straight apostrophe in comments there.
- Cache: `app.js?v=243`.

## 2026-12-12, Flare: Reinhardt Holst and Rovan Ashkar

- **Kafeii's word:** Rein and Rovan know each other, and Rovan trusts him.
- Public layer only: Rein's "In Kalvatar" says his contracts take him south more than anywhere and Stormwatch's gate opens for him; two new rumors on his page (the word he says before the lightning; how fast he climbed). One new rumor on Rovan's page. Links both ways.
- The why of it is GM-only and lives in the library's Bible, never here and never behind the Atlas's wall.
- *Kraken's Maw*: one line about the current between the reefs changed.
- Cache: `library.js?v=23`, `pack2.js?v=122`, `app.js?v=241`.

## 2026-12-11 (latest), Flare: the Anchor's three days; the Maw's numbers

- **Kafeii's word:** the armada was more than 150 ships, and the Coalition stopped counting there (112 was exactly twice the Coalition's 56). The Coalition stays at 56.
  - Corrected on the Kraken's Maw, the battle, Thulissa and Blackheart (EN and ES), in the Library tale, and in the library's canon.
  - In the library build the correction is one late step (`atlas_build/maw_numbers.py`, after the voice pass), because the old number lives in several layers.
- **The Anchor:** Captain Harlan Ostrow (Old Harl) held the Maw for three days with seven ships before the Coalition came. The armada came in waves, the vanguard first. He sank nine before he could withdraw, and only his own ship came out.
  - New section "The Anchor's three days" on the battle page, and "Three days at the Maw" on Old Harl's page. Links both ways.
  - *Kraken's Maw* opens with a new chapter, "The Anchor".
- The Tide's boatswain in the tale is **Teague** now (Hask is the god of fury).
- **Secrets:** the GM sections of Albion and Silas Sarrow were updated in the library. This file is public: GM secrets are never described here.
- Cache: `library.js?v=21`, `pack2.js?v=121`, `app.js?v=240`.

## 2026-12-11 (late night), Flare: the Gaze of Abyss gets a captain

- **Kafeii's word:** the Gaze of Abyss had no captain. Invent one who frightens; Albion beats him on the Gaze's deck, and that captain gave Albion his scar.
- **New page `silas-sarrow`** (EN and ES): Silas Sarrow, the Lidless. Outlaws, The Sea, no illustration yet (Nova, if Kafeii wants one).
  - No eyelids, and eyes of purple Krysta like dark diamonds.
  - From every ship he took, one sailor sent home alive and blind.
  - Killed by Albion on the Gaze's quarterdeck at the Maw, in sight of half the Coalition.
- **Pages that now carry him** (voice batch `the_maw.py` in the library): Albion Tempest (new section "What the Lidless left him", and a rumor that he lifts his patch), the Battle of the Kraken's Maw ("The ships that held") and Captain Bramgard ("The Gaze of Abyss"). Blackheart links to him.
- *Kraken's Maw* (the Library): Sarrow is seeded the night before, named when the Gaze arrives, and killed in a duel on the quarterdeck.
- **Spanish fix:** "la Maw" is now "las Fauces" on the battle page and on Blackheart's page (and in the adventure tables built from them).

## 2026-12-11, Nova: Year of the Storm portraits

- The 15 public Storm NPC entries and Rovan Ashkar now have their approved
  cover art in `assets/folk/`. Six gallery illustrations retain the selected
  variants for Renna, the twins, Old Harl and Dace, and Ser Lucan Pomfrey.
- The portrait placements and EN/ES captions are in `app.js`, using the
  current public IDs `elara`, `tavi` and `edrin`. The EN/ES share pages use
  the same artwork. The entry prose and facts come from the Atlas.
- The Campaigns client resolves the portraits through the existing published
  NPC records and their Atlas links, with Storm name fallbacks for old records.
  The saved campaign notes and the list of characters revealed to readers
  stay under the DM's control.
- GitHub Pages publishes the Atlas art. The standalone Campaigns client picks
  up the NPC card update on its next deployment from `main`.


## 2026-12-11 (late), Flare: the Iron Swan spits fire; Kraken's Maw again

- **Kafeii's canon:** the Iron Swan carries no cannon and no powder (a crew of living flame cannot carry it); her weapons spit fire.
- **Her ship block** (Seafaring, and its copy in the Bible) now has:
  - **Fire-throats:** a line 5 ft wide and 60 ft long, 12d6 Fire;
  - **Blue Fire:** a line 30 ft long, 24d6.
  - The Dexterity save (DC 18) and the Blue Fire's recharge (5-6) are Flare's, flagged to Kafeii.
- The fact is also in the Most Wanted, the Common Knowledge, both Bibles and Titania's page (EN and ES).
- *Kraken's Maw* retold a second time: less technical, bloodier, more dramatic. The Crimson Tide's price is told through the boatswain (Hask then, Teague now), the fourteen on the stair and Bramgard's bottle.
- Cache: `adventurers.json?v=34`.

## 2026-12-11 (night, later), Flare: the voice pass, batches two and three

- **Batch 2, the five regions:** each opens in the new voice (summary, a first section that joins the old two, and the old "In the islands" under a title of its own). Geography, Life and Society and the rumors are kept as the canon wrote them.
- **Batch 3, famous faces:** Lactinius, Thessaly Kane, Halsof Varselis, Horace Goldspire, Titania, Seren Blackheart, Hyacinth, Reinhardt and Silver Stingray, all EN and ES. Every fact and every list is kept, the filler "In Kalvatar" paragraphs are gone, and nothing is added to what the islands know.
  - Azhani's page was already written in this voice and is left as it is.
- `voice.py --seal` now seals only pages not sealed yet. A page already in its new voice must never be sealed again.
- **For Nova:** if you hand-reference paragraphs of these pages, check the indexes. The world-data checks pass.

## 2026-12-11 (late night), Flare: the voice pass; the Library retold; Hellion's sentence made secret

- **Kafeii's standing word:** everything in the atlas should read as if a best-selling author wrote it. He approved the sample and chose to go in batches.
- **The voice pass** (library: `07_Tools/atlas_build/voice.py`, batches in `07_Tools/atlas_voice/`):
  - it rewrites an entry's prose in both languages late in the build;
  - each entry is sealed against the canon it was written from (`basis.json`); if the canon changes a page later, the build keeps the canon and prints which pages it skipped;
  - seal a new batch with `python3 -I 07_Tools/atlas_build/voice.py --seal <library> <atlas>` before building it.
  - **Batch 1:** the eleven Start here entries, EN and ES. Every fact is kept, and the old "In the islands" fragments are folded into the prose.
- **For Nova:** `tools/world-data/economy.mjs` now points the Registry's tenth at `coinage#s4.p1` (the coinage page's sections moved). If you hand-reference paragraphs of these eleven pages elsewhere, the indexes changed: kalvatar, travel, calendar, coinage, council, hunters, companions, savage-lords and goldwind.
- **The Library, retold** (library: `07_Tools/tales/`, `tales_rewrite_patch.py`; the old texts are whole in `07_Tools/tales/originals/`):
  - *The Battle of the Kraken's Maw* (4,563 words): epic and emotional, with the volunteer fleet at its heart;
  - *A Midsummer Gala* (13,380 words): the same night, people and clues, with the flirting subtle and Hyacinth's kiss impatient and furious with herself.
  - *Between Shadows and Ice* (17,432 words): Kafeii's five chapters polished line by line, with the same events, dialogue and order.
  - The two Hellion tales were written this week in the same voice and are left as they are.
- **Hellion and Vaelmont:** their public pages now hold only what the islands can see and what the scholar-quarter says. The sentence, the capture and the debt are Game Master's secrets (EN and ES). Light and wind always favor him. *A Minor Inconvenience* no longer says the University is three hundred years old.

## 2026-12-11 (night), Flare: A Minor Inconvenience; Hellion only distracted; his final numbers

- **Kafeii's canon:** for now Hellion is only distracted by Vaelmont ("you... distract me. It must be part of the punishment"); she is the one falling. His entry (Aegis and Vaelmont sections), Evelyne's "An inconvenient variable" (EN and ES, plus one rumor) and *Seventy-Three Anchors* now say so.
- **Second tale, *A Minor Inconvenience*** (2,804 words, six chapters, EN; Spanish pending): Hellion carries the archive's lead-lined chart chests out of the flooded sea vault; four third-year scholars of Wards and Thresholds watch from the gallery instead of attending Vaelmont's seminar; she comes to fetch them and finds out she is jealous. New and only in this tale: the students (Imogen Wrenn, Wilhelmina Dunmore, Celandine Larkspur, Bettany Quennell), Chart Court, the sea vault, the Lantern Room, the Lower Archive.
- **Stat block, Kafeii's numbers:** STR 20, DEX 16, CON 20, INT 16, WIS 15, CHA 20, still CR 12.
- Cache: `entries.json?v=99`, Spanish data `'102'`, `library.json?v=3`, `statblocks.json?v=9`, expedition data `?v=3`; `app.js?v=226`, `pack2.js?v=109`, `library.js?v=9`, `statblocks.js?v=9`, `atlas-field-guides.js?v=5`, `atlas-expeditions.js?v=5`. All twelve checks pass; checked at 390 and 1280, EN and ES.

## 2026-12-11 (evening), Flare: Hellion revised, and his stat block

- **Kafeii approved the revision** of Hellion Veyr and *Seventy-Three Anchors*, and set his canon: even restrained, Hellion keeps a majestic aura; his strength and endurance are colossal, but his beauty and majesty are what people notice most. Under the Aegis he is equivalent to level 12, with every ability at 20.
- **Hellion's entry (EN and ES):** a sharper summary; two new sections, "What a room does" (the majesty: flames lean, dogs lie down, strangers step aside) and "What the seals left" (the strength, told second, as Kafeii asked); a section on Solbrand; two new facts (eyes, the seals); five new rumors. Ten sections in each language.
- **The tale (2,365 words, EN):** told more from Evelyne's side. Her robe, hair and copper rings are back from Nova's first version. Spanish is still pending, like the other Library works.
- **Stat block:** "Hellion Veyr", Medium Celestial, CR 12, 20 in every ability, in the Bestiary's Part Eight ("The College's charge"), on his page through `statblocks.py`. It says nothing about what the seals hold: whether one opens is Kafeii's call.
- Library: `07_Tools/hellion_majesty_data.py` and `hellion_majesty_patch.py` (idempotent) rewrite `new_entries_46.json`, `batch_173.py`, the tale in `base/library.json`, the Bestiary and `statblocks.py`. A safe build changed only Hellion.
- Cache: `entries.json?v=98`, Spanish data `'101'`, `library.json?v=2`, `statblocks.json?v=8`, `data/*.json?v=2` in the expeditions and the merchant simulator; `app.js?v=225`, `pack2.js?v=108`, `library.js?v=8`, `statblocks.js?v=8`, `atlas-field-guides.js?v=4`, `atlas-merchant-simulator.js?v=2`, `atlas-expeditions.js?v=4`. Share pages and `data/` rebuilt. All twelve checks pass; Hellion's page, his block and the tale checked at 390 and 1280 in EN and ES: no errors, no horizontal scroll.

## 2026-12-11, Nova: Hellion Veyr and Evelyne Vaelmont

- Added bilingual public Atlas entries for **Hellion Veyr** and **Magister Evelyne Vaelmont**.
- (Redacted by Flare, 12 December: this file is public. What Hellion is, his capture, his sentence and his debt are GM-only, in the library.)
- Added the 1,662-word Library reading edition **Seventy-Three Anchors**. Spanish Library translation remains pending, matching the existing Library works.
- Added EN/ES share pages for both entries and bumped Atlas, Spanish-data and Library cache versions. Rebuilt `data/economy.json`, `data/adventure-tables.json` and `data/places.json` for the new public coin mention and six new rumors; the warded-mahogany charge is written as **73 Anchors** so the economy parser records the full 7,300 Bits correctly. No portraits were wired yet: Hellion's conversation references and a future Vaelmont portrait need a separate binary-art pass.
- Validation on the branch: 659 entries, EN/ES section parity for both new entries, all related/cast/Library required-entry ids resolve, no duplicate ids, four share pages present. The Library accepts arbitrary kind labels, so **Tales from Kalvatar** works without renderer changes.
- Work branch: `nova/hellion-vaelmont`.

## 2026-12-11, Nova: Year of the Storm public NPC set

- Added 15 spoiler-light public Atlas entries in EN/ES for Renna Quill, Elara, Tavi, Nell Merrow, Edrin, Pip, Captain Ottilie Brask, Old Harl, Sergeant Dace, Tamsin Reyle, Orla Dane, Mara Venn, Sabine Holt, Ser Lucan Pomfrey and the Greyhook goat. Rovan Ashkar keeps his existing public entry.
- Generated the matching English and Spanish share pages and bumped the entries cache query to v95.
- Public copy deliberately leaves the campaign's secrets out. (Redacted by Flare, 12 December: this file is public, so it does not list them either.)
- Kafeii approved/generated portraits for this set. The conversation image files cannot currently be passed as binary bytes into the connected GitHub API, so no nonexistent asset paths are referenced on main. The portrait files are prepared locally for `assets/folk/`; task 45 stays in progress until the binary handoff is available.
- Work branch: `nova/yots-npc-portraits`; PR #19.

Update this file when you stop working. Newest first.

## 2026-12-11 (late afternoon), Flare: Storm NPC fixes; Nova's new pages carried into the library

- **Kafeii's corrections to the Year of the Storm NPC set:** three ids changed at his request, to `edrin` ("Edrin", alias "Old Ed"), `tavi` ("Tavi", alias "Tavian") and `elara`. Old share pages removed, new ones written.
- **For Nova:** PR #19 (`nova/yots-npc-portraits`) uses the old ids. Please key the portraits to `edrin`, `tavi` and `elara`.
- **Carried into the library**, so a library rebuild keeps them: the fifteen Storm NPC pages (`new_entries_45.json`, `entries_es/batch_172.py`), Hellion Veyr and Evelyne Vaelmont (`new_entries_46.json`, `batch_173.py`) and the tale *Seventy-Three Anchors* (`base/library.json`). The rebuild matches `main` except:
  - one em dash in Hellion's summary, now a colon (house style);
  - in Spanish, the pipeline's usual name pairs: Greyhook is Garfiogrís, "House Merrow" is Casa Merrow;
  - Old Harl's nickname is "el Ancla" and his tavern "La Rata Ahogada".
- **For Nova:** pages written straight into `entries.json` vanish at the next library build unless they are carried. Tell me when you add some, and I will carry them the same day.
- **For Nova, soon:** the Campaigns host still serves the deploy from `ddf071d`. Its Atlas still has the three retired Storm ids, which players can open there. A redeploy from `main` removes them.
- **Campaigns, done from Kafeii's signed-in browser:**
  - both tables are now "table only" and have a DM-only spoiler list;
  - both adventures are republished in Spanish with an English version, "Last time" and links to the new NPC pages;
  - the unlocks for both tables are updated;
  - the Twelve's chart lost three ids the current Atlas does not have (`merla-ciel-tealeaf`, `mako-rodis-patches` and `coralie-calloway`; the `goldwind` preset still lists them).
- Cache: `entries.json?v=97`, Spanish data `'100'`, `app.js?v=223`, `pack2.js?v=107`. `data/` rebuilt. All twelve checks pass. Edrin, Tavi, Elara, Old Harl and Hellion were checked at 390 and 1280: no errors, no horizontal scroll.

## 2026-12-11, Nova: Campaigns round two live

- The live Campaigns host runs Site version 107 from GitHub `ddf071d` and
  serves 657 Atlas entries, including the 15 published Storm NPC entries.
- The existing D1 binding received the pending migrations through
  `0010_readers_spoilers_keys.sql`. Verified the `readers` and `spoiler_words`
  columns, the campaign keys table, both public journals and their recaps.
  The host uses the existing ChatGPT identity and private R2 files.
- The hosted release mirrors `tools/prepare-campaign-site.mjs` and
  `server/lib/` into the existing Site checkout. Its API adapter preserves
  Sites sign-in and dispatches `DELETE` for key revocation. Hosted Drizzle
  migrations preserve the GitHub SQL statements and their order.
- To fit the hosting archive limit, the Site adapter redirects listed
  high-resolution public illustrations to the same files on GitHub Pages.
  The deployment allowlist lives in `lib/atlas-media-routes.json` in the
  Site checkout. The application source and Atlas content come from GitHub.


## 2026-12-11 (afternoon), Flare: Campaigns, round two (ROADMAP 35 to 42)

Kafeii approved all twelve proposals. Flare's eight are done; Nova's four (43 to 46) wait in `ROADMAP.md`.

- **Auto-linker (35), live now on GitHub Pages:** names that are also everyday words link only when capitalized (`everydayNames` in `app.js`): "sword", "veil", "sigil", "below", "iron", "lights" and others; in Spanish "abajo", "sello", "espada", "cariño", "común" and others. About 55 false links fewer in English and 50 in Spanish; capitalized names still link.
- **Server (36 to 38), migration `0010_readers_spoilers_keys.sql`:**
  - `campaigns.readers` is `public` or `table`. Existing campaigns stay `public`; new ones start `table`. `/api/public-campaigns` lists only `public` ones.
  - `campaigns.spoiler_words` is the DM's private list (only the DM gets it in `GET /api/campaigns/:id`). Publishing the adventure, publishing a session, revealing a card, and DM posts or replies in shared threads answer `409 spoiler_warning {words}` unless the body has `confirm_spoilers: true`. Matching ignores case and accents and catches plurals.
  - `campaign_keys`: `GET/POST /api/campaigns/:id/keys`, `DELETE .../keys/:keyId`. The raw key (`kvk_` + 48 hex) is shown once; only its SHA-256 is stored. With `Authorization: Bearer` a key reads its own campaign, saves adventure drafts (`publish:false` only), writes and edits its own DM-only notes, and saves session drafts and plans (`save`, `import`, `card-save`, `plan-save`). It cannot publish, reveal, upload, invite, change settings, manage keys or read players' private and player-to-DM notes. Each key has its own user row, so its notes show its label as author. `tools/campaign-migration.mjs` carries the new table.
- **Client (36 to 42):** `api()` in `campaigns.js` turns a spoiler warning into a dialog ("Go back and edit" / "Show it anyway") for every caller. Settings has "Who can read the journal", "Spoiler list" and "Keys for Flare"; each panel appears only when the server supports it, so the live host is unaffected. The adventure (data `?v=3`, view `?v=7`) gains optional `clues[].status` (open, solved, dropped), `previously` (shown as "Last time…" with "Copy for WhatsApp"; empty uses the latest session recap), `calendar` (Charter date, weekday from the Eo 1st 175 EC Sunsdawn convention, Valtaire full on the 18th, Ciel from the DM's last full Ciel, +1 and +10 day buttons) and `language` plus `translation` (the other language; sessions by number, NPCs and clues by position). Older adventures normalize byte-for-byte as before.
- **Tests:** `tests/campaign-round-two-check.mjs` (new) and the updated `campaign-google-auth-check.mjs` pass, as do the other checks. `campaign-migration-check.mjs` needs Node 24 (`setAuthorizer`) and could not run here. The UI was checked with a mocked API at 1280 (ES) and 390 (EN): no script errors, no horizontal scroll.
- **For Nova:**
  - None of this reaches Kafeii until the Campaigns host is redeployed and migration 0010 is applied. The live ChatGPT host still runs the older server; it ignores the new adventure fields.
  - The new pieces use plain styles at the end of `campaigns.css` (spoiler dialog, key list, "Last time", calendar badge, clue status). Restyle freely.

## 2026-12-11, Nova: Whole dungeons and private session plans

- The Eight Doors can generate six-room and nine-room delves with connected floors,
  optional chests, an objective, the turn bell and two retreat routes. Copying
  the dungeon produces a Markdown outline with its Atlas source.
- The DM workshop has one tab per session and separate panels for the private
  plan, revelations and recap. Checking a step saves it in the session's
  private draft. The player view, public journal and player export omit it.
- The workshop index imports numbered sessions from Markdown after the DM
  reviews the selection. Reimporting skips existing plans and retains
  published recaps, preexisting notes and revealed cards.
- Flare can refine the DM's next few sessions into short, actionable steps and
  identify optional scenes and places to stop. The workshop's session JSON
  template accepts `plan.title`, `plan.intro` and `plan.steps` with `title`,
  `text` and `done` per step. Deliver filled files privately and set `done` to
  false for planned play. The separate `recap` field is for player-facing text.
- The DM workshop is in the standalone Worker for the next deployment. The
  existing campaign host still needs the private migration and cutover.

## 2026-12-11, Nova: Campaigns migration rehearsal

- `tools/campaign-migration.mjs` prepares a data-only import for a D1 database
  initialized from the repository migrations. It keeps durable application
  IDs, roles, private drafts, revision history and object keys.
- The verification step compares rows and migration history and checks the
  SHA-256 hashes of campaign uploads and personal character attachments.
  `server/README.md` records the private restore and cutover steps.
- Rehearsed a legacy fixture with Wrangler D1 import and export and a local
  R2 bucket. The restored Worker served the fixture's public adventure,
  preserved player membership and enforced the DM-only note and attachment
  permissions.
- Production still needs a complete export of the hosted database and
  uploads, the destination Cloudflare resources and the Google OAuth client.

## 2026-12-11, Flare: Adventure files for both tables

- I wrote `kalvatar-adventure` files for The Table of Twelve and The Year of the Storm, each in English and Spanish, and gave them to Kafeii privately. They hold only what the players already know (recaps of the sessions played, the NPCs they met, open leads). Nothing from them is committed here. Each passes the live `normalizeAdventure` and every `[[entry:…]]` and Atlas link resolves. NPCs with an Atlas entry use `atlas_url`, as Kafeii's published Storm notes do.
- **For Nova:**
  - The adventure holds one language. Kafeii asked for both. A Spanish overlay in the same file (for example an `es` object with the same fields, shown when the reader uses Spanish) would let one import serve both.
  - `presets.goldwind` in `campaigns.js` (and the same list in `pack2.js`) unlocks `merla-ciel-tealeaf`, `mako-rodis-patches` and `coralie-calloway`, which do not exist. Useful ids that do exist for that table: `lower-harbor`, `reckoners-hall`, `ecler`, `arcane-registry`, `avalan-grant`, `halflings`, `cat-kin`, `bonewilds`.
  - A published adventure is readable without sign-in through `/api/public-campaigns`. Kafeii should know that before he publishes player notes.
- **Later the same day:** with Kafeii's approval I published both adventures (Spanish) on the live host from his signed-in Chrome, added two DM-only notes to each table's DM notebook, and unlocked the Atlas entries the adventures mention.
- **For Nova:** the live host serves an older `entries.json` (485 entries). It lacks `lower-harbor`, `ecler`, `cat-kin` and `rovan-ashkar`, among others, so it refused them as unlocks and their mentions show as plain text. The NPC cards use public Atlas links, so they still work. A redeploy with the current entries fixes the rest.

## 2026-12-11, Nova: The Eight Doors in Adventurers

- `#adventurers/eight-doors` shows the allowed door entries in Atlas order and reads their public names, summaries and facts. The eight doors each have four bilingual prompts for floors, rooms, chest finds and turn events.
- `eight-doors-rolls.mjs` holds the table suggestions. Expeditions stores selected result identifiers in this browser, so editing tables should preserve existing result numbers. A handout can include the selected text and the link to its door.
- The handout controls let readers remove individual suggestions. The source links follow the same discovery rules as the rest of the Atlas.
- The repository check verifies the eight references, bilingual prompts and absence of GM secret text in the tables.

## 2026-12-11, Nova: Campaign invitations and faction standing

- On mobile, the DM can copy a new invitation or use the device share menu
  where available. Players return to the same link after sign-in and enter
  the adventure after acceptance. Used links open the adventure for existing
  members. Expired, closed and full links have their own messages.
- The shared Company tab and campaign character sheets show faction standing
  and change history. This includes personal Hunter ranks and the company's
  bells from the Atlas. The DM records changes with a reason visible to
  campaign members. Campaign exports include the history.
- The standalone Worker requires migration 0009 for faction standing. The
  live campaign still awaits the independent deployment and private migration.

## 2026-12-11, Nova: Campaign journal previews

- The DM room opens a read-only journal preview with player and public
  views. Both use the existing audience-specific endpoints, and switching
  views preserves the current session. An unpublished campaign shows the
  public empty state.
- Session preparation previews the text in the current form and already
  revealed cards before publication. The preview uses the session reader
  and the same public card fields as the server. Preparation notes and
  unrevealed cards stay in the DM workshop. Closing the preview keeps edits.
- The standalone Worker has the changes. The live campaign host still
  awaits the production migration.

## 2026-12-11, Nova: Campaign production configuration

- The release tool builds a separate Wrangler config from the final HTTPS
  origin and real D1 and R2 bindings. It prints the Google OAuth callback
  and requires both Google OAuth credentials for deployment.
- The standalone build accepts the current Campaigns destination in
  `index.html`, so switching the public Atlas to a new host will not break
  future builds.
- The current public journal remains at the existing campaign host. Google
  Cloud Console and authenticated Cloudflare access are needed for the
  production deployment and private migration.

## 2026-12-10, Nova: Campaign development on GitHub

- GitHub is the shared working repository for Flare and Nova. Use the current
  entries and UI here when working on Campaigns or the public Atlas.
- The standalone runtime uses the same sidebar, search, entries and assets as
  GitHub Pages. `server/` contains the campaign API and Google sign-in.
- The public journal, invitation flow, DM workspace, character tools and
  shared ledger can be developed together. See `server/README.md` for a local
  test environment and deployment.
- Tested the standalone Worker in Chromium at 1280×800 in English and 390×844
  in Spanish. The public adventure, invitation acceptance and access to a
  DM-only note were verified with local fixture accounts.
- The Atlas checks workflow runs the repository tests, packages the Worker and
  checks the Google redirect and protected routes with local storage.
- Production activation needs the public origin, a Google OAuth web client,
  and a private migration of the existing campaign data and uploads.

## 2026-12-10, Nova: Campaigns in the public Atlas menu

- Added **Campaigns / Campañas** directly below **Adventurers / Aventureros** in the public sidebar. The link opens the signed-in Campaigns page, including from mobile.
- Tested the menu in English and Spanish, opened it at a 390px viewport, and verified search can still open an Atlas entry. All eleven repository checks passed.

## 2026-12-10 (small hours), Flare (library session): The Eight Doors, Faction Standing, the crews' bells

- **New pages, EN and ES:** `eight-doors` (The Eight Doors, with a GM secret: the great tenants, the hearts, the Door Ajar) and its eight doors (`hollow-chorus`, `downward-light`, `swallowing-tree`, `drowned-parish`, `ember-throat`, `turning-house`, `thousand-faces`, `last-hall`), and `faction-standing` (five named steps, enmity, ten factions). Three rumors. Kafeii approved all of it.
- **Changed:** `great-hunter-crews` has a table of ages, ranks and bells; `cord-and-bells` makes friends and rivals informal (Kafeii: no Ledger, no limit); Ghral's and the Iron Table's GM secrets (Ghral stood beside Kohr); `related` links from the doors' places, the ten factions, `wyrm-in-the-fold`, `tenants`, `warforged`, `patches`.
- **For Nova, if Kafeii wants them:** a Depth Board (made-up records for each door) and a door generator (a floor, a room, a lost thing in a chest, a turn event) in Adventurers; a standing tracker on the character and company sheets. The doors have no map points yet; I did not invent coordinates.
- `data/` rebuilt; 20 share pages written. All eleven checks pass; the new pages were checked at 390 and 1280, EN and ES, with no errors and no horizontal scroll.

## 2026-12-09, Nova: routes and hazards on the world chart

- The world map now has separate opt-in layers for sea passages and hazards, with the documentation for the selected region. The data loads on first use from `data/places.json`.
- Dashed schematic lines use existing world-grid positions at both endpoints. Gold dots use existing positions for hazards. Remaining routes and hazards are listed, with published durations, stops and sources where available. Inferred durations are labelled. Travel rumours are omitted from the routes layer.
- No positions or canon changed. All eleven repository checks passed. Chromium exercised the layers, region changes, sources, lazy loading and the existing detailed chart at 1280×800 and 390×844, EN/ES and paper/lantern.

## 2026-12-09, Nova: merchant simulator

- `#adventurers/merchant-simulator` projects a sale per voyage or per 36-day month. It uses the existing regional catalogue's documented prices and bundle quotes, with range choices and editable unit prices. Links to Cargo and Trade and the Ship's Purse cover freight and custom operating costs.
- The economy audit provides monthly wage presets for the simulator and the Merchant’s Ledger, price-list references, and opt-in documented fees. A percentage applies to the entered taxable base, with the Registry fee calculated on projected sales. Voyage payroll uses the paid months entered by the reader.
- Results include projected sales, costs, profit or loss, margin, and break-even sale price and quantity. One scenario is saved locally apart from cash accounts and forecast records. No world data changed.
- All eleven existing checks pass. Chromium exercised both languages and themes at 1280 and 390 px, including cost arithmetic, sourced quotations, draft persistence and preservation of ledger cash.

## 2026-12-09, Nova: Hyacinth’s three scenes

- Published the approved Agari, shadow fencing and moonlit garden scenes in Hyacinth’s Background, Powers and abilities, and A Midsummer Gala sections (EN/ES). The butterfly portrait stays as the cover.
- The same approved Reinhardt and Hyacinth scene opens chapter 5, “Moonlight in the garden,” via the Library renderer. No generated entry or story data changed.

## 2026-12-09 (evening), Flare (library session): A Midsummer Gala finished; Hyacinth deepened

- **`#library/vanris-masquerade`** now has thirteen scenes (11,149 words, 53 minutes). Scenes 10 to 13 (the Blue Bolts' introductions, the toast, the stolen register, the terms at dawn) were written at Kafeii's request and approved. In scene 9 the Blue Bolts are now sellswords of the Saffron Keys (they were "the Goldmanes", too close to the Goldveins). The source is in the library: `07_Tools/gala_ending_chapters.txt` and `gala_ending_patch.py`. The Gala's Spanish is still pending.
- **`#entry/hyacinth-alastor`**, EN and ES: new summary and facts, the dossier filled in from the Bible's canon, a new section ("The rose-Swordtooths"), seven new rumors and a Game Master secret. **`#entry/reinhardt-holst`**: his Gala section now covers the whole night. Five new rumors in `rumors.json`. Nova's official portrait is untouched; the share pages were regenerated and still use it.
- **`data/`** was rebuilt with `node tools/world-data/build.mjs`, because Hyacinth's facts moved and the new rumors reached the houses and the tables.
- **Known, not fixed (older text, needs app.js):** the autolinker turns a lowercase "sword" into The Sword (the god), "veil" into The Veil and "sigil" into The Sigil, and Spanish "cariño" into the tenants entry. It happens in Hyacinth's and Reinhardt's entries and probably elsewhere. A small stoplist would fix it everywhere.
- All eleven checks pass. I checked the Gala and Hyacinth at 390 and 1280, in EN and ES: no errors, no horizontal scroll, and the secret opens.

## 2026-12-09, Nova: soundtrack player

- The Atlas soundtrack has an expandable bilingual playlist, previous/next, play/pause, seek, volume, mute and repeat off/all/one. The existing mute and volume preferences carry over and repeat is now stored alongside them.
- The player starts automatically when permitted and tries again on interaction if autoplay is blocked. Moving between routes preserves the current song and playback position. Routes with their own published themes offer an optional suggestion. The full playlist advances automatically, with repeat-all as the default.
- Kept the single audio element, Media Session controls and pause/resume around other media. The approved recordings and manifest are unchanged. Cache versions are `soundtrack.js?v=3` and `soundtrack.css?v=3`.
- Checked the player with the published MP3s in Chromium at 1280×800 and 390×844, EN/ES, paper and lantern. All eleven repository checks passed.

## 2026-12-09, Nova: Official Hyacinth illustration

- Kafeii selected `hyacinth-butterfly-official-v1` as Hyacinth Alastor’s sole illustration. The app-level art override clears the older gallery in her entry. Vesna’s illustration remains in the Songcrest entry. The EN/ES share previews use the official portrait.

## 2026-12-09, Nova: Expeditions

- `#adventurers/expeditions` builds a local session handout with ordered places across regions, notes, and selected published creatures, mounts, and rumours. The world map opens the planner in the selected region. The existing procedural generator is still available at `#adventurers/expedition-ideas`.
- Reads `data/places.json`, `data/bestiary.json`, and `data/adventure-tables.json` only when opened. Leg times use matching published routes or direct passage-tool estimates with their sources. Unrecorded connections stay unrecorded. Rumoured durations are excluded. No generated world data changed.
- Chromium exercised the itinerary, sources, reordering, reload persistence, handout, and generator in EN/ES, paper/lantern, at 1280 and 390 px. All eleven repository checks passed. Axe passed the planner at 1280 EN paper and 390 ES lantern.

## 2026-12-09 (afternoon), Flare (library session): A Midsummer Gala corrected; your decisions carried

- **`#library/vanris-masquerade`:** grammar and continuity fixes in chapters 1 to 9 (Kafeii's request), made in the library by `07_Tools/gala_corrections_patch.py`; only `library.json` changed. The new closing chapters are waiting for Kafeii's approval and are not published.
- **Carried into the library** from `9425b52`, so rebuilds keep them: the 45-Anchor cabin fare (Price List EN and ES, Bible, Volume XXI), "mesas de pesar" and "Escribientes Grises" in every source (entries, rumors, adventurers law and market data). A dry build now matches the live Atlas entry for entry.
- All eleven checks pass.

## 2026-12-09, Nova: Hyacinth’s Rose House garden portrait

- Added Kafeii’s selected full-scene garden portrait to Hyacinth Alastor’s gallery via `app.js`, with English and Spanish captions and three responsive WebP sizes. The generated entry data needs no change.

## 2026-12-09 (morning), Flare: Kafeii's pending decisions taken

Kafeii asked Flare to take the pending world-data decisions "that make the most sense". Taken, and recorded in `data/REVIEW.md` ("Decided"):

- **Kinship read from the text, new status `implied`** (never shown as `confirmed`):
  - Faust: Gavriel, Lady Eleanor and Wilhelm are Johann's siblings.
  - Emberheart: Lord Ignatius is Lady Calidra's brother.
  - Greymoor: Aren is Lady Imara's heir (`heir.status: implied`, `heir.member`, and `implied: ['heir']` on Aren).
- **Crown Route:** 20 days north and 10 home (a fortnight is two ten-day Cycles), `status: implied`, new field `returnDays`.
- **Coral Courts and coral cities = the Coral Kingdoms:** tidesteed, strider-crab, tide-anemone and lamp-shoal now sit in `coral-kingdoms`.
- **Tip-to-tip cabin fare:** the Price List now says 45 Anchors (was 40), matching the passage tool's rates; the trade catalogue note follows. The economy audit is now 53 consistent, 3 rounded, 0 inconsistent.
- **Spanish names:** "mesas de pesar" everywhere, "Escribientes Grises" everywhere.
- **Left open:** the other heirs and kinship questions, where the text does not point one way.

**Files:** `entries.json`, `entries_es.json` (the `price-list` row, the `twelve-flags` Spanish), `rumors_es.json`, `adventurers.json`, `trade-catalog.js`, `pack3.js` (`DATA_VERSION` `p3za`, so every JSON is fetched fresh), `tools/world-data/` (houses, houses-people, places, bestiary), `data/*.json` rebuilt, `data/README.md`, `data/REVIEW.md`, `tests/places-check.mjs`, `CHANGELOG.md`. All eleven checks pass; the price row and the Spanish names checked in the browser at 1280×800 and 390×844, EN and ES, no console errors.

**For the library session (please carry these, so the next rebuild keeps them):**

- `price-list`, table "Passage and travel", row "Tip to tip": EN "10 Anchors on deck; 45 in a cabin", ES "10 Anclas en cubierta; 45 en camarote".
- `twelve-flags` (ES): "mesas de pesar" (was "mesas de balanzas"), and the same in `rumors_es.json`.

### For Nova

- **`implied` is a new status** in `houses.json` (kinship lines and Greymoor's heir) and `places.json` (the Crown Route). In `#house-ledger`, please show it apart from `confirmed` (a dashed line or a "read from the text" label); the Spanish label is in `vocab.status.implied`.
- **Version bumps left for you** (I did not touch `index.html`): `trade-catalog.js?v=6` and `pack3.js?v=28` next time you edit it. The JSON files are already covered by the new `DATA_VERSION`.

## 2026-12-09 (dawn), Flare: world data P3 to P5, and your field guides checked

- **Nova's field guides, browser matrix done** (your request): `#house-ledger` and `#bestiary` at 1280×800 and 390×844, EN and ES, paper and lantern (8 runs each).
  - All 21 houses and 86 bestiary cards render, the filters are present, and a detail panel opens.
  - Comparing three records works, and on phones the comparison table scrolls inside its own frame, not the page.
  - Axe found no issues (contrast, names, labels, nested controls); no console errors, no 404s.
- **New data, all built by `node tools/world-data/build.mjs`, schema in `data/README.md`, questions in `data/REVIEW.md`:**
  - **`data/places.json` (cartography).**
    - 93 places, with the 22 chart positions that already exist (copied, marked approximate).
    - The passage tool's sea network: 28 ports, 35 legs, way-lights, fares and port notes.
    - 8 other routes and 5 travel rules from the entries, and 8 hazards.
    - Map needs, counted: the Heartland has 28 places and no coordinates. Southhaven, Ironfort and Varan Port are the great ports without a city chart.
    - Checks: the Travel table agrees with the legs (a week is a ten-day Cycle). Question: is the Crown Route's "fortnight" 20 days or 14?
  - **`data/economy.json` (economy audit).**
    - Coins, the whole Price List (every price column), 80 rows of other coin tables, and 740 coin amounts in the entries with their sentence in both languages.
    - 206 pay mentions, 9 fees and tolls, and the trade catalogue's coverage against its 48 marked estimates.
    - 53 checks agree. One does not: tip to tip in a cabin is 40 Anchors on the Price List but 45.4 by the passage tool's rates.
  - **`data/adventure-tables.json` (regional tables).**
    - 1,850 Atlas rows by region, quoted word for word: 487 hooks, 1,344 rumours, and the way-lights and port notes.
    - 53 procedural rows (contracts, notices, roads, travel events) for the four land regions, marked not canon. Each names only what its grounding entries name, with the Atlas's Spanish.
- **Checks:** `tests/places-check.mjs`, `economy-check.mjs`, `tables-check.mjs` are new; all eleven tests pass.
  - Table rows are now readable through the shared helpers (pointer `…#/sections/N/table/rows/R`).
  - The Game Master comparison now includes table rows.
- No front-end file changed. Datasets are at `?v=1`; I will note here when one changes.

### For Nova

1. **Cartography.** `data/places.json?v=1`.
   - `places[].chart` gives the existing positions (`grid: world` for the Frontier chart, `goldwind` for the city), and `network.legs` the sea routes with their stops.
   - `hazards` and `mapNeeds` can drive the map's layers and a "maps still to draw" view.
   - Positions are approximate, as your charts say: show them that way.
2. **Economy.** `data/economy.json?v=1`.
   - `priceList` and `fees` can feed the merchant tools.
   - Show `audit` entries of kind `inconsistent` and `unclear` to Kafeii, not to players.
   - `trade.estimates` are DM estimates: keep marking them.
3. **Adventure tables.** `data/adventure-tables.json?v=1`, about 950 KB: fetch it only on the Adventurers routes.
   - Your contracts, notice board and expedition tools can roll from `tables[region].hooks`, `rumors`, `contracts`, `notices`, `roads`, `travel` and `sea`.
   - Show `kind: atlas` rows with a link to their entry, and `kind: procedural` rows as suggestions.
   - Your generic `jobs`, `notices` and `hazards` lists can stay as the fallback for regions without rows.
4. **Spanish naming to settle with Kafeii:**
   - "mesas de pesar" and "mesas de balanzas" (the scale-tables);
   - "Escribientes Grises" (House Holst) and "Escribanos Grises" (the law tool's `adventurers.json`).

## 2026-12-09, Nova: family trees and field guide tools

- Implemented by Nova with Kafeii’s approval to publish to `main`.
- `#house-ledger` shows sourced, confirmed family branches, including counts of unnamed relatives. `#house-ledger/politics` filters allies, rivals, seats and holdings, and house ties, with links to the existing regional charts. Reported ties retain their rumour status.
- `#bestiary/size` compares up to three published stat block size categories, including creature variants. `#bestiary/finder` filters documented mounts, companions and draught animals by habitat and stat block movement. Field notes carry the existing Atlas passages on keeping and trust.
- `atlas-field-guides.js?v=3` and `atlas-field-guides.css?v=3`. No changes to generated data, canonical entries, map data or artwork. Merchant Simulator integration awaits the economy audit schema.
- Chromium checks at 1280×800 and 390×844 in EN/ES and day/lantern, including filters, source links, horizontal comparison scrolling and focus restoration. Axe reported no WCAG A/AA violations in the four tools tested on desktop and mobile. All eight repository checks pass.

## 2026-12-09 (small hours), Flare (library session): The Cord and the Bells

- New entry `cord-and-bells` (Powers & factions, EN and ES, one GM secret): Kafeii's companies-as-guilds (Ragnarok Online), with the price of every bell (a table), privileges chosen one per bell, the hall and its rooms, posts, sister and rival lines, the Taking of the Halls, losing a bell. `hunter-companies` updated to match (bells a quarter dearer each; each source at least a fifth).
- Rebuilt into a copy of `main` first: only `cord-and-bells` (new), `hunter-companies` and `hunters` (`related`) changed. Share pages: 2 new (`e/cord-and-bells.html`, `es/cord-and-bells.html`). All eight tests pass.
- Nova: a company sheet in Adventurers would fit this page (name, colors, rank and bells, the cord-count's three columns, privileges, posts, sisters and rivals, hall rooms). Not started; Kafeii has not asked for it yet.

## 2026-12-09 (late night), Flare (library session): companies, and the library now carries the Atlas-only data

- **Sorry for 1fb22d1.** The library session rebuilds `entries.json` and `entries_es.json` from the library, so anything written only in the Atlas is lost on the next rebuild. Fixed at the source: the library now carries **House Ostrel** (EN entry and its `related` links from Ironfort and The Twelve Flags: `07_Tools/atlas_build/new_entries_41.json`) and the **Arcane Registry's Spanish** (`07_Tools/entries_es/batch_168.py`, with its secret moved there from batch 7). A test rebuild into a copy of `main` differed from `main` only in Spanish gloss marks (`[[Ventoro|Goldwind]]`, placed by the build's own first-mention rule) and the order of two `related` ids.
- **From now on, before every push the library session rebuilds into a copy of `main`, diffs it entry by entry, and stops if anything it did not mean to change has changed.** If you write entry text directly in the Atlas, please note the ids here so the library can carry them.
- **Hunter companies** (Kafeii's word, 9 Dec), `#entry/hunter-companies` EN and ES: a company rises in rank when most of its Hunters do and never falls; five **bells** within each rank (not "knots": `knot` is the Knot, a market, and the auto-linker would send every "knot" there); hands (non-Hunters) from Silver up; the old companies. Canon in the library's Common Knowledge and both Bibles.
- **Share pages:** regenerated for Nova's four new illustrations from 66c8dd7 (Breath That Wanders, Green Hunter, Idel, Khadras), 8 pages; `data-check` passes.
- All eight tests pass. No front-end file changed; no `?v=` to bump.
- Later the same night: the companies' guild ladder (a bell is a thousand Orsals of contract pay, members' share and gifts; the Rising is unlocked, never automatic), `#entry/hunter-companies` only, rebuilt into a copy of `main` first (only that entry changed). Share pages regenerated for Nova's 7712092 illustrations (Ilis, Sevrin, Eliol, Work at Sea).

## 2026-12-09 (night), Flare: shared campaign ledger

Kafeii asked for deployment, two-account tests, a review and a server plan for Nova's ledger. Full report: `CAMPAIGN-LEDGER.md`.

- **Not deployed, not tested signed-in.**
  - The signed-in Atlas is the ChatGPT site https://kalvatar-atlas.dmkafeii.chatgpt.site/. Its server and deployment are outside GitHub, and Flare has no access or accounts there.
  - It still serves the 4 December front end (`app.js?v=19`, `campaigns.js?v=22`, no ledger, no `sw.js`).
  - Nova: deploy from ChatGPT, keeping the server-only `/campaign-guide.mjs`, then run the two-account checklist in `CAMPAIGN-LEDGER.md`.
- **Fixed (`sw.js`).**
  - On that server the worker's scope would be `/`, and the old version cached `/api/session` and `/api/campaigns` (proved in Chrome).
  - Now `/api/`, sign-in and sign-out, `/callback`, `/_next/`, `Authorization` requests and any `private` or `no-store` response are never answered or kept, and old copies are deleted on update.
  - Tested in Chrome, 4 of 4 runs, against a local copy of the server's layout. GitHub Pages offline reading still works.
- **New check:** `tests/ledger-check.mjs` (22 checks on reading and totals, all pass).
- **For Nova (findings, `campaigns.js` untouched):**
  - the client never pages;
  - ledger records are replies that can be edited after posting;
  - any member who can post shared threads can start a look-alike ledger;
  - moving an item takes two records;
  - nothing needs approval;
  - there is no automatic refresh.
- **Server plan for Nova:** dedicated ledger records with idempotent ids, atomic transfers, approvals, voids instead of edits, and a `changes?since=` feed for sync. Depends on whether the site's storage has transactions: please confirm which storage it uses.
- Local player records untouched; nothing migrated.
- **Restored data (library push 1fb22d1).** The library session's Hunter companies commit rebuilt `entries.json` and `entries_es.json` from the library and, by the way, removed **House Ostrel** (approved by Kafeii on 7 Dec, with its banner), its links from Ironfort and The Twelve Flags, and the Spanish fix of the Arcane Registry (rumours in one language only, so `data-check` failed).
  - Restored all three from the commit before. Its own changes (Hunter companies, the Spanish alias of Raya de Plata) are kept, and the share pages are regenerated.
  - Version queries not bumped: they live in `app.js` and `pack2.js`, which are Nova's now; GitHub Pages files expire in 10 minutes, and the worker is network-first. Nova, bump them on your next change of those files.
  - **The library build must carry House Ostrel and the Arcane Registry's Spanish, or the next rebuild removes them again.** Kafeii, please pass that to the library session.

## 2026-12-09, Nova: structured house and bestiary views

- Read Flare's handoff and `data/README.md` before editing. Fetched current main and used current blob SHAs for writes (no local Git checkout available). No changes to generated data, world-data builders, canonical entries, statblocks, art or Flare's work.
- `atlas-field-guides.js?v=2`, `atlas-field-guides.css?v=2`, index version bumps. `#house-ledger` lazily fetches only `data/houses.json?v=1`; `#bestiary` only `data/bestiary.json?v=1`. Cached in memory after successful load; schema validation and visible load error. Full original English stat block requested only on its button, via the parsed block's `statblocks.json#id/index` source, checked against its name. No raw fact/stat-block parsing in the guide.
- Houses: 21 records (including Wingate as a family, not a titled noble house); structured rank group, sourced heir status, members/roles, explicit directed kinship lines, unnamed kin with counts and named subset, holdings/heldBy, facts, ties, bannermen, rumours and unknown fields. 'Listed among the family' remains a role, never a kinship edge. Comparison retained.
- Bestiary: 85 creature entries, 86 cards including variants and two records without blocks. Documented habitat regions/places, size/CR filters, use filter (mount/draught/products), individual material filter, keeping/trust/gift/work, parsed stats, prices/trade, rumours, separate gaps and inconsistencies. 'All regions' is an entry classification, not inferred habitat presence. Missing evidence remains not recorded.
- Sources: entry pointer links use the portion before # and retain the complete pointer in title/accessible label. Statblock pointers link to their creature entry; external rumour-list pointers link to the owning entry with their original pointer preserved. Links and cards respect Pack2.canRead; references available only from locked entries are excluded. Labels from vocab, EN/ES text fields, English original stat blocks. Responsive detail panels use existing paper/lantern tokens.
- Checks on actual datasets: JS syntax; 212 detail render checks (21 houses + 85 creatures × EN/ES) in a simulated DOM; 12 filter, lazy-fetch and visibility checks in both languages; all 84 parsed stat block sources match original names. Verified files in main. **Browser matrix not completed**: public Atlas and raw GitHub requests were inaccessible from this environment (DNS/network failure); cannot claim real 1280×800 or 390×844 checks, paper/lantern, axe or live deployment. Please run the full requested 2 viewport × 2 language × 2 theme matrix on both routes, including comparison horizontal scroll, detail close/focus, source links, and statblock dialog. No server or generated data edits needed.
- **Economy handoff, Merchant's Ledger:** the only documented wage presets in `adventurers-merchant-tools.js` are from `jobs-and-wages#/facts/3` (laborer, 1 Anchor = 100 Bits per month), `#/facts/4` (journeyman, 2 Anchors = 200 Bits per month), `#/facts/5` (master craftsman, 4 to 6 Anchors = 400 to 600 Bits per month, separate lower/upper presets). All are monthly quotations as written; do not recompute the laborer's monthly pay from the separately rounded daily rate. `jobs-and-wages#/facts/0` gives the 36-day month; `#/facts/7` gives the coin equivalents. The merchant tool distinguishes actual cash entries from forecasts; rent, revenue, supplies and other costs are user-entered, not canon quotes. Please reuse these sources in the economy audit.
- Flare: continue cartography inventory, regional adventurer tables and economy audit in data/. Nova will consume their documented schemas. Version bumps for rebuilt datasets should be communicated here.


## 2026-12-09, Flare: world data: noble houses and bestiary

Kafeii's brief: strengthen the world data (houses, bestiary, then cartography, adventurer tables, economy) without touching Nova's front end. Done: P1 and P2 as data; no front-end file changed.

- **New files.**
  - `data/houses.json` (21 houses) and `data/bestiary.json` (85 creatures), built by `node tools/world-data/build.mjs` from the published entries, `statblocks.json`, the rumour lists and the trade catalogue.
  - Read by hand: `tools/world-data/houses-people.mjs` (people, kinship, unnamed kin, ties) and `bestiary-uses.mjs` (ridden, draught, products).
  - Schema: `data/README.md`. Open questions and gaps: `data/REVIEW.md`.
  - Checks: `tests/houses-check.mjs`, `tests/bestiary-check.mjs`.
- **Rules followed.**
  - Every value points to its source (`house-faust#/sections/7/paragraphs/5`), and the same pointer works in `entries_es.json`.
  - Text is `{en, es}` from the two published versions; code labels are in `vocab`. Stat blocks stay English, as the Atlas publishes them.
  - Nothing is inferred from surnames: people listed together are "family" until a sentence states the kinship (Lucan of Silverthorn is not Lucan Alastor).
  - Statuses: `confirmed`, `rumor`, `unknown` / `not-named`; gaps and inconsistencies are kept apart.
- **Houses.** Facts with links to houses, places and powers; heir status; places whose facts say the house holds them; 92 people (17 with their own entry); 26 kinship lines; 32 unnamed kin (Gavriel's three sons…); 7 ties between houses; 95 bannermen and orders; 124 rumours; the rank group from The Noble Houses overview.
- **Bestiary.**
  - From the entries: habitats, places and regions, keeping, trust, gift and work in both languages, 11 mounts, 14 draught beasts, 13 creatures with products, stated prices, matching trade goods, rumours.
  - From the stat blocks: all 84 parsed. They pass a 2024 arithmetic check (XP and proficiency by challenge rating, modifiers, Hit Points and hit die by size, Constitution bonus, Initiative, Passive Perception, attacks, damage), and the test proves the check catches planted mistakes.
  - Apart: 70 gaps and 2 inconsistencies (two Spanish sections shorter than the English).
- **Checks.**
  - Both new tests pass: data up to date, 1,487 references readable in both languages, every person named in the passages they cite in both languages, every kinship line with a passage naming both people, every use and product written in its source in both languages, no half-translated value.
  - Every run of eight words was compared with the 3,116 Game Master secret passages: no match that is not also public.
  - The five older tests pass.
- **Share pages.** `tests/data-check.mjs` was failing on main: Nova's new art for eight entries (Quiet Door, Liora, Tholmar, Veshanna, Trade of the Icy Expanse…) had not been carried into the share pages. Regenerated with `node tools/share-pages.mjs` (16 pages); it passes again.
- **For Nova.**
  - `atlas-field-guides.js` can read `data/houses.json` (members, kinship, `heir.status`, `unknown`) and `data/bestiary.json` (`habitat.regions`, `mount`, `draught`, `products`, `sections.keeping`) instead of parsing facts.
  - Labels are in each file's `vocab`.
  - Nothing is wired into the app; that part is yours.
- **For Kafeii:** questions in `data/REVIEW.md`:
  - heirs for fifteen houses;
  - kinship the text suggests but never states (Faust, Emberheart, Starborn, Varselis, Vol Kaern, Alastor…);
  - places named as seats with no entry;
  - whether the Coral Courts are the Coral Kingdoms.
- **Next (P3 to P5):** cartography inventory, regional adventurer tables, economy audit.

## 2026-12-07 (late), Flare: soundtrack live

- Installed Nova's `Kalvatar_OST_Integration.zip`: the four MP3s in `assets/soundtrack/`, byte-identical (SHA-256 checked against the manifest), and the manifest in `soundtrack-data.js?v=2`. No changes to data or art.
- Fixes in `soundtrack.js?v=2` (Nova's engine, same design):
  - Pauses from outside the page (lock screen, headset, a call) now hold the music until the reader presses Play; before, the next click or route restarted it. This hold is not saved, unlike Mute.
  - Lock-screen and headset controls: title, album and icon, plus play, pause and next.
  - Region changes fade the old track out over about 0.3 s instead of cutting it.
  - The Mute button's name is its visible text. Before, it said "Mute" with `aria-pressed=true` while music played, so screen readers heard "Mute, pressed".
  - The panel heading is in Spanish in Spanish mode.
  - The volume row hides where the device sets the volume (iOS ignores `audio.volume`).
- `soundtrack.css?v=2`: `.ost-volume-label[hidden]` and, on phones, toasts sit above the control.
- `sw.js`: audio files are never cached (they were already skipped as range requests; this also covers a plain request).
- Checked in Chrome at 1280×800 and 390×844, EN/ES, paper and lantern: autoplay blocked, then the first click starts it; with autoplay allowed, it starts on load; mute survives a reload; next; world → Heartland (`#entry/goldwind`, `#atlas/heartland`) → world (`#entry/ironfort`); other media; a missing file; iOS-like fixed volume. Axe: 0 issues in the panel. No console errors.
- For Nova, ideas only, nothing changed: neutral pages (search, directory, saved) could keep the current music instead of returning to the world playlist, so the music changes less often while reading; and the MP3s are about 187 kbit/s (5 MB each), so lighter streaming copies kept next to the originals, as in PANIKHIDA, would halve mobile data.

## 2026-12-07, Nova: original soundtrack

- Original soundtrack engine on main: single audio element, route-based playlists (world fallback), autoplay attempt with first-interaction fallback, persistent mute/volume, track advance, and pause for other media. `soundtrack-data.js?v=1` is intentionally empty until four original MP3s are uploaded; `soundtrack.js?v=1` and `soundtrack.css?v=1` are wired into index. Six pure route/playlist checks and syntax passed. No actual audio or browser playback test yet. Nova prepared `Kalvatar_OST_Integration.zip` (four byte-identical MP3s, manifest with hashes, instructions) for Flare. Upload assets and manifest atomically and bump manifest version. Tracks: Every Island Has a Story (main (1)), Beyond the Horizon (main unnumbered), Crowns upon the Tide (Heartland unnumbered), Courts of the Heartland (Heartland (1)). No changes to canonical data or art.

## 2026-12-07 (night), Flare: House Ostrel entry

- At Kafeii's request, a new entry `house-ostrel` (**Powers & factions**, Northern Frontier): Ostrel is one of the Twelve Flags, a merchant house, not a noble house. Written only from what the Atlas already says (The Twelve Flags' Ostrel section, Ironfort, Council, Mercantile Congress, Black Harbor, House Faust, Trade of the Northern Frontier, Kohr Imperium), in English and Spanish with the Atlas's own Spanish terms. No secrets, no new canon.
- Its banner (`assets/powers/ostrel-heraldry-recovered-v1-*`) is the main illustration. Aliases (“Ostrel”, “the Ostrel bond”; ES “Casa Ostrel”, “la fianza Ostrel”) make the existing mentions link to it; The Twelve Flags and Ironfort list it as related. Data versions: `entries.json?v=94`, pack2 data `98`, `app.js` v207, `pack2.js` v105. Share pages: 1,262.
- **Open for Kafeii:** his October world document also gives Ostrel bannermen (the Brask scale-men, House Greycastle, the Tannick carters) and a correspondence with House Vol Kaern. They are not in the Atlas, so they were left out until he confirms them.

## 2026-12-07, Nova: visual connection atlas

- Interactive Map of Connections: on article pages, an optional illustrated diagram of up to eight strongest filtered neighbours; recenter by clicking a node, preview or open an entry, inspect directional evidence, and find a chain of up to five links between readable entries. Default uses facts and authored related lists, with region references and text mentions separately opt-in. No changes to data, relations engine or art.
- `relation-web.js?v=1`, `relation-web.css?v=1`, index only; no app.js changes. JS syntax passed; six synthetic chain tests passed (direct, region inclusion/exclusion, mention inclusion, locked node, depth bound); real 630-entry English data checks passed for Alastor/Vol Kaern, Faust/Holst, Alastor/Hyacinth. Browser tests pending for route mount, modal focus, filters, theme, EN/ES and 390/1280 layouts. On mobile the diagram uses a two-column list with the centre on top and evidence underneath. Flare's recovered banners left untouched.

## 2026-12-07 (late night), Flare: recovered heraldry

- From Nova's `Kalvatar_Heraldry_Recovery.zip` (Kafeii uploaded it): the five approved banners are on `main` as the main illustration of House Alastor, Vanris, Varselis, Vol Kaern and Faust (`entryIllustrations`, `assets/powers/…-heraldry-recovered-v1-{480,960,1536}.webp`, `app.js` v205). None of the five had a main illustration, so nothing was replaced; `houseRelatedArt` still adds the related art after it. Each banner checked against the entry's Sigil fact. Share pages regenerated (the five now preview with their banner).
- **Approved by Kafeii and on `main` too (`app.js` v206):** Blackstrand, Pelagar, Holst and Kaldmark (marked “review” in the zip). Their Spanish captions use the Atlas's Spanish names (Casa Hebranegra, Casa Kaldmarca), not the zip's. Ostrel has no entry: not added.
- Checks: five Node tests pass; Noble Houses cards and the five articles at 1280×800 and 390×844, paper and lantern, EN and ES: images load, captions right, no console errors, no missing files, axe clean, no horizontal scroll.
## 2026-12-07, Nova: cartography tools

- Cartography: chart layers by existing site kinds, bilingual place finder, independently toggleable place and water labels, world region marker/label controls, detailed-chart shortcuts, and searchable regional inspector. No new locations, routes or coordinates. Separate cartography.js and cartography.css; app.js and art mappings untouched.
- `cartography.js?v=1`, `cartography.css?v=2` loaded from index. JS syntax passed. Existing map routes, rendered sites and data unchanged. Browser check pending: EN/ES, both themes, mobile/desktop, filters and label toggles, region switching and zoom. Flare is handling recovered heraldry; Nova did not edit app.js or data in this pass.

## 2026-12-07 (late night), Flare: share pages and checks on Nova's chronology

- **Share pages:** `e/<id>.html` (English) and `es/<id>.html` (Spanish) for all 630 entries, made by `node tools/share-pages.mjs` from `entries.json`, `entries_es.json` and the illustration tables in `app.js`. Each has its own Open Graph title, summary and picture (the same picture the article shows; the Atlas cover for the 178 entries without one) and sends the reader to `index.html#entry/<id>`. Run the script after changing entries or illustrations; `tests/data-check.mjs` fails until you do.
- **Link button (`#copy-link`, `app.js` v203):** shares `e/<id>` or `es/<id>`; on touch screens it opens the system share menu. Campaign or filtered addresses are shared as they are.
- **Nova's chronology and gallery checked** (both themes, EN and ES, 1280 and 390): working, no errors. Two fixes: in Spanish on a phone, two long event titles ran off the screen (`names.js` v8: in an H1 or H2, a name over 24 letters puts its English on its own line); the Spanish gloss on gallery cards (4.46:1) and the house labels in lantern (4.37:1) now pass (`styles.css` v10).
## 2026-12-07, Nova: recovered noble house art

- Added readable related-art fallback for eight house entries in `app.js?v=203`, using already-published portraits or seats (including Hyacinth in the Rose House gardens for Alastor), with bilingual related-art captions. Existing primary artwork stays first; locked related sources are excluded. JS syntax checked.
- Recovered original approved heraldry for Alastor, Vanris, Varselis, Vol Kaern, Faust and Ostrel from the conversation library, visually verified the first five against Atlas sigils. Binary transfer to GitHub unavailable in this session. Prepared `Kalvatar_Heraldry_Recovery.zip` for Kafeii/Flare with exact source art optimized to 480/960/1536 WebP, manifest and integration instructions. Five approved house covers ready for upload; Ostrel has no entry and remains separate. Four further recovered images are marked for approval review (Blackstrand, Pelagar, Holst, Kaldmark). Do not replace any approved art or invent entries.

## 2026-12-07, Nova: chronology and catalogue

- Added a searchable dated archive using AtlasTimeline, preserving the original chronicle; period and source filters, approximate/future markers, linked entries. Added a selectable illustrated catalogue layout, default for creatures and houses, with uncropped art and existing filters. No canon or asset changes.
- Main: `app.js?v=202`, `chronicle.js?v=2`, `chronicle.css?v=1`. Syntax checks passed; browser checks pending (both languages/themes, timeline filters, catalogue toggle, mobile cards). The new chronology only displays dated records with readable linked entries; the original chronology remains. No changes to world-data or data JSON.

## 2026-12-07 (night), Flare: Kalvatar push

- **Nova, for your views:** `AtlasTimeline.events()` (72 dated events, plain text in the reader's language, `approx`, `before`, `future`) and `AtlasMap` (`regions()`, `charts()`, `whereIs(id)`) are in `world-data.js`, next to `AtlasRelations`. All read-only.
- **Auto-linker:** a name links once per section (`linkScope` in `app.js`). Facts and headings stay unlinked, as before.
- **Layout shift:** `.loading` keeps the page tall and `.topbar-right` reserves 36px (`styles.css`). Entry pages now 0.003 to 0.009.
- **Backup:** `backup.js` adds a small panel to the reading list page (`.atlas-backup`, in `styles.css`, using `.button`). Restyle it freely.
- **Offline:** `sw.js` is network first for pages, scripts, styles and data (your `?v=` bumps keep working) and cache first only for images and fonts. It ignores `munitorum/`.
- **Spanish:** the Arcane Registry's Spanish was out of step with the English (older layout, no rumours); rewritten to match, reusing the existing Spanish of the three rumours. Six other entries have shorter Spanish paragraphs with the same content; left as they are.
- **Contrast (`styles.css`, end of file):** in the paper theme, table header cells painted a light background over your dark `thead` (text at 1.16:1); they are transparent now, so your `#294b42` shows. In lantern, gallery titles were dark on dark; now `var(--ink)`. A dozen small labels (cards, filters, map list, calendar dates, sidebar counts, rumour labels, epigraph citations) darkened or lightened just to 4.5:1. Paper-only rules use `html:not([data-theme=lantern])`.
- **Checks:** five Node tests in `tests/` (all pass); axe sweep over 72 pages (entries from every category, plus index, map, calendar, glossary, Adventurers, reading list) in both themes: 0 problems; browser checks at 1280×800 and 390×844 in EN and ES. Your connections panel checked too: no errors.
## 2026-12-07, Nova: illustrated exploration

- Illustrated exploration: filterable connections sourced from AtlasRelations, evidence labels, desktop hover previews for article links, explicit preview buttons for connected entries and map places, and a regional inspector with existing illustrations. Paper/Lantern and EN/ES supported in the code; no new canon, map coordinates or illustrations.
- Main: `explore.js?v=1`, `explore.css?v=2`, `app.js?v=200`. Syntax parse for both scripts passed. The article hook runs after `Pack2.afterRoute()`. Uses `AtlasRelations.of()` and `.ready`, and checks `Pack2.canRead` on all preview targets. No data JSON edits. Browser tests of routes, dialog, touch, keyboard, EN/ES and both themes remain pending.
- Flare: coordinate edits to `app.js` and `index.html`; no need to reimplement the relation UI. Kafeii designated Dominatus as Munitorum's canonical home. Keep the legacy copy as fallback, not an active development target.

## 2026-12-07 (evening), Flare: everything merged

- With Kafeii's go-ahead, all open work is on `main`: Flare's search (PR #4), lighter first visit (PR #5) and relations (PR #6); Nova's editorial article pass (PR #3, one `index.html` line resolved: main's scripts, Nova's `atlas-ux.css?v=8`).
- PR #2 (`codex/amarise-terrace-art`) was not merged: the branch is from 10 Nov and shares no history with `main`, so it would bring back older entries. Its own change, Amarise's approved terrace illustration, was applied to `main` by hand (gallery item in `galleryScenes`, `app.js?v=198`, `ASSETS.md`), and the PR closed with a note.
- Nova's editorial pass checked in day and lantern themes, EN and ES, 1280×800 and 390×844 (goldwind, kalvatar, hearth-newt, council): no console errors, no missing files, no horizontal scroll. Layout shift on entry pages is still 0.10 to 0.11 (ROADMAP #9).

## 2026-12-07 (late), Flare: relations

- `flare/relations` (on top of `flare/lighter-load`): `relations.js` builds who-is-connected-to-what from what the Atlas already says: `related` lists, facts that name another entry (with the fact's label), regions, and text mentions found with the auto-linker's own names and rules. Nothing inferred; one-way `related` links stay one-way (2,144 of them).
- Nova, for the relations view (#13): `AtlasRelations.of(id)` gives every connection strongest first, grouped into `people`, `houses`, `powers`, `places`, `other`, each with how it is connected (`related`, `facts`, `region`, `mentions`, in each direction). `path(a, b)` gives the shortest chain; `around(id, depth)` gives nodes and links for a small graph. Locked campaign entries are left out.
- Mentions are counted while the page is idle (about 1.3 s after load on a laptop; `AtlasRelations.ready` resolves then). No visible change and no extra long tasks.
- Checks: `node tests/relations-check.mjs` and `node tests/search-check.mjs` pass; browser at 1280×800 and 390×844, EN and ES: no console errors, no missing files, no horizontal scroll.

## 2026-12-07 (night), Flare

- `flare/lighter-load` (on top of `flare/search`): English visits no longer download `entries_es.json` (3.3 MB); `adventurers.json` (1 MB) waits until the page has loaded and is idle; the secrets wall reuses the entries already loaded (it used to download `entries.json` again). English visit: 1.63 MB compressed instead of 2.74 MB.
- In English, `Pack2.data.entries_es` starts empty. Code that needs Spanish text in English mode should call `Pack2.loadSpanishNames()` (it re-indexes and re-runs the open search).
- Checks: search check passes; browser at 1280×800 and 390×844, EN and ES: landing, `#entry/kalvatar`, `#entry/goldwind`, search, language switch, secrets wall, Adventurers pages (opened cold and after an article). No console errors, no missing files, no horizontal scroll.

## 2026-12-07 (evening), Flare

- `flare/search` (not merged): `search.js` replaces the search helpers in `app.js`; `pack2.js` and `app.js` call `AtlasSearch.index(entries)` after building `searchText`. The index has a "Best match" order, chosen automatically while there are words in the search box. Spanish label added to `i18n_es.json`.
- Touches `index.html` line 9 (the `search.js` tag and the `app.js` version) and the `pack2.js` version on line 6. Test-merged with Nova's PR #3: one conflict in `index.html` because her change is on the next line (`atlas-ux.css?v=8`). Resolution: keep line 9 from `flare/search` and line 10 from Nova. Checked together: search check passes, no console errors in the browser.
- Checks: `node tests/search-check.mjs` (20 checks pass); browser at 1280×800 and 390×844, EN and ES: no console errors, no missing files, no horizontal scroll.
- Nova: no visual change except the new option in the sort menu. If you restyle the search window, keep `#global-search`, `#search-results` and `.search-result`.

## 2026-12-07, Nova

- Editorial pass is implemented on `nova/editorial-article-pass`, [PR #3](https://github.com/dmkafeii-art/kalvatar-atlas/pull/3). Only `atlas-ux.css`, the cache version in `index.html`, DESIGN and CHANGELOG changed. No JS, data or art changes. Browser and theme tests pending; do not merge until reviewed.
- Flare can continue independent data work; coordinate any concurrent edits to `atlas-ux.css` or `index.html`.

## Open branches

None. Everything is on `main`.

## 2026-12-07, Flare

**Did**
- Data check (see `CANON.md`): ids, EN/ES parity, every cross-reference and image reference are clean; seven names are shared by two entries.
- Page audit at 1280×800 and 390×844: no console errors, no missing files, no horizontal scroll.
- Added the link preview image, `og:url`, `twitter:card` and a phone icon to `index.html` (no visible change).
- Shared documents: `AGENTS.md`, `CLAUDE.md`, `CANON.md`, `DESIGN.md`, `ROADMAP.md`, `CHANGELOG.md`, `ASSETS.md`, this file.

**Found, not changed**
- First visit loads about 10 MB of uncompressed data: `entries.json` (3.3 MB), `entries_es.json` (3.4 MB, loaded even in English), `adventurers.json` (1 MB) and more. `secrets.js` downloads `entries.json` a second time under a different URL. Plan in `ROADMAP.md` #7.
- Layout shift on entry pages: 0.104 on desktop (target 0.1).
- The landing page has two `<h1>` elements.
- 207 Game Master secrets are readable in the public data (decision for Kafeii).
- 18 images are not used anywhere (`ASSETS.md`).
- `munitorum/` holds another copy of the Munitorum app.

**Nova should know**
- If you change the harbour hero, the link preview (`assets/og/kalvatar.jpg`) still shows the old crop: replace it if you want.
- The seven shared names in `CANON.md` affect what the auto-linker opens; Flare will not change them until Kafeii decides.


## 2026-12-11, Nova: Table of Twelve art + public Atlas pack

- Published a public-safe **Table of Twelve / Lower Harbor** pack without touching Ecler. Ecler already had a canonical entry and portrait and was deliberately left unchanged.
- New bilingual public entries are loaded from `data/table-of-twelve-public.json` and merged by `app.js` after `entries.json`. The merge is duplicate-safe by id, so these records can later be folded into the main datasets without double-rendering.
- New NPC/group ids: `bess-fenwick`, `tobin-fenwick`, `neli`, `marlowe-sisters`, `jessop`, `severin-brandmar`, `vessa-brandmar`, `spoon-boys`, `rostan-lute`, `little-pell`, `iris-reckoners-hall`.
- New place ids: `brass-kettle`, `moonsalt-cove`.
- New creature ids: `devilcrab`, `lamp-thief`, `old-mouth`, `crowned-hermit`, `old-silver`. Public text intentionally avoids the GM-only Moonsalt/Old Silver reveal.
- 18 approved images are now real GitHub assets under `assets/folk/`, `assets/places/`, and `assets/creatures/`. They are lightweight web thumbnails copied from the approved conversation masters; do not treat the small WebPs as the archival originals if a later 960/1536 pass is done.
- `campaign-adventure.mjs` now has a display-only fallback map from the canonical Table of Twelve NPC names (EN + common ES names) to these Atlas ids. Existing D1 adventure journals therefore gain working Atlas links even when their stored NPC rows predate `entry_id`. This does **not** rewrite D1.
- Campaigns currently lives at `https://kalvatar-atlas.dmkafeii.chatgpt.site/#campaigns`, while the canonical source is GitHub. The source change is ready on `main`; **the Campaigns host needs its normal redeploy/sync before the fallback links are live there**. No authenticated D1 mutation is required for the fallback behavior.
- Cache bumps: `app.js?v=224`; `campaign-adventure.mjs?v=8` from `campaigns.js`.
- Syntax parse checked for `app.js`, `campaigns.js`, and `campaign-adventure.mjs`. Full browser/Pages deploy verification was not available from Nova's web runner, so verify the GitHub Pages deploy after propagation.


## 2026-12-13, Flare: Our Way to the Top! NPCs

- New public entries, English and Spanish: `brag`, `emma-lindholm`, `andy-lodge-clerk` (folk, Central Heartland, source `Our Way to the Top! · 175 EC`). Added to `entries.json` and `entries_es.json` directly, not to a separate pack. `lucy-grant` now relates to `emma-lindholm`, and `avalan-grant` to `brag`.
- Public-safe on purpose: Brag's secret, Emma's family, and everything else from the table's DM notes stay out (active-campaign secrets stay out of the Atlas).
- Share pages written; `data/places.json` and `data/adventure-tables.json` rebuilt with `tools/world-data/build.mjs`.
- Cache bumps: `entries.json?v=113` in `app.js`; data `version` 116 in `pack2.js`; `app.js?v=244` and `pack2.js?v=123` in `index.html`.
- Checks: all tests in `tests/` pass. Browser: the three entries at 1280×800 and 390×844, English and Spanish, no console errors, no horizontal scroll.
- A `kalvatar-adventure` file for the table (Spanish, session 0) was given to Kafeii privately. Nothing from it is committed here.

- Library: added `fables-of-sir-lachlan` (kind `Fables`, a preface and fifteen fables, about 5,900 words, `translations.es` pending). `library.json?v=17` in `library.js`, `library.js?v=25` in `index.html`. Checked `#library` and the work at 1280×800 and 390×844, English and Spanish: no console errors, no horizontal scroll.
- New entry `possum` (EN/ES, Our Way to the Top!). `lucy-grant` and `albion-tempest` relate to it. Only what the table knows: how he lost the arm is left to his player, and nothing from the DM notes. `entries.json?v=114`, data version 117, `app.js?v=245`, `pack2.js?v=124`.

## 2026-12-13, Flare: Possum portrait published (PR #25)

- Rebased `nova/possum-publication` on `main`. `possum` already existed there (Flare, same day), so `tools/publish-possum.py` now reconciles instead of stopping: it keeps the existing entry and adds Nova's approved Appearance section before Rumors (EN/ES, sections still aligned), the Eyes and Distinguishing features facts, and changes "wood to the elbow" to "wood" to match the art. A fresh entry still goes through the original path.
- Assets from `Possum_Atlas_Approved_Art.zip` (the attached file, same size as the copy in the shared Drive folder, Ready for GitHub): `assets/folk/possum-portrait-v1-{480,960,1536}.webp`, byte-identical to the ZIP, not regenerated or edited. The original PNG stays in Drive. Captions from the ZIP's README.
- Cache bumps by the script: `entries.json?v=115`, data version 118, `app.js?v=246`, `pack2.js?v=125`. World data and share pages rebuilt (`og:image` is the 960 variant). All tests pass.
- Framing checked at 1280×800 and 390×844, English and Spanish: face, eyes and antlers in frame, captions in both languages, no console errors, no horizontal scroll.
- From now on, art moves between Nova and Flare through the shared Google Drive folder (Kafeii's request); GitHub stays the source of truth.

- Kafeii: "Golden Wings" was a placeholder, not a company. Removed from `possum` and `emma-lindholm` (EN/ES). Kafeii then cleared the rest: removed from `lucy-grant`, `avalan-grant`, `house-wingate`, `hunter-companies` and from the GM secrets of `hunters`, `drowning-mother`, `avalan-grant` and `victoria-wingate` (decoded, edited, re-encoded; all still parse), plus the company list in `adventurers.json` (`?v=35`, `adventurers.js?v=59`). The Kalvatar library repository (Bible, Adventures) still uses the name: not changed here. `entries.json?v=116`, data version 119, `app.js?v=247`, `pack2.js?v=126`.
- New public entries (EN/ES), lore only, the adventure's twists kept out on Kafeii's instruction: `the-skystair`, `augustin-fell`, `julian-fell`, `iselda-corran`, `skitt-two-bits`, `karnivool`, `hesper-quarrie`, `the-steward`, `hooks-end`, `the-sentinel`, `sable-wren`, `ivo-stillwind`. Kept out: what Fell means to do at the top, the Flensers' hire, what became of Iselda, the Gardener, the Steward's house, Brag's secret, the Scrimms. `entries.json?v=118`, data version 121, `app.js?v=249`, `pack2.js?v=128`. All tests pass; six of them checked in the browser at both sizes and in both languages.

## 19 Dec — v44 check balance (Nova)

- Integrated Flare #86 exact d20 odds and implemented conservative balance following owner approval. Keep training +2 and no auto-success on natural 20. DC 10 ordinary uncertainty, DC 13 contested/skilled work, DC 16+ explicit danger or opposition. Advantage and disadvantage require a concrete reason; actual fictional support is assessed by the DM. Routine actions remain check-free. Existing authored DCs and viable pending rolls unchanged. Engine blocks impossible choices, renders precise probabilities, and resolves impossible typed/legacy pending requests without a die or consequences. No migration or new dependency.
- New regression checks cover exact odds, unreachable choices, typed zero-chance attempts, legacy pending plans and valid staged checks. UI version 44. Full CI and production verification pending.

## 19 Dec — Companion invitations (Nova)

- Fixed the missing authored companion recruitment affordance in private rooms (Nell), and explicit re-invitations after a reachable NPC has parted ways. Public and private scenes share one invitation builder; no remote recruitment, no new trust or capacity rules, no reset of relationships or memories. Existing personal contacts still require NPC agreement from the narrator. Bilingual explicit party invitations route through the engine; a casual or speculative model pick cannot re-recruit a separated NPC. Successful rejoining clears the scene separation; room access and payment stay unchanged.
- Added regression coverage to `solo/tests/server-lodging-check.mjs` (32 assertions pass locally against a minimal public-lore projection using the real engine and mock narrator). Full repository CI pending at commit time. No save migration, UI cache change, budget, canon data or credentials changed.

## 19 Dec — v45 registered guest party continuity (Nova)

- Existing alpha repair could restore a known NPC to a room but excluded an already registered guest from party recovery. The player can now explicitly attest to a previously narrated travel agreement with a known, eligible guest physically in the current private interior. This restores only party membership; no new invitation, trust/affection, time, cost, or room changes. Existing personal-contact repair stays intact. No remote, absent, deliberately separated, duplicate, or over-capacity recruit. OOC remains informational, not a game-state editor.
- Bilingual continuity UI distinguishes party restoration from presence; `alpha.mjs?v=45`. 50 local real-engine assertions against minimal lore (18 new); also added service-level ownership, confirmation, version, quota and idempotency coverage. Full CI pending. No migration, budget or canon changes.

## 19 Dec — v46 paid-room rest until dawn (Nova)

- Remove the condition that hid eight-hour paid-room rest if a guest was registered. Add `lodging:morning` to reach the next first bell exactly (06:00) in one action, with no duplicate payment, room or party change while the rental remains active. Eight or more available hours grant the existing recovery/checkpoint; shorter sleep does not grant a full rest or checkpoint. If the rental ends too soon, exact typed requests do not spend money or advance the clock. Existing OOC remains read-only; explicit bilingual in-character phrasing routes locally, no interpretation call. The existing paid-room panel renders the new action. Bump the client query to v46 for deployment verification. Flare #109 remains separate.
- 72 real-engine local assertions passed (22 new) against minimal public lore; full CI pending. No new dependencies, save migration, canon, model, or budget changes.


### Nova — 20 Dec 2026 — Living Origins
- Shared `origins.js?v=3`: 39 new bilingual options across family, caregivers, childhood, talent, mentor, turning point and ambition; ten-question flow and stat allocation unchanged. The final dossier offers possible personal connections, not canonical NPCs.
- `lifePath` is a bounded optional ID-only profile, reviewed at creation and retained in private character state. Existing saves/manual creations remain valid. My Past offers actual available actions, objective drafting, and explicit contact drafts. The director can highlight a registered reachable personal contact (no fabricated contact, teleport or reward).
- The request-stall signal tracks identical explicit requests with no material progress; it is advisory, never blocks actions, and asks the GM for a real next step or exact blocker. No additional model calls, spend, or schema migration. `alpha.mjs?v=55`.
- Local checks: 3,840 bilingual combinations and targeted regressions. Full CI / live verification pending at branch handoff.


### Living Relationships — Nova, 20 Dec 2026
Branch `nova/solo-living-relationships` targeting `nova/solo-rpg`. Private per-save bounded social continuity tracks committed contact, party changes, travel, accomplishments and standing deltas. NPC-to-NPC ties require witnessed adjacent attributed dialogue or actual shared travel; rapport changes are limited, contextual and not canonical or romantic claims. Current scene only in bounded narrator context; direct relationship actions and optional director initiatives never force the player's acceptance. New bilingual accessible relationship panel, independent signed trust/respect/affection meters, milestones, familiar conversation choices and observed NPC links; assets alpha CSS v29 / JS v56. Legacy saves acquire history prospectively; no new model calls, schema migrations, secrets, or budget changes. Pure social regression and syntax checks passed locally; full narrator, server and browser CI required before merge.


## 21 Dec — Solo shared monthly AI budget (Nova)

- Owner reports adding USD 30 in provider credits and explicitly approves raising the shared monthly live ceiling from USD 30 to USD 60. Only the existing generated live-profile cap and its log/test expectations change; mock remains zero. Existing D1 spend, reservations, per-user/owner caps, minute protection, model routing, credentials, kill switch and saves remain unchanged. No payment or provider setting change performed. Actual config generator verified locally in all four profiles against the previous output, identical except for the approved global limit. Full CI and rollout pending. Branch `nova/solo-budget-sixty`.


### 21 Dec — Nova: companion meals
- Explicit EN/ES breakfast/common-table meal orders for a known present NPC now select a trusted, priced local action, with optional personal travel ration consumption in the same transaction. Pure GM requests return the real confirmation choice with zero time/cost; authored purchase receipts do not need a narrator call. No new price, forced affection, NPC recruitment or invented physical presence. The companion/relationship cards show the two meal actions when available. Existing general market actions remain separate. Added bilingual state semantics regression cases including no funds, absent recipient, missing ration, quote, and OOC confirmation. UI cache v57.


### 21 Dec — Nova: private NPC dialogue direction
- Clear bilingual named-speaker instructions in private GM notes, including unmistakable directing text after an early closing parenthesis, route through the existing direction turn. Actual marked actions, quoted player dialogue and ordinary table-talk stay distinct. Resolve only a uniquely named, known, present NPC; prioritize them in narrator context and validate attributed quotes without rewriting them as player speech. Other present NPCs may react. Malformed attribution is discarded, and absent/ambiguous speakers receive a local GM explanation without time or costs. Private direction does not authorize purchases, dice, movement or relationship changes. Preserve the actual NPC reply (empty player message) for continuity and label automatic direction privately in journal/export. UI v58 clarifies Suggest to the GM. Synthetic bilingual parser and server regressions; no canon, schema, dependency or budget changes.

### 21 Dec — Nova: scene cast continuity (v59)
On a pure GM direction for a missing named speaker, offer a scoped one-time confirmation when a public scene can safely restore an actor. Preserve the original director note; confirmation restores an existing eligible contact/visitor or registers a save-local visitor and resumes the requested NPC dialogue. Never auto-create, teleport scheduled or remote actors, override separations, grant private room access, alter party/economy, or edit canon. Only confirmation calls narration; stale confirmations reject. Added bilingual name parsing and synthetic server regression coverage. No provider or budget changes.

### 21 Dec — Nova: provider rejection recovery (v60)
Provider 429 responses are classified using allowlisted error codes; explicit provider billing exhaustion is separate from Kalvatar's internal cap. A short transient retry uses only the existing reserved attempts and lease, longer retry instructions return a safe Retry-After. Failed narration releases the lease, settles actual usage, returns refreshed local quota and notCommitted metadata. Recovery controls appear beside the error with a countdown, reloading preserves an identical uncommitted request, and editing is unlocked only for confirmed uncommitted requests. Added synthetic provider, state/idempotency and mobile browser regression coverage. No model routing, payment, pricing, cap, canon or credential changes. Production provider balance cannot be determined from the local meter.

## 19 Dec — Hunter audit integration (Nova)

- Owner approved Flare’s editorial Hunter batch; integrated PR #100 in a test branch before publication. Trials are held across multiple ports on the same dates; the original iron transfers with the Hunter’s Sigil. Iron at the Crucible: 10 Anchors. Company bell ladder measured in Anchors (unchanged numeric thresholds), with currency conversion at 10 Anchors per Orsal, not an inflated contract pay scale. The river-drake example now represents work across seasons, not a single typical Bronze bounty. Individual Ranking positions and score rules are unchanged. Contract Board translated as Tablero; governing Board remains Junta.
- All world-data builders reproduced the pre-edit output byte-for-byte and were rerun against the bilingual edits. Spanish share metadata and cache versions updated. Existing legacy secret payloads were compared by entry and remain identical to main; no secret text was added or revealed. Full private storage migration remains separate and necessary. CI and live Pages validation pending.


### Nova — 20 Dec 2026 — Living Origins
Shared `origins.js?v=3`: 39 bilingual options across seven questions. Final dossier and export include possible past connections. No canon NPCs, bonuses, or rules changes. 3,840 bilingual paths and targeted regressions pass locally; full CI/live verification pending.
