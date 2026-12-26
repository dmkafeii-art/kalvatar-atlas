// "¿Por qué no sale la familia de Didi?" (owner, 25 December): whoever the story said lives in a house is in it.
import assert from 'node:assert/strict';
import { engine, CHARACTER } from './server-helpers.mjs';
import { diceRoller } from '../server/lib/rng.mjs';
import { epochAt } from '../server/lib/calendar.mjs';
import { kinTold } from '../server/lib/household.mjs';

const E = engine(); let checks = 0, seen = null;
const ok = (v, m) => { checks++; assert.ok(v, m); }, eq = (a, b, m) => { checks++; assert.deepEqual(a, b, m); };
const dm = narration => ({ id: 's', live: false, async interpret() { return { proposal: { affordance: null, intent: 'x', check: null }, usage: {} }; }, async narrate(c) { seen = c; return { proposal: { narration, speaker: null, speech: [], choices: [], proposals: [], summary: 'x' }, usage: {} }; } });
const run = (s, text, narration = 'The kettle sings and the stairs creak somewhere above.', extra = {}) => { seen = null; return E.playTurn({ state: structuredClone(s), action: { type: 'free', text }, narrator: dm(narration), dice: diceRoller([10]), ...extra }); };
const make = language => { const s = E.createState({ characterInput: CHARACTER, startId: 'goldwind', language, origin: {}, epoch: epochAt(new Date('2026-12-19T15:00:00Z')) }), n = s.npcs['local:nell']; s.location = { placeId: n.placeId, siteId: n.siteId }; n.met = true; n.status = 'companion'; s.npcs['local:scene:1'] = { ...structuredClone(n), id: 'local:scene:1', name: { en: 'Didi', es: 'Didi' }, role: { en: 'Guide', es: 'Guía' }, memory: [] }; s.party.companions.push(n.id, 'local:scene:1'); s.history.focus = 'local:scene:1'; return s; };
const T = {
  es: { ask: 'Le pregunto a Didi por su casa', told: 'Didi baja la voz. «Es un pretendiente de mi hermana Merit. Mamá lleva noches preocupada por la renta.»', go: 'Didi, vamos a tu casa', roles: ['Hermana de Didi', 'Madre de Didi'], leave: 'Nos vamos', again: 'Vamos a casa de Didi', call: 'Saludo a la mamá de Didi', dead: 'Didi baja la voz. «Mi madre murió hace años. Vivo con mi abuela.»', gran: ['Abuela de Didi'], note: /contestan/ },
  en: { ask: 'I ask Didi about her house', told: 'Didi lowers her voice. “He is after my sister Merit. Mom has been worried about the rent for nights.”', go: "Didi, let's go to your house", roles: ["Didi's mother", "Didi's sister"], leave: 'We leave', again: "We go to Didi's house", call: "I greet Didi's mother", dead: 'Didi lowers her voice. “My mother died years ago. I live with my grandmother.”', gran: ["Didi's grandmother"], note: /answer/ },
};
for (const lang of ['es', 'en']) {
  const t = T[lang], s = make(lang), told = (await run(s, t.ask, t.told)).state;
  const home = await run(told, t.go), at = home.state.history.storyPlace, folk = st => (st.history.storyPlace?.folk || []).map(id => st.npcs[id].role[lang]).sort();
  eq(folk(home.state), t.roles, lang + ' the family is home'); eq(at.folk.map(id => home.state.npcs[id].name.en).filter(n => n === 'Merit').length, 1, lang + ' Merit by her name');
  ok(at.folk.every(id => seen.npcs.some(n => n.id === id)), lang + ' the DM can play them'); ok(seen.npcs.some(n => n.id === 'local:nell') && seen.npcs.some(n => n.id === 'local:scene:1'), 'with the party'); ok(t.note.test(seen.localScene.spatialFacts), 'and is told to');
  const stay = await run(home.state, lang === 'es' ? 'Los saludo a todos' : 'I greet them all'); eq(folk(stay.state), t.roles, 'they stay'); ok(at.folk.every(id => seen.npcs.some(n => n.id === id)));
  const out = await run(stay.state, t.leave); await run(out.state, lang === 'es' ? 'Miro el mar' : 'I look at the sea'); ok(!seen.npcs.some(n => at.folk.includes(n.id)), lang + ' they do not follow');
  const again = await run(out.state, t.again); eq(folk(again.state), t.roles, lang + ' and are there on return'); eq(Object.values(again.state.npcs).filter(n => n.name.en === 'Merit').length, 1, 'one Merit');
  // A visit that began before this change, under its old name, with the family only in the journal.
  const old = structuredClone(home.state); for (const id of at.folk) delete old.npcs[id];
  Object.assign(old.history, { storyPlace: { turn: at.turn, placeId: at.placeId, siteId: at.siteId, name: lang === 'es' ? { en: 'Tu casa', es: 'Tu casa' } : { en: 'Your house', es: 'Your house' }, npc: null }, replies: [], lastExchange: null, focus: 'local:scene:1', sceneApart: [] });
  const rows = [{ turn: 1, text: '', narration: t.told, end: null }], late = await run(old, lang === 'es' ? 'Esperamos' : 'We wait', undefined, { recallPerson: async w => rows.filter(r => r.narration.toLowerCase().includes(w)) });
  eq(folk(late.state), t.roles, lang + ' an ongoing visit is filled'); ok(late.state.history.storyPlace.folk.every(id => seen.npcs.some(n => n.id === id)));
  // Called by the player, though the story never spoke of her.
  const quiet = (await run(s, t.again)).state; eq(folk(quiet), [], lang + ' nobody is invented'); const called = await run(quiet, t.call); eq(folk(called.state).length, 1, lang + ' she comes when greeted');
  const hers = (await run((await run(s, t.ask, lang === 'es' ? '«Mi hermano Tomás es marinero», dice Nell. Didi sonríe y mira el agua.' : '“My brother Thomas is a sailor,” says Nell. Didi smiles at the water.')).state, t.go)).state; eq(folk(hers), [], lang + ' Nell speaks of her own family');
  const gone = (await run((await run(s, t.ask, t.dead)).state, t.go)).state; eq(folk(gone), t.gran, lang + ' the dead stay dead');
}
// "No me deja salir de la casa con Nell" (owner, 25 December): out in any words, with whoever they said.
const OUT = {
  es: { alone: ['Salgo con Nell', 'Salimos de la casa', 'Tomo a Nell de la mano y salimos', 'Vamos afuera', '(salgamos de la casa)'], merit: ['Esperamos a Merit afuera', 'Salgo con Nell a esperar a Merit', 'Nos vamos Merit, Nell y yo', '"Te esperamos afuera, Merit." *salgo con Nell*', 'Nos vamos a la Vuelta con Merit'], us: 'Vamos a esperar a Merit afuera e irnos solo nosotros 3', no: ['¿Salimos ya?', 'No quiero salir todavía', 'Nell, espera afuera', 'Miro afuera por la ventana', 'Mañana salimos'], bye: 'Nos vamos, Merit. Cuida a tu mamá', wait: 'Esperamos a Merit', ask: 'Merit, ven con nosotros a la Vuelta', back: 'Vamos a casa de Didi' },
  en: { alone: ['I go out with Nell', 'We leave the house', 'I take her hand and we step outside', "Let's go outside", '(we leave the house)'], merit: ['We wait for Merit outside', 'I step outside with Nell and Merit', 'We leave with Merit', '"We will wait for you outside, Merit."'], us: 'We wait outside for Merit, just the three of us', no: ['Do we leave now?', "I don't want to leave yet", 'Nell, wait outside', 'I look outside through the window', 'Tomorrow we leave'], bye: 'We leave. Take care of your mother, Merit', wait: 'We wait for Merit', ask: 'Merit, come with us', back: "We go to Didi's house" },
};
for (const lang of ['es', 'en']) {
  const t = T[lang], o = OUT[lang], s = make(lang), home = (await run((await run(s, t.ask, t.told)).state, t.go)).state;
  const who = st => Object.values(st.npcs).filter(n => n.status === 'companion' && !n.offDuty).map(n => n.name.en.split(' ')[0]).sort().join();
  for (const x of o.alone) { const r = await run(home, x); ok(!r.state.history.storyPlace && who(r.state) === 'Didi,Nell', lang + ' out: ' + x); }
  for (const x of o.merit) { const r = await run(home, x); ok(!r.state.history.storyPlace && who(r.state) === 'Didi,Merit,Nell' && seen.npcs.some(n => n.name === 'Merit'), lang + ' with her: ' + x); }
  for (const x of o.no) ok((await run(home, x)).state.history.storyPlace, lang + ' still inside: ' + x);
  const us = await run(home, o.us); eq(who(us.state), 'Merit,Nell', lang + ' only the three'); ok(!seen.npcs.some(n => n.name === 'Didi'), 'Didi stays');
  const again = await run(us.state, o.back); eq(who(again.state), 'Didi,Merit,Nell', lang + ' and Didi is found at home');
  const bye = await run(home, o.bye); eq(who(bye.state), 'Didi,Nell', lang + ' a goodbye is not company');
  const met = await run(bye.state, o.wait); eq(who(met.state), 'Didi,Merit,Nell', lang + ' she comes out later'); ok(seen.npcs.some(n => n.name === 'Merit'));
  const asked = await run(home, o.ask); eq(who(asked.state), 'Didi,Nell', lang + ' an invitation waits for her answer');
}
// "¿Qué hace ese tipo ahí? Y Merit nada que sale" (owner, 25 December). One goodbye sent two people home until morning,
// and the landlord of an earlier visit turned up in the street.
const OWNER = {
  es: { rent: 'Vamos donde el arrendador', bye: '"entonces esperaremos afuera. nos vemos Didi" *me despido de Didi y salgo de su casa con Nell a esperar a Merit*', wait: ['esperamos hasta que salga Merit', 'Llamo a Merit', 'Merit ya sale', 'Espero a Merit'], hope: ['"tengo la esperanza de que tu y Merit bailen juntas"', 'Espero que Merit baile bien', '¿Dónde está Merit?', 'No esperamos a Merit'], look: 'Miro el mar', send: 'Me despido de Merit' },
  en: { rent: 'We go to the landlord', bye: '"We will wait outside. See you tomorrow Didi" *I say goodbye to Didi and step outside with Nell to wait for Merit*', wait: ['We wait until Merit comes out', 'I call Merit', 'We wait for Merit'], hope: ['"I hope you and Merit dance together"', 'Where is Merit?', "We don't wait for Merit"], look: 'I look at the sea', send: 'I say goodbye to Merit' },
};
for (const lang of ['es', 'en']) {
  const t = T[lang], o = OWNER[lang], who = st => Object.values(st.npcs).filter(n => n.status === 'companion' && !n.offDuty).map(n => n.name.en.split(' ')[0]).sort().join();
  let s = (await run((await run(make(lang), t.ask, t.told)).state, o.rent)).state;
  const lord = s.history.storyPlace.npc; ok(lord && seen.npcs.some(n => n.id === lord), lang + ' the landlord is met at his door');
  s = (await run(s, t.go)).state; const merit = Object.values(s.npcs).find(n => n.name.en === 'Merit'), mother = s.history.storyPlace.folk.find(id => id !== merit.id);
  Object.assign(s.npcs[merit.id], { status: 'companion', service: { kind: 'companion', since: 1, bits: 0, paid: true } }); s.party.companions.push(merit.id); s.npcs['local:scene:1'].service = { kind: 'guide', since: 1, bits: 0, paid: true };
  const out = (await run(s, o.bye)).state; eq(who(out), 'Merit,Nell', lang + ' the goodbye is for Didi alone');
  await run(out, o.look); ok(!seen.npcs.some(n => n.id === lord || n.id === mother), lang + ' nobody of the houses is in the street');
  // The save as it stood: both at home until morning, the landlord standing there.
  const stuck = structuredClone(out); stuck.npcs[merit.id].offDuty = { until: stuck.time.elapsedMinutes + 800, placeId: 'goldwind' }; stuck.history.sceneApart = [mother];
  await run(stuck, o.look); ok(seen.npcs.some(n => n.id === lord), 'as the owner saw it');
  for (const x of o.wait) { const r = await run(stuck, x); eq(who(r.state), 'Merit,Nell', lang + ' she comes: ' + x); ok(seen.npcs.some(n => n.id === merit.id) && !seen.npcs.some(n => n.id === lord || n.id === mother), lang + ' and he is gone: ' + x); }
  for (const x of o.hope) eq(who((await run(stuck, x)).state), 'Nell', lang + ' brings nobody: ' + x);
  eq(who((await run(out, o.send)).state), 'Nell', lang + ' a real goodbye still sends her home');
  const back = (await run(out, o.rent)).state; ok(back.history.storyPlace.npc === lord && seen.npcs.some(n => n.id === lord), lang + ' he is still at his door');
}
{ // A line with no name between two gestures of the same person.
  const home = (await run((await run(make('es'), T.es.ask, T.es.told)).state, T.es.go)).state, merit = Object.values(home.npcs).find(n => n.name.en === 'Merit').id;
  const r = await run(home, 'La miro', '', { narrator: { ...dm(''), async narrate(c) { return { proposal: { narration: 'Merit apoya la escoba. «Mamá me preguntó por el vestido bueno.» Se alisa una arruga de la falda con la palma. «Creo que me lo voy a poner para la Vuelta.» Su madre sonríe por encima del hombro de Merit.', speaker: merit, speech: [{ index: 0, npc: merit }], choices: [], proposals: [], summary: 'x' }, usage: {} }; } } });
  eq(r.response.speech.map(x => [x.index, x.id]), [[0, merit], [1, merit]], 'both lines are hers');
}
// "De nuevo perdió el contexto de quién dice qué" (owner, 25 December): the laugh after a line is not the line's owner.
for (const lang of ['es', 'en']) {
  const t = T[lang], home = (await run((await run(make(lang), t.ask, t.told)).state, t.go)).state, out = (await run(home, OUT[lang].us)).state;
  const M = Object.values(out.npcs).find(n => n.name.en === 'Merit').id, N = 'local:nell', es = lang === 'es';
  const rest = es ? ' «Una rubia bien fría para mí. Y cuando dice pan, se refiere a dos panes.» Merit se ríe. «¿Dos para la mesa o dos para ti?» «Qué memoria tan inconveniente tienes.» «Sidra para mí, por favor», pide Merit, todavía sonriendo. La grasa gotea sobre el carbón.'
    : ' “A cold blonde ale for me. And when he says bread, he means two loaves.” Merit laughs. “Two for the table or two for you?” “What an inconvenient memory you have.” “Cider for me, please,” says Merit, still smiling. Fat drips on the coals.';
  const said = async (narration, owners) => (await run(out, es ? 'Las miro a las dos' : 'I look at them both', '', { narrator: { ...dm(''), async narrate() { return { proposal: { narration, speaker: owners[0]?.[1] || null, speech: owners.map(([index, npc]) => ({ index, npc })), choices: [], proposals: [], summary: 'x' }, usage: {} }; } } })).response.speech.map(x => x.id);
  const right = [[0, N], [1, M], [2, N], [3, M]], wrong = [[0, M], [1, M], [2, N], [3, M]];
  for (const open of es ? ['Te sientas entre las dos.', 'A tu lado, Nell levanta la mano.', 'Nell apoya los codos en la mesa.', 'La mesera espera.'] : ['You sit between them.', 'Beside you, Nell raises a hand.', 'Nell leans on the table.', 'The server waits.'])
    eq(await said(open + rest, right), [N, M, N, M], lang + ' the DM was right: ' + open);
  for (const open of es ? ['A tu lado, Nell levanta la mano.', 'Nell apoya los codos en la mesa.'] : ['Beside you, Nell raises a hand.', 'Nell leans on the table.'])
    eq(await said(open + rest, wrong), [N, M, N, M], lang + ' and is corrected when the prose says so: ' + open);
  // With no label at all, nobody is better than the wrong one; and a verb of saying still settles it.
  ok(!(await run(out, 'x', (es ? 'La mesera espera.' : 'The server waits.') + rest)).response.speech.some(x => x.index === 0), lang + ' no guess');
  eq(await said(es ? '«Dos panes», dice Nell. Merit asiente.' : '“Two loaves,” says Nell. Merit nods.', [[0, M]]), [N], lang + ' said outright');
}
eq(kinTold(['«La madre de Nell llora», dice Didi.'], 'Didi', ['nell']), [], 'another family');
console.log('server-household-check: ' + checks + ' assertions passed');
