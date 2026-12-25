// Spending and traffic controls for the solo Worker, all enforced in D1 with single-statement conditions inside
// batches (D1 runs a batch as one transaction), so two requests can never both pass the same last unit.
//
// - Rate limit: turns per user per minute (fixed windows).
// - No daily turn ceiling: monetary budgets remain authoritative even across long sessions.
// - Money: before any paid call the Worker reserves the worst-case cost of the turn against three ceilings at once
//   (global per month, user per day, user per month) and only if the kill switch solo_settings.ai_enabled is '1'.
//   In the 'unlimited' mode no ceiling is applied at all; the reservation is still written, so the ledger, the
//   settlement and the kill switch work the same. The owner switches modes from the panel (solo_settings
//   'budget.mode'), without a release; SOLO_BUDGET_MODE is only the starting value.
//   After the call the reservation settles at the measured cost. Holds that are never settled (a crashed request)
//   expire after HOLD_TTL and are charged in full, so a crash can only overstate spending, never hide it.
// All amounts are integers of micro-dollars (1 USD = 1,000,000).
export const HOLD_TTL = 10 * 60;

export const BUDGET_MODES = Object.freeze(['unlimited', 'limited']);
export const MODE_KEY = 'budget.mode', GLOBAL_KEY = 'budget.global_monthly';

export const DEFAULT_LIMITS = Object.freeze({
  budgetMode: 'limited',
  globalMonthlyMicro: 0,          // no paid traffic until the owner sets a budget
  userDailyMicro: 500_000,        // USD 0.50 per player per day
  userMonthlyMicro: 3_000_000,    // USD 3 per player per month
  userTurnsPerMinute: 8,
  savesPerUser: 10,
});

const intEnv = (v, d) => (v == null || v === '' || !Number.isFinite(Number(v)) ? d : Math.max(0, Math.floor(Number(v))));

export function limitsFrom(env = {}) {
  return {
    budgetMode: BUDGET_MODES.includes(env.SOLO_BUDGET_MODE) ? env.SOLO_BUDGET_MODE : DEFAULT_LIMITS.budgetMode,
    globalMonthlyMicro: intEnv(env.SOLO_GLOBAL_MONTHLY_MICROUSD, DEFAULT_LIMITS.globalMonthlyMicro),
    userDailyMicro: intEnv(env.SOLO_USER_DAILY_MICROUSD, DEFAULT_LIMITS.userDailyMicro),
    userMonthlyMicro: intEnv(env.SOLO_USER_MONTHLY_MICROUSD, DEFAULT_LIMITS.userMonthlyMicro),
    userTurnsPerMinute: intEnv(env.SOLO_USER_TURNS_PER_MINUTE, DEFAULT_LIMITS.userTurnsPerMinute),
    savesPerUser: intEnv(env.SOLO_SAVES_PER_USER, DEFAULT_LIMITS.savesPerUser),
  };
}

