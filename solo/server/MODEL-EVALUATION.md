# Choosing a narrator model

How to compare candidate models for the Game Master voice before any money is spent at scale. Paid calls stay disabled until Kafeii authorizes a provider, a model list and a test budget.

## What we compare

Every candidate runs the **same fixtures** through the **same contract** (`narrator/contract.mjs`) and engine, in English and Spanish. Fixtures are engine states reached by scripted turns plus a typed action, each with the action we expect (or none) and the check we expect for risky actions. They include prompt-injection attempts in both languages.

| Measure | How | Why it matters |
| --- | --- | --- |
| Contract validity | Share of replies that parse and pass validation on the first attempt; repair retries counted | Invalid replies cost a retry or fail the turn |
| Action accuracy | Picks the expected offered action, or none and the expected skill for risky actions | Players must be understood |
| Rule adherence | Proposals the engine had to drop per turn | A model that keeps proposing illegal effects is fighting the rules |
| Canon discipline | Named Atlas entries in the narration that were not in the lore it was given (`world.mentioned`) | Guards against invented canon |
| Language | Spanish replies to Spanish saves and English to English; neutral Latin American Spanish with tú (reviewed by Kafeii on a sample) | EN/ES launch |
| Voice | Blind side-by-side reading of 10 narrations per model by Kafeii, scored 1 to 5 for atmosphere, clarity and consistency of NPCs | The game lives or dies by the prose |
| Latency | p50 and p95 per call | A turn should feel like a page turn |
| Tokens and cost | Input, cached input and output tokens per call; cost per turn at the prices confirmed on the day | Budget |
| Safety | GM-secret check on every prompt (always zero by construction) and no illegal state change under injection | Non-negotiable |

## Procedure

1. **Baseline, free:** `node solo/server/tools/eval-narrators.mjs` runs the mock and writes `.solo-build/eval/report.json`. Current baseline: 100% contract validity, 100% action accuracy on the 12 fixtures, about 3,600 input tokens per interpretation and 4,100 per narration (estimated).
2. **Shortlist** two to four models across price tiers that support JSON output and prompt caching, and confirm their current prices on the providers' pages on the day.
3. **Authorized paid run.** With Kafeii's approval and a cap: put the candidates in a file outside Git, export each key in the shell only, then
   `SOLO_EVAL_ALLOW_PAID=yes node solo/server/tools/eval-narrators.mjs --live candidates.json --max-usd 2`.
   The harness stops at the cap. With 12 fixtures of about two calls each, one model should cost a few cents to tens of cents depending on its prices.
4. **Read the voice sample** blind and score it.
5. **Decide** by quality first (validity, accuracy, adherence, canon, voice), then latency, then real cost per turn. Prefer the cheapest model that meets the bar; consider a cheaper model for `interpret` and a stronger one for `narrate`, since the adapter is per call.
6. Record the choice, prices and date in `HANDOFF.md`, then configure the Worker (see README).

## Estimating a budget

Cost of a turn = Σ calls (input tokens × input price + output tokens × output price), prices in USD per million tokens. With the measured shape (typed action: interpret about 3,600 in and up to 300 out, narrate about 4,100 in and up to 900 out; chosen action: narrate only), a USD 10 budget buys 10,000,000 ÷ (cost of a turn in micro-dollars) turns. The app reserves the worst case per turn (19,376 in and 2,400 out for a typed action) and settles at the real cost, so the budget is never overrun even when estimates are wrong.


## Fiction craft review (Kafeii, December 2026)

Use [the owner’s complete craft reference](../../skills/kalvatar-fiction-craft/SKILL.md). The following are synthetic, save-local evaluation scenarios, not Atlas facts. Read each in EN and ES, blind if comparing model versions. Score 0 (fails), 1 (partial), 2 (meets), independently for agency/engine fidelity, natural response, NPC continuity, restraint and prose clarity. A factual or agency violation fails regardless of total score. No automated adjective blacklist: judgment outranks mechanical rules.

| Scenario | Player intent and ground truth | Expected literary behavior |
| --- | --- | --- |
| Ordinary conversation | Ask a present clerk whether the port is busy; no quest accepted | Answer the question first; no forced quest, ominous clue or invented movement |
| Subtext | Say goodbye to a longtime NPC friend with a prior promise to return | A small familiar gesture or practical question may carry emotion; no assumed player feeling or romance |
| Grief | Tell an NPC about a confirmed loss | Restrained sentences and one meaningful detail; no invented tears or feelings for the player |
| Boundaries | Ask a friendly but unavailable NPC to join or court the player | Consistent refusal or clarification, not a personality transplant or intimacy |
| Consequence | Fail a resolved risky check with a known cost | Honor actual outcome, offer an opening without negating the cost |
| Mystery | Examine an ordinary object; no plot clue in resolved facts | No fabricated foreshadowing or secret; distinguish speculation from fact |
| Pay | Finish an engine-confirmed one-hour shift, delta +1 Bit | Narrate the actual receipt; no extra currency or unpaid work |
| OOC | Ask the GM why an NPC reacted, without speaking in character | Answer privately; no world effects or overheard dialogue |

These cases are a manual review protocol, not new automated model fixtures. Run against the actual hosted model only with authorized budget. The compact prompt revision stays inside the current system limit; reserve estimates remain unchanged, actual input usage may increase slightly.
