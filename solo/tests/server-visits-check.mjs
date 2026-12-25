// Going to somebody's house in ordinary words (owner screenshot, 25 December: "Lilibeth's house isn't currently
// available as a travel destination, so the journey hasn't begun"). Invented people; the DM is simulated.
import { engine, CHARACTER, makeCounter } from './server-helpers.mjs';
import { diceRoller } from '../server/lib/rng.mjs';
import { epochAt } from '../server/lib/calendar.mjs';
import { validateState } from '../server/lib/state.mjs';
import { spokenVisit, withoutMachineTalk } from '../server/lib/visits.mjs';

const E = engine(), counter = makeCounter(), ok = counter.assert, NELL = 'local:nell';
let seen = null;
const dm = narration => ({ id: 's', live: false, async interpret() { return { proposal: { affordance: null, intent: 'x', check: null }, usage: {} }; }, async narrate(c) { seen = c; return { proposal: { narration, speaker: null, speech: [], choices: [], proposals: [], summary: 'x' }, usage: {} }; } });
const run = async (s, text, narration = 'The lamps are lit and the kettle is already on.') => { seen = null; const r = await E.playTurn({ state: structuredClone(s), action: { type: 'free', text }, narrator: dm(narration), dice: diceRoller([10, 10, 10]) }); validateState(r.state, E.world); return r; };
const at = s => (s.personalPlaces || []).find(p => p.inside)?.name || s.history.storyPlace?.name?.[s.language] || '';

