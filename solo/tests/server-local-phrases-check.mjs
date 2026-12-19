// Everyday phrasing for v43's homes, shift waits and party walks is decided locally, in EN and ES,
// without a model call; questions, negations and "we" without a party stay with the interpreter.
// Synthetic saves only: a fictional friend (Dante Test) and the alpha cast.
import {engine, CHARACTER, makeCounter} from './server-helpers.mjs';
import {createMockNarrator} from '../server/lib/narrator/mock.mjs';
import {epochAt} from '../server/lib/calendar.mjs';
import {diceRoller} from '../server/lib/rng.mjs';
import {editPersonalPlace} from '../server/lib/personal-places.mjs';
import {editContact} from '../server/lib/contacts.mjs';

const counter = makeCounter(), ok = counter.assert;
const E = engine(), mock = createMockNarrator();
// The interpreter never guesses here, so a pass means the local layer decided it.
const blind = {...mock, async interpret() { return {proposal: {affordance: null, intent: 'unclear', check: null}, usage: {}}; }};
const play = (s, action, narrator = mock) => E.playTurn({state: s, action, narrator, dice: diceRoller([12])});
const choose = async (s, id) => (await play(s, {type: 'choice', choiceId: id})).state;
const minuteOfDay = s => (8 * 60 + s.time.elapsedMinutes) % 1440;

async function scene(lang, {dante = false, inside = false, hour = 9} = {}) {
  let s = E.createState({characterInput: CHARACTER, startId: 'goldwind', language: lang, epoch: epochAt(new Date('2026-12-14T15:00:00Z'))});
  editPersonalPlace(s, E.world, {name: lang === 'es' ? 'La casa del muelle' : 'The dock house', kind: 'home', siteId: 'sentinel-docks', terms: lang === 'es' ? 'Alquilada por meses.' : 'Rented by the month.', guestsAllowed: true, confirmed: true});
  if (dante) {
    const id = 'local:contact:1';
    editContact(s, E.world, {name: 'Dante Test', kind: 'friend', role: 'Traveler', notes: 'An old friend.', lead: ''});
    s = await choose(s, 'search:' + id);
    if (s.personalContacts[0].siteId !== s.location.siteId) s = await choose(s, 'move:' + s.personalContacts[0].siteId);
    s = await choose(s, 'search:' + id);
    s = await choose(s, 'recruit:' + id);
    ok(s.party.companions.includes(id), lang + ': Dante joins the party');
  }
  if (s.location.siteId !== 'sentinel-docks') s = await choose(s, 'move:sentinel-docks');
  if (E.affordances(s).some(a => a.id === 'meet:local:nell' && a.available)) s = await choose(s, 'meet:local:nell');
  for (let i = 0; i < 20 && minuteOfDay(s) < hour * 60 - 30; i++) {
    const w = E.affordances(s).find(a => a.available && a.kind === 'wait' && a.minutes >= 60 && !a.id.startsWith('routine:')) || E.affordances(s).find(a => a.id === 'wait');
    s = await choose(s, w.id);
  }
  if (inside) s = await choose(s, E.affordances(s).find(a => a.available && a.id.startsWith('home:enter:')).id);
  return s;
}

