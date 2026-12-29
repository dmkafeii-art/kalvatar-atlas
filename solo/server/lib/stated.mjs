// What the player tells the GM about their people in an aside is true and stays. The GM used to answer "understood" and
// keep nothing unless the note began like a correction ("no, that…"): eighteen of twenty-three ordinary ones were lost.
// A plain statement about somebody of the save, or about the player's own character, goes to the notebook, where the player
// can see it and take it out. Questions, wishes, orders for the scene, conditions and whatever the engine counts are not facts.
import { fold } from './continuity.mjs';

const esc = s => s.replace(/[.*+?^${}()|[\]\\]/gu, '\\$&'), B = '(?<!\\p{L})', E = '(?!\\p{L})';
const called = n => [...new Set(Object.values(n.name || {}).flatMap(v => [fold(v), fold(v).split(/\s+/u)[0]]))].filter(x => x.length > 2);
const IS = '(?:(?:no |ya no |ya |siempre |nunca |tambien |en realidad |never |always |also |actually |really |no longer )*)';
const VERB = '(?:es|son|era|eran|soy|somos|tiene|tienen|tengo|tenemos|vive|viven|vivo|vivia|trabaja|trabajan|trabajo|se (?:llama|llaman|apellida|hablan?|lleva|llevan|odian?|conocen?|quieren)|me (?:llama|llaman|dice|dicen|llamo|gusta|gustan)|nos (?:conocimos|conocemos|casamos)|le gustan?|les gustan?|odian?|odio|aman?|amo|prefieren?|prefiero|hablan?|hablo|saben?|conocen?|conoce|usan?|uso|viene de|vienen de|nacio|naci|mide|miden|cree|creen|teme|temen|estudia|estudio|cojea|tartamudea|(?:esta|estan|estoy|estamos|estaba) (?:casad|enamorad|comprometid|prometid|separad|divorciad|peread|peleada|peleado|embarazad|enferm|cieg|sord|muert|vetad|desterrad)\\p{L}*'
  + '|is|are|was|were|am|has|have|had|lives?|works?|likes?|loves?|hates?|prefers?|speaks?|knows?|wears?|uses?|comes? from|was born|believes?|fears?|studies|limps|stutters|calls? me|met|married|don[\'’]?t|doesn[\'’]?t|isn[\'’]?t|aren[\'’]?t|can[\'’]?t)';
const SELF = '(?:mi personaje|mi heroe|yo|nosotros|(?:my|the) character|i|we)';
const ORDER = /^(?:(?:por favor|please|oye|hey|dm|gm|flare|pero|but|y|and)[,: ]+)*(?:haz|hazlo|que |quiero|quisiera|me gustaria|deja|dejame|pon|dile|dame|sigue|continua|avanza|salta|cambia|corrige|arregla|quita|agrega|muestra|describe|separa|vamos|voy|podrias|puedes|necesito|make|let|have |tell|give|show|change|fix|remove|add |skip|i want|i would like|i need|can you|could you|we go|i go)(?!\p{L})/u;
const UNSURE = /(?<!\p{L})(?:si|if|quizas?|tal vez|maybe|perhaps|creo que|i think|parece|seems?|como si|as if|cuando|when|ojala|mañana|manana|tomorrow|ahora mismo|right now)(?!\p{L})/u;
// Coins, things, hours, places and who is here have their own true record and their own repairs.
const COUNTED = /(?<!\p{L})(?:olas?|mareas?|anclas?|orsal(?:es)?|bits?|tides?|anchors?|orsals?|dinero|monedas?|money|coins?|inventario|inventory|mochila|son las \d|la hora|o['’]?clock|reloj|vida actual|puntos de vida|hit points|nivel|level|precio|price|aqui|ahi|here|there|con(?:migo| nosotros)|with (?:me|us))(?!\p{L})/u;
export function statedFacts(asides, people, max = 2) {
  const out = [], names = people.flatMap(called).sort((a, b) => b.length - a.length).map(esc), N = names.length ? '(?:' + names.join('|') + ')' : '(?!)';
  const about = new RegExp(`^(?:[^,]{0,24}, )?(?:a |para |to )?(?:(?:la|el|the) \\p{L}+ de )?(?:${N}|${SELF})(?:['’]s \\p{L}+)?(?:(?:,| y| e| and)(?: a)? (?:${N}|\\p{L}+))*,? ${IS}${VERB}${E}`, 'u');
  for (const raw of [asides].flat().filter(Boolean).join('. ').replace(/[^.!?¿\n;]*\?/gu, ' ').split(/(?<=[.!;\n])\s*|[\n;]+/u)) {
    const line = raw.replace(/\s+/gu, ' ').trim().replace(/^(?:(?:oye|hey|flare|dm|gm|por favor|please|ademas|además|also|besides|pero|but|y|and|ojo|recuerda que|remember that)[,: ]+)+/iu, '').replace(/[.!;]+$/u, '').trim(), f = fold(line);
    if (line.length < 8 || line.length > 220 || ORDER.test(f) || UNSURE.test(f) || COUNTED.test(f) || !about.test(f)) continue;
    out.push(line.charAt(0).toUpperCase() + line.slice(1)); if (out.length >= max) break;
  }
  return out;
}
