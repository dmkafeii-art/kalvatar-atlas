# Solo RPG: d20 check odds (draft rules, for Kafeii's review)

Exact chances from `solo/rules.mjs`, by enumerating every die (`node solo/tools/check-odds.mjs` prints all three modes). Nothing here changes a rule. Recommendations wait for Kafeii's approval.

**Rules as retained:** d20 + attribute modifier (each character allocates −1, 0, +1, +1, +2, +3) + 2 if trained (up to four skills). Success is total ≥ DC on the ladder 10 / 13 / 16 / 19 / 22. Natural 1 and 20 are only flags. Advantage and disadvantage roll two d20 and keep the higher or lower.

## Normal checks

| Total modifier | Who | DC 10 | DC 13 | DC 16 | DC 19 | DC 22 |
| --- | --- | --- | --- | --- | --- | --- |
| −1 | weakest attribute, untrained | 50% | 35% | 20% | 5% | 0% |
| +0 | untrained | 55% | 40% | 25% | 10% | 0% |
| +1 | typical untrained, or trained in the weakest attribute | 60% | 45% | 30% | 15% | 0% |
| +2 | | 65% | 50% | 35% | 20% | 5% |
| +3 | best attribute untrained, or trained +1 | 70% | 55% | 40% | 25% | 10% |
| +4 | trained +2 | 75% | 60% | 45% | 30% | 15% |
| +5 | best attribute, trained (the ceiling) | 80% | 65% | 50% | 35% | 20% |

With advantage, DC 13 goes from 45% to 70% at +1, and from 65% to 88% at +5. With disadvantage, DC 13 at +1 falls to 20%.

## What the numbers say
1. **DC 22 is impossible below +2.** At a total of −1 to +1 a character cannot succeed even on a 20. Every character has four of their six attributes in that range when untrained (−1, 0, +1, +1).
2. **Training is worth +10 points**, less than one DC step (3). A trained specialist (+5) beats an untrained average character (+1) by 20 points at every DC.
3. **DC 13 is the authored default:** the satchel search, heavy cargo, negotiation, and social checks at neutral trust (10 at trust ≥2, 16 when trust is negative). An average untrained character fails it 55% of the time.
4. **Advantage is the biggest lever:** +20 to +25 points at DC 13–16. Disadvantage halves most chances.

## Options reviewed by Kafeii
- **A. DC 22:** keep it honest but never offer a 0% roll. The interpreter may only pick a DC the character can reach, and the check preview says "impossible". Or let a natural 20 succeed at a cost on any DC.
- **B. Profession weight:** keep +2 for the alpha (no save changes) and have the interpreter grant advantage for real preparation, the right tools or a companion's help. Or raise training to +3 (one DC step). That changes every existing save's odds and needs a rules version bump.
- **C. DC guidance:** DC 10 for ordinary uncertainty (60–80%), DC 13 for contested or skilled work, DC 16+ only with clear danger or opposition. Disadvantage only from explicit conditions, which the preview already shows.

## Implemented in v44

- Training remains +2; no character allocation, rules version, DC ladder, or natural-roll success rule changes.
- Use DC 10 for ordinary uncertainty, 13 for contested or skilled work, and 16+ only with concrete opposition or danger. The existing authored checks retain their DC so staged checks in saves do not change underneath the player. Ordinary dialogue and routine actions still do not roll.
- Advantage requires preparation, suitable tools or willing help present in the scene. Disadvantage requires an explicit circumstance, and a non-normal mode without a reason is normalized. Assessing the actual fictional reason remains the narrator's responsibility.
- Exact odds are calculated from the same server modifier as resolution and shown in both languages. An impossible authored check is unavailable; a typed impossible attempt or old pending zero-probability roll resolves with a short in-world obstacle, no die, no success or loss, and no elapsed time. Difficulty is not silently lowered.
