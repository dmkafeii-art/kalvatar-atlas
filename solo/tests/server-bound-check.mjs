// Getting there. Owner screenshots, 24 and 25 December 2026: a guide proposed the shoe shop, a private note asked to
// arrive at once, and the player was still standing in the same street, with no button either.
import { engine, CHARACTER, makeCounter, world } from './server-helpers.mjs';
import { diceRoller } from '../server/lib/rng.mjs';
import { epochAt } from '../server/lib/calendar.mjs';
import { headedTo, agreesToGo, turnedVoice, saidBy } from '../server/lib/bound.mjs';

const E = engine(), W = world(), counter = makeCounter(), ok = counter.assert, NELL = 'local:nell', QUIET = 'The afternoon goes on around you, unhurried, and somebody laughs far away.';
let line = QUIET, speech = [], calls = 0;
const narrator = { id: 'script', live: false, async interpret() { calls++; return { proposal: { affordance: null, intent: 'test', check: null }, usage: {} }; }, async narrate() { calls++; return { proposal: { speaker: speech[0]?.npc || null, narration: line, speech, choices: [], proposals: [], summary: 'x' }, usage: {} }; } };
const play = (s, a) => E.playTurn({ state: structuredClone(s), action: typeof a === 'string' ? { type: 'free', text: a } : a, narrator, dice: diceRoller([10]) });
const where = s => s.lodging?.inside ? 'room' : s.history.publicInn ? 'hall' : s.history.clothingShop ? 'shop' : 'street', choice = id => ({ type: 'choice', choiceId: id });
const T = {
  es: { propose: 'Tu guía se acomoda la gorra. «Bueno, si ya terminamos, ¿qué les parece si vamos a la zapatería? Tengo en mente una con buenas botas.» Sonríe bajo la visera. La zapatería es la siguiente parada.',
    aside: 'Tu guía se encoge de hombros. «La zapatería cerró tarde ayer.» Luego mira el agua un buen rato.', chat: 'Hablamos un rato del puerto',
    notes: ['(quiero llegar a la zapatería YA)', '(Quiero llegar ya a la zapatería, sin más conversaciones)', '(todavía no hemos llegado a la zapatería)', '(¿podemos ir ya directo a la zapatería?)', 'DM: llévanos a la zapatería de una vez', '*la miro* (vamos a la zapatería)'],
    said: ['Vamos a la zapatería', '*le sonrío a Nell* Vamos a la zapatería, Nell', 'Nos levantamos y vamos directo a la zapatería', '«Vamos a la zapatería», digo'], yes: ['Sí, vamos', 'vamos', 'te sigo', 'adelante', 'sí'],
    stay: ['No quiero ir a la zapatería', '¿Vamos a la zapatería?', 'Mañana vamos a la zapatería', 'Si vamos a la zapatería, pagas tú', '(quiero llegar a un acuerdo con ella)', '(no quiero ir a la zapatería)', 'Sí, te escucho', 'La zapatería queda lejos'], smith: '(quiero llegar a la herrería ya)', dir: 'Llévanos a la zapatería ya' },
  en: { propose: 'Your guide settles the cap. "Well, shall we go to the shoe shop? I have one in mind with good boots." A smile under the brim. The shoe shop is the next stop.',
    aside: 'Your guide shrugs. "The shoe shop closed late yesterday." Then a long look at the water.', chat: 'We talk about the harbor for a while',
    notes: ['(I want to get to the shoe shop NOW)', "(we still haven't reached the shoe shop)", '(can we just go to the shoe shop already?)', 'GM: take us to the shoe shop'],
    said: ["Let's go to the shoe shop", "*I smile at Nell* Let's go to the shoe shop, Nell"], yes: ["Yes, let's go", "let's go", 'lead the way', 'yes'],
    stay: ["I don't want to go to the shoe shop", 'Shall we go to the shoe shop?', 'Tomorrow we go to the shoe shop', '(I want to get to know her)', 'Yes, I am listening'], smith: '(I want to get to the blacksmith now)', dir: 'Take us to the shoe shop now' },
};
for (const [lang, t] of Object.entries(T)) {
  const s = E.createState({ characterInput: CHARACTER, startId: 'goldwind', language: lang, origin: {}, epoch: epochAt(new Date('2026-12-19T15:00:00Z')) }), n = s.npcs[NELL];
  s.location = { placeId: n.placeId, siteId: n.siteId }; s.purse.bits = 900; n.met = true; n.status = 'companion'; s.party.companions.push(NELL); s.history.focus = NELL;
  line = t.propose; const offer = await play(s, t.chat); ok(offer.response.choices[0].id === 'shop:clothing', lang + ' a proposed place is the first button');
  line = t.aside; const mention = await play(s, t.chat); ok(mention.response.choices[0]?.id !== 'shop:clothing', lang + ' a place only mentioned is not');
  line = QUIET; const hall = (await play(s, choice('shop:inn'))).state, room = (await play(hall, choice('lodging:rent'))).state, from = { street: s, proposed: offer.state, hall, room };
  const purse = x => x.purse.bits, arrives = async (st, a, msg) => { calls = 0; const r = await play(st, a); ok(where(r.state) === 'shop' && calls === 0 && purse(r.state) === purse(st) && r.state.history.turns === st.history.turns + 1 && !r.state.npcs[NELL].offDuty, `${lang} ${msg}: ${a.text || a}`); ok(E.isLocalMarket(st, typeof a === 'string' ? { type: 'free', text: a } : a), lang + ' and no model is reserved: ' + (a.text || a)); return r; };
  for (const [k, st] of Object.entries(from)) {
    for (const x of [...t.notes, ...t.said]) await arrives(st, x, 'from the ' + k);
    await arrives(st, { type: 'direction', text: t.dir }, 'told to the DM from the ' + k);
    for (const x of t.stay) { const r = await play(st, x); ok(where(r.state) === where(st) && JSON.stringify(r.state.location) === JSON.stringify(st.location), `${lang} nobody moves from the ${k}: ${x}`); }
  }
  for (const x of t.yes) { await arrives(offer.state, x, 'agreed'); for (const st of [s, mention.state]) ok(where((await play(st, x)).state) === 'street', lang + ' agreeing to nothing goes nowhere: ' + x); }
  const leaves = (await arrives(room, t.notes[0], 'out of the room')).state; ok(leaves.lodging && !leaves.lodging.inside && !leaves.history.publicInn, lang + ' the room stays rented');
  ok(/bota|boots/i.test((await play(s, t.notes[0])).response.narration), lang + ' they asked for shoes, and it smells of leather');
  calls = 0; let r = await play(s, t.smith); ok(calls > 0 && r.response.action.kind !== 'ooc', lang + ' a place with no door in the engine is told as a scene, not answered as a note');
  // Every district by its own name.
  for (const m of E.affordances(s).filter(a => a.id.startsWith('move:') && a.available)) { const site = W.siteOf(s.location.placeId, m.id.slice(5)), name = (site.name || site.label)[lang];
    r = await play(s, lang === 'es' ? `(llévanos a ${name} ya)` : `(take us to ${name} now)`); ok(r.state.location.siteId === site.id, `${lang} to ${name}, got ${r.state.location.siteId}`); }
  // An open purchase is what "yes" answers.
  const shop = (await play(s, choice('shop:clothing'))).state, quote = (await play(shop, lang === 'es' ? 'Compro botas buenas' : 'I buy good boots')).state;
  r = await play(quote, lang === 'es' ? 'Lo compro' : "I'll take it"); ok(where(r.state) === 'shop' && purse(r.state) < purse(quote), lang + ' buying still buys');
}
// Whose line it is, when the prose turns to somebody else between two quotes.
{
  const s = E.createState({ characterInput: CHARACTER, startId: 'goldwind', language: 'es', origin: {}, epoch: epochAt(new Date('2026-12-19T15:00:00Z')) }), n = s.npcs[NELL], o = Object.values(s.npcs).find(x => x.id !== NELL && x.name.es && x.name.es.split(' ')[0] !== 'Nell');
  Object.assign(s, { location: { placeId: n.placeId, siteId: n.siteId } }); for (const x of [n, o]) { x.met = true; x.status = 'companion'; x.placeId = n.placeId; x.siteId = n.siteId; s.party.companions.push(x.id); }
  const first = o.name.es.split(' ')[0]; line = `${first} señala el paseo. «Tengo en mente una donde mirar botas para los dos.» Nell mira sus propios zapatos. «¿Para los dos? Ah, esto empieza a interesarme.» ${first} sonríe.`; speech = [{ index: 0, npc: o.id }, { index: 1, npc: o.id }];
  let r = await play(s, 'Los escucho a los dos'); ok(r.response.speech[0].id === o.id && r.response.speech[1].id === NELL, 'the second line is Nell\'s');
  line = line.replace('¿Para los dos? Ah, esto empieza a interesarme.', 'A ti también te hacen falta, Nell.'); r = await play(s, 'Los escucho a los dos'); ok(r.response.speech[1].id === o.id, 'spoken to Nell, so not by Nell'); speech = [];
}
ok(turnedVoice(' Didi mira a Nell. ', '«Vamos.»', [{ id: 'n', name: 'Nell' }, { id: 'd', name: 'Didi' }]) === null, 'two people in the beat: nothing is guessed');
for (const [x, y] of [[', pregunta Didi.', true], [' Didi dice, riendo.', true], [' —murmura Nell', true], [' "', false], [' Didi sonríe bajo la visera.', false]]) ok(saidBy(x) === y, 'who said it, in the prose: ' + x);
ok(headedTo('vamos a la zapatería y compro unas botas') === null && agreesToGo('Sí, pero antes hablemos') === null && agreesToGo('no, vamos') === null, 'lines that hold more than the walk keep their own reading');
console.log(counter.count + ' destination assertions passed');
