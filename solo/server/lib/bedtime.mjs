// Going to sleep, in the words people use: "nos vamos a dormir", "me acuesto hasta mañana", "good night, Nell. *I put
// out the lamp*". Only what is done counts: never a wish about somebody else, a no, a question, a plan or a memory.
import { fold } from './continuity.mjs';

const SAID = /"[^"]*"|“[^”]*”|«[^»]*»/gu;
const NOT = /(?<!\p{L})(?:no|nunca|ni|sin|todavia no|aun no|casi|antes de|despues de|cuando|si|mientras|ojala|manana (?:duermo|dormimos)|finjo|hago como|intento|trato de|not|never|don'?t|can'?t|cannot|won'?t|almost|before|after|when|if|while|pretend|try to|tried to)(?!\p{L})/u;
const DAWN = "(?:hasta (?:(?:el|la|que) )?(?:dia siguiente|manana(?: (?:siguiente|por la manana))?|amanecer|amanezca|alba|salga el sol|primera campana)|(?:until|till) (?:the )?(?:next )?(?:morning|tomorrow(?: morning)?|dawn|sunrise|first bell)|(?:toda|el resto de) la noche|(?:all|the whole|the rest of the|through the) night|al dia siguiente|a la manana siguiente|the next (?:day|morning))";
const SLEEPS = [
  "(?:me|nos) (?:voy|vamos|fui|fuimos|retiro|retiramos) a (?:dormir|descansar|acostar|la cama)(?: ya)?", "(?:vamos|voy) a (?:dormir|acostarnos|acostarme|descansar|la cama)", "(?:me|nos) (?:acuesto|acostamos|echo|echamos|tumbo|tumbamos|meto|metemos)(?: \\p{L}+){0,3}? (?:a|para) (?:dormir|descansar)", "(?:me|nos) (?:acuesto|acostamos)(?: a su lado| juntos| ya)?(?= (?:" + DAWN + "))",
  "(?:me|nos) (?:quedo|quedamos|voy quedando|vamos quedando) dormid[oa]s?", "(?:me|nos) (?:duermo|dormimos|durmo)", "(?:duermo|dormimos|descansamos|descanso)(?= (?:" + DAWN + "|juntos|juntas|abrazad[oa]s|a su lado|en (?:sus|mis) brazos|bien|profundamente|en (?:la|mi|nuestra|el) (?:cama|cuarto|habitacion))|$)", "(?:caigo|caemos) (?:rendid[oa]s?|dormid[oa]s?)", "el sueño (?:me|nos) vence",
  "(?:i|we) (?:go|head|turn in|get) (?:in )?(?:to )?(?:sleep|bed)", "(?:i|we) (?:am|are|'?m|'?re) going to (?:sleep|bed)", "(?:i|we) turn in", "(?:i|we) (?:fall|drift off|drift|doze off)(?: (?:asleep|to sleep|off to sleep))", "(?:i|we) (?:lie|lay|settle) down(?: \\p{L}+){0,3}? to (?:sleep|rest)", "(?:i|we) sleep(?= (?:" + DAWN + "|together|soundly|well|in (?:each other's|her|his|their|my|our) (?:arms|bed|room)|beside|next to)|$)", "let'?s (?:go to (?:sleep|bed)|sleep)",
].map(x => new RegExp('(?<!\\p{L})(?:' + x + ')(?!\\p{L})', 'u'));
const WAKES = new RegExp("(?<!\\p{L})(?:(?:me |nos )?(?:despierto|despertamos|levanto|levantamos|amanezco|amanecemos)(?: \\p{L}+){0,2}? (?:al dia siguiente|a la manana siguiente|con el sol|con la primera (?:luz|campana))|(?:i|we) (?:wake(?: up)?|get up|rise)(?: \\p{L}+){0,2}? (?:the next (?:day|morning)|with the sun|at (?:dawn|first light|the first bell)))(?!\\p{L})", 'u');
const NIGHT = /(?<!\p{L})(?:buenas noches|que descanses|dulces sueños|hasta mañana|good ?night|sleep well|sweet dreams|see you in the morning)(?!\p{L})/u;
const LIGHTS = /(?<!\p{L})(?:apag(?:o|amos) (?:la|las|el) (?:lampara|luz|luces|vela|velas|candil|farol)|soplo la vela|cierro los ojos|cerramos los ojos|me (?:tapo|arropo|acurruco|acuesto)|nos (?:tapamos|arropamos|acurrucamos|acostamos)|(?:i|we) (?:put|blow|turn|snuff) out the (?:lamp|light|lights|candle|candles)|(?:i|we) close (?:my|our) eyes|(?:i|we) (?:curl up|lie down|pull up the (?:blanket|blankets|covers)))(?!\p{L})/u;
const NAP = /(?<!\p{L})(?:(?:me|nos) (?:echo|echamos|tomo|tomamos|doy|damos) una (?:siesta|cabezada|siestecita)|(?:duermo|dormimos|hago|hacemos|tomo|tomamos) (?:una|la) siesta|dormito|dormitamos|(?:i|we) (?:take|have) a (?:short |quick |little )?nap|(?:i|we) (?:nap|doze)(?: a (?:little|while))?)(?!\p{L})/u;
const UNTIL_DAWN = new RegExp('(?<!\\p{L})' + DAWN + '(?!\\p{L})', 'u');

// 'dawn' until the first bell, 'sleep' however long a night is from now, 'nap', or null.
export function bedtime(text) {
  const src = String(text || '');
  if (/\?/u.test(src.replace(SAID, ' '))) return null;
  const done = fold(src.replace(SAID, ' . ')).replace(/’/gu, "'").replace(/[*_¡!]/gu, ' . ');
  const clauses = done.split(/[.;:,()\n]+|\s(?:y|e|and|then|luego|pero|but)\s/u).map(c => c.replace(/\s+/gu, ' ').trim()).filter(Boolean)
    // "I take her hand and go to bed": the one who goes is the one who took it.
    .map((c, i, all) => /^(?:go|head|fall|sleep|lie|lay|settle|turn in|drift|doze|nap|take a|wake|put out|blow out|close|curl up)\b/u.test(c) && i ? (/(?<!\p{L})we(?!\p{L})/u.test(all[i - 1]) ? 'we ' : 'i ') + c : c);
  if (clauses.some(c => !NOT.test(c) && NAP.test(c))) return 'nap';
  const act = clauses.find(c => !NOT.test(c) && (SLEEPS.some(r => r.test(c)) || WAKES.test(c)) && !/(?<!\p{L})(?:contigo|conmigo|with (?:you|me))(?!\p{L})/u.test(c));
  if (act) return UNTIL_DAWN.test(done) || WAKES.test(act) ? 'dawn' : 'sleep';
  return NIGHT.test(fold(src)) && clauses.some(c => !NOT.test(c) && LIGHTS.test(c)) ? 'sleep' : null;
}
// Minutes from `now` (minute of the day): to the first bell when that is a night's sleep away, eight hours otherwise.
export function sleepMinutes(kind, now) {
  if (kind === 'nap') return 60;
  const dawn = (6 * 60 - now + 1440) % 1440 || 1440;
  return kind === 'dawn' || dawn >= 480 && dawn <= 720 ? dawn : 480;
}
