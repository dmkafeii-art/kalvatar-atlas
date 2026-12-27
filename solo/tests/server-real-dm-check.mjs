// What fourteen turns with the real GM showed (26 December): a message that does several things, somebody everybody
// mentions and nobody meets, a lead on the wrong side of town, a birthday and an hour told wrong. Invented saves.
import { engine, CHARACTER, makeCounter } from './server-helpers.mjs';
import { diceRoller } from '../server/lib/rng.mjs';
import { epochAt } from '../server/lib/calendar.mjs';
import { editContact, contactsHere } from '../server/lib/contacts.mjs';
import { worksForThem } from '../server/lib/wages.mjs';
import { validateState } from '../server/lib/state.mjs';
import { walkOf, groupOf, toldPlace, looksFor, spokenAfter, awaitedRole, dropWrongHour, FOUND } from '../server/lib/compound.mjs';

const E = engine(), counter = makeCounter(), ok = counter.assert, W = E.world;
// Reading, on its own.
const MOVES = [{ id: 'move:a', names: ['The Sentinel Docks', 'Los Muelles del Centinela'] }, { id: 'move:b', names: ['The Commons · Lower Harbor', 'El Común · Puerto Bajo'] }];
for (const [t, id] of [['"Nos vemos, Ada." *vuelvo a los Muelles del Centinela con Nell* "Nell, ¿qué tal?"', 'move:a'], ['voy al Puerto Bajo y busco a Ada', 'move:b'], ['"See you, Ada." *I head back to the Sentinel Docks* "Nell, hello."', 'move:a'], ['*we walk to the Lower Harbor*', 'move:b'],
  ['"Vuelvo a los Muelles del Centinela mañana."', null], ['*mañana voy a los Muelles del Centinela*', null], ['*no voy a los Muelles del Centinela*', null], ['¿Voy a los Muelles del Centinela?', null], ['*quiero ir algún día a los Muelles del Centinela*', null], ['*ataco al guardia y corro a los Muelles del Centinela*', null], ['*pienso en los Muelles del Centinela*', null], ["*I don't go to the Sentinel Docks*", null]]) ok(walkOf(t, MOVES) === id, 'walk: ' + t + ' → ' + walkOf(t, MOVES));
ok(looksFor('*voy al puerto y busco a Ada*', 'Ada') && looksFor('*I go there and look for Ada*', 'Ada Lark') && !looksFor('*voy al puerto*', 'Ada') && !looksFor('"Busco a Ada."', 'Ada'), 'who is looked for');
ok(spokenAfter('"Adiós, Ada." *camino* "Nell, oye."', [{ id: 'n', name: 'Nell Brackwater' }]) === 'n' && spokenAfter('"Adiós, Ada."', [{ id: 'n', name: 'Nell' }]) === null, 'who is spoken to on arrival');
for (const [t, w] of [['*voy con Nell a hablar con quien paga las cuadrillas*', 'quien paga las cuadrillas'], ['*ayudo hasta que llegue quien paga las cuadrillas, y me presento*', 'quien paga las cuadrillas'], ['*espero al capataz*', 'el capataz'], ['*busco a la encargada del almacén y le hablo*', 'la encargada del almacen'], ['*I wait for the paymaster*', 'the paymaster'], ['*I help until the foreman arrives*', 'the foreman'], ['*I go to talk to whoever pays the crews*', 'whoever pays the crews'],
  ['*busco a quien me robó la bolsa*', null], ['*I look for whoever killed him*', null], ['*busco a Ada*', null], ['"¿Quién paga las cuadrillas?"', null], ['*no espero al capataz*', null], ['*miro el mar*', null]]) ok(awaitedRole(t) === w, 'awaited: ' + t + ' → ' + awaitedRole(t));
ok(dropWrongHour('Trabajas una hora. Son las diez y treinta y ocho. Nadie llega.\n\n«Son las diez», dice Ada.', 9) === 'Trabajas una hora. Nadie llega.\n\n«Son las diez», dice Ada.', 'a wrong hour goes, and what somebody says stays');
ok(dropWrongHour('Son las nueve y media. Sopla el viento.', 21) === 'Son las nueve y media. Sopla el viento.' && dropWrongHour("It's ten in the morning. Gulls.", 9) === 'Gulls.' && dropWrongHour('Son las velas del puerto.', 3) === 'Son las velas del puerto.', 'a right one stays');
for (const [text, reply, player, want] of [['De acuerdo.', '«Si me haces ese trabajo, las cinco Olas son tuyas. ¿De acuerdo?»', '', true], ['"Deal."', '"I will pay you 5 Bits for the morning."', '', true], ['Aquí están. Mis 5 Olas, por favor.', '', '', true], ['Trato hecho', '«Son 5 Olas.»', '¿Me pagas 5 Olas si cotejo la carga?', true],
  ['Trato hecho', '«Te guío por 5 Olas al día.»', 'Necesito un guía', false], ['"Deal, here you are."', '"I charge 5 Bits a day as a guide."', 'I need a guide', false], ['Te contrato por 5 Olas', '«Las cinco Olas son tuyas»', '', false], ['*miro el mar*', '', '', false]]) ok(worksForThem(text, { reply, player }) === want, 'who works for whom: ' + text + ' / ' + reply);
