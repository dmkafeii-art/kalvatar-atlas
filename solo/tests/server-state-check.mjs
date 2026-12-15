// Save state schema, calendar and dice: validation rejects tampering, saves round-trip, time follows the Atlas's
// bells and watches, and the same seed and version always give the same dice.
import { world, engine, CHARACTER, makeCounter } from './server-helpers.mjs';
import { validateState, migrateState, STATE_SCHEMA_VERSION, LIMITS, DRAFT, starterInventory } from '../server/lib/state.mjs';
import { clockAt, timeOfDay, epochAt, OPENING_MINUTE } from '../server/lib/calendar.mjs';
import { turnDice, newSeed, canonical } from '../server/lib/rng.mjs';

const counter = makeCounter(), ok = counter.assert;
const W = world(), E = engine();
const epoch = epochAt(new Date('2026-12-14T15:00:00Z'));
const fresh = (over = {}) => E.createState({ characterInput: CHARACTER, origin: {}, startId: 'goldwind', language: 'en', epoch, ...over });
const rejects = (fn, label) => { let failed = false; try { fn(); } catch { failed = true; } ok(failed, label); };

// A new save.
const s = fresh();
ok(s.schemaVersion === STATE_SCHEMA_VERSION && s.worldVersion === W.worldVersion, 'versions recorded');
ok(s.location.placeId === 'goldwind' && s.location.siteId === 'sovereign-harbor', 'Goldwind start at the Sovereign Harbor');
ok(s.health.max === DRAFT.maxHealth(CHARACTER.attributes) && s.health.current === s.health.max, 'draft health from endurance');
ok(s.purse.bits === DRAFT.startingPurseBits && s.inventory.length === 6 && s.inventory.find(i=>i.id==='gear:rations')?.qty===2, 'draft purse and six starting gear stacks');
ok(Object.values(s.npcs).every(n => n.saveLocal && !n.met && n.entry === null), 'scenario people are save-local and unmet');
ok(s.time.epoch.year === 175 && s.time.epoch.ordinal === 348, 'epoch is the Atlas date at creation');
ok(JSON.stringify(validateState(JSON.parse(JSON.stringify(s)), W)) === JSON.stringify(s), 'JSON round trip');
for (const k of ['character', 'health', 'purse', 'inventory', 'location', 'time', 'party', 'npcs', 'factions', 'quests', 'discovered', 'events', 'history']) ok(k in s, `state has ${k}`);

const low=starterInventory(()=>0), high=starterInventory(()=>0.999);
ok(low.some(i=>i.id==='gear:boots') && high.some(i=>i.id==='gear:sandals'), 'varied footwear');
ok(low.some(i=>i.id==='gear:spoon') && high.some(i=>i.id==='gear:button'), 'varied trinkets');
ok(E.affordances(s).some(a=>a.id==='drop:gear:dagger'&&a.outcome.effects[0].qty===1), 'discard removes one starting item');
const legacy=structuredClone(s);delete legacy.character.sex;delete legacy.character.orientation;legacy.inventory=[];ok(validateState(legacy,W)===legacy,'legacy save remains valid without starter grant');

// Origins come from the public catalog.
ok(fresh({ origin: { people: 'dwarves', homeland: 'anvil-reach', faith: W.lore.religions[0].id } }).character.origin.people === 'dwarves', 'valid origin');
rejects(() => fresh({ origin: { people: 'fae' } }), 'unplayable people refused');
rejects(() => fresh({ origin: { homeland: 'atlantis' } }), 'unknown homeland refused');
rejects(() => fresh({ origin: { faith: 'goldwind' } }), 'a place is not a faith');
rejects(() => fresh({ startId: 'castia' }), 'Castia cannot be started');
rejects(() => fresh({ startId: 'not-a-place' }), 'unknown start refused');
rejects(() => fresh({ characterInput: { ...CHARACTER, attributes: { ...CHARACTER.attributes, might: 3 } } }), 'attribute allocation enforced');
ok(fresh({ startId: 'duskmire-haven' }).location.placeId === 'duskmire-haven', 'a candidate start without a scenario works');

