// DM invariants that hold whatever the player's wording and whatever the interpreter picks (issue #80).
// 1. Going up to the room with someone never becomes going alone; consent is never assumed.
// 2. Talk is not action: a question, refusal, maybe or quoted line never commits the player.
// 3. Plain everyday steps resolve in the engine without a paid interpretation call.
// 4. Offers the interpreter can never commit are not sent to it; the narrator gets a short market list.
import { engine, CHARACTER, makeCounter } from './server-helpers.mjs';
import { createMockNarrator } from '../server/lib/narrator/mock.mjs';
import { buildPrompt } from '../server/lib/narrator/prompt.mjs';
import { epochAt } from '../server/lib/calendar.mjs';
import { diceRoller } from '../server/lib/rng.mjs';
import { editContact } from '../server/lib/contacts.mjs';
import { notAnAct } from '../server/lib/engine.mjs';

const E = engine(), mock = createMockNarrator(), counter = makeCounter(), ok = counter.assert;
let interpretCalls = 0;
const seen = [];
const counting = { ...mock, async interpret(c) { interpretCalls++; seen.push(['interpret', c]); return mock.interpret(c); }, async narrate(c) { seen.push(['narrate', c]); return mock.narrate(c); } };
const picks = id => ({ ...counting, async interpret(c) { interpretCalls++; seen.push(['interpret', c]); return { proposal: { affordance: id, intent: 'scripted pick', check: null }, usage: {} }; } });
const play = (state, action, narrator = counting) => E.playTurn({ state, action: typeof action === 'string' ? { type: 'choice', choiceId: action } : action, narrator, dice: diceRoller([10, 10, 10]) });
const free = text => ({ type: 'free', text });
const fresh = lang => E.createState({ characterInput: CHARACTER, startId: 'goldwind', language: lang, epoch: epochAt(new Date('2026-12-14T15:00:00Z')) });
const sig = s => JSON.stringify([s.purse.bits, s.location, s.party, s.inventory.map(i => i.id + i.qty), s.lodging || null, s.health, s.time.elapsedMinutes > 0]);