for (const [t, g] of [['"Gracias." *me despido de las dos, camino hasta donde están las pescaderas del muelle y saludo a una de ellas* "Buenas."', 'pescaderas'], ['*busco a los estibadores*', 'estibadores'], ['*I walk over to where the fishwives are*', null], ['*I go to look for the fishwives*', 'fishwives'], ['*camino hasta los muelles*', null], ['*mañana busco a las pescaderas*', null], ['"¿Dónde están las pescaderas?"', null], ['*no busco a las pescaderas*', null]]) ok(groupOf(t) === g || g === null && t.includes('where the') && groupOf(t) === 'fishwives', 'people of a trade: ' + t + ' → ' + groupOf(t));
ok(toldPlace(['No hay nadie.', 'Pregunta a las pescaderas. Las verás en el Puerto Bajo.'], 'pescaderas', MOVES) === 'move:b' && toldPlace(['Ask the fishwives at the Lower Harbor.'], 'fishwives', MOVES) === 'move:b' && toldPlace(['Las pescaderas van de los Muelles del Centinela al Puerto Bajo.'], 'pescaderas', MOVES) === null && toldPlace(['El Puerto Bajo es grande.'], 'pescaderas', MOVES) === null, 'and where the story put them');
// In the game.
let seen = null, reply = {}; const dm = { id: 's', live: false, pick: null, async interpret() { return { proposal: { affordance: dm.pick, intent: 'x', check: null }, usage: {} }; }, async narrate(c) { seen = c; return { proposal: { narration: 'Gulls.', speaker: null, choices: [], proposals: [], summary: 'x', ...(typeof reply === 'function' ? reply(c) : reply) }, usage: {} }; } };
const play = async (s, text) => { const r = await E.playTurn({ state: structuredClone(s), action: { type: 'free', text }, narrator: dm, dice: diceRoller([10, 10]) }); validateState(JSON.parse(JSON.stringify(r.state)), W); return r; };
for (const lang of ['en', 'es']) {
  const t = (a, b) => lang === 'es' ? b : a, s = E.createState({ characterInput: CHARACTER, startId: 'goldwind', language: lang, origin: {}, epoch: epochAt(new Date('2026-12-26T14:00:00Z')) }), nell = s.npcs['local:nell'];
  s.location.siteId = 'sentinel-docks'; nell.met = true; s.history.focus = nell.id;
  // Whoever pays the crews turns up, by a name of this save, once.
  reply = c => ({ narration: t('"Five, then," says ', '«Cinco, entonces», dice ') + c.nameCandidates[0].name + '.', speaker: c.nameCandidates[0].id, speech: [{ index: 0, npc: c.nameCandidates[0].id }], newNpc: { id: c.nameCandidates[0].id, role: 'worker' } });
  const said = t('*I go with Nell to talk to whoever pays the crews* "I will check your manifest for 5 Bits."', '*voy con Nell a hablar con quien paga las cuadrillas* "Cotejo su manifiesto por 5 Olas."');
  // The very words of the live test: a question said aloud does not turn the act into one.
  for (const picked of [null, 'talk:local:nell']) { dm.pick = picked; await play(s, t('"Yes, tell them." *I go with Nell to talk to whoever pays the crews* "Good morning. I will check your manifest until noon for 5 Bits. Deal?"', '"Sí, cuéntaselo." *voy con Nell a hablar con quien paga las cuadrillas* "Buenos días. Soy escribiente. Cotejo su manifiesto hasta el mediodía por 5 Olas. ¿Trato hecho?"')); ok(seen.resolution.awaited && seen.nameCandidates.length, lang + ' with a question at the end, ' + picked); }
  dm.pick = null;
  let r = await play(s, said); ok(/now they meet/.test(seen.resolution.awaited?.rule) && !seen.resolution.unasked, lang + ' they are to be met now');
  const boss = Object.values(r.state.npcs).find(n => n.memory.some(m => m.text.startsWith(FOUND))); ok(boss && r.response.speaker, lang + ' and are: ' + boss?.name.en);
  reply = {}; await play(r.state, said); ok(!seen.resolution.awaited, lang + ' not a second one');
  // The job itself: accepting it costs nothing, doing it is paid, and the employer is nobody's hired hand.
  const told = structuredClone(r.state), offer = t('"Check the two sheets before noon and the 5 Bits are yours. Agreed?"', '«Quiero las sumas revisadas antes del mediodía. Si me haces ese trabajo, las cinco Olas son tuyas. ¿De acuerdo?»');
  told.history.focus = boss.id; told.history.lastExchange = { ...told.history.lastExchange, npc: boss.id, reply: offer }; told.history.replies = [offer]; const purse = told.purse.bits;
  reply = { narration: t('"Good," she says.', '«Bien», dice.') }; let job = await play(told, t('"Agreed."', '"De acuerdo."')); ok(job.state.purse.bits === purse && !job.state.party.companions.includes(boss.id), lang + ' accepting a job neither costs nor hires');
  reply = { narration: t('"Five Bits, as agreed," she says.', '«Cinco Olas, como acordamos», dice.'), proposals: [{ type: 'wage', bits: 5, npc: boss.id }] };
  job = await play(told, t('"Agreed." *I check the two sheets until noon and hand them over* "Here they are. My 5 Bits, please."', '"De acuerdo." *cotejo las dos hojas hasta el mediodía, reviso las sumas y se las entrego* "Aquí están. Mis 5 Olas, por favor."'));
  ok(job.state.purse.bits === purse + 5 && !job.state.party.companions.includes(boss.id) && job.state.time.elapsedMinutes > told.time.elapsedMinutes, lang + ' the work is paid to whoever did it: ' + (job.state.purse.bits - purse)); reply = {};
  // A contact the Atlas ties to the Lower Harbor is looked for there; one with a district in its notes, there.
  const c = structuredClone(s); editContact(c, W, { name: 'Merit', kind: 'friend', role: '', notes: t('She once corrected a sum.', 'Una vez corrigió una suma.'), lead: '' }); editContact(c, W, { name: 'Ada', kind: 'friend', role: '', notes: 'x', lead: t('Last seen at the Sovereign Harbor.', 'La vi en el Puerto Soberano.') });
  ok(contactsHere(c, W).map(a => a.contactSite).join() === 'commons-harbor,sovereign-harbor', lang + ' the right side of town: ' + contactsHere(c, W).map(a => a.contactSite));
  dm.pick = 'search:local:contact:2'; r = await play(c, t('*I ask around for Ada*', '*pregunto por Ada*')); dm.pick = null;
  // "I go there and look for her": one message, one meeting.
  r = await play(r.state, t('*I go to the Sovereign Harbor and look for Ada*', '*voy al Puerto Soberano y busco a Ada*'));
  ok(r.state.location.siteId === 'sovereign-harbor' && r.state.npcs['local:contact:2']?.met && r.state.history.focus === 'local:contact:2', lang + ' found on arrival');
  // Goodbye, the walk, and hello, in one breath.
  r = await play(r.state, t('"See you soon, Ada." *I head back to the Sentinel Docks* "Nell, do you remember my grandfather?"', '"Nos vemos pronto, Ada." *vuelvo a los Muelles del Centinela con Nell* "Nell, ¿te acuerdas de mi abuelo?"'));
  ok(r.state.location.siteId === 'sentinel-docks' && r.state.history.focus === 'local:nell' && /Nell/.test(seen.resolution.sequence), lang + ' and Nell is the one who answers: ' + r.state.location.siteId + ' ' + r.state.history.focus);
  ok(/never add them again/.test(seen.resolution.clockRule), lang + ' the walk is already on the clock');
  // Goodbye to both, the walk to people the story has placed, and the greeting.
  const away = structuredClone(s); away.history.lastExchange = { ...(r.state.history.lastExchange), npc: 'local:nell', reply: t('"Ask the fishwives. You will find them at the Lower Harbor."', '«Pregunta a las pescaderas. Las encontrarás en el Puerto Bajo.»') };
  r = await play(away, t('"See you later, Nell." *I say goodbye, walk to where the fishwives are and greet one of them* "Good afternoon. Do you know Merit?"', '"Nell, nos vemos luego." *me despido, camino hasta donde están las pescaderas del muelle y saludo a una de ellas* "Buenas tardes. ¿Conoce usted a Merit?"'));
  ok(r.state.location.siteId === 'commons-harbor' && seen.resolution.awaited?.who === t('one of the fishwives', 'una de las pescaderas'), lang + ' there, with one of them: ' + r.state.location.siteId + ' ' + seen.resolution.awaited?.who);
  // The day and the month together.
  await play(s, t('"Nell, when is your birthday?"', '"Nell, ¿cuándo es tu cumpleaños?"'));
  const own = seen.lore.find(l => l.entry === 'nell-brackwater')?.text || ''; ok(own.includes(t('Ezra 11th (birth sign: Albatross)', '11 de Ezra (signo: Albatros)')), lang + ' birthday: ' + own.slice(0, 160));
  // Didi, by name.
  await play(s, t('"Do you know Didi?"', '"¿Conoces a Didi?"')); ok(seen.lore.filter(l => l.entry === 'didi').every(l => /by name only|solo por su nombre/.test(l.text)) && seen.lore.some(l => l.entry === 'didi'), lang + ' Didi by name');
}
console.log(counter.count + ' real GM assertions passed');
