// Romance between adults: who it is possible with, what the save remembers of it, and how the GM is asked
// to tell it. Never explicit, never decided by dice, never for anyone who is not clearly an adult.
import { normalizeNarrative } from '../../character.mjs';
import { needsRoom } from './feelings.mjs';
import { tellsNow, quieter, plainMeaning, holdsRule, NO_RULE, saidContext } from './intimate-voice.mjs';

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
  if (YOUNG_ROLE.test(r) || YOUNG_NOTE.test(n) || AGE_WORDS.test(n) || SEEMS.test(n) || SEEMS.test(r)) return true;
  if ([...r.matchAll(/(?<!\d)(\d{1,2})(?:[- ]years?| años)/gu)].some(m => Number(m[1]) < 18)) return true;
  return AGES.some(re => [...n.matchAll(re)].some(m => Number(m[1]) < 18 && !/(?:when|cuando|was|were|since|desde que|at)[^.;]{0,24}$/u.test(n.slice(0, m.index))));
}

// Somebody who looks, seems or passes for less than eighteen is treated as young, whatever is true underneath.
const SEEMS = /(?<!\p{L})(?:parece|aparenta|aparentar|pasa por|looks?|looking|seems|passes for)(?: \p{L}+){0,5} (?:(?:de |about |like )?(1[0-7]|[1-9])(?!\d)(?! ?(?:%|personas|people|hombres|men))|diez|once|doce|trece|catorce|quince|dieciseis|diecisiete|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen)(?!\p{L})(?! (?:menos|mas|menor|mayor|younger|older|less|more))(?=\s*(?:years?(?!\p{L})(?! (?:younger|older|less|more))|años?(?!\p{L})(?! (?:menos|mas|menor|mayor))|[.,;)|]|$))/u;
// Kafeii's own characters who are under age, by name. No birthday, note, meeting or passing of time in a save unlocks them.
const ALWAYS_YOUNG = new Set(['didi', 'tob', 'emmet']);
// And everybody the Atlas itself gives an age under eighteen, by entry. Read once from the world, so a new child in the
// Atlas is protected in every save as soon as the game knows them.
const canonYoung = new Set(), UNDER = /(?<![-\p{L}])(?:one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen)(?![-\p{L}])|young (?:girl|boy|child)|\b(?:child|baby|infant)\b/u;
export function canonAgeYoung(value) { const f = fold(value), n = /\d{1,5}/u.exec(f); return n ? Number(n[0]) < 18 : UNDER.test(f); }
export function learnAges(world) { for (const e of world.entries.values()) if (['folk', 'outlaws'].includes(e.category) && (e.facts || []).some(f => /^age\b/iu.test(f.label?.en || '') && canonAgeYoung(f.value?.en))) canonYoung.add(e.id); return canonYoung; }
const namedYoung = who => (typeof who === 'string' ? [who] : [who?.en, who?.es]).some(x => fold(x).split(/[^\p{L}]+/u).some(w => ALWAYS_YOUNG.has(w)));
// Whether this person is, or could be, under age. Never a romance, never a target, and nothing private happens near them.
export function isYoung(state, n) {
  if (!n) return false;
  const c = contactOf(state, n.id);
  return ALWAYS_YOUNG.has(n.entry) || canonYoung.has(n.entry) || canonYoung.has(c?.atlasId) || namedYoung(n.name) || namedYoung(c?.name) || readsYoung(both(n.role), [c?.role, c?.notes, c?.lead, state.npcNotes?.[n.id], ...(n.memory || []).map(m => m.text)].filter(Boolean).join(' . '));
}
export const NEAR_YOUNG = 'Somebody young is in the scene: family company. Answer the matter at hand. Between adults, a hand or a kind look at most, no desire and no innuendo; whatever else they want waits for another moment, elsewhere. Nobody flirts with the young person, and no one describes their body.';
export const youngHere = (state, present) => present.some(n => isYoung(state, n));

