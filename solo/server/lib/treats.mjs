// Small everyday things a harbour city surely sells and the price list never names: an apple pie, buns, a jar of
// honey. The engine sells them itself, at once and at a fixed small price, so buying a pie never depends on
// the GM thinking of a price. What the market does list keeps its published price; meals keep the table's own rules.
// Prices are play prices of this game (a loaf is 1 Bit, a common meal 3), not Atlas canon.
import { fold } from './continuity.mjs';

const KINDS = [
  { bits: 3, big: 5, es: 'tartas?|pastel(?:es)?|tortas?|bizcochos?|pays?|budin(?:es)?', en: 'pies?|tarts?|cakes?|puddings?' },
  { bits: 1, big: 2, es: 'empanadas?|bollos?|rosquillas?|rollos? de canela|galletas?|bunuelos?|panecillos?|pastelitos?|tartaletas?|churros?', en: 'buns?|cookies|cookie|biscuits?|doughnuts?|donuts?|pasties|pasty|pastries|pastry|rolls?|scones?|muffins?' },
  { bits: 1, big: 2, es: 'manzanas?|naranjas?|peras?|uvas|cerezas|fresas|higos?|ciruelas?|frutas?', en: 'apples?|oranges?|pears?|grapes|cherries|strawberries|figs?|plums?|fruit' },
  { bits: 1, big: 2, es: 'caramelos?|dulces?|golosinas?', en: 'cand(?:y|ies)|sweets' },
  { bits: 2, big: 4, es: 'frascos? de (?:miel|mermelada)|tarros? de (?:miel|mermelada)|miel|mermelada|quesos?', en: 'jars? of (?:honey|jam)|honey|jam|cheeses?' },
];
const NUM = { un: 1, una: 1, uno: 1, a: 1, an: 1, one: 1, dos: 2, two: 2, tres: 3, three: 3, cuatro: 4, four: 4, cinco: 5, five: 5, seis: 6, six: 6, docena: 12, dozen: 12 };
const BUY = /(?<!\p{L})(?:compr(?:o|a|ar|amos|emos|arle|arles|arme|arnos|are|aremos|ale|ales)|(?:me|nos|le|les) (?:llevo|llevamos)|llevo|llevamos|llevar(?:le|les|nos|me)?|pid(?:o|amos)|pedimos|pedir(?:le|les)?|encargo|encargamos|(?:voy|vamos|vayamos) por|dame|deme|denos|danos|ponme|pongame|i'll (?:take|have)|we'll (?:take|have)|buy|buys|order|give (?:me|us))(?!\p{L})/u;
// Meals, drinks and what the harbour stalls list by name are settled elsewhere. A wish, a memory or another's act buys nothing.
const NOT_THIS = /(?<!\p{L})(?:cen(?:a|as|ar)|almuerz\p{L}*|almorzar|desayun\p{L}*|comidas?|sopa|cervezas?|jarras?|vino|raciones|alga|hogaza|dinner|lunch|breakfast|meals?|soup|beers?|ale|wine|rations|seaweed|loaf|hornea\p{L}*|bak(?:e|ing)|receta|recipe|robo|rob(?:ar|amos)|steal|hace poco|ayer|yesterday|vend(?:o|er|emos)|sell)(?!\p{L})/u;
const BIG = /(?<!\p{L})(?:mas grandes?|grandes?|enormes?|gigantes?|entera|biggest|largest|big|large|huge|whole)(?!\p{L})/u;
const FLAVOR = { manzana: 'apple', manzanas: 'apple', canela: 'cinnamon', pera: 'pear', cereza: 'cherry', cerezas: 'cherry', limon: 'lemon', calabaza: 'pumpkin', fresa: 'strawberry', fresas: 'strawberry', miel: 'honey', queso: 'cheese', nuez: 'walnut', nueces: 'walnut', carne: 'meat', pollo: 'chicken', pescado: 'fish', naranja: 'orange', almendra: 'almond', almendras: 'almond', chocolate: 'chocolate', coco: 'coconut', mora: 'blackberry', moras: 'blackberry' };
const BACK = Object.fromEntries(Object.entries(FLAVOR).reverse().map(([es, en]) => [en, es]));
const NOUN_EN = { tarta: 'pie', pastel: 'cake', torta: 'cake', bizcocho: 'cake', pay: 'pie', pie: 'tarta', tart: 'tarta', cake: 'pastel' };
const cap = s => s[0].toUpperCase() + s.slice(1);

