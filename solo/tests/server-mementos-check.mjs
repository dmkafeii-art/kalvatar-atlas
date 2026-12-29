// The note Nell writes you and the flower she gives you are really yours: read from the finished prose, kept with who
// gave them and when, worth nothing to a trader, one in a scene. Synthetic people; simulated GM.
import { E, party } from './truth-soak.mjs';
import { makeCounter } from './server-helpers.mjs';
import { diceRoller } from '../server/lib/rng.mjs';
import { validateState } from '../server/lib/state.mjs';
import { paperWords, readMemento } from '../server/lib/mementos.mjs';
const counter = makeCounter(), ok = counter.assert, L = (l, en, es) => l === 'es' ? es : en, P = [{ id: 'n', name: 'Nell' }, { id: 'o', name: 'Orlen' }, { id: 't', name: 'Tomas', trader: true }];
const read = (l, narration, more = {}) => readMemento({ narration, people: P, speaker: 'n', lang: l, ...more });
for (const [l, text, kind, npc] of [
  ['es', 'Nell te da una flor azul con el tallo roto.', 'flower', 'n'], ['es', 'Nell se quita la cinta del pelo y te la ata a la muñeca.', 'ribbon', 'n'], ['es', 'Nell sonríe. Luego te pone una margarita en la mano y no dice nada.', 'daisy', 'n'],
  ['es', 'Orlen busca en el abrigo y te entrega una nota doblada en cuatro.', 'note', 'o'], ['es', 'Desliza en tu mano una pequeña concha blanca.', 'shell', 'n'], ['es', 'Una niña te regala un dibujo.', 'drawing', null],
  ['es', 'Nell arranca una flor del cantero. Te la pone detrás de la oreja.', 'flower', 'n'], ['es', 'Nell te tiende una nota. Tomas la nota y la abres.', 'note', 'n'],
  ['en', 'Nell gives you a blue flower with a broken stem.', 'flower', 'n'], ['en', 'She tucks a daisy behind your ear.', 'daisy', 'n'], ['en', 'Orlen hands you a folded note.', 'note', 'o'], ['en', 'Nell writes a short note and slips it into your pocket.', 'note', 'n'],
  ['en', 'A little girl hands you a drawing.', 'drawing', null], ['en', 'Nell holds out a shell. You take the shell.', 'shell', 'n'],
]) { const f = read(l, text); ok(f?.kind === kind && f.npc === npc, l + ' kept: ' + text + ' → ' + JSON.stringify(f)); }
for (const [l, text] of [
  ['es', 'Nell te da la mano.'], ['es', 'El posadero te da la carta.'], ['es', 'Nell te da una carta para el capitán Brenn.'], ['es', 'Nell no te da la flor.'], ['es', 'Le das una flor a Nell.'], ['es', '«Te doy una flor», dice Nell.'], ['es', 'En el cuadro, una dama te da una rosa.'],
  ['es', 'Nell te tiende una flor.'], ['es', 'Nell te da una daga.'], ['es', 'Nell te da una flor de oro.'], ['es', 'Nell te da la nota para que la lleves al puerto.'], ['es', 'La florista te vende una rosa.'], ['es', 'Nell te da una sonrisa como una flor.'], ['es', 'Nell le da una flor a Orlen.'],
  ['es', 'Tomas te da una rosa.'], ['es', '¿Nell te da una flor?'], ['es', 'Recuerdas cuando Nell te da la primera flor.'], ['en', 'Nell gives you a letter to deliver to the docks.'], ['en', 'Nell holds out a flower.'], ['en', 'You give Nell a flower.'], ['en', 'If Nell gives you a note, keep it.'],
  ['en', 'Nell gives you a smile like a flower.'], ['en', 'Nell gives Orlen a note.'], ['en', 'Nell does not give you the note.'], ['en', 'Nell gives you a gold ribbon worth ten Anchors.'],
]) ok(!read(l, text), l + ' not kept: ' + text + ' → ' + JSON.stringify(read(l, text)));
for (const [l, last, said, yes] of [['es', 'Nell te tiende una flor.', 'La acepto con una sonrisa', 1], ['es', 'Nell te tiende una flor.', 'Tomo la flor y la huelo', 1], ['es', 'Nell te tiende una flor.', 'No la tomo', 0], ['es', 'Nell te tiende una flor.', 'La miro', 0], ['es', 'Nell mira el mar.', 'Tomo la flor', 0], ['en', 'Nell holds out a flower.', 'I take it', 1], ['en', 'Nell holds out a flower.', "I don't take it", 0]])
  ok(Boolean(read(l, 'x', { last, said })) === Boolean(yes), l + ' held out, then: ' + said);
