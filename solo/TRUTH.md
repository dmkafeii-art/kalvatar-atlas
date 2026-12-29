# One truth per save: architecture audit (28 December 2026)

Asked by Kafeii: why the story and the real state of the game keep drifting apart, and why the GM falls into loops.
Written by Flare. It does not touch the intimacy rules or the narrative director.

## What was happening

1. **The GM read its own mistakes as facts.** After a turn, the prose, its summary and its notes went into the save's memory. A false sentence ("you arrive at the docks", "you pay her") that no guard caught was read back on the next turn as history, and built upon. This is the engine of the loops; the phrases were only where it showed.
2. **Guards were one per phrase, scattered.** Each looked for one kind of slip, at a different point of the turn. The general review (`narrator/review.mjs`) did detect payments, hours and items that were not real, but only marked them in a private record.
3. **Who is where lived in a dozen fields** (`status`, `offDuty`, `sceneApart`, the party, room guests, counters, story places, focus, last exchange), each written by its own feature. Nothing checked that they agreed.
4. **A refusal was silent.** When a false payment or arrival was cut, the player was not told why nothing happened, so they asked again.
5. **Corrections did not last.** "No, she is my sister" got an apology, was not written down, and the wrong line stayed in memory.
6. **Loops were detected by wording.** Asking for the same thing in other words started the count again.

## What decides now

| Matter | Source of truth | Who may change it |
| --- | --- | --- |
| Place and interior | `location`, one interior at most (`truth.mjs` `interiorOf`) | An engine action |
| Time | `time.elapsedMinutes` | An engine action, or the small bounded drift that already existed |
| Who is present | the engine's `npcsHere`, kept consistent by `settleTruth` | An engine action, or somebody taking their leave in prose that passed the gate |
| Coins and things | `purse`, `inventory` | An engine action or a validated bill, wage or agreement |
| Commitments | `debts`, `services`, the notebook | Their own validated paths, and the player |
| The conversation | `focus`, `lastExchange`, `replies`, `recent` | Gives way to all of the above |

- **`truth.mjs`** names every way two fields can disagree and settles each by that order of authority. Every turn passes through one door (`playTurn`), which settles the save before it is read and before it is kept.
- **`gate.mjs`** reads the final prose, the summary and the GM's notes against what the engine committed, before they are shown, read for people or promises, or remembered. A sentence saying the player arrived, went in, paid, was paid, packed something, or that days went by or it is another hour, when none of it happened, is removed. If the player had asked for exactly that, one plain line says so ("Nothing has been charged yet"), and the real way there becomes the first button.
- In the talk beside the story, the GM cannot say it fixed something that did not change.
- **Corrections** about the story are written in the notebook as the player's own words, and the line they correct stops being kept as fact. Coins, items, hours and presence are not taken from a correction: they have their own repairs.
- **Loops** are counted by the act and what it is about, in the same scene, with nothing changed (`request-stall.mjs`).

There are no new AI calls and nothing was added to the prompts.

## Measured

`node solo/tests/truth-soak.mjs 200 6` plays six games of 200 turns, same seeds, with a GM who lies in about a third of them:

| In 1,200 turns | Before | After |
| --- | --- | --- |
| False sentences shown | 206 | 0 |
| False sentences kept in memory | 204 | 0 |
| Turns with a contradiction in the save | 8 | 0 |
| True sentences cut | 0 | 0 |
| Calls to the model | 1,333 | 1,342 |

The GM told about 260 lies in each run. Neither column counts answers beside the story about prices or absent people: the GM may explain what things cost. The games part ways once the prose differs, which is why the calls are not identical; the gate itself makes none.

`solo/tests/server-truth-soak-check.mjs` runs with the other checks: games of 100, 300 and 500 turns in both languages (1,800 turns) with conversations, partings, reunions, purchases and travel, plus the gate sentence by sentence, corrections still read a hundred turns later, and old saves with five of the contradictions of `truth.mjs` planted (the other rules are only covered by the long games).

## Dead ends (added the same day)

The other half of the loops: the player asks for something ordinary that no list has, the GM may not invent the sale, so it sends them to the next stall. `wants.mjs` and `namedAgain` answer instead of the GM within two tries: an offer with its price, an arrival, or a plain no. Check: `server-no-dead-ends-check.mjs`.

## Shared private scenes (Nova, same day)

A paid room may have an optional `secondGuestId`, written only by the explicit two-companion return action. It describes who is physically inside, never permission for romance. Clear it when the room shuts or a guest goes away; keep the other guest if still present. An active shared moment keeps optional `history.intimate.participants` (the two NPC IDs). The truth pass closes the moment if the present cast differs or the place ceases to be private. `closeness.mjs` remains the authority for opening, continuing and closing a romantic moment; no new required fields on old saves.

## Improvised identities (Nova)

An exact invalid lexical name is never a new named actor. Legacy unestablished generic records with such names are quarantined by the truth pass, retaining IDs and memories while removing them from the present cast and derived social relationships. Unnamed real strangers, relatives, player-confirmed identities and people with commitments are protected. A view may apply the repair to a copy; the next normal turn persists it. This does not edit earlier journal text.

## Old saves

No migration and no new required field. A save that disagrees with itself is settled the next time it is played; coins, things, party and journal are not touched. False lines that are already in an old save's memory are not hunted down: they age out, or the player corrects them.

## What it does not do

- `fiction.mjs` tells what a sentence is about before anything is cut: the moon of a painting, the price of a necklace beside a kiss, a remembered night. New literary cases go there and in `server-gate-fiction-check.mjs`, both sides of the rule.
- It reads plain statements in English and Spanish. A lie told in an unusual way can still get through; when unsure, the gate lets the line stand.
- The numbers above come from a simulated GM, not from the real model.
- It does not judge what people in the story say: they may lie, boast or be wrong.
- Routines told in several stages are not checked for place. Travel between islands is, since 28 December: a crossing ends only where the engine sailed.

**To add a rule:** a new kind of false claim goes in `gate.mjs` with a lie in `truth-soak.mjs`; a new field about people or places gets a rule in `truth.mjs`. Please do not add another guard inside `playTurn`.
