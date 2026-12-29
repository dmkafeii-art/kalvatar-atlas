// What a sentence is ABOUT. "Moonlight glimmers in the painting" is true at noon: the night belongs to the painting, not
// to the clock. The guards that compare prose with the save (gate.mjs, the hour checks of review.mjs and compound.mjs) all
// ask here first whether the words they found speak of the world now, or of something inside it: a picture, a song, a
// dream, a memory, a comparison. It reads grammar around the find, never the kind of scene.
//
// Every index is into the sentence as given, in NFC. `fold1` keeps the length, so a find in one is the same find in the other.
export const nfc = s => String(s || '').normalize('NFC');
export const fold1 = s => [...nfc(s)].map(c => { const x = c.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase(); return x.length === c.length ? x : c; }).join('');

// Things that hold a world of their own.
const WORK = '(?:cuadros?|pinturas?|lienzos?|murales?|mural|tapiz|tapices|retratos?|grabados?|dibujos?|ilustracion(?:es)?|estampas?|vidrieras?|mosaicos?|relieves?|bordados?|tatuajes?|cancion(?:es)?|balada|poemas?|versos?|cuentos?|relatos?|historias?|leyendas?|novelas?|obra|suenos?|pesadillas?|recuerdos?|memorias?|visiones|vision|imaginacion|fantasias?|paintings?|pictures?|canvas(?:es)?|murals?|tapestr(?:y|ies)|portraits?|engravings?|drawings?|illustrations?|stained glass|mosaics?|carvings?|embroidery|tattoos?|songs?|ballads?|poems?|verses?|tales?|stor(?:y|ies)|legends?|novels?|dreams?|nightmares?|memor(?:y|ies)|visions?|imagination|fantas(?:y|ies))(?!\\p{L})';
const DET = "(?:(?:el|la|los|las|un|una|unos|unas|su|sus|tu|tus|mi|mis|este|esta|ese|esa|aquel|aquella|the|an?|his|her|their|your|my|this|that|its|[\\p{L}]+'s) )?";
const MOD = '(?:[\\p{L}-]+ )?';
const RE = src => new RegExp(src, 'u');
// "En el cuadro, ...", "On the tapestry, ...": the whole sentence is inside.
const FRONT = RE(`^[^\\p{L}]*(?:en|dentro de|sobre|segun|in|inside|within|on|across|according to) ${DET}${MOD}${WORK}`);
// "... in the painting above the bed", "... del tapiz". Light may also fall ON a real painting: that is not inside it.
const INSIDE = RE(`(?<!\\p{L})(?:en|dentro de|de|del|in|inside|within|of) ${DET}${MOD}${WORK}(?! (?:shop|room|store|stall|seller))`);
const FALLS = /(?<!\p{L})(?:da|dan|cae|caen|entra|entran|golpea|falls?|lands?|streams?|pours?)(?!\p{L})/u;
// "the painted moons", "lunas bordadas"
const MADE = '(?:pintad|tatuad|bordad|tallad|tejid|dibujad|grabad|imaginad|sonad)[oa]s?|painted|tattooed|embroidered|carved|woven|drawn|engraved|imagined|dreamt|dreamed';
// "The mural shows ...", "a tattoo of a ship under ...": the work is the subject.
const SHOWS = RE(`^[^\\p{L}]*${DET}${MOD}${WORK}(?: [\\p{L}'’]+){0,6} (?:shows?|depicts?|portrays?|holds?|has|promises|says|tells|muestran?|representan?|retratan?|ensenan?|tienen?|guardan?|dicen?|cuentan?|promete)(?!\\p{L})`);
// "Her voice is moonlight", "su risa es un amanecer": one thing said to be another. "It is night" has nobody before it.
const IS_A = /(?<!\p{L})(?!(?:it|its|ya|aun|todavia|ahora|now|still|already|outside|afuera|fuera)(?!\p{L}))\p{L}+ (?:is|are|was|were|becomes?|es|son|era|eran|fue)(?: (?:all|pure|like|a|an|the|un|una|el|la|pura?|toda?|todo))* ?$/u;
// "Moonlight is the name of his boat"
const CALLED = /^[”"»]? (?:is|was|es|era|se llama)(?: (?:the|her|his|its|a|el|la|su|un|una))? (?:name|title|word|nombre|titulo|palabra|apodo|nickname)(?!\p{L})/u;
// The mind elsewhere, or somebody telling: what follows, up to a new clause, is not here and now.
const ELSEWHERE = /(?<!\p{L})(?:record\p{L}*|recuerd\p{L}*|evoc\p{L}*|rememor\p{L}*|anor\p{L}*|son(?:ar|aba|aste|ando|o|e)|suena[sn]? con|imagin\p{L}*|fantase\p{L}*|promet\p{L}*|describ\p{L}*|narra\p{L}*|canta\p{L}* (?:sobre|a)|habla\p{L}* (?:de|del|sobre)|cuenta[ns]? (?:como|que|de|del|una|la historia)|piensa[sn]? en|remember\p{L}*|recall\p{L}*|reminisc\p{L}*|dream\p{L}*|imagin\p{L}*|promis\p{L}*|trata\p{L}* (?:de|sobre)|(?:is|are|was|were) (?:all )?about|sings? (?:of|about)|(?:speaks?|talks?|tells?(?: \p{L}+)?|tale|story) (?:of|about|how|that)|thinks? (?:of|about))(?!\p{L})/gu;
// "como las lunas", "like moonlight", "the colour of dusk", "worth"
const LIKE = /(?<!\p{L})(?:como|cual|igual que|tan \p{L}+ como|mas \p{L}+ que|parece\p{L}*|(?:del? )?color(?:es)? del?|tono(?:s)? del?|olor a|sabor a|like|as if|as \p{L}+ as|\p{L}+er than|colou?rs? of|shades? of|hues? of|taste of|scent of|smells? of|resembl\p{L}*)(?: (?:la|el|los|las|un|una|the|an?|luz|luces|a|de|del|light|glow|brillo|pale|pal[oa])){0,4} ?$/u;
const NEW_CLAUSE = /[;:]|,(?! ?(?:que|which|that|cuando|when))|(?<!\p{L})(?:(?:y|e|and)(?! (?:de|del|que|sobre|como|of|about|that|how)(?!\p{L}))|pero|mientras|but|while)(?!\p{L})/u;

// Do the words at [index, index+length) belong to a world inside the story's, or to a comparison?
export function aboutElsewhere(sentence, index, length = 1) {
  const s = fold1(sentence), before = s.slice(0, index), after = s.slice(index + length), found = s.slice(index, index + length);
  // "En el cuadro las lunas brillan y tú pagas diez Olas": a new clause about the player comes back to the world.
  const back = /[,;]? ?(?<!\p{L})(?:y|pero|mientras|and|but|while) (?:tu |ahora |then |now )?(?:you|le |les |pagas|entregas|das|guardas|metes|recibes|llegas|entras)/u;
  const front = FRONT.exec(before); if (front && !back.test(before.slice(front[0].length) + found)) return true;
  const right = after.split(NEW_CLAUSE)[0], inside = INSIDE.exec(right);
  if (inside && !FALLS.test(right.slice(0, inside.index)) && !FALLS.test(found)) return true;
  if (RE(`(?<!\\p{L})(?:${MADE})(?: (?:\\p{L}+)){0,2} ?$`).test(before) || RE(`^\\p{L}*(?: \\p{L}+)? (?:${MADE})(?!\\p{L})`).test(after)) return true;
  if (SHOWS.test(before) && !back.test(before + found)) return true;
  if (IS_A.test(before) || CALLED.test(after)) return true;
  if (LIKE.test(before)) return true;
  for (const m of before.matchAll(ELSEWHERE)) if (!NEW_CLAUSE.test(before.slice(m.index + m[0].length))) return true;
  return false;
}

// ---- Does this verb take that amount? "Pagas al tendero diez Olas" pays; "le das un beso que vale diez Olas" kisses.
// Read word by word from the verb to the coins. A word that opens something else (a relative, a price, a comparison,
// another verb) hands the amount to that something.
const HANDS_OVER = /^(?:que|cual|cuyo|cuya|cuyos|cuyas|vale|valen|valdria|cuesta|cuestan|costaba|valor|valorad\p{L}*|tasad\p{L}*|precio|como|segun|porque|mientras|cuando|si|es|son|pero|which|that|who|whose|worth|costs?|costing|valued|priced|price|like|as|because|while|when|if|is|are|but|than|\p{L}{3,}(?:ando|iendo))$/u;
// "counting" opens something else; "the painting", "lodging" are things one pays for.
const DOING = (w, prev) => /^\p{L}{3,}ing$/u.test(w) && !/^(?:the|an?|her|his|their|your|my|this|that|its|for|\p{L}+ed)$/u.test(prev || '') && !/^(?:evening|morning|nothing|something|lodging|clothing)$/u.test(w);
const PURSE = /^(?:monedas?|bolsas?|bolsita|punado|total|resto|coins?|purse|pouch|handful|total|rest|sum|suma)$/u;
export function takesAmount(sentence, verbEnd, amountAt, amountLength, { money = false } = {}) {
  if (amountAt < verbEnd) return false;
  const s = fold1(sentence), gap = s.slice(verbEnd, amountAt).trim(), tail = s.slice(amountAt + amountLength);
  // "ten Bits' worth of trouble", "diez Olas de ventaja"
  if (/^['’]?s? ?worth(?: of)?(?!\p{L})|^ (?:de (?:ventaja|descuento|credito|rebaja)|off|of credit)(?!\p{L})/u.test(tail)) return false;
  // "the ten Bits bottle", "el jarrón de diez Olas": the coins say which one it is.
  const next = /^ (\p{L}+)/u.exec(tail)?.[1];
  if (next && /(?<!\p{L})(?:bits?|tides?|anchors?|orsals?)$/u.test(s.slice(0, amountAt + amountLength)) && !/^(?:for|to|and|or|but|in|into|on|onto|from|across|with|without|as|at|that|which|she|he|they|you|it|then|before|after|per|each|every|more|less|out|over|back|up|down|by|because|while|so|again|now|today|tonight|total|altogether|apiece|exactly|upfront|\p{L}+ly)$/u.test(next)) return false;
  if (/(?<!\p{L})de$/u.test(gap) && !/(?<!\p{L})(?:monedas?|bolsas?|bolsita|punado|total|suma|mas|menos|cerca|resto|pago|adelanto|propina) de$/u.test(gap)) return false;
  // Left lying, or taken out of one's own purse: nothing changed hands yet.
  if (/^ (?:where|donde|untouched|sin tocar|intact)/u.test(tail) || /^ (?:from|out of|de) (?:your|tu) (?:\p{L}+ )?(?:purse|pouch|pocket|bag|bolsa|bolsillo|monedero)/u.test(tail)) return false;
  if (/[;()—]/u.test(gap) || !money && /[,:]/u.test(gap)) return false;
  const words = gap.match(/\p{L}+/gu) || [];
  if (words.some((w, i) => HANDS_OVER.test(w) || DOING(w, words[i - 1]))) return false;
  if (money) return words.length <= 14;
  // "la mano y diez Olas", "a kiss and ten Bits": the coins are given too.
  const joined = /^(?:y|and|mas|plus)$/u.test(words.at(-1) || '') || /^(?:y|and) (?:the|las|los|unas|unos|otras)$/u.test(words.slice(-2).join(' '));
  if (joined) return words.length <= 8;
  if (words.some(w => /^(?:y|and|o|or|por|for)$/u.test(w))) return false;
  // Something else is what is given, unless it is what the coins come in.
  for (let i = 0; i < words.length; i++) if (/^(?:un|una|an?|some)$/u.test(words[i]) && !words.slice(i + 1, i + 4).some(w => PURSE.test(w))) return false;
  return words.length <= 7;
}

// ---- Is that a thing one can carry? The body, and what is only said or felt, never were in the pack; nor does putting
// away what is already yours ("your ...") gain anything.
const BODY = /^(?:dedos?|manos?|pulgar(?:es)?|indice|nudillos?|puno?s?|brazos?|munon|cabeza|cara|rostro|nariz|frente|mejillas?|menton|barbilla|pies?|rodillas?|hombros?|codos?|lengua|fingers?|fingertips?|hands?|thumbs?|knuckles?|fists?|arms?|head|face|nose|forehead|cheeks?|chin|foot|feet|knees?|shoulders?|elbows?|palms?|palmas?|wrists?|tongue)$/u;
const UNHELD = /^(?:recuerdos?|secretos?|silencios?|promesas?|miedos?|sonrisas?|palabras?|nombres?|momentos?|verdad(?:es)?|culpas?|calor|dudas?|risas?|deseos?|preguntas?|respuestas?|suspiros?|besos?|idea|ideas|instantes?|tristeza|alegria|esperanzas?|memor(?:y|ies)|secrets?|silences?|promises?|fears?|smiles?|words?|names?|moments?|truths?|guilt|warmth|doubts?|laugh(?:ter)?|wish(?:es)?|questions?|answers?|sighs?|kiss(?:es)?|ideas?|thoughts?|sadness|joy|hopes?)$/u;
export function carriable(object, owned = false, lang = 'es') {
  if (owned) return false;
  const head = (fold1(object).split(/ (?:de|del|of|que|that|from|with|con) /u)[0].match(/\p{L}+/gu) || []);
  // "A hand mirror" is a mirror: in English the last word names the thing.
  return !(lang === 'en' ? head.slice(-1) : head).some(w => BODY.test(w) || UNHELD.test(w));
}
