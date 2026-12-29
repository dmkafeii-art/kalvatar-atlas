// Coming back to a paused moment, and pausing it, in the words people use. The player's pause is only lifted by the
// player, and only if the other person wants it too. Invented people; the GM is simulated. Nothing explicit.
import { engine, CHARACTER, makeCounter, atHome } from './server-helpers.mjs';
import { diceRoller } from '../server/lib/rng.mjs';
import { epochAt } from '../server/lib/calendar.mjs';
import { buildPrompt, BUDGET } from '../server/lib/narrator/prompt.mjs';
import { validateState } from '../server/lib/state.mjs';
import { normalizeNarrative } from '../character.mjs';
import { asksToResume, refusesCloseness, lineHolds } from '../server/lib/intimate-voice.mjs';

const E = engine(), counter = makeCounter(), ok = counter.assert, NELL = 'local:nell', t = (l, en, es) => l === 'es' ? es : en;
const YES = ['¿Seguimos donde lo dejamos?', 'Quiero retomar lo nuestro', '*la beso* "Ahora sí, te deseo"', 'Cambié de opinión, quiero estar contigo esta noche', 'Nell, ven a la cama conmigo', '¿Todavía quieres que intimemos?', 'Me gustaría que me desnudes', 'Quiero pasar la noche contigo', 'Quiero que volvamos a intimar', 'Sigamos con lo de anoche', 'Quítame el vestido', '*la beso despacio* "Ya estoy lista"',
  'Shall we pick up where we left off?', 'I changed my mind, I want you tonight', 'Come to bed with me', 'I want to be intimate with you', "I'd like to go further", 'Can we continue what we started?', '*I kiss her* "I\'m ready now"', "Let's spend the night together", 'I want you to undress me', 'Help me out of this dress'];
const NO = ['Sí', 'Yes', 'Te amo', 'Abrázame', '*la beso*', 'Hold me', 'I love you', 'Ya estoy lista', "I'm ready now", 'Mañana seguimos donde lo dejamos', 'I want to be intimate with you tomorrow', 'Después de cenar quiero retomar lo nuestro', 'Quiero estar contigo, solo dormir abrazados', 'Come to bed, just to sleep', 'Ven a la cama, tengo sueño', 'No quiero retomar la intimidad', "I don't want to pick up where we left off", 'Me gustó lo de anoche', 'Soñé que intimamos', 'Quiero besarte, pero no más', 'I want to go further but not tonight', 'No sé si quiero seguir donde lo dejamos', 'Quiero seguir hablando de tu padre', "Let's continue to the harbor", 'If we were alone I would want to be intimate'];
for (const x of YES) ok(asksToResume(x), 'an invitation: ' + x);
for (const x of NO) ok(!asksToResume(x), 'not an invitation: ' + x);
ok(asksToResume('Ahora sí quiero', { heard: '¿Quieres un beso, entonces?' }) && !asksToResume('Ahora sí quiero', { heard: '¿Quieres más sopa, cariño?' }), 'a short yes means what was being talked about');
for (const x of ['Mejor otro día', 'No me siento cómoda', 'Solo quiero dormir', '¿Podemos parar?', 'Necesito tiempo', 'No estoy de humor', 'Hasta aquí', 'Can we just cuddle?', "I'm not in the mood", "I'd rather sleep", 'I need a minute', "That's enough"]) ok(refusesCloseness(x), 'a pause: ' + x);
for (const [x, y] of [['Espera un momento', true], ['Estoy cansada', true], ['Wait', true], ["I'm not sure", true], ['Te he estado esperando toda la noche', false], ['No me hagas esperar', false], ["I can't wait", false], ['No pares', false]]) ok(refusesCloseness(x, { going: true }) === y, (y ? 'enough in the middle of it: ' : 'not a pause: ') + x);
ok(!refusesCloseness('Estoy cansada') && !refusesCloseness('Wait here'), 'and nothing of the kind in ordinary talk');
for (const x of ['Más despacio', 'Slow down', 'Vas muy rápido']) ok(!refusesCloseness(x, { going: true }) && lineHolds(x, { going: true }).includes('pace'), 'slower is not stop: ' + x);

