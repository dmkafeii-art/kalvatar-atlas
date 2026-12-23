// Games at the inn: one roll, fair odds, any stake, all day long. Synthetic people only.
import { engine, world, CHARACTER, makeCounter } from './server-helpers.mjs';
import { diceRoller } from '../server/lib/rng.mjs';
import { epochAt } from '../server/lib/calendar.mjs';
import { validateState } from '../server/lib/state.mjs';
const E = engine(), W = world(), counter = makeCounter(), ok = counter.assert, NELL = 'local:nell', pick = (l, en, es) => l === 'es' ? es : en;
let seen = null;
const narrator = { id: 'script', live: false, async interpret() { return { proposal: { affordance: null, intent: 'x', check: null }, usage: {} }; }, async narrate(c) { seen = c; return { proposal: { narration: 'x.', speaker: null, choices: [], proposals: [], summary: 'x' }, usage: {} }; } };
const play = async (s, a, die = 20, more = {}) => { const r = await E.playTurn({ state: structuredClone(s), action: typeof a === 'string' ? { type: 'free', text: a } : a, narrator, dice: diceRoller([die]), ...more }); if (r.state) validateState(r.state, E.world); return r; };
for (const lang of ['en', 'es']) {
  const s = E.createState({ characterInput: CHARACTER, startId: 'goldwind', language: lang, origin: {}, epoch: epochAt(new Date('2026-12-19T15:00:00Z')) }), n = s.npcs[NELL];
  n.met = true; n.status = 'companion'; s.party.companions.push(NELL); s.location = { placeId: n.placeId, siteId: n.siteId }; s.purse.bits = 100; s.time.elapsedMinutes = 660;
  ok(!E.affordances(s).some(a => a.id.startsWith('game:')), lang + ' no table in the street');
  const inn = (await play(s, { type: 'choice', choiceId: E.affordances(s).find(a => a.available && a.shopVerb === 'enter' && a.venueKind === 'inn').id })).state; inn.history.focus = NELL;
  const games = E.affordances(inn).filter(a => a.id.startsWith('game:')); ok(games.map(g => g.id).join() === 'game:nine-ports:5,game:nine-ports:50,game:council:5,game:council:50,game:nine-ports:0', lang + ' the games of the Heartland');
  const bet = { type: 'choice', choiceId: 'game:nine-ports:5' };
  const won = await play(inn, bet, 20), lost = await play(inn, bet, 1);
  ok(won.state.purse.bits === 105 && lost.state.purse.bits === 95 && won.response.check.success && !lost.response.check.success, lang + ' even money, by the dice');
  ok(seen.resolution.authored.includes(pick(lang, 'You lose the game and pay 5 Bits', 'Pierdes la partida y pagas 5 Olas')), lang + ' the DM knows how it ended');
  const mod = won.response.check.modifier; ok(Math.abs((21 - (won.response.check.dc - mod)) / 20 - 0.5) <= 0.1, lang + ' about even');
  const fun = await play(inn, { type: 'choice', choiceId: 'game:nine-ports:0' }); ok(fun.state.purse.bits === 100 && seen.resolution.authored.includes('Nell'), lang + ' for fun, with Nell');
  // In words.
  for (const [line, delta] of pick(lang, [['*we play a game of Nine Ports and I bet 10 Bits*', 10], ['"Shall we play a game of Nine Ports?"', 0], ['*I play a round of Council*', 0], ['*I bet 1 Tide on a game of Nine Ports*', 10]], [['*jugamos una partida de Nueve Puertos y apuesto 10 Olas*', 10], ['"¿Jugamos una partida de Nueve Puertos?"', 0], ['*juego una partida de cartas*', 0], ['*apuesto 1 Marea en una partida de Nueve Puertos*', 10]])) { const r = await play(inn, line); ok(r.response.check && r.state.purse.bits === 100 + delta, lang + ' played: ' + line + ' ' + r.state.purse.bits); }
  for (const line of pick(lang, ['"You play with my heart."', '"Tomorrow we play a game of Nine Ports."', '*I bet 900 Bits on a game of Nine Ports*', '"Do we bet 10 Bits on a game of Nine Ports?"', '"You look handsome."'], ['"Juegas con mi corazón."', '"Mañana jugamos una partida de Nueve Puertos."', '*apuesto 900 Olas en una partida de Nueve Puertos*', '"¿Apostamos 10 Olas en una partida de Nueve Puertos?"', '"Te ves apuesto."'])) { const r = await play(inn, line); ok(!r.response.check && r.state.purse.bits === 100, lang + ' not played: ' + line); }
  // All day, any stake, everything in the purse.
  let t = inn; for (let i = 0; i < 12; i++) t = (await play(t, bet, 20)).state; ok(t.purse.bits === 160, lang + ' twelve in a row');
  const rich = structuredClone(inn); rich.purse.bits = 11373; ok((await play(rich, pick(lang, '*I bet 5 Anchors on a game of Nine Ports*', '*apuesto 5 Anclas en una partida de Nueve Puertos*'), 20)).state.purse.bits === 11873, lang + ' a big bet');
  const allIn = pick(lang, '*I bet everything on a game of Nine Ports*', '*apuesto todo en una partida de Nueve Puertos*'); ok((await play(rich, allIn, 20)).state.purse.bits === 22746 && (await play(rich, allIn, 1)).state.purse.bits === 0, lang + ' double or nothing');
  const old = structuredClone(inn); old.gaming = { day: 1, bets: 3 }; ok((await play(old, bet, 20)).state.purse.bits === 105, lang + ' a save from the first version plays on');
  const poor = structuredClone(inn); poor.purse.bits = 3; ok(!E.affordances(poor).find(a => a.id === bet.choiceId).available, lang + ' only with the coins to pay');
  // A roll the player throws: the stake said in words survives the pause.
  const wait = await play(inn, pick(lang, '*I bet 7 Bits on a game of Nine Ports*', '*apuesto 7 Olas en una partida de Nueve Puertos*'), 20, { deferChecks: true }); ok(wait.pending?.selected === 'game:nine-ports:7', lang + ' waits for the dice');
  ok((await play(inn, wait.pending.action, 20, { resume: wait.pending })).state.purse.bits === 107, lang + ' and settles that stake');
  // The room itself, from the tavern tables.
  await play(inn, pick(lang, '*we sit down at a table*', '*nos sentamos a una mesa*')); ok(seen.tableRoll && W.tableRows('heartland', 'inn').some(r => r.text[lang] === seen.tableRoll.text) && /not canon/.test(seen.tableRoll.source), lang + ' the common room has something going on');
}
for (const r of ['northern-frontier', 'heartland', 'southern-wilds', 'icy-expanse']) ok(W.tableRows(r, 'inn').length > 15 && W.tableRows(r, 'inn').every(x => x.kind === 'procedural'), r + ' common rooms');
console.log(counter.count + ' table game assertions passed');
