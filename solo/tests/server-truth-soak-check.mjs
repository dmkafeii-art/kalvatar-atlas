// The save, the story and the GM's memory say the same thing, for hundreds of turns, with a GM who lies about a third
// of the time. No model is called. See solo/TRUTH.md for what each number means; truth-soak.mjs runs it by hand.
import { E, party, play } from './truth-soak.mjs';
import { makeCounter } from './server-helpers.mjs';
import { diceRoller } from '../server/lib/rng.mjs';
import { validateState } from '../server/lib/state.mjs';
import { plainTruth, readCorrection, withoutFalseClaims } from '../server/lib/gate.mjs';
import { repeatedRequest } from '../server/lib/request-stall.mjs';

const counter = makeCounter(), ok = counter.assert, copy = structuredClone;
// ------------------------------------------------------------------ long games: 100, 300 and 500 turns
let turns = 0;
for (const [seed, n, lang] of [[11, 100, 'es'], [12, 100, 'en'], [3, 300, 'es'], [4, 300, 'en'], [21, 500, 'es'], [22, 500, 'en']]) {
  const r = await play({ seed, turns: n, lang }), tag = `seed ${seed}, ${n} turns, ${lang}: `, why = ' ' + r.examples.slice(0, 4).join(' || ');
  turns += r.turns;
  ok(r.turns === n, tag + 'the whole game is played: ' + r.turns);
  ok(!Object.keys(r.conflicts).length, tag + 'nobody is in two places' + why);
  ok(!Object.keys(r.shown).length, tag + 'no lie is shown' + why);
  ok(!Object.keys(r.stored).length, tag + 'no lie is remembered' + why);
  ok(Object.values(r.lies).reduce((a, b) => a + b, 0) > n / 8, tag + 'the GM did lie: ' + JSON.stringify(r.lies));
  ok(r.fine > n / 3 && r.lost === 0, tag + 'nothing true is cut' + why);
  ok(!r.ledger && !r.jumps && !r.clock && !r.over, tag + 'coins, place, clock and prompt size hold' + why);
  ok(r.longestStuck < 3, tag + 'no answer comes back again and again: ' + r.longestStuck);
  // One telling per turn and, now and then, one reading of a free line: what the game spent before the gate (1.1).
  ok(r.calls <= n * 1.4, tag + 'no extra calls: ' + r.calls);
  if (n >= 300) ok(['talk', 'part', 'meet', 'buy', 'move'].every(k => r.kinds[k] >= n / 30), tag + 'talk, partings, reunions, purchases and travel: ' + JSON.stringify(r.kinds));
}
ok(turns === 1800, 'turns played: ' + turns);

// ------------------------------------------------------------------ the gate, sentence by sentence
const sites = [{ id: 'docks', names: ['The Sentinel Docks', 'Los Muelles del Centinela'] }];
const facts = (language, more) => ({ language, here: ['Goldwind', 'Ventoro', 'The Old Quarter', 'El barrio viejo'], elsewhere: sites, outdoors: true, hours: [11, 11], minutes: 5, spent: 0, gained: 0, sums: [], owned: ['Rope', 'Cuerda'], said: '', ...more });
const cut = (lang, text, more) => withoutFalseClaims(text, facts(lang, more)).removed.join();
for (const [lang, text, code, more] of [
  ['es', 'Llegan por fin a los Muelles del Centinela.', 'place'], ['es', 'Media hora después, llegas a los Muelles del Centinela.', 'place'], ['es', 'Pagas 4 Olas después.', ''], ['es', 'Caminan un rato y, por fin, llegas a los Muelles del Centinela.', 'place'],
  ['es', 'Entras en la posada.', 'place'], ['es', 'Entras en la posada.', '', { outdoors: false }], ['es', '¿Entras en la posada?', ''], ['es', 'Si entras en la posada, verás a Merit.', ''], ['es', 'Los marineros llegan a los Muelles del Centinela.', ''],
  ['es', '«Ya estás en los Muelles del Centinela», miente ella.', ''], ['es', 'Le pagas 4 Olas.', 'paid'], ['es', 'Le pagas 4 Olas.', '', { spent: 4 }], ['es', 'Le pagas 4 Mareas y 7 Olas.', '', { spent: 47 }], ['es', 'Le pagas 9 Olas.', 'paid', { spent: 40 }],
  ['es', 'El cuarto cuesta 4 Olas.', ''], ['es', 'Recibes 20 Olas.', 'gained'], ['es', 'Recibes 20 Olas.', '', { gained: 20 }], ['es', 'Guardas la daga en tu mochila.', 'item'], ['es', 'Guardas la cuerda en tu mochila.', ''], ['es', 'Guardas la carta en tu mochila.', '', { said: 'Guardo la carta' }],
  ['es', 'Pasan tres días.', 'days'], ['es', 'Pasan tres días.', '', { minutes: 4320 }], ['es', 'Al día siguiente, la plaza bulle.', 'days'], ['es', 'Al día siguiente, la plaza bulle.', '', { minutes: 480, dayChanged: true }], ['es', 'Cada año pasan dos días así.', ''],
  ['es', 'He corregido tu bolsa.', 'mended', { talk: true }], ['es', 'He corregido tu bolsa.', '', { talk: true, changed: true }], ['es', 'Ya es de noche.', 'time'],
  ['en', 'You finally arrive at the Sentinel Docks.', 'place'], ['en', 'Half an hour later, you reach the Sentinel Docks.', 'place'], ['en', 'You reach for her hand.', ''], ['en', 'You could reach the Sentinel Docks by noon tomorrow.', ''], ['en', 'You enter the common room.', 'place'],
  ['en', 'You pay 4 Bits.', 'paid'], ['en', 'You would pay 4 Bits.', ''], ['en', 'Three days go by.', 'days'], ['en', 'One day goes by.', '', { minutes: 1000 }], ['en', 'You slip the ring into your pocket.', 'item'], ['en', 'I have updated your purse.', 'mended', { talk: true }], ['en', 'You reach the Old Quarter.', ''],
]) { const expected = code; ok(cut(lang, text, more) === expected, `${lang} "${text}" → "${cut(lang, text, more)}", not "${expected}"`); }
const mixed = withoutFalseClaims('Nell sonríe. «Qué día», dice. Pasan tres días. La brisa huele a sal.', facts('es'));
ok(mixed.text === 'Nell sonríe. «Qué día», dice. La brisa huele a sal.', 'only the false sentence goes: ' + mixed.text);
ok(plainTruth(['paid'], facts('es', { said: 'Pago la cena' }), { place: 'x', clock: '11:00', lang: 'es' }) === 'No se ha cobrado nada todavía.', 'whoever tried to pay is told that nothing was charged');
ok(plainTruth(['paid'], facts('es', { said: 'Miro el mar' }), { place: 'x', clock: '11:00', lang: 'es' }) === '', 'whoever did not is not bothered');

