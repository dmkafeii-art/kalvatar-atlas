// What a line between two adults means, before anything is reworded: a no, a question, a request, a confidence, a
// memory or a plan stays what it is. And what the two have told each other, kept as facts, never as prose.
// Nothing here opens a romance, assumes consent or describes an act.
const fold = s => String(s || '').normalize('NFD').replace(/[\u0300-\u0302\u0304-\u036f]|(?<!n)\u0303/giu, '').normalize('NFC').toLowerCase();
const word = body => new RegExp('(?<!\\p{L})(?:' + body + ')(?!\\p{L})', 'u');

// "I can't stop", "no puedo dejar de": a negative word that is not a no.
const EAGER = word("no (?:puedo|podemos|quiero|quieras|queremos|vamos a|voy a|he podido) (?:esperar|dejar|parar|evitar|aguantar|que (?:pares|acabe|termine|te (?:vayas|detengas)))|no (?:pares|te detengas|dejes de|me canso)|no sabes|no solo|no hay|no (?:he dejado|dejo) de|(?:can'?t|can ?not|don'?t|won'?t|never) (?:want to )?(?:stop|wait|let go|help|get enough)|not only|no (?:doubt|hurry)|you have no idea|sin (?:prisa|dejar)");
const NEG = word("no|nunca|jamas|tampoco|ni|sin|paro|paramos|me detengo|dejo de|not|never|don'?t|doesn'?t|didn'?t|won'?t|can'?t|isn'?t|without|i stop|we stop|rather than|instead of|en vez de|en lugar de");
const PAST = word("hicimos|hiciste|hice|tuvimos|tuviste|tuve|estuvimos|follamos|cogimos|(?:he|has|ha|hemos|habia|habias|habiamos) (?:\\p{L}+ )?(?:hecho|tenido|follado|cogido|estado)|anoche|ayer|la (?:ultima|primera) vez|aquella noche|recuerd[oa]s?|did you|had|made|have (?:\\p{L}+ )?(?:had|made)|i'?ve|you'?ve|we'?ve|last (?:night|time)|the (?:first|last) time|remember");
const LATER = word('mañana|algun dia|otro dia|mas adelante|cuando (?:volvamos|estemos|lleguemos|nos)|la proxima vez|tomorrow|some ?day|one day|next time|when we');
const ASKS = word("(?:le|te|les) (?:pido|ruego|pregunto|propongo|digo que)|si quieres?|si (?:le|te) gusta(?:ria)?|quieres|prefieres|te gustaria|i ask|i beg|if (?:you|she|he|they) want|do you want|would you|shall we|dejo que|permito que|i let (?:her|him|them|you)|quiero que (?:me|tu|seas)|i want you to");
// What governs a clause: its own words, what came before it in the sentence, and a question mark at the end. An
// earlier "no" reaches it only when the clause leans on it ("no quiero besarte y desnudarte"), not when it stands alone.
const bare = t => fold(t).replace(new RegExp(EAGER.source, 'gu'), ' ');
const LEANS = /^\s*(?:(?:\p{L}+(?:ar|er|ir)(?:me|te|se|nos|l[aeo]s?|mel[ao]|tel[ao]|sel[ao])?|que|ni|or|nor|o)(?!\p{L})|(?!i |we |she |he |they |you |my |his |her )(?:have|make|fuck|undress|strip|suck|lick)(?!\p{L}))/u;
const denied = (clause, before) => NEG.test(bare(clause)) || LEANS.test(fold(clause)) && NEG.test(bare(before));
const asked = (clause, before) => ASKS.test(fold(clause)) || LEANS.test(fold(clause)) && ASKS.test(fold(before));
export const tellsNow = (clause, { before = '', question = false } = {}) => !question && !denied(clause, before) && !asked(clause, before) && !PAST.test(bare(clause)) && !LATER.test(bare(before + ' ' + clause));