export const OWNER_LIMITS = Object.freeze({dailyMicro: 3_000_000, monthlyMicro: 10_000_000});
export const normalizeEmail = value => typeof value === 'string' && value.trim().length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim()) ? value.trim().toLowerCase() : '';
export const isOwner = (user, ownerEmail) => Boolean(normalizeEmail(ownerEmail) && normalizeEmail(user?.email) === normalizeEmail(ownerEmail));
export function createBudget({ db, limits, ownerEmail = '', now = () => Date.now() }) {
  ownerEmail = normalizeEmail(ownerEmail);
  const stmt = (sql, ...args) => db.prepare(sql).bind(...args);
  const seconds = () => Math.floor(now() / 1000);
  const day = () => new Date(now()).toISOString().slice(0, 10);
  const month = () => new Date(now()).toISOString().slice(0, 7);
  const scopes = userId => ({ global: `global:${month()}`, userDay: `user:${userId}:${day()}`, userMonth: `user:${userId}:${month()}` });

  // The owner's switches, read inside the same transaction as the reservation.
  const modeSql = `COALESCE((SELECT value FROM solo_settings WHERE key = '${MODE_KEY}' AND value IN ('unlimited', 'limited')), ?)`;
  const globalCeiling = `COALESCE((SELECT CAST(value AS INTEGER) FROM solo_settings WHERE key = '${GLOBAL_KEY}'), ?)`;
  async function policy() {
    const row = await stmt(`SELECT ${modeSql} AS mode, ${globalCeiling} AS globalMonthlyMicro`, limits.budgetMode, limits.globalMonthlyMicro).first();
    return { unlimited: row.mode === 'unlimited', globalMonthlyMicro: row.globalMonthlyMicro };
  }

  // Read budget overrides inside the reservation SQL transaction, not from the browser.
  const personalCeiling = period => `COALESCE(
    (SELECT CAST(value AS INTEGER) FROM solo_settings WHERE key = 'budget.${period}:' || (SELECT lower(email) FROM users WHERE id = ?)),
    CASE WHEN ? != '' AND (SELECT lower(email) FROM users WHERE id = ?) = ? THEN ? ELSE ? END)`;
  const ceilingArgs = (userId, period) => [userId, ownerEmail, userId, ownerEmail, period === 'daily' ? OWNER_LIMITS.dailyMicro : OWNER_LIMITS.monthlyMicro, period === 'daily' ? limits.userDailyMicro : limits.userMonthlyMicro];
  async function personalLimits(userId) {
    return await stmt(`SELECT ${personalCeiling('daily')} AS dailyMicro, ${personalCeiling('monthly')} AS monthlyMicro`, ...ceilingArgs(userId,'daily'), ...ceilingArgs(userId,'monthly')).first();
  }

  // Only the minute window can refuse admission. Retain daily counts as internal telemetry
  // (roll continuations are not separate story turns); legacy daily quota settings are ignored.
  async function admitTurn(userId,{continuation=false}={}) {
    const t = seconds(), minute = Math.floor(t / 60);
    const minuteKey = `turn-minute:${userId}:${minute}`;
    const upsert = 'INSERT INTO solo_rate (key, count, expires_at) VALUES (?, 1, ?) ON CONFLICT(key) DO UPDATE SET count = count + 1 WHERE count < ?';
    const [, minuteRes] = await db.batch([stmt('DELETE FROM solo_rate WHERE expires_at <= ?', t), stmt(upsert, minuteKey, (minute + 2) * 60, limits.userTurnsPerMinute)]);
    if (!minuteRes.meta.changes) return { ok: false, code: 'rate_limited', retryAfter: (minute + 1) * 60 - t };
    if(!continuation) await stmt('INSERT INTO solo_rate (key, count, expires_at) VALUES (?, 1, ?) ON CONFLICT(key) DO UPDATE SET count = count + 1', `turn-day:${userId}:${day()}`,t+2*86400).run();
    return { ok: true };
  }

  async function expireHolds() {
    const cutoff = seconds() - HOLD_TTL;
    const stale = (await stmt('SELECT id FROM solo_reservations WHERE status = ? AND created_at <= ? LIMIT 50', 'held', cutoff).all()).results || [];
    for (const r of stale) await settle(r.id, null, 'expired');
  }

  async function reserve({ userId, saveId, turnId, amountMicro }) {
    if (!Number.isInteger(amountMicro) || amountMicro <= 0) throw new TypeError('Invalid reservation amount');
    await expireHolds();
    const s = scopes(userId), id = crypto.randomUUID(), t = seconds();
    const headroom = '(SELECT COALESCE((SELECT held + spent FROM solo_budget WHERE scope = ?), 0)) + ? <= '
    const [, , , inserted] = await db.batch([
      stmt('INSERT INTO solo_budget (scope, held, spent) VALUES (?, 0, 0) ON CONFLICT(scope) DO NOTHING', s.global),
      stmt('INSERT INTO solo_budget (scope, held, spent) VALUES (?, 0, 0) ON CONFLICT(scope) DO NOTHING', s.userDay),
      stmt('INSERT INTO solo_budget (scope, held, spent) VALUES (?, 0, 0) ON CONFLICT(scope) DO NOTHING', s.userMonth),
      stmt(`INSERT INTO solo_reservations (id, user_id, save_id, turn_id, scopes, amount, actual, status, created_at)
            SELECT ?, ?, ?, ?, ?, ?, NULL, 'held', ?
            WHERE (SELECT value FROM solo_settings WHERE key = 'ai_enabled') = '1'
              AND (${modeSql} = 'unlimited'
                OR (${headroom}${globalCeiling} AND ${headroom}${personalCeiling('daily')} AND ${headroom}${personalCeiling('monthly')}))`,
      id, userId, saveId, turnId, JSON.stringify([s.global, s.userDay, s.userMonth]), amountMicro, t,
      limits.budgetMode, s.global, amountMicro, limits.globalMonthlyMicro, s.userDay, amountMicro, ...ceilingArgs(userId,'daily'), s.userMonth, amountMicro, ...ceilingArgs(userId,'monthly')),
      stmt(`UPDATE solo_budget SET held = held + ? WHERE scope IN (?, ?, ?)
            AND EXISTS (SELECT 1 FROM solo_reservations WHERE id = ? AND status = 'held')`, amountMicro, s.global, s.userDay, s.userMonth, id),
    ]);
    if (inserted.meta.changes) return { ok: true, id };
    const enabled = (await stmt("SELECT value FROM solo_settings WHERE key = 'ai_enabled'").first())?.value === '1';
    if (!enabled) return { ok: false, code: 'ai_disabled' };
    const g = await stmt('SELECT held + spent AS used FROM solo_budget WHERE scope = ?', s.global).first();
    if ((g?.used || 0) + amountMicro > (await policy()).globalMonthlyMicro) return { ok: false, code: 'global_budget_exhausted' };
    const caps = await personalLimits(userId);
    const daily = await stmt('SELECT held + spent AS used FROM solo_budget WHERE scope = ?', s.userDay).first();
    return { ok: false, code: 'user_budget_exhausted', period: (daily?.used || 0) + amountMicro > caps.dailyMicro ? 'daily' : 'monthly' };
  }

  // Exactly once: the budget rows move only while the reservation is still held.
  async function settle(id, actualMicro, status = 'settled') {
    const r = await stmt('SELECT amount, scopes FROM solo_reservations WHERE id = ?', id).first();
    if (!r) return false;
    const actual = actualMicro == null ? r.amount : Math.max(0, Math.ceil(actualMicro));
    const [a, b, c] = JSON.parse(r.scopes);
    const [moved] = await db.batch([
      stmt(`UPDATE solo_budget SET held = held - ?, spent = spent + ? WHERE scope IN (?, ?, ?)
            AND EXISTS (SELECT 1 FROM solo_reservations WHERE id = ? AND status = 'held')`, r.amount, actual, a, b, c, id),
      stmt("UPDATE solo_reservations SET status = ?, actual = ?, settled_at = ? WHERE id = ? AND status = 'held'", status, actual, seconds(), id),
    ]);
    return moved.meta.changes > 0;
  }

  async function recordUsage(rows) {
    if (!rows.length) return;
    await db.batch(rows.map(u => stmt(
      `INSERT INTO solo_usage (user_id, save_id, turn_id, purpose, provider, model, attempts, input_tokens, cached_input_tokens, output_tokens, cost_micro, latency_ms, estimated, outcome, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      u.userId, u.saveId, u.turnId, u.purpose || 'unknown', u.provider || 'unknown', u.model || 'unknown', u.attempts || 1,
      u.inputTokens || 0, u.cachedInputTokens || 0, u.outputTokens || 0, u.costMicro || 0, u.latencyMs || 0, u.estimated ? 1 : 0, u.outcome || 'ok', seconds(),
    )));
  }

  async function status(userId) {
    const s = scopes(userId);
    const rows = (await stmt('SELECT scope, held, spent FROM solo_budget WHERE scope IN (?, ?, ?)', s.global, s.userDay, s.userMonth).all()).results || [];
    const get = k => rows.find(r => r.scope === s[k]) || { held: 0, spent: 0 };
    const rule = await policy(), caps = rule.unlimited ? { dailyMicro: null, monthlyMicro: null } : await personalLimits(userId);
    return {
      unlimited: rule.unlimited,
      heldTodayMicro: get('userDay').held, heldMonthMicro: get('userMonth').held,
      globalRemainingMicro: rule.unlimited ? null : Math.max(0, rule.globalMonthlyMicro - get('global').held - get('global').spent),
      dayResetsAt: new Date(Date.parse(day()+'T00:00:00Z')+86400000).toISOString(),
      spentTodayMicro: get('userDay').spent, dailyMicro: caps.dailyMicro,
      spentMonthMicro: get('userMonth').spent, monthlyMicro: caps.monthlyMicro,
    };
  }

  return { admitTurn, reserve, settle, recordUsage, status, policy, expireHolds, limits };
}