// ---------------------------------------------------------------- 1. the room, together or not at all
async function roomScene(lang, invited) {
  let s = fresh(lang);
  editContact(s, E.world, { name: 'Mara Quill', kind: 'friend', role: 'Traveler', notes: 'A synthetic test acquaintance', lead: '' });
  s = (await play(s, free(lang === 'en' ? 'I rent a private room' : 'Alquilo un cuarto privado'))).state;
  s = (await play(s, 'lodging:leave')).state;
  const search = 'search:local:contact:1';
  s = (await play(s, search)).state;
  if (s.personalContacts[0].siteId !== s.location.siteId) s = (await play(s, 'move:' + s.personalContacts[0].siteId)).state;
  s = (await play(s, search)).state;
  const guest = s.personalContacts[0].id;
  // Synthetic setup: the contact was found elsewhere; place them in the inn's common room with the player.
  if (s.location.siteId !== s.lodging.siteId) {
    for (const o of [s.npcs[guest], s.personalContacts[0]]) { o.placeId = s.lodging.placeId; o.siteId = s.lodging.siteId; }
    s = (await play(s, 'move:' + s.lodging.siteId)).state;
  }
  s = (await play(s, 'talk:' + guest)).state;
  if (invited) s = (await play(s, 'lodging:invite:' + guest)).state;
  return { s, guest };
}
const TOGETHER = {
  en: ["Let's head up to my room together", 'I take Mara up to my room', 'Come with me to my room', 'We go upstairs to my room', 'I lead Mara to my room'],
  es: ['Subamos juntos a mi cuarto', 'Llevo a Mara a mi cuarto', 'Acompáñame a mi habitación', 'Subimos a mi cuarto', 'Guío a Mara hasta mi cuarto'],
};
for (const lang of ['en', 'es']) {
  for (const text of TOGETHER[lang]) {
    let { s, guest } = await roomScene(lang, true);
    let r = await play(s, free(text), picks('lodging:return'));
    ok(r.state.lodging.inside && r.state.lodging.guestId === guest && r.state.purse.bits === s.purse.bits, `${lang} "${text}" with an accepted invitation: both go up, nothing charged`);
    ({ s, guest } = await roomScene(lang, false));
    r = await play(s, free(text), picks('lodging:return'));
    ok(!r.state.lodging.inside && r.response.action.id === 'lodging:invite:' + guest && r.state.purse.bits === s.purse.bits, `${lang} "${text}" without one: the invitation is asked downstairs, nobody goes up`);
  }
  // Explicitly alone stays alone.
  const { s } = await roomScene(lang, true);
  const r = await play(s, free(lang === 'en' ? 'I go up to my room alone' : 'Subo solo a mi cuarto'), picks('lodging:return'));
  ok(r.state.lodging.inside && !r.state.lodging.guestId, `${lang}: "alone" goes up alone`);
}
{
  // Whole evening: invitation at the door, up together, then back downstairs where the guest still is.
  let { s, guest } = await roomScene('es', false);
  s = (await play(s, free('Subamos juntos a mi cuarto'), picks('lodging:return'))).state;
  ok(s.lodging.invitedId === guest && !s.lodging.inside, 'the mock guest accepts the invitation at the threshold');
  s = (await play(s, free('Subamos juntos a mi cuarto'), picks('lodging:return'))).state;
  ok(s.lodging.inside && s.lodging.guestId === guest, 'then they go up together');
  const inside = E.contextFor(s, free('Hola'), E.affordances(s), []);
  ok(inside.npcs.map(n => n.id).join() === guest, 'inside, the guest is the only person present');
  s = (await play(s, free('Salgo de mi cuarto'))).state;
  const downstairs = E.contextFor(s, free('Hola'), E.affordances(s), []);
  ok(!s.lodging.inside && downstairs.npcs.some(n => n.id === guest), 'back downstairs, the guest is still there');
  // A person who is not a personal contact is never brought up: they answer instead.
  let t = fresh('en');
  t = (await play(t, free('I rent a private room'))).state;
  t = (await play(t, 'lodging:leave')).state;
  t = (await play(t, 'meet:local:oswin')).state;
  const r = await play(t, free("Oswin, let's go up to my room"), picks('lodging:return'));
  ok(!r.state.lodging.inside && /oswin/.test(r.response.action?.id || '') && r.state.purse.bits === t.purse.bits, 'Oswin answers; nobody is moved or charged');
}

// ---------------------------------------------------------------- 2. talk is not action
ok(notAnAct('Tell me about Duskmire Haven') === 'inquiry' && notAnAct('¿Es cómoda la posada?') === 'question' && notAnAct('Hoy no voy a trabajar') === 'negation' && notAnAct('Quizás duerma en la posada más tarde') === 'hypothetical' && notAnAct('"Mañana zarparé", digo') === 'speech', 'reasons are classified');
for (const text of ['I sail to Duskmire Haven', "I'd like to sail to Duskmire Haven", 'Sí, zarpo a Duskmire Haven', 'Sí zarpo a Duskmire Haven', 'I check if the wall can be climbed', 'Reviso si se puede trepar el muro', 'Duermo en la posada hasta la mañana', '"Vamos," le digo a Nell, y camino hacia los muelles con ella'])
  ok(notAnAct(text) === null, `plain act: "${text}"`);

