// Narrative continuity: keeps what was told and what is saved the same story.
//
// The engine owns every authoritative change, but people and agreements are often born in prose: a boy says
// his name and agrees to guide the party. If nobody writes that down, the next turn answers with someone
// else and the player has to hire him again. This module reads *confirmed* narration (never a player's claim
// alone) and says who appeared, what was agreed and who left. It is deterministic, bilingual and universal:
// no name, place or scene is special-cased, and no model is called.
//
// Hard limits, by construction: nothing here can add or remove coins, items, health, quests, rewards,
// standing or time. A recovered agreement is recorded as already settled, so it can never be charged twice.
import { saidBy } from './bound.mjs';
import { foldNpcName, canonIdentity, invalidParsedNpcName } from './npc-names.mjs';

export const fold = v => String(v ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[’]/g, "'").trim();
const both = v => typeof v === 'string' ? [v] : [v?.en, v?.es].filter(Boolean);
const excerpt = (s, max) => { const t = String(s || '').replace(/\s+/g, ' ').trim(); return t.length <= max ? t : t.slice(0, max - 1) + '…'; };

export const RECENT_TURNS = 12;     // an improvised person seen this recently is still around
export const FORGET_AFTER = 30;     // then they are elsewhere in town, still known
export const MENTION_ROWS = 40;     // turns read when the player calls somebody by name, however old
const MAX_NEW_PER_TURN = 3, MAX_FROM_HISTORY = 40;

// ---------------------------------------------------------------- services people can agree to
const service = (en, es, words) => ({ role: { en, es }, words });
export const SERVICES = Object.freeze({
  guide: service('Guide', 'Guía', /\b(?:guides?|guiding|show (?:me|us) (?:around|the way|the city|the town)|lead (?:the way|me|us)|guias?|guie|guia(?:me|nos|rme|rnos|r)|muestra(?:me|nos) (?:la ciudad|el camino|el lugar)|ensena(?:me|nos) (?:la ciudad|el camino|el lugar))\b/u),
  porter: service('Porter', 'Mozo de carga', /\b(?:porters?|carry (?:my|our|the) (?:bags?|things|luggage|packs?|crates?|gear)|cargador(?:a|es)?|porteador(?:a|es)?|mozos? de carga|cargue?(?:n|s)? (?:mis|nuestr[ao]s|las|el|los) (?:cosas|bolsas|equipaje|cajas|maletas))\b/u),
  guard: service('Bodyguard', 'Escolta', /\b(?:body ?guards?|mercenar(?:y|ies|i[oa]s?)|sellswords?|escort(?:s|me|us)?|hired swords?|guardaespaldas|escoltas?|escolt(?:ame|anos|arme|arnos))\b/u),
  sailor: service('Crew member', 'Tripulante', /\b(?:deckhands?|crew(?:man|members?)?|navigators?|helms(?:man|woman)|tripulantes?|timonel|navegantes?|marinero para mi)\b/u),
  interpreter: service('Interpreter', 'Intérprete', /\b(?:interpreters?|translators?|interpretes?|traductor(?:a|es)?)\b/u),
  messenger: service('Messenger', 'Recadero', /\b(?:messengers?|runners?|mensajer[oa]s?|recader[oa]s?)\b/u),
  healer: service('Healer', 'Sanador', /\b(?:healers?|medics?|sanador(?:a|es)?|curander[oa]s?)\b/u),
  cook: service('Cook', 'Cocinero', /\b(?:cooks?|cociner[oa]s?)\b/u),
  scribe: service('Scribe', 'Escriba', /\b(?:scribes?|escribas?|escribientes?)\b/u),
  driver: service('Driver', 'Cochero', /\b(?:coach(?:man|men)|drivers?|cocher[oa]s?|carreter[oa]s?)\b/u),
  helper: service('Hired helper', 'Ayudante', /\b(?:helpers?|assistants?|servants?|attendants?|ayudantes?|asistentes?|sirvientes?)\b/u),
  companion: service('Traveling companion', 'Acompañante', /\b(?:travel(?:l?ing)? companions?|companer[oa]s? de viaje|acompanantes?)\b/u),
});
export const serviceIn = text => { const t = fold(text); return Object.keys(SERVICES).find(k => SERVICES[k].words.test(t)) || null; };

// ---------------------------------------------------------------- coins
const COINS = { bit: 1, bits: 1, ola: 1, olas: 1, tide: 10, tides: 10, marea: 10, mareas: 10, anchor: 100, anchors: 100, ancla: 100, anclas: 100, orsal: 1000, orsals: 1000, orsales: 1000 };
const NUMBERS = { a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19, twenty: 20, thirty: 30, forty: 40, fifty: 50, un: 1, una: 1, uno: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7, ocho: 8, nueve: 9, diez: 10, once: 11, doce: 12, trece: 13, catorce: 14, quince: 15, dieciseis: 16, diecisiete: 17, dieciocho: 18, diecinueve: 19, veinte: 20, treinta: 30, cuarenta: 40, cincuenta: 50, cien: 100 };
const HALF = '(?:y medi[ao]|and a half)';
const AMOUNT = new RegExp(`(?<![\\p{L}\\p{N}.,½])(\\d{1,7}(?:[.,]5)?½?|½|${Object.keys(NUMBERS).join('|')})(\\s+${HALF})?\\s+(${Object.keys(COINS).sort((a, b) => b.length - a.length).join('|')})(?![\\p{L}])(\\s+${HALF})?`, 'gu');
const countOf = m => (m[1] === '½' ? 0 : /^\d/.test(m[1]) ? Number(m[1].replace('½', '').replace(',', '.')) : NUMBERS[m[1]]) + (m[1].includes('½') || m[2] || m[4] ? 0.5 : 0);
// Every separate coin amount in a text, in Bits. "1 Anchor and 2 Tides" is one amount of 120.
export const coinAmounts = text => coinSpans(text).map(a => a.bits);
// The same amounts with where they stand, so a caller can tell a tip from a price.
export function coinSpans(text) {
  const t = fold(text), out = [];
  let last = null;
  for (const m of t.matchAll(AMOUNT)) {
    // "1.5 Anchors", "1½ Anclas", "un Ancla y media": halves count when they come out in whole Bits.
    const n = countOf(m), bits = n * COINS[m[3]];
    if (!Number.isSafeInteger(bits) || bits <= 0) continue;
    if (last && /^\s*(?:,|and|y|con|plus|mas)?\s*$/u.test(t.slice(last.end, m.index)) && COINS[m[3]] < last.unit) { last.bits += bits; last.unit = COINS[m[3]]; last.end = m.index + m[0].length; continue; }
    out.push(last = { bits, unit: COINS[m[3]], start: m.index, end: m.index + m[0].length });
  }
  return out;
}

// Unlike coinAmounts (which scans prose), a payment amount must be entirely
// composed of recognized denominations. No ignored words, fractions or
// unmatched numbers. Mixed language and denomination order are legitimate.
export function exactCoins(text) {
  const t=fold(text),matches=[...t.matchAll(AMOUNT)];
  if(!matches.length||matches[0].index!==0)return null;
  let end=0,total=0;
  for(const m of matches){
    if(end&&!/^(?:\s*,\s*|\s+(?:(?:and|y|con|plus|mas)\s+)?)$/u.test(t.slice(end,m.index)))return null;
    if(/[.,]/u.test(m[1]))return null; // a decimal in a payment is asked about, never guessed
    const quantity=countOf(m),value=quantity*COINS[m[3]];
    if(!Number.isSafeInteger(value)||value<=0)return null;
    total+=value;end=m.index+m[0].length;
  }
  return end===t.length&&Number.isSafeInteger(total)?total:null;
}

