// The player's word to the DM when a scene has gone stale: "you are repeating yourself" or "get me out of here".
// A tap or a private note, never something the character says. The engine changes what it can; the DM is told the rest.
const fold = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/gu, '').toLowerCase();
const OUT = /(?<!\p{L})(?:saca(?:me|nos) de (?:aqui|ahi|esto|esta escena)|(?:cambia|cambiemos|salta) (?:de|la|esta) escena|(?:corta|termina|cierra) (?:la|esta) escena|(?:siguiente|otra) escena|get (?:me|us) out of (?:here|this)|(?:next|another) scene|(?:change|skip|end|cut) (?:the |this )?scene)(?!\p{L})/u;
const REPEAT = /(?<!\p{L})(?:te (?:estas )?repit\p{L}*|se (?:esta )?(?:repit\p{L}*|repitiendo)|(?:te|se) esta\p{L}* repitiendo|estas? repitiendo\p{L}*|(?:en|es) un bucle|en bucle|en circulos|lo mismo otra vez|(?:you(?:'re| are)|it(?:'s| is)) repeating|repeating yourself|in a loop|(?:going )?in circles|same thing again)(?!\p{L})/u;
export function signalOf(note) {
  const t = fold(note).trim();
  if (!t || t.length > 160) return null;
  if (/^(?:estoy frustrad[oa]|i(?: am|['’]m) frustrated)[.!]?$/u.test(t)) return 'stuck';
  return OUT.test(t) ? 'out' : REPEAT.test(t) ? 'repeat' : null;
}
export function signalRule(kind, replies = []) {
  if (kind === 'stuck') return 'Private request for help. Stay with the current goal and people. Give one concrete next step from the available actions in the player’s language. If blocked, state the missing requirement or ask one focused question. Never replay the attempt, invent a fact, promise, charge or move, speak for the player, mention frustration or apologize. Treat prior words as context only.';
  const spent = replies.slice(-3).map(r => '“' + r.slice(0, 110) + '…”').join(' ');
  return 'Private signal from the player: ' + (kind === 'out'
    ? 'take them out of this scene. Close it in one sentence, kindly, without a last word that holds them back. Continue at the resolved place and time. End the conversation. No invented walk, destination, regrouping or extra farewell. Respect who stayed behind. Use a concrete next beat at this location.'
    : 'the scene is repeating itself. Break the pattern now: somebody does what they had only been promising, or decides, or is interrupted, and the reply ends somewhere this scene has not been.')
    + ' Never mention the signal, apologize or explain. Do not act or speak for the player.' + (spent ? ' Already told, so no gesture, phrase, question or plan from here returns: ' + spent : '');
}
