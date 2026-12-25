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
eq(kinTold(['«La madre de Nell llora», dice Didi.'], 'Didi', ['nell']), [], 'another family');
console.log('server-household-check: ' + checks + ' assertions passed');
