# Narrative continuity (solo RPG)

P0 audit, 21 December 2026 (Flare, for Kafeii and Nova). Base `nova/solo-rpg` at `9c5583b`. No feature was added: this makes what the story confirmed and what the save knows the same thing.

## The failure

A player hires an improvised guide. The DM narrates the deal. Two lines later the player speaks to the guide and a different person answers; then the DM says the hire was never recorded and asks to do it again. Reproduced on the base with synthetic people, in English and Spanish, before changing anything: after the deal the save had no such person, an empty party and an unchanged purse, and both models received the previous speaker as the focus.

## Root causes

| # | Cause on the base | What the player saw |
| --- | --- | --- |
| 1 | No way to save an improvised agreement. The nine soft effects could not register a person, a service or a price; `companion_join` needed a personal contact and a pre-offered invitation. | "Hired" in prose, nobody in the save |
| 2 | The name pool registers only names the server suggested and the model returned in `newNpc`. Names born in prose, in the player's words or before 21 December were never saved. | The guide does not exist |
| 3 | `resolveNamedAddress` matched only known, present people. For any other name the focus stayed on the previous speaker. | Somebody else answers |
| 4 | The confirmed journal was never used as evidence. Recall needed an NPC the state already knew. | The DM forgets a scene that is written down |
| 5 | Coins handed to a person had no engine action: the narrator could describe a payment that never happened. | Paid in prose, not in the purse |
| 6 | The model's speaker label was trusted over its own prose, and a reply by the wrong person was accepted. | Lines under the wrong name |
| 7 | Nothing kept bookkeeping talk out of the narration, and some engine fallbacks sounded like a log. | "[GM: … not recorded in the game state …]" |
| 8 | A search captured in passing stayed active until the player closed it by hand, and people were matched by name, not trade. | An old objective steering new scenes |
| 9 | Loop detection compared the exact sentence. | The same question again, with "please" |
| 10 | The scene repair (v59) covered presence only, public scenes only, after a private note and a confirmation. | The player repairs the DM |

## What changed

Everything lives in `lib/continuity.mjs` (deterministic, bilingual, no model call) and small hooks. No name, place or scene is special-cased.

- **People.** After each narration the engine saves whoever the prose introduces by name, unless the name belongs to a published Atlas figure, the player or a personal contact still being searched for. Somebody who agrees without a name joins under their trade and is renamed, not duplicated, when they say it.
- **Agreements.** Hiring, "deal", "lead the way" and "come with us" to an improvised person become an agreement: `npc.service = {kind, since, bits, paid}` and a place in the party, so they travel, wait outside private rooms and can be dismissed like any companion. Scenario, personal and Atlas people keep their own recruitment rules.
- **Wanting is not hiring.** Only the present, said as done, is a deal on the player's side: "contrato a Pim", "I hire the boy", "deal, here you go". Wishes, plans, prices, questions, memories and "I'll think about it" hire nobody and pay nothing, even if the person is willing and even if the model marks it as accepted: the person waits for the player's decision. "Lead the way" and "come with us" can bring company, never a charge. Only the hired person's own yes counts, not somebody else's nod.
- **Coins.** One clear figure, a closed deal and a clear yes: paid once, by the engine. A named price is an offer back. An ambiguous reply can give company, never spend coins. Repeating a settled hire is free. "I hand X 2 Tides" is now a real transaction; goods, rent and passage keep their own actions.
- **Who answers.** The person called by name is the addressee for both models. Absent or unknown people are marked as such and nobody answers for them. If only others reply, the provider asks once more **inside the existing two-attempt allowance**; if it still fails, the engine keeps the player with the person they addressed. Quote owners are corrected from the prose.
- **Emergency reply.** When a reply has to be discarded and nothing had been resolved, the turn is *held*: a neutral line, no time, coins, items, health, attempts, room time or standing, and nothing written where the narrator reads (`history.held` keeps only the turn, the reason and a count). The next prompt says once what went wrong. Somebody else answering is held at most once in a row, then the scene goes on as told; other reasons change the line each time. What the engine had already resolved, such as an ordered payment, is committed and told as such.
- **Immersion.** Bookkeeping talk is removed from in-character narration, summaries and memory, with quote indexes kept in step. Table talk (OOC) is untouched. Two engine fallbacks were reworded.
- **Objectives.** A new search replaces one captured in passing, finding the person or thing completes it, and after 12 turns without interest it rests. Objectives the player wrote or paused stay theirs. Nothing is rewarded.
- **Loops.** Word order, courtesy and filler no longer hide a repeated request; a reply that repeats the previous one is asked to move on, inside the same allowance.

### Sol and Astra

Both receive the same addressee, cast and `service` from one engine context. Hires and payments skip the interpreter: the engine decides, the narrator tells it, and `resolution.agreement` states what acceptance means. The optional proposal `{"type":"agreement","npc":id,"accepted":true|false}` is honored when present and never required.

## Recovering an older save

`GET /saves/:id` and the next turn bring the save up to date with its own journal (`history.continuity` is the last turn already reflected):

1. The database finds up to 60 turns where work or company was on the table, or where the DM admitted a slip.
2. The engine reads only the scenes around the ten most telling ones, plus later mentions of whoever comes back (they may have left since).
3. People, place, agreement and last exchange are restored. A hire the player had only wished for is recovered only if the story itself called it settled. **Coins, items, quests, rewards, health, time and standing are never touched**, and the agreement is recorded as settled, so it cannot be charged again.
4. Everyone else from an old scene returns when the player calls them by name.