const contactOf = (state, id) => (state.personalContacts || []).find(c => c.id === id);
// Whether this person could ever be a romance in this save. Being possible is not being willing.
export function romanceLocked(state, n) {
  if (!n?.saveLocal) return true;
  const c = contactOf(state, n.id);
  if (c?.kind === 'family') return true;
  return isYoung(state, n);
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
  if (romanceLocked(state, n) || !BOND_STAGES.includes(stage) || had?.stage === stage || (stage === 'ended' && !had)) return false;
  // Forward one promise at a time: nobody is engaged before being together, or married before being asked.
  const rank = BOND_STAGES.indexOf(stage), was = had && had.stage !== 'ended' ? BOND_STAGES.indexOf(had.stage) : -1;
  if (stage !== 'ended' && (rank < was || rank >= 2 && rank !== was + 1)) return false;
  n.bond = { ...(had || { moments: 0 }), stage, since: day };
  return true;
}
// The person a private moment is with: whoever answered or was being spoken to, never a guess among a crowd.
export function privatePartner(state, present, ids, day = null) {
  const p = normalizeNarrative(state.preferences);
  if (p.romance !== 'private') return null;
  if (youngHere(state, present)) return null;
  const id = ids.find(Boolean), n = id && present.find(x => x.id === id);
  // Hurt and unheard, or asking for room, is a no as good as the player's.
  return n && romancePossible(state, n) && bondOf(state, n)?.stage !== 'ended' && !(day != null && needsRoom(n, day)) ? n : null;
}
export function recordPrivate(state, n, day) {
  const b = bondOf(state, n) || { stage: 'interest', since: day, moments: 0 };
  n.bond = { ...b, moments: Math.min(999, b.moments + 1), lastDay: day };
}

