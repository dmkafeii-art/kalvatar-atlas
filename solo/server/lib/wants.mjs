// The rule that keeps an ordinary wish from becoming a chase. The price list and the places of the engine are lists, and
// people ask for things no list has: flowers, a storybook, a massage. Those used to depend on the GM thinking of a price;
// when it did not, it sent the player to the next stall, for ever. Here the question is turned round: anything ordinary
// can be had, unless there is a reason why not. The engine names it, prices it and offers it; nothing is charged until
// the player says so. Prices are play prices (a loaf is 1 Bit, a common meal 3), not Atlas canon.
import { fold } from './continuity.mjs';
import { everyday } from './receipts.mjs';
import { isPersonName, isPlaceName } from './trips.mjs';
import { speaksOfCloseness, intimateWith } from './romance.mjs';
import { lineHolds } from './intimate-voice.mjs';

const ASK = {
  es: "(?:compr(?:o|a|ar|amos|emos|are|aremos)(?:le|les|me|nos|te|se)?|pid(?:o|amos)|pedimos|pedir(?:le|me|nos)?|encarg(?:o|amos|ar)|quiero|queremos|quisiera|necesito|necesitamos|busc(?:o|amos|ar|arle)|busquemos|consigo|conseguimos|conseguir(?:le|me)?|dame|deme|denos|danos|me llevo|nos llevamos|contrat(?:o|amos|ar)|alquil(?:o|amos|ar)|pag(?:o|amos)|me hago|vamos por|voy por)",
  en: "(?:buy|order|get|want|need|look(?:ing)? for|find|ask for|hire|rent|pay(?: for)?|i'll take|i'll have|give (?:me|us)|i'd like|we'd like)",
};
const DET = { es: '(una?|unos|unas|dos|tres|cuatro|cinco|seis|el|la|los|las|algo de|algun|alguna|algunas|algunos|otro|otra|ese|esa|esos|esas|mas)', en: '(an?|some|two|three|four|five|six|the|another|that|those|a few|more)' };
const STOP = { es: '(?:para|por|que|con (?:el|la|mi|un|una)|en|a|al|y|e|o|pero|si|cuando|porque|del? (?:la |el )?(?:puesto|tienda|mercado|vendedor\\p{L}*)|antes|ahora|ya|hoy|aqui|entre)', en: '(?:for|to|that|which|with (?:the|my|a|an)|in|at|from|and|or|but|if|when|because|now|today|here|before|please)' };
const LEADS = { es: /^(?:(?:tambien|por favor|le|les|me|nos|te) )+/u, en: /^(?:(?:also|please|her|him|them|me|us|you) )+/u };
// Not a thing to be had at a stall: ideas, people, animals, property, transport, and what has its own rules here.
const NOT_GOODS = /(?<!\p{L})(?:ti|mi|vos|you|me|capataz|meser[oa]s?|dealers?|vendedor\p{L}*|sellers?|waiters?|foreman|ofertas?|offers?|sueno|sleep|somewhere|reaccion|piezas?|ballenas?|delfin(?:es)?|dragon(?:es)?|monstruos?|vacas?|cerdos?|gallinas?|ovejas?|cabras?|monos?|tortugas?|parlantes?|whales?|dolphins?|dragons?|monsters?|cows?|pigs?|hens?|sheep|goats?|monkeys?|turtles?|talking|coronas?|tronos?|crowns?|thrones?|reinos?|kingdoms?|ciudad(?:es)?|city|barrios?|districts?|canon(?:es)?|cannons?|algo|eso|esto|todo|nada|cosas?|lugar|sitio|tiempo|silencio|respuestas?|ayuda|informacion|verdad|paz|amor|bes\p{L}*|abrazos?|perdon|consejos?|trabajo|empleo|mision|encargo|pista|favor|manera|forma|momento|rato|noche|dia|casas?|terrenos?|tierras?|barcos?|buques?|naves?|negocios?|tiendas?|locales?|islas?|esclav\p{L}*|persona|gente|alguien|hombre|mujer|nin[oa]s?|hij[oa]s?|hermana?o?|madre|padre|perr[oa]s?|gat[oa]s?|caballos?|mulas?|ponis?|loros?|pajaros?|animal(?:es)?|mascotas?|cuentas?|deudas?|ropa|vestidos?|trajes?|botas|zapatos|pasajes?|boletos?|viajes?|mapas?|pistolas?|cuchillos?|dagas?|something|anything|nothing|everything|things?|place|time|silence|answers?|help|information|truth|peace|love|kiss(?:es)?|hugs?|advice|work|job|quest|clue|favou?r|way|moment|houses?|land|ships?|boat|business|shops?|stores?|islands?|slaves?|people|someone|man|woman|child(?:ren)?|sister|brother|mother|father|dogs?|cats?|horses?|mules?|pony|parrots?|birds?|animals?|pets?|account|debts?|clothes|dress(?:es)?|suits?|boots|shoes|tickets?|passage|trips?|maps?|guns?|knife|knives|daggers?|quien|who|hablar|saber|ver|ir|go|see|know|talk)(?!\p{L})/u;
const SERVICE = /(?<!\p{L})(?:masajes?|masajistas?|music[oa]s?|bardos?|juglar(?:es)?|cantantes?|cancion(?:es)?|serenatas?|retratos?|pintor[a]?|dibujos?|cortes? de pelo|peinados?|barber[oa]|afeitad[oa]|bote de remos|botes?|carruajes?|carretas?|guias?|fotos?|adivin[oa]|lectura de (?:cartas|manos?)|clases?|lecciones?|leccion|massages?|musicians?|bards?|minstrels?|singers?|songs?|serenades?|portraits?|painters?|haircuts?|barber|shave|rowing boat|rowboat|carriage|cart ride|guide|fortune.?teller|lessons?)(?!\p{L})/u;
const CHEAP = /(?<!\p{L})(?:velas?|jabon(?:es)?|te|cintas?|papel|tinta|plumas?|hilos?|agujas?|botones?|candles?|soap|tea|ribbons?|paper|ink|quills?|thread|needles?|buttons?|postal(?:es)?|postcards?|semillas?|seeds?)(?!\p{L})/u;
const DEARER = /(?<!\p{L})(?:perfumes?|libros?|paraguas|sombreros?|bufandas?|munecas?|peluches?|collar(?:es)?|pulseras?|aretes|pendientes|anillos?|canas?|flautas?|tambor(?:es)?|cajas? de musica|manteles?|mantas?|books?|umbrellas?|hats?|scar(?:f|ves)|dolls?|necklaces?|bracelets?|earrings?|rings?|rods?|flutes?|drums?|music box|blankets?)(?!\p{L})/u;
const NUM = { dos: 2, two: 2, tres: 3, three: 3, cuatro: 4, four: 4, cinco: 5, five: 5, seis: 6, six: 6 };

