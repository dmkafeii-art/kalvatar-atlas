// Clothes and boots by quality. The Atlas price list gives one row with a range ("Clothes fit for the Turning,
// 2 to 15 Anchors") and one with two makes ("Good boots, 1 Tide or 1 Anchor"); the engine needs one price per
// thing on sale. Kafeii set the everyday qualities on 21 December 2026: good, practical, comfortable, lasting and
// decent-looking clothes at 1 to 1½ Anchors, with 2 to 15 Anchors kept for high fashion.
// Published ends are read from the price list, so a change in the Atlas changes the game.
const pair = (en, es) => ({ en, es });
const TIERS = [
  { key: 'good', bits: () => 100, clothes: pair('Good everyday clothes', 'Ropa buena de diario'), dress: pair('Good everyday dress', 'Vestido bueno de diario'), suit: pair('Good everyday suit', 'Traje bueno de diario') },
  { key: 'fitted', bits: () => 150, clothes: pair('Good clothes, cut to measure', 'Ropa buena a la medida'), dress: pair('Good dress, cut to measure', 'Vestido bueno a la medida'), suit: pair('Good suit, cut to measure', 'Traje bueno a la medida') },
  { key: 'fine', high: true, bits: ([low]) => low, clothes: pair('Fine clothes', 'Ropa fina'), dress: pair('Fine dress', 'Vestido fino'), suit: pair('Fine suit', 'Traje fino') },
  { key: 'formal', high: true, bits: ([low, top]) => Math.max(low, Math.min(top, 600)), clothes: pair('Formal clothes', 'Ropa de gala'), dress: pair('Ball gown', 'Vestido de gala'), suit: pair('Formal suit', 'Traje de gala') },
  { key: 'salon', high: true, bits: ([, top]) => top, clothes: pair('Goldwind salon clothes', 'Ropa de salón de Ventoro'), dress: pair('Goldwind salon gown', 'Vestido de salón de Ventoro'), suit: pair('Goldwind salon suit', 'Traje de salón de Ventoro') },
];
export const STYLES = Object.freeze(['clothes', 'dress', 'suit']);

// Every good by id (goods:<style>-<tier>), from the rows the price list really has.
export function buildGoods(priceList) {
  const rows = priceList.filter(r => r.section.en === 'Clothing'), goods = new Map();
  const turning = rows.find(r => /^clothes fit for the turning/i.test(r.item.en) && r.bits.length === 1), boots = rows.find(r => /^good boots/i.test(r.item.en) && r.bits.length === 2);
  const add = (id, name, price, row, extra) => { if (Number.isSafeInteger(price) && price > 0) goods.set('goods:' + id, Object.freeze({ id: 'goods:' + id, key: 'goods:' + id, name, price, row: row.id, ref: row.ref, ...extra })); };
  // "Clothes fit for the Turning" at its published start and "Good boots" of proof make are the rows themselves.
  const asRow = id => { const g = goods.get('goods:' + id); if (g) goods.set(g.id, Object.freeze({ ...g, key: g.row })); };
  if (turning) for (const t of TIERS) for (const style of STYLES) add(style + '-' + t.key, t[style], t.bits(turning.bits[0]), turning, { style, tier: t.key, high: Boolean(t.high), outfit: true });
  if (boots) {
    add('boots-harbor', pair('Harbor-make boots', 'Botas de hechura de puerto'), boots.bits[0][0], boots, { style: 'boots', tier: 'harbor' });
    add('boots-good', pair('Good boots, proof make', 'Botas buenas, hechura probada'), boots.bits[1][0], boots, { style: 'boots', tier: 'good' });
  }
  // "A good sword, 20 to 100 Anchors" is a range, and Kafeii asked for a longsword (25 December 2026): it is that row, at
  // the lowest price the Atlas prints for it.
  const sword = priceList.find(r => r.section.en === 'Arms, armor, and firearms' && /^a good sword$/i.test(r.item.en) && r.bits.length);
  if (sword) add('longsword', pair('Longsword', 'Espada larga'), sword.bits[0][0], sword, { style: 'arms', tier: 'good', arms: true });
  asRow('clothes-fine'); asRow('boots-good');
  return goods;
}
export const isOutfitKey = id => /^goods:(?:clothes|dress|suit)-/.test(id || '');

