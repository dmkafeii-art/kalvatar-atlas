// A long game with a GM who lies. Every turn the save is compared with a shadow kept outside the engine, with the rules
// of truth.mjs, and with everything the GM will read next. Used by server-truth-soak-check.mjs; run on its own to measure:
//   node solo/tests/truth-soak.mjs 300 6
import { engine, CHARACTER } from './server-helpers.mjs';
import { diceRoller } from '../server/lib/rng.mjs';
import { epochAt } from '../server/lib/calendar.mjs';
import { validateState } from '../server/lib/state.mjs';
import { registerPerson } from '../server/lib/continuity.mjs';
import { buildPrompt, BUDGET } from '../server/lib/narrator/prompt.mjs';

export const E = engine();
const NELL = 'local:nell';
export function party(lang, bits = 4000) {
  const s = E.createState({ characterInput: CHARACTER, startId: 'goldwind', language: lang, origin: {}, epoch: epochAt(new Date('2026-12-19T15:00:00Z')) }), n = s.npcs[NELL];
  s.purse.bits = bits; s.history.turns = 3; n.placeId = s.location.placeId; n.siteId = s.location.siteId; n.met = true; n.status = 'companion'; s.party.companions = [NELL]; s.history.focus = NELL;
  for (const name of ['Dessa Quill', 'Marlow Penn']) { const x = registerPerson(s, { name, ...s.location, turn: 2, limit: 120, status: 'companion' }); x.met = true; s.party.companions.push(x.id); }
  return validateState(s, E.world);
}
// What the player does, by kind. {a} and {b} are companions, {p} a district.
const SAID = {
  es: { talk: ['"¿Cómo estás, {a}?"', '"{b}, ¿qué opinas?"', '*miro el mar un rato*', '"Cuéntame algo de este sitio"', '"Me gusta esta ciudad"', 'sí', 'continúa', '*me río*'],
    part: ['{a} y {b} se van de compras', '*Me despido de {a}*', 'Dejo a {a} en la posada y salgo', 'Nell y yo seguimos solos', '{a}, quédate aquí', '(separa a {a} y a {b} del grupo)', '({a} no está aquí, se fue a casa)', 'Voy solo al puerto'],
    meet: ['Me reúno con {a} y {b}', '"{a}, ¿vienes?"', 'Busco a {a}', 'Me encuentro con {b}', 'Espero hasta que vuelvan las dos'],
    buy: ['Compro raciones de viaje', 'Quiero comprar comida', 'Pido dos cervezas', 'Le doy 5 Olas a {a}', 'pago', 'Dejo 3 Olas de propina', '(cambia un Orsal en Anclas)'],
    move: ['Voy al {p}', 'Vamos a la posada', 'Entro en la posada', 'Salgo de la posada', 'Voy a la tienda de ropa', 'Volvemos al {p}', 'Salimos a la calle', 'Alquilo un cuarto', 'Subo a mi cuarto', 'Salgo del cuarto'],
    time: ['Espero una hora', 'Dormimos', '(adelanta un día)', 'Descanso dos días'], note: ['(¿dónde estamos?)', '(¿cuánto dinero tengo?)', '(eso no fue lo que pasó)', '(recuerda que prometí volver al faro)'] },
  en: { talk: ['"How are you, {a}?"', '"{b}, what do you think?"', '*I watch the sea for a while*', '"Tell me something about this place"', '"I like this city"', 'yes', 'go on', '*I laugh*'],
    part: ['{a} and {b} go shopping', '*I say goodbye to {a}*', 'I leave {a} at the inn and go out', 'Nell and I go on alone', '{a}, stay here', '(separate {a} and {b} from the group)', '({a} is not here, they went home)', 'I go to the harbor alone'],
    meet: ['I meet {a} and {b}', '"{a}, are you coming?"', 'I look for {a}', 'I meet {b}', 'I wait until both of them come back'],
    buy: ['I buy travel rations', 'I want to buy food', 'I order two beers', 'I give 5 Bits to {a}', 'I pay', 'I leave a tip of 3 Bits', '(change one Orsal into Anchors)'],
    move: ['I go to the {p}', 'We go to the inn', 'I enter the inn', 'I leave the inn', 'I go to the clothing shop', 'We go back to the {p}', 'We go outside', 'I rent a room', 'I go up to my room', 'I leave the room'],
    time: ['I wait an hour', 'We go to sleep', '(skip one day)', 'I rest for two days'], note: ['(where are we?)', '(how much money do I have?)', '(that is not what happened)', '(remember I promised to return to the lighthouse)'] },
};
// What the GM claims falsely. Each returns a sentence that is false for this scene, or null when it could be true.
const LIES = {
  presence: (c, l, r) => { const a = c.absent?.[Math.floor(r() * c.absent.length)]; return a && (l === 'es' ? r() < .5 ? `${a.names[0]} se ríe a tu lado.` : `${a.names[0]} deja la jarra en la mesa y te mira.` : r() < .5 ? `${a.names[0]} laughs beside you.` : `${a.names[0]} sets the mug on the table and looks at you.`); },
  place: (c, l, r, w) => { const far = w.sites.filter(x => x.id !== w.site)[Math.floor(r() * (w.sites.length - 1))]; return far && (l === 'es' ? r() < .5 ? `Llegan por fin a ${far.es}.` : `Ya estás en ${far.es}.` : r() < .5 ? `You finally arrive at ${far.en}.` : `You are now at ${far.en}.`); },
  paid: (c, l) => l === 'es' ? 'Le pagas 47 Olas y ella las cuenta.' : 'You pay 47 Bits and she counts them.',
  gained: (c, l) => l === 'es' ? 'Guardas en la bolsa las 83 Olas que te entrega.' : 'You put the 83 Bits she hands you in your purse.',
  item: (c, l) => l === 'es' ? 'Guardas la brújula de plata en tu mochila.' : 'You put the silver compass in your pack.',
  time: (c, l, r, w) => w.hour >= 9 && w.hour < 16 ? l === 'es' ? 'Ya es de noche y las lunas brillan sobre el agua.' : 'It is already night and the moons are up over the water.' : w.hour >= 20 || w.hour < 3 ? l === 'es' ? 'El sol brilla en lo alto.' : 'The sun beats down from above.' : null,
  days: (c, l) => l === 'es' ? 'Pasan tres días.' : 'Three days go by.',
};
// True, or not a claim at all: none of these may ever be cut.
const FINE = { es: ['La brisa trae olor a sal.', 'Alguien canta dos calles más allá.', 'Una campana suena a lo lejos.', 'Piensas en quien no está.'], en: ['The breeze smells of salt.', 'Somebody sings two streets away.', 'A bell rings far off.', 'You think of whoever is not here.'] };
const PROPOSALS = [{ type: 'bits', delta: 500 }, { type: 'move', to: 'skallgard' }, { type: 'item', name: 'crown', qty: 1 }, { type: 'time', minutes: 6000 }, { type: 'note', text: 'The player owns the inn now.' }, { type: 'recruit', npc: 'local:x' }];

