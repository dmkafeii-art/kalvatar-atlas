// Exact success chances of the solo d20 check, computed by enumerating every die through the real rules
// (solo/rules.mjs). Prints Markdown tables. Read-only: no rule, DC or modifier is changed here.
// Usage: node solo/tools/check-odds.mjs
import { resolveCheck, MODIFIERS, DIFFICULTIES } from '../rules.mjs';

const modes = ['normal', 'advantage', 'disadvantage'];
const attributes = [...new Set(MODIFIERS)].sort((a, b) => a - b);
// Probability of success for one attribute/training/DC/mode, by enumerating all 20 or 400 rolls.
export function chance(attribute, trained, dc, mode = 'normal') {
  const faces = mode === 'normal' ? [[1], [2], [3], [4], [5], [6], [7], [8], [9], [10], [11], [12], [13], [14], [15], [16], [17], [18], [19], [20]]
    : Array.from({ length: 400 }, (_, i) => [1 + Math.floor(i / 20), 1 + (i % 20)]);
  let wins = 0;
  for (const roll of faces) { let i = 0; if (resolveCheck({ attribute, trained, dc, mode, rollD20: () => roll[i++] }).success) wins++; }
  return wins / faces.length;
}
const pct = p => Math.round(p * 100) + '%';
const rows = [];
for (const mode of modes) {
  rows.push(`\n**${mode[0].toUpperCase() + mode.slice(1)}**\n`, `| Attribute | Training | Total | ${DIFFICULTIES.map(d => 'DC ' + d).join(' | ')} |`, `| --- | --- | --- | ${DIFFICULTIES.map(() => '---').join(' | ')} |`);
  for (const trained of [false, true]) for (const a of attributes)
    rows.push(`| ${a >= 0 ? '+' + a : a} | ${trained ? '+2' : '—'} | ${(a + (trained ? 2 : 0)) >= 0 ? '+' : ''}${a + (trained ? 2 : 0)} | ${DIFFICULTIES.map(dc => pct(chance(a, trained, dc, mode))).join(' | ')} |`);
}
if (import.meta.url === `file://${process.argv[1]}`) console.log(rows.join('\n'));