ok(paperWords('La nota dice: «No llegues tarde.»') === 'No llegues tarde.' && paperWords('The note reads, "Come home."') === 'Come home.' && !paperWords('Nell dice: «Hola.»'), 'the words on the paper');

let tells = '';
const dm = { id: 's', live: false, async interpret() { return { proposal: { affordance: null, intent: 'x', check: null }, usage: {} }; }, async narrate() { return { proposal: { narration: tells, speaker: null, speech: [], choices: [], proposals: [], summary: 'A quiet moment by the water.' }, usage: {} }; } };
const play = async (s, a, t) => { tells = t; const r = await E.playTurn({ state: structuredClone(s), action: typeof a === 'string' ? { type: 'free', text: a } : a, narrator: dm, dice: diceRoller([12, 12, 12]) }); validateState(r.state, E.world); return r; };
for (const lang of ['es', 'en']) {
  const s = party(lang), mine = r => r.state.inventory.filter(i => i.memento), gift = L(lang, 'Nell gives you a folded note. You put the note in your pocket. The note reads: "Do not be late."', 'Nell te da una nota doblada. Guardas la nota en tu bolsillo. La nota dice: «No llegues tarde.»');
  let r = await play(s, L(lang, '"It is a lovely evening."', '"Qué bonita tarde."'), gift); const [it] = mine(r);
  ok(it?.name[lang] === L(lang, 'Note from Nell', 'Nota de Nell') && it.name.en && it.name.es && it.qty === 1, lang + ' the note is among your things: ' + JSON.stringify(it?.name));
  ok(/pocket|bolsillo/.test(r.response.narration), lang + ' and putting it away is true: ' + r.response.narration);
  ok(it && /late|tarde/.test(it.details.documentation) && /Nell/.test(it.details.acquisition), lang + ' with its words and who gave it');
  ok(r.response.narration.includes(L(lang, 'Among your things: Note from Nell.', 'Entre tus cosas: Nota de Nell.')) && r.state.purse.bits === s.purse.bits, lang + ' said plainly, no coins');
  ok(r.state.npcs['local:nell'].memory.some(m => /Gave the player: Note/.test(m.text)), lang + ' Nell remembers giving it');
  ok(!r.response.affordances?.some(a => a.kind === 'sell' && a.item === it?.id), lang + ' no trader buys it');
  const again = await play(r.state, L(lang, '"Thank you."', '"Gracias."'), L(lang, 'Nell gives you a flower.', 'Nell te da una flor.')); ok(mine(again).length === 1, lang + ' one in a scene');
  let later = again.state; for (let i = 0; i < 3; i++) later = (await play(later, L(lang, '*I look at the sea*', '*miro el mar*'), L(lang, 'The breeze smells of salt.', 'La brisa trae olor a sal.'))).state;
  const two = await play(later, L(lang, '"I am happy here."', '"Soy feliz aquí."'), L(lang, 'Nell gives you a blue flower.', 'Nell te da una flor azul.')); ok(mine(two).length === 2 && /blue|azul/.test(mine(two)[1].details.description), lang + ' later, another');
  const offer = await play(s, L(lang, '"Hello."', '"Hola."'), L(lang, 'Nell holds out a white shell.', 'Nell te tiende una concha blanca.')); ok(!mine(offer).length, lang + ' held out is not given');
  ok(mine(await play(offer.state, L(lang, 'I take the shell', 'Tomo la concha'), L(lang, 'Nell smiles.', 'Nell sonríe.')))[0]?.memento.kind === 'shell', lang + ' taken, it is yours');
  ok(!mine(await play(offer.state, L(lang, 'No, thank you', 'No, gracias'), L(lang, 'Nell smiles.', 'Nell sonríe.'))).length, lang + ' refused, it is not');
  ok(!mine(await play(s, L(lang, '(what is that?)', '(¿qué es eso?)'), L(lang, 'Nell gives you a flower.', 'Nell te da una flor.'))).length, lang + ' nothing changes hands in an aside');
  const blank = await play(s, L(lang, '"Hello."', '"Hola."'), L(lang, 'Nell gives you a letter.', 'Nell te da una carta.')), readIt = await play(blank.state, L(lang, 'I read the letter', 'Leo la carta'), L(lang, 'The letter says: "I missed you."', 'La carta dice: «Te eché de menos.»'));
  ok(/missed|menos/.test(mine(readIt)[0]?.details.documentation), lang + ' read later, its words stay');
  const old = structuredClone(r.state); delete old.inventory.find(i => i.memento).memento; validateState(old, E.world); ok(true, lang + ' older saves load');
  const bad = structuredClone(r.state); bad.inventory.find(i => i.memento).memento.power = 9; let threw = false; try { validateState(bad, E.world); } catch { threw = true; } ok(threw, lang + ' nothing extra can be written on it');
}
console.log(counter.count + ' mementos assertions passed');
