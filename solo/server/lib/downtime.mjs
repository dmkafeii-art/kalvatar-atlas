// Days let go by in one stroke: resting, or working for pay, until a number of days, the next Coinsday or the next feast.
// The server counts beds, wages and the clock, and stops early when something falls due. The panel costs no model call;
// written in the story, the GM tells the days in one turn.
import { clockAt, CYCLE_LENGTH, DAYS_IN_YEAR, MINUTES_PER_DAY, MONTH_LENGTH } from './calendar.mjs';
import { fold } from './continuity.mjs';
import { lawStop } from './crime.mjs';

export const MAX_DAYS = 36;
const OPENING = 480, MORNING = 480, COINSDAY = 8, NIGHT = 180, p = (en, es) => ({ en, es });
const ID = /^downtime:(\d{1,2}|coinsday|feast):(rest|work)$/u;
// "Jobs and Wages" in the Atlas, by the month of thirty-six days. Bed and board come with the post.
const WAGES = {
  sailor: [150, 'able seaman', 'marinero'], guard: [150, 'town watch', 'guardia'], clerk: [300, 'clerk', 'escribiente'], scholar: [300, 'scribe', 'escriba'], merchant: [300, 'clerk at a counter', 'empleado de mostrador'],
  artisan: [200, 'journeyman', 'oficial de taller'], healer: [200, 'healer’s assistant', 'ayudante de sanador'], other: [100, 'day laborer', 'jornalero'],
};
export const downtimeChoice = id => { const m = ID.exec(id || ''); if (!m) return null; const n = Number(m[1]); return n ? n <= MAX_DAYS ? { days: n, what: m[2] } : null : m[1] === '0' || m[1] === '00' ? null : { until: m[1], what: m[2] }; };
export const wageOf = s => { const [month, en, es] = WAGES[s.character?.profession] || WAGES.other; return { month, name: p(en, es) }; };

const at = (s, t) => clockAt(s.time.epoch, t), midnight = t => t - (OPENING + t) % MINUTES_PER_DAY;
const feastOn = (w, c) => c.month === null || !w.lore.calendar?.fixedFeasts ? null : w.lore.calendar.fixedFeasts.find(f => f.month === w.lore.calendar.months[c.month].name && f.day === c.day)?.feast || null;
export function nextFeast(w, s) { const now = s.time.elapsedMinutes; for (let d = 1; d <= DAYS_IN_YEAR; d++) { const t = midnight(now) + d * MINUTES_PER_DAY + MORNING + 60, name = feastOn(w, at(s, t)); if (name) return { t, days: d, name }; } return null; }
const nextCoinsday = s => { const now = s.time.elapsedMinutes; for (let d = 0; ; d++) { const t = midnight(now) + d * MINUTES_PER_DAY + 725; if (t > now + 30 && at(s, t).cycle === COINSDAY) return t; } };
export const downtimeBlocked = s => s.status !== 'active' || s.health.current < 1 ? 'state' : s.pendingCheck || s.combat ? 'busy' : lawStop(s) ? 'law' : null;

