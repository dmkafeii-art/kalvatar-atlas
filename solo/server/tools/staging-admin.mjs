// Owner commands for the private staging database (solo/server/wrangler.staging.json). Each one runs a single
// fixed SQL statement through "wrangler d1 execute --remote"; arguments are validated, never pasted into a shell.
//
//   node solo/server/tools/staging-admin.mjs invite player@example.com
//   node solo/server/tools/staging-admin.mjs revoke player@example.com
//   node solo/server/tools/staging-admin.mjs invites
//   node solo/server/tools/staging-admin.mjs saves          (counts per player, no content)
//   node solo/server/tools/staging-admin.mjs usage          (narrator calls and cost this month)
//   node solo/server/tools/staging-admin.mjs ai-status
//   node solo/server/tools/staging-admin.mjs ai-off         (the kill switch; already off by default)
// Add --print to see the command without running it. There is deliberately no "ai-on".
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const config = fileURLToPath(new URL('../wrangler.staging.json', import.meta.url));
const [command, arg] = process.argv.slice(2).filter(a => !a.startsWith('--'));
const print = process.argv.includes('--print');
const EMAIL = /^[A-Za-z0-9._%+-]{1,64}@[A-Za-z0-9-]{1,63}(\.[A-Za-z0-9-]{1,63})+$/;
const quote = s => "'" + String(s).replace(/'/g, "''") + "'";
const fail = m => { console.error(m); process.exit(1); };
const email = () => { if (!EMAIL.test(arg || '') || arg.length > 254) fail('Give one email address.'); return arg.toLowerCase(); };

const SQL = {
  invite: () => `INSERT INTO solo_invites (email, invited_at) VALUES (${quote(email())}, ${quote(new Date().toISOString())}) ON CONFLICT(email) DO UPDATE SET revoked_at = NULL`,
  revoke: () => `UPDATE solo_invites SET revoked_at = ${quote(new Date().toISOString())} WHERE email = ${quote(email())}`,
  invites: () => 'SELECT email, invited_at, revoked_at FROM solo_invites ORDER BY invited_at',
  saves: () => 'SELECT u.email, COUNT(s.id) AS saves, MAX(s.updated_at) AS last_played FROM solo_saves s JOIN users u ON u.id = s.owner_id GROUP BY u.email ORDER BY last_played DESC',
  usage: () => "SELECT provider, model, COUNT(*) AS calls, SUM(input_tokens) AS input_tokens, SUM(output_tokens) AS output_tokens, SUM(cost_micro) AS cost_micro FROM solo_usage WHERE created_at >= CAST(strftime('%s', 'now', 'start of month') AS INTEGER) GROUP BY provider, model",
  'ai-status': () => "SELECT key, value FROM solo_settings WHERE key = 'ai_enabled'",
  'ai-off': () => "UPDATE solo_settings SET value = '0' WHERE key = 'ai_enabled'",
  'ai-on': () => fail('Paid narration is not authorized. Kafeii decides this after the model evaluation (MODEL-EVALUATION.md).'),
};
if (!SQL[command]) fail('Commands: ' + Object.keys(SQL).filter(k => k !== 'ai-on').join(', '));
const sql = SQL[command]();
const args = ['--yes', 'wrangler@4.92.0', 'd1', 'execute', 'SOLO_DB', '--remote', '--config', config, '--command', sql];
if (print) { console.log(['npx', ...args.map(a => (/[\s'"]/.test(a) ? JSON.stringify(a) : a))].join(' ')); process.exit(0); }
if (!existsSync(config)) fail('No staging config yet: run node solo/server/prepare-staging.mjs first.');
const run = spawnSync('npx', args, { stdio: 'inherit' });
process.exit(run.status ?? 1);
