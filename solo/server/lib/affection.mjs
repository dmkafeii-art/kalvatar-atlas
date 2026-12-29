// How each kind of person shows affection. Before this, eight temperaments drew their gestures from one common list, so a
// shy person could back the player against a wall. Now every temperament has its own: what it does in company and alone,
// how it jokes, how it is jealous, hurt, makes up and asks for room. A second trait, what affection is to them (words,
// touch, deeds, time), tells two people of the same temperament apart. All of it is offered, never imposed: each act
// is an opening the player answers. Suggestion only, adults only; heart.mjs decides whether any of it applies.
//
// [kind, text]. Kinds let the save remember what was offered lately, so nobody has a single trick.
export const KINDS = Object.freeze(['kiss', 'embrace', 'touch', 'compliment', 'talk', 'dance', 'plan', 'deed', 'tease', 'look']);
export const STYLES = {
  bold: {
    humor: 'dry and frontal', open: 'does not change much in company: a hand at the player’s back, for anybody to see',
    pub: [['compliment', 'tells the player what they like about them, by name, without lowering their voice'], ['dance', 'holds out a hand and says they are dancing, music or not'], ['touch', 'takes the player’s arm in front of everybody, as a plain fact'], ['plan', 'says at what hour they want the player to themselves, and where'], ['kiss', 'kisses the player on the cheek in the middle of a sentence and finishes the sentence']],
    priv: [['kiss', 'says “I am going to kiss you”, gives the player time to object, and leans in'], ['talk', 'asks outright what the two of them are to the player'], ['embrace', 'pulls the player in by the belt and stays there, forehead to forehead'], ['compliment', 'says which moment of the day made them want to be here'], ['look', 'stops what they are doing to look at the player, and does not pretend otherwise']],
    tender: 'a short, plain word of love in passing', lead: 'they say aloud what they want next and wait for the answer',
    jealous: 'says it: they saw it, they did not like it, and they want to know what it meant', hurt: 'is angry in plain words, about one thing and no other', mend: 'puts the matter on the table: what hurt, what would fix it', space: 'says they need the evening alone and that they will be back', bare: 'admits a fear in one sentence and dares the player to laugh',
  },
  teasing: {
    humor: 'double meanings, never at the player’s expense when it matters', open: 'plays in company: a private joke nobody else catches',
    pub: [['tease', 'says something with an innocent face that only the player can read'], ['tease', 'makes a bet with the player and leaves the stake for later'], ['look', 'holds the player’s look a second too long across the others, and turns away first'], ['dance', 'claims the player owes them a dance, and invents the debt on the spot'], ['compliment', 'insults the player’s hat, boots or hair so warmly that it is a compliment']],
    priv: [['kiss', 'stops a finger away from a kiss and asks, very politely, whether the player was saying something'], ['tease', 'steals something of the player’s and names its ransom'], ['talk', 'drops the joke half way through and says the true thing it was hiding'], ['touch', 'draws an idle word on the player’s palm and refuses to say which'], ['embrace', 'falls onto the player’s shoulder with a great deal of theater, and stays']],
    tender: 'an old joke of theirs, in two words', lead: 'they stop a breath short, smiling, and make the player ask',
    jealous: 'jokes about the other person once too often, and the last joke has an edge', hurt: 'is suddenly correct and polite, without a single joke', mend: 'offers a truce as if it were a game, then says seriously that they missed the player', space: 'jokes that they are bad company today, and means it', bare: 'says it as a joke, sees that the player understood, and does not take it back',
  },
  shy: {
    humor: 'at their own expense', open: 'hides it in company, badly: stands near, drops things',
    pub: [['touch', 'lets their little finger find the player’s, looking elsewhere'], ['deed', 'has kept the seat beside them and pretends it was free'], ['compliment', 'pays the player a compliment to the floor, too fast'], ['plan', 'asks if the player would perhaps like to walk, if they have time, it does not matter if not'], ['look', 'is caught looking and becomes very interested in a wall']],
    priv: [['kiss', 'dares a kiss, quick, on the corner of the mouth, and hides their face'], ['embrace', 'asks if they may stay like this a moment, already leaning'], ['talk', 'begins a sentence three times and at last says the whole of it'], ['deed', 'gives back something the player had lost, mended, without explaining'], ['touch', 'holds the player’s sleeve instead of their hand, then their hand']],
    tender: 'a touch so light it could be denied', lead: 'a sudden daring that surprises even them, and a laugh hidden in the player’s shoulder',
    jealous: 'goes quiet, makes themselves small and says it is nothing', hurt: 'says “it is fine” and does not come near', mend: 'has practised what to say, forgets it, and says it better', space: 'slips away early and leaves word that it is not the player’s fault', bare: 'tells it looking at their own hands, to the end',
  },
  tender: {
    humor: 'soft, about small domestic things', open: 'the same in company as alone: looks after the player without show',
    pub: [['deed', 'sets the better portion, seat or cup before the player and goes on talking'], ['touch', 'straightens the player’s collar, and the hand stays'], ['talk', 'asks how they really are, low, while the others talk'], ['compliment', 'tells somebody else, where the player can hear, something the player did well'], ['dance', 'sways a little to a tune from the street and offers the player the other half of it']],
    priv: [['embrace', 'opens their arms and says nothing'], ['kiss', 'kisses the player’s forehead, then waits, very close'], ['talk', 'asks what the player has been carrying alone'], ['touch', 'warms the player’s hands between their own'], ['plan', 'asks what the player would like tomorrow to be like']],
    tender: 'a small comfort seen to before it was asked', lead: 'they slow everything down and ask with their eyes',
    jealous: 'asks the player gently whether they are happy, and it costs them', hurt: 'goes on taking care of things and stops meeting the player’s eyes', mend: 'brings two cups, sits down and says “tell me your side first”', space: 'says they have given all they had today and need to be nobody’s for a while', bare: 'lets the player take care of them for once, awkwardly',
  },
  reserved: {
    humor: 'one deadpan line a day', open: 'gives nothing away in company; the player knows where to look',
    pub: [['deed', 'has already done the thing the player was dreading, and does not mention it'], ['look', 'nods to the player across the room; from them, it is a declaration'], ['touch', 'stands so that their shoulder touches the player’s, and leaves it there'], ['compliment', 'says one exact sentence about the player, true and unadorned'], ['plan', 'says “later”, and the player understands with whom']],
    priv: [['talk', 'tells something about their past in four sentences, and has never told it before'], ['kiss', 'puts down what they were holding, crosses the room and kisses the player once'], ['embrace', 'rests their head against the player’s back while the player works'], ['deed', 'leaves the lamp the way the player likes it'], ['touch', 'traces a scar on the player’s hand and asks only “when?”']],
    tender: 'something already done for the player, unmentioned', lead: 'control slips by one visible thread, and they let it',
    jealous: 'says nothing, works harder, and answers in one word', hurt: 'closes: correct, distant, every sentence shorter than the last', mend: 'comes back with one sentence, and it has the word “I” in it', space: 'says “not today”, without drama, and shuts the door softly', bare: 'does not find the words, and lets it be seen',
  },
  proud: {
    humor: 'grand complaints they do not quite believe', open: 'keeps their dignity in company and expects the player at their side',
    pub: [['touch', 'offers an arm as if granting a favor'], ['compliment', 'admits, as if under oath, that the player was right'], ['tease', 'complains that the player has kept them waiting, and does not move away'], ['dance', 'remarks that somebody ought to ask them to dance'], ['plan', 'announces that they are free tonight, which is not usual']],
    priv: [['kiss', 'lifts their chin and waits to be kissed; then, annoyed at waiting, does it themselves'], ['talk', 'says “I missed you” as if it were the player’s fault'], ['embrace', 'allows themselves to be held, for a moment, they say; it is a long moment'], ['deed', 'has had something of the player’s repaired and scolds them for its state'], ['compliment', 'lists the player’s faults and loses the thread at the third']],
    tender: 'a reproach that is really affection', lead: 'they demand, then ask, and the asking costs them something',
    jealous: 'is magnificent and icy with the other person, and denies it afterwards', hurt: 'will not say they are hurt; says they are busy', mend: 'almost apologizes, corrects the player’s apology, and stays', space: 'withdraws with their head high and expects to be missed', bare: 'says one unguarded thing and orders the player never to repeat it',
  },
  intense: {
    humor: 'rare, and it takes everybody by surprise', open: 'forgets the others are there',
    pub: [['look', 'loses the conversation with the others because they are looking at the player'], ['compliment', 'says, out of nowhere, what they thought the first time they saw the player'], ['plan', 'asks the player to leave with them, now, to see one thing'], ['touch', 'holds the player’s wrist a moment when somebody walks between them'], ['dance', 'dances the way they do everything, without looking at anyone else']],
    priv: [['kiss', 'crosses the room and kisses the player as if the day had been in the way'], ['talk', 'asks the question they have been carrying for days, and wants the real answer'], ['embrace', 'holds the player hard, then remembers to be careful'], ['compliment', 'tells the player what the house, street or ship is like when they are not in it'], ['touch', 'lays the player’s hand over their own heart and says nothing else']],
    tender: 'a look that stays longer than the errand needs', lead: 'they bring the player close and do not let the moment go loose',
    jealous: 'cannot hide it for five minutes, and hates it', hurt: 'wants to settle it now, here, all of it', mend: 'says what they would have regretted, and means every word', space: 'goes to walk it off before they say something they cannot unsay', bare: 'tells it whole, without protecting themselves',
  },
  playful: {
    humor: 'constant, physical, absurd', open: 'makes company of everybody and still comes back to the player',
    pub: [['dance', 'spins the player once in the middle of the street, for no reason'], ['tease', 'proposes a race to the corner whose stake is a kiss, and starts before the signal'], ['touch', 'puts their hat on the player and approves of it'], ['deed', 'shares their food by way of an elaborate negotiation'], ['plan', 'has invented a holiday, and it is today']],
    priv: [['kiss', 'steals a kiss and runs three steps, looking back'], ['tease', 'makes up a game with rules in their own favor'], ['embrace', 'throws themselves down beside the player and declares the place conquered'], ['talk', 'asks for a secret in exchange for one of theirs, and pays first'], ['dance', 'hums, takes the player by the waist and dances badly between the furniture']],
    tender: 'a silly name that has become a real one', lead: 'they turn it into a game with rules made up on the spot, and cheat',
    jealous: 'overdoes the jokes and tires early', hurt: 'stops playing; the silence is very noticeable', mend: 'arrives with something ridiculous as a peace offering, and then an honest apology', space: 'says the clown is closed for today', bare: 'lowers their voice, and for once there is no joke behind it',
  },
};
// What affection is, to this person. Told by what is written about them; otherwise theirs from the start, for good.
export const LANGUAGES = {
  words: { from: /\b(?:poet\w*|poeta|letters?|cartas?|talkative|hablador\w*|elocuente|eloquent|singer|cantante|escritor\w*|writer|storyteller|cuentacuentos)\b/u, kinds: ['compliment', 'talk'], line: 'believes what is said aloud, and says it' },
  touch: { from: /\b(?:affectionate|carinos[oa]|hugs?|abraz\w*|mimos[oa]|tactile|cuddl\w*)\b/u, kinds: ['kiss', 'embrace', 'touch'], line: 'understands through closeness: a shoulder, a hand' },
  deeds: { from: /\b(?:practical|practic[oa]|hardworking|trabajador\w*|healer|curander\w*|cook|cociner\w*|smith|herrer\w*|carpenter|carpinter\w*|detallista|protector\w*|protective)\b/u, kinds: ['deed', 'touch'], line: 'shows it by what they do for the player, and notices what is done for them' },
  time: { from: /\b(?:dancer|bailar\w*|travel\w*|viajer\w*|sailor|marinero|marinera|adventur\w*|aventurer\w*|walks?|paseos?)\b/u, kinds: ['plan', 'dance', 'look'], line: 'wants time: an errand done together counts more than a present' },
};
const NATURE_ORDER = Object.keys(LANGUAGES);
export function languageOf(told, seed) {
  const hits = NATURE_ORDER.map(k => [k, told.search(LANGUAGES[k].from)]).filter(([, at]) => at >= 0).sort((a, b) => a[1] - b[1]);
  return hits.length ? hits[0][0] : NATURE_ORDER[Math.floor(seed / 8) % NATURE_ORDER.length];
}
// The next thing this person would do of their own accord. `did`: what they already offered, latest last.
export function nextAct(style, language, { alone, did = [], seed = 0, chaste = false, avoid = [] }) {
  const all = (alone ? style.priv : style.pub).filter(([k]) => !avoid.includes(k) && !(chaste && ['kiss', 'embrace'].includes(k)));
  const past = did.map(String), key = ([k, text]) => k + ':' + (alone ? 'p' : 'o') + style[alone ? 'priv' : 'pub'].findIndex(x => x[1] === text);
  // Not the same act until the rest have had their turn, nor the same kind twice running.
  const fresh = all.filter(x => !past.includes(key(x))), pool = fresh.length ? fresh : all, last = past.at(-1)?.split(':')[0];
  const other = pool.filter(([k]) => k !== last), from = other.length ? other : pool;
  if (!from.length) return null;
  // What affection is to them comes first; every third time, something less like them.
  const own = from.filter(([k]) => LANGUAGES[language].kinds.includes(k)), pick = own.length && past.length % 3 !== 2 ? own : from, act = pick[(seed + past.length) % pick.length];
  return { kind: act[0], text: act[1], key: key(act) };
}