// What those days cost, bring and where they end. Pure: the same plan is shown, charged and told.
export function planDowntime(w, s, { days, until, what }) {
  const now = s.time.elapsedMinutes, here = s.location.placeId, bed = w.lodgingAt(here)?.price ?? null;
  const why = downtimeBlocked(s); if (why) return { reason: why };
  const home = (s.personalPlaces || []).some(x => x.placeId === here), room = s.lodging?.placeId === here ? s.lodging : null;
  if (bed === null && !home) return { reason: 'no_bed' };
  let t, feast = null;
  if (until === 'coinsday') t = nextCoinsday(s);
  else if (until === 'feast') { feast = nextFeast(w, s); if (!feast || feast.days > 60) return { reason: 'no_feast' }; t = feast.t; }
  else { t = now + days * MINUTES_PER_DAY; const m = (OPENING + t) % MINUTES_PER_DAY; if (m < 360) t += MORNING - m; else if (m >= 1200) t += MINUTES_PER_DAY - m + MORNING; }
  const goal = t; let stop = null;
  // A debt due inside those days is a reason to be awake for it.
  const due = (s.debts || []).filter(d => d.dueAt != null && d.dueAt > now && d.dueAt < t).sort((a, b) => a.dueAt - b.dueAt)[0];
  if (due) { t = due.dueAt; stop = { kind: 'debt', name: due.name, bits: due.bits }; }
  let cost = 0, nights = 0, paid = 0;
  for (let x = midnight(now) + NIGHT; x < t; x += MINUTES_PER_DAY) {
    if (x <= now) continue;
    const free = what === 'work' || home || room && x < room.expiresAt;
    if (!free && cost + bed > s.purse.bits) { if (!nights) return { reason: 'purse' }; t = x - 420; stop = { kind: 'purse' }; break; }
    nights++; if (!free) { cost += bed; paid++; }
  }
  if (t - now < 60) return { reason: stop?.kind === 'debt' ? 'debt' : 'purse' };
  const worked = Math.floor((t - now) / MINUTES_PER_DAY + .2), wage = wageOf(s);
  return { what, minutes: t - now, nights, days: Math.max(0, Math.round((midnight(t) - midnight(now)) / MINUTES_PER_DAY)), cost, paidNights: paid, earn: what === 'work' ? Math.floor(wage.month * worked / MONTH_LENGTH) : 0, wage, home, stop, end: at(s, t), feast: feastOn(w, at(s, t)), reached: t === goal };
}
export function applyDowntime(s, plan, limits) {
  s.purse.bits = Math.min(limits.bits, s.purse.bits - plan.cost + plan.earn);
  if (!plan.nights) return;
  s.health.current = s.health.max;
  const gone = ['exhausted', 'soaked', ...(plan.nights >= 3 ? ['bruised', 'shaken', 'seasick'] : []), ...(plan.what === 'rest' && plan.nights >= CYCLE_LENGTH ? ['wounded'] : [])];
  s.health.conditions = s.health.conditions.filter(c => !gone.includes(c));
}
const plural = (n, a, b) => n + ' ' + (n === 1 ? a : b);
export function downtimeText(plan, money) {
  const say = l => { const es = l === 'es', x = plan.stop;
    const out = [plan.days ? es ? (plan.days === 1 ? 'Pasa ' : 'Pasan ') + plural(plan.days, 'día', 'días') + (plan.what === 'work' ? ' de trabajo.' : ' de descanso.') : plural(plan.days, 'day goes', 'days go') + ' by, ' + (plan.what === 'work' ? 'working.' : 'resting.') : es ? 'Pasan unas horas.' : 'A few hours go by.'];
    if (plan.earn) out.push(es ? 'Trabajaste como ' + plan.wage.name.es + ', con cama y comida incluidas: ganaste ' + money(plan.earn, l) + '.' : 'You worked as ' + (/^[aeiou]/u.test(plan.wage.name.en) ? 'an ' : 'a ') + plan.wage.name.en + ', bed and board included: you earned ' + money(plan.earn, l) + '.');
    else if (plan.cost) out.push(es ? 'Cama por ' + plural(plan.paidNights, 'noche', 'noches') + ': ' + money(plan.cost, l) + '.' : 'A bed for ' + plural(plan.paidNights, 'night', 'nights') + ': ' + money(plan.cost, l) + '.');
    else if (plan.nights && plan.home) out.push(es ? 'Dormiste en casa, sin pagar cama.' : 'You slept at home and paid for no bed.');
    if (x?.kind === 'debt') out.push(es ? 'Paraste aquí: hoy vence lo que le debes a ' + x.name.es + ', ' + money(x.bits, l) + '.' : 'You stopped here: what you owe ' + x.name.en + ' is due today, ' + money(x.bits, l) + '.');
    if (x?.kind === 'purse') out.push(es ? 'Paraste aquí: tu bolsa no alcanza para otra noche de cama.' : 'You stopped here: your purse does not cover another night’s bed.');
    if (plan.feast) out.push(es ? 'Hoy es fiesta: ' + plan.feast.es + '.' : 'Today is a feast: ' + plan.feast.en + '.');
    return out.join(' '); };
  return p(say('en'), say('es'));
}