// { name, kind, bits } or null. Offered, never charged.
export function wantOf(text) {
  const src = String(text || '').normalize('NFC').replace(/[*_"“”«»]/gu, ' ').replace(/[’]/gu, "'").replace(/\s+/gu, ' ').trim();
  if (!src || src.length > 400) return null;
  for (const part of src.split(/[.!?¿¡;:,\n]+/u)) {
    const raw = part.trim(), f = [...raw].map(c => { const x = fold(c); return x.length === c.length ? x : c.toLowerCase(); }).join('');
    if (/(?<!\p{L})(?:no|nunca|not|never|don't|robo|robar|steal|vend\p{L}*|sell)(?!\p{L})/u.test(f)) continue;
    for (const l of ['es', 'en']) {
      const m = new RegExp(`(?<!\\p{L})${ASK[l]} ${l === 'es' ? '(?:a )?' : ''}(?:${l === 'es' ? '(?:tambien|que me hagan|que nos hagan|hacer|comprar|pedir|buscar|encontrar|conseguir|contratar|alquilar)(?:le|les|me|nos)? ' : '(?:to (?:buy|get|find|hire|rent|have|order) |her |him |them )'})?(?:${DET[l]} )?`, 'u').exec(f);
      if (!m) continue;
      const from = m.index + m[0].length, rest = f.slice(from), cut = rest.search(new RegExp(`(?:^| )${STOP[l]}(?!\\p{L})`, 'u'));
      let name = raw.slice(from, cut < 0 ? undefined : from + cut).trim().split(' ').slice(0, 5).join(' ');
      name = name.replace(/ (?:m[aá]s )?(?:grande|barat[oa]|bonit[oa]|lind[oa])s?$/iu, '').trim();
      const g = fold(name).replace(LEADS[l], '');
      if (/^(?:sonrisa|smile|mirada|glance|caricia|caress|confianza|trust|oportunidad|chance|cita|date|partida|game|celebracion|celebration|vida|life|familia|family|relacion|relationship|romance|intimidad|intimacy|baile|dance)(?: |$)(?!lesson|class|clase)/u.test(g)) continue;
      if (g.length < 2 || !/^\p{L}/u.test(g) || name.length > 40 || !everyday(g)) continue;
      // A music box is a physical keepsake, not a musician's service.
      const musicBox = /^(?:caja de musica|music box)(?: |$)/u.test(g);
      const service = SERVICE.test(g) && !musicBox;
      if (!service && (NOT_GOODS.test(g) || isPlaceName(g) || isPersonName(g) && !musicBox || !m[1] && /^(?:que|to|\p{L}+(?:ar|er|ir)(?:me|te|la|lo|le|nos)?)(?: |$)/u.test(g) || /^\p{Lu}/u.test(name))) continue;
      // "Compro velas" is a purchase whatever surrounds it. A wish or a search is one only when it is the whole line and
      // names a thing: in a long tender paragraph "necesito algo de ti" is not shopping.
      const buys = /compr|encarg|buy|order/u.test(m[0]);
      if (!buys && (src.length > 90 || !m[1] && !service)) continue;
      const n = service ? 1 : NUM[m[1]] || 1, each = service ? 4 : CHEAP.test(g) ? 1 : DEARER.test(g) ? 6 : 3;
      return { name: name[0].toUpperCase() + name.slice(1) + (n > 1 ? ' ×' + n : ''), kind: service ? 'service' : 'goods', bits: Math.min(service ? 60 : 40, each * n) };
    }
  }
  return null;
}

// Romantic talk is not a request for a vendor. Explicit shopping for a partner
// remains ordinary shopping, unless the current intimate exchange is still open.
export function offerFitsScene(state, present, text) {
  if (intimateWith(state,present)) return false;
  const holds=lineHolds(text,{going:true});
  if (holds.some(k=>['refusal','pace','confidence','love','sorry'].includes(k))) return false;
  if (/(?<!\p{L})(?:quiero|quisiera|necesito|dame|want|need|give me|i'd like) (?:una?|an?|your|tu) (?:sonrisa|smile|mirada|glance|caricia|caress|abrazo|hug|cita|date|baile|dance)(?!\p{L})(?! (?:lesson|class|clase))/iu.test(fold(text))) return false;
  if (!speaksOfCloseness(text)) return true;
  // A concrete named good (e.g. flowers for a girlfriend) is not a romantic
  // gesture in itself. Mixed tender action + shopping waits for a clear turn.
  const withoutRecipient=text.replace(/(?<!\p{L})(?:para|for|of|de) (?:mi|my|tu|your|su|his|her|our|nuestr[oa]) (?:novi[oa]|pareja|espos[oa]|girlfriend|boyfriend|partner|wife|husband|darling)(?!\p{L})/giu,'');
  return Boolean(wantOf(text) && !speaksOfCloseness(withoutRecipient));
}

// A receipt-free offer: atmosphere without inventing a seller's name, stock
// beyond this specific item, a location transition or a completed purchase.
export function offerVoice(want, price, lang, turn) {
  const lines=lang==='es'
    ? want.kind==='service'
      ? ['Entre las voces del lugar, das con alguien que ofrece ese servicio.', 'Das con alguien dispuesto a atender tu encargo. El precio queda sobre la mesa.']
      : ['Entre el trajín de los vendedores, encuentras justo lo que buscabas.', 'Una voz entre el bullicio te confirma que aquí sí tienen lo que buscas.']
    : want.kind==='service'
      ? ['Amid the voices around you, someone offers the service you seek.', 'You find someone willing to take on your request. The price is on the table.']
      : ['Amid the bustle of the sellers, you find just what you were looking for.', 'A voice in the bustle confirms they have what you seek.'];
  return lines[turn % lines.length]+' '+want.name+': '+price+'. '+(lang==='es'?'Todavía no se ha cobrado nada.':'Nothing has been charged yet.');
}