// ---------------------------------------------------------------- what somebody asks for (folded text)
const NOUNS = [
  ['boots', /\b(?:boots?|botas?|botines)\b/u], ['dress', /\b(?:dress(?:es)?|gowns?|vestidos?)\b/u], ['suit', /\b(?:suits?|trajes?)\b/u],
  ['clothes', /\b(?:clothes|clothing|outfits?|garments?|attire|ropas?|prendas?|conjuntos?|atuendos?|mudas?)\b/u],
];
const PIECE = /\b(?:shirts?|blouses?|skirts?|trousers|pants|tunics?|camisas?|blusas?|faldas?|pantalon(?:es)?|tunicas?)\b/u;
// Not cloth for wearing out, or goods with their own row.
const NOT_THESE = /\b(?:mail|leather|padded|armou?r|oilskin|waxed|waterproof|sash|sweater|cota|malla|cuero|acolchad\w*|armadura|encerad\w*|impermeable|faja|sueter|zafiros?|sapphires?|reefpurple)\b/u;
const QUALITY = [
  ['salon', /\b(?:salon|luxur\w*|lujos?|lujos[oa]s?|finest|best|most expensive|mejor(?:es)?|mas car[oa]s?|exquisit\w*|high[- ]?(?:class|end|fashion)|alta (?:costura|clase|sociedad))\b/u],
  ['formal', /\b(?:formal|ball|gala|baile|evening|fiesta|ceremon\w*|party)\b/u],
  ['fitted', /\b(?:cut to measure|made to measure|tailored|fitted|bespoke|a (?:la|mi|su) medida|entallad\w*|bien cortad\w*)\b/u],
  ['fine', /\b(?:fine|elegan\w*|fancy|pretty|beautiful|silk\w*|velvet|lace|brocade|embroidered|fin[oa]s?|bonit\w*|hermos\w*|lind[oa]s?|sedas?|terciopelo|encajes?|brocados?|bordad\w*|turning|vuelta|de vestir|dressy|smart)\b/u],
  ['good', /\b(?:good|decent|nice|practical|comfortable|comfy|sturdy|durable|lasting|everyday|travel\w*|buen[oa]s?|decentes?|practic\w*|comod\w*|resistentes?|durader\w*|diario|viaje|proof)\b/u],
  ['plain', /\b(?:plain|simple|cheap\w*|humble|harbor|harbour|working|work|sencill\w*|barat\w*|humildes?|puerto|trabajo)\b/u],
];
export function wantedGarment(text) {
  const t = String(text || '');
  if (NOT_THESE.test(t)) return null;
  const noun = NOUNS.find(([, re]) => re.test(t))?.[0], piece = !noun && PIECE.test(t);
  if (!noun && !piece) return null;
  return { style: noun || 'clothes', tier: QUALITY.find(([, re]) => re.test(t))?.[0] || null, piece };
}
// "Ropa buena, cómoda y resistente": the words after the comma describe the same clothes.
const FILLER = /\b(?:muy|mas|que|se|vea|vean|vista|este|sea|sean|bien|pero|y|e|and|but|also|very|really|that|it|is|looks?|good-looking|para|de|color|un poco|a bit)\b/gu;
export const onlyDescribes = text => { let t = ' ' + String(text || '') + ' '; if (!QUALITY.some(([, re]) => re.test(t))) return false; for (const [, re] of QUALITY) t = t.replace(new RegExp(re.source, 'gu'), ' '); return !t.replace(FILLER, ' ').trim(); };
// Chooses among the goods on sale. Words about quality decide; otherwise a stated figure buys the best it can
// reach; otherwise the plain, decent choice. `budget` is per unit. Returns null when nothing here fits.
export function pickGarment(want, onSale, budget = null) {
  const list = onSale.filter(g => g.style === want.style).sort((a, b) => a.price - b.price);
  if (!list.length) return null;
  const tier = want.style === 'boots' ? (want.tier && want.tier !== 'plain' ? 'good' : want.tier === 'plain' ? 'harbor' : null) : want.tier === 'plain' ? 'good' : want.tier;
  // Good clothes come off the shelf or cut to measure: a stated figure that covers the second gets it.
  if (tier === 'good' && want.style !== 'boots' && budget != null) return list.filter(g => ['good', 'fitted'].includes(g.tier) && g.price <= budget).at(-1) || list.find(g => g.tier === tier) || null;
  if (tier) return list.find(g => g.tier === tier) || null;
  if (budget != null) return list.filter(g => g.price <= budget).at(-1) || list[0];
  return list[0];
}
export const garmentPrices = (style, onSale) => onSale.filter(g => g.style === style).sort((a, b) => a.price - b.price);

// Round sums in the coins people say: 1 Tide, 1 Anchor, 1½ Anchors; anything else in Bits.
export function spokenPrice(bits, lang) {
  const es = lang === 'es', say = (n, one, many) => (n === 1 ? '1 ' + one : String(n).replace(/\.5$/, '½') + ' ' + many);
  if (bits >= 100 && bits % 50 === 0) return say(bits / 100, es ? 'Ancla' : 'Anchor', es ? 'Anclas' : 'Anchors');
  if (bits >= 10 && bits < 100 && bits % 10 === 0) return say(bits / 10, es ? 'Marea' : 'Tide', es ? 'Mareas' : 'Tides');
  return say(bits, es ? 'Ola' : 'Bit', es ? 'Olas' : 'Bits');
}