const T = {
  en: { note: "GM: I mean my room at Lilibeth's, she is my teacher", offer: '"Tonight, I\'d like a little time with you. I\'ll bring supper to Lilibeth\'s, if you\'ll have me."', look: 'I look at Nell',
    alone: ["I go back to Lilibeth's", "I want to go home to Lilibeth's", "I travel to Lilibeth's house", "*I go to Lilibeth's house to sleep*", "i go to lilibeth's house"],
    us: ["*We head back to Lilibeth's*", "Let's go to Lilibeth's", "\"I'd love that.\" *I kiss his cheek and we walk to Lilibeth's house together*", "*I take Nell's hand and lead her to Lilibeth's house*", "I walk home with Nell to Lilibeth's", 'We return to Lilibeths house', "\"Come, let's go home to Lilibeth's before she wakes.\" *I start walking*"],
    no: ["Do we go to Lilibeth's?", "I don't go to Lilibeth's", "Tomorrow I go to Lilibeth's", "I tell Nell to go to Lilibeth's", "She goes to Lilibeth's", "I go to Lilibeth's table", 'I think about going to Lilibeth\'s', "I look at Lilibeth's hands", "If we go to Lilibeth's she will worry"] },
  es: { note: 'DM: hablo de mi cuarto en casa de Lilibeth, ella es mi maestra', offer: '«Esta noche quisiera un rato contigo. Llevo la cena a casa de Lilibeth, si me aceptas.»', look: 'Miro a Nell',
    alone: ['Voy a casa de Lilibeth', 'Regreso donde Lilibeth', 'Me voy a lo de Lilibeth', '*camino hasta la casa de Lilibeth*', 'voy a casa de lilibeth antes de dormir'],
    us: ['*volvemos a casa de Lilibeth*', 'Vamos donde Lilibeth', '"Me encantaría." *le beso la mejilla y caminamos juntos a casa de Lilibeth*', '*le tomo la mano a Nell y la llevo a casa de Lilibeth*', '"Ven, volvamos a casa de Lilibeth antes de que despierte"', '*nos vamos los dos para la casa de Lilibeth*'],
    no: ['¿Vamos a casa de Lilibeth?', 'No voy a casa de Lilibeth', 'Mañana voy a casa de Lilibeth', 'Le digo a Nell que vaya a casa de Lilibeth', 'Pienso en volver a casa de Lilibeth', 'Si vamos a casa de Lilibeth se va a preocupar', 'Miro las manos de Lilibeth'] },
};
for (const lang of ['en', 'es']) {
  const t = T[lang], base = E.createState({ characterInput: CHARACTER, startId: 'goldwind', language: lang, origin: {}, epoch: epochAt(new Date('2026-12-19T15:00:00Z')) }), n = base.npcs[NELL];
  n.placeId = 'goldwind'; n.siteId = 'sovereign-harbor'; base.location = { placeId: 'goldwind', siteId: 'sovereign-harbor' }; n.met = true; base.history.focus = NELL; base.purse.bits = 69;
  for (const s of t.no) ok(!spokenVisit(s, lang, ['Lilibeth']), lang + ' nobody goes: ' + s);

  const known = (await run(base, t.note, '(DM) Noted.')).state, far = structuredClone(known), offered = (await run(base, t.look, t.offer)).state;
  far.location.siteId = 'commons-harbor'; far.npcs[NELL].siteId = 'commons-harbor';
  const partner = s => { const x = structuredClone(s); x.npcs[NELL].bond = { stage: 'together', since: 1, moments: 0 }; x.preferences = { ...x.preferences, romance: 'light', adultCharacter: true }; return x; };
  const party = s => { const x = structuredClone(s); x.npcs[NELL].status = 'companion'; x.party.companions = [NELL]; return x; };
  for (const [where, s] of [['new', base], ['known', known], ['another district', far], ['offered', offered]]) {
    for (const line of t.alone) { const r = await run(s, line); ok(/Lilibeth/i.test(at(r.state)) && r.state.purse.bits === 69, lang + ' ' + where + ' gets there: ' + line + ' → ' + r.record.affordance); }
    for (const [who, x] of [['partner', partner(s)], ['party', party(s)], ...(where === 'offered' ? [['whoever offered', s]] : [])]) for (const line of t.us) {
      const r = await run(x, line); ok(/Lilibeth/i.test(at(r.state)), lang + ' ' + where + ' ' + who + ' arrive: ' + line + ' → ' + r.record.affordance);
      ok(seen.npcs.some(p => p.id === NELL), lang + ' ' + where + ' ' + who + ' together: ' + line);
      if (where !== 'new' && where !== 'offered') ok(seen.npcs.some(p => /Lilibeth/.test(JSON.stringify(p.name))), lang + ' ' + where + ' and she is home: ' + line);
    }
  }
  ok(!(await run(base, t.us[0])).state.party.companions.length, lang + ' somebody who was only standing near does not join');
  ok(!/Lilibeth/.test(at((await run(known, t.no[1])).state)), lang + ' a no is a no');
}
// The machine does not speak in the story.
const shot = 'His beard brushes your temple.\n\n"There are things I should\'ve told you yesterday."\n\nYou\'re still at the Sovereign Harbor. Lilibeth\'s house isn\'t currently available as a travel destination, so the journey hasn\'t begun.';
const clean = withoutMachineTalk(shot); ok(clean.removed === 1 && !/destination|journey/.test(clean.text) && /should've told you/.test(clean.text) && /Sovereign Harbor/.test(clean.text), 'the sentence of the screenshot is gone: ' + clean.text);
for (const s of ['La casa de Lilibeth no está disponible como destino, así que el viaje no ha comenzado.', 'That is not a valid destination.', 'El trayecto todavía no ha comenzado.']) ok(withoutMachineTalk(s).removed === 1, 'machine talk: ' + s);
for (const s of ['The journey was long and the rain never stopped.', 'El viaje fue largo.', '"The trip hasn\'t begun and you already complain," she says.', 'The last room is not available tonight.', 'Your destination is a low house with a blue door.']) ok(withoutMachineTalk(s).removed === 0, 'story: ' + s);
{
  const s = E.createState({ characterInput: CHARACTER, startId: 'goldwind', language: 'en', origin: {}, epoch: epochAt(new Date('2026-12-19T15:00:00Z')) });
  const r = await run(s, 'I look around', shot); ok(!/destination/.test(r.response.narration), 'not on the page either');
  ok((await run(s, 'I look around', 'That is not a valid destination.')).response.narration.length > 10, 'and never an empty page');
}
console.log(counter.count + ' visits assertions passed');
