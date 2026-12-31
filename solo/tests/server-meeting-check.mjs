// "Nos encontramos con ellos en el salón" is not asked twice, and "Dessa es mujer" is not forgotten. Synthetic people;
// simulated GM.
import { E, party } from './truth-soak.mjs';
import { makeCounter } from './server-helpers.mjs';
import { diceRoller } from '../server/lib/rng.mjs';
import { validateState } from '../server/lib/state.mjs';
import { meets, standaloneMeeting } from '../server/lib/meeting.mjs';
import { mendPronouns, readKnownAs } from '../server/lib/known-as.mjs';
const counter = makeCounter(), ok = counter.assert, L = (l, en, es) => l === 'es' ? es : en, P = [{ id: 'd', name: { en: 'Dessa Quill', es: 'Dessa Quill' } }, { id: 'm', name: { en: 'Marlow Penn', es: 'Marlow Penn' } }];
let tells = 'The lamps are lit.', calls = 0;
const dm = { id: 's', live: false, async interpret(c) { calls++; dm.asked = c; return { proposal: { affordance: null, intent: 'x', check: null }, usage: {} }; }, async narrate(c) { calls++; dm.seen = c; return { proposal: { narration: tells, speaker: null, speech: [], choices: [], proposals: [], summary: 'A quiet moment in the room.' }, usage: {} }; } };
const play = async (s, a) => { calls = 0; const r = await E.playTurn({ state: structuredClone(s), action: typeof a === 'string' ? { type: 'free', text: a } : a, narrator: dm, dice: diceRoller([12, 12, 12]) }); r.state = validateState(JSON.parse(JSON.stringify(r.state)), E.world); return r; };
const with_ = s => s.party.companions.filter(id => !s.npcs[id].offDuty && s.npcs[id].placeId === s.location.placeId && s.npcs[id].siteId === s.location.siteId).map(id => s.npcs[id].name.en.split(' ')[0]).sort().join();
// Everybody named joins; plans, questions, memories, refusals and words said aloud bring nobody.
for (const t of ['nos encontramos con Dessa y Marlow en el salón', 'nos reunimos con Dessa y Marlow', 'llegan Dessa y Marlow', 'Dessa y Marlow entran al salón', 'esperamos a que lleguen Dessa y Marlow', 'nos juntamos con Dessa y con Marlow', 'saludamos a Dessa y a Marlow', '(Dessa y Marlow están aquí con nosotros)', 'Quiero que nos encontremos con Dessa y Marlow', 'we meet up with Dessa and Marlow', 'Dessa and Marlow arrive', 'we find Dessa and Marlow at a table', 'we wait for Dessa and Marlow', 'Here come Dessa and Marlow'])
  ok(meets(t, P).length === 2, 'both: ' + t + ' → ' + meets(t, P).map(n => n.id));
for (const t of ['nos encontramos con Dessa y Marlow', '*Nos reunimos con Dessa Quill y Marlow Penn.*', 'we meet up with Marlow and Dessa', 'I meet Dessa and Marlow']) ok(standaloneMeeting(t,P).length===2,'standalone group: '+t);
for (const t of ['nos encontramos con Dessa y Marlow en el salón', 'mañana nos encontramos con Dessa y Marlow', '¿nos encontramos con Dessa y Marlow?', 'nos encontramos con Dessa y Marlow y les pago', '"Nos encontramos con Dessa y Marlow"', 'nos encontramos con Dessa y Desconocida', 'nos encontramos con Dessa y Dessa']) ok(!standaloneMeeting(t,P).length,'not a standalone group: '+t);
ok(!standaloneMeeting('nos encontramos con Dessa y Marlow',[...P,{id:'d2',name:{en:'Dessa Reed',es:'Dessa Reed'}}]).length,'ambiguous first name is not resolved locally');
ok(meets('nos encontramos con Marlow', P).map(n => n.id).join() === 'm' && meets('Dessa llega y Marlow no', P).length === 0, 'only who is named');
for (const t of ['¿Nos encontramos con Dessa y Marlow?', 'Mañana nos encontramos con Dessa', 'Más tarde nos reunimos con Dessa y Marlow', 'Si llegan Dessa y Marlow, avísame', 'No esperamos a Dessa', '"Nos encontramos con Dessa en el salón"', 'Recuerdo cuando llegan Dessa y Marlow', 'Dessa y Marlow se van de compras', 'Hablo de Dessa con Nell', 'Tomorrow we meet Dessa', 'Are Dessa and Marlow here?', 'I think about Dessa', 'We leave without Dessa', "We don't wait for Dessa", 'esta noche nos encontramos con Dessa y Marlow en la posada'])
  ok(!meets(t, P).length, 'nobody: ' + t + ' → ' + meets(t, P).map(n => n.id));
for (const [t, want] of [['Dessa es mujer', 'd:f'], ['ademas, Dessa es mujer.', 'd:f'], ['Dessa no es hombre, es mujer', 'd:f'], ['Dessa y Marlow son mujeres', 'd:f,m:f'], ['Marlow es un hombre', 'm:m'], ['refiérete a Dessa en femenino', 'd:f'], ['Dessa is a woman', 'd:f'], ["Dessa isn't a boy, she is a girl", 'd:f'], ['Dessa es una chica lista', 'd:f'], ['Marlow is a man, not a woman', 'm:m'],
  ['Dessa es mujer de Orlen', ''], ['¿Dessa es mujer?', ''], ['Dessa parece un chico', ''], ['Si Dessa es mujer, bien', ''], ['Dessa es amable', ''], ['La mujer mira a Dessa', ''], ['Dessa se disfraza, disfrazada es un chico', '']])
  ok([...readKnownAs(t, P)].map(([a, b]) => a + ':' + b).sort().join() === want, t + ' → ' + JSON.stringify([...readKnownAs(t, P)]));