// { name: {en, es}, bits } for one line, or null. `judge` is the engine's own reading of plans, questions and refusals.
// `heard`: the last lines, for "la compro" said about the pie they were just talking about.
export function readTreat(text, { judge, heard = '' }) {
  const src = String(text || '').replace(/[*_]/gu, ' ').replace(/\s+/gu, ' ').trim(), said = fold(src).replace(/[’]/gu, "'");
  if (!said || src.length > 400 || /[?¿]/u.test(src) || !BUY.test(said)) return null;
  const why = judge(src.replace(/[«»“”"]/gu, ' ')); if (why && why !== 'speech') return null;
  const pointed = /(?<!\p{L})(?:l[oa]s? (?:compro|compramos|llevo|llevamos)|(?:buy|take) (?:it|them)|compr(?:arl|emosl|al)[oa]s?)(?!\p{L})/u.test(said);
  const found = find(said, src) || pointed && find(fold(heard).replace(/[’]/gu, "'"), heard, true);
  // "La tarta", said about the apple pie of a moment ago, is that apple pie.
  if (found && !pointed && !/ de |[a-z]+ [a-z]+/iu.test(found.name.es.replace(/ grande/u, ''))) { const full = find(fold(heard).replace(/[’]/gu, "'"), heard, true); if (full && full.name.es.startsWith(found.name.es.replace(/ (?:grande|×).*$/u, '') + ' de ')) found.name = { es: found.name.es.replace(/^\p{L}+/u, full.name.es.replace(/ (?:grande|×).*$/u, '')), en: found.name.en.replace(/\p{L}+$/u, w => (full.name.en.match(/([\p{L}]+) \p{L}+$/u)?.[1] || '').toLowerCase() + ' ' + w.toLowerCase()).replace(/^\p{L}/u, c => c.toUpperCase()) }; }
  if (!found || NOT_THIS.test(said)) return null;
  return found;
}
function find(said, src, loose = false) {
  // "Pies" are feet in Spanish: English names are only read in an English line.
  const english = /(?<!\p{L})(?:buys?|order|i'll|we'll|give|looks?|find|the|an)(?!\p{L})/u.test(said);
  for (const k of KINDS) for (const lang of english ? ['es', 'en'] : ['es']) {
    const m = new RegExp(lang === 'es'
      ? `(?<!\\p{L})(?:(un|una|dos|tres|cuatro|cinco|seis|una docena de|\\d{1,2}) )?(?:gran |rica |buena )?(${k.es})(?: (?:mas |muy )?(?:grandes?|enormes?|ric[oa]s?))?(?: (?:de|con) (\\p{L}{3,})(?: (?:y|con) (\\p{L}{3,}))?)?(?!\\p{L})`
      : `(?<!\\p{L})(?:(an?|one|two|three|four|five|six|a dozen|\\d{1,2}) )?(?:(?:the )?(?:big|bigger|biggest|large|largest|huge|whole|good|nice|fresh) )?(?:(${Object.values(FLAVOR).join('|')}) )?(${k.en})(?!\\p{L})`, 'u').exec(said);
    if (!m) continue;
    // Somebody's thing, or a place called after it, is not for sale.
    if (/^ (?:del? (?:mi|tu|su|nell)|shop|stall)/u.test(said.slice(m.index + m[0].length))) continue;
    const noun = (lang === 'es' ? m[2] : m[3]), taste = lang === 'es' ? m[3] : m[2], own = FLAVOR[taste] || BACK[taste];
    const n = Math.min(12, Math.max(1, Number(m[1]) || NUM[(m[1] || '').split(' ').find(w => w.length > 2 && NUM[w]) || m[1]] || 1));
    const big = BIG.test(said) && (!loose || BIG.test(m[0])), single = noun.replace(/^pasteles$/u, 'pastel').replace(/s$/u, m2 => noun.length > 3 && k.bits >= 3 ? '' : m2);
    const base = lang === 'es' ? single + (taste && own ? ' de ' + taste : '') : (taste ? taste + ' ' : '') + single;
    const other = lang === 'es' ? (NOUN_EN[single] ? (own ? own + ' ' : '') + NOUN_EN[single] : base) : NOUN_EN[single] ? NOUN_EN[single] + (own ? ' de ' + own : '') : base;
    const es = (lang === 'es' ? base : other) + (big && k.bits >= 3 ? ' grande' : ''), en = (big && k.bits >= 3 ? 'large ' : '') + (lang === 'es' ? other : base), bits = (big ? k.big : k.bits) * n;
    if (bits > 40) return null;
    return { name: { es: cap(es) + (n > 1 ? ' ×' + n : ''), en: cap(en) + (n > 1 ? ' ×' + n : '') }, bits };
  }
  return null;
}
