// Narration review: a deterministic read of the narrator's prose against what the engine committed.
// It only marks. It never edits the narration, never changes state, never calls a model.
// Four checks, each written to stay quiet when unsure (a missed slip costs less than a false alarm):
//   absent_speaks          a known person who is not in the scene speaks or acts in the present tense
//   amount_unknown         a coin amount that appears nowhere in the facts of the turn
//   payment_not_committed  the prose has the player pay, but no coin left the purse this turn
//   price_mismatch         the prose has the player pay one amount, but the purse moved by another
//   item_not_carried       "your sword" / "tu espada" when nothing like it is carried or on the sheet
//   time_mismatch          the prose paints a time of day (moonlight, the noon sun) the clock rules out
//
// facts = { language, hours:[before, after] | null, absent:[{id, names:[...]}], present:[names],
//           amounts:[bits], amountTexts:[strings with prices], spent: bits that left the purse (>= 0),
//           paidAmounts:[bits the player may name as paid: the action's price, each step's], carried:[names, both languages], sheet: text }

export const REVIEW_LIMIT = 6;
const L = '\\p{L}\\p{N}';
const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const word = s => new RegExp(`(?<![${L}])${esc(s)}(?![${L}])`, 'u');
const fold = s => String(s || '').normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

// Quoted speech is kept for the speaker checks but left out of the time and payment checks.
const QUOTES = /"[^"\n]*"|“[^”\n]*”|«[^»\n]*»/gu;
const unquoted = text => text.replace(QUOTES, m => ' '.repeat(m.length));

function excerpt(text, index, length) {
  const start = Math.max(0, index - 40), end = Math.min(text.length, index + length + 40);
  return ((start ? '…' : '') + text.slice(start, end).replace(/\s+/g, ' ').trim() + (end < text.length ? '…' : '')).slice(0, 120);
}

// ------------------------------------------------------------------ people
const SPEECH = {
  en: 'says|asks|replies|answers|whispers|murmurs|mutters|calls|shouts|laughs|chuckles|smiles|grins|nods|shrugs|sighs|winks|frowns|leans|hands|gives|offers|pours|slides|turns|steps|waves|raises|glances|looks|sets|tells|adds|insists|agrees|admits|warns|explains|points|reaches|takes|puts|pulls|pushes|squeezes|kisses|hugs|touches|sits|stands|walks|arrives|joins',
  es: 'dice|pregunta|responde|contesta|susurra|murmura|masculla|llama|grita|ríe|sonríe|asiente|suspira|guiña|frunce|sirve|desliza|saluda|levanta|alza|mira|cuenta|añade|insiste|admite|advierte|explica|señala|toma|pone|deja|da|entrega|pasa|ofrece|tiende|aprieta|besa|abraza|toca|llega|camina|vuelve|gira|inclina|encoge|sienta|levanta|acerca|une',
};
// "You remember Emma says…", "a note from Emma", "Emma would say": not someone acting in the scene.
const RECALL = {
  en: /\b(remember|remembers|recall|recalls|imagine|imagines|picture|pictures|think of|thinking of|letter|note|message|dream|dreamed|as if|would|wish|wishes|wonder|wonders|if only|without)\b/i,
  es: /\b(recuerdas|recuerda|recordar|imaginas|imagina|piensas en|pensar en|carta|nota|mensaje|sueño|sueñas|como si|ojalá|te preguntas|se pregunta|sin)\b/i,
};