// The same sentence with plainer, quieter words: tense, person, "no" and question marks stay where they were.
const swaps = {
  es: [
    [/\b(ten(?:er|emos|gamos|dremos|ido|iendo|iamos)|teng[ao]s?|tienes?|tuv(?:imos|iste|e)|quier(?:o|es)) sexo\b/giu, '$1 intimidad'],
    [/\bhac(?:er|é)te el amor\b/giu, 'intimar contigo'], [/\bhacer(?:la|le|lo) el amor\b/giu, 'intimar'], [/\bhacerme el amor\b/giu, 'intimar conmigo'], [/\bhacer(?:nos)? el amor\b/giu, 'intimar'],
    [/\b(?:hagamos|follemos|cojamos) el amor\b|\bfollemos\b/giu, 'intimemos'], [/\bhacemos el amor\b/giu, 'intimamos'], [/\bhicimos el amor\b/giu, 'estuvimos juntos'], [/\bhacíamos el amor\b/giu, 'estábamos juntos'],
    [/\bhecho el amor\b|\bfollado\b/giu, 'intimado'], [/\bhaciendo el amor\b|\bfollando\b/giu, 'intimando'], [/\bte haga el amor\b|\bte folle\b/giu, 'intime contigo'], [/\bme hagas el amor\b|\bme folles\b/giu, 'intimes conmigo'],
    [/\bfollarte\b|\bcogerte\b/giu, 'intimar contigo'], [/\bfollarme\b|\bcogerme\b/giu, 'intimar conmigo'], [/\bfollar(?:l[aeo]|nos)?\b/giu, 'intimar'], [/\bfollamos\b/giu, 'intimamos'],
    [/\b(tus?|sus?|mis?) (?:tetas?|senos|pezon(?:es)?|nalgas|culo|coño|polla|verga|pija|pene|vagina)\b/giu, (m, own) => own.replace(/s$/iu, '') + ' cuerpo'],
  ],
  en: [
    [/\b(have|has|had|i['’]ve|you['’]ve|we['’]ve|they['’]ve) ((?:never|not|ever|already|just|always) )?(?:had sex|made love|fucked)\b/giu, (m, a, b) => a + ' ' + (b || '') + 'been intimate'],
    [/\b(i) (?:had sex|made love)\b/giu, '$1 was intimate'], [/\b(?:had sex|made love)\b/giu, 'were intimate'],
    [/\b(we|you|they) (?:have sex|make love)\b/giu, '$1 are intimate'], [/\b(?:having sex|making love|fucking)\b/giu, 'being intimate'], [/\b(?:have sex|make love)\b/giu, 'be intimate'], [/\bfuck (?:me|you|her|him|them)\b/giu, 'be intimate'], [/\b(to|we|let['’]s) fuck\b/giu, '$1 be intimate'],
    [/\b(your|my|her|his) (?:tits?|boobs?|breasts?|nipples?|ass|cock|dick|pussy|cunt|penis)\b/giu, '$1 body'],
  ],
};
export const quieter = (text, lang) => swaps[lang === 'es' ? 'es' : 'en'].reduce((t, [re, to]) => t.replace(re, to), String(text));
// When a word has no quiet twin, the clause is told by what it is for.
export function plainMeaning(clause, { before = '', question = false }, spoken, lang) {
  const es = lang === 'es';
  if (denied(clause, before)) return spoken ? (es ? 'no quiero ir más lejos' : 'I do not want to go any further') : (es ? 'me detengo ahí, sin ir más lejos' : 'I stop there and go no further');
  if (PAST.test(bare(clause))) return spoken ? (es ? 'aquella vez que estuvimos tan cerca' : 'that time we were so close') : (es ? 'recuerdo lo cerca que estuvimos' : 'I remember how close we were');
  if (LATER.test(bare(before + ' ' + clause))) return es ? 'habrá un momento para estar así de cerca' : 'there will be a time to be that close';
  if (question) return es ? 'quieres que vayamos más lejos' : 'do you want us to go further';
  return spoken ? (es ? 'quiero que te acerques más, si tú quieres' : 'I want you closer, if you want it too') : (es ? 'le pido que se acerque más, si quiere' : 'I ask them to come closer, if they want to');
}

// ---- What the player's line holds. Kinds only, no copy of their words.
const NEAR = "intim\\p{L}*|bes\\p{L}*|toqu\\p{L}*|toc(?:ar|arte|arme|arnos)|desnud\\p{L}*|desvest\\p{L}*|sexo|el amor|ir mas lejos|ir tan lejos|cama|kiss\\p{L}*|touch\\p{L}*|undress\\p{L}*|sex|make love|intimate|further|that far|bed";
const NO = new RegExp("(?<!\\p{L})(?:no quiero|no queremos|no me apetece|no tengo ganas|no deberiamos|no vamos a|no voy a|prefiero no|preferiria no|mejor no|no estoy (?:list|segur)[oa]|no (?:la|lo|le|te|me|nos)|todavia no|aun no|i (?:don'?t|do not) (?:want|feel like)|i'?d rather not|let'?s not|we shouldn'?t|i'?m not (?:ready|sure)|not yet|i (?:won'?t|don'?t))(?!\\p{L})(?:[^.,;!?]{0,60}?(?<!\\p{L}))?(?:" + NEAR + ")(?!\\p{L})", 'u');
const NOT_READY = word("(?:hoy|esta noche|ahora) no|no (?:esta noche|estoy list[oa]|sigas|sigamos|me toques|me beses)|necesito (?:parar|un momento)|vamos mas (?:despacio|lento)|dejemoslo (?:aqui|ahi)|quiero parar|para, por favor|me detengo|not (?:tonight|now)|i'?m not ready|(?:please|can we) stop|i (?:want|need) to stop|let'?s stop|slow down|don'?t (?:touch|kiss) me");
export function refusesCloseness(text, { going = false } = {}) {
  if (going && /^(?:no|stop|para|basta|not yet|todavia no)(?:[,.! ]+(?:please|por favor))?$/u.test(fold(text).replace(/[“”«»"*¡!.]/gu, "").trim())) return true;
  return fold(text).split(/(?<=[.!?;\n])/u).some(s => {
    if (/\?/u.test(s) && !/(?<!\p{L})(?:can we|please|podemos) (?:stop|parar)/u.test(s)) return false;
    const bare = s.replace(new RegExp(EAGER.source, 'gu'), ' ');
    if (PAST.test(bare) && !/(?<!\p{L})(?:quiero|want|ahora|now|hoy|tonight)(?!\p{L})/u.test(bare)) return false;
    return NO.test(bare) || NOT_READY.test(bare) || going && /(?<!\p{L})(?:paro|paramos|i stop|we stop)(?!\p{L})/u.test(bare);
  });
}
const QUESTION = /\?|(?<!\p{L})(?:le pregunto|i ask (?:her|him|them) (?:if|whether|what|why|how|who|about))(?!\p{L})/u;
const REQUEST = word("(?:cuenta|di|habla|abraza|besa|espera|mira|enseña|canta|lee|baila)me|(?:cuentame|dime|hablame|abrazame|besame|esperame|mirame|enseñame|cantame|leeme|quedate|acercate|duerme|le pido|te pido|quiero que)|tell me|show me|hold me|kiss me|stay|come (?:here|closer)|talk to me|sing|read to me|i ask (?:her|him|them) to|i want you to");
const CONFIDES = word("tengo miedo|me da miedo|me asusta|estoy nervios[oa]|me da verguenza|nunca (?:se )?(?:lo |la |le |te )?(?:he|habia) (?:\\p{L}+ )?(?:dicho|contado|tenido|sentido|amado|querido|hecho|intimado)|no se lo (?:he dicho|he contado|digas) a nadie|te confieso|la verdad es que|me siento (?:sol[oa]|perdid[oa])|i'?m (?:scared|afraid|nervous|ashamed)|it scares me|i(?:'?ve| have) never|i never told|nobody knows|i confess|the truth is|i feel (?:alone|lost)");
const LOVE = word("te amo|te quiero|estoy enamorad[oa] de ti|me enamore de ti|i love you|i'?m in love with you|i(?:'?ve| have) fallen for you");
const SORRY = word("perdoname|lo siento|te pido perdon|me equivoque|i'?m sorry|forgive me|i was wrong");
export function lineHolds(text, opts) {
  const t = fold(text), out = [];
  if (refusesCloseness(text, opts)) out.push('refusal');
  if (CONFIDES.test(t)) out.push('confidence');
  if (LOVE.test(t)) out.push('love');
  if (SORRY.test(t)) out.push('sorry');
  if (QUESTION.test(t)) out.push('question');
  if (REQUEST.test(t)) out.push('request');
  return out;
}
const HOLDS = { refusal: 'a no, or a not yet', confidence: 'something hard to say', love: 'that they love this person', sorry: 'an apology', question: 'a question', request: 'a request' };
const ANSWER = { confidence: 'take in what was confided before anything else, and answer that very thing', love: 'answer it in this person’s own way, which may be words, silence or fear', sorry: 'say what the apology changes and what it does not', question: 'give the question a real answer, with a detail of their own; a kiss is not an answer', request: 'grant it, refuse it or bargain, by who they are' };
export const holdsRule = kinds => kinds.length ? 'The player’s line holds ' + kinds.map(k => HOLDS[k]).join(', ') + '. In order: ' + kinds.map(k => ANSWER[k]).filter(Boolean).slice(0, 3).join('; ') + '.' : '';
export const NO_RULE = 'The player has said no to going further, or not now. This person takes it at once and kindly: no pleading, no wounded silence, no second try, no talk of patience as a favor. The closeness the player still offers (being held, talking, sleeping side by side) is welcome as it is: give that, and answer the rest of what they said. No "interlude".';

// ---- What the two have told each other: when it was first said, and when last. Four facts at most.
const SAID = ['love', 'confidence', 'refusal', 'sorry'];
export function rememberSaid(n, kinds, day) {
  const now = kinds.filter(k => SAID.includes(k));
  if (!now.length) return false;
  const said = { ...(n.said || {}) };
  for (const k of new Set(now)) {
    const prev = said[k];
    const days = prev?.days ?? (prev ? 1 + Number(prev.first !== prev.last) : 0);
    said[k] = { first: prev?.first ?? day, last: day, days: Math.min(999, days + Number(prev?.last !== day)),
      ...(k === 'refusal' ? { paused: true } : {}) };
  }
  n.said = said;
  return true;
}
const when = (d, day) => d === day ? 'today' : d === day - 1 ? 'yesterday' : 'on day ' + d;
const TOLD = { love: 'said they love this person', confidence: 'confided something hard to say', refusal: 'asked not to go further', sorry: 'apologized' };
export function saidContext(n, day) {
  // What was only said in this very turn is being answered now, not remembered.
  const rows = SAID.filter(k => n.said?.[k] && n.said[k].first < day).map(k => 'the player first ' + TOLD[k] + ' ' + when(n.said[k].first, day) + (n.said[k].last > n.said[k].first ? ', and again ' + when(n.said[k].last, day) : ''));
  return rows.length ? 'What has been said between them, and this person has not forgotten: ' + rows.join('; ') + '. It colors how they answer; they do not recite it' + (n.said.refusal ? ', and a past no is never held against the player' : '') + '.' : '';
}
export function validateSaid(n, fail) {
  const s = n.said, day = v => Number.isInteger(v) && v >= 0 && v <= 1e7;
  if (s == null) return;
  if (typeof s !== 'object' || Array.isArray(s) || !n.saveLocal || Object.keys(s).some(k => !SAID.includes(k)) || Object.entries(s).some(([k,x]) =>
    !x || !day(x.first) || !day(x.last) || x.last < x.first ||
    Object.keys(x).some(key => !['first','last','days','paused'].includes(key)) ||
    ('days' in x && (!Number.isInteger(x.days) || x.days < 1 || x.days > Math.min(999,x.last-x.first+1))) ||
    ('paused' in x && (k !== 'refusal' || x.paused !== true)))) fail('npc said');
}

// Only a present, explicit invitation can lift a pause, and only after the
// existing partner and response checks succeed. Affection alone never does.
export function asksToResume(text) {
  const line = fold(text).replace(/[“”«»"*¡!.]/gu, '').trim();
  return /^(?:(?:ahora si|si|yes|now|ahora|esta vez|esta noche|tonight)[, ]+)?(?:(?:ya )?quiero (?:retomar (?:la intimidad|lo de antes|nuestro momento)|(?:volver a )?intimar contigo|seguir con nuestra intimidad|estar a solas contigo y retomar la intimidad)|retomemos la intimidad|(?:i want|i[’']d like) to (?:resume (?:our )?intimacy|be intimate with you|continue our intimate moment)|i(?: am|[’']m) ready to be intimate with you|let['’]?s resume (?:our )?intimacy)(?: ahora| now)?$/u.test(line);
}
