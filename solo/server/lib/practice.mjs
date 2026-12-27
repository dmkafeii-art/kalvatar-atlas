// Skills practised in days let go by. Ten days of practice are +1; thirty, +2. On top of attribute and training.
import { CHECKS } from '../../character.mjs';
export const PRACTICE_STEPS = [10, 30], MAX_PRACTICE = 30;
export const practiceDays = (s, skill) => s.practice && Object.hasOwn(s.practice, skill) ? s.practice[skill] : 0;
export const practiceBonus = (s, skill) => PRACTICE_STEPS.filter(n => practiceDays(s, skill) >= n).length;
export function validatePractice(s, fail) {
  if (s.practice == null) return;
  if (typeof s.practice !== 'object' || Array.isArray(s.practice) || Object.entries(s.practice).some(([k, n]) => !Object.hasOwn(CHECKS, k) || !Number.isInteger(n) || n < 1 || n > MAX_PRACTICE)) fail('practice');
}
