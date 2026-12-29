// Going where only the story knows: "vamos donde el arrendador", "take us to the old warehouse", or a plain "vamos" when
// the DM has just left a walk pending. The map of the engine holds districts, shops and inns; everything else in a town
// is the story's, and the player gets there too. This only reads words; the engine moves the clock and the people.
import { fold } from './continuity.mjs';
import { agreesToGo } from './bound.mjs';

const B = '(?<![\\p{L}])', E = '(?![\\p{L}])';
const re = (s, f = 'u') => new RegExp(B + '(?:' + s + ')' + E, f);
const PERSON = "arrendador[a]?|caser[oa]|duen[oa]s?|propietari[oa]s?|prestamista|usurer[oa]|acreedor[a]?|patron[a]?|jef[ea]|capataz|encargad[oa]|administrador[a]?|abogad[oa]|notari[oa]|juez[a]?|magistrad[oa]|escriban[oa]|funcionari[oa]|medic[oa]|curander[oa]|sanador[a]?|sacerdote|sacerdotisa|maestr[oa]|profesor[a]?|pretendiente|testigo|informante|contacto|contrabandista|pescador[a]?|carpinter[oa]|constructor[a]?|artesan[oa]|herrero|curtidor[a]?|cociner[oa]|panader[oa]|marinero|capitan[a]?|comerciante|mercader|proveedor[a]?|cliente|adivin[oa]|pintor[a]?|music[oa]|vecin[oa]|herman[oa]s?|padres?|madre|familia|ti[oa]|abuel[oa]|prim[oa]|amig[oa]|anciano|anciana|landlord|landlady|owner|lender|moneylender|creditor|boss|foreman|lawyer|notary|judge|magistrate|clerk|official|doctor|healer|priest|priestess|teacher|suitor|witness|informant|contact|smuggler|fisher(?:man|woman)?|carpenter|builder|artisan|smith|tanner|cook|baker|sailor|captain|merchant|trader|supplier|client|fortune[- ]teller|painter|musician|neighbou?r|brothers?|sisters?|parents|father|mother|family|uncle|aunt|grandmother|grandfather|cousin|friend|old man|old woman";
const PLACE = "parque|cafe|cafeteria|libreria|heladeria|confiteria|chocolateria|joyeria|relojeria|herboristeria|botica|banos termales|termas|museo|galeria|fiesta|feria|festival|concierto|circo|iglesia|catedral|monasterio|convento|acuario|invernadero|restaurante|lago|laguna|cascada|acantilado|arena|estadio|park|coffee ?house|bookshop|jewell?er'?s|hot springs|museum|gallery|concert|circus|church|cathedral|monastery|aquarium|greenhouse|restaurant|lake|waterfall|cliffs?|stadium|pasteleria|panaderia|floristeria|fruteria|queseria|bakery|pastry shop|florist|casas?|casita|hogar|taller|almacen(?:es)?|bodegas?|deposito|oficinas?|despacho|callejon|calle|esquina|plaza|patio|jardin(?:es)?|huerto|establos?|granja|finca|molino|faro|playa|cala|cueva|ruinas|cementerio|templo|capilla|santuario|escuela|academia|biblioteca|teatro|hospital|enfermeria|clinica|carcel|cuartel|torre|puente|fuente|mirador|colina|bosque|rio|apartamento|edificio|cobertizo|house|home|cottage|workshop|warehouse|storehouse|cellar|office|alley|street|corner|square|courtyard|garden|gardens|orchard|stables?|farm|mill|lighthouse|beach|cove|cave|ruins|cemetery|graveyard|temple|chapel|shrine|school|academy|library|theat(?:er|re)|hospital|infirmary|clinic|jail|prison|barracks|tower|bridge|fountain|overlook|hill|forest|river|apartment|building|shed";
// Shops, inns and ships have their own doors, prices and tickets.
const OWN_DOOR = re("posada|taberna|inn|tavern|tiendas?|shops?|stores?|zapater\\p{L}+|sastrer\\p{L}+|armer\\p{L}+|armou?ry|mercado|market|banco|bank|barco|ship|boat|buque|astilleros?|shipyards?|pasaje|passage|cuarto|habitacion|room|baul");
// A building is not bought at a stall.
export const isPlaceName = f => re(PLACE).test(f) || OWN_DOOR.test(f);
export const isPersonName = f => re(PERSON).test(f);
const ART = "(?:el|la|los|las|ese|esa|este|esta|un|una|su|sus|tu|tus|mi|mis|nuestr[oa]s?|the|that|this|a|an|her|his|their|your|my|our)";
const MOD = "(?:(?:viej[oa]|antigu[oa]|buen|gran|pequen[oa]|old|abandoned|little|big|good) )?";
const WHO = "(?:[\\p{L}'-]+'s )?";
const OF = "(?: (?:abandonad[oa]|viej[oa]))?(?: (?:de(?: la| los| las)?|del|of(?: the)?) (?:(?:su|tu|mi|nuestra|her|his|their|your|my|our) )?[\\p{L}'-]+){0,3}";
const HEAD = `${ART.slice(0, -1)}|[\\p{L}-]+'s) ${MOD}(?:${PERSON}|${PLACE})${E}(?:'s (?:${PLACE})${E})?${OF}`;
const BACK = "(?:regres(?:o|a|amos|emos|ar)|volv(?:er|emos|amos)|vuelvo|return(?:ing)?(?= (?:now |back |all |together )?(?:to|with)(?![\\p{L}]))|(?:go|going|head|get|come) back|(?<=^\\s*)back)";
const GO = "(?:" + BACK + "|busc(?:o|amos|ar)|vamos|vamonos|vayamos|voy|ir(?:nos|me)?|nos vamos|me voy|llegamos|lleguemos|llego|llegar|llev(?:a|e|es|as|en|ar)(?:nos|me)|(?:nos|me) llev(?:a|e|es|as|en)|gui(?:a|e|ar)(?:nos|me)|(?:nos|me) gui(?:a|e|es|as)|segu(?:imos|ir)|sigo|sigamos|caminamos|camino|caminemos|corremos|corro|salimos|salgo|partimos|pasemos|pasamos|continuamos|continuemos|acompan\\p{L}+|visit(?:o|amos|ar|emos)|go(?:ing)?|head(?:ing)?|walk|run|get|arrive|continue|(?:take|bring|lead|guide) (?:us|me)|follow|visit|set off)";
const TO = "(?:donde|adonde|hasta|hacia|ante|frente a|a ver a|a buscar a|a hablar con|a visitar a?|a enfrentar a|a casa de|a|al|con|to see|to find|to talk (?:to|with)|to speak (?:to|with)|to meet|to confront|to visit|to|toward|towards|before|where|with)";
const ASK = "(?:quiero|queremos|necesito|necesitamos|want to|need to|would like to) (?:ver a|hablar con|buscar a|encontrar a|enfrentar a|visitar a?|see|talk (?:to|with)|speak (?:to|with)|find|meet|confront|visit)";
const TRIP = new RegExp(`${B}(?:${GO}(?: [\\p{L}'-]+){0,6}? ${TO}|(?:visito|visitamos|visitar|visit|(?:busco|buscamos|busquemos|buscar)(?: al?)?|(?:i|we) (?:(?:look|search) for|seek)|${ASK})) ?(${HEAD}|${B}(?!(?:casas?|hogar|home|house)${E}(?! de| of))(?:${PERSON}|${PLACE})${E}${OF})`, 'u');
const NOT = re("no|nunca|tampoco|ni|not|never|don'?t|won'?t|si|cuando|manana|mas tarde|luego|despues|algun dia|tal vez|quizas?|podriamos|recuerdo|if|when|tomorrow|later|maybe|perhaps|someday|could|might|remember|yesterday|ayer|dile|debia|deberia|debio|tenia que|tuvo que|tiene que|puede|puedes|should|supposed|had to|has to|you can|(?:she|he|they) can|fui|fuimos|went");
const quoteless = s => String(s).replace(/"[^"\n]*"|“[^”\n]*”|«[^»\n]*»/gu, m => ' '.repeat(m.length));
// Folded letter by letter, so what matches can be given back with its accents and capitals.
const even = s => { const n = String(s || '').normalize('NFC').replace(/’/gu, "'").replace(/\s/gu, ' '); // "Sí" is a yes, not an "if".
  return { n, f: [...n.replace(/(?<![\p{L}])s[íÍ](?![\p{L}])/giu, 'sy')].map(c => { const x = fold(c); return x.length === c.length ? x : c.toLowerCase(); }).join('') }; };