function absentSpeaks(text, facts, lang) {
  const out = [];
  const presentTokens = new Set((facts.present || []).flatMap(n => [n, ...n.split(/\s+/u)]).filter(Boolean));
  const verbs = SPEECH[lang] || SPEECH.en;
  const clitic = lang === 'es' ? '(?:(?:te|le|les|se|nos|me|lo|la)\\s+)?' : '';
  const adverb = lang === 'es' ? '' : '(?:\\p{L}+ly\\s+)?';
  for (const person of facts.absent || []) {
    const names = [...new Set((person.names || []).flatMap(n => {
      const first = n.split(/\s+/u)[0];
      // A shared first name ("Nell") is only trusted in full.
      return first && first.length >= 3 && first !== n && !presentTokens.has(first) ? [n, first] : [n];
    }).filter(n => n && n.length >= 3 && /^\p{Lu}/u.test(n) && !presentTokens.has(n)))].sort((a, b) => b.length - a.length);
    for (const name of names) {
      const n = esc(name);
      const forms = [
        new RegExp(`(?<![${L}])${n}(?![${L}'’])\\s+${adverb}${clitic}(?:${verbs})(?![${L}])`, 'u'),
        new RegExp(`["”»]\\s*,?\\s*(?:${verbs})\\s+${n}(?![${L}])`, 'u'),
        new RegExp(`[—–]\\s*(?:${verbs})\\s+${n}(?![${L}])`, 'u'),
      ];
      let hit = null;
      for (const re of forms) { const m = re.exec(text); if (m && (!hit || m.index < hit.index)) hit = m; }
      if (!hit) continue;
      const sentenceStart = Math.max(text.lastIndexOf('.', hit.index), text.lastIndexOf('\n', hit.index), text.lastIndexOf('!', hit.index), text.lastIndexOf('?', hit.index)) + 1;
      if ((RECALL[lang] || RECALL.en).test(text.slice(sentenceStart, hit.index + hit[0].length))) continue;
      out.push({ code: 'absent_speaks', npc: person.id, excerpt: excerpt(text, hit.index, hit[0].length) });
      break;
    }
  }
  return out;
}


