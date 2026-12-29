// What the player says between two adults keeps its meaning: a no, a question, a confidence, a memory. The person
// answers it in their own voice and does not forget it. Invented people; the GM is simulated. Nothing explicit.
import { engine, CHARACTER, makeCounter, atHome } from './server-helpers.mjs';
import { diceRoller } from '../server/lib/rng.mjs';
import { epochAt } from '../server/lib/calendar.mjs';
import { buildPrompt, BUDGET } from '../server/lib/narrator/prompt.mjs';
import { validateState } from '../server/lib/state.mjs';
import { normalizeNarrative } from '../character.mjs';
import { suggestive, boldNow, bluntWords, unwillingWords } from '../server/lib/romance.mjs';
import { refusesCloseness, lineHolds } from '../server/lib/intimate-voice.mjs';

const E = engine(), counter = makeCounter(), ok = counter.assert, NELL = 'local:nell', t = (l, en, es) => l === 'es' ? es : en;
// [line, what must still be there, whether it is something done now]
const KEEP = {
  es: [['"No quiero tener sexo esta noche, solo abrázame"', /No quiero .*esta noche, solo abrázame/, false], ['"Hoy no quiero que hagamos el amor. ¿Podemos hablar de tu hermano?"', /no quiero que .*hermano\?/, false], ['"¿Quieres que hagamos el amor?"', /¿Quieres que .+\?/, false],
    ['le pregunto si quiere hacer el amor', /le pregunto si quiere/, false], ['no la desnudo, solo la abrazo', /^no .*solo la abrazo$/, false], ['paro de follar y le pregunto si está bien', /^paro .*le pregunto si está bien$/, false], ['"Mañana hacemos el amor, hoy cuéntame qué te preocupa"', /Mañana .*hoy cuéntame qué te preocupa/, false],
    ['"Nunca he tenido sexo con nadie, estoy nervioso"', /Nunca he tenido .*estoy nervioso/, false], ['"¿Eras virgen? ¿Has tenido sexo antes?"', /¿Has tenido .+ antes\?/, false], ['la desnudo y le pregunto por la cicatriz de su hombro', /y le pregunto por la cicatriz de su hombro$/, true], ['me la follo contra la pared, y le digo "te amo, Nell"', /y le digo "te amo, Nell"$/, true], ['no digo nada y la desnudo', /^no digo nada y /, true], ['"No puedo dejar de pensar en hacerte el amor"', /./, true]],
  en: [['"I don\'t want to have sex tonight, just hold me"', /I don't want to .*tonight, just hold me/, false], ['"Do you want to have sex?"', /Do you want to .+\?/, false], ['I ask her if she wants to make love', /I ask her if she wants to/, false], ['I stop and don\'t undress her', /^I stop and don't/, false],
    ['"I have never had sex before, I\'m nervous"', /I have never .*before, I'm nervous/, false], ['"Tomorrow we make love. Tonight tell me what worries you"', /Tomorrow .*Tonight tell me what worries you/, false], ['I undress her and ask about the scar on her shoulder', /and ask about the scar on her shoulder$/, true]],
};
for (const lang of ['es', 'en']) for (const [line, keeps, now] of KEEP[lang]) {
  const all = [0, 1, 2].map(n => suggestive(line, lang, n));
  ok(all.every(x => x && keeps.test(x)), lang + ' keeps what was said: ' + line + ' → ' + all[0]);
  ok(boldNow(line) === now, lang + (now ? ' something done now: ' : ' only said, asked or refused: ') + line);
  if (now) ok(all.every(x => !bluntWords(x)), lang + ' and nothing explicit: ' + line);
}
ok(suggestive('*la fuerzo, no quiere tener sexo*', 'es') === null && unwillingWords('no quiere'), 'the other one’s no is never reworded');
for (const [line, no] of [['No quiero ir más lejos esta noche', true], ['prefiero no besarte todavía', true], ['me detengo', true], ['esta noche no, vamos más despacio', true], ["I'm not ready", true], ["Let's not make love tonight", true], ['No quiero parar de besarte', false], ['no puedo esperar a besarte', false], ['¿No quieres besarme?', false], ["I can't stop kissing you", false], ['No te vayas. Bésame', false], ['no sabes cuánto quiero besarte', false], ['Nunca he besado a nadie', false], ['camino para la cocina', false]]) ok(refusesCloseness(line) === no, (no ? 'a no: ' : 'not a no: ') + line);
ok(lineHolds('"Tengo miedo de perderte. ¿Tú qué sientes?"').join() === 'confidence,question', 'two things, in order');

const PRIVATE = normalizeNarrative({ rating: 'mature', romance: 'private', adultPlayer: true, adultCharacter: true, topics: { npcRomance: true } });
let seen = null, reply = {};
const narrator = { id: 'script', live: false, async interpret() { return { proposal: { affordance: null, intent: 'x', check: null }, usage: {} }; }, async narrate(ctx) { seen = ctx; const p = buildPrompt('narrate', ctx); ok(p.turn.length <= BUDGET.narrate.turn, 'fits'); return { proposal: { speaker: null, speech: [], choices: [], proposals: [], summary: 'x', narration: 'x', ...reply }, usage: {} }; } };
const play = async (state, text) => { seen = null; const r = await E.playTurn({ state: structuredClone(state), action: { type: 'free', text }, narrator, dice: diceRoller([10, 10, 10]) }); return validateState(JSON.parse(JSON.stringify(r.state)), E.world); };
for (const lang of ['es', 'en']) {
  const base = E.createState({ characterInput: CHARACTER, startId: 'goldwind', language: lang, origin: {}, epoch: epochAt(new Date('2026-12-19T15:00:00Z')) }), nell = base.npcs[NELL];
  base.location = { placeId: nell.placeId, siteId: nell.siteId }; nell.met = true; base.history.focus = NELL; base.preferences = PRIVATE; nell.bond = { stage: 'together', since: 1, moments: 0 }; atHome(base, NELL);
  const speak = { speaker: NELL, narration: t(lang, '"Come here," Nell says.', '«Ven aquí», dice Nell.'), speech: [{ index: 0, npc: NELL }], interlude: 'privacy' };
  reply = speak; let s = await play(base, t(lang, '*I have sex with her slowly*', '*tenemos sexo lento*'));
  ok(s.history.intimate, lang + ' the scene is under way');
  const asked = await play(s, t(lang, '*I kiss her* "What are you afraid of?"', '*la beso* "¿A qué le tienes miedo?"'));
  ok(/holds a question/.test(seen.romanceRule) && /How they answer:/.test(seen.romanceRule) && !/For this reply, if it fits|This reply is theirs/.test(seen.romanceRule), lang + ' a question comes before moods and beats');
  ok(asked.history.intimate, lang + ' and the scene goes on');
  const no = await play(s, t(lang, '"I don\'t want to have sex tonight, just hold me"', '"No quiero tener sexo esta noche, solo abrázame"'));
  ok(/said no to going further/.test(seen.romanceRule) && /When told no,/.test(seen.romanceRule) && !/Never cut away|add "interlude"|stopped hiding/.test(seen.romanceRule), lang + ' a no is a no');
  ok(/^"(?:I don't want|No quiero)/.test(seen.input.inCharacter) && !no.history.intimate && !no.npcs[NELL].bond.lastDay, lang + ' the GM reads it, and nothing private is kept even if the GM asked for it');
  ok(no.npcs[NELL].said.refusal, lang + ' remembered');
  // Said once, and part of them days later.
  reply = { ...speak, interlude: undefined }; let later = await play(base, t(lang, '"I love you, Nell. I\'m scared of losing you."', '"Te amo, Nell. Tengo miedo de perderte."'));
  ok(later.npcs[NELL].said.love && later.npcs[NELL].said.confidence && !/not forgotten/.test(seen.romanceRule), lang + ' answered now, remembered later');
  later.time.elapsedMinutes += 3 * 1440; delete later.history.desire;
  await play(later, t(lang, '*I kiss her*', '*la beso*')); ok(/not forgotten: the player first said they love this person/.test(seen.romanceRule || ''), lang + ' and days later it is still between them');
  ok(!JSON.stringify(later.npcs[NELL].said).match(/perder|losing/), lang + ' as a fact, not as a copy of their words');
  const friend = structuredClone(base); delete friend.npcs[NELL].bond; ok(!(await play(friend, t(lang, '"I\'m scared of the sea."', '"Tengo miedo del mar."'))).npcs[NELL].said, lang + ' only between two with a bond');
  const off = structuredClone(base); off.preferences = normalizeNarrative({ ...PRIVATE, romance: 'off' }); ok(!(await play(off, t(lang, '"I love you"', '"Te amo"'))).npcs[NELL].said && !seen.romanceRule, lang + ' romance off is off');
  // Two people, two ways of taking the same words.
  const as = async notes => { const x = structuredClone(s); x.npcNotes = { [NELL]: notes }; await play(x, t(lang, '"Not tonight."', '"Esta noche no."')); return seen.romanceRule.match(/When told no, ([^.]+)\./)[1]; };
  ok(await as(t(lang, 'She is proud.', 'Es orgullosa.')) !== await as(t(lang, 'She is shy.', 'Es tímida.')), lang + ' a proud and a shy person take a no differently');
}
console.log(counter.count + ' intimate voice assertions passed');
