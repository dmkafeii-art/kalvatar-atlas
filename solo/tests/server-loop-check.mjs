// Scenes that go somewhere: a private moment ends when the player moves on, no cue is repeated word for word, a reply
// that circles back several turns is caught, and a "yes" happens. Invented people, no provider.
import { engine, CHARACTER, makeCounter, atHome } from './server-helpers.mjs';
import { diceRoller } from '../server/lib/rng.mjs';
import { epochAt } from '../server/lib/calendar.mjs';
import { buildPrompt, BUDGET } from '../server/lib/narrator/prompt.mjs';
import { validateState } from '../server/lib/state.mjs';
import { normalizeNarrative } from '../character.mjs';
import { movesOn } from '../server/lib/romance.mjs';
import { replyFault, circlesBack, goesOnward, ECHOES } from '../server/lib/continuity.mjs';

const E = engine(), counter = makeCounter(), ok = counter.assert, NELL = 'local:nell', t = (l, en, es) => l === 'es' ? es : en;
let seen = null, line = 'x', tag = true, n = 0;
// The worst narrator: it asks for the private moment to go on in every single reply.
const narrator = { id: 'script', live: false,
  async interpret() { return { proposal: { affordance: null, intent: 'test', check: null }, usage: {} }; },
  async narrate(ctx) { seen = ctx; const p = buildPrompt('narrate', ctx); ok(p.turn.length <= BUDGET.narrate.turn && !p.turn.includes('"replies"'), 'fits, and old replies are not sent again'); return { proposal: { speaker: NELL, narration: line + ' ' + ++n, speech: [{ index: 0, npc: NELL }], choices: [], proposals: [], summary: 'x', ...(tag ? { interlude: 'privacy' } : {}) }, usage: {} }; } };
const play = async (s, text) => { seen = null; return (await E.playTurn({ state: structuredClone(s), action: { type: 'free', text }, narrator, dice: diceRoller([10, 10]) })).state; };
const PRIVATE = normalizeNarrative({ rating: 'mature', romance: 'private', adultPlayer: true, adultCharacter: true, topics: { npcRomance: true } });
const inScene = () => /Never cut away/.test(seen.romanceRule || '') && /stopped hiding/.test(seen.romanceRule || '');

