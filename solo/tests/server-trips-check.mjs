// "No me está llevando" (owner, 25 December): the DM set a scene with a landlord nobody could reach. Places and people
// of the story are reached like any other. EN and ES. The DM is simulated.
import assert from 'node:assert/strict';
import { engine, CHARACTER } from './server-helpers.mjs';
import { diceRoller } from '../server/lib/rng.mjs';
import { epochAt } from '../server/lib/calendar.mjs';
import { buildPrompt } from '../server/lib/narrator/prompt.mjs';

const E = engine();
let checks = 0, seen = null;
const ok = (v, m) => { checks++; assert.ok(v, m); }, eq = (a, b, m) => { checks++; assert.deepEqual(a, b, m); };
const dm = narration => ({ id: 's', live: false, async interpret() { return { proposal: { affordance: null, intent: 'x', check: null }, usage: {} }; }, async narrate(c) { seen = c; return { proposal: { narration, speaker: null, speech: [], choices: [], proposals: [], summary: 'x' }, usage: {} }; } });
const play = (s, action, narration = 'The door opens before anybody knocks, and a ledger closes.') => { seen = null; return E.playTurn({ state: structuredClone(s), action, narrator: dm(narration), dice: diceRoller([10]) }); };
const run = (s, text, narration) => play(s, { type: 'free', text }, narration);
const make = language => { const s = E.createState({ characterInput: CHARACTER, startId: 'goldwind', language, origin: {}, epoch: epochAt(new Date('2026-12-19T15:00:00Z')) }), n = s.npcs['local:nell']; s.purse.bits = 500; s.location = { placeId: n.placeId, siteId: n.siteId }; n.met = true; n.status = 'companion'; s.party.companions.push(n.id); return s; };
const T = {
  es: { ask: 'Le pregunto a Nell por la casa', role: 'Arrendador',
    told: ['Todavía estás en los Muelles del Centinela. El traslado hasta el arrendador sigue pendiente y no hay una ruta disponible para efectuarlo ahora mismo. Nell se fija en tu ropa.', '«El arrendador de mi familia vive cerca de los astilleros», dice Nell. «Si quieres hablar con él, los llevo.»', 'Dejamos pendiente únicamente el traslado. Retomaremos la escena directamente ante el arrendador de la familia de Nell, sin interrumpir el trayecto.'],
    go: ['Vamos donde el arrendador', 'Vamos', 'Sí, vamos', 'Llévanos con el arrendador', '(quiero llegar donde el arrendador YA)', 'DM: llévame con el arrendador', 'Seguimos a Nell hasta la casa del arrendador', 'vamos a ver al dueño de la casa'],
    stay: ['¿Vamos donde el arrendador?', 'No vamos donde el arrendador', 'Mañana vamos donde el arrendador', 'Le digo a Nell que se ve bien', 'Miro el mar'], old: 'Vamos al almacén abandonado', name: 'Almacén abandonado', back: 'Nos vamos', shop: 'Vamos a la zapatería', done: /YA llegó/, talk: 'Le pregunto cuánto deben' },
  en: { ask: 'I ask Nell about the house', role: 'Landlord',
    told: ['You are still at the docks. The walk to the landlord is still pending and there is no route available. Nell looks at your clothes.', '“My family\'s landlord lives by the yards,” says Nell. “If you want to talk to him, I\'ll take you to him.” The landlord never answers letters.', 'Only the walk is pending. We will resume the scene before the landlord of the family.'],
    go: ['We go to see the landlord', "Let's go", "Yes, let's go", 'Take us to the landlord', '(I want to get to the landlord NOW)', 'GM: take me to the landlord', "We follow Nell to the landlord's house", 'I want to talk to the owner of the house'],
    stay: ['Do we go to the landlord?', "We don't go to the landlord", 'Tomorrow we go to the landlord', 'I tell Nell she looks well', 'I look at the sea'], old: 'We go to the old warehouse', name: 'Old warehouse', back: 'We leave', shop: "Let's go to the shoe shop", done: /HAS arrived/, talk: 'I ask how much they owe' },
};
for (const lang of ['es', 'en']) {
  const t = T[lang], s = make(lang);
  for (const told of t.told) {
    const first = await run(s, t.ask, told), a = first.state;
    ok(first.response.choices.some(c => c.id === 'go:story'), lang + ' there is a button: ' + JSON.stringify(first.response.choices));
    const tapped = await play(a, { type: 'choice', choiceId: 'go:story' }); ok(tapped.state.history.storyPlace, lang + ' the button goes');
    for (const line of t.go) {
      const r = await run(a, line), at = r.state.history.storyPlace, n = at && r.state.npcs[at.npc];
      ok(at, lang + ' goes: ' + line); ok(n?.status === 'present' && seen.npcs.some(x => x.id === n.id), lang + ' somebody is there: ' + line);
      ok(seen.npcs.some(x => x.id === 'local:nell'), 'Nell comes too'); eq(r.response.delta.minutes, 15, lang + ' takes a walk');
      ok(t.done.test(seen.localScene.spatialFacts), 'the DM knows it is over'); ok(t.done.test(buildPrompt('narrate', seen).scene + buildPrompt('narrate', seen).turn), 'and it reaches the prompt');
    }
    for (const line of t.stay) ok(!(await run(a, line)).state.history.storyPlace, lang + ' stays: ' + line);
  }
  const a = (await run(s, t.ask, t.told[0])).state, there = (await run(a, t.go[0])).state, id = there.history.storyPlace.npc;
  eq(there.npcs[id].role[lang], t.role);
  // The scene stays there, and nobody arrives twice.
  const talk = await run(there, t.talk); ok(talk.state.history.storyPlace && seen.npcs.some(n => n.id === id), lang + ' he stays'); ok(t.done.test(seen.localScene.spatialFacts));
  const twice = await run(talk.state, t.go[0]); eq(Object.values(twice.state.npcs).filter(n => n.role[lang] === t.role).length, 1, lang + ' one landlord');
  // Away, and back to him.
  const out = await run(there, t.back); ok(!out.state.history.storyPlace, lang + ' leaves'); await run(out.state, t.stay[4]); ok(!seen.npcs.some(n => n.id === id), 'he does not follow');
  const again = await run(out.state, t.go[0]); eq(again.state.history.storyPlace?.npc, id, lang + ' the same landlord');
  // A place nobody has mentioned, and a shop from there.
  const old = await run(s, t.old); eq(old.state.history.storyPlace?.name[lang], t.name, lang + ' improvised place'); eq(old.state.history.storyPlace.npc, null);
  const shop = await run(there, t.shop); ok(shop.state.history.clothingShop && !shop.state.history.storyPlace, lang + ' from there to a real shop');
}
console.log('server-trips-check: ' + checks + ' assertions passed');
