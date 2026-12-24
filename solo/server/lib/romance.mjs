// Romance between adults: who it is possible with, what the save remembers of it, and how the GM is asked
// to tell it. Never explicit, never decided by dice, never for anyone who is not clearly an adult.
import { normalizeNarrative } from '../../character.mjs';

export const BOND_STAGES = Object.freeze(['interest', 'together', 'engaged', 'married', 'ended']);
export const isCouple = b => ['together', 'engaged', 'married'].includes(b?.stage);
export const PRIVATE_MINUTES = 60;
// Accents go, ñ stays: "niña" must not turn into another word.
const pair = (en, es) => ({ en, es });
const fold = s => String(s || '').normalize('NFD').replace(/[\u0300-\u0302\u0304-\u036f]|(?<!n)\u0303/giu, '').normalize('NFC').toLowerCase();
const both = v => typeof v === 'string' ? v : [v?.en, v?.es].filter(Boolean).join(' | ');

// A role is a short label, so one word is enough. Notes tell a life ("we met as children"), so there only a
// present age or a plain statement counts. When in doubt about a present age, the answer is no.
const YOUNG_ROLE = /(?<!\p{L})(?:child|kid|boy|girl|teen(?:ager|aged)?|minor(?=\s*(?:[,.;|]|$))|infant|toddler|schoolboy|schoolgirl|niñ[oa]|chic[oa] joven|chiquill[oa]|muchachit[oa]|adolescente|menor de edad|bebe|colegial[a]?|crio|cria|mocos[oa])(?!\p{L})/u;
const YOUNG_NOTE = /(?<!\p{L})(?:is|es|sigue siendo|still)(?: just| only| solo| apenas| todavia| aun)?(?: an?| una?)?(?: \p{L}+)? (?:child|kid|teen(?:ager)?|minor|schoolgirl|schoolboy|niñ[oa]|adolescente|menor de edad)(?!\p{L})|(?<!\p{L})(?:underage|menor de edad|teenage)(?!\p{L})/u;
const AGES = [
  /(?<!\p{L})(?:tiene|cumplio|acaba de cumplir|edad(?: de)?:?|age:?|aged|turned|is|she's|he's|they're|es de|esta por cumplir)(?: just| only| solo| apenas| ahora)? (\d{1,2})(?!\d)(?! ?(?:%|(?:years?|años?) (?:of|de) (?!edad|age)|(?:years|años) (?:my|mayor|older|younger|menor|con|with|in|en)))(?=\s*(?:years? old(?!\p{L})|años?|[.,;)]|$))/gu,
  /(?<!\p{L}|\d)(\d{1,2})[- ]years?[- ]old(?!\p{L})/gu,
  /(?<!hace )(?<!\d)(\d{1,2}) años de edad/gu,
];
const AGE_WORDS = /(?<!\p{L})(?:tiene|cumplio|es de|edad(?: de)?:?|age:?|aged|turned|is|she's|he's|they're)(?: just| only| apenas| solo)? (?:ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|diez|once|doce|trece|catorce|quince|dieciseis|diecisiete)(?=\s*(?:years? old(?!\p{L})|años?(?! (?:de (?!edad)|mayor|menor|con|en))|[.,;)]|$))/u;
export function readsYoung(role, notes = '') {
  const r = fold(role), n = fold(notes);
  if (YOUNG_ROLE.test(r) || YOUNG_NOTE.test(n) || AGE_WORDS.test(n)) return true;
  if ([...r.matchAll(/(?<!\d)(\d{1,2})(?:[- ]years?| años)/gu)].some(m => Number(m[1]) < 18)) return true;
  return AGES.some(re => [...n.matchAll(re)].some(m => Number(m[1]) < 18 && !/(?:when|cuando|was|were|since|desde que|at)[^.;]{0,24}$/u.test(n.slice(0, m.index))));
}

const contactOf = (state, id) => (state.personalContacts || []).find(c => c.id === id);
// Whether this person could ever be a romance in this save. Being possible is not being willing.
export function romanceLocked(state, n) {
  if (!n?.saveLocal) return true;
  const c = contactOf(state, n.id);
  if (c?.kind === 'family') return true;
  return readsYoung(both(n.role), [c?.role, c?.notes, c?.lead, ...(n.memory || []).map(m => m.text)].filter(Boolean).join(' . '));
}
export function romancePossible(state, n) {
  const p = normalizeNarrative(state.preferences);
  const c = state.character || {};
  if (readsYoung('', [c.bio, c.appearance].filter(Boolean).join(' . '))) return false;
  return p.romance !== 'off' && p.adultCharacter === true && Boolean(n?.met) && n.status !== 'gone' && !romanceLocked(state, n);
}
export function bondOf(state, n) {
  if (!romancePossible(state, n)) return null;
  if (n.bond) return n.bond;
  return contactOf(state, n.id)?.kind === 'partner' ? { stage: 'together', since: null, moments: 0 } : null;
}

export function setBond(state, n, stage, day) {
  const had = bondOf(state, n);
  if (!BOND_STAGES.includes(stage) || had?.stage === stage || (stage === 'ended' && !had)) return false;
  // Forward one promise at a time: nobody is engaged before being together, or married before being asked.
  const rank = BOND_STAGES.indexOf(stage), was = had && had.stage !== 'ended' ? BOND_STAGES.indexOf(had.stage) : -1;
  if (stage !== 'ended' && (rank < was || rank >= 2 && rank !== was + 1)) return false;
  n.bond = { ...(had || { moments: 0 }), stage, since: day };
  return true;
}
// The person a private moment is with: whoever answered or was being spoken to, never a guess among a crowd.
export function privatePartner(state, present, ids) {
  const p = normalizeNarrative(state.preferences);
  if (p.romance !== 'private') return null;
  const id = ids.find(Boolean), n = id && present.find(x => x.id === id);
  return n && romancePossible(state, n) && bondOf(state, n)?.stage !== 'ended' ? n : null;
}
export function recordPrivate(state, n, day) {
  const b = bondOf(state, n) || { stage: 'interest', since: day, moments: 0 };
  n.bond = { ...b, moments: Math.min(999, b.moments + 1), lastDay: day };
}

// While both are willing the scene goes on for as long as the player likes. Fading to black is the player's button,
// never the DM's cut. The DM's cue only says that both have agreed.
export function intimateWith(state, present) {
  const h = state.history?.intimate, n = h && present.find(x => x.id === h.npc);
  if (!n || h.turn < state.history.turns - 2 || h.placeId !== state.location.placeId || h.siteId !== (state.location.siteId ?? null)) return null;
  return normalizeNarrative(state.preferences).romance === 'private' && romancePossible(state, n) && bondOf(state, n)?.stage !== 'ended' ? n : null;
}
export function setIntimate(state, n, turn, day) {
  const h = state.history.intimate, going = h?.npc === n.id && h.turn >= turn - 3;
  state.history.intimate = { npc: n.id, turn, placeId: state.location.placeId, siteId: state.location.siteId ?? null };
  // A scene that went on is remembered too, once a day, whether or not it ever fades.
  if (going && bondOf(state, n)?.lastDay !== day) recordPrivate(state, n, day);
}
export const fadeAction = n => ({ id: 'romance:fade', kind: 'activity', npc: n.id, minutes: 0, available: true, reason: null, label: pair('Fade to black', 'Fundido a negro'), outcome: { text: null, effects: [] } });
export const asksToFade = raw => /^[\s*("“«]*(?:(?:hacemos |haz |hagamos |pasamos a |usa(?:mos)? )?(?:el |un )?(?:fundido a negro|fade to black)|(?:let'?s |please )?(?:fade to black|fade out))[\s*)."”»!]*$/u.test(fold(raw));

// ---- Promises. Asked and answered in the story; the wedding is the player's to call.
const MARRY = /(?<!\p{L})(?:cas(?:o|as|ar|arme|arte|arnos|arias|arse|amos|emonos|ate|arse conmigo|ada|ado)|matrimonio|espos[oa]s?|prometid[oa]s?|boda|marry|married|marriage|husband|wife|engaged|wedding|betrothed|toda (?:la|mi|nuestra) vida|rest of (?:my|our) li(?:fe|ves))(?!\p{L})/u;
export const speaksOfMarriage = text => MARRY.test(fold(text));
export const wedAction = n => ({ id: 'bond:wed:' + n.id, kind: 'activity', npc: n.id, minutes: 180, available: true, reason: null, quiet: true, wed: true, label: pair('Hold the wedding with ' + n.name.en, 'Celebra la boda con ' + n.name.es), outcome: { text: null, effects: [] } });
export const asksToWed = raw => /^[\s*]*(?:(?:hoy |ahora |por fin )?(?:nos casamos|celebramos (?:la|nuestra) boda|empieza (?:la|nuestra) boda)|(?:today |now |at last )?(?:we (?:get married|marry|hold (?:the|our) wedding)))(?: (?:hoy|ahora|aqui|today|now|here|al fin|at last|en el muelle|en el puerto|in the harbor|on the quay))*[\s.!*]*$/u.test(fold(raw));

export function bondContext(state, n, day) {
  const b = bondOf(state, n);
  if (!b) return null;
  const ago = b.lastDay == null ? null : day - b.lastDay;
  return { stage: b.stage, ...(b.since != null ? { sinceDay: b.since } : {}), ...(ago != null && ago >= 0 ? { lastPrivateMoment: ago === 0 ? 'today' : ago === 1 ? 'yesterday' : ago + ' days ago' } : {}) };
}

// ---- Bold words. A player may write as bluntly as they like: with a present adult who could be a romance, the DM
// receives the wish in suggestive words and plays the scene from there. Only the DM's copy changes. Nothing is
// softened when it is not between willing adults: force, somebody asleep or drunk, or anyone who reads as young.
const BLUNT = /(?<!\p{L})(?:foll(?:o|a|as|amos|an|ar\p{L}*|ando\p{L}*|emos|en|e)|cog(?:erte|erla|erlo|erme|ernos|emos toda la noche)|cogermel[ao]|(?:me|te) l[ao] cojo|chup(?:o|a|ar|as|e)(?:me|te|se|le|la|lo|rte|rle|rla|rlo|rme|rsela|rmela|mela|tela|sela)?|mam(?:ada|ar|arla|armela|arsela)|lam(?:o|er|e) (?:su|sus|tu|tus) (?!mano|dedo|herida)|penetr\p{L}*|embest\p{L}* dentro|entro en (?:ella|el)|me (?:corro|vengo) (?:en|dentro|con)|correr(?:me|te|se) (?:en|dentro)|orgasm\p{L}*|masturb\p{L}*|pene|(?:mi|su|tu) (?:verga|polla|pija|coño|culo)|vagina|vulva|clitoris|tetas?|pezon(?:es)?|senos|nalgas|semen|ereccion|erect[ao]|cachond[ao]s?|(?:ten|tien|teng|tuv)\p{L}* sexo|(?:hac\p{L}*|hago|hagamos) el amor|en cuatro patas|(?:la|lo|te) (?:hago|hice) (?:venir|acabar|correr)(?:se|te)?|acabo (?:dentro|en su|en tu)|sexo (?:oral|anal)|(?:la|lo|te) desnudo|(?:se|te) la (?:quiero |voy a |empiezo a )?met(?:o|er)|metersela|metertela|(?:la|lo|te) desvisto|dedeo|fuck(?:ing)? (?:me|her|him|them|you (?:hard|slow|all|right|tonight|here|against|until))|(?:i|we|to|let'?s|and) fuck|blow ?jobs?|handjobs?|suck(?:s|ing)? (?:my|your|his|her|on)|lick(?:s|ing)? (?:my|your|his|her)|(?:my|your|his|hard) (?:cock|dick)|pussy|cunt|clit(?:oris)?|tits?|boobs?|nipples?|breasts?|penis|her ass|his ass|your ass|cum(?:s|ming)?|orgasms?|thrust(?:s|ing)? (?:into|inside|deep)|penetrat\p{L}*|have sex|having sex|make love|making love|oral sex|anal sex|horny|erection|undress (?:her|him|them|you)|strip (?:her|him|them) naked)(?!\p{L})/u;
const UNWILLING = /(?<!\p{L})(?:a la fuerza|por la fuerza|(?:la|lo|le|te) (?:fuerzo|obligo|someto)|viol(?:o|ar|arla|arlo|acion)|contra su voluntad|aunque (?:no quiera|se niegue|diga que no)|no quiere|se resiste|dormid[ao]|inconsciente|drog(?:o|ad[ao])|borrach[ao]|sin que se (?:de cuenta|entere)|forc(?:e|es|ed|ing) (?:her|him|them|myself)|rape\p{L}*|against (?:her|his|their) will|even if (?:she|he|they) (?:says? no|refuses?|doesn'?t)|she says no|he says no|resists?|asleep|unconscious|passed out|drugg?(?:ed)?|drunk|without (?:her|him|them) (?:knowing|noticing))(?!\p{L})/u;
const YOUNG_WORD = /(?<!\p{L})(?:niñ[oa]s?|niñit[oa]s?|colegial[a]?s?|adolescentes?|menor(?:es)? de edad|child(?:ren)?|kids?|little (?:girl|boy)|schoolgirl|schoolboy|teen(?:s|ager|agers|age)?|underage|minors?)(?!\p{L})/u;
export const unwillingWords = text => UNWILLING.test(fold(text)) || YOUNG_WORD.test(fold(text));
export const bluntWords = text => BLUNT.test(fold(text));
const SOFT = {
  es: { act: { slow: 'me acerco sin prisa, con un deseo que ya no escondo', wild: 'acorto de golpe la distancia, con unas ganas que ya no escondo', plain: 'le dejo sentir cuánto deseo tenerle cerca' }, say: 'te deseo, y ya no quiero disimularlo' },
  en: { act: { slow: 'I draw closer without hurry, no longer hiding my desire', wild: 'I close the distance at once, no longer hiding how much I want this', plain: 'I let them feel how much I want them close' }, say: 'I want you, and I am done hiding it' },
};
const SLOW = /(?<!\p{L})(?:despacio|lent[oa]|lentamente|suave\p{L}*|sin prisa|tiern\p{L}*|slow\p{L}*|soft\p{L}*|gent\p{L}*|tender\p{L}*)(?!\p{L})/u;
const WILD = /(?<!\p{L})(?:duro|fuerte|salvaj\p{L}*|con fuerza|con ganas|rapido|contra la pared|hard|wild\p{L}*|rough\p{L}*|fast|against the wall)(?!\p{L})/u;
// The text for the DM, or null when there is nothing to change.
export function suggestive(raw, lang) {
  const text = String(raw || '');
  if (!bluntWords(text) || unwillingWords(text)) return null;
  const words = SOFT[lang === 'es' ? 'es' : 'en'], tone = SLOW.test(fold(text)) ? 'slow' : WILD.test(fold(text)) ? 'wild' : 'plain';
  return text.split(/("[^"\n]*"|“[^”\n]*”|«[^»\n]*»)/u).map((part, i) => {
    const spoken = i % 2 === 1;
    let used = false;
    return part.split(/([.,;!?¿¡…\n*()"“”«»]+\s*)/u).reduce((out, bit, k, all) => {
      if (k % 2) return out;
      const end = all[k + 1] || '';
      if (!bluntWords(bit)) return out + bit + end;
      const line = used ? '' : spoken ? words.say : words.act[tone];
      used = true;
      return out + (/^\s/u.test(bit) && line ? ' ' : '') + line + (line ? end : end.replace(/^[.,;…]+\s*/u, ''));
    }, '');
  }).join('').replace(/[ \t]{2,}/gu, ' ').trim();
}
export const modest = text => { const kept = String(text || '').split(/(?<=[.!?…])\s+/u).filter(s => !bluntWords(s)).join(' ').trim(); return kept; };
// Whose wish it could be: the person named or in focus, or the only one here.
export function boldWith(state, present, text) {
  if (normalizeNarrative(state.preferences).romance !== 'private') return null;
  const f = fold(text), here = present.filter(n => romancePossible(state, n) && bondOf(state, n)?.stage !== 'ended');
  return here.find(n => [n.name.en, n.name.es].some(x => f.split(/[^\p{L}]+/u).includes(fold(x).split(' ')[0]))) || here.find(n => n.id === state.history.focus) || (present.length === 1 ? here[0] : null) || null;
}

const CUE = /(?<!\p{L})(?:dese(?:o|as|a|amos|arte)|desire\p{L}*|i want (?:you|them)|kiss\p{L}*|bes(?:o|os|a|ar|arte|arla|arlo|ame|amos)|embrac\p{L}*|hug\p{L}*|abraz\p{L}*|caress\p{L}*|caric\p{L}*|flirt\p{L}*|coquet\p{L}*|te amo|te quiero|i love you|in love|enamorad\p{L}*|my love|mi amor|cariño|darling|dear|dance with|bail(?:a|ar|amos|emos|ando)\p{L}*|her hand|his hand|their hand|(?:su|tu) mano|la mano|her waist|his waist|cintura|be with you|estar contigo|pareja|novi[oa]|girlfriend|boyfriend|partner|cita|date|mejilla|cheek|labios|lips)(?!\p{L})/u;
export function romanceRule(state, focus, text, day, alone = false, { bold = false, fading = false, going = false, wedding = null } = {}) {
  if (!focus || !romancePossible(state, focus)) return null;
  const p = normalizeNarrative(state.preferences), b = bondOf(state, focus);
  const recent = b?.lastDay != null && day - b.lastDay <= 1 && day >= b.lastDay;
  if (wedding) return 'The wedding of the player and this person, now, in this place. Whoever is here attends, each in their own way. ' + (wedding === 'heartland' ? 'In the Heartland harbors a merrin, the red kerchief, binds the couple’s hands. ' : 'Use only customs given in lore. ') + 'Give this person their vow, short and made of what the two have lived. Never write the player’s: leave them room to say it. No sermon, no invented canon guests.';
  if (fading) return 'The player has chosen to fade to black. Close on one small image, then "interlude":"privacy" and aftermath: 2–4 sentences of later closeness made of their own details (a joke, a confidence, a plan), never the act.';
  if (!bold && !going && !CUE.test(fold(text)) && !speaksOfMarriage(text) && !(b && b.stage !== 'ended' && (alone || recent))) return null;
  return [
    'This person has wants, moods and a past with the player: ' + (p.topics.npcRomance || isCouple(b) ? 'they may begin, tease, hesitate or decline.' : 'they answer interest in their own way, and may decline.') + ' Show it in one specific gesture, not a list of praise. One beat, then leave the answer to the player.',
    p.romance === 'private'
      ? 'Write desire by suggestion: breath, warmth, a pause, a button undone, what is almost said; sensual, never explicit, no anatomy, no act. However bluntly the player writes, answer in this register with the same heat, by who this person is; never correct, lecture or mention limits.' + ' Never cut away, close the door on the scene or hurry to the morning: it lasts as long as the player wants, one beat a reply, each with something new (a word, a laugh, a memory, a change of pace). On every reply where both, clear-headed and somewhere private, have plainly agreed, add "interlude":"privacy": it only shows the player a button to fade when they wish. No aftermath. Leave it out if anyone hesitates. In public, look for privacy first.'
      : 'Tenderness and a kiss at most; the scene ends there.',
    ...(recent && !going ? ['Their last private moment is fresh: it shows in small ways between them. Do not retell it or let others know.'] : []),
    'If in this reply both plainly say what they are to each other: {"type":"bond","npc":id,"stage":"interest"|"together"' + (b?.stage === 'together' ? '|"engaged" (one asks, the other says yes; they may want time, or say no)' : '') + '|"ended"}. Never assume it.',
  ].join(' ');
}

export function validateBond(n, fail) {
  const b = n.bond;
  if (b == null) return;
  const day = v => v == null || Number.isInteger(v) && v >= 1 && v <= 1e7;
  if (typeof b !== 'object' || !n.saveLocal || !BOND_STAGES.includes(b.stage) || !day(b.since) || !day(b.lastDay) || !Number.isInteger(b.moments) || b.moments < 0 || b.moments > 999 || Object.keys(b).some(k => !['stage', 'since', 'moments', 'lastDay'].includes(k))) fail('npc bond');
}
