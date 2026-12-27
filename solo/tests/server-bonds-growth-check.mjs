// What people live through together counts: growth from encounters and journeys, once per step, and catch-up for old saves.
import { growBond, nextGrowth, recordSocialTurn, validateSocialContinuity } from '../server/lib/social-continuity.mjs';
import { practiceBonus, validatePractice } from '../server/lib/practice.mjs';
import { skillBonus, skillCheck } from '../character.mjs';
import { CHARACTER, makeCounter } from './server-helpers.mjs';
const c = makeCounter(), ok = c.assert, person = (t = 0, r = 0, a = 0) => ({ relationship: { trust: t, respect: r, affection: a } });
// An old save: hundreds of encounters, almost nothing on the card.
let n = person(1, 0, 3), b = { interactions: 503, journeys: 7 }; growBond(n, b, { companion: true, partner: true });
ok(n.relationship.trust === 7 && n.relationship.respect === 2 && n.relationship.affection === 9, 'a partner of 503 encounters: ' + JSON.stringify(n.relationship));
growBond(n, b, { companion: true, partner: true }); ok(n.relationship.trust === 7, 'granted once');
growBond(n, b, { companion: false }); growBond(n, b, { companion: true, partner: true }); ok(n.relationship.trust === 7 && n.relationship.affection === 9, 'parting and joining again pays nothing');
n = person(0, 1, 1); b = { interactions: 166, journeys: 5 }; growBond(n, b, { companion: true }); ok(n.relationship.trust === 5 && n.relationship.respect === 3 && n.relationship.affection === 4, 'a companion of 166: ' + JSON.stringify(n.relationship));
ok(nextGrowth(n, b, { companion: true }).trust.left === 220 - 166 && nextGrowth(n, b, { companion: true }).respect.by === 'journeys', 'the next step is known');
n = person(-2); b = { interactions: 500, journeys: 9 }; growBond(n, b, { companion: true }); ok(n.relationship.trust === -2, 'time alone does not mend broken trust');
n = person(); b = { interactions: 500, journeys: 0 }; growBond(n, b); ok(n.relationship.trust === 2 && n.relationship.affection === 1, 'a neighbor stays a neighbor'); 
n = person(); growBond(n, { interactions: 500, journeys: 0 }, { companion: true, affection: false }); ok(n.relationship.affection === 0, 'Atlas people keep their own hearts');
n = person(9, 9, 9); growBond(n, { interactions: 500, journeys: 50 }, { companion: true, partner: true }); ok(Object.values(n.relationship).every(x => x === 10), 'never past ten');
// Through a turn.
const save = { history: { turns: 5 }, party: { companions: ['a'] }, location: { placeId: 'x', siteId: null }, npcs: { a: { id: 'a', met: true, status: 'companion', relationship: { trust: 0, respect: 0, affection: 0 } } }, socialContinuity: { bonds: { a: { firstTurn: 1, lastTurn: 4, lastDay: 1, interactions: 14, journeys: 0, events: [] } }, ties: [] } }, next = structuredClone(save);
recordSocialTurn(save, next, { turn: 5, day: 1, spoken: [{ npc: 'a', index: 0 }], present: ['a'], beforePresent: ['a'], afterPresent: ['a'], closeness: () => ({ companion: true }) });
validateSocialContinuity(next); ok(next.npcs.a.relationship.trust === 2 && next.socialContinuity.bonds.a.events.some(e => e.kind === 'standing' && e.delta.trust === 2), 'the fifteenth encounter shows in the history');
// Practice adds to the roll.
const s = { practice: { stealth: 10, lore: 30 } }; ok(practiceBonus(s, 'stealth') === 1 && practiceBonus(s, 'lore') === 2 && practiceBonus(s, 'craft') === 0, 'steps');
ok(skillBonus(CHARACTER, 'stealth', 1).modifier === skillBonus(CHARACTER, 'stealth').modifier + 1 && skillCheck(CHARACTER, 'stealth', { practice: 2, rollD20: () => 10 }).total === skillCheck(CHARACTER, 'stealth', { rollD20: () => 10 }).total + 2, 'on the dice');
let bad = 0; for (const practice of [{ flying: 3 }, { stealth: 31 }, { stealth: 0 }, []]) try { validatePractice({ practice }, () => { throw new Error('x'); }); if (!Array.isArray(practice)) bad++; } catch {} ok(!bad, 'tampered practice');
console.log(c.count + ' bond growth assertions passed');