const tidy = s => s.replace(/\s+/gu, ' ').replace(/^(?:al|a) /iu, '').trim().slice(0, 70);

function read(text, rule, open = false) {
  const { n, f } = even(text);
  let at = 0;
  for (const part of f.split(/([.!?;:\n()*]+)/u)) {
    const start = at; at += part.length;
    if (!open && NOT.test(part.replace(/^\s*(?:si|no)\s*,/u, '')) || part.includes('¿') || f[start + part.length] === '?') continue;
    const m = part.match(rule); if (!m) continue;
    // "Le digo que vuelva con el casero" sends somebody else.
    if (!open && re('(?:dice|digo|pido|ask|tell) (?:que|(?:her|him|them) to)|dile').test(part.slice(0, m.index + m[0].length))) continue;
    const lead = m[0].slice(0, -m[1].length), tail = part.slice(m.index + m[0].length).trim();
    // "Camino con mi amiga" is company, not a destination; "llévanos con el casero" is.
    if (!open && /(?:^| )(?:con|with) ?$/u.test(lead) && !/hablar|talk|speak/u.test(lead) && (!/llev|gui|vamos|regres|volv|vuelv|take|bring|lead|guide/u.test(lead) || tail && !/^(?:ya|ahora|entonces|now|then|please|por favor|juntos|juntas|y|para|a \p{L}+[aei]r(?:le|lo|la|les|los|las)?|and|to)(?![\p{L}])/u.test(tail))) continue;
    const i = start + m.index + m[0].length - m[1].length, bare = tidy(n.slice(i, i + m[1].length)), label = /(?:^| )(?:al|del) ?$/u.test(lead) && !/^(?:el|la) /iu.test(bare) ? 'el ' + bare : bare;
    if (!OWN_DOOR.test(fold(label).split(/ (?:de|del|of) /u)[0])) return label;
  }
  return null;
}
const about = label => {
  const f = fold(label), head = f.split(/ (?:de|del|of) /u)[0], place = re(PLACE).test(head), who = f.match(re(PERSON));
  const owner = place ? f.match(new RegExp(`${B}(${PERSON})${E}`, 'u')) || null : who;
  let role = null;
  if (owner) { const { n, f: g } = even(label), i = g.indexOf(owner[0]); role = i >= 0 ? n.slice(i, i + owner[0].length) : owner[0]; }
  return { label, place, role: role && role[0].toUpperCase() + role.slice(1) };
};
// The walk the DM left hanging: "el traslado hasta el arrendador sigue pendiente", "los llevo con el casero".
const HANGING = new RegExp(`${B}(?:traslado|trayecto|camino|ruta|escena|desplazamiento|guiar\\p{L}*|llev\\p{L}+|vamos|acompan\\p{L}+|visita\\p{L}*|hablar|retomar\\p{L}*|trip|walk|way|route|scene|take you|lead you|go|visit|talk|journey)${E}[^.!?]{0,70}?${B}(?:hasta|ante|donde|con|hacia|a ver a|a|to see|to|before|with)(?:l)? ?(${HEAD}|(?:${PERSON}|${PLACE})${E}${OF})`, 'u');
// "The landlord lives by the yards. If you want, I'll take you": an offer to lead, and one person or place to go to.
const OFFER = re("(?:los|las|te|os) (?:llevo|llevare|guio|acompano)|siganme|sigueme|vengan conmigo|ven conmigo|puedo llevar(?:los|las|te)|i(?:'ll| will| can) (?:take|lead|show|bring) you|follow me|come with me");
const MENTION = new RegExp(`${B}((?:${HEAD}))`, 'gu');
function offered(reply) {
  const { n, f } = even(reply); if (!OFFER.test(f)) return null;
  const hits = [...f.matchAll(MENTION)].filter(m => re('el|la|the|su|her|his|their|tu|your').test(m[1].split(' ')[0]) && !OWN_DOOR.test(m[1].split(/ (?:de|del|of) /u)[0])).map(m => about(tidy(n.slice(m.index, m.index + m[0].length))));
  const people = hits.filter(h => h.role), use = people.length ? people : hits;
  return use.length && new Set(use.map(h => h.role || h.label)).size === 1 ? use[0] : null;
}
// Two words for the same person: the landlord is the owner of the house.
const SAME = ['arrendador|arrendadora|casero|casera|dueno|duena|propietario|propietaria|landlord|landlady|owner', 'curandero|curandera|sanador|sanadora|medico|medica|doctor|healer'].map(x => new RegExp('^(?:' + x + ')$', 'u'));
export const sameRole = (a, b) => { const x = fold(a), y = fold(b); return x === y || SAME.some(k => k.test(x) && k.test(y)); };
export function pendingTrip(replies, { agreed = false } = {}) {
  for (const r of [...(replies || [])].slice(-2).reverse()) { const label = read(String(r).replace(/[«»“”"]/gu, ' '), HANGING, true); if (label && !/^(?:una?|an?|mis?|my) |(?<![\p{L}])(?:calle|esquina|street|corner|hermanas?|sisters?|familia|family)(?![\p{L}])(?! de)/iu.test(label.split(/ (?:de|del|of) /u)[0] + ' ')) return about(label); }
  if (agreed) for (const r of [...(replies || [])].slice(-2).reverse()) { const hit = offered(r); if (hit) return hit; }
  return null;
}
// { label, place, role } or null. `note`: written to the DM, where a wish to be there is the act.
// "Busquemos otra pastelería" is going to one; "visitamos a la mamá de Nell" is going to her house.
const SHOP = '(?:pasteler[ií]a|panader[ií]a|florister[ií]a|fruter[ií]a|queser[ií]a|bakery|pastry shop|florist)', KIN = '(?:mam[aá]|madre|pap[aá]|padre|padres|familia|abuel[oa]s?|herman[oa]s?|t[ií][oa]s?|prim[oa]s?)';
export const plainTrip = text => String(text || '')
  .replace(new RegExp(`(?<!\\p{L})(?:(?:vamos|vayamos|voy|salimos) a )?(?:busco|buscamos|busquemos|buscar|encontramos|encontrar) (?:a )?(?:la|una|otra|alguna) (${SHOP})(?!\\p{L})`, 'giu'), 'vamos a la $1')
  .replace(new RegExp(`(?<!\\p{L})(?:(?:let's|we|i) )?(?:go )?(?:look for|find) (?:the|an?|another) (${SHOP})(?!\\p{L})`, 'giu'), "let's go to the $1")
  .replace(new RegExp(`(?<!\\p{L})(?:(?:vamos|vayamos|voy) a )?(?:(?:visitar|visito|visitamos|visitemos|ver) a|(?:cenar|comer|almorzar|desayunar|quedarnos|hablar) (?:con|donde))(l | la | el | los | las | su | sus | mi | mis | tu | tus )(${KIN})( de \\p{Lu}\\p{L}+)?(?!\\p{L})`, 'giu'), (m, art, kin, of) => 'vamos a la casa de ' + (art === 'l ' ? 'el ' : art.trimStart()) + kin + (of || ''))
  .replace(/(?<!\p{L})(?:(?:let's|we|i) )?(?:go )?(?:visit|see) (\p{Lu}\p{L}+)'s (mother|father|parents|family|mom|mum|dad|sister|brother|grandmother|grandfather|aunt|uncle|cousin)(?!\p{L})/giu, (m, who, kin) => "let's go to " + who + "'s " + kin + "'s house");
// Asked for twice and still standing there: whatever ordinary place was named exists somewhere in town. The list above is
// only for the first time, when "vamos al grano" could still be a figure of speech.
const NOWHERE = re("cama|grano|lado|fondo|final|principio|inicio|mesa|barra|cocina|bano|puerta|ventana|suelo|cielo|infierno|carajo|diablo|mundo|guerra|combate|ataque|carga|tema|punto|tarea|trabajo|negocio|pasado|futuro|siguiente|otro|otra|norte|sur|este|oeste|mar|agua|isla|continente|bed|point|side|end|bottom|top|start|table|bar|kitchen|bathroom|door|window|floor|sky|hell|world|war|fight|job|work|past|future|next|north|south|east|west|sea|water|island");
export function namedAgain(text) {
  const { n, f } = even(plainTrip(text)); if (n.length > 200 || /[?¿]/u.test(n) || NOT.test(f)) return null;
  const m = /(?<!\p{L})(?:vamos|vayamos|vamonos|voy|ir|llevame|llevanos|let's go|go|we go|i go|take (?:me|us)|head) (?:ya |ahora |back |now )?(?:al|a la|a los|a las|a una?|hasta (?:el|la)|hacia (?:el|la)|to (?:the|an?)) ((?:\p{L}+ )?(?:de (?:la |los |las )?|of (?:the )?)?\p{L}{3,})(?=$|[.,!*"»”]| (?:con|y|para|ahora|ya|with|and|for|now)(?!\p{L}))/u.exec(f);
  if (!m || NOWHERE.test(m[1]) || OWN_DOOR.test(m[1]) || re(PERSON).test(m[1])) return null;
  const at = m.index + m[0].length - m[1].length, name = n.slice(at, at + m[1].length), art = m[0].slice(0, m[0].length - m[1].length).trim();
  const label = (/(?:to|the|an?)$/u.test(art) && /(?<!\p{L})to(?!\p{L})/u.test(art) ? 'the ' : /(?:la|una)$/u.test(art) ? 'la ' : /los$/u.test(art) ? 'los ' : /las$/u.test(art) ? 'las ' : 'el ') + name;
  return { label, place: true, role: null, said: text };
}
export function storyTrip(text, { note = false, replies = [] } = {}) {
  const src = plainTrip(text); if (!src.trim() || src.length > 500) return null;
  const plain = quoteless(src), said = plain.trim() ? read(plain, TRIP) : null;
  const label = said || read(src.replace(/[«»“”"]/gu, ' '), TRIP);
  if (label) return { ...about(label), said: src };
  const go = agreesToGo(src), onward = re("(?:quiero |queremos |ya )?(?:llegar|lleguemos|continuemos|continuar|salta(?:r|emos)? (?:el|al) (?:traslado|camino|trayecto)|llegamos ya|vamos ya|vamonos ya|sigamos|get there|keep going|skip the (?:trip|walk)|let's go)").test(fold(src));
  if ((go === 'go' || onward && src.length < 120 || note && /llev|traslad|llega|arriv|take/u.test(fold(src)) && src.length < 160) && !NOT.test(fold(src).replace(/^(?:si|no)(?![\p{L}])/u, ''))) return pendingTrip(replies, { agreed: true });
  return null;
}
// Away from there, back to the district: "volvemos a los muelles", "salgo con Nell", "la esperamos afuera". Read clause
// by clause, so a goodbye beside it changes nothing. The patio and the bed are still the house.
const INDOORS = "(?! (?:a(?: la| el|l)?|to(?: the)?|into(?: the)?) (?:cama|dormir|cocina|sala|mesa|cuarto|habitacion|patio|jardin|balcon|azotea|terraza|rincon|sentar\\p{L}*|bed|kitchen|table|room|patio|yard|garden|balcony|sleep))";
const LEAVING = re([
  "(?:salgo|salimos|salgamos|nos vamos|me voy|vamonos|nos marchamos|me marcho|partimos)" + INDOORS,
  "(?:vamos|vayamos|voy|quiero|queremos|toca|hora de|listos para) (?:a |ya )?(?:salir|irnos|irme|marcharnos|marcharme)" + INDOORS,
  "(?:volvemos|vuelvo|regreso|regresamos)(?: (?:de aqui|de alli|afuera|a la calle|a los muelles|al puerto|al distrito))?(?= *$)",
  "(?:vamos|vayamos|voy|esper(?:o|amos|emos|aremos|are)|estamos|estoy|quedamos)(?: (?!mira)\\p{L}+){0,6}? (?:afuera|fuera|a la calle)",
  "(?:cruzo|cruzamos) la puerta|(?:dejo|dejamos) la casa|(?:sacame|sacanos) de (?:aqui|la casa|esta casa)",
  "(?:i|we|let's|let us)(?:'ll| will|'re| are|'m| am)? (?:now |both |all )?(?:leave|leaving)(?= *$| (?:the (?:house|home|place)|her house|his house|their house|with|together|now|and|here))",
  "(?:i|we|let's|let us)(?:'ll| will|'re| are|'m| am)? (?:now |both |all )?(?:(?:go|going|head|heading|step|stepping|walk|walking|get|getting) (?:back )?out(?:side)?(?: of)?|(?:go|head) back(?= *$)|(?:wait|waiting)(?: [\\p{L}']+){0,4}? outside)" + INDOORS,
].join('|'));
const NOT_NOW = re("no(?! sin)|nunca|not|never|don'?t|won'?t|if|si|when|cuando|manana|tomorrow|mas tarde|later|ayer|yesterday|puedes|deberi\\p{L}+|quizas?|tal vez|maybe|perhaps|before|antes de|recuerdo|remember");
export function leavesTrip(text) {
  const src = String(text || '');
  const says = t => even(t).f.replace(/[^.!?¿;:\n()*,]*\?/gu, ' ').split(/[.!;:\n()*,]+/u).some(c => LEAVING.test(c.trim()) && !NOT_NOW.test(c.trim()));
  return says(quoteless(src)) || says(src.replace(/[«»“”"]/gu, '.'));
}
// Who of the house goes out with the player, in their own words: "esperamos a Merit afuera", "nos vamos Merit, Nell y yo".
// A name in a goodbye is not company.
export function comesAlong(text, people) {
  const f = even(String(text || '').replace(/[«»“”"*]/gu, ' ')).f.replace(/\s+/gu, ' ');
  return people.filter(n => {
    const N = B + fold(n.name.en).split(' ')[0].replace(/[^\p{L}]/gu, '') + E;
    if (new RegExp(`(?:sin|without) ${N}|${N},? (?:se queda|stays)|(?:me despido|nos despedimos) de ${N}|goodbye to ${N}`, 'u').test(f)) return false;
    return new RegExp(`(?:te|la|lo|los|las) esper\\p{L}+[^.!?;]{0,30} ${N}|wait(?:ing)? for (?:you|her|him)[^.!?;]{0,30} ${N}|(?:esper\\p{L}+(?: (?:afuera|fuera|aqui))? a|wait(?:ing)?(?: outside| here)? for|junto a|con|with|and|y)(?: [\\p{L}]+,?){0,3}? ${N}|${N}(?:,| y| and)(?: [\\p{L}]+,?){0,3}? (?:yo|i|me)${E}|${N},? (?:viene|sale|vienes|ven|sal|nos acompana|nos alcanza|comes|come|joins)${E}`, 'u').test(f);
  });
}
// "Solo Nell y yo", "just the three of us".
export const onlyUs = text => re("solo|solos|solas|only|just|nada mas").test(even(text).f);
// Whoever the player waits for, calls or goes to fetch: "esperamos hasta que salga Merit", "llamo a Merit", "Merit ya sale".
// "Espero que Merit baile" is a hope, and brings nobody.
const COMES = '(?:salga|venga|llegue|termine|aparezca|baje|regrese|vuelva|este list[oa]|nos alcance|se nos una|se una)';
export function waitsFor(text, people) {
  const parts = even(String(text || '').replace(/[«»“”"*]/gu, '.')).f.replace(/[^.!?¿;:\n()]*\?/gu, ' ').split(/[.!;:\n()]+/u).map(c => c.trim()).filter(c => c && !NOT_NOW.test(c));
  return people.filter(n => {
    const N = B + fold(n.name.en).split(' ')[0].replace(/[^\p{L}]/gu, '') + E, wait = `${B}(?:esper|aguard)\\p{L}*(?: \\p{L}+){0,4}?`;
    const r = new RegExp([
      `${B}(?:esper|aguard)\\p{L}*(?: (?:afuera|fuera|aqui|un (?:rato|poco|momento)|unos minutos))? a (?:que )?${N}`,
      `${wait} (?:hasta|a) que (?:ya )?(?:${N} (?:ya )?${COMES}|${COMES} ${N})|${B}espera(?:mos|ndo)? que (?:${N} ${COMES}|${COMES} ${N})`,
      `${B}(?:llamo|llamamos|busco|buscamos|recojo|recogemos|mando a (?:llamar|buscar)|(?:voy|vamos) a (?:buscar|recoger|llamar)) a ${N}|${B}(?:voy|vamos|vuelvo|volvemos) (?:a )?por ${N}`,
      `${N} (?:ya )?(?:sale|salio|viene|llega|llego|aparece|nos alcanza|se nos une|se une)${E}`,
      `${B}wait(?:s|ing)?(?: (?:outside|here|a (?:while|bit|moment)))? (?:for ${N}|(?:until|till) ${N})|${B}(?:call(?: for)?|fetch|pick up|go get|send for) ${N}`,
      `${N} (?:now |finally )?(?:comes(?: out)?|arrives|joins|shows up|walks out|steps out)${E}`,
    ].join('|'), 'u');
    return parts.some(c => r.test(c));
  });
}