async function place(lang, where) {
  let s = fresh(lang);
  if (where === 'commons') s = (await play(s, 'move:commons-harbor')).state;
  if (where === 'docks' || where === 'companion') { s = (await play(s, 'move:sentinel-docks')).state; s = (await play(s, 'meet:local:nell')).state; s.npcs['local:nell'].relationship.trust = 3; }
  if (where === 'companion') s = (await play(s, 'recruit:local:nell')).state;
  return s;
}
const NOT_ACTS = [
  ['harbor', 'travel:duskmire-haven:deck', { en: ['Tell me about Duskmire Haven', 'Have you ever sailed to Duskmire Haven?', 'Maybe I should sail to Duskmire Haven later', "I don't want to sail to Duskmire Haven today", '"I will sail to Duskmire Haven tomorrow," I say'], es: ['Háblame de Duskmire Haven', '¿Alguna vez has navegado a Duskmire Haven?', 'Quizás debería zarpar a Duskmire Haven más tarde', 'No quiero zarpar a Duskmire Haven hoy', '"Mañana zarparé a Duskmire Haven", digo'] }],
  ['commons', 'work:labor', { en: ['What is it like to work the docks?', "I won't work today", 'Maybe I could work here tomorrow'], es: ['¿Cómo es trabajar en los muelles?', 'Hoy no voy a trabajar', 'Tal vez podría trabajar aquí mañana'] }],
  ['harbor', 'rest:inn', { en: ['Is the inn comfortable?', "I don't want to sleep yet"], es: ['¿Es cómoda la posada?', 'Todavía no quiero dormir'] }],
  ['harbor', 'lodging:rent', { en: ['Are the private rooms nice?', "I'm not renting a room"], es: ['¿Son bonitos los cuartos privados?', 'No voy a alquilar un cuarto'] }],
  ['harbor', 'move:old-quarter', { en: ['Tell me about the Old Quarter', 'Is the Old Quarter dangerous?'], es: ['Háblame del Barrio Viejo', '¿Es peligroso el Barrio Viejo?'] }],
  ['docks', 'recruit:local:nell', { en: ['Nell, would you like to travel someday?'], es: ['Nell, ¿te gustaría viajar algún día?'] }],
  ['companion', 'dismiss:local:nell', { en: ['What would you do if we parted ways?', 'I could never leave you behind, Nell'], es: ['¿Qué harías si nos separáramos?', 'Nunca te dejaría atrás, Nell'] }],
];
for (const [where, id, byLang] of NOT_ACTS) for (const lang of ['en', 'es']) {
  const s0 = await place(lang, where);
  ok(E.affordances(s0).find(a => a.id === id)?.available, `${id} is on offer at ${where}`);
  for (const text of byLang[lang]) {
    const r = await play(s0, free(text), picks(id));
    ok(sig(r.state) === sig(s0) || (r.response.action?.id !== id && r.state.purse.bits === s0.purse.bits && JSON.stringify(r.state.location) === JSON.stringify(s0.location) && JSON.stringify(r.state.party) === JSON.stringify(s0.party)), `${lang} "${text}": the interpreter's ${id} is refused`);
  }
}
const ACTS = [
  ['harbor', 'travel:duskmire-haven:deck', { en: ['I sail to Duskmire Haven', "I'd like to sail to Duskmire Haven"], es: ['Zarpo a Duskmire Haven', 'Sí, zarpo a Duskmire Haven'] }],
  ['commons', 'work:labor', { en: ['I work the docks until evening'], es: ['Trabajo en el muelle hasta la tarde'] }],
  ['harbor', 'rest:inn', { en: ['I sleep at the inn'], es: ['Duermo en la posada hasta la mañana'] }],
  ['docks', 'recruit:local:nell', { en: ['Nell, will you travel with me?'], es: ['Nell, ¿viajas conmigo?'] }],
  ['companion', 'dismiss:local:nell', { en: ['I part ways with Nell here'], es: ['Me despido de Nell aquí'] }],
];
for (const [where, id, byLang] of ACTS) for (const lang of ['en', 'es']) {
  const s0 = await place(lang, where);
  for (const text of byLang[lang]) {
    const r = await play(s0, free(text), picks(id));
    ok(r.response.action?.id === id, `${lang} "${text}": a plain act still goes through (${r.response.action?.id})`);
  }
}
const climber = { ...counting, async interpret() { return { proposal: { affordance: null, intent: 'risky', check: { skill: 'athletics', dc: 13, mode: 'normal', stakes: 'harm', reason: 'climb' } }, usage: {} }; } };
for (const [text, rolls] of [['I climb the harbor wall', true], ['Could I climb the harbor wall?', false], ['Trepo el muro del puerto', true], ['¿Podría trepar el muro?', false]]) {
  const r = await play(fresh(/[¿ñ]|Trepo/.test(text) ? 'es' : 'en'), free(text), climber);
  ok(Boolean(r.response.check) === rolls, `"${text}": ${rolls ? 'rolls' : 'asks, no roll'}`);
}
{
  const s0 = fresh('es');
  const r = await play(s0, free('Compro pasaje en cubierta a Duskmire Haven'), picks('travel:duskmire-haven:deck'));
  ok(r.response.action?.id === 'travel:duskmire-haven:deck', 'buying passage is travel, not a market stall');
}

