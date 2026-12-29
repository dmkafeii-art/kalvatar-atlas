import { aboutElsewhere, fold1 } from './fiction.mjs';
// What the real GM stumbled on in the first live test (26 December): a message that does several things at once, and a
// person everybody mentions who never turns up. Pure reading of the player's own words; nothing is settled here.
const fold = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const QUOTED = /"[^"]*"|“[^”]*”|«[^»]*»/gu;
// What the player does, without what they say aloud. A line with no marks at all is an action.
export const doing = text => String(text || '').replace(QUOTED, ' . ').replace(/[*_]/gu, ' ').replace(/\s+/gu, ' ').trim();
const bare = v => fold(v).replace(/[^\p{L}\p{N}]+/gu, ' ').replace(/^ ?(?:the|el|la|los|las) /u, '').trim();
const parts = v => String(v || '').split('·').map(bare).filter(x => x.length >= 5);

// "Nos vemos, Merit." *vuelvo a los Muelles del Centinela con Nell* "Nell, ¿...?": the walk is an act, whatever is said
// around it. Only towards a district offered as a way, named by its own name, and never a plan, a denial or a question.
const GO = /(?<!\p{L})(?:(?:me |nos )?(?:voy|vamos|vuelvo|volvemos|regreso|regresamos|camino|caminamos|corro|corremos|dirijo|dirigimos|marcho|marchamos|encamino|sigo|seguimos|bajo|bajamos|subo|subimos|cruzo|cruzamos|paso|pasamos)|(?:i |we )?(?:go|head|walk|return|run|hurry|stroll|cross|make my way|make our way)(?: back| over| down| up)?)(?: [\p{L}]+){0,3}? (?:a|al|hasta|hacia|para|rumbo a|to|towards|toward) ([\p{L}'’ ]+)/u;
const NOT_NOW = /(?<!\p{L})(?:no|nunca|sin|si|cuando|manana|luego|despues|mas tarde|quizas?|tal vez|podria|podriamos|quiero|quisiera|pienso|not|never|don't|if|when|tomorrow|later|maybe|could|might|want|would)(?!\p{L})/u;
// A blow, a theft or a purchase on the way belongs to whoever settles that.
const OTHER = /(?<!\p{L})(?:compr|pag(?:o|amos|ar)|vend|atac|golpe|rob|mat(?:o|ar)|buy|pay|sell|attack|hit|steal|kill|punch)/u;
export function walkOf(text, moves) {
  const act = doing(text); if (!act || act.length > 480 || OTHER.test(fold(act))) return null;
  let to = null;
  for (const c of fold(act).split(/[.!;:,\n()]+|(?<=\?)/u)) { if (/[?¿]/u.test(c)) continue; const m = GO.exec(c); if (m && !NOT_NOW.test(c.slice(0, m.index + m[0].length - m[1].length))) to = m[1]; }
  if (!to) return null;
  const want = ' ' + bare(to) + ' ', hits = moves.filter(m => m.names.some(n => parts(n).some(p => want.includes(' ' + p + ' '))));
  return hits.length === 1 ? hits[0].id : null;
}
// "Camino hasta donde están las pescaderas": people of a trade, whom the story has already placed somewhere.
const GROUP = /(?<!\p{L})(?:(?:hasta |hacia |a )?donde (?:estan|trabajan|venden|se juntan|andan|suelen estar)|(?:busco|buscamos|a buscar|encuentro|a ver|hablo con|hablar con|saludo a|voy con|me acerco a|hasta|hacia)(?: a)?|(?:to |over to )?where|(?:look for|looking for|find|to see|talk to|talk with|speak to|speak with|greet|over to|up to|to)) (?:las|los|the) (\p{L}{4,}(?:es|as|os|s|men|women|folk))(?!\p{L})/u;
const NOT_FOLK = /^(?:muelles|puertos|calles|docks|stairs|streets|escaleras|astilleros|tiendas|shops|shipyards|barcos|ships|boats|demas|others|cosas|things|banos|baths|afueras|outskirts|jardines|gardens|ruinas|ruins|establos|stables|murallas|walls|puertas|gates)$/u;
export function groupOf(text) {
  const act = doing(text); if (!act || act.length > 480 || OTHER.test(fold(act))) return null;
  for (const c of fold(act).split(/[.!;:,\n()]+|(?<=\?)/u)) {
    if (/[?¿]/u.test(c)) continue; const m = GROUP.exec(c);
    if (m && !NOT_FOLK.test(m[1]) && !NOT_NOW.test(c.slice(0, m.index + m[0].length))) return m[1];
  }
  return null;
}
const stem = w => w.replace(/(?:es|as|os|s)$/u, '').slice(0, 9);
// Where the story last put them, newest text first: the one district named beside them. Two at once settle nothing.
export function toldPlace(texts, group, moves) {
  const near = new RegExp('(?<!\\p{L})' + stem(group), 'u');
  for (const x of texts) {
    const s = String(x || '').split(/(?<=[.!?…])["”»]?\s+|\n+/u).filter(Boolean).map(p => ' ' + bare(p) + ' ');
    const at = v => moves.filter(m => m.names.some(n => parts(n).some(p => v.includes(' ' + p + ' ')))).map(m => m.id);
    for (let i = s.length - 1; i >= 0; i--) if (near.test(s[i])) for (const v of [s[i], s[i + 1] || '', s[i - 1] || '']) { const hit = [...new Set(at(v))]; if (hit.length === 1) return hit[0]; if (hit.length) return null; }
  }
  return null;
}
// "Las pescaderas" are reached: one of them answers.
export const oneOf = (group, es) => (es ? (/as$/u.test(group) ? 'una de las ' : 'uno de los ') : 'one of the ') + group;
// Whether the act also looks for somebody: "voy al Puerto Soberano y busco a Merit".
export function looksFor(text, name) {
  const f = ' ' + fold(doing(text)).replace(/[^\p{L}\p{N} ]/gu, ' ').replace(/\s+/gu, ' ') + ' ', who = fold(name), first = who.split(/\s+/u)[0];
  const m = /(?<!no )(?:busco|buscamos|buscando|a buscar|encuentro|encontrar|a ver|pregunto por|look for|looking for|find|search for|searching for|ask for|to see) (?:a )?([\p{L}' ]+)/u.exec(f);
  return Boolean(m && first.length > 1 && (' ' + m[1] + ' ').includes(' ' + first + ' '));
}
// Who is spoken to after the walk: the last person named at the opening of a spoken line, among those who are there.
export function spokenAfter(text, people) {
  const said = [...String(text || '').matchAll(QUOTED)].map(m => fold(m[0]).replace(/[^\p{L}\p{N} ]/gu, ' ').trim());
  for (const line of said.reverse()) { const head = ' ' + line.split(/\s+/u).slice(0, 5).join(' ') + ' '; const hit = people.filter(p => { const n = fold(p.name).split(/\s+/u)[0]; return n.length > 1 && head.includes(' ' + n + ' '); }); if (hit.length === 1) return hit[0].id; }
  return null;
}

// Somebody ordinary, known only by what they do, whom the player goes to, looks for or waits for.
const ROLE_ES = '(?:quien(?:es)? [\\p{L} ]{4,50}|(?:el|la|al|un|una) (?:que [\\p{L} ]{4,50}|(?:encargad|capata|jef|patron|duen|pagador|responsable|administrador|mayoral|gerente|contratist|sobrestante|intendente)[\\p{L}]*(?: (?:de|del|de la|de los|de las) [\\p{L} ]{3,40})?))';
const ROLE_EN = '(?:whoever [\\p{L} ]{4,50}|(?:the|a|an) (?:person|man|woman|one) who [\\p{L} ]{4,50}|(?:the|a|an) (?:foreman|forewoman|overseer|paymaster|boss|manager|owner|person in charge|steward|supervisor)(?: of [\\p{L} ]{3,40})?)';
const TO = [
  new RegExp('(?:hasta que|en cuanto|cuando|apenas)(?: por fin)? (?:llega|llegue|viene|venga|aparece|aparezca|vuelve|vuelva) (' + ROLE_ES + ')', 'u'),
  new RegExp('(?:espero|esperamos|esperar|busco|buscamos|buscar|hablo|hablar|hablamos|hablemos|voy|vamos|me acerco|acercarme|me presento|presentarme|pregunto|llevame|presentame)(?: [\\p{L}]+){0,3}? (?:con|a|por|ante|donde) ?(' + ROLE_ES + ')', 'u'),
  new RegExp('(?:espero|esperamos|busco|buscamos) (' + ROLE_ES + ')', 'u'),
  new RegExp('(?:until|when|as soon as) (' + ROLE_EN + ') (?:arrives|comes|shows up|turns up|gets here|appears|is back)', 'u'),
  new RegExp('(?:wait for|waiting for|look for|looking for|find|talk to|talk with|speak to|speak with|go to|go see|see|ask for|introduce myself to|take me to)(?: [\\p{L}]+){0,2}? (' + ROLE_EN + ')', 'u'),
];
const STOP = /\s(?:y|e|pero|para|hasta|mientras|and|but|to|until|while|arrives|comes|shows|turns|gets|appears|is back)\s.*$/u;
// Whoever robbed, killed or follows somebody is a question of the story, never a stranger who simply walks in.
const MYSTERY = /(?:rob|mat[oa]|asesin|atac|sig(?:ue|uio)|secuestr|envenen|traicion|culpable|esta detras|stole|kill|murder|attack|follow|kidnap|poison|betray|guilty|behind (?:it|this))/u;
export function awaitedRole(text) {
  for (const clause of fold(doing(text)).replace(/[*_]/gu, ' ').split(/[.;:!?¿¡\n,()]+/u)) {
    const c = ' ' + clause.replace(/\s+/gu, ' ').trim();
    if (/ (?:no|nunca|sin|never|don't|not) (?:voy|busco|espero|hablo|quiero|look|wait|talk|go)/u.test(c)) continue;
    for (const re of TO) { const m = re.exec(c); if (m) { const who = m[1].replace(/^al /u, 'el ').replace(STOP, '').trim(); if (who.split(' ').length > 1 && !MYSTERY.test(who)) return who.slice(0, 70); } }
  }
  return null;
}
export const FOUND = 'FOUND:';
export const awaitedRule = who => ({ who, rule: 'The player goes to, looks for or waits for this ordinary person of the place, and now they meet: that happens in this reply. Introduce them with newNpc, one nameCandidate and a fitting role, and let them speak and answer what the player proposed, by their own interest: yes, no, or terms. Do not say they are away, late, busy elsewhere or coming later, and do not send the player to somebody else.' });

// The hour told as a fact in the prose, when it is not the hour of the clock: "Son las diez y treinta y ocho" at 9:38.
const HOURS = ['doce|twelve', 'una|one', 'dos|two', 'tres|three', 'cuatro|four', 'cinco|five', 'seis|six', 'siete|seven', 'ocho|eight', 'nueve|nine', 'diez|ten', 'once|eleven'];
export function dropWrongHour(text, hour) {
  const out = String(text).split(/(\n+)/u).map(block => {
    if (!block.trim()) return block;
    // Quoted words belong to somebody; only the narrator's own sentences are read.
    const kept = block.match(/(?:«[^»]*»|“[^”]*”|"[^"]*"|[^.!?…«“"])+[.!?…]*\s*/gu) || [block];
    return kept.filter(s => {
      const m = /^\s*(?:ya |ahora )?(?:son las|es la|it is|it's) (\d{1,2}|[a-z]+)(?=[\s:.,])/u.exec(fold(s)); if (!m || /[«“"]/u.test(s) || s.length > 90) return true;
      // "Son las diez en el cuadro": the hour of a picture, a dream or a stopped clock is its own.
      const at = fold1(s).search(/\p{L}/u); if (aboutElsewhere(s, at, m[0].trim().length) || /(?<!\p{L})(?:reloj|clock|watch)(?!\p{L})/u.test(fold1(s))) return true;
      const h = /^\d/.test(m[1]) ? Number(m[1]) % 12 : HOURS.findIndex(x => x.split('|').includes(m[1])); return h < 0 || h === hour % 12;
    }).join('');
  }).join('').replace(/\n{3,}/gu, '\n\n').trim();
  return out || String(text);
}