Undone (Retcon) turns and discarded branches are never evidence. Reading writes nothing; the next turn commits it. A second pass changes nothing: tested with 26 openings on fresh servers, and again between language changes, turns, a Retcon and a dismissal. If the journal cannot be read, the save opens exactly as before. No migration, no script and no access to anybody's save is needed: an affected player opens the game and goes on.

## Retcon

Undoing the hire returns the coins and removes the guide, and the journal does not bring him back. Undoing a later scene keeps him. Hiring again after a Retcon charges once.

## Safety

- No schema migration. New fields are optional (`history.continuity`, `history.held`, `npc.seenTurn`, `npc.unnamed`, `npc.service`, objective `auto` and `replaced`) and the previous engine ignores them. Checked with the engine at `9c5583b` opening, playing and exporting a save written by this one, so a rollback is safe.
- No new model call, no change to budgets, caps, models or reservations. Prompt budgets are unchanged and still enforced.
- Opening an ordinary save adds one bounded query, only while it is behind; per-turn reading takes well under a millisecond.

## Rollback

Branch `flare/rollback-solo-before-178` marks `9c5583b`, the last version before this change. Do not commit to it. To go back, revert the merge commit on `nova/solo-rpg` (never force-push); Cloudflare builds the reverted branch. Saves need nothing.

## Tests

`node solo/tests/server-clothing-check.mjs`: every quality, how people ask for it, quotes, wearing it.

`node solo/tests/server-shopping-voice-check.mjs`: purchases as people say them, honest answers, both languages mixed, and the DM's voice.

`node solo/tests/server-narrative-continuity-check.mjs`: synthetic, both languages, engine, service, D1, Retcon and a fake provider. It includes ten differently written hires played twice, live and as a journal that wrote nobody down, which must reach the same company.

## Shopping and the DM's voice (21 December, second pass)

Reported in play: a player looking for clothes was told what "the shop controls" could not do, and could not buy anything. Causes and fixes:

- Goods were ranked with labels in the save's language only. Somebody who plays in English and writes in Spanish made the narrator lose the clothes from its short list, and it denied they existed. Labels now count in both languages.
- A private note in the same line blocked every purchase. Now only a note that holds the purchase back does ("don't pay yet").
- "Le compro ropa a X", "I'll buy her…", "X, compro…" and "por 2 Mareas" are read. The player is never charged more than the figure they named.
- Nova's market and shop work (`c947988`, #184) is the base: a clothing shop with its keeper, a local catalogue, a saved quote with a confirm button and receipts without a model call. This adds the rest: other goods reach the narrator with real prices (`resolution.market`), and a refusal lists the closest ones.
- Clothes are in half the scenes of a story. Her catalogue opened on words as common as "quiero", "dónde" or "take" next to any garment ("quiero que Nell se ponga el vestido"). Now it needs a trade word, or wanting, needing or looking for a garment that is nobody's yet.
- The DM speaking as the program ("I can't deduct the money", "shop controls") is removed from the story. Measured on 20,000 published paragraphs: nothing legitimate was cut.
- Regression from #178, fixed: the clean answer to a private note was removed together with the bookkeeping.

### Clothes and boots by quality

Decided by Kafeii on 21 December: decent, practical, comfortable, lasting clothes cost 1 to 1½ Anchors, and the published 2 to 15 Anchors is high fashion. `lib/goods.mjs`:

- Working clothes: 5 Bits (price list, unchanged).
- Good everyday clothes: 1 Anchor. Cut to measure: 1½ Anchors.
- Fine: 2 Anchors. Formal: 6 Anchors. Goldwind salon: 15 Anchors. Great ports only.
- Harbor-make boots: 1 Tide. Good boots, proof make: 1 Anchor.
- Anything of 1 Anchor or more is quoted first and charged on the yes, unless the player named a figure.

The ends of the published ranges are read from the price list; 1, 1½ and 6 Anchors are game values. "Vestido" and "traje" change the garment, not the price. A stated figure buys the best quality it reaches. Goods are stored as save-local items, so the engine before this change still opens those saves.

**Still out:** the other goods with several published prices (swords, muskets, pistols, breastplates, padded jerkins, wine).

## Still open

1. **Not verified with the live models.** Paid calls need Kafeii's authorization. The first real session after deploying is the check.
2. **Reading prose has limits.** On 13,700 published Atlas paragraphs it proposed about forty names that are not Atlas entries: most are people, a few are things or epithets. A hire written in a way it does not know still leaves the person registered, and "X, lead the way" closes it without paying again.
3. **Improvised people who share a name with an Atlas figure are not registered**, on purpose. Letting the DM bring published people into a scene by itself needs a rule from Kafeii.
4. **Gifts and items narrated by an NPC are not granted.** That stays engine-owned (quests, market, inventory correction).
5. **Agreements have no end date.** A guide hired "for the day" stays until dismissed or until the story says goodbye.
6. **Retcon is still one step**, and a language or profile change still clears it.
7. **An emergency reply still spends the model call.** It costs the character nothing, but the provider was paid.
8. The journal shows nothing when somebody is recovered. If Kafeii wants a visible line, that is Nova's interface.