// ---------------------------------------------------------------- 3. everyday steps without a paid call
const STEPS = {
  en: [['I go to the Sentinel Docks', 'move:sentinel-docks'], ['I walk to the Old Quarter', 'move:old-quarter'], ["I head to the Hunters' Lodge", 'move:hunters-lodge'], ['I look around', 'look'], ['I look around the harbor', 'look'], ['I wait for an hour', 'wait'], ['I wait', 'wait']],
  es: [['Voy a los Muelles del Centinela', 'move:sentinel-docks'], ['Camino al Barrio Viejo', 'move:old-quarter'], ['Voy a la Logia de los Cazadores', 'move:hunters-lodge'], ['Miro alrededor', 'look'], ['Observo el puerto', 'look'], ['Espero una hora', 'wait'], ['Espero', 'wait']],
};
for (const [lang, list] of Object.entries(STEPS)) for (const [text, id] of list) {
  const before = interpretCalls;
  const r = await play(fresh(lang), free(text));
  ok(r.response.action?.id === id && interpretCalls === before, `${lang} "${text}" → ${id} without interpretation`);
}
{
  let s = await place('en', 'docks');
  let before = interpretCalls;
  let r = await play(s, free('I talk to Nell'));
  ok(r.response.action?.id === 'talk:local:nell' && interpretCalls === before, 'talking to someone here by name needs no interpretation');
  before = interpretCalls;
  await play(s, free('I ask Nell about the ships'));
  ok(interpretCalls === before + 1, 'a topic goes to the interpreter');
  const harbor = fresh('en');
  before = interpretCalls;
  await play(harbor, free('I look around for the satchel'));
  ok(interpretCalls === before + 1, 'looking for something is a search, not a glance');
  const met = (await play(harbor, 'meet:local:oswin')).state;
  before = interpretCalls;
  await play(met, free('I talk to Oswin'));
  ok(interpretCalls === before + 1, 'a person with a story beat here is left to the interpreter');
}

// ---------------------------------------------------------------- 4. lighter prompts
{
  seen.length = 0;
  const s = fresh('en');
  await play(s, free('I study the crowd around the clerks'));
  const ictx = seen.find(([k]) => k === 'interpret')[1], nctx = seen.find(([k]) => k === 'narrate')[1];
  ok(!ictx.affordances.some(a => ['buy', 'change', 'consume', 'social'].includes(a.kind)), 'the interpreter is not shown offers it can never commit');
  ok(nctx.affordances.filter(a => a.kind === 'buy').length <= 4, 'the narrator gets at most four goods outside a market turn');
  const full = E.contextFor(s, free('I study the crowd around the clerks'), E.affordances(s), []);
  ok(buildPrompt('interpret', ictx).turn.length < buildPrompt('interpret', full).turn.length * 0.85, 'the interpretation prompt is at least 15% lighter at a harbor market');
  seen.length = 0;
  const quote = await play(s, free('How much is an oilskin coat?'));
  ok(seen.length === 0 && quote.record.calls.length === 0, 'authoritative local quote needs neither interpretation nor narration');
  ok(quote.state.purse.bits === s.purse.bits && quote.state.history.purchaseOffer?.items[0]?.id === 'pl-6-1', 'quote preserves the purse and records the canonical item');
  ok(quote.response.choices.some(a => a.id.startsWith('buy:confirm:')), 'quote provides a real versioned confirmation');
  const clothes = E.contextFor(s, free('Where can I buy clothes?'), E.affordances(s), []);
  ok(clothes.clothingMarket.some(a => a.id === 'buy:pl-6-3'), 'clothing context includes the actual fine-outfit offer even if ordinary choices are trimmed');
}

console.log(counter.count + ' DM invariant assertions passed (room company, talk is not action, local steps, lighter prompts; EN/ES)');