// The words. "Dejo pasar cinco días", "descansamos una semana", "trabajo hasta el Monedía", "(adelanta tres días)".
// Not a promise ("in three days I will"), not something told ("I waited two days"), not a question, not speech.
const N = { un: 1, una: 1, one: 1, a: 1, dos: 2, two: 2, 'un par de': 2, 'a couple of': 2, tres: 3, three: 3, unos: 3, algunos: 3, varios: 3, 'unos cuantos': 3, 'a few': 3, 'some': 3, several: 3, cuatro: 4, four: 4, cinco: 5, five: 5, seis: 6, six: 6, siete: 7, seven: 7, ocho: 8, eight: 8, nueve: 9, nine: 9, diez: 10, ten: 10, quince: 15, fifteen: 15, veinte: 20, twenty: 20, treinta: 30, thirty: 30 };
const COUNT = '(?<n>\\d{1,2}|' + Object.keys(N).sort((a, b) => b.length - a.length).join('|') + ')';
const SPAN = '(?:(?:los |las |the )?(?:proxim[oa]s |siguientes |next )?' + COUNT + ' (?:whole |full )?(?<unit>dias?|days?|semanas?|weeks?|jornadas?|cycles?|mes|meses|months?))';
const UNTIL = '(?:hasta|until|till)(?: (?:el|la|the))?(?: (?:proxim[oa]|siguiente|next))? (?<until>monedia|coinsday|fiesta|feast|festival)';
const WORK = '(?:trabaj(?:o|amos|ar|ando)|(?:i|we) work|work)', REST = '(?:descans(?:o|amos|ar)|(?:i|we) rest|rest)';
const PASS = '(?:(?:dej(?:o|amos|ar|a|emos) |deja que |let |we let |i let )?(?:pas(?:ar|an|en|o|amos|emos))|esper(?:o|amos|ar)|adelant(?:a|o|amos|ar|emos)|salt(?:a|o|amos|ar|emos)|avanz(?:a|o|amos|ar)|(?:i |we )?(?:wait|skip|fast.?forward|let|spend|pass))';
const LINE = new RegExp('(?<!\\p{L})(?:(?<work>' + WORK + ')|(?<rest>' + REST + ')|' + PASS + ')(?: (?:aqui|here|tranquil[oa]s?|a|ahead|forward|for|durante|por|como [\\p{L}]+|as an? [\\p{L}]+|en [\\p{L} ]{2,24}?|at [\\p{L} ]{2,24}?|in [\\p{L} ]{2,24}?)){0,3} (?:' + SPAN + '|' + UNTIL + ')(?!\\p{L})(?! (?:antes|atras|ago|before))', 'u');
const DOING = new RegExp('(?<!\\p{L})(?:trabaj(?:ando|o|amos)|working|(?:i|we) work)(?!\\p{L})', 'u');
const NOT = /(?<!\p{L})(?:no|nunca|sin|si|cuando|despues de|never|not|don't|if|when|after)(?: [\p{L}']+){0,2} $/u;
const TOLD = /(?<!\p{L})(?:le|les|te|me) (?:dig|pregunt|pid|cuent|propon)\p{L}*[^.;]*$|(?<!\p{L})(?:tell|ask|say|suggest|promise)s? [^.;]*$|(?<!\p{L})(?:prometo|propongo|digo|recuerdo|pienso)(?!\p{L})[^.;]*$/u;
export function readDowntime(text) {
  const f = fold(String(text || '').replace(/"[^"]*"|“[^”]*”|«[^»]*»/gu, ' . ').replace(/[*_()]/gu, ' ')).replace(/\s+/gu, ' ');
  if (/[?¿]/u.test(f)) return null;
  const m = LINE.exec(f); if (!m) return null;
  const before = f.slice(0, m.index); if (NOT.test(before) || TOLD.test(before)) return null;
  const what = m.groups.work || DOING.test(f) ? 'work' : 'rest', g = m.groups;
  if (g.until) return { until: /^(?:monedia|coinsday)$/u.test(g.until) ? 'coinsday' : 'feast', what };
  const n = (Number(g.n) || N[g.n] || 0) * (/^(?:sem|week)/u.test(g.unit) ? 7 : /^(?:jorn|cycle)/u.test(g.unit) ? CYCLE_LENGTH : /^(?:mes|month)/u.test(g.unit) ? MONTH_LENGTH : 1);
  return n >= 1 ? { days: Math.min(MAX_DAYS, n), what } : null;
}
export function downtimeView(w, s) {
  const blocked = planDowntime(w, s, { days: 1, what: 'work' }).reason || null; if (blocked) return { blocked, plans: [] };
  const feast = nextFeast(w, s), plans = [];
  for (const what of ['rest', 'work']) for (const key of [1, 2, 3, 5, 10, 20, 36, 'coinsday', 'feast']) {
    const x = planDowntime(w, s, typeof key === 'number' ? { days: key, what } : { until: key, what });
    plans.push(x.reason ? { id: `downtime:${key}:${what}`, key, what, reason: x.reason } : { id: `downtime:${key}:${what}`, key, what, days: x.days, cost: x.cost, earn: x.earn, end: x.end, stop: x.stop, home: x.home });
  }
  return { blocked: null, wage: wageOf(s), feast: feast ? { days: feast.days, name: feast.name } : null, plans };
}