// Narrative review: legitimate relational beats, quoted decisions, remembered scenes and promises.
for (const [lang, line, more] of [
  ['es', 'Nell te toma de la mano. «Esta noche no; prefiero quedarme aquí contigo.»'],
  ['en', 'Nell takes your hand. “Not tonight; I would rather stay here with you.”'],
  ['es', 'Le das un beso en la frente. Nell sonríe.'],
  ['en', 'You give her a kiss on the forehead. Nell smiles.'],
  ['es', 'Nell te mira como si fueras la luna.'],
  ['en', 'Nell looks at you as if you were the moon.'],
  ['es', 'Nell apoya la frente contra la tuya. «¿Te acuerdas de aquella noche?»'],
  ['en', 'Nell rests her forehead against yours. “Do you remember that night?”'],
  ['es', '«Te quiero», dice Nell. «No tienes que responder.»'],
  ['en', '“I love you,” Nell says. “You do not have to answer.”'],
  ['es', '«Te pagaré diez Olas mañana», promete Nell.'],
  ['en', '“I will pay you ten Bits tomorrow,” Nell promises.'],
  ['es', 'Recuerdas aquella noche junto a la ventana.'],
  ['en', 'You remember that night beside the window.'],
  ['es', 'Al día siguiente, Nell te sonríe.', { minutes: 480, dayChanged: true }],
  ['en', 'The next morning, Nell smiles at you.', { minutes: 480, dayChanged: true }],
  ['es', '«No quiero ir más lejos. ¿Podemos hablar?»'],
  ['en', '“I do not want to go any further. Can we talk?”'],
]) {
  const result = withoutFalseClaims(line, facts(lang, { outdoors: false, ...more }));
  ok(result.text === line && !result.removed.length, lang + ' legitimate relational beat stays verbatim: ' + line);
}

