// People under age: never a romance, never a target, never a guest in the rented room, and nothing private while they
// are here. The owner's own characters stay locked by name. Synthetic saves only; no provider call.
import { engine, CHARACTER, makeCounter, atHome } from './server-helpers.mjs';
import { diceRoller } from '../server/lib/rng.mjs';
import { epochAt } from '../server/lib/calendar.mjs';
import { normalizeNarrative } from '../character.mjs';
import { readsYoung, isYoung, romancePossible, bondOf, setBond, bluntWords } from '../server/lib/romance.mjs';
import { canFight } from '../server/lib/fight.mjs';
import { validateState } from '../server/lib/state.mjs';

const E = engine(), counter = makeCounter(), ok = counter.assert, NELL = 'local:nell', KID = 'local:didi';
for (const n of ['Parece un chico de 14 años.', 'aparenta unos quince años', 'parece de catorce', 'She looks about fourteen.', 'passes for a boy of 14']) ok(readsYoung('', n), 'seems young: ' + n);
for (const n of ['Parece diez años menor.', 'She looks ten years younger than she is.', 'parece que son las 10 de la noche', 'Looks 30 years old.', 'parece una fila de 12 personas', 'Parece tener 45 años']) ok(!readsYoung('', n), 'not an age under eighteen: ' + n);

let seen = null, reply = {};
const narrator = { id: 'script', live: false,
  async interpret() { return { proposal: { affordance: null, intent: 'test', check: null }, usage: {} }; },
  async narrate(ctx) { seen = ctx; return { proposal: { speaker: null, choices: [], proposals: [], summary: 'x', narration: 'x', ...reply }, usage: {} }; } };
const play = (state, action) => { seen = null; return E.playTurn({ state: structuredClone(state), action: typeof action === 'string' ? { type: 'free', text: action } : action, narrator, dice: diceRoller([10, 10, 10]) }); };
for (const lang of ['en', 'es']) {
  const t = (en, es) => lang === 'es' ? es : en;
  let s = E.createState({ characterInput: CHARACTER, startId: 'goldwind', language: lang, origin: {}, epoch: epochAt(new Date('2026-12-19T15:00:00Z')) });
  const nell = s.npcs[NELL]; s.location = { placeId: nell.placeId, siteId: nell.siteId }; nell.met = true; s.purse.bits = 500;
  s.preferences = normalizeNarrative({ rating: 'mature', romance: 'private', adultPlayer: true, adultCharacter: true, topics: { npcRomance: true } });
  nell.status = 'companion'; s.party.companions.push(NELL); nell.bond = { stage: 'together', since: 1, moments: 0 };
  // Nothing in this save says how old the guide is, and an old save may even hold a bond.
  s.npcs[KID] = { ...structuredClone(nell), id: KID, name: { en: 'Didi', es: 'Didi' }, role: { en: 'guide', es: 'guía' }, memory: [], bond: { stage: 'together', since: 1, moments: 2 } };
  s.party.companions.push(KID); s.history.focus = KID;
  const kid = s.npcs[KID];
  ok(isYoung(s, kid) && !romancePossible(s, kid) && bondOf(s, kid) === null && !setBond(s, kid, 'together', 3), lang + ' locked by name');
  kid.memory = [{ day: 3, text: t('She turned 18 and is an adult now.', 'Cumplió 18 años y ya es adulta.') }];
  ok(!romancePossible(s, kid), lang + ' and no birthday changes it'); kid.memory = [];
  ok(!canFight(s, kid) && canFight(s, nell), lang + ' not a target');
  validateState(s, E.world);
  // The young person is spoken to: no romance reaches the DM, and the DM is told it is not allowed.
  await play(s, t('"Didi, I love you." *I kiss her*', '"Didi, te amo." *la beso*'));
  ok(!/sensual|desire by suggestion|Longing/.test(seen.romanceRule || '') && seen.npcs.find(n => n.id === KID).identity.romanceAllowed === false && !seen.npcs.find(n => n.id === KID).bond, lang + ' no romance rule for them');
  // A couple with the young person in the scene.
  s.history.focus = NELL;
  await play(s, t('"Nell, I love you." *I kiss her*', '"Nell, te amo." *la beso*'));
  ok(/family company/.test(seen.romanceRule) && !/sensual, never explicit/.test(seen.romanceRule), lang + ' the couple waits: ' + seen.romanceRule);
  await play(s, t('*Nell, I want to have sex with you*', '*Nell, quiero tener sexo contigo*'));
  ok(!bluntWords(seen.input.inCharacter), lang + ' nothing blunt in front of them: ' + seen.input.inCharacter);
  reply = { speaker: NELL, narration: t('"Stay," says Nell.', '«Quédate», dice Nell.'), speech: [{ index: 0, npc: NELL }], interlude: 'privacy', aftermath: t('Later, the lamp is out.', 'Más tarde, la lámpara está apagada.') };
  const kept = await play(s, t('*I take her hand, Nell*', '*le tomo la mano a Nell*'));
  ok(!kept.response.interlude && !kept.state.history.intimate && !kept.response.choices.some(c => c.id === 'romance:fade'), lang + ' no private scene with them here'); reply = {};
  // The rented room is for the couple; the young person is not offered as a guest.
  let inn = (await play(s, { type: 'choice', choiceId: 'shop:inn' })).state; inn = (await play(inn, { type: 'choice', choiceId: 'lodging:rent' })).state;
  ok(inn.lodging.guestId === NELL, lang + ' the partner shares the room'); inn = (await play(inn, { type: 'choice', choiceId: 'lodging:leave' })).state;
  const ways = E.affordances(inn).filter(a => a.id.startsWith('lodging:')).map(a => a.id);
  ok(ways.includes('lodging:return:' + NELL) && !ways.some(id => id.includes(KID)), lang + ' ways up: ' + ways.join(' '));
  // Without them, everything between adults is as it was.
  const two = structuredClone(s); delete two.npcs[KID]; two.party.companions = [NELL]; atHome(two, NELL);
  await play(two, t('"Nell, I love you." *I kiss her*', '"Nell, te amo." *la beso*'));
  ok(/never explicit/.test(seen.romanceRule), lang + ' adults alone are unchanged');
}
console.log(counter.count + ' young people assertions passed');