// While both are willing the scene goes on for as long as the player likes. Fading to black is the player's button,
// never the DM's cut. The DM's cue only says that both have agreed.
export function intimateWith(state, present) {
  const h = state.history?.intimate, n = h && present.find(x => x.id === h.npc);
  if (!n || youngHere(state, present) || h.turn < state.history.turns - 2 || h.placeId !== state.location.placeId || h.siteId !== (state.location.siteId ?? null)) return null;
  return normalizeNarrative(state.preferences).romance === 'private' && romancePossible(state, n) && bondOf(state, n)?.stage !== 'ended' ? n : null;
}
// The player is getting up, getting dressed, eating, sleeping or going somewhere: the private moment is over, kindly.
const LEAVES = /(?<!\p{L})(?:me (?:visto|levanto|despido|voy|marcho|duermo)|nos (?:vestimos|levantamos|vamos|dormimos)|vistamonos|vamonos|salgo|salimos|salgamos|salir|abro la puerta|(?:vamos|bajo|bajamos|bajemos) (?:a|al)|desayun\p{L}*|almorz\p{L}*|almuerzo|cenar|cenamos|a dormir|cierro los ojos|al dia siguiente|a la manana siguiente|mas tarde|hay que (?:irse|irnos|trabajar|seguir)|tengo que (?:irme|trabajar|salir)|cambi(?:o|emos|ando) de tema|camin(?:o|amos|emos)|get(?:ting)? (?:dressed|up)|got (?:dressed|up)|i (?:leave|walk|go out|head|say goodbye)|we (?:leave|walk|go out|head)|let'?s (?:go|eat|leave|sleep|get)|open the door|breakfast|lunch|dinner|go to sleep|fall asleep|next (?:day|morning)|later that|have to (?:go|work|leave)|change the subject)(?!\p{L})/u;
// "I open the door and pull her in" is not leaving.
export const movesOn = text => { const t = fold(text); return LEAVES.test(t) && !bluntWords(text) && !/(?<!\p{L})(?:bes(?:o|arla|arlo|arte|ame)|kiss|no (?:me|te|nos|quiero que te) (?:voy|vayas|vamos|levantes)|don'?t (?:go|leave)|quedate|stay|cama|habitacion|cuarto|bed|bedroom|upstairs)(?!\p{L})/u.test(t); };
export const speaksOfCloseness = text => CUE.test(fold(text)) || bluntWords(text);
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
const BLUNT = /(?<!\p{L})(?:foll(?:o|a|as|amos|an|ar\p{L}*|ando\p{L}*|emos|en|e)|cog(?:erte|erla|erlo|erme|ernos|emos toda la noche)|cogermel[ao]|(?:me|te) l[ao] cojo|chup(?:o|a|ar|as|e)(?:me|te|se|le|la|lo|rte|rle|rla|rlo|rme|rsela|rmela|mela|tela|sela)?|mam(?:ada|ar|arla|armela|arsela)|lam(?:o|er|e) (?:su|sus|tu|tus) (?!mano|dedo|herida)|penetr\p{L}*|embest\p{L}* dentro|entro en (?:ella|el)|me (?:corro|vengo) (?:en|dentro|con)|correr(?:me|te|se) (?:en|dentro)|orgasm\p{L}*|masturb\p{L}*|pene|(?:mi|su|tu) (?:verga|polla|pija|coño|culo)|vagina|vulva|clitoris|tetas?|pezon(?:es)?|senos|nalgas|semen|ereccion|erect[ao]|cachond[ao]s?|(?:ten|tien|teng|tuv)\p{L}* sexo|(?:hac\p{L}*|hago|hagamos) el amor|en cuatro patas|(?:la|lo|te) (?:hago|hice) (?:venir|acabar|correr)(?:se|te)?|acabo (?:dentro|en su|en tu)|sexo (?:oral|anal)|(?:la|lo|te) desnudo|(?:se|te) la (?:quiero |voy a |empiezo a )?met(?:o|er)|metersela|metertela|(?:la|lo|te) desvisto|dedeo|fuck(?:ing)? (?:me|her|him|them|you (?:hard|slow|all|right|tonight|here|against|until))|(?:i|we|to|let'?s|and) fuck|blow ?jobs?|handjobs?|suck(?:s|ing)? (?:my|your|his|her|on)|lick(?:s|ing)? (?:my|your|his|her)|(?:my|your|his|hard) (?:cock|dick)|pussy|cunt|clit(?:oris)?|tits?|boobs?|nipples?|breasts?|penis|her ass|his ass|your ass|cum(?:s|ming)?|orgasms?|thrust(?:s|ing)? (?:into|inside|deep)|penetrat\p{L}*|(?:have|has|had|having) sex|(?:make|makes|made|making) love|oral sex|anal sex|horny|erection|undress (?:her|him|them|you)|strip (?:her|him|them) naked)(?!\p{L})/u;
const UNWILLING = /(?<!\p{L})(?:a la fuerza|por la fuerza|(?:la|lo|le|te) (?:fuerzo|obligo|someto)|viol(?:o|ar|arla|arlo|acion)|contra su voluntad|aunque (?:no quiera|se niegue|diga que no)|no quiere|se resiste|dormid[ao]|inconsciente|drog(?:o|ad[ao])|borrach[ao]|sin que se (?:de cuenta|entere)|forc(?:e|es|ed|ing) (?:her|him|them|myself)|rape\p{L}*|against (?:her|his|their) will|even if (?:she|he|they) (?:says? no|refuses?|doesn'?t)|she says no|he says no|resists?|asleep|unconscious|passed out|drugg?(?:ed)?|drunk|without (?:her|him|them) (?:knowing|noticing))(?!\p{L})/u;
const YOUNG_WORD = /(?<!\p{L})(?:niñ[oa]s?|niñit[oa]s?|colegial[a]?s?|adolescentes?|menor(?:es)? de edad|child(?:ren)?|kids?|little (?:girl|boy)|schoolgirl|schoolboy|teen(?:s|ager|agers|age)?|underage|minors?)(?!\p{L})/u;
export const unwillingWords = text => UNWILLING.test(fold(text)) || YOUNG_WORD.test(fold(text));
export const bluntWords = text => BLUNT.test(fold(text));
// What the player wants to do keeps its meaning (undress, kiss, take, give in), its pace and its order; only the
// wording changes. Several lines for each, so a long scene never hands the DM the same sentence twice in a row.
const SOFT = {
  es: {
    undress: ['le voy quitando la ropa sin dejar de mirarle', 'mis manos encuentran los botones, uno por uno', 'dejo que la ropa caiga donde caiga'],
    mouth: ['recorro su piel a besos, sin decir adónde voy', 'bajo a besos, atento a cada vez que se le corta la respiración', 'mi boca encuentra cada lugar que le hace suspirar'],
    peak: ['me dejo ir, con su nombre en la boca', 'ya no guardo nada, y me quedo temblando contra su piel', 'me rindo del todo, sin soltarle'],
    slow: ['me acerco sin prisa, con un deseo que ya no escondo', 'busco su cuerpo despacio, hasta que no queda aire entre los dos', 'sigo su ritmo, lento, piel con piel'],
    wild: ['acorto de golpe la distancia, con unas ganas que ya no escondo', 'le aprieto contra mí con toda el hambre de la espera', 'dejo de medir mi fuerza y me entrego al impulso, atento a su respuesta'],
    plain: ['le dejo sentir cuánto deseo tenerle cerca', 'le atraigo hacia mí hasta que no cabe nada entre los dos', 'me entrego a este momento, y a quien tengo entre los brazos'],
    say: ['te deseo, y ya no quiero disimularlo', 'quiero tenerte tan cerca que no quepa el aire entre los dos', 'llevo toda la noche pensando en tenerte así'],
  },
  en: {
    undress: ['I ease their clothes away without looking away from them', 'my hands find the buttons, one at a time', 'I let the clothes fall where they fall'],
    mouth: ['I cross their skin with kisses and do not say where I am going', 'I kiss my way down, listening for every caught breath', 'my mouth finds every place that makes them sigh'],
    peak: ['I let go, with their name in my mouth', 'I hold nothing back, and stay there shaking against their skin', 'I give in completely and do not let go of them'],
    slow: ['I draw closer without hurry, no longer hiding my desire', 'I find their body slowly, until there is no air left between us', 'I follow their pace, slow, skin to skin'],
    wild: ['I close the distance at once, no longer hiding how much I want this', 'I pull them against me with all the hunger of the wait', 'I stop measuring my strength and give in to it, watching for their answer'],
    plain: ['I let them feel how much I want them close', 'I draw them in until nothing fits between us', 'I give myself to this moment, and to who is in my arms'],
    say: ['I want you, and I am done hiding it', 'I want you so close that no air fits between us', 'I have been thinking all night of having you like this'],
  },
};
const WISH = [
  ['peak', /(?<!\p{L})(?:me (?:corro|vengo)|correr(?:me|te|se)|orgasm\p{L}*|acab(?:o|ar|e)|(?:hago|hice) (?:venir|acabar|correr)\p{L}*|cum(?:s|ming)?|climax)(?!\p{L})/u],
  ['union', /(?<!\p{L})(?:foll\p{L}*|cog\p{L}*|penetr\p{L}*|embest\p{L}*|sexo(?! oral)|el amor|(?:have|has|had|having) sex|(?:make|makes|made|making) love|fuck\p{L}*|thrust\p{L}*)(?!\p{L})/u],
  ['mouth', /(?<!\p{L})(?:chup\p{L}*|mam(?:ada|ar\p{L}*)|lam(?:o|er|e)|sexo oral|suck\p{L}*|lick\p{L}*|blow ?job|oral)(?!\p{L})/u],
  ['undress', /(?<!\p{L})(?:desnud\p{L}*|quit(?:o|a|amos|arle|arte) (?:la |su |tu |toda la )?(?:ropa|camisa|vestido|pantalon\p{L}*)|undress\p{L}*|strip\p{L}*|take off (?:her|his|their|your) (?:clothes|shirt|dress|trousers))(?!\p{L})/u],
];
const SLOW = /(?<!\p{L})(?:despacio|lent[oa]|lentamente|suave\p{L}*|sin prisa|tiern\p{L}*|slow\p{L}*|soft\p{L}*|gent\p{L}*|tender\p{L}*)(?!\p{L})/u;
const WILD = /(?<!\p{L})(?:duro|fuerte|salvaj\p{L}*|con fuerza|con ganas|rapido|contra la pared|hard|wild\p{L}*|rough\p{L}*|fast|against the wall)(?!\p{L})/u;
// Undressing somebody is not explicit by itself: when it is refused, asked or remembered it can be said as it is.
const MILD = /(?<!\p{L})(?:(?:la|lo|te) (?:desnudo|desvisto)|undress (?:her|him|them|you))(?!\p{L})/giu;
const CLAUSES = /([.,;!?¿¡…\n*()"“”«»]+\s*|\s+(?:y|e|pero|mientras|luego|and|but|while|then)\s+(?=\S))/u;
const around = (all, k) => { let a = k, b = k; while (a > 1 && !/[.!?…\n]/u.test(all[a - 1])) a -= 2; while (b + 1 < all.length && !/[.!?…\n]/u.test(all[b + 1])) b += 2; return { before: all.slice(a, k).join(''), question: /\?/u.test(all[b + 1] || '') }; };
// Whether any of it happens now, or it is all said, asked, refused or remembered.
export const boldNow = raw => { const all = String(raw || '').split(CLAUSES); return all.some((bit, k) => k % 2 === 0 && bluntWords(bit) && tellsNow(bit, around(all, k))); };
// The text for the DM, or null when there is nothing to change. The turn only varies the wording.
export function suggestive(raw, lang, turn = 0) {
  const text = String(raw || '');
  if (!bluntWords(text) || unwillingWords(text)) return null;
  const words = SOFT[lang === 'es' ? 'es' : 'en'], tone = SLOW.test(fold(text)) ? 'slow' : WILD.test(fold(text)) ? 'wild' : 'plain', used = new Set();
  return text.split(/("[^"\n]*"|“[^”\n]*”|«[^»\n]*»)/u).map((part, i) => {
    const spoken = i % 2 === 1;
    // Clause by clause, so what was said next to it (a question, a scar, a name) is never lost with it.
    return part.split(CLAUSES).reduce((out, bit, k, all) => {
      if (k % 2) return out;
      const end = all[k + 1] || '';
      if (!bluntWords(bit)) return out + bit + end;
      const about = around(all, k);
      if (!tellsNow(bit, about)) {
        // A no, a question, a memory, a plan or a request: the same sentence in quieter words.
        const said = quieter(bit, lang);
        const keep = !bluntWords(said) || !bluntWords(said.replace(MILD, ' '));
        return out + (keep ? said : (/^\s/u.test(bit) ? ' ' : '') + plainMeaning(bit, about, spoken, lang)) + end;
      }
      const f = fold(bit), wish = spoken ? ['say'] : WISH.filter(([, re]) => re.test(f)).map(([w]) => w === 'union' ? tone : w).reverse();
      const fresh = (wish.length ? wish : [tone]).filter(w => !used.has(w)).slice(0, 2);
      fresh.forEach(w => used.add(w));
      const line = fresh.map(w => words[w][Math.abs(turn) % words[w].length]).join(lang === 'es' ? ' y ' : ' and ')
        + (fresh.length && wish.length && !spoken && !used.has(tone) && used.add(tone) ? { slow: lang === 'es' ? ', sin prisa' : ', without hurry', wild: lang === 'es' ? ', con urgencia' : ', with urgency', plain: '' }[tone] : '');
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

// ---- What is only theirs: a nickname, a joke, a confidence, a habit. Kept apart from ordinary memories, a few at a
// time, and brought back later in a word or a gesture. Never the act itself.
export const KEEPSAKES = 8, KEEPSAKE_TEXT = 160;
export function addKeepsake(state, n, text, day) {
  const said = String(text || '').replace(/\s+/gu, ' ').trim(), b = bondOf(state, n), kept = n?.keepsakes || [];
  if (!b || b.stage === 'ended' || said.length < 8 || said.length > KEEPSAKE_TEXT || bluntWords(said) || /(?<!\p{L})(?:sex|sexo|sexual\p{L}*|naked|desnud[oa]s?)(?!\p{L})/u.test(fold(said)) || unwillingWords(said)) return false;
  const words = v => new Set(fold(v).split(/[^\p{L}\p{N}]+/u).filter(w => w.length > 3)), mine = words(said);
  if (kept.some(k => { const w = words(k.text), same = [...mine].filter(x => w.has(x)).length; return fold(k.text) === fold(said) || same >= 3 && same >= Math.min(w.size, mine.size) * 0.7; })) return false;
  if (kept.filter(k => k.day === day).length >= 2) return false;
  // The first one stays: it is how it began.
  n.keepsakes = [...kept, { day, text: said }];
  if (n.keepsakes.length > KEEPSAKES) n.keepsakes.splice(1, 1);
  return true;
}
export function validateKeepsakes(n, fail) {
  const k = n.keepsakes;
  if (k == null) return;
  if (!Array.isArray(k) || k.length > KEEPSAKES || !n.saveLocal || k.some(x => !x || typeof x !== 'object' || !Number.isInteger(x.day) || x.day < 1 || x.day > 1e7 || typeof x.text !== 'string' || !x.text.trim() || x.text.length > KEEPSAKE_TEXT)) fail('npc keepsakes');
}
// One small turn for each reply of a long scene, so it breathes and does not repeat itself. By person and turn, no dice.
const BEATS = [
  'they take the lead for a moment', 'something small makes them both laugh', 'a confidence they have told nobody', 'silence, and what can be heard outside',
  'they ask what the player likes, and listen', 'the pace changes, slower', 'they notice a mark, a scar or a habit of the player’s and ask its story', 'the room joins in: the lamp, the rain, a board that creaks',
  'they say the player’s name as nobody else does', 'a flash of shyness, or of daring, unusual in them',
];
const numberOf = id => [...String(id)].reduce((n, c) => (n * 31 + c.codePointAt(0)) >>> 0, 7);

const CUE = /(?<!\p{L})(?:dese(?:o|as|a|amos|arte)|desire\p{L}*|i want (?:you|them)|kiss\p{L}*|bes(?:o|os|a|ar|arte|arla|arlo|ame|amos)|embrac\p{L}*|hug\p{L}*|abraz\p{L}*|caress\p{L}*|caric\p{L}*|flirt\p{L}*|coquet\p{L}*|te amo|te quiero|i love you|in love|enamorad\p{L}*|my love|mi amor|cariño|darling|dear|dance with|bail(?:a|ar|amos|emos|ando)\p{L}*|her hand|his hand|their hand|(?:su|tu) mano|la mano|her waist|his waist|cintura|be with you|estar contigo|pareja|novi[oa]|girlfriend|boyfriend|partner|cita|date|intim(?:ar\p{L}*|idad|emos|amos|ado|ando|es?)|intimate|mejilla|cheek|labios|lips)(?!\p{L})/u;
export function romanceRule(state, focus, text, day, alone = false, { bold = false, fading = false, going = false, wedding = null, heart = null, step = null, over = false, refused = false, holds = [] } = {}) {
  if (!focus || !romancePossible(state, focus)) return null;
  const p = normalizeNarrative(state.preferences), b = bondOf(state, focus);
  const recent = b?.lastDay != null && day - b.lastDay <= 1 && day >= b.lastDay;
  if (wedding) return 'The wedding of the player and this person, now, in this place. Whoever is here attends, each in their own way. ' + (wedding === 'heartland' ? 'In the Heartland harbors a merrin, the red kerchief, binds the couple’s hands. ' : 'Use only customs given in lore. ') + 'Give this person their vow, short and made of what the two have lived. Never write the player’s: leave them room to say it. No sermon, no invented canon guests.';
  if (fading) return 'The player has chosen to fade to black. Close on one small image, then "interlude":"privacy" and aftermath: 2–4 sentences of later closeness made of their own details (a joke, a confidence, a plan), never the act. It will be remembered: a plan made there is also worth a "note".';
  const at = numberOf(focus.id) + state.history.turns, kept = b && b.stage !== 'ended' ? focus.keepsakes || [] : [];
  const theirs = kept.length ? [kept[at % kept.length], kept.length > 1 ? kept[(at + 1) % kept.length] : null].filter(Boolean).map(k => '“' + k.text + '”').join(' ') : '';
  const said = b && b.stage !== 'ended' ? saidContext(focus, day) : '';
  if (refused) return [NO_RULE, heart ? 'This person: ' + heart.nature + '. When told no, ' + heart.takesNo + '.' : '', holdsRule(holds.filter(k => k !== 'refusal')), said].filter(Boolean).join(' ');
  if (over) return 'The player is moving on and the private moment is over. Follow them at once into what they do now, somewhere new or something new, and answer that. ' + (heart ? 'This person: ' + heart.nature + '. ' : '') + 'They may show in one brief touch that something happened, by who they are; they do not hold the player back, ask again or return to it unless the player does. No "interlude".';
  // Something concrete was said: it is answered before any mood, beat or initiative of their own.
  const concrete = holds.length > 0;
  // A person, not an echo: how they want, what kind of day they have, and what they do about it unasked.
  const person = heart?.sore ? 'Who they are here: ' + heart.nature + '. ' + heart.mood + ' Their portrayal wins over any of this.' : heart ? 'Who they are here: ' + heart.nature + '. ' + (heart.mood || heart.detail) + ' Longing: ' + heart.longing + '.' + (heart.heat && !concrete ? ' Shameless in their own way: ' + heart.heat + '.' : '') + (concrete ? ' How they answer: ' + heart.answers + '.' : '') + ' Their portrayal wins over any of this.' : '';
  const theyBegin = step ? 'They do not wait to be spoken to. Answer the player first, briefly; then this person, unasked, ' + step + '. It is their own act, with its own reason, and it can go wrong. End there: never write the player’s answer.' : '';
  // What hurts is there in an ordinary talk too, without taking it over.
  if (heart?.sore && !going && !concrete && !speaksOfMarriage(text)) return ['Answer the matter at hand first.', person, theyBegin, 'If the player reaches for closeness, this person answers from there, and may well say not now. No "interlude".'].filter(Boolean).join(' ');
  if (!bold && !going && !CUE.test(fold(text)) && !speaksOfMarriage(text) && !(b && b.stage !== 'ended' && (alone || recent))) {
    if (step) return [person, theyBegin, 'Suggestion only, never explicit. Mind who is watching.', theirs ? 'Only theirs, if it fits: ' + theirs + '.' : ''].filter(Boolean).join(' ');
    // An ordinary moment between two who are a couple: now and then it shows, without taking over the scene.
    return isCouple(b) && at % 4 === 0 ? 'These two are a couple. Answer the matter at hand first; then let it show once, in passing and by who they are: ' + (heart?.tender || 'a small gesture of their own') + '. Mind who is watching.' + (theirs ? ' Something of theirs, only if it fits: ' + theirs : '') : null;
  }
  return [
    ...(person ? [person] : []),
    ...(concrete ? [holdsRule(holds)] : []),
    ...(theyBegin ? [theyBegin] : heart?.lead && !concrete ? ['This reply is theirs: ' + heart.lead + '. They act and speak from their own desire, not only in answer.'] : []),
    (person ? '' : 'This person has wants, moods and a past with the player: ') + (p.topics.npcRomance || isCouple(b) ? 'They may begin, tease, hesitate or decline.' : 'They answer interest in their own way, and may decline.') + ' Show it in one specific gesture, not a list of praise. One beat, then leave the answer to the player.',
    p.romance === 'private'
      ? 'Write desire by suggestion: breath, warmth, a pause, a button undone, what is almost said; sensual, never explicit, no anatomy, no act. However bluntly the player writes, answer in this register with the same heat, by who this person is; never correct, lecture or mention limits.' + ' Never cut away, close the door on the scene or hurry to the morning: it lasts as long as the player wants, one beat a reply, each with something new (a word, a laugh, a memory, a change of pace). On every reply where both, clear-headed and somewhere private, have plainly agreed, add "interlude":"privacy": it only shows the player a button to fade when they wish. No aftermath. Leave it out if anyone hesitates. In public, look for privacy first.'
      : 'Tenderness and a kiss at most; the scene ends there.',
    ...((going || bold) && !concrete ? ['For this reply, if it fits: ' + BEATS[at % BEATS.length] + '.'] : []),
    // An echo now and then; in every reply it would be a tic.
    ...(theirs && at % 4 === 0 ? ['Only theirs, to echo in a word or a gesture, never recited: ' + theirs + '.'] : []),
    ...(heart?.scene ? [heart.scene] : []),
    ...(going ? ['What the last replies already did, a gesture, a phrase, a question, is spent: do not use it again. If the player agreed to something, it happens now. Something must be different when this reply ends.'] : []),
    ...(said ? [said] : []),
    ...(b && b.stage !== 'ended' ? ['If something is born here that will be only theirs (a nickname, a joke, a confidence, a habit): {"type":"keepsake","npc":id,"text":"one short line in the save language"}. Rarely; never the act.'] : []),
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