const F = [{ ...P[0], knownAs: 'f' }];
for (const [t, want] of [['«Si Dessa se entera de que cenamos sin él, nos lo recordará.»', 'sin ella'], ['If Dessa hears we ate without him, we are lost.', 'without her'], ['Dessa ríe. Marlow habla con él.', 'con él'], ['Marlow entra. Dessa se va con él.', 'con él'], ['Dessa y Marlow miran, y Nell va con él.', 'con él'], ['El tabernero limpia. Hablas con él.', 'con él']]) ok(mendPronouns(t, F, P).includes(want), t + ' → ' + mendPronouns(t, F, P));
for (const lang of ['es', 'en']) {
  const away = (await play(party(lang), L(lang, 'I leave Dessa and Marlow at the inn and go out', 'Dejo a Dessa y a Marlow en la posada y salgo'))).state; ok(with_(away) === 'Nell', lang + ' they stay behind: ' + with_(away));
  // The line that was asked three times.
  tells = L(lang, 'Dessa waves from the door.', 'Dessa saluda desde la puerta.');
  const met = await play(away, L(lang, 'we meet up with Dessa and Marlow in the common room', 'nos encontramos con Dessa y Marlow en el salon'));
  ok(with_(met.state) === 'Dessa,Marlow,Nell' && /Dessa/.test(met.response.narration), lang + ' the first time: ' + with_(met.state)); ok(dm.seen.npcs.filter(n => /Dessa|Marlow/.test(n.name)).length === 2 && /Dessa/.test(dm.seen.resolution.authored), lang + ' and the GM knows they have just come in: ' + dm.seen.resolution.authored);
  const note = await play(away, L(lang, '(Dessa and Marlow are here with us)', '(Dessa y Marlow están aquí con nosotros)')); ok(with_(note.state) === 'Dessa,Marlow,Nell' && calls === 0 && note.state.time.elapsedMinutes === away.time.elapsedMinutes, lang + ' as a note, at once and free: ' + note.response.narration);
  ok(with_((await play(away, L(lang, '"We should meet Dessa and Marlow tomorrow."', '"Mañana nos encontramos con Dessa y Marlow."'))).state) === 'Nell', lang + ' a plan is not an arrival');
  // In another town: not waited for in vain.
  const far = structuredClone(away), d = Object.values(far.npcs).find(n => n.name.en === 'Dessa Quill'); d.placeId = 'silverport'; d.siteId = null; d.offDuty.placeId = 'silverport'; tells = 'The lamps are lit.';
  const no = await play(validateState(far, E.world), L(lang, 'we meet up with Dessa', 'nos encontramos con Dessa')); ok(with_(no.state) === 'Nell' && /Silverport|Plata/.test(no.response.narration), lang + ' and it says where she is: ' + no.response.narration);
  const partial=await play(far,L(lang,'we meet up with Dessa and Marlow','nos encontramos con Dessa y Marlow'));
  ok(with_(partial.state)==='Marlow,Nell'&&calls===0&&/Silverport|Plata/.test(partial.response.narration)&&/Marlow/.test(partial.response.narration),lang+' locally available person joins, distant person is accounted for: '+partial.response.narration);
  // Who she is: kept, told every turn, free as a note.
  const told = await play(met.state, L(lang, '(Dessa is a woman)', '(Dessa es mujer)')), id = Object.values(told.state.npcs).find(n => n.name.en === 'Dessa Quill').id; ok(told.state.npcs[id].knownAs === 'f' && calls === 0, lang + ' noted: ' + told.response.narration);
  let s = told.state; for (let i = 0; i < 14; i++) s = (await play(s, L(lang, '"A fine evening."', '"Qué buena noche."'))).state; ok(s.npcs[id].knownAs === 'f' && /Dessa Quill: she/.test(dm.seen.conversation.genders?.people) && /Dessa Quill: she/.test(dm.asked?.conversation?.genders?.people || dm.seen.conversation.genders.people), lang + ' fourteen turns later the GM still has it');
  tells = L(lang, 'Nell laughs. "If Dessa hears we ate without him, we are lost."', 'Nell ríe. «Si Dessa se entera de que cenamos sin él, estamos perdidos.»'); const slip = await play(s, L(lang, '"Shall we eat?"', '"¿Cenamos?"')); ok(/without her|sin ella/.test(slip.response.narration), lang + ' and a slip is mended: ' + slip.response.narration); tells = 'The lamps are lit.';
  // A correction given before this existed is still in the save's own record of asides.
  const old = structuredClone(met.state); old.history.recent.push({ turn: old.history.turns, action: 'ooc', summary: L(lang, 'Understood. Dessa is a woman.', 'Entendido. Dessa es mujer. Me referiré a ella en femenino.') }); ok((await play(old, L(lang, '"Hello."', '"Hola."'))).state.npcs[id].knownAs === 'f', lang + ' an earlier correction is recovered');
  const bad = structuredClone(s); bad.npcs[id].knownAs = 'x'; let threw = false; try { validateState(bad, E.world); } catch { threw = true; } ok(threw, lang + ' refused');
}
console.log(counter.count + ' meeting and description assertions passed');
