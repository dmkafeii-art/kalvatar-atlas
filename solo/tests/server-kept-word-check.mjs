// What the player tells the GM about their people stays; what they ask for twice is not met with a third pleasant scene.
// Synthetic people; a GM that always says "understood" and never helps.
import { E, party } from './truth-soak.mjs';
import { makeCounter } from './server-helpers.mjs';
import { diceRoller } from '../server/lib/rng.mjs';
import { validateState } from '../server/lib/state.mjs';
import { statedFacts } from '../server/lib/stated.mjs';
const counter = makeCounter(), ok = counter.assert, L = (l, en, es) => l === 'es' ? es : en, P = ['Nell Brackwater', 'Dessa Quill', 'Marlow Penn'].map((n, i) => ({ id: 'p' + i, name: { en: n, es: n } }));
const FACTS = {
  es: ['Dessa es zurda', 'Nell tiene miedo a los gatos', 'Marlow habla con acento del norte', 'Dessa es la hermana de Marlow', 'A Nell no le gusta el café', 'mi personaje es alérgico a las almendras', 'Nell y yo estamos casados', 'Nell tiene el pelo rojo, no negro', 'Marlow trabaja en el puerto', 'Dessa y Marlow no se hablan', 'yo soy del sur, no de la Frontera', 'Nell me llama "capitán"', 'además, Dessa es viuda', 'La madre de Dessa vive en el Común'],
  en: ['Dessa is left-handed', 'Nell is afraid of cats', 'Marlow speaks with a northern accent', "Dessa is Marlow's sister", "Nell doesn't like coffee", 'my character is allergic to almonds', 'Nell has red hair, not black', 'Marlow works at the harbor', "Dessa's mother lives in the Commons"],
};
for (const l of ['es', 'en']) for (const t of FACTS[l]) ok(statedFacts([t], P).length === 1, 'a fact: ' + t);
for (const t of ['¿Dessa es zurda?', 'Quiero que Dessa sea zurda', 'Haz que Nell tenga miedo', 'Si Dessa es zurda, dilo', 'Creo que Nell es del sur', 'Dessa tiene 5 Anclas', 'Nell está aquí con nosotros', 'Dessa parece triste', 'son las 8', 'gracias', 'sigue así', 'esto es muy lento', 'Mañana Dessa trabaja', 'el precio es de 5 Olas', 'Vamos a la posada', 'Is Dessa left-handed?', 'I want Nell to be kinder', 'Make Dessa left-handed', 'Dessa has 5 Anchors', 'Nell is here with us', 'the bill is wrong', 'Orlen es alto']) ok(!statedFacts([t], P).length, 'not a fact: ' + t + ' → ' + statedFacts([t], P));
let tells = '';
const dm = { id: 's', live: false, async interpret() { return { proposal: { affordance: null, intent: 'x', check: null }, usage: {} }; }, async narrate(c) { dm.seen = c; return { proposal: { narration: tells, speaker: null, speech: [], choices: [], proposals: [], summary: 'A quiet moment by the water.' }, usage: {} }; } };
let n = 0; const play = async (s, a) => { tells = L(s.language, `Nell smiles and counts ${++n} gulls.`, `Nell sonríe y cuenta ${++n} gaviotas.`); const r = await E.playTurn({ state: structuredClone(s), action: typeof a === 'string' ? { type: 'free', text: a } : a, narrator: dm, dice: diceRoller([12, 12, 12]) }); r.state = validateState(JSON.parse(JSON.stringify(r.state)), E.world); return r; };
for (const lang of ['es', 'en']) {
  // Said once, there thirty turns later, whoever they are talking to.
  let s = party(lang); const said = FACTS[lang].slice(0, 6); for (const t of said) { const r = await play(s, '(' + t + ')'); ok(r.response.narration.includes(L(lang, 'Kept in your notebook', 'Anotado en tu cuaderno')), lang + ' told that it is kept: ' + r.response.narration); s = r.state; }
  for (let i = 0; i < 30; i++) s = (await play(s, L(lang, '*I look at the sea*', '*miro el mar*'))).state;
  await play(s, L(lang, '"A fine evening."', '"Qué buena noche."')); const seen = JSON.stringify(dm.seen.notebook); for (const t of said) ok(seen.includes(t.slice(1, 14).replace(/"/gu, '\\"')), lang + ' the GM has it thirty turns later: ' + t);
  // Said again another way, the last word counts; said twice, one note.
  const one = s.history.notebook.length; s = (await play(s, '(' + said[0] + ')')).state; ok(s.history.notebook.length === one, lang + ' once is enough');
  let c = (await play(party(lang), L(lang, '(Nell has long red hair)', '(Nell tiene el pelo largo rojo)'))).state; c = (await play(c, L(lang, '(Nell has long black hair)', '(Nell tiene el pelo largo negro)'))).state; await play(c, L(lang, '"A fine evening."', '"Qué buena noche."')); const hair = dm.seen.notebook.filter(x => /hair|pelo/.test(x.text)); ok(/black|negro/.test(hair[0].text), lang + ' the last word comes first: ' + hair.map(x => x.text));
  let two = (await play(party(lang), L(lang, '(Nell is afraid of cats)', '(Nell tiene miedo a los gatos)'))).state; two = (await play(two, L(lang, '(Nell is afraid of dogs)', '(Nell tiene miedo a los perros)'))).state; ok(two.history.notebook.length === 2, lang + ' two things are two notes');
  // Nothing said aloud in the story becomes a fact by itself.
  ok(!(await play(party(lang), L(lang, '"Dessa is left-handed."', '"Dessa es zurda."'))).state.history.notebook?.length, lang + ' talk is talk');
  // A wish in words nobody foresaw: the second time, whoever can come, comes.
  let away = (await play(party(lang), L(lang, 'I leave Dessa and Marlow at the inn and go out', 'Dejo a Dessa y a Marlow en la posada y salgo'))).state; const line = L(lang, 'it is time to be reunited, meet them: Dessa, Marlow', 'toca el reencuentro, a reunirse: Dessa, Marlow'); let r = await play(away, line); r = await play(r.state, line);
  ok(r.state.party.companions.every(id => !r.state.npcs[id].offDuty), lang + ' the second time they come: ' + r.response.narration);
  ok(!/asked for this twice|pedido dos veces/.test(r.response.narration) && !r.state.history.requestStall && !dm.seen.repeatedRequest, lang + ' and nobody is told that it failed: ' + r.response.narration);
  // A save that was already stuck on it, with the older attempts still on record.
  const stuck = structuredClone(away), plain = L(lang, 'we meet up with Dessa and Marlow', 'nos encontramos con Dessa y Marlow'); stuck.history.requestStall = { signature: '0:1', ask: { act: 'meet', about: ['dessa', 'marlow'] }, count: 2, placeId: stuck.location.placeId, siteId: stuck.location.siteId ?? null, scope: stuck.history.sceneFlow?.key ?? 'x' }; const freed = await play(stuck, plain); ok(!/twice|dos veces/.test(freed.response.narration) && !Object.values(freed.state.npcs).some(n => n.offDuty), lang + ' a stuck save comes free: ' + freed.response.narration);
  // Asked twice for what the engine cannot do: it says so, once, with a way out.
  let q = party(lang); const ask = L(lang, 'I look for the lost bell of the drowned tower', 'Busco la campana perdida de la torre hundida'), a1 = await play(q, ask), a2 = await play(a1.state, ask), a3 = await play(a2.state, ask), told = x => /asked for this twice|pedido dos veces/.test(x.response.narration);
  ok(!told(a1) && !told(a3), lang + ' only once'); ok(told(a2) || a2.state.history.storyPlace || a2.state.history.bill, lang + ' plainly told, or done: ' + a2.response.narration);
  let t = party(lang); for (let i = 0; i < 4; i++) { const x = await play(t, L(lang, '"How are you, Nell?"', '"¿Cómo estás, Nell?"')); ok(!told(x), lang + ' talk is never a failed request'); t = x.state; }
}
console.log(counter.count + ' kept word assertions passed');