const CASES = [
  [{}, 'home:enter:', ['I go home', 'I head home', 'I walk home', 'I go back home', 'Back home.', 'I make my way home', 'I go to the dock house', 'I go inside the dock house', 'I go inside', 'I return home'],
    ['Voy a casa', 'Me voy a casa', 'Vuelvo a casa', 'Regreso a casa', 'Voy a mi casa', 'Entro a casa', 'Entro en la casa del muelle', 'Me meto a casa', 'Vuelvo a la casa del muelle']],
  [{dante: true}, 'home:enter:', ['We go home', 'Dante and I go home', 'We head back home', 'Let\'s go home'], ['Vamos a casa', 'Volvemos a casa', 'Dante y yo vamos a casa', 'Nos vamos a casa']],
  [{}, 'home:invite:', ['I invite Nell to the dock house', 'I invite Nell home', 'I invite Nell to my home', 'I invite Nell inside', 'I go home with Nell', 'I ask Nell to come home with me'],
    ['Invito a Nell a la casa del muelle', 'Invito a Nell a casa', 'Invito a Nell a mi casa', 'Voy a casa con Nell', 'Me voy a casa con Nell', 'Le pido a Nell que venga a casa conmigo']],
  [{inside: true}, 'home:leave:', ['I leave home', 'I leave the house', 'I step outside', 'I go out', 'I head out', 'I leave the dock house'],
    ['Salgo de casa', 'Me voy de casa', 'Salgo a la calle', 'Salgo', 'Salgo de la casa del muelle']],
  [{hour: 22}, 'routine:wait:local:nell', ['I wait for Nell', 'I wait for Nell here', 'I wait until Nell comes back'], ['Espero a Nell', 'Espero a Nell aquí', 'Espero hasta que vuelva Nell']],
  [{dante: true}, 'move:old-quarter', ['We go to the Old Quarter', 'Dante and I walk to the Old Quarter', 'I go to the Old Quarter with Dante'], ['Vamos al Barrio Viejo', 'Dante y yo caminamos al Barrio Viejo', 'Voy al Barrio Viejo con Dante']],
  // Questions, negations, other places and "we" without a party: nothing is committed locally.
  [{hour: 22}, null, ['Where is Nell?', 'When does Nell come back?'], ['¿Dónde está Nell?', '¿Cuándo vuelve Nell?']],
  [{}, null, ['I don\'t want to go home yet', 'Should I go home?', 'I think about home', 'I invite Nell to dinner', 'I invite Nell to the tavern', 'We go home', 'Let\'s go home together', 'I wait for Nell to finish her story', 'I go to Nell\'s home'],
    ['No quiero ir a casa todavía', '¿Debería ir a casa?', 'Pienso en mi casa', 'Invito a Nell a cenar', 'Invito a Nell a la taberna', 'Vamos a casa', 'Volvemos a casa juntos', 'Espero a que Nell termine', 'Voy a la casa de Nell']],
  [{hour: 10}, null, ['I wait for Nell'], ['Espero a Nell']],
];

let local = 0;
for (const [opts, expect, en, es] of CASES) for (const [lang, list] of [['en', en], ['es', es]]) {
  const s0 = await scene(lang, opts);
  for (const text of list) {
    const r = await play(structuredClone(s0), {type: 'free', text}, blind);
    const picked = r.record.affordance || '', source = r.record.interpretation?.source || 'model';
    if (expect) {
      ok(picked.startsWith(expect) && /^local-/.test(source), `${lang} "${text}" → ${picked || 'nothing'} [${source}], want ${expect}`);
      local++;
    } else {
      const moved = JSON.stringify(r.state.location) !== JSON.stringify(s0.location) || (r.state.personalPlaces || []).some((p, i) => p.inside !== s0.personalPlaces[i].inside || p.invitedId !== s0.personalPlaces[i].invitedId) || r.state.time.elapsedMinutes - s0.time.elapsedMinutes > 30;
      ok(!moved && !/^(?:home:|routine:wait:|move:)/.test(picked), `${lang} "${text}" commits nothing locally (got ${picked || 'nothing'} [${source}])`);
    }
    if (opts.dante) ok(r.state.party.companions.includes('local:contact:1'), `${lang} "${text}" keeps Dante in the party`);
  }
}

// A first name shared by two known people is never enough on its own.
{
  let s = await scene('en');
  const nell = s.npcs['local:nell'];
  s.npcs['local:twin'] = {...structuredClone(nell), id: 'local:twin', name: {en: 'Nell Merrow', es: 'Nell Merrow'}, siteId: 'old-quarter'};
  const r = await play(structuredClone(s), {type: 'free', text: 'I invite Nell home'}, blind);
  ok(!/^home:invite:/.test(r.record.affordance || ''), 'a shared first name does not pick one of two Nells');
  const full = await play(structuredClone(s), {type: 'free', text: 'I invite Nell Brackwater home'}, blind);
  ok(full.record.affordance === 'home:invite:local:place:1:local:nell', 'the full name still identifies her: ' + full.record.affordance);
}

console.log(`${counter.count} local phrase assertions passed (${local} phrases decided locally, EN and ES)`);
