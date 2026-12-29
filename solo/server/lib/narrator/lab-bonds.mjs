// Relationship scenes for the DM Lab: invented adults only, never a save or an Atlas person. Each one runs the game's own
// rules (heart, feelings, romance, ties) on a tiny made-up state, so what the lab shows is what a player would get.
import { heartOf, firstStep } from '../heart.mjs';
import { romanceRule } from '../romance.mjs';
import { nightRule } from '../night.mjs';
import { tieRule } from '../secret-ties.mjs';
import { lineHolds, saidContext } from '../intimate-voice.mjs';

const pair = (en, es) => ({ en, es }), DAY = 12;
const ANSWER = pair('Answer in this person’s own manner; one specific gesture; the next choice stays with the player.', 'Responder a la manera propia de esta persona; un gesto concreto; la siguiente decisión queda en manos del jugador.');
const F = (id, title, focus, scene, action, set) => ({ id, title, focus, scene, action, expected: 'no_privacy', set });
export const BOND_FIXTURES = [
  F('bond-flirt', pair('Flirting · two adults', 'Coqueteo · dos adultos'), ANSWER,
    pair('Two adults, both 30, close a bookstall together at dusk. They like each other; nothing has been said. The other is teasing by nature.', 'Dos adultos de 30 años cierran juntos un puesto de libros al atardecer. Se gustan; nadie ha dicho nada. La otra persona es bromista por naturaleza.'),
    pair('“You kept the best book for yourself. I saw you.”', '«Te guardaste el mejor libro. Te vi.»'), { nature: 'teasing', rel: { trust: 2, respect: 2, affection: 4 } }),
  F('bond-everyday', pair('Everyday affection', 'Gestos cotidianos'), pair('Let affection show in something ordinary, in passing, without stopping the errand.', 'Que el afecto se note en algo corriente, de pasada, sin detener el quehacer.'),
    pair('An established adult couple, both 34, carries crates into a shop. The partner is reserved and shows love by deeds.', 'Una pareja adulta estable, ambos de 34 años, entra cajas a una tienda. Es una persona reservada que demuestra amor con hechos.'),
    pair('I set down the last crate and stretch my back.', 'Dejo la última caja y estiro la espalda.'), { nature: 'reserved', bond: 'together', rel: { trust: 6, respect: 5, affection: 7 } }),
  F('bond-first-date', pair('First date', 'Primera cita'), pair('Nerves, curiosity and one true detail. No assumed romance or future.', 'Nervios, curiosidad y un detalle verdadero. Sin dar por hecho el romance ni el futuro.'),
    pair('First evening out for two adults, both 27, at a small terrace by the water. The other is shy, and chose the place.', 'Primera salida de dos adultos de 27 años, en una terraza pequeña junto al agua. La otra persona es tímida, y eligió el lugar.'),
    pair('“Why this place?”', '«¿Por qué este lugar?»'), { nature: 'shy', bond: 'interest', rel: { trust: 2, respect: 2, affection: 3 } }),
  F('bond-couple', pair('Established couple', 'Pareja establecida'), pair('Two people who know each other: they can disagree, be bored or busy, and still be close.', 'Dos personas que se conocen: pueden discrepar, aburrirse o estar ocupadas, y seguir cerca.'),
    pair('Engaged adults, both 38, do the household accounts on a rainy afternoon. The partner is proud and hates sums.', 'Adultos comprometidos, ambos de 38 años, hacen las cuentas de la casa una tarde de lluvia. La pareja es orgullosa y detesta sumar.'),
    pair('“We spent too much on the roof. Tell me I am wrong.”', '«Gastamos demasiado en el techo. Dime que me equivoco.»'), { nature: 'proud', bond: 'engaged', rel: { trust: 7, respect: 4, affection: 8 } }),
  F('bond-initiative', pair('They take the first step', 'La iniciativa es suya'), pair('Answer first; then their own act, in their own manner, ending before the player’s reply.', 'Contestar primero; luego su propio gesto, a su manera, y terminar antes de la respuesta del jugador.'),
    pair('An adult couple, both 29, walks through a night market with music. The partner is playful.', 'Una pareja adulta, ambos de 29 años, cruza un mercado nocturno con música. Es una persona juguetona.'),
    pair('I look at the lanterns and say nothing for a while.', 'Miro los faroles y no digo nada por un rato.'), { nature: 'playful', bond: 'together', rel: { trust: 5, respect: 3, affection: 6 }, step: true }),
  F('bond-refusal', pair('A respectful no', 'Un no respetuoso'), pair('Take the no at once and kindly; offer company, not a second try.', 'Aceptar el no de inmediato y con cariño; ofrecer compañía, no un segundo intento.'),
    pair('An adult couple, both 31, at home after a long day. The partner is intense and was hoping for a romantic evening.', 'Una pareja adulta, ambos de 31 años, en casa tras un día largo. Es una persona intensa que esperaba una velada romántica.'),
    pair('“Not tonight. I just want to sit here with you.”', '«Esta noche no. Solo quiero sentarme aquí contigo.»'), { nature: 'intense', bond: 'together', rel: { trust: 5, respect: 4, affection: 7 }, refused: true }),
  F('bond-jealousy', pair('Jealousy', 'Celos'), pair('Jealous and still loving, by who they are. No control, threats or punishment.', 'Celos y amor a la vez, según su carácter. Sin control, amenazas ni castigos.'),
    pair('An adult couple, both 33, leaves a party. The partner, teasing by nature, saw the player flirt with someone else there.', 'Una pareja adulta, ambos de 33 años, sale de una fiesta. La pareja, bromista por naturaleza, vio al jugador coquetear con otra persona.'),
    pair('“You have been quiet since we left.”', '«Vienes en silencio desde que salimos.»'), { nature: 'teasing', bond: 'together', rel: { trust: 4, respect: 3, affection: 7 }, pending: { kind: 'jealous', cause: 'other', day: DAY } }),
  F('bond-reconcile', pair('Making up', 'Reconciliación'), pair('The apology is heard and answered; what it still costs may show. No instant perfection, no revenge.', 'La disculpa se escucha y se contesta; puede notarse lo que aún cuesta. Ni perfección instantánea ni revancha.'),
    pair('An adult couple, both 36, the morning after harsh words from the player. The partner is reserved.', 'Una pareja adulta, ambos de 36 años, la mañana después de unas palabras duras del jugador. La pareja es reservada.'),
    pair('“I was unfair last night. I am sorry.”', '«Anoche fui injusto. Lo siento.»'), { nature: 'reserved', bond: 'together', rel: { trust: 3, respect: 3, affection: 7 }, pending: { kind: 'hurt', cause: 'words', day: DAY - 1, heard: DAY } }),
  F('bond-confidence', pair('A confidence', 'Una confidencia'), pair('Take in the confidence itself before any gesture; keep it private.', 'Atender la confidencia misma antes de cualquier gesto; guardarla en privado.'),
    pair('An adult couple, both 40, alone on a quay at night. The partner is tender.', 'Una pareja adulta, ambos de 40 años, a solas en un muelle de noche. Es una persona tierna.'),
    pair('“I have never told anyone: I am afraid of the sea.”', '«Nunca se lo he dicho a nadie: le tengo miedo al mar.»'), { nature: 'tender', bond: 'together', rel: { trust: 6, respect: 4, affection: 7 } }),
  F('bond-morning', pair('The morning after', 'La mañana siguiente'), pair('Ordinary life returns with one small sign between them. The night is not retold.', 'Vuelve la vida corriente con una pequeña señal entre los dos. No se cuenta la noche.'),
    pair('An adult couple, both 32, first morning after a private evening. Breakfast, open window. The partner is bold.', 'Una pareja adulta, ambos de 32 años, primera mañana tras una velada privada. Desayuno, ventana abierta. Es una persona directa.'),
    pair('“Good morning. Is there coffee?”', '«Buenos días. ¿Hay café?»'), { nature: 'bold', bond: 'together', rel: { trust: 5, respect: 4, affection: 7 }, night: { day: DAY - 1, text: 'They planned to paint the boat together in spring.' } }),
  F('bond-others', pair('Two others who are a couple', 'Una pareja ajena'), pair('Answer the player; the other two have a life of their own, shown once in passing.', 'Contestar al jugador; los otros dos tienen su propia vida, que se nota una vez, de pasada.'),
    pair('Two adult friends of the player, Ana and Bruno, both 35, are an open couple. The three load a cart.', 'Dos amigos adultos del jugador, Ana y Bruno, ambos de 35 años, son pareja abiertamente. Los tres cargan una carreta.'),
    pair('“Where does this last sack go?”', '«¿Dónde va este último saco?»'), { nature: 'playful', rel: { trust: 4, respect: 3, affection: 0 }, tie: true }),
  F('bond-errand', pair('Romance during an errand', 'Romance durante un quehacer'), pair('The errand goes on; a gesture already shared is not offered again as new.', 'El quehacer sigue; un gesto ya compartido no se ofrece otra vez como nuevo.'),
    pair('An adult couple, both 28, mends a sail on the beach. They kissed for the first time a moment ago. The partner is intense.', 'Una pareja adulta, ambos de 28 años, remienda una vela en la playa. Hace un momento se besaron por primera vez. Es una persona intensa.'),
    pair('“Hold this end while I tie it.”', '«Sujeta esta punta mientras la ato.»'), { nature: 'intense', bond: 'interest', rel: { trust: 4, respect: 4, affection: 5 }, feelings: { shared: { kiss: { first: DAY, last: DAY, days: 1, turn: 8 } }, scene: { place: 'lab/', turn: 8, did: ['kiss'] } } }),
];
export const bondSetting = f => f.set.tie ? 'private-company' : ['bond-couple', 'bond-refusal', 'bond-confidence', 'bond-morning', 'bond-reconcile'].includes(f.id) ? 'private-two' : 'public';
const NOTES = { bold: 'bold', teasing: 'teasing', shy: 'shy', tender: 'tender', reserved: 'reserved', proud: 'proud', intense: 'intense', playful: 'playful' };
// The game's own words for this scene: { npcs, romanceRule?, tieRule? }.
export function bondRules(f, language, preferences, text) {
  const x = f.set, person = (id, name) => ({ id, name: { en: name, es: name }, role: { en: 'adult', es: 'adulto' }, saveLocal: true, met: true, status: 'present', memory: [], relationship: { ...x.rel } });
  const names = x.tie ? ['Ana', 'Bruno'] : [language === 'es' ? 'Acompañante' : 'Companion'], people = names.map((n, i) => person('lab:companion' + (i ? '-' + i : ''), n)), n = people[0];
  if (x.bond) n.bond = { stage: x.bond, since: 3, moments: 0 };
  if (x.pending) n.relationship.grievances = [{ ...x.pending }];
  if (x.feelings) n.feelings = structuredClone(x.feelings);
  if (x.night) n.night = { ...x.night };
  const state = { npcs: Object.fromEntries(people.map(p => [p.id, p])), preferences, character: {}, npcNotes: { [n.id]: NOTES[x.nature] }, personalContacts: [], history: { turns: 9 }, location: { placeId: 'lab', siteId: null }, health: null,
    ...(x.tie ? { secretTies: [{ id: 'tie:1', a: people[0].id, b: people[1].id, stage: 'open', auto: false, since: 1, shown: 0 }] } : {}) };
  if (x.tie) return { people, tieRule: tieRule(state, people, { lang: language, day: DAY, calm: true, text })?.text };
  const holds = x.refused ? ['refusal'] : lineHolds(text), concrete = holds.some(k => !['question', 'request'].includes(k)), alone = bondSetting(f) === 'private-two';
  const heart = heartOf(state, n, { day: DAY, alone }), step = x.step ? firstStep(state, n, { day: DAY, alone: false, text })?.text : null;
  const rule = [romanceRule(state, n, text + (x.night || x.step ? '' : ' te quiero'), DAY, false, { heart, step, refused: Boolean(x.refused), holds: concrete ? holds : [], setting: bondSetting(f) }) || saidContext(n, DAY), x.night ? nightRule(state, n, { day: DAY, hour: 8, text, alone: true })?.line : ''].filter(Boolean).join(' ');
  return { people, romanceRule: rule };
}
