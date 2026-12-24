// What a body and a presence are like, from the numbers on the sheet: 18 is somebody people remember, 20 is nearly
// more than human. The DM is told in words, and shows it in what happens; the sheet never appears in the story.
import { effectiveAttributes, CHECKS } from '../../character.mjs';

const pick = (mod, rows) => (rows.find(([at]) => at < 0 ? mod <= at : mod >= at) || [])[1] || null;
const BODY = {
  might: [[5, 'strength close to superhuman: they lift, break and hold what takes three people'], [4, 'enormous strength: people notice the shoulders and the grip'], [3, 'very strong'], [-2, 'physically weak']],
  finesse: [[5, 'speed and balance that hardly seem human: gone before the eye follows'], [4, 'extremely quick and graceful, sure-footed as a cat'], [3, 'agile, with deft hands'], [-2, 'clumsy']],
  endurance: [[5, 'tireless, almost impossible to wear down'], [4, 'remarkably tough'], [3, 'hardy'], [-2, 'frail, soon out of breath']],
  intellect: [[5, 'a mind of genius, three steps ahead'], [4, 'brilliant: sees how things fit at a glance'], [3, 'sharp and learned'], [-2, 'slow with letters and figures']],
  insight: [[5, 'perception that borders on the uncanny'], [4, 'misses almost nothing, in people or places'], [3, 'observant'], [-2, 'often misses what is in front of them']],
  presence: [[5, 'an apparition: rooms fall silent, and nobody forgets the face or the voice'], [4, 'striking, magnetic beauty or charisma: heads turn and strangers want to be near'], [3, 'attractive and easy to like'], [-2, 'awkward or off-putting at first']],
};
export function bearing(c) {
  const a = effectiveAttributes(c), out = Object.fromEntries(Object.entries(BODY).map(([k, rows]) => [k, pick(a[k], rows)]).filter(([, v]) => v));
  return Object.keys(out).length ? out : null;
}
export const BEARING_RULE = 'bearing is who the player is in body and presence. Let it show in what happens and how people react, one touch where it matters, fitted to the written appearance; never a number, never a list. What is plainly easy for them needs no check and simply works. Reactions vary with each person: admiration is not consent, love or obedience.';

// A task far below what somebody can do is not rolled. Other people's minds are never "easy".
const MINDS = ['persuasion', 'deception', 'intimidation', 'insight', 'trade'];
export function effortless(c, check) {
  if (!check || MINDS.includes(check.skill) || check.mode === 'disadvantage' || !CHECKS[check.skill]) return null;
  const k = CHECKS[check.skill].attribute, mod = effectiveAttributes(c)[k];
  return mod >= 5 && check.dc <= 13 || mod >= 4 && check.dc <= 10 ? k : null;
}
