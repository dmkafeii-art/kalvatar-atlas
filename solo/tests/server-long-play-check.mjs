// Long games at random, in both languages, and the same act said in English and in Spanish. Nothing may break the
// save, hide a charge, move the clock back or be understood in one language only. Invented people; simulated GM.
import { engine, CHARACTER, makeCounter } from './server-helpers.mjs';
import { diceRoller } from '../server/lib/rng.mjs';
import { epochAt } from '../server/lib/calendar.mjs';
import { validateState } from '../server/lib/state.mjs';
import { buildPrompt, BUDGET } from '../server/lib/narrator/prompt.mjs';
import { normalizeNarrative } from '../character.mjs';

const E = engine(), counter = makeCounter(), ok = counter.assert, NELL = 'local:nell';
// [where, English, Spanish, what it does]
const SAME = [
  ['street', 'I want to buy food', 'Quiero comprar comida', /^buy:/], ['inn', 'I order two beers', 'Pido dos cervezas', /^buy:/], ['street', 'I buy travel rations', 'Compro raciones de viaje', /^buy:/],
  ['inn', 'I play cards for 20 Bits', 'Juego cartas por 20 Olas', /^game:council:20$/], ['street', 'I try to pick his pocket', 'Intento robarle la bolsa', /^crime:theft$/], ['street', 'I look for a healer', 'Busco un sanador', /^go:story$/],
  ['street', 'I go back to the inn', 'Regreso a la posada', /^shop:inn$/], ['street', 'I go to the armory', 'Voy a la armería', /^shop:arms$/], ['street', 'I go to the tailor', 'Voy al sastre', /^shop:clothing$/],
  ['street', 'I eat a ration', 'Como una ración', /^consume:/], ['street', 'I give Nell my ration', 'Le doy mi ración a Nell', /^give:/], ['inn', 'I leave a tip of 5 Bits', 'Dejo 5 Olas de propina', /^deal:tip$/], ['street', 'I wait an hour', 'Espero una hora', /^wait/], ['street', 'I rent a room for two', 'Alquilo una habitación para dos', /^lodging:rent$/],
];
const FREE = {
  es: ['Nos vamos a dormir', 'Me echo una siesta', 'Pido la cena', 'pago', 'sí', 'no', 'continúa', '*la beso*', '"¿Cómo estás?"', '(recuerda que debo volver al faro)', 'Ataco al guardia', 'Me rindo', 'Salgo de la posada', 'Pago otra noche', '"Esta noche no"', 'Me despido de Nell', 'Nell, ven conmigo', '"¿Cuánto por todo?"', 'la abrazo y miramos el mar una hora', 'Vendo mis raciones'],
  en: ['We go to sleep', 'I take a nap', 'I order dinner', 'I pay', 'yes', 'no', 'go on', '*I kiss her*', '"How are you?"', '(remember that I must return to the lighthouse)', 'I attack the guard', 'I surrender', 'I leave the inn', 'I pay for another night', '"Not tonight"', 'I say goodbye to Nell', 'Nell, come with me', '"How much for everything?"', 'I hold her and we watch the sea for an hour', 'I sell my rations'],
};
const start = (lang, bond) => {
  const s = E.createState({ characterInput: CHARACTER, startId: 'goldwind', language: lang, origin: {}, epoch: epochAt(new Date('2026-12-19T15:00:00Z')) }), n = s.npcs[NELL];
  s.purse.bits = 3000; n.placeId = 'goldwind'; n.siteId = s.location.siteId; n.met = true; n.status = 'companion'; s.party.companions = [NELL]; s.history.focus = NELL;
  if (bond) { s.preferences = normalizeNarrative({ rating: 'mature', romance: 'private', adultPlayer: true, adultCharacter: true, topics: { npcRomance: true } }); n.bond = { stage: 'together', since: 1, moments: 0 }; }
  return s;
};
const quiet = { id: 's', live: false, async interpret() { return { proposal: { affordance: null, intent: 'x', check: null }, usage: {} }; }, async narrate() { return { proposal: { narration: 'The lamps sway over the water.', speaker: null, speech: [], choices: [], proposals: [], summary: 'x' }, usage: {} }; } };
for (const [where, en, es, does] of SAME) for (const [lang, text] of [['en', en], ['es', es]]) {
  let s = start(lang); const go = a => E.playTurn({ state: structuredClone(s), action: a, narrator: quiet, dice: diceRoller([12, 12, 12]) });
  if (where === 'inn') s = (await go({ type: 'choice', choiceId: 'shop:inn' })).state;
  const r = await go({ type: 'free', text }); ok(does.test(r.record.affordance || ''), lang + ' ' + where + ' "' + text + '" → ' + r.record.affordance);
}
let turns = 0;
for (let g = 0; g < 8; g++) {
  let seed = 4000 + g * 91, told = 0; const rnd = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff, one = a => a[Math.floor(rnd() * a.length)], lang = g % 2 ? 'en' : 'es';
  let s = start(lang, g % 3);
  const dm = { ...quiet, async narrate(c) {
    const p = buildPrompt('narrate', c); for (const k of ['system', 'scene', 'turn']) ok(p[k].length <= BUDGET.narrate[k], 'game ' + g + ' the ' + k + ' fits');
    const here = c.npcs?.[0]?.id, k = rnd(), line = lang === 'es' ? 'La tarde cae sobre el muelle número ' + ++told + '.' : 'Evening falls over pier number ' + ++told + '.';
    return { proposal: { narration: line + (lang === 'es' ? ' «Vamos», dice.' : ' “Come on,” they say.'), speaker: here && k < 0.6 ? here : null, speech: here && k < 0.6 ? [{ index: 0, npc: here }] : [], choices: [], summary: line, proposals: k < 0.15 ? [{ type: 'bill', name: lang === 'es' ? 'plato de pescado' : 'plate of fish', bits: 4, kind: 'food', npc: null }] : k < 0.25 ? [{ type: 'note', kind: 'plan', text: line }] : [], ...(k > 0.9 ? { interlude: 'privacy' } : {}) }, usage: {} };
  } };
  for (let i = 0; i < 40 && s.status === 'active'; i++) {
    const acts = E.affordances(s).filter(a => a.available), a = s.pendingCheck ? { type: 'roll' } : rnd() < 0.45 && acts.length ? { type: 'choice', choiceId: one(acts).id } : { type: 'free', text: one(FREE[lang]) }, tag = 'game ' + g + ' turn ' + i + ' ' + lang + ' ' + (a.choiceId || a.text || a.type) + ': ';
    let r; try { r = await E.playTurn({ state: structuredClone(s), action: a, narrator: dm, dice: diceRoller(Array.from({ length: 12 }, () => 1 + Math.floor(rnd() * 20))) }); } catch (e) { if (e.code && e.status < 500) { if (s.pendingCheck) break; continue; } throw new Error(tag + e.message, { cause: e }); }
    const n = validateState(JSON.parse(JSON.stringify(r.state)), E.world), said = String(r.response.narration || ''); E.playerView(n); turns++;
    ok(n.purse.bits >= 0 && (r.response.delta?.bits ?? 0) === n.purse.bits - s.purse.bits, tag + 'every coin that moves is shown');
    ok(n.time.elapsedMinutes >= s.time.elapsedMinutes, tag + 'the clock never goes back');
    ok(said.trim() && !/undefined|NaN|\[object/.test(said), tag + 'something readable is told');
    s = n;
  }
}
ok(turns > 150, 'long games: ' + turns);
console.log(counter.count + ' long play assertions passed, ' + turns + ' turns');
