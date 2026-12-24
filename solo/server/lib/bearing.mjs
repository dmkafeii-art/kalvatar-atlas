// What a body and a presence are like, from the numbers on the sheet: 18 is somebody people remember, 20 is nearly
// more than human. The DM is told in words, and shows it in what happens; the sheet never appears in the story.
import { effectiveAttributes, CHECKS } from '../../character.mjs';

const pick = (mod, rows) => (rows.find(([at]) => at < 0 ? mod <= at : mod >= at) || [])[1] || null;
const BODY = {
  might: [[5, 'strength close to superhuman: lifts, breaks and holds what takes three people, and must mind their grip'], [4, 'enormous strength: heavy things move as if they weighed little'], [2, 'strong: works without strain'], [-2, 'very weak: loads defeat them, arms shake'], [-1, 'not strong: strains and needs both hands']],
  finesse: [[5, 'speed and balance that hardly seem human: gone before the eye follows, never a wasted motion'], [4, 'extremely quick and graceful: lands softly, hands always sure'], [2, 'nimble, with deft hands'], [-2, 'very clumsy: trips, drops and knocks things over'], [-1, 'clumsy: bumps edges, fumbles buttons and keys, steps on toes when dancing']],
  endurance: [[5, 'tireless, almost impossible to wear down'], [4, 'remarkably tough: shrugs off cold, drink and blows'], [2, 'hardy'], [-2, 'frail: out of breath on a staircase'], [-1, 'tires early and feels the cold']],
  intellect: [[5, 'a mind of genius, three steps ahead'], [4, 'brilliant: sees how things fit at a glance'], [2, 'sharp and well read'], [-2, 'lost among letters and figures'], [-1, 'plain-minded: long words and sums take a while']],
  insight: [[5, 'perception that borders on the uncanny'], [4, 'misses almost nothing, in people or places'], [2, 'observant'], [-2, 'walks past what is in front of them'], [-1, 'distracted: notices late, misreads a hint']],
  presence: [[5, 'an apparition: rooms fall silent, and nobody forgets the face or the voice'], [4, 'striking, magnetic beauty or charisma: heads turn and strangers want to be near'], [2, 'attractive and easy to like'], [-2, 'awkward or off-putting at first'], [-1, 'easily overlooked: gets talked over, jokes land late']],
};
export function bearing(c) {
  const a = effectiveAttributes(c), out = Object.fromEntries(Object.entries(BODY).map(([k, rows]) => [k, pick(a[k], rows)]).filter(([, v]) => v));
  return Object.keys(out).length ? out : null;
}
export const BEARING_RULE = 'bearing is how this body and mind do things. Let it colour the way the player’s own actions look (a step, a grip, a glance, a pause) and how people react, in one concrete touch when they act, varied, never the same twice running; fitted to the written appearance; never a number or a list. Strengths and weaknesses mix: a strong, clumsy person lifts the crate and knocks the lamp. It never changes the result: a success still succeeds, clumsily or gracefully, and a failure fails in their own way. Weaknesses are human, sometimes funny or endearing, never mocked. What is plainly easy for them needs no check. Admiration is not consent, love or obedience.';

// A task far below what somebody can do is not rolled. Other people's minds are never "easy".
const MINDS = ['persuasion', 'deception', 'intimidation', 'insight', 'trade'];
export function effortless(c, check) {
  if (!check || MINDS.includes(check.skill) || check.mode === 'disadvantage' || !CHECKS[check.skill]) return null;
  const k = CHECKS[check.skill].attribute, mod = effectiveAttributes(c)[k];
  return mod >= 5 && check.dc <= 13 || mod >= 4 && check.dc <= 10 ? k : null;
}
