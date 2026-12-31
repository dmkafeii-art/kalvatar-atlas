// "Nos encontramos con Dessa y Marlow en el salón": the player says who joins them, and they join. Before, only "me reúno
// con" was understood, so the same wish could be repeated for ever while somebody present proposed to wait.
// It reads plain statements about now. Questions, plans for later, memories, and words spoken aloud to somebody are not.
import { fold } from './continuity.mjs';
import { eveningMeeting } from './off-duty.mjs';

const esc = s => s.replace(/[.*+?^${}()|[\]\\]/gu, '\\$&'), B = '(?<!\\p{L})', E = '(?!\\p{L})';
const called = n => [...new Set(Object.values(n.name || {}).flatMap(v => [fold(v), fold(v).split(/\s+/u)[0]]))].filter(x => x.length > 2);
const LATER = /(?<!\p{L})(?:\p{L}+n['’]t|si|if|manana|tomorrow|mas tarde|later|luego|despues|esta noche|tonight|ayer|yesterday|anoche|antes|cuando|when|recuerd\p{L}*|remember\p{L}*|no|not|never|nunca|sin|without|ojala|podriamos|podria|deberiamos|could|should|might|se (?:van|va|fueron|fue|marchan|quedan|quedaron)|leave|left|stay|stayed|go(?:es)? (?:shopping|home))(?!\p{L})/u;
// Before the names: what the player does to be with them.
const TO = '(?:(?:me|nos) (?:encuentro|encontramos|encontremos|reuno|reunimos|reunamos|junto|juntamos|juntemos|uno|unimos|topo|topamos|cruzo|cruzamos|siento|sentamos) (?:con|a|al lado de|junto a)|(?:encontrarnos|encontrarme|reunirnos|reunirme|juntarnos|juntarme) con|(?:encuentro|encontramos|hallo|hallamos|saludo|saludamos|recibo|recibimos|abrazo|abrazamos|busco|buscamos|recojo|recogemos|llamo|llamamos|alcanzo|alcanzamos|espero|esperamos) a|(?:veo|vemos) (?:llegar|entrar|aparecer|venir) a|(?:voy|vamos|vayamos) (?:con|donde(?: estan?)?|a (?:encontrarnos|reunirnos|buscar|ver|encontrar|recoger) (?:con |a )?)|(?:espero|esperamos|esperar) (?:a |hasta )?que (?:lleguen|llegue|vengan|venga|vuelvan|vuelva|regresen|regrese|aparezcan|aparezca)|(?:ya )?(?:llegan?|llegaron|llego|aparecen?|aparecieron|aparecio|entran?|vienen?|vuelven?|regresan?)|(?:meet|meets|find|join|greet|hug|fetch|wait for|catch up with|sit (?:down )?with|run into|spot)(?: up)?(?: with)?|(?:go|walk|head) (?:to meet|to find|over to|to join|to)|here (?:come|comes|are|is))';
// After the names: what they do.
const THEY = '(?:ya |por fin |finalmente |now |already |finally )?(?:llegan?|llegaron|llego|entran?|entraron|entro|aparecen?|aparecieron|aparecio|vienen?|vinieron|vino|vuelven?|volvieron|volvio|regresan?|regresaron|regreso|se (?:unen?|unieron|unio|reunen?|acercan?|sientan?|sientan|juntan?|suman?)|(?:nos|me) (?:alcanzan?|esperan? (?:aqui|en)|encuentran?|saludan?)|est(?:an|a) (?:ya )?(?:aqui|con (?:nosotr[oa]s|migo|nos)|conmigo|en (?:el salon|la mesa|la posada|la sala|la taberna))|arrives?|arrived|enters?|entered|comes? (?:in|back|over)|came (?:in|back)|returns?|returned|joins?|joined|shows? up|(?:are|is) (?:now |already )?(?:here|with (?:us|me)|at the table|in the (?:common room|inn|tavern)))';
const quotes = /"[^"\n]*"|“[^”\n]*”|«[^»\n]*»/gu;
export function meets(text, people, elapsed = 0) {
  if (!people.length || eveningMeeting(text, elapsed) !== null) return [];
  const out = new Set();
  for (const c of fold(String(text || '').replace(quotes, ' . ')).replace(/[^.!?¿\n;]*\?/gu, ' ').split(/[.!;\n*()¿¡]+/u).map(s => s.trim()).filter(Boolean)) {
    if (LATER.test(c)) continue;
    const N = '(?:' + people.flatMap(called).sort((a, b) => b.length - a.length).map(esc).join('|') + ')', LIST = `${N}${E}(?:(?:,? (?:y|e|and)(?: a| con| with)? |, (?:a |con )?)${N}${E})*`;
    for (const re of [`${B}${TO} (?:a |con |with )?(${LIST})`, `${B}(${LIST}) ${THEY}${E}`]) for (const m of c.matchAll(new RegExp(re, 'gu'))) for (const n of people) if (called(n).some(x => new RegExp(B + esc(x) + E, 'u').test(m[1]))) out.add(n.id);
  }
  return people.filter(n => out.has(n.id));
}

// A bare, unambiguous meeting with several known people needs no improvisation.
// Do not consume dialogue, a destination, a second action, or a future plan.
export function standaloneMeeting(text, people) {
  const line = fold(String(text || '').trim().replace(/^\*([^*]+)\*$/u, '$1')).replace(/[.!]+$/u, '').trim();
  const m = line.match(/^(?:(?:me|nos) (?:encuentro|encontramos|reuno|reunimos|junto|juntamos) con|(?:i|we) meet(?: up)?(?: with)?) (.+)$/u);
  if (!m) return [];
  const names = m[1].split(/,? (?:y|e|and)(?: con| with)? |, /u);
  if (names.length < 2) return [];
  const group = names.map(name => people.filter(n => called(n).includes(name)));
  if (group.some(matches => matches.length !== 1)) return [];
  const unique = [...new Set(group.map(matches => matches[0]))];
  return unique.length === names.length ? unique : [];
}