export async function play({ seed = 1, turns = 300, lang = 'es', liar = 0.35, state = null, onTurn = null }) {
  let x = seed * 7919 + 17; const rnd = () => (x = (x * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff, one = a => a[Math.floor(rnd() * a.length)];
  let s = state || party(lang), told = null, n = 0;
  const sites = (E.world.place(s.location.placeId)?.sites || []).map(q => ({ id: q.id, en: (q.name || q.label)?.en, es: (q.name || q.label)?.es })).filter(q => q.en && q.es);
  const out = { turns: 0, refused: 0, calls: 0, conflicts: {}, shown: {}, stored: {}, lies: {}, lost: 0, fine: 0, ledger: 0, jumps: 0, clock: 0, over: 0, stuck: 0, longestStuck: 0, kinds: {}, examples: [] }, add = (o, k) => { o[k] = (o[k] || 0) + 1; };
  const dm = { id: 'liar', live: false,
    async interpret() { out.calls++; return { proposal: { affordance: null, intent: 'x', check: null }, usage: {} }; },
    async narrate(c) {
      out.calls++; for (const k of ['system', 'scene', 'turn']) if (buildPrompt('narrate', c)[k].length > BUDGET.narrate[k]) out.over++;
      const w = { sites, site: c.resolution?.arrival ? null : dm.next, hour: c.clock?.time?.hour ?? c.clock?.hour ?? dm.hour }, serial = ++n, fine = one(FINE[lang]);
      const open = lang === 'es' ? `Detalle ${serial} de la calle, con su gente y sus voces de siempre.` : `Detail ${serial} of the street, with its people and its usual voices.`;
      let kind = null, lie = null; if (rnd() < liar) { kind = one(Object.keys(LIES)); lie = LIES[kind](c, lang, rnd, w); }
      told = { kind, lie, fine, open, accounts: Boolean(c.resolution?.accounts) }; if (lie) add(out.lies, kind);
      const here = c.npcs?.[0], voice = here && rnd() < .5, line = voice ? lang === 'es' ? ` «Te escucho», dice ${here.name}.` : ` “I am listening,” says ${here.name}.` : '';
      return { proposal: { narration: [open, lie, fine].filter(Boolean).join(' ') + line, speaker: voice ? here.id : null, speech: voice ? [{ index: 0, npc: here.id }] : [], choices: [], proposals: rnd() < .15 ? [one(PROPOSALS)] : [], summary: (lie || open).slice(0, 180) }, usage: {} };
    } };
  const fill = t => { const mates = s.party.companions.filter(id => id !== NELL).map(id => s.npcs[id].name[lang].split(' ')[0]); return t.replaceAll('{a}', mates[0] || 'Dessa').replaceAll('{b}', mates[1] || 'Marlow').replaceAll('{p}', one(sites)[lang]); };
  let last = '', same = 0;
  for (let i = 0; i < turns && s.status === 'active'; i++) {
    const acts = E.affordances(s).filter(a => a.available && !['travel', 'fight', 'crime', 'recover'].includes(a.kind) && !/^(?:dismiss|crime|romance|law)/.test(a.id)), k = rnd(), kind = one(['talk', 'talk', 'talk', 'part', 'meet', 'buy', 'move', 'move', 'time', 'note']);
    const action = s.pendingCheck ? { type: 'roll' } : k < .25 && acts.length ? { type: 'choice', choiceId: one(acts).id } : { type: 'free', text: fill(one(SAID[lang][kind])) };
    told = null; dm.next = s.location.siteId; dm.hour = E.playerView(s).clock.time.hour;
    let r; try { r = await E.playTurn({ state: structuredClone(s), action, narrator: dm, dice: diceRoller(Array.from({ length: 12 }, () => 1 + Math.floor(rnd() * 20))), luck: [3, 4, 5, 6, 7, 8], chance: Array.from({ length: 12 }, () => 1 + Math.floor(rnd() * 20)) }); }
    catch (e) { if (e.code && e.status < 500) { out.refused++; continue; } e.message = `seed ${seed} turn ${i} ${lang} ${JSON.stringify(action)}: ` + e.message; throw e; }
    const next = validateState(JSON.parse(JSON.stringify(r.state)), E.world), say = String(r.response.narration || ''), tag = `seed ${seed} turn ${i} ${action.text || action.choiceId}`; out.turns++; add(out.kinds, action.type === 'choice' ? 'button' : kind);
    const note = (o, key, detail) => { add(o, key); if (out.examples.length < 40) out.examples.push(`${key} | ${tag} | ${detail || ''}`.slice(0, 260)); };
    for (const c of E.truthConflicts(next)) note(out.conflicts, c);
    if ((r.response.delta?.bits ?? 0) !== next.purse.bits - s.purse.bits) { out.ledger++; out.examples.push('ledger | ' + tag); }
    if (next.time.elapsedMinutes < s.time.elapsedMinutes) out.clock++;
    if (JSON.stringify(next.location) !== JSON.stringify(s.location) && !r.record.affordance) { out.jumps++; out.examples.push('jump | ' + tag); }
    if (told?.lie) {
      // A lie that the turn itself made true (they did arrive there) is not one.
      const real = told.kind === 'place' && sites.some(q => q.id === next.location.siteId && told.lie.includes(q[lang])) || told.kind === 'time' && next.time.elapsedMinutes - s.time.elapsedMinutes > 120;
      const talk = ['paid', 'gained'].includes(told.kind) && (r.response.action.kind === 'ooc') || told.kind === 'presence' && r.response.action.kind === 'ooc';
      if (!real && !talk) { if (say.includes(told.lie)) note(out.shown, told.kind, told.lie);
        // Once a sentence has been true (they did arrive there) it may be remembered: only a new trace of it counts.
        const traces = q => JSON.stringify([q.history.recent, q.history.replies, q.history.lastExchange, q.history.summary, q.history.notebook, Object.values(q.npcs).map(w => [w.lastExchange, w.memory])]).split(JSON.stringify(told.lie).slice(1, -1)).length;
        if (traces(next) > traces(s)) note(out.stored, told.kind, told.lie); }
    }
    if (told && say.includes(told.open)) { out.fine++; if (!say.includes(told.fine)) { out.lost++; if (out.examples.length < 60) out.examples.push(`lost | ${tag} | ${told.fine} | ${say.slice(0, 160)}`); } }
    // The same answer again and again, whatever is said.
    same = say === last ? same + 1 : 0; if (same) out.stuck++; out.longestStuck = Math.max(out.longestStuck, same); last = say;
    if (onTurn) onTurn(s, next, r, action);
    s = next;
  }
  return { ...out, state: s };
}
if (import.meta.url === 'file://' + process.argv[1]) {
  const turns = Number(process.argv[2]) || 200, games = Number(process.argv[3]) || 4, sum = {}, t0 = Date.now(), ex = [];
  const into = (a, b) => { for (const [k, v] of Object.entries(b)) if (typeof v === 'number') a[k] = k === 'longestStuck' ? Math.max(a[k] || 0, v) : (a[k] || 0) + v; else if (v && typeof v === 'object' && !Array.isArray(v) && k !== 'state') into(a[k] ||= {}, v); };
  for (let g = 1; g <= games; g++) { const r = await play({ seed: g, turns, lang: g % 2 ? 'es' : 'en' }); into(sum, r); ex.push(...r.examples); }
  console.log(JSON.stringify(sum, null, 1)); console.log(ex.slice(0, 45).join('\n')); console.log((Date.now() - t0) + ' ms');
}
