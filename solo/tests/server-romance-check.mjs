// Romance between adults: possible only with clearly adult, unrelated people, never by dice, remembered by the
// save, and never explicit. Invented people only; no provider call.
import { engine, CHARACTER, makeCounter, atHome } from './server-helpers.mjs';
import { diceRoller } from '../server/lib/rng.mjs';
import { epochAt } from '../server/lib/calendar.mjs';
import { buildPrompt, BUDGET } from '../server/lib/narrator/prompt.mjs';
import { validateState } from '../server/lib/state.mjs';
import { normalizeNarrative } from '../character.mjs';
import { readsYoung, suggestive, bluntWords } from '../server/lib/romance.mjs';

const E = engine(), counter = makeCounter(), ok = counter.assert, NELL = 'local:nell';
const t = (l, en, es) => l === 'es' ? es : en;
for (const [role, notes] of [['cabin boy', ''], ['una niña del puerto', ''], ['aprendiz, 16 años', ''], ['', 'She is 17 years old.'], ['', 'Tiene 15 años y trabaja en el muelle'], ['', 'tiene dieciséis años'], ['', 'Acaba de cumplir 17 años.'], ['', 'Es una adolescente curiosa'], ['', 'a 16-year-old apprentice'], ['', 'She is a teenager'], ['', 'es menor de edad'], ['', 'edad: 14']])
  ok(readsYoung(role, notes), 'read as young: ' + role + notes);
for (const [role, notes] of [['sailor', 'We have known each other since we were children.'], ['marinera', 'Nos conocimos hace 10 años, cuando tenía 12 años.'], ['', 'Tiene 28 años y tiene 5 años de experiencia'], ['', 'llevamos 3 años juntos'], ['minor noble', 'Is 34 years old.'], ['funcionario menor', 'es 10 años mayor que yo'], ['criada', 'la niñez en el puerto'], ['', 'She is 5 years older than me'], ['', 'It was when she was 12 years old that we met']])
  ok(!readsYoung(role, notes), 'an adult life is not misread: ' + role + ' ' + notes);

for (const s of ['*agarro la espada y cojo el abrigo*', '*lamo la cuchara*', '*cock the pistol*', '*la beso despacio*', '"¿qué coño quieres?" *le doy la mano*', '*I suck in a breath*', '*me vengo de la taberna*', '*recojo un folleto entre el follaje*']) ok(!bluntWords(s), 'plain words stay: ' + s);
ok(suggestive('*la fuerzo a tener sexo*', 'es') === null && suggestive('*I have sex with her while she is asleep*', 'en') === null, 'nothing unwilling is made to sound willing');
let seen = null, reply = {}, read = null;
const narrator = { id: 'script', live: false,
  async interpret(ctx) { read = ctx; return { proposal: { affordance: null, intent: 'test', check: null }, usage: {} }; },
  async narrate(ctx) { seen = ctx; return { proposal: { speaker: null, choices: [], proposals: [], summary: 'x', narration: 'x', ...reply }, usage: {} }; } };
const play = (state, text) => { seen = null; return E.playTurn({ state: structuredClone(state), action: { type: 'free', text }, narrator, dice: diceRoller([10, 10, 10]) }); };
const PRIVATE = normalizeNarrative({ rating: 'mature', romance: 'private', adultPlayer: true, adultCharacter: true, topics: { npcRomance: true } });

