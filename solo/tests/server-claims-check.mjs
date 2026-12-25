// "The DM should be able to improvise if somebody invents something" (owner, 25 December): the player's own ties and
// home are true in their save. EN and ES. The DM is simulated.
import assert from 'node:assert/strict';
import { engine, CHARACTER } from './server-helpers.mjs';
import { diceRoller } from '../server/lib/rng.mjs';
import { epochAt } from '../server/lib/calendar.mjs';
import { buildPrompt, BUDGET } from '../server/lib/narrator/prompt.mjs';

const E = engine();
let checks = 0, seen = null;
const ok = (v, m) => { checks++; assert.ok(v, m); }, eq = (a, b, m) => { checks++; assert.deepEqual(a, b, m); };
const dm = narration => ({ id: 's', live: false, async interpret() { return { proposal: { affordance: null, intent: 'x', check: null }, usage: {} }; }, async narrate(c) { seen = c; return { proposal: { narration, speaker: null, speech: [], choices: [], proposals: [], summary: 'x' }, usage: {} }; } });
const run = (s, text, narration = 'The lamps are lit and the kettle is already on.') => { seen = null; return E.playTurn({ state: structuredClone(s), action: { type: 'free', text }, narrator: dm(narration), dice: diceRoller([10]) }); };
const make = (language, friend = true) => { const s = E.createState({ characterInput: CHARACTER, startId: 'goldwind', language, origin: {}, epoch: epochAt(new Date('2026-12-19T15:00:00Z')) }), n = s.npcs['local:nell']; s.purse.bits = 69; s.location = { placeId: n.placeId, siteId: n.siteId }; n.met = true; if (friend) { n.status = 'companion'; s.party.companions.push(n.id); } return s; };
const who = (s, name) => Object.values(s.npcs).find(n => n.name.en === name);
const inside = s => (s.personalPlaces || []).find(p => p.inside) || null;
const T = {
  en: { go: ["I go to my room at Lilibeth's", "We head back to my teacher Lilibeth's house", "Lilibeth is my teacher. I go to my room at Lilibeth's"], note: "GM: I mean my room at Lilibeth's, she is my teacher", tie: 'Lilibeth is my teacher', role: 'Teacher', house: "Lilibeth's house", again: "I go to Lilibeth's house", talk: 'I ask Lilibeth how the day went', home: 'I go to my house', own: 'My house', sleep: 'I sleep until morning', leave: "I leave Lilibeth's house",
    no: ['Is Lilibeth my teacher?', "I don't go to my house", "I go to Didi's house", 'I look at my hands', 'I tell her to go home'], see: 'I hug my old friend Marco', canon: 'Emma Lindholm is my sister', inn: 'I ask Lilibeth if she has a room', innTold: '“A room upstairs is ten Bits a night,” says Lilibeth.' },
  es: { go: ['Voy a mi cuarto en casa de Lilibeth', 'Vamos a casa de mi maestra Lilibeth', 'Lilibeth es mi maestra. Subo a mi cuarto donde Lilibeth'], note: 'DM: hablo de mi cuarto en casa de Lilibeth, ella es mi maestra', tie: 'Lilibeth es mi maestra', role: 'Maestra', house: 'Casa de Lilibeth', again: 'Voy a casa de Lilibeth', talk: 'Le pregunto a Lilibeth cómo le fue', home: 'Voy a mi casa', own: 'Mi casa', sleep: 'Duermo hasta mañana', leave: 'Salgo de casa de Lilibeth',
    no: ['¿Lilibeth es mi maestra?', 'No voy a mi casa', 'Voy a casa de Didi', 'Me miro las manos', 'Le digo que vuelva a casa'], see: 'Abrazo a mi viejo amigo Marco', canon: 'Emma Lindholm es mi hermana', inn: 'Le pregunto a Lilibeth si tiene un cuarto', innTold: '«Un cuarto arriba son diez Olas la noche», dice Lilibeth.' },
};
for (const lang of ['en', 'es']) for (const friend of [true, false]) {
  const t = T[lang], s = make(lang, friend);
  for (const line of t.go) {
    if (!friend && /^(?:We|Vamos)/.test(line)) continue;
    const r = await run(s, line), lil = who(r.state, 'Lilibeth');
    eq(inside(r.state)?.name, t.house, lang + ' inside: ' + line); eq(r.state.purse.bits, 69, 'nothing is charged');
    ok(seen?.npcs.some(n => n.id === lil.id), lang + ' the DM can play Lilibeth: ' + line);
    if (friend) ok(seen.npcs.some(n => n.id === 'local:nell'), lang + ' Nell comes in too: ' + line);
    ok(!/24 (?:hours|horas)/.test(r.response.narration), 'not an inn');
    const p = buildPrompt('narrate', seen); ok(p.system.length <= BUDGET.narrate.system && /Yes, and/.test(p.system), 'the DM says yes');
    const t2 = await run(r.state, t.talk); eq(inside(t2.state)?.name, t.house, 'still inside'); ok(seen.npcs.some(n => n.id === lil.id), 'she answers');
    const slept = await run(r.state, t.sleep); eq(slept.state.purse.bits, 69, lang + ' sleeping there is free'); 
    const out = (await run(r.state, t.leave)).state; ok(!inside(out), lang + ' leaves');
    const back = (await run(out, t.again)).state; eq(inside(back)?.name, t.house, lang + ' returns'); eq(back.personalPlaces.length, 1, 'one house'); eq(Object.values(back.npcs).filter(n => n.name.en === 'Lilibeth').length, 1, 'one Lilibeth');
  }
  // The private note is accepted, moves nobody, and does not make somebody else the teacher.
  const met = structuredClone(s); met.history.focus = 'local:nell';
  const noted = await run(met, t.note, '(DM) Noted.');
  eq(who(noted.state, 'Lilibeth')?.role[lang], t.role, lang + ' note: teacher'); eq(noted.state.personalPlaces?.[0]?.name, t.house); ok(!inside(noted.state), 'no movement'); ok(seen.personalPlaces.length && seen.playerHistory.length, 'the DM knows');
  eq(inside((await run(noted.state, t.go[0])).state)?.name, t.house, lang + ' then goes');
  // Only mentioned: remembered, but not here.
  const said = await run(s, t.tie); eq(who(said.state, 'Lilibeth')?.role[lang], t.role); ok(!seen.npcs.some(n => n.id === who(said.state, 'Lilibeth').id), lang + ' mentioned is not present'); eq(seen.playerHistory[0].name, 'Lilibeth');
  // Somebody already met keeps being the same person.
  const known = (await run(s, lang === 'es' ? 'Miro alrededor' : 'I look around', lang === 'es' ? '«Llegas tarde», dice Lilibeth.' : '“You are late,” says Lilibeth.')).state, both = (await run(known, t.tie)).state;
  eq(Object.values(both.npcs).filter(n => n.name.en === 'Lilibeth').map(n => n.role[lang]), [t.role], lang + ' same Lilibeth');
  // The player's own house.
  const mine = await run(s, t.home); eq(inside(mine.state)?.name, t.own, lang + ' own house');
  const bare = await run(s, lang === 'es' ? 'Vuelvo a casa' : 'I go home'); eq(inside(bare.state)?.name, t.own, lang + ' going home');
  ok(who((await run(s, lang === 'es' ? 'Busco a mi hermano Tomás' : 'I miss my brother Tomás')).state, 'Tomás'), lang + ' the name keeps its accent');
  for (const line of t.no) { const r = await run(s, line); ok(!r.state.personalPlaces?.length && !who(r.state, 'Lilibeth') && !who(r.state, 'Didi'), lang + ' nothing claimed: ' + line); }
  ok(who((await run(s, t.see)).state, 'Marco'), lang + ' an old friend is here'); ok(seen.npcs.some(n => /Marco/.test(JSON.stringify(n.name))), 'and can be played');
  ok(!Object.values((await run(s, t.canon)).state.npcs).some(n => n.id.startsWith('local:scene:')), lang + ' nobody of the Atlas is claimed');
  // An innkeeper who just named a price is still an innkeeper.
  const inn = (await run(s, t.inn, t.innTold)).state; ok(!inside((await run(inn, t.go[0])).state), lang + ' a rented room is still paid');
}
console.log('server-claims-check: ' + checks + ' assertions passed');