// Tampering is caught on load.
const tamper = (label, fn) => { const t = structuredClone(s); fn(t); rejects(() => validateState(t, W), label); };
tamper('negative purse', t => { t.purse.bits = -1; });
tamper('fractional purse', t => { t.purse.bits = 1.5; });
tamper('huge purse', t => { t.purse.bits = LIMITS.bits + 1; });
tamper('unknown item', t => { t.inventory.push({ id: 'x', itemId: 'pl-99-99', name: { en: 'x', es: 'x' }, qty: 1, source: 'x' }); });
tamper('zero quantity', t => { t.inventory.push({ id: 'pl-6-1', itemId: 'pl-6-1', name: { en: 'x', es: 'x' }, qty: 0, source: 'x' }); });
tamper('unknown place', t => { t.location.placeId = 'castia'; });
tamper('unknown site', t => { t.location.siteId = 'secret-vault'; });
tamper('health over max', t => { t.health.current = t.health.max + 1; });
tamper('unknown condition', t => { t.health.conditions.push('invincible'); });
tamper('forged training', t => { t.character.trained = ['persuasion', 'deception']; });
tamper('forged attributes', t => { t.character.attributes.might = 9; });
tamper('companion not in party state', t => { t.party.companions.push('local:oswin'); });
tamper('four companions', t => { t.party.companions = ['a', 'b', 'c', 'd']; });
tamper('relationship out of range', t => { t.npcs['local:nell'].relationship.trust = 99; });
tamper('npc memory too long', t => { t.npcs['local:nell'].memory = Array.from({ length: LIMITS.npcMemory + 1 }, (_, i) => ({ turn: i, text: 'x' })); });
tamper('canon npc without entry', t => { t.npcs['x'] = { ...t.npcs['local:nell'], id: 'x', saveLocal: false, entry: 'nobody' }; });
tamper('unknown faction', t => { t.factions['no-such-faction'] = { standing: 1 }; });
tamper('discovered unknown ref', t => { t.discovered.push({ ref: 'goldwind#/sections/999', kind: 'atlas', turn: 1 }); });
tamper('event not save-local', t => { t.events.push({ id: 'e', turn: 1, placeId: 'goldwind', text: 'x', saveLocal: false }); });
tamper('summary too long', t => { t.history.summary = 'x'.repeat(LIMITS.summary + 1); });
tamper('negative time', t => { t.time.elapsedMinutes = -5; });
tamper('bad status', t => { t.status = 'immortal'; });
rejects(() => migrateState({ ...s, schemaVersion: STATE_SCHEMA_VERSION + 1 }), 'newer saves refused');
ok(migrateState(s) === s, 'current saves pass through');

// Calendar: bells by day, watches by night (bells-and-watches).
const tod = h => timeOfDay(h * 60);
ok(tod(6).phase === 'day' && tod(6).bell === 1 && !tod(6).half, 'first bell at 6');
ok(tod(11).bell === 3 && tod(11).half, 'the half after the third is 11');
ok(tod(12).noon && tod(12).bell === 4, 'noon is the fourth bell');
ok(tod(17).bell === 6 && tod(17).half, '17 is the half after the sixth');
ok(tod(18).phase === 'night' && tod(18).watch === 'lamp' && tod(18).glass === 1, 'lamp watch from the evening bell');
ok(tod(22).watch === 'deep' && tod(22).glass === 1, 'deep watch from 22');
ok(tod(0).watch === 'deep' && tod(0).glass === 3 && tod(0).deepStroke, 'the deep stroke in the third glass');
ok(tod(2).watch === 'grey' && tod(5).glass === 4, 'grey watch 2 to 6');
const k0 = clockAt(epoch, 0);
ok(k0.month === 9 && k0.day === 24 && k0.time.hour * 60 === OPENING_MINUTE && k0.dayOfStory === 1, 'opening at the second bell');
const k1 = clockAt(epoch, 24 * 60);
ok(k1.day === 25 && k1.cycle === (k0.cycle + 1) % 10 && k1.dayOfStory === 2, 'a day later, next day of the Cycle');
const late = clockAt(epoch, 30 * 24 * 60);
ok(late.stillDay || late.year === 176, 'the year runs into the Still Days and on');
const year = clockAt({ ...epoch, ordinal: 365 }, 24 * 60);
ok(year.year === 176 && year.ordinal === 1 && year.month === 0 && year.day === 1 && year.saveLocal, 'Eo 1st of 176 EC is save-local');
rejects(() => clockAt(epoch, -1), 'no negative clock');

// Dice: server-owned, deterministic per (seed, save, version), uniform enough.
const seed = newSeed();
const a = await turnDice(seed, 's_x', 3), b = await turnDice(seed, 's_x', 3), d = await turnDice(seed, 's_x', 4);
ok(JSON.stringify(a) === JSON.stringify(b), 'same version, same dice (retries cannot reroll)');
ok(JSON.stringify(a) !== JSON.stringify(d), 'next version, new dice');
ok(JSON.stringify(a) !== JSON.stringify(await turnDice(newSeed(), 's_x', 3)), 'another seed, other dice');
const tally = new Array(21).fill(0);
for (let v = 1; v <= 400; v++) for (const n of await turnDice(seed, 's_y', v, 8)) tally[n]++;
ok(tally[0] === 0 && tally.slice(1).every(x => x > 100 && x < 220), `d20 faces roughly even (${tally.slice(1).join(',')})`);
let bad = false; try { await turnDice('nope', 's', 1); } catch { bad = true; } ok(bad, 'invalid seed refused');
ok(canonical({ b: 1, a: [2, { d: 1, c: 2 }] }) === '{"a":[2,{"c":2,"d":1}],"b":1}', 'canonical JSON');

console.log(`${counter.count} state assertions passed`);