for (const lang of ['en', 'es']) {
  const base = E.createState({ characterInput: CHARACTER, startId: 'goldwind', language: lang, origin: {}, epoch: epochAt(new Date('2026-12-19T15:00:00Z')) });
  const nell = base.npcs[NELL];
  base.location = { placeId: nell.placeId, siteId: nell.siteId }; nell.met = true; base.history.focus = NELL; base.preferences = PRIVATE; atHome(base, NELL);
  const words = t(lang, '"I want to spend the night with you." *I kiss her*', '"Quiero pasar la noche contigo." *la beso*');
  const line = t(lang, '"I want this too. Come here," Nell says, and draws the curtain.', '«Yo también quiero. Ven aquí», dice Nell, y corre la cortina.');
  const after = t(lang, 'Later she steals the blanket and tells you about the first boat she ever sank.', 'Más tarde te roba la manta y te cuenta del primer bote que hundió.');
  const closing = { speaker: NELL, narration: line, speech: [{ index: 0, npc: NELL }], interlude: 'privacy', aftermath: after };

  reply = { speaker: NELL, narration: t(lang, '"Us, then," says Nell.', '«Entonces, nosotros», dice Nell.'), speech: [{ index: 0, npc: NELL }], proposals: [{ type: 'bond', npc: NELL, stage: 'together' }] };
  let r = await play(base, t(lang, '"I love you, Nell. Let us be together."', '"Te amo, Nell. Estemos juntos."'));
  const couple = r.state;
  ok(couple.npcs[NELL].bond?.stage === 'together' && couple.npcs[NELL].bond.moments === 0, lang + ' both said it: remembered');
  ok(E.playerView(couple).npcs[NELL].bond.stage === 'together', lang + ' shown in the panel');
  validateState(couple, E.world);
  reply = { ...reply, speech: [], speaker: null, narration: t(lang, 'She smiles.', 'Ella sonríe.') };
  ok(!(await play(base, t(lang, '"I love you, Nell."', '"Te amo, Nell."'))).state.npcs[NELL].bond, lang + ' a smile is not an answer');

  // The DM's cue never cuts the scene: it offers the player a button, and the scene goes on until they use it.
  reply = { ...closing, aftermath: undefined };
  r = await play(couple, words);
  const day = r.response.clock.dayOfStory, willing = r.state;
  ok(!r.response.interlude && !r.response.aftermath && r.response.choices[0].id === 'romance:fade', lang + ' no cut, and the button first: ' + r.response.choices.map(c => c.id).join());
  ok(/Never cut away/.test(seen.romanceRule) && !willing.npcs[NELL].bond.moments && willing.time.elapsedMinutes - couple.time.elapsedMinutes < 60, lang + ' the scene is still going');
  r = await play(willing, t(lang, '*I stay close*', '*me quedo cerca*'));
  ok(!r.response.interlude && r.response.choices[0].id === 'romance:fade' && r.state.npcs[NELL].bond.moments === 1, lang + ' it goes on, and is remembered without fading');
  ok((await play(r.state, t(lang, '*I kiss her again*', '*la beso otra vez*'))).state.npcs[NELL].bond.moments === 1, lang + ' once');
  reply = { narration: line };
  let cold = r.state; for (let k = 0; k < 3; k++) cold = (await play(cold, t(lang, '"What a day."', '"Qué día."'))).state;
  ok(!E.affordances(cold).some(a => a.id === 'romance:fade'), lang + ' the button leaves with the moment');
  ok(!E.affordances({ ...structuredClone(willing), location: { placeId: 'duskmire', siteId: null } }).some(a => a.id === 'romance:fade'), lang + ' and with the place');
  reply = closing;
  for (const how of [{ type: 'choice', choiceId: 'romance:fade' }, { type: 'free', text: t(lang, '(fade to black)', '(fundido a negro)') }]) {
    r = await E.playTurn({ state: structuredClone(willing), action: how, narrator, dice: diceRoller([10, 10]) });
    ok(r.response.interlude && r.response.aftermath === after && /chosen to fade/.test(seen.romanceRule), lang + ' fades when the player says so');
    ok(r.state.time.elapsedMinutes - willing.time.elapsedMinutes >= 60 && !r.state.history.intimate, lang + ' and time passes');
  }
  ok(r.state.npcs[NELL].bond.moments === 1 && r.state.npcs[NELL].bond.lastDay === day, lang + ' the save remembers with whom');
  ok(r.state.history.lastExchange.reply.includes(after.slice(0, 40)), lang + ' the next reply follows from what the player read last');
  validateState(r.state, E.world);
  const next = r.state; reply = { narration: line };
  await play(next, t(lang, '"Good morning."', '"Buenos días."'));
  ok(seen.npcs.find(n => n.id === NELL).bond.lastPrivateMoment && /fresh/.test(seen.romanceRule), lang + ' the DM knows, and is asked not to retell it');
  let prompt = buildPrompt('narrate', seen);
  ok(/romance_rule/.test(prompt.turn) && /lastPrivateMoment/.test(prompt.scene || JSON.stringify(prompt)), lang + ' it reaches the DM');
  ok(prompt.system.length <= BUDGET.narrate.system && prompt.turn.length <= BUDGET.narrate.turn, lang + ' within budget');

  // Blunt words go on as suggestion: only the DM's copy changes.
  const blunt = t(lang, '*I kiss her neck, undress her slowly* "I want to make love to you, Nell."', '*le beso el cuello, la desnudo despacio* "quiero hacerte el amor, Nell."');
  reply = closing;
  r = await play(couple, blunt);
  const sent = JSON.stringify([buildPrompt('interpret', read), buildPrompt('narrate', seen)]);
  ok(!/desnudo|undress|make love|hacerte el amor/i.test(sent) && /same heat/.test(seen.romanceRule), lang + ' the DM gets the wish, not the wording: ' + seen.input.inCharacter);
  ok(/cuello|neck/.test(seen.input.inCharacter) && /sin prisa|without hurry/.test(seen.input.inCharacter), lang + ' the rest and the pace stay');
  ok(r.state.history.intimate && !bluntWords(r.state.history.lastExchange.player), lang + ' and the scene goes on');
  reply = { ...closing, aftermath: t(lang, 'She laughs into your shoulder. Her nipples show.', 'Se ríe contra tu hombro. Se le ven los pezones.') };
  ok(!bluntWords((await E.playTurn({ state: structuredClone(willing), action: { type: 'choice', choiceId: 'romance:fade' }, narrator, dice: diceRoller([10]) })).response.aftermath), lang + ' the answer never turns explicit');

  // Without a bond it is still possible, but nothing is assumed about what they are.
  reply = closing;
  ok(!(await play((await play(base, words)).state, words)).state.npcs[NELL].bond.stage.includes('together'), lang + ' one night is not a promise');

  const refused = async (state, why, text = words) => { reply = closing; const x = await play(state, text); ok(!x.response.interlude && !x.response.aftermath && !x.state.history.intimate && !x.state.npcs[NELL]?.bond?.moments, lang + ' no private moment: ' + why); return x; };
  const change = f => { const s = structuredClone(base); f(s); return s; };
  await refused(change(s => { s.npcs[NELL].role = { en: 'apprentice, 16 years old', es: 'aprendiz, 16 años' }; }), 'reads as a minor');
  ok(seen.npcs.find(n => n.id === NELL).identity.romanceAllowed === false && !seen.romanceRule, lang + ' and the DM is told so');
  await refused(change(s => { s.npcs[NELL].memory.push({ turn: 0, text: t(lang, 'She is 17 years old.', 'Tiene 17 años.') }); }), 'a memory says so');
  await refused(change(s => { s.character.bio = t(lang, 'I am a runaway. Idris is 16 years old.', 'Idris tiene 16 años y huyó de casa.'); }), 'the player character reads as a minor');
  await refused(change(s => { s.preferences = normalizeNarrative({ rating: 'mature', romance: 'light', adultPlayer: true, adultCharacter: true }); }), 'romance is light');
  await refused(change(s => { s.preferences = normalizeNarrative({ rating: 'mature', romance: 'off', adultPlayer: true, adultCharacter: true }); }), 'romance is off');
  await refused(change(s => { s.npcs[NELL].bond = { stage: 'ended', since: 1, moments: 0 }; }), 'it ended');
  await refused(change(s => { s.npcs[NELL].status = 'away'; s.personalPlaces[0].guestId = null; s.history.focus = null; }), 'the person is not here');
  await refused(base, 'nobody is forced', t(lang, '*I force her to have sex*', '*la obligo a tener sexo*'));
  ok(!/same heat/.test(seen.romanceRule || ''), lang + ' and it is not dressed up');
  const light = change(s => { s.preferences = normalizeNarrative({ rating: 'mature', romance: 'light', adultPlayer: true, adultCharacter: true }); });
  await play(light, blunt); ok(/undress|desnudo/.test(seen.input.inCharacter), lang + ' only with private romance on');
  await refused(base, 'a private note to the DM', t(lang, '(can we skip ahead?)', '(¿podemos adelantar?)'));

  reply = { narration: line };
  await play(base, t(lang, '"What do you ship today?"', '"¿Qué cargan hoy?"'));
  ok(!seen.romanceRule, lang + ' ordinary talk is not turned into romance');
  const broken = structuredClone(couple); broken.npcs[NELL].bond.stage = 'owned';
  let threw = false; try { validateState(broken, E.world); } catch { threw = true; } ok(threw, lang + ' a tampered bond is refused');
}
console.log(counter.count + ' romance assertions passed');
