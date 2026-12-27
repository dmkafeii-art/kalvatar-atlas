// The first turn after a restart compiles hundreds of text patterns, about 250 ms of processor time in one request,
// far over what the Free plan allows a request. Starting up has its own allowance (one second), so a few invented
// turns are played then. No network, no database, no randomness, nothing kept: only compiled code stays.
import { epochAt } from './calendar.mjs';
import { diceRoller } from './rng.mjs';

const HERO = { name: 'Warm Up', ancestry: 'Human', pronouns: '', appearance: '', profession: 'scholar', customProfession: '', background: 'traveler', customBackground: '', bio: '', goal: '', deathMode: 'consequences', attributes: { might: 0, finesse: 1, endurance: 1, intellect: 3, insight: 2, presence: -1 } };
// Few lines on purpose: startup must stay well under its second. Most patterns serve both languages.
const LINES = {
  es: ['"No lo sé, ¿y tu familia?" *me río, le ofrezco mi brazo y salimos a caminar por el muelle*'],
  en: ['"I do not know. And your family?" *I laugh and offer her my arm*'],
};
const SAID = { es: 'Nell se ríe y mira el puerto. "Cuéntame más", dice. Lleva una capa azul y te sirve dos copas de vino por 3 Olas.', en: 'Nell laughs and looks at the harbor. "Tell me more," she says. She wears a blue cloak and pours two cups of wine for 3 Bits.' };

export async function warmUp(engine, { startId = 'goldwind', character = HERO } = {}) {
  let played = 0;
  for (const lang of ['es', 'en']) {
    try {
      let state = engine.createState({ characterInput: character, startId, language: lang, origin: {}, epoch: epochAt(new Date(Date.UTC(2026, 11, 19, 15))) });
      const near = Object.values(state.npcs)[0];
      if (near) { near.met = true; near.status = 'companion'; state.party.companions.push(near.id); state.location = { placeId: near.placeId, siteId: near.siteId }; state.history.focus = near.id; }
      const narrator = { id: 'warm-up', live: false, interpret: async () => ({ proposal: { affordance: null, intent: 'x', check: null }, usage: {} }),
        narrate: async () => ({ proposal: { narration: SAID[lang], speaker: near?.id || null, choices: [], proposals: [], summary: 'x' }, usage: {} }) };
      for (const text of LINES[lang]) {
        try {
          const action = { type: 'free', text };
          for (const local of ['isLocalAppraisal', 'isLocalClock', 'isLocalBroker', 'isLocalBanking', 'isLocalDowntime', 'isLocalMarket', 'isLocalDeal']) engine[local](state, action, []);
          state = (await engine.playTurn({ state: structuredClone(state), action, narrator, dice: diceRoller([10]) })).state; engine.playerView(state, []); played++;
        } catch { /* the next line warms the rest */ }
      }
    } catch { /* never stop the Worker from starting */ }
  }
  return played;
}