const PRIVATE = normalizeNarrative({ rating: 'mature', romance: 'private', adultPlayer: true, adultCharacter: true, topics: { npcRomance: true } });
let seen = null, reply = {};
const narrator = { id: 'script', live: false, async interpret() { return { proposal: { affordance: null, intent: 'x', check: null }, usage: {} }; }, async narrate(ctx) { seen = ctx; ok(buildPrompt('narrate', ctx).turn.length <= BUDGET.narrate.turn, 'fits'); return { proposal: { speaker: null, speech: [], choices: [], proposals: [], summary: 'x', narration: 'x', ...reply }, usage: {} }; } };
const play = async (state, text) => { seen = null; const r = await E.playTurn({ state: structuredClone(state), action: { type: 'free', text }, narrator, dice: diceRoller([10, 10, 10]) }); return validateState(JSON.parse(JSON.stringify(r.state)), E.world); };
for (const lang of ['es', 'en']) {
  const base = E.createState({ characterInput: CHARACTER, startId: 'goldwind', language: lang, origin: {}, epoch: epochAt(new Date('2026-12-19T15:00:00Z')) }), nell = base.npcs[NELL];
  base.location = { placeId: nell.placeId, siteId: nell.siteId }; nell.met = true; base.history.focus = NELL; base.preferences = PRIVATE; nell.bond = { stage: 'together', since: 1, moments: 0 }; atHome(base, NELL);
  const answer = { speaker: NELL, narration: t(lang, '"Come here," Nell says.', '«Ven aquí», dice Nell.'), speech: [{ index: 0, npc: NELL }] }, agrees = { ...answer, interlude: 'privacy' };
  reply = agrees; const going = await play(base, t(lang, '*I have sex with her slowly*', '*tenemos sexo lento*')); ok(going.history.intimate, lang + ' under way');
  const slower = await play(going, t(lang, '"Slow down."', '"Más despacio."')); ok(slower.history.intimate && !slower.npcs[NELL].said?.refusal && /slow down now and stay there/.test(seen.romanceRule), lang + ' slower: the scene goes on, at that pace');
  const paused = await play(going, t(lang, '"Not tonight."', '"Esta noche no."')); ok(paused.npcs[NELL].said.refusal.paused && !paused.history.intimate, lang + ' paused');
  ok(!(await play(paused, t(lang, '*I kiss her*', '*la beso*'))).history.intimate, lang + ' a kiss alone does not lift it');
  for (const line of [t(lang, '"Shall we pick up where we left off?"', '"¿Seguimos donde lo dejamos?"'), t(lang, '"I want to make love to you"', '"Quiero hacerte el amor"'), t(lang, '*I undress her*', '*la desnudo*')]) {
    const back = await play(paused, line); ok(back.history.intimate && !back.npcs[NELL].said.refusal.paused && /answers as themselves/.test(seen.romanceRule), lang + ' both want it: ' + line);
  }
  // The other person's yes may take a reply.
  reply = answer; let asked = await play(paused, t(lang, '"Come to bed with me."', '"Ven a la cama conmigo."')); ok(!asked.history.intimate && asked.npcs[NELL].said.refusal.paused, lang + ' asking is not enough by itself');
  reply = agrees; ok((await play(asked, t(lang, '*I kiss her*', '*la beso*'))).history.intimate, lang + ' and it need not be asked twice');
  reply = answer; let cold = asked; for (let i = 0; i < 3; i++) cold = await play(cold, t(lang, '"What a quiet evening."', '"Qué noche tan tranquila."'));
  reply = agrees; ok(!(await play(cold, t(lang, '*I kiss her*', '*la beso*'))).history.intimate, lang + ' but an old question does not stay open');
  ok(!(await play(asked, t(lang, '"Better not, not tonight."', '"Mejor no, esta noche no."'))).npcs[NELL].said.refusal.asked, lang + ' and a new no closes it');
}
console.log(counter.count + ' resume scene assertions passed');
