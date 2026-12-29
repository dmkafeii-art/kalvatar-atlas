// The GM is free in its fiction; the save is not touched by it. Each pair of lists is the same rule seen from both sides:
// prose that only looks like a change of state stays word for word, and a real false claim, often in the same words, goes.
// First list: cases reproduced by Nova (audit of #325).
import { withoutFalseClaims } from '../server/lib/gate.mjs';
import { reviewNarration } from '../server/lib/narrator/review.mjs';
import { dropWrongHour } from '../server/lib/compound.mjs';
import { makeCounter } from './server-helpers.mjs';
const counter = makeCounter(), ok = counter.assert;
const facts = (language, more) => ({ language, here: ['Goldwind'], elsewhere: [{ id: 'docks', names: ['The Sentinel Docks', 'Los Muelles del Centinela'] }], outdoors: false, hours: [11, 11], minutes: 5, spent: 0, gained: 0, sums: [], owned: ['Rope', 'Cuerda'], said: '', ...more });
const cut = (lang, text, more) => withoutFalseClaims(text, facts(lang, more));

const KEEP = {
  en: [
    'You slip your fingers into your pocket.', 'You give her a kiss worth ten Bits.', 'Nell gives you a kiss; her necklace costs ten Bits.', 'Moonlight glimmers in the painting above the bed.',
    // the body, and what cannot be held
    'You tuck the cold hand into your pocket.', 'You put the thought of him in your pocket for another day.', 'You tuck the secret into your bag, so to speak.', 'You slip your notebook into your pack.',
    // an amount that belongs to something else
    'You hand her the cup, which cost ten Bits.', 'You give the fiddler a smile as he counts ten Bits.', 'You slide the plate over; the stew costs three Bits.', 'You give her ten Bits’ worth of attention.', 'You spend the evening arguing whether it is worth ten Bits.', 'She gives you a look that would cost anyone else ten Bits.', 'Nell hands you a bun, and the stall asks two Bits for the next.', 'You win a laugh from the man who lost ten Bits.', 'You pay attention while he counts ten Bits.',
    // other worlds: pictures, songs, dreams, memories, comparisons
    'On the tapestry, the sun sets behind a black ship.', 'The painted moonlight has faded to grey.', 'Her eyes shine like moonlight.', 'The dress is the colour of dusk.', 'She sings of the night wind over Skallgard.', 'Nell remembers the moonlight on her mother’s roof.', 'In the story, three days go by and nobody opens the door.', 'In the dream you arrive at the Sentinel Docks.', 'In the ballad you pay ten Bits to the ferryman.', 'She promises you moonlight and a boat.', 'The moonlight of that old song is a lie.', 'She tells you about the night market of her childhood.', 'Her hair smells of the evening air.',
  ],
  es: [
    'Metes los dedos en tu bolsillo.', 'Le das un beso que ella dice que vale diez Olas.', 'Nell te da un beso, su collar cuesta diez Olas.', 'En el cuadro, las lunas brillan sobre el agua.',
    'Metes la mano fría en tu bolsillo.', 'Guardas el recuerdo de esa risa en tu bolsillo.', 'Guardas el secreto en tu mochila, por decirlo así.', 'Metes tu cuaderno en tu mochila.',
    'Le entregas la taza, que costó diez Olas.', 'Le das una sonrisa al músico mientras cuenta diez Olas.', 'Le das las gracias por las diez Olas de descuento.', 'Le das diez Olas de ventaja en la apuesta imaginaria.', 'Nell te da la mano y el puesto pide dos Olas por el pan.', 'Ganas una carcajada del hombre que perdió diez Olas.', 'Gastas la mañana discutiendo si vale diez Olas.', 'Te da un empujón que a otro le costaría diez Olas.', 'Cuentas los barcos: el pasaje cuesta diez Olas.',
    'En el tapiz, el sol se pone detrás de un barco negro.', 'Las lunas pintadas del techo brillan todavía.', 'Sus ojos brillan como la luz de la luna.', 'El vestido es del color del ocaso.', 'Canta sobre el viento de la noche en Skallgard.', 'Nell recuerda la luz de la luna en el techo de su madre.', 'En el cuento pasan tres días y nadie abre la puerta.', 'En el sueño, llegas a los Muelles del Centinela.', 'En la balada le pagas diez Olas al barquero.', 'Te promete la luz de la luna y un bote.', 'Las lunas brillan en el cuadro sobre la cama.', 'Te habla del mercado nocturno y de la brisa de la noche en su isla.', 'Su risa suena como un amanecer.',
  ],
};
const CUT = {
  en: [
    ['item', 'You slip the silver compass into your pocket.'], ['item', 'You tuck a sealed letter into your bag.'], ['item', 'You put the hand mirror in your pack.'],
    ['paid', 'You give her ten Bits.'], ['paid', 'You hand the innkeeper ten Bits.'], ['paid', 'You pay for the painting with ten Bits.'], ['paid', 'You give her a kiss and ten Bits.'], ['paid', 'You pay ten Bits, and the moonlight in the painting seems to approve.'], ['paid', 'You slide a purse of ten Bits across the table.'], ['paid', 'You pay for a night’s lodging, ten Bits in all.'], ['paid', 'You give her a kiss worth ten Bits, then you pay her ten Bits.'],
    ['gained', 'Nell gives you ten Bits.'], ['gained', 'The man hands you a purse with ten Bits.'], ['gained', 'You pocket ten Bits.'], ['gained', 'She gives you a kiss and ten Bits.'], ['gained', 'You win the hand and ten Bits.'],
    ['time', 'Moonlight glimmers above the bed.'], ['time', 'Moonlight falls on the painting.'], ['time', 'It is already night.'], ['time', 'Nell looks at the painting, and moonlight fills the room.'],
    ['days', 'Three days go by.'], ['place', 'You arrive at the Sentinel Docks.'],
  ],
  es: [
    ['item', 'Guardas la brújula de plata en tu mochila.'], ['item', 'Metes una carta sellada en tu bolsa.'],
    ['paid', 'Le das diez Olas.'], ['paid', 'Le entregas al posadero diez Olas.'], ['paid', 'Pagas el cuadro con diez Olas.'], ['paid', 'Le das un beso y diez Olas.'], ['paid', 'Pagas la cena, doce Olas en total.'], ['paid', 'Le das una bolsa con diez Olas.'], ['paid', 'Pagas 4 Mareas y 7 Olas.'],
    ['gained', 'Nell te da diez Olas.'], ['gained', 'El hombre te entrega una bolsa con diez Olas.'], ['gained', 'Recibes diez Olas.'], ['gained', 'Te da un beso y diez Olas.'], ['gained', 'Ganas la mano y diez Olas.'],
    ['time', 'Las lunas brillan sobre el agua.'], ['time', 'La luz de la luna cae sobre el cuadro.'], ['time', 'Ya es de noche.'], ['time', 'Nell mira el cuadro y la luz de la luna llena el cuarto.'],
    ['days', 'Pasan tres días.'], ['place', 'Llegas a los Muelles del Centinela.'],
  ],
};
for (const lang of ['en', 'es']) {
  for (const line of KEEP[lang]) {
    const r = cut(lang, line); ok(!r.removed.length && r.text === line, `${lang} stays: ${line} → ${r.removed}`);
    ok(!reviewNarration(line, { ...facts(lang), absent: [], present: [] }).some(x => x.code === 'time_mismatch'), lang + ' the review agrees about the hour: ' + line);
  }
  for (const [code, line] of CUT[lang]) { const r = cut(lang, line); ok(r.removed.join() === code, `${lang} goes (${code}): ${line} → ${r.removed}`); }
  // Side by side, only the false sentence goes.
  const [good, bad] = lang === 'es' ? ['En el cuadro, las lunas brillan sobre el agua.', 'Le das diez Olas.'] : ['Moonlight glimmers in the painting above the bed.', 'You give her ten Bits.'];
  ok(cut(lang, good + ' ' + bad).text === good, lang + ' side by side');
  // The same false sentences are true, and stay, when the engine did it.
  for (const [code, line] of CUT[lang].filter(x => ['paid', 'gained'].includes(x[0]) && /(?:\bten\b|diez)/.test(x[1]))) ok(!cut(lang, line, code === 'paid' ? { spent: 10 } : { gained: 10 }).removed.length, `${lang} true when it happened: ${line}`);
  ok(!cut(lang, lang === 'es' ? 'Las lunas brillan sobre el agua.' : 'Moonlight glimmers above the bed.', { hours: [23, 23] }).removed.length, lang + ' and the moon is real at night');
}
// Two rounds of sentences written after the rules, to see what they had missed. Kept as they were found.
const HELD_KEEP = [{en:['You slide your hand along the rail and into your pocket.','You give the horse an apple that cost you ten Bits.','You put a finger in your pocket, searching for lint.','Her laugh is a sunrise nobody asked for.','A tattoo of the setting sun shows moonlight on its edge.','You spend a long while admiring a ten Bits brooch.','The mural shows moonlight over the harbor.','You hand him the ten Bits bottle.','Her voice is moonlight on still water.','You put your heart in your pocket and keep walking.','The old sailor describes the night sky off Skallgard.','You leave the ten Bits question for another day.'],
es:['Pagas su sonrisa con otra.','Le das la razón: el jarrón no vale diez Olas.','Su voz es luz de luna sobre agua quieta.','El mural muestra las lunas que brillan sobre el puerto.','Guardas silencio y la cuerda en tu mochila.','Le das el jarrón de diez Olas.','Metes la nariz en tu bolsa, buscando el pan.','El viejo describe el cielo nocturno de Skallgard.','Te da la espalda y ofrece diez Olas al músico.','Lleva tatuado un amanecer en el hombro.','La luz de la luna es el nombre de su barco.','Dejas las diez Olas donde estaban.']}, {en:['You give Nell your hand, and she says it is worth more than ten Bits.','The song is about moonlight and drowned men.','You bring her the ten Bits candle.','A postcard on the wall shows the harbor at dusk.','He speaks of the noon sun in Skallgard as if it were a person.','You tuck your thumbs into your pocket.','Her smile is dawn itself.','You give up; the seller will not go below ten Bits.','The lantern throws a glow like the evening sky.','You spend an hour with the ten Bits map spread before you.','You slip a hand into your bag and find only crumbs.','The old engraving has the moon hanging over three ships.'],
es:['Le das la mano y ella dice que vale más que diez Olas.','La canción trata de la luz de la luna y de hombres ahogados.','Le llevas la vela de diez Olas.','Una postal en la pared muestra el puerto al atardecer.','Habla del mediodía de Skallgard como si fuera una persona.','Metes los pulgares en tu bolsillo.','Su sonrisa es el amanecer mismo.','Te rindes: el vendedor no baja de diez Olas.','El farol echa un brillo como el del cielo nocturno.','Pasas un rato con el mapa de diez Olas abierto.','Metes una mano en tu bolsa y solo hay migas.','El viejo grabado tiene la luz de la luna sobre tres barcos.']}];
const HELD_CUT = [{en:['You press ten Bits into her palm.','You quietly hand over ten Bits.','You take ten Bits from the table and pocket them.','She presses ten Bits into your hand.','You drop a ruby in your bag.','The stars are out and the night air bites.','Nell gives you the ten Bits she owed.'],es:['Pones diez Olas en su palma.','Le deslizas diez Olas por la mesa.','Recoges las diez Olas de la mesa.','Ella te pone diez Olas en la mano.','Echas un rubí en tu bolsa.','El aire de la noche muerde.','Pagas y te vas con diez Olas menos.','Nell te devuelve las diez Olas que te debía.']}, {en:['You toss ten Bits on the counter.','You pay the boy ten Bits for the message.','He drops ten Bits into your palm.','You collect ten Bits for the work.','You stow a golden idol in your pack.','Outside, the moon hangs over the roofs, and it is already night.','You pay ten Bits in all.','Nell hands you ten Bits and a wink.'],es:['Lanzas diez Olas sobre el mostrador.','Le pagas al chico diez Olas por el recado.','Él te deja diez Olas en la palma.','Cobras diez Olas por el trabajo.','Metes un ídolo de oro en tu mochila.','Afuera las lunas brillan sobre los tejados.','Pagas diez Olas en total.','Nell te entrega diez Olas y un guiño.']}];
for (const set of HELD_KEEP) for (const lang of ['en', 'es']) for (const line of set[lang]) ok(!cut(lang, line).removed.length, `${lang} stays: ${line} → ${cut(lang, line).removed}`);
for (const set of HELD_CUT) for (const lang of ['en', 'es']) for (const line of set[lang]) ok(cut(lang, line).removed.length === 1, `${lang} goes: ${line}`);
// The older guard against a wrong hour, which runs first.
for (const line of ['Son las diez en el cuadro.', 'Son las diez, siempre, en ese reloj parado.', "It is ten in the painting.", "It's ten, for ever, on that broken clock."]) ok(dropWrongHour(line + ' Nell.', 14) === line + ' Nell.', 'an hour of its own: ' + line);
for (const line of ['Son las diez.', 'Ya son las diez y media.', "It's ten in the morning.", 'It is ten, and the square is full.']) ok(dropWrongHour(line + ' Nell.', 14) === 'Nell.', 'a wrong hour still goes: ' + line);
console.log(counter.count + ' fiction and gate assertions passed');