// A silent arrival or a group standing here can contradict the cast just as much as dialogue.
function absentPresence(text, facts, lang) {
  const present = new Set((facts.present || []).flatMap(n => [fold(n), fold(n).split(/\s+/u)[0]]));
  const aliases = p => [...new Set((p.names || []).flatMap(n => [fold(n), fold(n).split(/\s+/u)[0]]))].filter(n => n.length >= 3);
  const names = [...new Set([...(facts.present || []).flatMap(n => aliases({names:[n]})), ...(facts.absent || []).flatMap(aliases)])].sort((a,b) => b.length-a.length).map(esc);
  if (!names.length) return [];
  const name = '(?:'+names.join('|')+')', join = '(?:\\s*,\\s*|\\s+(?:y|e|and)\\s+)';
  const subject = new RegExp('^('+name+'(?:'+join+name+')*)\\s+(.*)
const COINS = { Bit: 1, Bits: 1, Ola: 1, Olas: 1, Tide: 10, Tides: 10, Marea: 10, Mareas: 10, Anchor: 100, Anchors: 100, Ancla: 100, Anclas: 100, Orsal: 1000, Orsals: 1000, Orsales: 1000 };
const NUMBER_WORDS = {
  a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, fifteen: 15, twenty: 20, thirty: 30, forty: 40, fifty: 50, hundred: 100,
  un: 1, una: 1, uno: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7, ocho: 8, nueve: 9, diez: 10, once: 11, doce: 12, quince: 15, veinte: 20, treinta: 30, cuarenta: 40, cincuenta: 50, cien: 100,
};
const AMOUNT = new RegExp(`(?<![${L}])(\\d{1,6}(?:[.,]\\d{3})*|${Object.keys(NUMBER_WORDS).join('|')})\\s+(${Object.keys(COINS).sort((a, b) => b.length - a.length).join('|')})(?![${L}])`, 'giu');
export function amountsIn(text) {
  const out = [];
  for (const m of String(text || '').matchAll(AMOUNT)) {
    const coin = Object.keys(COINS).find(c => c === m[2]); // coin names are proper nouns: "a tide of people" is not money
    if (!coin) continue;
    const raw = m[1].toLowerCase();
    const n = /^\d/.test(raw) ? Number(raw.replace(/[.,]/g, '')) : NUMBER_WORDS[raw];
    if (Number.isSafeInteger(n) && n > 0) out.push({ bits: n * COINS[coin], index: m.index, length: m[0].length });
  }
  return out;
}
// The player's own payment verb, close before the amount ("you pay 3 Bits", "le pagas tres Olas").
const PAY = {
  en: /\b(you pay|you paid|you hand over|you count out|you slide over|you part with|costs you|cost you|you spend|you tip)\b[^.!?\n]{0,40}$/i,
  es: /\b(pagas|pagaste|le pagas|le pagaste|entregas|le entregas|le das|deslizas|te cuesta|te costó|gastas|gastaste|dejas de propina)\b[^.!?\n]{0,40}$/i,
};

function money(text, facts, lang) {
  const out = [];
  const plain = unquoted(text);
  const known = new Set((facts.amounts || []).filter(Number.isSafeInteger).map(Math.abs));
  for (const t of facts.amountTexts || []) for (const a of amountsIn(t)) known.add(a.bits);
  const spent = Math.max(0, facts.spent || 0);
  if (spent) known.add(spent);
  for (const a of amountsIn(plain)) {
    const paying = (PAY[lang] || PAY.en).test(plain.slice(Math.max(0, a.index - 60), a.index));
    if (paying && !spent) out.push({ code: 'payment_not_committed', excerpt: excerpt(text, a.index, a.length) });
    else if (paying && spent && a.bits !== spent && !(facts.paidAmounts || []).includes(a.bits)) out.push({ code: 'price_mismatch', excerpt: excerpt(text, a.index, a.length) });
    else if (!paying && !known.has(a.bits)) out.push({ code: 'amount_unknown', excerpt: excerpt(text, a.index, a.length) });
  }
  return out;
}

// ------------------------------------------------------------------ things carried
// Each group: the words that name the same kind of thing, in both languages. Owning any word of a group owns the group.
const GEAR = [
  [['sword', 'longsword', 'shortsword', 'broadsword', 'saber', 'sabre', 'cutlass', 'rapier'], ['espada', 'sable', 'alfanje', 'estoque', 'florete']],
  [['dagger', 'knife', 'dirk', 'stiletto'], ['daga', 'cuchillo', 'puñal', 'navaja', 'estilete']],
  [['axe', 'hatchet'], ['hacha']],
  [['spear', 'pike', 'halberd'], ['lanza', 'pica', 'alabarda']],
  [['crossbow'], ['ballesta']],
  [['longbow', 'shortbow', 'bow'], ['arco']],
  [['arrows', 'quiver'], ['flechas', 'carcaj', 'aljaba']],
  [['shield'], ['escudo']],
  [['quarterstaff', 'staff'], ['bastón']],
  [['wand'], ['varita']],
  [['mace', 'warhammer', 'hammer', 'club'], ['maza', 'martillo', 'garrote']],
  [['lantern', 'lamp'], ['linterna', 'farol', 'lámpara']],
  [['torch'], ['antorcha']],
  [['rope'], ['cuerda', 'soga']],
  [['map'], ['mapa']],
  [['compass'], ['brújula']],
  [['spyglass', 'telescope'], ['catalejo']],
  [['lockpicks'], ['ganzúas', 'ganzúa']],
  [['flask', 'waterskin', 'canteen'], ['petaca', 'cantimplora', 'odre', 'frasco']],
  [['potion'], ['poción']],
  [['backpack', 'rucksack', 'satchel', 'pack', 'bag'], ['mochila', 'morral', 'zurrón', 'alforja', 'bolsa']],
  [['bedroll'], ['petate']],
  [['lute', 'fiddle', 'flute'], ['laúd', 'violín', 'flauta']],
  [['journal', 'notebook', 'diary'], ['diario', 'cuaderno', 'libreta']],
  [['pipe'], ['pipa']],
];
const plural = (w, lang) => lang === 'es' ? `${esc(w)}(?:s|es)?` : `${esc(w)}(?:e?s)?`;

function gear(text, facts, lang) {
  const out = [];
  const owned = fold([...(facts.carried || []), facts.sheet || ''].join(' | '));
  const has = w => new RegExp(`(?<![a-z])${esc(fold(w))}(?:e?s)?(?![a-z])`).test(owned);
  const possessive = lang === 'es' ? `(?<![${L}])(?:tus?|tu\\s+propi[ao]|tus\\s+propi[ao]s)\\s+(?:[${L}]+\\s+)?` : `(?<![${L}])your\\s+(?:[${L}]+\\s+){0,2}?`;
  for (const [en, es] of GEAR) {
    if ([...en, ...es].some(has)) continue;
    const words = (lang === 'es' ? es : en).slice().sort((a, b) => b.length - a.length);
    const re = new RegExp(`${possessive}(?:${words.map(w => plural(w, lang)).join('|')})(?![${L}])`, 'iu');
    const m = re.exec(text);
    if (m) out.push({ code: 'item_not_carried', excerpt: excerpt(text, m.index, m[0].length) });
  }
  return out;
}

// ------------------------------------------------------------------ time of day
// [first hour, end hour) on a 24-hour clock; a band may wrap past midnight.
const BANDS = {
  dawn: [4, 8], morning: [5, 12], noon: [10, 15], afternoon: [12, 19], dusk: [16, 21], evening: [17, 24], night: [18, 6], sun: [6, 18],
};
const CUES = {
  en: [
    ['dawn', /\b(dawn|daybreak|sunrise|first light)\b/i],
    ['morning', /\b(the )?morning (sun|light|air|crowd|bells?|mist|fog|breeze|chill|haze|market)\b|\bit is (still )?morning\b/i],
    ['noon', /\b(noon|midday|noonday)\b/i],
    ['afternoon', /\b(the )?afternoon (sun|light|heat|air|crowd|haze|breeze)\b|\bit is (still )?afternoon\b/i],
    ['dusk', /\b(dusk|sunset|twilight|nightfall|sundown)\b|\bthe sun (sets|is setting|sinks|dips)\b/i],
    ['evening', /\b(the )?evening (air|light|crowd|bells?|chill|breeze|sky)\b|\bit is (already )?evening\b/i],
    ['night', /\b(the )?night (air|sky|wind|breeze|chill|crowd|market|fog)\b|\b(moonlight|starlight|moonlit)\b|\bunder the stars\b|\bthe moons? (rises?|hangs?|is up|are up|climbs?)\b|\bit is (already )?night\b/i],
    ['sun', /\b(sunlight|sunshine|sunlit)\b|\bthe sun (beats|blazes|climbs|is high|burns|glares)\b/i],
  ],
  es: [
    ['dawn', /\b(amanecer|amanece|el alba|primera luz)\b/i],
    ['morning', /\b(luz|aire|sol|bruma|niebla|brisa|frío|fresco|mercado|campanas?) de la mañana\b|\bes (todavía )?de mañana\b/i],
    ['noon', /\b(mediodía)\b/i],
    ['afternoon', /\b(sol|luz|calor|aire|bruma|brisa) de la tarde\b/i],
    ['dusk', /\b(atardecer|atardece|ocaso|crepúsculo|anochecer|anochece)\b|\bel sol (se pone|se oculta|cae|se hunde)\b/i],
    ['night', /\b(aire|cielo|viento|brisa|frío|niebla) (de la noche|nocturno)\b|\bluz de (la )?lunas?\b|\bbajo las estrellas\b|\blas? lunas? (sale|salen|cuelga|cuelgan|brilla|brillan|asoma|asoman)\b|\b(ya )?es de noche\b/i],
    ['sun', /\b(luz del sol|a pleno sol)\b|\bel sol (pega|brilla|calienta|quema|está alto|cae a plomo)\b/i],
  ],
};
// "until dusk", "last night", "this morning", "mañana al amanecer": a time spoken about, not the time now.
const ELSEWHEN = {
  en: /\b(last|yesterday|tomorrow|until|till|before|by|since|every|each|next|previous|this|tonight|that|after|when|until the|since the|before the|at)\s+(the\s+)?$/i,
  es: /\b(ayer|anoche|mañana|hasta|antes del?|desde|cada|próxim[ao]|est[ae]|cuando|después del?|aquel|aquella|al|a la|esa|ese)\s+(la\s+|el\s+)?$/i,
};
const inBand = (h, [a, b]) => a < b ? h >= a && h < b : h >= a || h < b;

function timeOfDay(text, facts, lang) {
  if (!Array.isArray(facts.hours) || !facts.hours.every(Number.isInteger)) return [];
  const [h0, h1] = facts.hours;
  const span = [];
  for (let h = h0, i = 0; i < 25; i++, h = (h + 1) % 24) { span.push(h); if (h === h1) break; }
  const near = new Set(span.flatMap(h => [(h + 23) % 24, h, (h + 1) % 24]));
  const plain = unquoted(text), out = [];
  for (const [band, re] of CUES[lang] || CUES.en) {
    const m = re.exec(plain);
    if (!m) continue;
    // "the Swamp of Dusk", "Refugio del Ocaso": a capitalized cue inside a sentence is a name, not the hour.
    if (/^\p{Lu}/u.test(m[0]) && !/(^|[.!?\n]\s*|[—–"“«]\s*)$/u.test(plain.slice(Math.max(0, m.index - 3), m.index))) continue;
    if ((ELSEWHEN[lang] || ELSEWHEN.en).test(plain.slice(Math.max(0, m.index - 24), m.index))) continue;
    if ([...near].some(h => inBand(h, BANDS[band]))) continue;
    out.push({ code: 'time_mismatch', band, excerpt: excerpt(text, m.index, m[0].length) });
  }
  return out;
}

// The first check on its own, for the engine's guard.
export const absentActs = (text, facts, lang) => [...absentSpeaks(String(text || ''), facts, lang === 'es' ? 'es' : 'en'), ...absentPresence(String(text || ''), facts, lang === 'es' ? 'es' : 'en')];
export function reviewNarration(narration, facts = {}) {
  const text = String(narration || '');
  if (!text.trim()) return [];
  const lang = facts.language === 'es' ? 'es' : 'en';
  const flags = [...absentActs(text, facts, lang), ...money(text, facts, lang), ...gear(text, facts, lang), ...timeOfDay(text, facts, lang)];
  const seen = new Set();
  return flags.filter(f => { const k = f.code + '|' + f.excerpt; if (seen.has(k)) return false; seen.add(k); return true; }).slice(0, REVIEW_LIMIT);
}
,'u');
  const predicate = lang === 'es'
    ? /^(?:(?:ya|todavia|aun)\s+)?(?:(?:estan?|siguen?)\s+(?:aqui|alli|ahi|contigo|con ustedes|en la mesa|a tu lado)\b|(?:se (?:rien|sientan|acercan)|sonrien|asienten|tamborilean|llegan|aparecen)\b)/u
    : /^(?:(?:already|still)\s+)?(?:(?:is|are|remain)\s+(?:(?:already|still)\s+)?(?:here|there|with you|at the table|beside you)\b|(?:smile|laugh|nod|sit|arrive|appear|join you)\b)/u;
  const future = /^(?:llegan|aparecen|arrive|appear|join you)\s+(?:esta noche|manana|mas tarde|tonight|tomorrow|later)\b/u;
  const out = [];
  for (const part of unquoted(text).matchAll(/[^.!?…\n]+[.!?…]?/gu)) {
    if (/[?¿]/u.test(part[0])) continue;
    const m = subject.exec(fold(part[0]).trim());
    if (!m || !predicate.test(m[2]) || future.test(m[2])) continue;
    for (const p of facts.absent || []) {
      if (aliases(p).some(n => !present.has(n) && word(n).test(m[1]))) out.push({code:'absent_speaks',npc:p.id,excerpt:excerpt(text,part.index,part[0].length)});
    }
  }
  return out;
}

// The rented room is not the current scene: only remove explicit assertions, never a plan or a quote.
export function withoutStaleRoom(narration, lang) {
  const pattern = lang === 'es'
    ? /(?:\b(?:sigues|siguen|estas|estan|te encuentras|permaneces) (?:todavia |aun |ya )?en tu (?:cuarto|habitacion)\b|^(?:ya )?parece impaciente por salir del cuarto\b|\b(?:sales|salen) de (?:tu|el) (?:cuarto|habitacion)\b|^sales del cuarto\b)/u
    : /(?:\byou (?:are|remain) (?:still |already )?in your (?:room|bedroom)\b|\b(?:is|seems) eager to leave (?:your|the) room\b|^you (?:leave|step out of) (?:your|the) room\b)/u;
  let removed = false;
  const text = String(narration || '').replace(/"[^"\n]*"|“[^”\n]*”|«[^»\n]*»|[^.!?…\n"“«]+[.!?…]*/gu, part => {
    if (/^["“«]/u.test(part.trim()) || /[?¿]/u.test(part)) return part;
    const s = fold(part).trim();
    if (!pattern.test(s) || (RECALL[lang] || RECALL.en).test(part) || /\b(?:si|if|cuando|when|antes|before|despues|after)\b/u.test(s)) return part;
    removed = true; return /^\s+/u.exec(part)?.[0] || '';
  }).replace(/ {2,}/gu,' ').replace(/\n{3,}/gu,'\n\n').trim();
  return {text, removed};
}

// ------------------------------------------------------------------ money
const COINS = { Bit: 1, Bits: 1, Ola: 1, Olas: 1, Tide: 10, Tides: 10, Marea: 10, Mareas: 10, Anchor: 100, Anchors: 100, Ancla: 100, Anclas: 100, Orsal: 1000, Orsals: 1000, Orsales: 1000 };
const NUMBER_WORDS = {
  a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, fifteen: 15, twenty: 20, thirty: 30, forty: 40, fifty: 50, hundred: 100,
  un: 1, una: 1, uno: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7, ocho: 8, nueve: 9, diez: 10, once: 11, doce: 12, quince: 15, veinte: 20, treinta: 30, cuarenta: 40, cincuenta: 50, cien: 100,
};
const AMOUNT = new RegExp(`(?<![${L}])(\\d{1,6}(?:[.,]\\d{3})*|${Object.keys(NUMBER_WORDS).join('|')})\\s+(${Object.keys(COINS).sort((a, b) => b.length - a.length).join('|')})(?![${L}])`, 'giu');
export function amountsIn(text) {
  const out = [];
  for (const m of String(text || '').matchAll(AMOUNT)) {
    const coin = Object.keys(COINS).find(c => c === m[2]); // coin names are proper nouns: "a tide of people" is not money
    if (!coin) continue;
    const raw = m[1].toLowerCase();
    const n = /^\d/.test(raw) ? Number(raw.replace(/[.,]/g, '')) : NUMBER_WORDS[raw];
    if (Number.isSafeInteger(n) && n > 0) out.push({ bits: n * COINS[coin], index: m.index, length: m[0].length });
  }
  return out;
}
// The player's own payment verb, close before the amount ("you pay 3 Bits", "le pagas tres Olas").
const PAY = {
  en: /\b(you pay|you paid|you hand over|you count out|you slide over|you part with|costs you|cost you|you spend|you tip)\b[^.!?\n]{0,40}$/i,
  es: /\b(pagas|pagaste|le pagas|le pagaste|entregas|le entregas|le das|deslizas|te cuesta|te costó|gastas|gastaste|dejas de propina)\b[^.!?\n]{0,40}$/i,
};

function money(text, facts, lang) {
  const out = [];
  const plain = unquoted(text);
  const known = new Set((facts.amounts || []).filter(Number.isSafeInteger).map(Math.abs));
  for (const t of facts.amountTexts || []) for (const a of amountsIn(t)) known.add(a.bits);
  const spent = Math.max(0, facts.spent || 0);
  if (spent) known.add(spent);
  for (const a of amountsIn(plain)) {
    const paying = (PAY[lang] || PAY.en).test(plain.slice(Math.max(0, a.index - 60), a.index));
    if (paying && !spent) out.push({ code: 'payment_not_committed', excerpt: excerpt(text, a.index, a.length) });
    else if (paying && spent && a.bits !== spent && !(facts.paidAmounts || []).includes(a.bits)) out.push({ code: 'price_mismatch', excerpt: excerpt(text, a.index, a.length) });
    else if (!paying && !known.has(a.bits)) out.push({ code: 'amount_unknown', excerpt: excerpt(text, a.index, a.length) });
  }
  return out;
}

// ------------------------------------------------------------------ things carried
// Each group: the words that name the same kind of thing, in both languages. Owning any word of a group owns the group.
const GEAR = [
  [['sword', 'longsword', 'shortsword', 'broadsword', 'saber', 'sabre', 'cutlass', 'rapier'], ['espada', 'sable', 'alfanje', 'estoque', 'florete']],
  [['dagger', 'knife', 'dirk', 'stiletto'], ['daga', 'cuchillo', 'puñal', 'navaja', 'estilete']],
  [['axe', 'hatchet'], ['hacha']],
  [['spear', 'pike', 'halberd'], ['lanza', 'pica', 'alabarda']],
  [['crossbow'], ['ballesta']],
  [['longbow', 'shortbow', 'bow'], ['arco']],
  [['arrows', 'quiver'], ['flechas', 'carcaj', 'aljaba']],
  [['shield'], ['escudo']],
  [['quarterstaff', 'staff'], ['bastón']],
  [['wand'], ['varita']],
  [['mace', 'warhammer', 'hammer', 'club'], ['maza', 'martillo', 'garrote']],
  [['lantern', 'lamp'], ['linterna', 'farol', 'lámpara']],
  [['torch'], ['antorcha']],
  [['rope'], ['cuerda', 'soga']],
  [['map'], ['mapa']],
  [['compass'], ['brújula']],
  [['spyglass', 'telescope'], ['catalejo']],
  [['lockpicks'], ['ganzúas', 'ganzúa']],
  [['flask', 'waterskin', 'canteen'], ['petaca', 'cantimplora', 'odre', 'frasco']],
  [['potion'], ['poción']],
  [['backpack', 'rucksack', 'satchel', 'pack', 'bag'], ['mochila', 'morral', 'zurrón', 'alforja', 'bolsa']],
  [['bedroll'], ['petate']],
  [['lute', 'fiddle', 'flute'], ['laúd', 'violín', 'flauta']],
  [['journal', 'notebook', 'diary'], ['diario', 'cuaderno', 'libreta']],
  [['pipe'], ['pipa']],
];
const plural = (w, lang) => lang === 'es' ? `${esc(w)}(?:s|es)?` : `${esc(w)}(?:e?s)?`;

function gear(text, facts, lang) {
  const out = [];
  const owned = fold([...(facts.carried || []), facts.sheet || ''].join(' | '));
  const has = w => new RegExp(`(?<![a-z])${esc(fold(w))}(?:e?s)?(?![a-z])`).test(owned);
  const possessive = lang === 'es' ? `(?<![${L}])(?:tus?|tu\\s+propi[ao]|tus\\s+propi[ao]s)\\s+(?:[${L}]+\\s+)?` : `(?<![${L}])your\\s+(?:[${L}]+\\s+){0,2}?`;
  for (const [en, es] of GEAR) {
    if ([...en, ...es].some(has)) continue;
    const words = (lang === 'es' ? es : en).slice().sort((a, b) => b.length - a.length);
    const re = new RegExp(`${possessive}(?:${words.map(w => plural(w, lang)).join('|')})(?![${L}])`, 'iu');
    const m = re.exec(text);
    if (m) out.push({ code: 'item_not_carried', excerpt: excerpt(text, m.index, m[0].length) });
  }
  return out;
}

// ------------------------------------------------------------------ time of day
// [first hour, end hour) on a 24-hour clock; a band may wrap past midnight.
const BANDS = {
  dawn: [4, 8], morning: [5, 12], noon: [10, 15], afternoon: [12, 19], dusk: [16, 21], evening: [17, 24], night: [18, 6], sun: [6, 18],
};
const CUES = {
  en: [
    ['dawn', /\b(dawn|daybreak|sunrise|first light)\b/i],
    ['morning', /\b(the )?morning (sun|light|air|crowd|bells?|mist|fog|breeze|chill|haze|market)\b|\bit is (still )?morning\b/i],
    ['noon', /\b(noon|midday|noonday)\b/i],
    ['afternoon', /\b(the )?afternoon (sun|light|heat|air|crowd|haze|breeze)\b|\bit is (still )?afternoon\b/i],
    ['dusk', /\b(dusk|sunset|twilight|nightfall|sundown)\b|\bthe sun (sets|is setting|sinks|dips)\b/i],
    ['evening', /\b(the )?evening (air|light|crowd|bells?|chill|breeze|sky)\b|\bit is (already )?evening\b/i],
    ['night', /\b(the )?night (air|sky|wind|breeze|chill|crowd|market|fog)\b|\b(moonlight|starlight|moonlit)\b|\bunder the stars\b|\bthe moons? (rises?|hangs?|is up|are up|climbs?)\b|\bit is (already )?night\b/i],
    ['sun', /\b(sunlight|sunshine|sunlit)\b|\bthe sun (beats|blazes|climbs|is high|burns|glares)\b/i],
  ],
  es: [
    ['dawn', /\b(amanecer|amanece|el alba|primera luz)\b/i],
    ['morning', /\b(luz|aire|sol|bruma|niebla|brisa|frío|fresco|mercado|campanas?) de la mañana\b|\bes (todavía )?de mañana\b/i],
    ['noon', /\b(mediodía)\b/i],
    ['afternoon', /\b(sol|luz|calor|aire|bruma|brisa) de la tarde\b/i],
    ['dusk', /\b(atardecer|atardece|ocaso|crepúsculo|anochecer|anochece)\b|\bel sol (se pone|se oculta|cae|se hunde)\b/i],
    ['night', /\b(aire|cielo|viento|brisa|frío|niebla) (de la noche|nocturno)\b|\bluz de (la )?lunas?\b|\bbajo las estrellas\b|\blas? lunas? (sale|salen|cuelga|cuelgan|brilla|brillan|asoma|asoman)\b|\b(ya )?es de noche\b/i],
    ['sun', /\b(luz del sol|a pleno sol)\b|\bel sol (pega|brilla|calienta|quema|está alto|cae a plomo)\b/i],
  ],
};
// "until dusk", "last night", "this morning", "mañana al amanecer": a time spoken about, not the time now.
const ELSEWHEN = {
  en: /\b(last|yesterday|tomorrow|until|till|before|by|since|every|each|next|previous|this|tonight|that|after|when|until the|since the|before the|at)\s+(the\s+)?$/i,
  es: /\b(ayer|anoche|mañana|hasta|antes del?|desde|cada|próxim[ao]|est[ae]|cuando|después del?|aquel|aquella|al|a la|esa|ese)\s+(la\s+|el\s+)?$/i,
};
const inBand = (h, [a, b]) => a < b ? h >= a && h < b : h >= a || h < b;

function timeOfDay(text, facts, lang) {
  if (!Array.isArray(facts.hours) || !facts.hours.every(Number.isInteger)) return [];
  const [h0, h1] = facts.hours;
  const span = [];
  for (let h = h0, i = 0; i < 25; i++, h = (h + 1) % 24) { span.push(h); if (h === h1) break; }
  const near = new Set(span.flatMap(h => [(h + 23) % 24, h, (h + 1) % 24]));
  const plain = unquoted(text), out = [];
  for (const [band, re] of CUES[lang] || CUES.en) {
    const m = re.exec(plain);
    if (!m) continue;
    // "the Swamp of Dusk", "Refugio del Ocaso": a capitalized cue inside a sentence is a name, not the hour.
    if (/^\p{Lu}/u.test(m[0]) && !/(^|[.!?\n]\s*|[—–"“«]\s*)$/u.test(plain.slice(Math.max(0, m.index - 3), m.index))) continue;
    if ((ELSEWHEN[lang] || ELSEWHEN.en).test(plain.slice(Math.max(0, m.index - 24), m.index))) continue;
    if ([...near].some(h => inBand(h, BANDS[band]))) continue;
    out.push({ code: 'time_mismatch', band, excerpt: excerpt(text, m.index, m[0].length) });
  }
  return out;
}

// The first check on its own, for the engine's guard.
export const absentActs = (text, facts, lang) => absentSpeaks(String(text || ''), facts, lang === 'es' ? 'es' : 'en');
export function reviewNarration(narration, facts = {}) {
  const text = String(narration || '');
  if (!text.trim()) return [];
  const lang = facts.language === 'es' ? 'es' : 'en';
  const flags = [...absentSpeaks(text, facts, lang), ...money(text, facts, lang), ...gear(text, facts, lang), ...timeOfDay(text, facts, lang)];
  const seen = new Set();
  return flags.filter(f => { const k = f.code + '|' + f.excerpt; if (seen.has(k)) return false; seen.add(k); return true; }).slice(0, REVIEW_LIMIT);
}