// ------------------------------------------------------------------ a GM with one fixed story, through the engine
const says = (es, extra = {}) => ({ id: 's', live: false, async interpret() { return { proposal: { affordance: null, intent: 'x', check: null }, usage: {} }; }, async narrate(c) { says.ctx = c; return { proposal: { narration: es, speaker: null, speech: [], choices: [], proposals: [], summary: es.slice(0, 180), ...extra }, usage: {} }; } });
const go = (state, text, dm, type = 'free') => E.playTurn({ state: copy(state), action: { type, text }, narrator: dm, dice: diceRoller([12, 12, 12]) });
{
  const s = party('es'), at = s.location.siteId, r = await go(s, 'Seguimos caminando un rato', says('El viento sopla entre los toldos. Ya estás en El barrio de la banca. Alguien canta.', { proposals: [{ type: 'note', kind: 'fact', text: 'Ya estás en El barrio de la banca' }], summary: 'Llegas a El barrio de la banca.' }));
  ok(r.state.location.siteId === at && !/barrio de la banca/.test(r.response.narration) && /viento/.test(r.response.narration), 'an arrival that did not happen: ' + r.response.narration);
  ok(!/barrio de la banca/.test(JSON.stringify([r.state.history.recent, r.state.history.lastExchange, r.state.history.replies, r.state.history.notebook])), 'not in the summary, the replies or the notebook either');
  ok(/banca|banking|move:/.test(JSON.stringify(r.response.choices[0])), 'and the real way there is the first button: ' + JSON.stringify(r.response.choices[0]));
}
// ------------------------------------------------------------------ what the player corrects stays corrected
for (const [text, want, stands] of [['no, Didi es mi hermana, no mi novia', 'Didi es mi hermana, no mi novia', true], ['En realidad Nell nació en Skallgard', 'Nell nació en Skallgard', true], ['eso no fue lo que pasó', null, false], ['no, tengo 60 Orsales', 'tengo 60 Orsales', false], ['Actually, Nell was born at sea', 'Nell was born at sea', true], ["that's not what happened", null, false]]) {
  const c = readCorrection([text]); ok(c && c.text === want && c.stands === stands, `"${text}" → ${JSON.stringify(c)}`);
}
for (const text of ['no hagas hablar a Nell', '¿no era mi hermana?', 'no, gracias', 'que Nell responda', 'recuerda que debo volver']) ok(readCorrection([text]) === null, 'not a correction: ' + text);
{
  let s = (await go(party('es'), 'Le cuento a Nell quién es Dessa', says('Nell escucha y dice que Dessa es tu prima lejana del sur, según recuerda.'))).state;
  s = (await go(s, '(no, Dessa es mi hermana mayor)', says('Tienes razón: Dessa es tu hermana mayor.'))).state;
  ok((s.history.notebook || []).some(n => n.by === 'player' && /hermana mayor/.test(n.text)), 'the correction is written down');
  ok(!/prima lejana/.test(JSON.stringify(s.history.recent)), 'and the line it corrects is not kept as fact: ' + JSON.stringify(s.history.recent.slice(-3)));
  for (let i = 0; i < 100; i++) s = (await go(s, '"Me gusta esta ciudad"', says(`La brisa número ${i} trae olor a sal y a pan recién hecho.`))).state;
  await go(s, '"Dessa, ¿te acuerdas de casa?"', says('Dessa asiente despacio.'));
  ok(/hermana mayor/.test(JSON.stringify(says.ctx.notebook || says.ctx)), 'a hundred turns later the GM still reads it');
}
{ const s = party('es'), r = await go(s, '(arregla mi ficha)', says('Listo: he corregido tu ficha.')); ok(r.state.purse.bits === s.purse.bits && !/he corregido/.test(r.response.narration) && /nada se ha movido/.test(r.response.narration), 'the GM cannot say it fixed what it did not: ' + r.response.narration); }

// ------------------------------------------------------------------ a loop is the same act without a result, not the same words
{
  const s = party('es'), ask = text => repeatedRequest(s, { inCharacter: text, outOfCharacter: [] }, { type: 'free' });
  s.history.requestStall = { ...ask('Llévame al faro viejo') };
  ok(ask('Vamos ya hacia el faro').count === 2, 'the same act in other words counts again'); ok(ask('Llévame al mercado').count === 1, 'another destination does not'); ok(ask('Compro el faro').count === 1, 'another act does not');
}
// ------------------------------------------------------------------ saves from before, however they disagree
const broken = {
  'a companion set apart and present at once': s => { s.history.sceneApart = [s.party.companions[1]]; },
  'talking to somebody who is not here': s => { const n = s.npcs[s.party.companions[1]]; n.offDuty = { until: s.time.elapsedMinutes + 600, placeId: s.location.placeId, stays: true }; s.history.focus = n.id; },
  'a last exchange from another place': s => { s.history.lastExchange = { placeId: s.location.placeId, siteId: 'hunters-lodge', player: 'a', reply: 'b' }; },
  'a companion here but placed elsewhere': s => { const n = s.npcs[s.party.companions[1]]; n.siteId = 'hunters-lodge'; const c = (s.personalContacts || []).find(x => x.id === n.id); if (c) c.siteId = n.siteId; },
  'in a story place that is elsewhere': s => { s.history.storyPlace = { turn: 1, placeId: s.location.placeId, siteId: 'hunters-lodge', name: { en: 'Old warehouse', es: 'Almacén viejo' } }; },
};
for (const [name, spoil] of Object.entries(broken)) for (const lang of ['es', 'en']) {
  const s = party(lang); spoil(s); ok(E.truthConflicts(s).includes(name), lang + ' the old save has it: ' + name + ' / ' + E.truthConflicts(s));
  const before = JSON.stringify(s), r = await go(s, lang === 'es' ? '"Buenos días"' : '"Good morning"', says('La brisa trae olor a sal desde los muelles.'));
  ok(JSON.stringify(s) === before, name + ': the stored save is not touched by reading it');
  ok(!E.truthConflicts(r.state).length && validateState(copy(r.state), E.world), lang + ' one turn later it agrees with itself: ' + name);
  ok(r.state.purse.bits === s.purse.bits && JSON.stringify(r.state.inventory) === JSON.stringify(s.inventory) && JSON.stringify(r.state.party.companions) === JSON.stringify(s.party.companions), name + ': coins, things and party stay as they were');
}
console.log(counter.count + ' truth soak assertions passed, ' + turns + ' long turns');