// ---------------------------------------------------------------- bookkeeping talk that must stay out of the fiction
const META = /\b(?:game state|state of the game|saved? (?:state|game|file)|game engine|game record|the save\b|continuity (?:error|issue)|internal error|system error|as (?:the|your) (?:gm|dm|narrator|game master)|out of character|estado (?:del|de la) (?:juego|partida)|motor del juego|registro (?:del|de la) (?:juego|partida)|partida guardada|error (?:interno|de continuidad|del sistema)|como (?:gm|dm|narrador[a]?|director[a]? de juego)|fuera de personaje|affordances?|newnpc|namecandidates|(?:shop|store|market|purchase|buying|inventory|bank|game|player) (?:controls?|interface|menus?|buttons?|options? menu)|user interface|controles? (?:de|del) (?:la |el |los )?(?:tienda|tiendas|mercado|compras?|inventario|juego|banco)|interfaz|(?:available|offered) actions?|acciones? (?:disponibles?|ofrecidas?))\b/u;
const UNRECORDED = /\b(?:(?:was|were|is|has|have)(?: not|n't)(?: been)? (?:recorded|registered|logged|saved)|(?:not|never) (?:recorded|registered|logged)|no (?:qued[oa]|fue|esta|se) (?:registr\w*|guardad\w*|anotad\w*)|sin registrar)\b/u;
// The DM speaking as the program behind the table ("I can't deduct the money or add an outfit"). Read outside
// quotes only: a clerk may say the same thing about a ledger.
const PROGRAM = /\b(?:(?:i|we) (?:can(?:'t|not)?|could(?:n't)?|won't|will|am (?:not )?able to|am unable to)|(?:no )?(?:puedo|podemos|podre)|no (?:es|me es) posible) [^.!?]{0,40}?(?:deduct|process|charge|register|record|track|add|remove|complete the purchase|descontar|procesar|cobrar|registrar|agregar|anadir|sumar|quitar|completar la compra)\w*\b/u;
// Narration is in the second person, so a sentence that opens with "I" outside quotes and talks about the table is
// the DM, not the story. A letter read aloud ("I will wait") says nothing about scenes, turns or purchases.
const TABLE = /\b(?:keep(?:ing)? (?:the |this |it )?(?:\w+ )?(?:short|brief|simple|moving|straightforward|clear)|shopping|purchases?|scenes?|story|turns?|rules?|players?|characters?|options?|actions?|clarif\w*|sorry|apologi\w*|request|escenas?|historia|turnos?|compras?|reglas?|jugador\w*|personajes?|opcion(?:es)?|aclar\w*|disculp\w*|peticion|mas (?:breve|sencill\w*|directo))\b/u;
const ASIDE = /^\s*(?:(?:unfortunately|sadly|okay|ok|sure|understood|got it|noted|right|alright|well|entendido|lamentablemente|por desgracia|claro|de acuerdo|vale),?\s+)?(?:i(?:'ll|'m|'ve|'d| will| can| can't| cannot| won't| am| have| need| understand| see)\b|(?:mantendre|hare|no puedo|entiendo que|te confirmo|lamento)\b)/u;
const LABEL = /^[[(]\s*(?:gm|dm|ooc|meta|system|sistema|narrator|narrador[a]?|game master|director[a]?(?: de juego)?|nota(?: del (?:gm|dm|director|narrador))?|note(?: from the gm)?|aviso|notice)\b\s*[:.\-–—]?/u;
// The DM reading the player their position off a list: "your room is still paid and available; you have yet to complete the return".
const STATUS = /\b(?:(?:aun |todavia )?(?:falta|queda) (?:por )?(?:completar|confirmar|registrar)|sigue(?:n)? (?:pagad[oa]|reservad[oa]) y disponible|(?:has|have) yet to (?:complete|confirm)|(?:is|remains) (?:still )?(?:paid|booked) (?:for )?and available|(?:the )?return to (?:the|your) room (?:is|remains) (?:pending|incomplete))\b/u;
const QUOTED = /"[^"\r\n]+"|“[^”\r\n]+”|«[^»\r\n]+»/gu;
// One cheap look before the careful one: most narration has nothing to clean.
const MAYBE_META = /[[(]|\b(?:GM|DM|OOC)\b|\b(?:state|saved?|engine|record|error|issue|narrator|character|affordance|newNpc|nameCandidates|estado|motor|registro|partida|personaje|narrador|director|controls?|interface|menus?|buttons?|actions?|controles?|interfaz|acciones?|falta|queda|pagad[oa]|reservad[oa]|yet|available|pending|incomplete|puedo|podemos|podr[eé]|posible|mantendr[eé]|har[eé]|entiendo|confirmo|lamento)\b|\bI(?:['’ ]|$)/iu;
// `aside`: the player also wrote a private note, so a clean answer from the DM belongs in the reply.
function systemRanges(text, aside = false) {
  const src = String(text || ''), out = [];
  if (!MAYBE_META.test(src)) return out;
  for (const m of src.matchAll(/\[[^\][]*\]|\([^()]*\)/gu)) {
    const f = fold(m[0]);
    if (!aside && LABEL.test(f) || META.test(f) || PROGRAM.test(f) && LABEL.test(f) || m[0][0] === '[' && UNRECORDED.test(f)) out.push([m.index, m.index + m[0].length]);
  }
  const inside = i => out.some(([a, b]) => i >= a && i < b);
  // A whole sentence about the save is not a line of the story, wherever it stands. The label "GM:" alone opens one.
  const count = c => src.split(c).length - 1, even = count('"') % 2 === 0 && count('“') === count('”') && count('«') === count('»'), plain = even ? src.replace(QUOTED, m => '"' + '_'.repeat(Math.max(0, m.length - 2)) + '"') : null;
  for (const m of src.matchAll(/[^.!?…\n]+(?:[.!?…]+["”»]?|(?=\n)|$)/gu)) {
    if (inside(m.index + m[0].search(/\S|$/u))) continue;
    // Outside quotes and outside dash dialogue, the voice is the DM's own.
    const own = plain && !/[—–]/u.test(m[0]) ? fold(plain.slice(m.index, m.index + m[0].length)) : '';
    if (META.test(fold(m[0])) || !aside && /^\s*(?:GM|DM|OOC)\s*:/u.test(m[0]) || own && !own.includes('_') && (PROGRAM.test(own) || STATUS.test(own) || !aside && ASIDE.test(own) && TABLE.test(own))) out.push([m.index, m.index + m[0].length]);
  }
  return out.sort((a, b) => a[0] - b[0]);
}
// The GM's private answer to a note the player wrote beside their roleplay: a field of its own, or a labelled
// "[GM: …]" inside the prose. Returned apart, without talk about records, so the scene stays clean.
export const isQuestion = note => /[?¿]/u.test(String(note || '').replace(/(?:^|[\s,.])(?:sabes|verdad|no|ok|vale|you know|right|okay)\s*\?/giu, ' ')) || /^(?:pregunta\b|duda\b|question\b|(?:que|quien|quienes|donde|cuando|cuant[oa]s?|como|por que|cual) (?:hace|hacen|es|esta|estan|son|era|hay|se|puedo|podemos|paso|tengo|debo|cuesta|vale|significa|fue)\b|(?:puedo|podemos|debo|podria)\b|(?:what|who|where|when|why|how|which|is|are|do|does|did|can|could|should)\s)/u.test(fold(note));
export function takeAside(proposal) {
  if (!proposal || typeof proposal.narration !== 'string') return { proposal, aside: null };
  const { aside: own, ...rest } = proposal, found = [];
  const bare = s => String(s).replace(/^\s*[[(]?\s*(?:GM|DM|OOC)(?:\s+(?:aside|note|nota))?\s*[:.\-–—]\s*/iu, '').replace(/\s*[\])]\s*$/u, '');
  const notes = [...rest.narration.matchAll(/\[[^\][]*\]|\([^()]*\)/gu)].filter(m => LABEL.test(fold(m[0]))).map(m => m[0]);
  for (const n of [typeof own === 'string' ? own : '', ...notes]) {
    const text = stripSystemTalk(bare(n)).text.trim();
    if (text && !found.includes(text)) found.push(text);
  }
  return { proposal: rest, aside: found.join(' ').slice(0, 500) || null };
}
export const withAside = (narration, aside, lang) => aside ? narration + '\n\n[' + (lang === 'es' ? 'DM' : 'GM') + ': ' + aside.replace(/[[\]]/g, '') + ']' : narration;
export const systemTalk = text => systemRanges(text).map(([a, b]) => String(text).slice(a, b)).join(' ');
// Removes bookkeeping talk. keep[i] is the new index of the original quote i, or null when it was removed.
export function stripSystemTalk(text, { aside = false } = {}) {
  const src = String(text || ''), ranges = systemRanges(src, aside);
  if (!ranges.length) return { text: src, removed: 0, keep: null };
  let out = '', at = 0;
  for (const [a, b] of ranges) { if (a > at) out += src.slice(at, a); at = Math.max(at, b); }
  out += src.slice(at);
  let next = 0;
  const keep = [...src.matchAll(QUOTED)].map(q => ranges.some(([a, b]) => q.index < b && q.index + q[0].length > a) ? null : next++);
  return { text: out.replace(/[ \t]{2,}/g, ' ').replace(/ +([.,;!?])/g, '$1').replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim(), removed: ranges.length, keep };
}
// The same cleaning over a whole narrator reply, with its quote attributions kept in step.
export function cleanReply(proposal, options) {
  if (!proposal || typeof proposal.narration !== 'string') return { proposal, removed: 0 };
  const main = stripSystemTalk(proposal.narration, options);
  const summary = typeof proposal.summary === 'string' ? stripSystemTalk(proposal.summary, options) : null;
  const aftermath = typeof proposal.aftermath === 'string' ? stripSystemTalk(proposal.aftermath, options) : null;
  if (!main.removed && !summary?.removed && !aftermath?.removed) return { proposal, removed: 0 };
  return { removed: main.removed + (summary?.removed || 0) + (aftermath?.removed || 0), proposal: { ...proposal, narration: main.text,
    ...(summary ? { summary: summary.text } : {}), ...(aftermath ? { aftermath: aftermath.text } : {}),
    ...(main.keep && Array.isArray(proposal.speech) ? { speech: proposal.speech.filter(s => main.keep[s?.index] != null).map(s => ({ ...s, index: main.keep[s.index] })) } : {}) } };
}

// ---------------------------------------------------------------- names in prose
const NAME = "\\p{Lu}[\\p{L}'’-]{1,24}(?:\\s+(?:de\\s+|del\\s+|of\\s+)?\\p{Lu}[\\p{L}'’-]{1,24}){0,2}";
const NOT_NAMES = new Set(('i he she they we you it his her their our my your this that these those the a an and but so then now here there what who where when why how which nobody someone somebody everyone everybody nothing something anyone one both each another other '
  + 'yes no okay ok sure well please thanks thank sorry wait look listen come go let hello hi hey good great fine perfect right very maybe perhaps first second third next finally of course deal agreed done not never still just only also '
  + 'me te se nos os pues dicen puedes puede llamame llameme el la los las un una unos unas lo le les yo tu su sus mi mis ella ellos ellas nosotros usted ustedes nadie alguien todos todo nada algo cada otro otra este esta estos estas ese esa eso aquel aquella y o pero entonces ahora aqui alli ahi alla que quien donde cuando como cual por para con sin '
  + 'si no vale claro bueno buenas gracias perdon disculpa espera mira oye escucha ven vamos hola genial perfecto listo hecho trato quizas tal vez primero segundo tercero luego despues finalmente bien muy ya nunca tambien solo '
  + 'dawn dusk night morning evening noon midnight sunrise sunset rain wind sea sun moon silence laughter music alba noche tarde manana mediodia medianoche lluvia viento mar sol luna silencio risa musica '
  + 'as if in on at from to by for with without when while half every some any most as is was were are be been has have had do does did may can could would should will '
  + 'es fue era eran son soy ser estar esta habia hay ha han sido segun desde hasta entre sobre tras ante bajo ano dia cada medio '
  + 'gm dm ooc bit bits ola olas tide tides marea mareas anchor anchors ancla anclas orsal orsals orsales krysta').split(/\s+/));
const TITLES = new Set('captain capitan capitana mister mistress master maestro maestra don dona senor senora senorita sir lady lord dame old young viejo vieja joven tio tia uncle aunt mother father madre padre hermano hermana brother sister sergeant sargento sargenta doctor doctora friend amigo amiga boy lad girl boss jefe jefa patron patrona sir miss madam kid friend hermosa guapo guapa hunter cazador cazadora sentinel centinela krystawright reckoner merchant mercader sailor marinero marinera guide guia chico chica muchacho muchacha the el la'.split(' '));
const PERSON = '(?:man|woman|boy|girl|lad|lass|youth|youngster|kid|child|fellow|stranger|guide|porter|sailor|deckhand|merchant|vendor|seller|clerk|guard|innkeeper|barkeep|bartender|waiter|waitress|server|cook|smith|tailor|seamstress|dressmaker|fisher(?:man|woman)?|messenger|runner|scribe|healer|broker|dealer|driver|coachman|bodyguard|mercenary|servant|attendant|apprentice|urchin|elder|captain|traveler|traveller'
  + '|hombre|mujer|chico|chica|muchach[oa]|joven|niñ[oa]|señora?|extrañ[oa]|desconocid[oa]|guía|cargador[a]?|mozo|moza|mariner[oa]|mercader|comerciante|vendedora?|tendera?|tendero|guardia|posader[oa]|tabern?er[oa]|camarer[oa]|mesera?|cociner[oa]|herrer[oa]|sastre|costurera|modista|pescadora?|mensajer[oa]|recader[oa]|escriba|sanadora?|curander[oa]|corredora?|cocher[oa]|escolta|mercenari[oa]|sirvient[ea]|aprendi[zc][a]?|ancian[oa]|capitán|capitana|viajer[oa]|tipo|compañer[oa]|ayudante)';
const SAYS = '(?:says|said|asks|asked|replies|replied|answers|answered|whispers|murmurs|mutters|calls|shouts|laughs|chuckles|grins|smiles|adds|insists|agrees|admits|warns|explains|continues|offers|nods|dice|dijo|pregunta|preguntó|responde|respondió|contesta|contestó|susurra|murmura|masculla|llama|grita|ríe|sonríe|añade|insiste|admite|advierte|explica|continúa|ofrece|asiente|exclama|propone|anuncia|comenta)';
const CLITIC = '(?:(?:te|le|les|se|nos|me|lo|la)\\s+)?';
// "The Gullmarket shouts", "las rutas del Corazón, …": an article or a preposition before it means a place or a thing.
const AFTER_ARTICLE = /(?:^|[^\p{L}])(?:the|of|on|del?|las?|los|el)\s+$/iu;
const isPlace = (text, index) => AFTER_ARTICLE.test(text.slice(Math.max(0, index - 6), index));
const cue = s => `[${s[0].toUpperCase()}${s[0].toLowerCase()}]${s.slice(1)}`;
const SELF = [
  ...['my name is', "my name's", "the name's", 'the name is', "name's", 'call me', 'they call me', 'folks call me', 'everyone calls me', 'you can call me'],
  ...['me llamo', 'mi nombre es', 'me dicen', 'me llaman', 'todos me dicen', 'todos me llaman', 'puedes llamarme', 'puede llamarme', 'llámame', 'llámeme'],
].map(cue).join('|');
const RE = {
  self: new RegExp(`(?<!\\p{L})(?:${SELF})\\s+(${NAME})`, 'gu'),
  // "I'm Didi." / "Soy Didi, de los muelles": only when the name closes the clause.
  iam: new RegExp(`(?<!\\p{L})(?:I am|I'm|I’m|[Ss]oy|[Yy]o soy)\\s+(${NAME})(?=\\s*(?:[,.;:!?…"”»]|$|and\\s|y\\s|de\\s|from\\s|of\\s|at\\s))`, 'gu'),
  presents: new RegExp(`(?<!\\p{L})(?:introduces (?:himself|herself|themselves) as|introduced (?:himself|herself|themselves) as|goes by|answers to|by the name of|se presenta como|se presentó como|responde al nombre de|dice llamarse|dice que se llama)\\s+(${NAME})`, 'gu'),
  called: new RegExp(`(?<!\\p{L})(?:${PERSON}|[Ss]omeone|[Aa]lguien)(?!\\p{L})[^.!?\\n"“«]{0,60}?(?<!\\p{L})(?:named|called|llamad[oa]|de nombre|que se llama|al que llaman|a quien llaman|a la que llaman|apodad[oa])\\s+(${NAME})`, 'gu'),
  apposed: new RegExp(`(?<![\\p{L}])(${NAME})(?:,\\s+|\\s+(?:is|es)\\s+)(?:the|a|an|your|our|el|la|un|una|tu|su|nuestr[oa])\\s+(?:[\\p{Ll}'’-]+\\s+){0,3}${PERSON}(?!\\p{L})`, 'gu'),
  roleFirst: new RegExp(`(?<!\\p{L})(?:[Tt]he|[Yy]our|[Oo]ur|[Ee]l|[Ll]a|[Tt]u|[Ss]u|[Nn]uestr[oa]|[Uu]na?|[Aa]n?|[Aa]l|[Dd]el)\\s+(?:\\p{Ll}+\\s+)?${PERSON},?\\s+(${NAME})`, 'gu'),
  hired: new RegExp(`(?<!\\p{L})(?:[Yy]ou hire|[Yy]ou(?:'ve|’ve| have) hired|[Cc]ontratas a|[Hh]as contratado a|[Aa]cabas de contratar a)\\s+(${NAME})`, 'gu'),
  after: new RegExp(`["”»—–]\\s*,?\\s*${CLITIC}${SAYS}\\s+(${NAME})`, 'gu'),
  before: new RegExp(`(?<![\\p{L}])(${NAME})\\s+${CLITIC}${SAYS}(?![\\p{L}])[^.!?\\n"“«]{0,40}[,:.]?\\s*["“«—–]`, 'gu'),
  between: new RegExp(`["”»]\\s*,?\\s*(${NAME})\\s+${CLITIC}${SAYS}(?![\\p{L}])`, 'gu'),
};
const ASKS_NAME = /\b(?:your name|who are you|what (?:do|should) (?:i|we) call you|introduce yourself|como (?:te|se) llama[s]?|tu nombre|su nombre|quien eres|quien es usted|como (?:te|le) (?:digo|decimos|llamo)|presentate)\b/u;
export function properName(raw) {
  if(invalidParsedNpcName(raw))return null;
  let words = String(raw || '').replace(/[’']s$/u, '').replace(/^[^\p{L}]+|[^\p{L}]+$/gu, '').split(/\s+/u).filter(Boolean);
  while (words.length > 1 && TITLES.has(fold(words[0]))) words = words.slice(1);
  // "Nadie dice", "Then Tavi": a sentence opener is not part of the name.
  while (words.length > 1 && NOT_NAMES.has(fold(words[0]))) words = words.slice(1);
  if (!words.length || words.length > 5) return null;
  if (words.length === 1 && (NOT_NAMES.has(fold(words[0])) || TITLES.has(fold(words[0])) || words[0].length < 2)) return null;
  // "Vale" alone is Spanish for okay; after a given name it is a surname (Nessa Vale).
  if (words.some((w, i) => NOT_NAMES.has(fold(w)) && !/^(?:de|del|of)$/u.test(w) && !(i && fold(w) === 'vale'))) return null;
  return invalidParsedNpcName(words.join(' '))?null:words.join(' ');
}
const first = name => foldNpcName(name).split(' ')[0];
export const sameName = (npc, name) => { const f = foldNpcName(name); return both(npc?.name).some(n => { const full = foldNpcName(n); return full === f || first(n) === f || full === first(name) || first(n) === first(name) && (full.split(' ').length === 1 || f.split(' ').length === 1); }); };
export const knownAs = (state, name) => invalidParsedNpcName(name)?[]:Object.values(state.npcs || {}).filter(n => sameName(n, name));

const compiled = new Map();
const named = (key, name, build) => { const k = key + '|' + name; let re = compiled.get(k); if (!re) { if (compiled.size > 300) compiled.clear(); compiled.set(k, re = build(name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))); } re.lastIndex = 0; return re; };

// Whether a given name is somebody who does something in the prose (not only a name inside a line of dialogue).
export function actsInProse(text, name) {
  if (!name || !String(text || '').includes(name)) return false;
  const plain = stripSystemTalk(text).text;
  const outside = plain.replace(QUOTED, m => '"' + ' '.repeat(Math.max(0, m.length - 2)) + '"');
  for (const m of outside.matchAll(named('acts', name, esc => new RegExp(`(?<![\\p{L}])${esc}(?![\\p{L}'’])([^.!?\\n]{0,60})`, 'gu')))) {
    const tail = fold(m[1]), head = fold(outside.slice(Math.max(0, m.index - 40), m.index));
    if (/^\s*(?:,\s*)?(?:is(?:n't| not| nowhere)|was(?:n't| not)|does(?:n't| not)|hasn't|has not|cannot|can't|no (?:esta|hay|aparece|se|ha|responde|contesta)|nunca|tampoco)\b/u.test(tail)) continue;
    if (/\b(?:no|without|sin|ningun[oa]?|nobody named|nadie llamad[oa]|remember|recuerdas?|imagine|imaginas?|letter from|carta de)\s*$/u.test(head)) continue;
    if (/^\s+(?:(?:te|le|les|se|nos|me|lo|la|ya|then|now|quickly|slowly)\s+)?\p{Ll}{2,}/u.test(m[1]) || /^,\s/u.test(m[1]) || /["”»]\s*,?\s*(?:\p{Ll}+\s+){1,2}$/u.test(outside.slice(Math.max(0, m.index - 40), m.index))) return true;
  }
  return false;
}

// Everyone the narration introduces by name. `ask` is the player's line: a bare name answers "what's your name?".
export function introducedPeople(narration, { ask = '', world = null, self = '', before = '' } = {}) {
  const text = stripSystemTalk(narration).text, found = new Map(), own = foldNpcName(self).split(' ').filter(Boolean);
  const add = (raw, via) => {
    if (via !== 'self' && /^(?:The|El|La|Los|Las)\s/u.test(raw)) return;
    const name = properName(raw);
    if (!name || own.includes(first(name)) || world && canonIdentity(world, name)) return;
    const key = first(name), old = found.get(key);
    if (!old) found.set(key, { name, via });
    else { if (name.length > old.name.length) old.name = name; if (via === 'self' || via === 'speaks' && old.via === 'named') old.via = via; }
  };
  const quotes = [...text.matchAll(QUOTED)].map(m => m[0]);
  for (const q of quotes) { for (const m of q.matchAll(RE.self)) add(m[1], 'self'); for (const m of q.matchAll(RE.iam)) add(m[1], 'self'); }
  // Spanish dialogue with dashes has no closing mark: read self-introductions there too.
  for (const m of text.matchAll(/(?:^|\n)\s*[—–][^\n]*/gu)) { for (const x of m[0].matchAll(RE.self)) add(x[1], 'self'); for (const x of m[0].matchAll(RE.iam)) add(x[1], 'self'); }
  if (ASKS_NAME.test(fold(ask)) || TAPS.test(fold(text))) for (const q of quotes) { const m = q.slice(1, -1).match(new RegExp(`^(${NAME})\\s*[.,!…]*(?:$|\\s)`, 'u')); if (m && q.length < 60) { add(m[1], 'self'); if (found.size) break; } }
  const outside = text.replace(QUOTED, m => m[0] + ' '.repeat(Math.max(0, m.length - 2)) + m.at(-1));
  for (const m of outside.matchAll(RE.presents)) add(m[1], 'self');
  for (const k of ['called', 'apposed', 'roleFirst', 'hired']) for (const m of outside.matchAll(RE[k])) if (k !== 'apposed' || !isPlace(outside, m.index)) add(m[1], 'named');
  if (quotes.length || /[—–]/u.test(text)) for (const k of ['after', 'before', 'between']) for (const m of outside.matchAll(RE[k])) if (k !== 'before' || !isPlace(outside, m.index)) add(m[1], 'speaks');
  for (const name of nameHints(before)) if (!found.has(first(name)) && actsInProse(text, name)) add(name, 'speaks');
  return [...found.values()].slice(0, MAX_NEW_PER_TURN);
}

// Whose line each quote is, when the prose says it outright ("…" says Pim / Pim says, "…").
const OWNS = {
  after: new RegExp(`^\\s*,?\\s*${CLITIC}${SAYS}\\s+(${NAME})`, 'u'),
  between: new RegExp(`^\\s*,?\\s*(${NAME})\\s+${CLITIC}${SAYS}(?![\\p{L}])`, 'u'),
  before: new RegExp(`(?<![\\p{L}])(${NAME})\\s+${CLITIC}${SAYS}[^.!?\\n"“«]{0,40}[,:]\\s*$`, 'u'),
};
export function quoteNames(narration) {
  const text = String(narration || ''), out = [];
  [...text.matchAll(QUOTED)].forEach((q, index) => {
    const tail = text.slice(q.index + q[0].length, q.index + q[0].length + 90), head = text.slice(Math.max(0, q.index - 90), q.index);
    const says = tail.match(OWNS.after), beside = !says && tail.match(OWNS.between), m = says || beside || head.match(OWNS.before);
    const name = m && properName(m[1]);
    // "«…» Merit se ríe. «…»": a gesture, or a verb that leads into the next line, is only a guess at whose line this was.
    const gap = beside && text.slice(q.index + q[0].length).split(/["“«]/u), guess = Boolean(beside) && (!saidBy(tail) || gap.length > 1 && /:\s*$/u.test(gap[0]));
    if (name) out.push({ index, name, ...(guess ? { guess, leads: gap.length > 1 && !/\n\s*\S/u.test(gap[0].trim()) } : {}) });
  });
  return out;
}

// "Pim," he says, tapping his chest. / "Pim! Get over here." One word alone in a line of dialogue is only a
// candidate: it counts once the story shows somebody by that name doing something.
const ALONE = new RegExp(`^(${NAME})\\s*[.,!?…]`, 'u');
export function nameHints(narration) {
  const out = new Set();
  for (const q of String(narration || '').matchAll(QUOTED)) { const m = q[0].slice(1, -1).match(ALONE); const name = m && properName(m[1]); if (name) out.add(name); }
  return [...out];
}
const TAPS = /\b(?:tapping (?:his|her|their) (?:chest|own chest)|pointing (?:at|to) (?:himself|herself|themselves)|by way of introduction|(?:holding out|offering|extending) (?:a|his|her) hand|senalandose|tocandose el pecho|(?:tendiendo|ofreciendo|extendiendo)(?:te)? (?:la|una) mano|a modo de presentacion)\b/u;

// ---------------------------------------------------------------- who the player is calling
const OPENERS = /^(?:hello|hi|hey|good (?:morning|afternoon|evening)|oye|hola|buenas(?: tardes| noches)?|buenos dias|vamos|listo|bien|ok|okay|well|alright)[,!\s]+/iu;
const TALKS_TO = new RegExp(`(?<!\\p{L})(?:[Ii] (?:ask|tell|say to|speak to|speak with|talk to|talk with|turn to|call|look at)|[Ll]e (?:pregunto|digo|hablo|pido) a|[Pp]regunto a|[Dd]igo a|[Hh]ablo con|[Mm]e dirijo a|[Mm]e giro hacia|[Mm]e vuelvo hacia|[Ll]lamo a)\\s+(${NAME})`, 'u');
// The person a line is spoken to, whether or not the save knows them. `sure` is false for "Word, …" alone,
// which can also be an interjection the word list does not know.
export function calledName(text) {
  const t = String(text || '').trim();
  const directed = t.match(TALKS_TO);
  if (directed) { const name = properName(directed[1]); if (name) return { name, sure: true }; }
  let rest = t.replace(/^[\s*"'“«¡¿]+/u, '');
  const opened = OPENERS.test(rest);
  rest = rest.replace(OPENERS, '').replace(/^[¡¿"“«]+/u, '');
  const m = rest.match(new RegExp(`^(${NAME})\\s*[,:!]`, 'u')) || rest.match(/^(\p{Ll}[\p{L}'’-]{2,24})\s*,/u);
  if (!m) return null;
  const name = properName(m[1][0].toUpperCase() + m[1].slice(1));
  return name ? { name, sure: opened && /^\p{Lu}/u.test(m[1]), lower: !/^\p{Lu}/u.test(m[1]) } : null;
}

// ---------------------------------------------------------------- agreements
const NOT_PEOPLE = /\b(?:ships?|boats?|vessels?|carriages?|coach(?:es)?|wagons?|carts?|rooms?|horses?|passage|barcos?|botes?|naves?|navios?|carruajes?|carretas?|carros?|cuartos?|habitacion(?:es)?|caballos?|pasajes?)\b/u;
const HIRE = /\b(?:hire|hires|hired|hiring|employ (?:him|her|them|you|the|a)|(?:i|we) (?:will )?(?:pay|offer) (?:you|him|her|them)[^.!?]{0,40} (?:to|for)|(?:be|you'?re|you are|you'?ll be) (?:my|our) (?:new |nuev[oa] )?(?:guide|porter|guard|bodyguard|escort|helper|interpreter|messenger|healer|cook|scribe|driver|guia|cargador[a]?|mozo|escolta|guardaespaldas|ayudante|interprete|mensajer[oa]|sanador[a]?|cociner[oa]|escriba|cocher[oa]|asistente)|work for (?:me|us)|contrat(?:o|amos|e|ar|arte|arlo|arla|arlos|arlas|arle|emos)|(?:lo|la|te|los|las) contrat\w+|(?:te|le) (?:pago|ofrezco)[^.!?]{0,40} (?:para que|por)|(?:se|eres|seras|es|sera) (?:mi|nuestr[oa]) (?:new |nuev[oa] )?(?:guide|porter|guard|bodyguard|escort|helper|interpreter|messenger|healer|cook|scribe|driver|guia|cargador[a]?|mozo|escolta|guardaespaldas|ayudante|interprete|mensajer[oa]|sanador[a]?|cociner[oa]|escriba|cocher[oa]|asistente)|trabaja(?:r)? para (?:mi|nosotros))\b/u;
// An arm, a hand or a smile offered is a gesture, not wages.
const GESTURE = /\b(?:(?:te|le|les) )?(?:ofrezco|ofrecemos|ofreciendo(?:le|les|te)?|offer(?:ing)?(?: (?:you|him|her|them))?) (?:mi|la|el|un|una|my|an?) (?:brazo|mano|sonrisa|beso|abrazo|hombro|asiento|silla|arm|hand|smile|kiss|hug|shoulder|seat|chair)\b/gu;
const CONTRACT_NOUN = /\b(?:el|un|del|al|mi|tu|su|este|ese|este mismo|nuestro) contrato\b/gu;
const SERVE = /\b(?:lead (?:the way|on|us|me)|show (?:me|us) (?:the way|around|the city|the town)|guide (?:me|us|the way)|guia (?:el camino|la marcha)|guia(?:me|nos)|llevanos|llevame|muestra(?:me|nos) (?:el camino|la ciudad)|ensena(?:me|nos) (?:el camino|la ciudad)|(?:nos|me) (?:guias|guie|guies|lleve|muestre|guiarias)|(?:can|could|will|would) you (?:guide|lead|show) (?:me|us))\b/u;
const INVITE = /\b(?:come (?:along|with (?:me|us))|travel with (?:me|us)|join (?:me|us|my party|our party)|ven (?:conmigo|con nosotros)|venga (?:conmigo|con nosotros)|acompana(?:me|nos)|viaja (?:conmigo|con nosotros)|unete (?:a mi|a nosotros|a nuestro)|vienes (?:conmigo|con nosotros))\b/u;
const CLOSE = /\b(?:(?:it'?s a )?deal|agreed|you'?re hired|done deal|here you (?:go|are)|here(?:'s| is| are) (?:your|the)|i accept|trato hecho|es un trato|de acuerdo|acepto|aceptado|contratad[oa]|aqui (?:tienes|tiene|estan|esta)|hecho)\b/u;
const ACCEPTS = /\b(?:you hire|contratas|of course|course i can|sure thing|already walking|por supuesto|claro que si|beams|bows|salutes|shakes? your hand|spits in (?:his|her|their) palm|estrecha tu mano|te da la mano|hace una reverencia|(?:te|les|os) hace una sena|accepts?|accepted|agrees?|agreed|deal|you(?:'ve| have) (?:got )?(?:yourself )?a (?:deal|guide|porter|guard|helper)|hired|at your service|happy to|glad to|i'?ll (?:take|show|guide|lead|carry|do it|come|go with)|follow me|this way|right this way|with me|leads? (?:the way|you|on)|sets? off|falls? in (?:step|beside)|joins? you|pockets? (?:the|your)|takes? the (?:coins?|money|tides?|bits?|job)|starts? (?:walking|down|off)|nods?|acepta|acepto|accede|asiente|trato hecho|hecho|de acuerdo|contratad[oa]|a (?:su|tu|sus|vuestro) servicio|con gusto|encantad[oa]|sigueme|siganme|seguidme|por aqui|vengan|ven conmigo|(?:te|les|os|los) (?:guio|llevo|acompano|muestro|guiare|llevare|acompanare|mostrare)|guia el camino|abre la marcha|echa a andar|se pone en marcha|se une|te acompana|los acompana|se guarda (?:las|la|el|tus)|toma (?:las|la|el) (?:monedas?|mareas?|olas?|dinero|paga)|guarda las monedas)\b/u;
const REFUSES = /\b(?:declines?|refuses?|shakes? (?:his|her|their) head|not for hire|no deal|not interested|can(?:'t|not) (?:take|do|go|help|leave)|won'?t (?:go|do|take|come)|not enough|asks? for more|wants? more|(?:two|three|four|five|six|eight|ten|\d+)(?: \w+)?, not|haggles?|bargains?|frowns at the|regatea|(?:dos|tres|cuatro|cinco|seis|ocho|diez|\d+)(?: \w+)?, no |rechaza|se niega|niega con la cabeza|no acepta|no puedo|no puede|no me interesa|no le interesa|no estoy en venta|no trabajo para|no es suficiente|no alcanza|pide mas|quiere mas)\b/u;
const LEAVES = '(?:se despide|se marcha|se va(?! a )|se aleja|se retira|da por terminad[oa]|termina su trabajo|says goodbye|takes (?:his|her|their) leave|parts ways|departs|leaves you|walks away|ends? (?:his|her|their) (?:service|work))';
export const isRefusal = text => { const t = fold(stripSystemTalk(text).text); return REFUSES.test(t) && !/\b(?:deal|trato hecho|acepta|accepts?|agrees?|accede|hired|contratad[oa])\b/u.test(t.replace(/\bno (?:deal|acepta|accede)\b/gu, ' ')); };
const CLOSED = /\b(?:deal|hired|agreed|agrees|accepts?|you hire|(?:pockets?|takes?) the (?:coins?|money)|snatches the coins|trato hecho|acepta|accede|contratad[oa]|contratas|se guarda|guarda las monedas|toma las monedas)\b/u;
// `bits` is what the player put on the table. "Two Tides and I'll show you the city" names a price: that is
// an offer back, not a yes, unless the deal is also closed in so many words.
export function isAcceptance(text, bits = null) {
  const t = fold(stripSystemTalk(text).text);
  if (!ACCEPTS.test(t) || isRefusal(text)) return false;
  return CLOSED.test(t) || !coinAmounts(t).some(n => n !== bits);
}
// The scene itself calls the deal done. Needed to recover, from an old journal, a hire the player had only wished for.
export const isSettled = (text, bits = null) => isAcceptance(text, bits) && CLOSED.test(fold(stripSystemTalk(text).text));
// The prose without what other known people do and say, so that somebody else's nod is never the hired person's yes.
export function withoutOthers(narration, names) {
  let text = stripSystemTalk(narration).text;
  const others = [...new Set(names.flatMap(n => [n, String(n).split(' ')[0]]).filter(n => n && n.length >= 2))];
  if (!others.some(n => text.includes(n))) return text;
  const mine = new Set(quoteNames(text).filter(q => others.some(n => first(n) === first(q.name))).map(q => q.index)), someone = new Set(quoteNames(text).map(q => q.index));
  const spans = [...text.matchAll(QUOTED)].map((q, i) => ({ i, at: q.index, end: q.index + q[0].length })), cut = [];
  for (const q of spans) if (mine.has(q.i)) cut.push([q.at, q.end]);
  const outside = text.replace(QUOTED, m => '"' + '_'.repeat(Math.max(0, m.length - 2)) + '"');
  for (const name of others) for (const m of outside.matchAll(named('others', name, esc => new RegExp(`(?<![\\p{L}])${esc}(?![\\p{L}'’])\\s+\\p{Ll}[^.,;:!?…"“«\\n]*?(?=[.,;:!?…"“«\\n]|\\s(?:and|while|as|but|y|e|mientras|pero)\\s|$)`, 'gu')))) {
    cut.push([m.index, m.index + m[0].length]);
    // Their next line, when it follows straight on and nobody else is given it.
    const next = spans.find(q => q.at >= m.index + m[0].length);
    if (next && !someone.has(next.i) && /^[\s.,:;!?…—–-]*$/u.test(outside.slice(m.index + m[0].length, next.at))) cut.push([next.at, next.end]);
  }
  for (const [a, b] of cut.sort((x, y) => y[0] - x[0])) text = text.slice(0, a) + ' ' + text.slice(b);
  return text;
}
// Not a clear yes, but the person stays and nobody bargains: enough for company, never for coins.
export function staysOn(text, name, bits) {
  if (isRefusal(text) || !name || !actsInProse(text, name)) return false;
  return !coinAmounts(stripSystemTalk(text).text).some(n => n !== bits);
}
export const leavesInProse = (text, name) => String(text || '').includes(name) && named('leaves', name, esc => new RegExp(`(?<![\\p{L}])${esc}\\s+(?:\\p{Ll}+\\s+)?${LEAVES}`, 'u')).test(stripSystemTalk(text).text);

// What a character does and what they say are read apart: *I hire the boy* "What's your name?" is a deed
// with a question beside it, not a question. `judge` is the engine's reading of whether a line is an act.
const deeds = text => String(text || '').replace(/"[^"\n]*"|“[^”\n]*”|«[^»\n]*»/gu, ' ').replace(/[*_]/g, ' ').replace(/\s+/g, ' ').trim();
const words = text => String(text || '').replace(/["“”«»*_]/gu, ' ').replace(/\s+/g, ' ').trim();

// What the player is asking of someone. `before` is the previous exchange (their line and the reply), so a
// short "deal, here you go" still belongs to the offer that was on the table.
export function agreementIntent(text, { judge = () => null, before = null } = {}) {
  const did = deeds(text), all = words(text);
  return did && did !== all && readIntent(did, judge(did), before) || readIntent(all, judge(all), before);
}
// How far the player has gone. Only the present, said as done, is a deal on their side:
//   act      "contrato a Pim", "I hire the boy", "deal, here you go"
//   request  "guía el camino", "can you guide us?": somebody may do it at once, but no coins move
//   wish     "quiero contratar…", "I'll hire…", "¿cuánto cobras…?", "contraté…", "lo pensaré": wanting, asking,
//            planning, remembering or putting it off. Nobody joins and nothing is paid until the player says so.
const NOT_DONE = /\b(?:contratar(?:l[oa]s?|te|me|nos)?|contrat(?:e|emos|are|aremos|aria|ariamos|aba|abamos)|contratando|hiring|(?:to|will|would|could|can|may|might|should|shall|must|let'?s|let me|gonna|wanna|'ll|'d) (?:\w+ )?(?:hire|employ)|(?:he|has|ha|hemos|habia|habiamos) contratado|(?:have|had|has|'ve|'d|just|already|i|we) hired)\b/u;
const DONE = /\b(?:(?:i'?ll|i will|we'?ll|we will) hire you|(?:you'?re|you are|consider yourself) hired|(?:quedas?|estas?|esta) contratad[oa])\b/u;
const PUT_OFF = /\b(?:lo pensare|lo pienso|pensarlo|pensarmelo|lo pensamos|dejame (?:pensar|ver)|think (?:about it|it over)|let me (?:think|see)|sleep on it|(?:mas tarde|en otro momento|otro dia|despues de|antes de|en cuanto|cuando|apenas) [^.;!?]{2,}|(?:primero|first|luego|despues|later|then|tomorrow)[^.;,!?]{0,25}(?:contrat|hire|pag|pay)\w*|(?:pago|doy|entrego|contrato|pay|give|hire)(?: (?:you|him|her|them))? (?:luego|despues|mas tarde|manana|later|tomorrow)|(?:luego|despues|mas tarde|later on)[.!\s]*$|(?:later|after (?:the|we|i|lunch|dinner|that)|once (?:we|i)|when (?:we|i)|another (?:day|time)|ayer|yesterday|anoche|last night|hace (?:un|dos|tres|rato|unos)))\b/u;
const PRICE = /\b(?:how much|what (?:do|would|will) you charge|your (?:price|rate|fee)|cuanto|cobras|cobra|cobrarias|que precio|tu precio|tu tarifa)\b/u;
const levelOf = (t, form, asked) => PUT_OFF.test(t) || PRICE.test(t) ? 'wish' : ['hire', 'close'].includes(form) ? !DONE.test(t) && (asked || NOT_DONE.test(t)) ? 'wish' : 'act' : 'request';
function readIntent(text, act, before) {
  const t = fold(text).replace(CONTRACT_NOUN, ' ').replace(GESTURE, ' ');
  if (!t || act === 'negation' || act === 'hypothetical' || act === 'inquiry') return null;
  const hire = HIRE.test(t), serve = SERVE.test(t), invite = INVITE.test(t), closing = CLOSE.test(t);
  if (!hire && !serve && !invite && !closing) return null;
  const table = before ? fold((before.player || '') + ' . ' + (before.reply || '')) : '';
  const open = Boolean(table) && (HIRE.test(table) || Boolean(serviceIn(table)) && coinAmounts(table).length > 0);
  const close = closing && open;
  if (!hire && !serve && !invite && !close) return null;
  const kind = serviceIn(t) || (close || hire ? serviceIn(table) : null) || (serve ? 'guide' : invite ? 'companion' : 'helper');
  if (NOT_PEOPLE.test(t) && !serviceIn(t)) return null;
  const asked = act === 'question';
  const own = coinAmounts(text), quoted = close && !own.length ? coinAmounts(before?.reply || '') : [];
  const named = [...new Set(own.length ? own : quoted)];
  const form = hire ? 'hire' : close ? 'close' : serve ? 'serve' : 'invite', level = levelOf(t, form, asked);
  return { service: kind, form, level,
    // Exactly one clear figure, in a deal the player has closed, can move coins. Anything else is talk about money.
    bits: named.length === 1 ? named[0] : null, pays: level === 'act' && named.length === 1 };
}
// The name inside "I hire Tavi as a guide" / "contrato a Tavi como guía".
export function hiredName(text) {
  const m = String(text || '').match(new RegExp(`(?<!\\p{L})(?:[Hh]ire|[Ee]mploy|[Cc]ontrat(?:o|é|amos|ar|aré|ado|emos)(?:\\s+a)?|[Hh]ired|(?:guía|guide|chico|muchacho|joven|lad|boy|llamad[oa]|named|called))\\s+(?:a\\s+)?(${NAME})`, 'u'));
  return m ? properName(m[1]) : null;
}

// "I hand Tavi 2 Tides" / "Le pago 5 Olas". Only an explicit handover of one stated amount to one person;
// buying goods, rent and passage keep their own engine actions.
const GIVE = /^(?:(?:i|then i|yo|entonces) )?(?:pay|give|hand|tip|toss|slip|offer|(?:le|les|te) (?:pago|doy|entrego|paso|lanzo|deslizo)|pago|doy|entrego)\b/u;
export function paymentIntent(text, { judge = () => null } = {}) {
  const did = deeds(text);
  if (!did || judge(did) || PUT_OFF.test(fold(did))) return null;
  const t = fold(did).replace(/^[\s*]+|[\s*.!]+$/gu, '').trim();
  if (!GIVE.test(t)) return null;
  const amounts = coinAmounts(t);
  if (amounts.length !== 1) return null;
  const what = t.match(/\b(?:for|por)\s+(?:(?:the|a|an|his|her|their|your|el|la|los|las|un|una|su|sus|tu|tus)\s+)?([\p{L}]+)/u)?.[1];
  if (what && !/^(?:help|trouble|troubles|time|service|services|work|guidance|guiding|tour|information|news|advice|day|today|adelantado|ayuda|molestias?|tiempo|servicios?|trabajo|guia|informacion|noticias|consejo|dia|hoy|guiarme|guiarnos|ayudarme|ayudarnos)$/u.test(what)) return null;
  return { bits: amounts[0] };
}

// A complete, explicitly performed payment to several named people.
// A leading *action* can be followed by ordinary dialogue (including questions).
// Never extract payments from speech or a conditional, or guess a shared amount.
export function groupPaymentIntent(text,{judge=()=>null}={}){
  const raw=String(text||'').trim(),marked=raw.match(/^\*([^*\n]+)\*/u);
  const act=marked?marked[1]:raw;
  if(/["“”«»*?¿]/u.test(act)||judge(act)||PUT_OFF.test(fold(act)))return null;
  const line=fold(act).replace(/[.!]+$/u,'').trim();
  const verb=/^(?:(?:i|yo) )?(?:(?:le|les|te) )?(?:pay|give|hand|pago|doy|entrego)\s+/u;
  if(!verb.test(line))return null;
  const parts=line.replace(verb,'').split(/\s*,\s*(?:(?:y|and)\s+)?|\s+(?:y|and)\s+/u);
  if(parts.length<2||parts.length>6)return null;
  const name=/^[\p{L}][\p{L}'’-]*(?: [\p{L}][\p{L}'’-]*){0,4}$/u;
  const payments=parts.map(part=>{
    const s=part.replace(verb,'').trim(),tail=s.match(/^(.+?) (?:a|to) (.+)$/u);
    if(tail&&name.test(tail[2])&&exactCoins(tail[1]))return {name:tail[2],bits:exactCoins(tail[1])};
    const words=s.replace(/^a /u,'').split(' ');
    for(let i=1;i<words.length;i++){
      const who=words.slice(0,i).join(' '),bits=exactCoins(words.slice(i).join(' '));
      if(name.test(who)&&bits)return {name:who,bits};
    }
    return null;
  });
  return payments.every(Boolean)?payments:null;
}

// ---------------------------------------------------------------- people in the save
// A personal contact the player wrote on their sheet has their own search and reunion: prose never finds them early.
export const isContactName = (state, name) => (state.personalContacts || []).some(c => sameName(c, name) && !state.npcs[c.id]);
export const isImprovised = (state, n) => Boolean(n && n.saveLocal && !n.entry && n.id.startsWith('local:scene:') && !(state.personalContacts || []).some(c => c.id === n.id));
export const nextSceneId = (state, limit) => { for (let i = 1; i <= limit; i++) if (!state.npcs['local:scene:' + i]) return 'local:scene:' + i; return null; };
export function registerPerson(state, { name = null, role = null, serviceKind = null, placeId, siteId, turn, limit, status = 'present' }) {
  if (name&&invalidParsedNpcName(name)||Object.keys(state.npcs).length >= limit) return null;
  const id = nextSceneId(state, limit);
  if (!id) return null;
  const work = role || (serviceKind ? SERVICES[serviceKind].role : { en: 'Someone you met', es: 'Alguien que conociste' });
  // Somebody who agreed but has not said their name yet is called by their work until they do.
  const label = name ? { en: name.slice(0, 120), es: name.slice(0, 120) } : { ...work };
  return state.npcs[id] = { id, entry: null, saveLocal: true, name: label, role: { ...work }, ...(name ? {} : { unnamed: true }), placeId, siteId: siteId ?? null, status, met: true, seenTurn: turn,
    relationship: { trust: 0, respect: 0, affection: 0, grievances: [] }, memory: [] };
}
// The one place where an agreement becomes state. Repeating it changes nothing, so it can never pay twice.
export function recordAgreement(state, n, { service: kind, turn, bits = 0, paid = false, companions }) {
  if (n.service && state.party.companions.includes(n.id)) return { repeated: true, joined: true };
  const renewed = Boolean(n.service);
  n.service = { kind, since: turn, bits: Math.max(0, bits || 0), paid: Boolean(paid) };
  if (Object.values(SERVICES).some(s => s.role.en === n.role?.en) || n.role?.en === 'Someone you met') { n.role = { ...SERVICES[kind].role }; if (n.unnamed) n.name = { ...SERVICES[kind].role }; }
  const text = kind === 'companion' ? 'Agreed to travel with the player.' : 'Agreed to work for the player as ' + SERVICES[kind].role.en.toLowerCase() + '. The terms are settled.';
  if (!n.memory.some(m => m.text === text)) { n.memory.push({ turn, text }); if (n.memory.length > 20) n.memory.shift(); }
  const joined = state.party.companions.length < companions;
  if (joined) {
    if (!state.party.companions.includes(n.id)) state.party.companions.push(n.id);
    Object.assign(n, { status: 'companion', placeId: state.location.placeId, siteId: state.location.siteId ?? null });
    delete n.companionSeparated;
    if (state.history.sceneApart) state.history.sceneApart = state.history.sceneApart.filter(id => id !== n.id);
  }
  return { repeated: false, renewed, joined };
}
export function endAgreement(state, n) {
  delete n.service;
  if (n.status === 'companion') { n.status = 'present'; state.party.companions = state.party.companions.filter(id => id !== n.id); }
}
// An improvised person the player calls again: they were here a moment ago, or this is where they are found.
export function returnToScene(state, n) {
  if (!isImprovised(state, n) || n.shopKind || n.status === 'gone' || n.companionSeparated || (state.history.sceneApart || []).includes(n.id) || n.placeId !== state.location.placeId) return false;
  const here = (n.siteId ?? null) === (state.location.siteId ?? null);
  if (!here && !(n.seenTurn >= state.history.turns - RECENT_TURNS)) return false;
  Object.assign(n, { status: n.status === 'companion' ? 'companion' : 'present', siteId: state.location.siteId ?? null });
  return true;
}
export function settleSeen(state, turn, ids) {
  for (const n of Object.values(state.npcs)) {
    if (!isImprovised(state, n)) continue;
    if (ids.has(n.id) || n.status === 'companion') n.seenTurn = turn;
    else if (n.status === 'present' && !n.service && Number.isInteger(n.seenTurn) && turn - n.seenTurn > FORGET_AFTER) n.status = 'away';
  }
}

// ---------------------------------------------------------------- reading an older journal
// Opening a save must stay cheap, so an older journal is not read whole. The database finds the few turns
// where work or company was on the table (or where the DM admitted a slip); only the scenes around them are
// read here. Anybody else from an old scene comes back when the player calls them by name.
export const ANCHOR_WORDS = Object.freeze({
  input: ['contrat', 'hire', 'employ', 'guide', 'guia', 'gu\u00eda', 'porter', 'cargador', 'escort', 'escolta', 'work for', 'trabaja para', 'come with', 'join', 'ven con', 'acomp', '\u00fanete', 'unete', 'trato hecho', 'deal'],
  narration: ['game state', 'estado del juego', 'estado de la partida', '[gm', '[dm', 'you hire', 'contratas a'],
});
export const ANCHOR_ROWS = 60;
const ANCHORS = 10, BEFORE = 2, AFTER = 4;
// The turns worth reading, as [from, to] ranges, from the newest agreements back.
export function sceneRanges(rows, { judge = () => null } = {}) {
  const weigh = r => { const i = agreementIntent(r.text, { judge }); return r.slip ? 3 : !i ? CLOSE.test(fold(r.text)) ? 1 : 0 : ['hire', 'close'].includes(i.form) ? 3 : 2; };
  const best = rows.map(r => ({ turn: r.turn, w: weigh(r) })).filter(r => r.w && Number.isInteger(r.turn)).sort((a, b) => b.w - a.w || b.turn - a.turn).slice(0, ANCHORS);
  const out = [];
  for (const { turn } of best.sort((a, b) => a.turn - b.turn)) { const last = out.at(-1); if (last && turn - BEFORE <= last[1] + 1) last[1] = turn + AFTER; else out.push([turn - BEFORE, turn + AFTER]); }
  return out;
}
// The DM sometimes admitted the slip in the same breath ("the guide you hired was not recorded"). That
// admission is confirmed narration too, and names both the person and the work.
function admitted(narration, tableTalk = false) {
  const talk = tableTalk ? String(narration || '') : systemTalk(narration), t = fold(talk);
  if (!talk || tableTalk && !UNRECORDED.test(t) || !/\b(?:hire[ds]?|hiring|contrat\w*|recruit\w*|recluta\w*)\b/u.test(t)) return null;
  const names = [...talk.matchAll(new RegExp(`(?<![\\p{L}])(${NAME})`, 'gu'))].map(m => properName(m[1])).filter(Boolean);
  const name = names.find(n => names.filter(x => x === n).length > 1) || names.find(n => /\b(?:is|es|era|was)\b/u.test(fold(talk.slice(talk.indexOf(n) + n.length, talk.indexOf(n) + n.length + 6)))) || names.at(-1);
  return name ? { name, service: serviceIn(talk) || 'helper' } : null;
}
// The name is on somebody's lips in the scene ("Pim? The lad who was to show us around?"). Too little to
// register anyone unasked; enough once the player calls that same person.
const spokenOf = (narration, name) => { const esc = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); return new RegExp(`["“«][^"”»]*(?<![\\p{L}])${esc}\\s*[,!?.]`, 'u').test(stripSystemTalk(narration).text) && somebody(narration); };
const somebody = narration => new RegExp(`(?<!\\p{L})${PERSON}(?!\\p{L})`, 'u').test(stripSystemTalk(narration).text);
const SKIP_KINDS = new Set(['ooc', 'held', 'continuity', 'inventory-correction', 'bank', 'restore']);
/**
 * Brings a save up to date with its own confirmed journal. Pure over its inputs: the same save and the same
 * turns always give the same result, and a second pass changes nothing. `turns` must already exclude undone
 * (Retcon) turns and other timelines. Only people, their place, their agreement and their last exchange are
 * restored; coins, items, quests, rewards, health, time and standing are never touched.
 *   turns: [{ turn, kind, actionId, text, narration, end:{placeId,siteId}|null }]
 */
export function reconcileHistory(state, turns, { world, npcLimit, companionLimit, judge = () => null, only = null }) {
  const from = only ? 0 : state.history.continuity ?? 0, changes = [];
  const list = [...turns].filter(t => Number.isInteger(t.turn) && t.turn > from && t.turn <= state.history.turns).sort((a, b) => a.turn - b.turn);
  const open = new Map(); // npc id -> agreement still standing at the end of the journal
  let where = { ...state.location }, before = null, created = 0, older = '';
  const valid = l => l && world.isPlace(l.placeId) && (l.siteId == null || world.siteOf(l.placeId, l.siteId));
  const find = name => { const hits = knownAs(state, name); return hits.length === 1 ? hits[0] : null; };
  const wanted = name => !only || first(name) === first(only);
  for (const t of list) {
    if (valid(t.end)) where = { placeId: t.end.placeId, siteId: t.end.siteId ?? null };
    const gone = String(t.actionId || '').match(/^(?:part|dismiss):(.+)$/)?.[1];
    if (gone) open.delete(gone);
    if (typeof t.narration !== 'string') continue;
    const slip = admitted(t.narration, t.kind === 'ooc');
    // Known people other than whoever is being hired: their nods and lines are not the answer.
    const others = Object.values(state.npcs).filter(n => n.met && !isImprovised(state, n)).map(n => both(n.name)[0]), answer = withoutOthers(t.narration, others);
    const agreed = a => (a.level === 'wish' ? isSettled : isAcceptance)(answer, a.bits);
    if (SKIP_KINDS.has(t.kind) && !(t.kind === 'ooc' && slip)) continue;
    const table = t.kind === 'ooc', text = table ? '' : t.text || '', ask = table ? null : agreementIntent(text, { judge, before });
    const seen = table ? [] : introducedPeople(t.narration, { ask: text, world, self: state.character?.name, before: older });
    if (!table) older = stripSystemTalk(t.narration).text;
    const call = calledName(text), hiring = ask ? hiredName(text) : null;
    for (const name of [only, call?.name, hiring, slip?.name].filter(Boolean)) {
      if (seen.some(p => first(p.name) === first(name)) || canonIdentity(world, name) || first(name) === first(state.character?.name || '')) continue;
      if (slip && first(slip.name) === first(name) || actsInProse(t.narration, name) || only === name && spokenOf(t.narration, name) || ask && hiring === name && agreed(ask)) seen.push({ name, via: 'acts' });
    }
    const here = [];
    for (const p of seen) {
      if (!wanted(p.name) || isContactName(state, p.name)) continue;
      let n = find(p.name);
      if (!n && knownAs(state, p.name).length) continue; // two people share it: never guess
      const nameless = Object.values(state.npcs).filter(x => x.unnamed && x.status !== 'gone');
      if (!n && (p.via === 'self' || only) && nameless.length === 1) { n = nameless[0]; n.name = { en: p.name, es: p.name }; delete n.unnamed; }
      if (!n) {
        if (created >= MAX_FROM_HISTORY) continue;
        n = registerPerson(state, { name: p.name, ...where, turn: t.turn, limit: npcLimit });
        if (!n) continue;
        created++; changes.push({ type: 'person', id: n.id, turn: t.turn });
      }
      if (!isImprovised(state, n) || n.shopKind) continue;
      here.push(n);
      if (n.status !== 'companion') Object.assign(n, where);
      n.seenTurn = Math.max(n.seenTurn ?? 0, t.turn);
      if (!table) n.lastExchange = { player: excerpt(text, 180), reply: excerpt(stripSystemTalk(t.narration).text, 280) };
    }
    // Who the agreement was with: named outright, the person being addressed, or the only one who appeared.
    if (ask || slip) {
      const named = [slip?.name, hiring, call?.name].filter(Boolean).map(find).find(n => n && isImprovised(state, n));
      const firm = ask && ask.level === 'act', other = [hiring, call?.name].filter(Boolean).flatMap(n => knownAs(state, n)).some(n => !isImprovised(state, n));
      let target = named || (here.length === 1 ? here[0] : null) || (firm && !other && before?.with ? state.npcs[before.with] : null);
      // They agreed without saying who they are: they join under the name of their work until they do.
      if (!target && ask && ['hire', 'close'].includes(ask.form) && !other && !only && created < MAX_FROM_HISTORY && agreed(ask) && somebody(t.narration) && !quoteNames(t.narration).some(q => knownAs(state, q.name).length)) {
        target = registerPerson(state, { serviceKind: ask.service, ...where, turn: t.turn, limit: npcLimit });
        if (target) { created++; here.push(target); changes.push({ type: 'person', id: target.id, turn: t.turn }); }
      }
      if (target && isImprovised(state, target) && wanted(both(target.name)[0]) && (slip && (!slip.name || sameName(target, slip.name)) || ask && (agreed(ask) || firm && both(target.name).some(n => staysOn(t.narration, n, ask.bits)))))
        open.set(target.id, { service: slip && !ask ? slip.service : ask.service, turn: t.turn, bits: ask?.bits || 0 });
    }
    for (const [id] of open) if (both(state.npcs[id].name).some(n => leavesInProse(t.narration, n))) open.delete(id);
    if (table) continue;
    before = { player: text, reply: stripSystemTalk(t.narration).text.slice(-600), with: here[0]?.id || before?.with || null };
  }
  for (const [id, a] of open) {
    const n = state.npcs[id];
    if (n.service || n.status === 'companion' || n.companionSeparated) continue;
    // Settled on purpose: whatever was agreed then is never charged or asked for again.
    recordAgreement(state, n, { ...a, paid: true, companions: companionLimit });
    changes.push({ type: 'agreement', id, service: a.service, turn: a.turn });
  }
  for (const c of changes) if (c.type === 'person') {
    const n = state.npcs[c.id], here = n.placeId === state.location.placeId && (n.siteId ?? null) === (state.location.siteId ?? null);
    if (n.status === 'present' && !(here && n.seenTurn >= state.history.turns - RECENT_TURNS)) n.status = 'away';
  }
  if (!only) state.history.continuity = state.history.turns;
  return changes;
}

// ---------------------------------------------------------------- a reply that needs another try
// Used by the provider inside its existing attempt allowance (no extra calls are reserved or added).
const grams = s => { const w = fold(s).match(/[\p{L}\p{N}]+/gu) || [], out = new Set(); for (let i = 0; i + 4 <= w.length; i++) out.add(w.slice(i, i + 4).join(' ')); return out; };
// The question a reply ends on, when it is long enough to be recognized again.
const closing = s => { const q = [...fold(s).matchAll(/[^.!?¡¿“”"«»…\n]+(?=\?)/gu)].pop()?.[0].match(/[\p{L}\p{N}]+/gu) || []; return q.length >= 4 ? q.join(' ') : null; };
// The last few replies, short, so a scene that circles back two or three turns is noticed too.
export const ECHOES = 4, ECHO_TEXT = 600;
export function keepReply(state, narration) {
  const text = String(narration || '').replace(/\s+/gu, ' ').trim();
  if (text.length < 40) return;
  const short = text.length <= ECHO_TEXT ? text : text.slice(0, 340) + ' … ' + text.slice(-(ECHO_TEXT - 343));
  state.history.replies = [...(state.history.replies || []), short].slice(-ECHOES);
}
export const circlesBack = (narration, replies = []) => replies.some(r => repeatsReply(narration, r, 0.45)) || Boolean(closing(narration)) && replies.some(r => closing(r) === closing(narration));
// The player said yes, or is moving the scene along: whatever was proposed happens now.
const ONWARD = /^(?:(?:si|yes|ok|okay|vale|claro|dale|bueno|perfecto|de acuerdo|esta bien|me gusta (?:el|ese|tu) plan|me parece bien|hecho|sure|fine|all right|alright|of course|sounds good)(?![\p{L}])|(?:ya )?(?:vamos|vamonos|sigamos|seguimos|continuemos|continuamos|adelante|hagamoslo|en marcha)(?![\p{L}])|let'?s (?:go|do it|move|continue|keep going)|(?:we|i) (?:keep going|move on|continue)|lead the way|go on|te sigo|la sigo|lo sigo|i follow)/u;
export const goesOnward = text => { const t = fold(text).replace(/^[\s*"“«(¡¿]+/u, ''); return t.length <= 120 && !/[?¿]/u.test(text) && ONWARD.test(t); };
export function repeatsReply(narration, last, share = 0.6) {
  const old = String(last || '').split(' … ').map(grams).reduce((a, b) => new Set([...a, ...b]), new Set());
  if (old.size < 18) return false;
  const now = grams(narration);
  return [...old].filter(g => now.has(g)).length / old.size >= share;
}
// The player spoke to somebody present and only other people answered. Quiet on arrivals, on group scenes the
// player asked for (the other voice is named too) and whenever the person does anything at all in the prose.
export function wrongVoice(proposal, ctx) {
  const to = ctx.conversation?.addressed, action = ctx.resolution?.affordance?.kind;
  if (!to || !ctx.npcs?.some(n => n.id === to.id) || ctx.resolution?.check || ctx.resolution?.delta?.location || action && !['talk', 'social', 'pay'].includes(action)) return false;
  const told = quoteNames(proposal.narration).map(q => ctx.npcs.find(n => first(n.name) === first(q.name))?.id);
  const voices = [...new Set([proposal.speaker, ...(Array.isArray(proposal.speech) ? proposal.speech.map(s => s?.npc) : []), ...told].filter(Boolean))];
  if (!voices.length || voices.includes(to.id)) return false;
  if ([to.name, to.name.split(' ')[0]].some(n => actsInProse(proposal.narration, n) || quoteNames(proposal.narration).some(q => first(q.name) === first(n)))) return false;
  const said = ' ' + foldNpcName(ctx.input?.inCharacter) + ' ';
  return !voices.some(id => { const n = ctx.npcs.find(x => x.id === id); return n && said.includes(' ' + first(n.name) + ' '); });
}
export function replyFault(proposal, ctx) {
  if (!proposal || typeof proposal.narration !== 'string' || ctx?.input?.oocOnly || ctx?.resolution?.oocOnly) return null;
  if (wrongVoice(proposal, ctx)) { const { name } = ctx.conversation.addressed; return { code: 'addressee', hint: `The player is speaking to ${name}. ${name} answers, not someone else.` }; }
  if (stripSystemTalk(proposal.narration, { aside: Boolean(ctx.input?.outOfCharacter?.length) }).text.length < 40 && proposal.narration.length >= 40) return { code: 'bookkeeping', hint: 'Stay inside the story. Never mention records, the game state or errors; narrate the scene.' };
  if (ctx.resolution?.agreement?.undecided && /\b(?:pockets?|takes?|snatches) (?:the|your) (?:coins?|money|tides?|bits?)\b|\b(?:se guarda|toma|guarda) (?:las|la|el|tus) (?:monedas?|mareas?|olas?|dinero|paga)\b/u.test(fold(proposal.narration))) return { code: 'premature', hint: 'The player has not agreed or paid yet. The person may state terms and then waits for the answer.' };
  if (circlesBack(proposal.narration, ctx.replies)) return { code: 'repeat', hint: 'The scene is going in circles: that was already said, done or asked a few turns ago. Take what the player just said as settled and let something new happen, in the same register.' };
  if (repeatsReply(proposal.narration, ctx.conversation?.lastExchange?.reply)) return { code: 'repeat', hint: 'That repeats the previous reply. Move the scene forward with something new.' };
  return null;
}