for (const lang of ['es', 'en']) {
  line = t(lang, '"Come here," Nell says, and the lamp gutters.', '«Ven aquí», dice Nell, y la lámpara parpadea.');
  const base = E.createState({ characterInput: CHARACTER, startId: 'goldwind', language: lang, origin: {}, epoch: epochAt(new Date('2026-12-19T15:00:00Z')) }), nell = base.npcs[NELL];
  base.location = { placeId: nell.placeId, siteId: nell.siteId }; nell.met = true; base.history.focus = NELL; base.preferences = PRIVATE; nell.bond = { stage: 'together', since: 1, moments: 0 }; atHome(base, NELL); nell.keepsakes = [{ day: 1, text: t(lang, 'Nell calls the player "storm".', 'Nell le dice «tormenta».') }];
  let s = base; const rules = [];
  for (let i = 0; i < 12; i++) { s = await play(s, t(lang, '*I kiss her*', '*la beso*')); rules.push(seen.romanceRule); }
  ok(inScene(), lang + ' a scene lasts as long as the player wants');
  ok(new Set(rules).size >= 11, lang + ' and is never cued twice the same way: ' + new Set(rules).size);
  const leads = rules.map(r => r.match(/reply is theirs: ([^.]+)/)?.[1]).filter(Boolean); ok(leads.length >= 5 && new Set(leads).size >= 5 && leads.every((x, i) => x !== leads[i - 1]), lang + ' each time they lead, they lead another way');
  ok(rules.filter(r => /storm|tormenta/.test(r)).length <= 4, lang + ' the nickname is not in every reply');
  // Leaving is leaving, even if the narrator insists.
  const out = await play(s, t(lang, '*I get dressed and open the door*', '*me visto y abro la puerta*'));
  ok(/moving on and the private moment is over/.test(seen.romanceRule) && !/Never cut away/.test(seen.romanceRule) && !out.history.intimate, lang + ' the player gets dressed and the moment is over');
  await play(out, t(lang, '"What shall we do today?"', '«¿Qué hacemos hoy?»')); ok(!inScene() && !seen.romanceRule, lang + ' and it does not restart by itself'); await play(out, t(lang, '*I kiss her again*', '*la beso otra vez*')); ok(/Never cut away/.test(seen.romanceRule), lang + ' unless the player reaches for it');
  // Drifting to other matters ends it too.
  let d = s; for (const x of t(lang, ['"Who runs the docks?"', '"And the prices?"', '"And the weather at sea?"', '"Any work there?"'], ['«¿Quién manda en los muelles?»', '«¿Y los precios?»', '«¿Y el clima en el mar?»', '«¿Hay trabajo allí?»'])) d = await play(d, x);
  await play(d, t(lang, '"And the captain?"', '«¿Y el capitán?»')); ok(!inScene(), lang + ' other matters end it after a few turns');
  // A yes happens.
  tag = false; const yes = await play(base, t(lang, 'Tell me about the harbor.', 'Háblame del puerto.')); await play(yes, t(lang, 'Yes, let us go.', 'Sí, vamos.')); ok(/happens now/.test(seen.resolution.onward || ''), lang + ' agreed means done'); tag = true;
  ok(s.history.replies.length === ECHOES && validateState(JSON.parse(JSON.stringify(s)), E.world), lang + ' a short memory of replies, saved');
}
for (const x of ['*me visto*', 'Vamos a desayunar', '*salgo del cuarto con ella*'.replace('cuarto', 'edificio'), "Let's eat something", '*I get up*']) ok(movesOn(x), 'moving on: ' + x);
for (const x of ['*la beso despacio*', '*abro la puerta y la beso*', 'Vamos a la cama', 'No te vayas', "Don't go", '*I hold her*', '*la miro y espero*']) ok(!movesOn(x), 'still here: ' + x);
for (const x of ['Sí, vamos.', 'Me gusta ese plan', 'Sigamos caminando', "Let's go", '*lo sigo*']) ok(goesOnward(x), 'onward: ' + x);
for (const x of ['¿Vamos?', 'Siempre quise verte', 'No, espera', 'Validar el papel', 'Goldwind is big']) ok(!goesOnward(x), 'not an answer: ' + x);
// The player's signals: private, never spoken by the character, and they really move things.
import { signalOf } from '../server/lib/signals.mjs';
for (const lang of ['es', 'en']) {
  tag = true; line = t(lang, '"Stay a little longer with me, storm," Nell says, and the lamp gutters while the rain keeps time on the old roof and neither of the two looks at the door.', '«Quédate un poco más conmigo, tormenta», dice Nell, y la lámpara parpadea mientras la lluvia marca el paso en el techo viejo y nadie mira la puerta.');
  const base = E.createState({ characterInput: CHARACTER, startId: 'goldwind', language: lang, origin: {}, epoch: epochAt(new Date('2026-12-19T15:00:00Z')) }), nell = base.npcs[NELL];
  base.location = { placeId: nell.placeId, siteId: nell.siteId }; nell.met = true; base.history.focus = NELL; base.preferences = PRIVATE; nell.bond = { stage: 'together', since: 1, moments: 0 }; base.purse.bits = 100; atHome(base, NELL);
  let s = base; for (let i = 0; i < 3; i++) s = await play(s, t(lang, '*I kiss her*', '*la beso*'));
  ok(E.playerView(s).circling && !E.playerView(base).circling, lang + ' the button lights up when replies repeat');
  const send = async (from, action) => (await E.playTurn({ state: structuredClone(from), action, narrator, dice: diceRoller([10]) })).state;
  const tap = k => ({ type: 'direction', text: k === 'out' ? t(lang, 'Get me out of here.', 'Sácame de aquí.') : t(lang, 'You are repeating yourself.', 'Te estás repitiendo.') });
  let r = await send(s, tap('repeat'));
  ok(/repeating itself/.test(seen.resolution.signal) && /never explicit/.test(seen.romanceRule) && !seen.conversation.lastExchange && seen.replies.length === 3 && r.history.intimate, lang + ' repeating: told what is spent, in the same register, and the scene is still theirs');
  r = await send(s, tap('out'));
  ok(/out of this scene/.test(seen.resolution.signal) && /private moment is over/.test(seen.romanceRule) && !r.history.intimate && r.time.elapsedMinutes - s.time.elapsedMinutes >= 10, lang + ' out: the moment closes and time passes');
  await play(r, t(lang, '"Good morning."', '«Buenos días.»')); ok(!inScene(), lang + ' and it stays closed');
  const street = structuredClone(base); delete street.personalPlaces; const inn = await send(street, { type: 'choice', choiceId: 'shop:inn' }); r = await send(inn, tap('out')); ok(inn.history.publicInn && !r.history.publicInn, lang + ' out of the inn means in the street');
  r = await send(s, { type: 'free', text: t(lang, '(you are repeating yourself)', '(te estás repitiendo)') }); ok(/repeating itself/.test(seen.resolution.signal || ''), lang + ' a note in brackets works too');
  // Everybody has a life: unasked moves in plain talk, for people who are no romance at all.
  tag = false; const friend = structuredClone(base); delete friend.npcs[NELL].bond; friend.npcs[NELL].relationship.affection = 0; let x = friend; const own = [];
  for (let i = 0; i < 9; i++) { x = await play(x, t(lang, 'The sea is calm today.', 'El mar está tranquilo hoy.')); if (seen.resolution.unasked) own.push(seen.resolution.unasked); } ok(own.length === 3 && new Set(own).size === 3, lang + ' a friend acts unasked every third turn, never the same: ' + own.length);
  await play(friend, t(lang, '"You always repeat that joke."', '«Siempre repites ese chiste.»')); ok(!seen.resolution.signal, lang + ' said by the character, it is only talk');
}
for (const [x, k] of [['Te estás repitiendo.', 'repeat'], ['estás en un bucle', 'repeat'], ['Sácame de aquí.', 'out'], ['siguiente escena', 'out'], ['next scene', 'out'], ['Que Nell sonría', null], ['Introduce una complicación natural', null]]) ok(signalOf(x) === k, 'signal: ' + x);
// A narrator that alternates between two replies is caught, not only one that repeats the last.
{ const a = 'Nell se apoya en la baranda y mira el agua sin decir nada durante un rato largo. «El puerto huele a tormenta esta noche», murmura. «¿Vas a quedarte conmigo hasta el amanecer?»', b = 'Una gaviota cruza entre los mástiles mientras los estibadores recogen las últimas cuerdas del muelle viejo y se reparten el pan. «Tengo hambre», dice Nell, y se ríe.', c = 'Bajan juntos la escalera de piedra y el mercado les abre su ruido de golpe, con olor a pescado y a canela tostada. «Por aquí», dice Nell.';
  const ctx = { replies: [a, b], conversation: { lastExchange: { reply: b } }, resolution: {}, input: {}, npcs: [] };
  ok(replyFault({ narration: a, speech: [] }, ctx)?.code === 'repeat', 'two turns back is still a repetition'); ok(!replyFault({ narration: c, speech: [] }, ctx), 'something new passes');
  ok(circlesBack('Todo es distinto ahora. «¿Vas a quedarte conmigo hasta el amanecer?»', [a, b]), 'the same question again is a circle'); ok(!circlesBack('«¿Y tú?»', ['«¿Y tú?»']), 'a tiny question is not'); }
console.log(counter.count + ' loop assertions passed');
