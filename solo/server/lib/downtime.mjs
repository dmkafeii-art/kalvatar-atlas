// Days let go by in one stroke: resting, or working for pay, until a number of days, the next Coinsday or the next feast.
// The server counts beds, wages and the clock, and stops early when something falls due. The panel costs no model call;
// written in the story, the GM tells the days in one turn.
import { clockAt, CYCLE_LENGTH, DAYS_IN_YEAR, MINUTES_PER_DAY, MONTH_LENGTH } from './calendar.mjs';
import { fold } from './continuity.mjs';
import { lawStop, addName } from './crime.mjs';
import { CHECKS } from '../../character.mjs';
import { drawEvents, eventCount } from './downtime-events.mjs';
import { practiceBonus, practiceDays, PRACTICE_STEPS, MAX_PRACTICE } from './practice.mjs';
import { refExists } from './state.mjs';
import { shareDays } from './social-continuity.mjs';

export const MAX_DAYS = 36;
const OPENING = 480, MORNING = 480, COINSDAY = 8, NIGHT = 180, p = (en, es) => ({ en, es });
const ID = /^downtime:(\d{1,2}|coinsday|feast):(rest|work|rumors|revel|train:[a-z]{3,16}|with:[a-z0-9:_-]{1,120})$/iu;
export const DOWNTIME_DICE = 12;
// On top of the bed, a night: a drink for whoever is talking, or everybody's drinks.
const EXTRA = { rumors: 1, revel: 4 }, RUMOR_EVERY = 2, RUMOR_MAX = 4;
export const activity = what => { const i = what.indexOf(':'); return i < 0 ? { kind: what, target: null } : { kind: what.slice(0, i), target: what.slice(i + 1) }; };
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
export function planDowntime(w, s, { days, until, what, people = [] }) {
  const { kind, target } = activity(what), extra = EXTRA[kind] || 0;
  const now = s.time.elapsedMinutes, here = s.location.placeId, bed = w.lodgingAt(here)?.price ?? null;
  const why = downtimeBlocked(s); if (why) return { reason: why };
  const home = (s.personalPlaces || []).some(x => x.placeId === here), room = s.lodging?.placeId === here ? s.lodging : null;
  if (bed === null && !home) return { reason: 'no_bed' };
  if (kind === 'train' && !Object.hasOwn(CHECKS, target)) return { reason: 'state' };
  if (kind === 'train' && practiceDays(s, target) >= MAX_PRACTICE) return { reason: 'mastered' };
  const who = kind === 'with' ? people.find(n => n.id === target) : null; if (kind === 'with' && !who) return { reason: 'nobody' };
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
    const free = kind === 'work' || home || room && x < room.expiresAt, night = (free ? 0 : bed) + extra;
    if (cost + night > s.purse.bits) { if (!nights) return { reason: 'purse' }; t = x - 420; stop = { kind: 'purse' }; break; }
    nights++; cost += night; if (!free) paid++;
  }
  if (t - now < 60) return { reason: stop?.kind === 'debt' ? 'debt' : 'purse' };
  const worked = Math.floor((t - now) / MINUTES_PER_DAY + .2), wage = wageOf(s);
  return { what, kind, target, who: who ? { id: who.id, name: who.name } : null, extra: extra * nights, worked, minutes: t - now, nights, days: Math.max(0, Math.round((midnight(t) - midnight(now)) / MINUTES_PER_DAY)), cost, paidNights: paid, earn: kind === 'work' ? Math.floor(wage.month * worked / MONTH_LENGTH) : 0, wage, home, stop, end: at(s, t), feast: feastOn(w, at(s, t)), reached: t === goal };
}
// What came of those days, on server dice. Added to the plan once, before it is told or applied.
export function drawDays(w, s, plan, { companions = [], chance = [] } = {}) {
  if (plan.reason) return plan;
  const days = plan.worked, out = { ...plan, events: drawEvents({ what: plan.kind, days, companions, recent: s.daysTold || [], chance, bits: s.purse.bits - plan.cost + plan.earn }), rumors: [], practice: null, companions: companions.map(n => n.id) };
  if (plan.kind === 'rumors') {
    const here = s.location.placeId, region = w.regionOf(here), known = new Set(s.discovered.map(d => d.ref)), fresh = w.lore.rumors.filter(r => r.status === 'rumor' && refExists(w, r.ref) && !known.has(r.ref));
    const near = [...fresh.filter(r => r.entries.includes(here)), ...fresh.filter(r => !r.entries.includes(here) && r.region === region), ...fresh.filter(r => !r.entries.includes(here) && r.region === 'anywhere')];
    out.rumors = near.slice(0, Math.min(RUMOR_MAX, Math.floor(days / RUMOR_EVERY))).map(r => ({ ref: r.ref, text: r.text }));
  }
  if (plan.kind === 'train') {
    const from = practiceDays(s, plan.target), to = Math.min(MAX_PRACTICE, from + days + out.events.reduce((n, x) => n + x.practice, 0)), bonus = n => PRACTICE_STEPS.filter(x => n >= x).length;
    out.practice = { from, to, bonus: bonus(to), gained: bonus(to) > bonus(from), next: PRACTICE_STEPS.find(x => x > to) || null };
  }
  return out;
}
export function applyDowntime(s, plan, limits, { turn = s.history.turns, day = 1, closeness = () => ({}) } = {}) {
  const events = plan.events || [], won = events.reduce((n, x) => n + x.bits, 0);
  s.purse.bits = Math.max(0, Math.min(limits.bits, s.purse.bits - plan.cost + plan.earn + won));
  if (plan.practice?.to > 0) s.practice = { ...s.practice, [plan.target]: plan.practice.to };
  for (const r of plan.rumors || []) { s.discovered.push({ ref: r.ref, kind: 'rumor', turn }); if (s.discovered.length > limits.discovered) s.discovered.shift(); }
  for (const x of events) if (x.name) addName(s, x.name, x.text, turn, day);
  if (events.length) s.daysTold = [...(s.daysTold || []), ...events.map(x => x.id)].slice(-8);
  if (plan.worked) shareDays(s, { turn, day, days: plan.worked, withId: plan.who?.id || null, companions: plan.companions || [], closeness });
  if (!plan.nights) return;
  s.health.current = s.health.max;
  const gone = ['exhausted', 'soaked', ...(plan.nights >= 3 ? ['bruised', 'shaken', 'seasick'] : []), ...(['rest', 'with'].includes(plan.kind) && plan.nights >= CYCLE_LENGTH ? ['wounded'] : [])];
  s.health.conditions = s.health.conditions.filter(c => !gone.includes(c));
  if (events.some(x => x.hurt) && !s.health.conditions.includes('bruised')) s.health.conditions.push('bruised');
}
const plural = (n, a, b) => n + ' ' + (n === 1 ? a : b);
const skillName = (k, l) => CHECKS[k].label[l === 'es' ? 0 : 1];
export function downtimeText(plan, money) {
  const say = l => { const es = l === 'es', x = plan.stop, name = plan.who?.name[l], parts = [];
    const how = { work: [' de trabajo', 'working'], rest: [' de descanso', 'resting'], train: [' practicando ' + (plan.kind === 'train' ? skillName(plan.target, 'es') : ''), 'practising ' + (plan.kind === 'train' ? skillName(plan.target, 'en') : '')], with: [' con ' + name, 'with ' + name], rumors: [' de oreja en oreja', 'listening around'], revel: [' de parranda', 'drinking and singing'] }[plan.kind];
    const out = [plan.days ? es ? (plan.days === 1 ? 'Pasa ' : 'Pasan ') + plural(plan.days, 'día', 'días') + how[0] + '.' : plural(plan.days, 'day goes', 'days go') + ' by, ' + how[1] + '.' : es ? 'Pasan unas horas.' : 'A few hours go by.'];
    if (plan.earn) out.push(es ? 'Trabajaste como ' + plan.wage.name.es + ', con cama y comida incluidas: ganaste ' + money(plan.earn, l) + '.' : 'You worked as ' + (/^[aeiou]/u.test(plan.wage.name.en) ? 'an ' : 'a ') + plan.wage.name.en + ', bed and board included: you earned ' + money(plan.earn, l) + '.');
    else if (plan.cost) out.push((plan.extra ? es ? plan.paidNights ? 'Cama y bebidas: ' : 'Bebidas: ' : plan.paidNights ? 'Beds and drinks: ' : 'Drinks: ' : es ? 'Cama por ' + plural(plan.paidNights, 'noche', 'noches') + ': ' : 'A bed for ' + plural(plan.paidNights, 'night', 'nights') + ': ') + money(plan.cost, l) + '.');
    else if (plan.nights && plan.home) out.push(es ? 'Dormiste en casa, sin pagar cama.' : 'You slept at home and paid for no bed.');
    parts.push(out.join(' '));
    for (const e of plan.events || []) parts.push(e.text[l] + (e.bits ? ' (' + (e.bits > 0 ? '+' : '−') + money(Math.abs(e.bits), l) + ')' : ''));
    if (plan.practice) { const k = skillName(plan.target, l), r = plan.practice; parts.push(r.gained ? es ? k + ' sube: ahora sumas +' + r.bonus + ' por la práctica.' : k + ' improves: practice now adds +' + r.bonus + '.' : r.next ? es ? k + ': ' + r.to + ' de ' + r.next + ' días de práctica para el siguiente +1.' : k + ': ' + r.to + ' of ' + r.next + ' days of practice towards the next +1.' : es ? k + ': ya sacaste todo lo que da la práctica.' : k + ': practice has given all it can.'); }
    if (plan.kind === 'rumors') parts.push(plan.rumors?.length ? (es ? 'Lo que oíste:' : 'What you heard:') + plan.rumors.map(r => '\n• ' + r.text[l]).join('') : es ? 'Nada que no hubieras oído ya.' : 'Nothing you had not heard already.');
    if (plan.who && plan.worked >= 3) parts.push(es ? 'Esos días con ' + name + ' cuentan.' : 'Those days with ' + name + ' count.');
    const end = [];
    if (x?.kind === 'debt') end.push(es ? 'Paraste aquí: hoy vence lo que le debes a ' + x.name.es + ', ' + money(x.bits, l) + '.' : 'You stopped here: what you owe ' + x.name.en + ' is due today, ' + money(x.bits, l) + '.');
    if (x?.kind === 'purse') end.push(plan.kind === 'work' ? '' : es ? 'Paraste aquí: tu bolsa no alcanza para otra noche.' : 'You stopped here: your purse does not cover another night.');
    if (plan.feast) end.push(es ? 'Hoy es fiesta: ' + plan.feast.es + '.' : 'Today is a feast: ' + plan.feast.en + '.');
    if (end.length) parts.push(end.join(' '));
    return parts.filter(Boolean).join('\n\n'); };
  return p(say('en'), say('es'));
}

// The words. "Dejo pasar cinco días", "descansamos una semana", "trabajo hasta el Monedía", "(adelanta tres días)".
// Not a promise ("in three days I will"), not something told ("I waited two days"), not a question, not speech.
const N = { un: 1, una: 1, one: 1, a: 1, dos: 2, two: 2, 'un par de': 2, 'a couple of': 2, tres: 3, three: 3, unos: 3, algunos: 3, varios: 3, 'unos cuantos': 3, 'a few': 3, 'some': 3, several: 3, cuatro: 4, four: 4, cinco: 5, five: 5, seis: 6, six: 6, siete: 7, seven: 7, ocho: 8, eight: 8, nueve: 9, nine: 9, diez: 10, ten: 10, quince: 15, fifteen: 15, veinte: 20, twenty: 20, treinta: 30, thirty: 30 };
const COUNT = '(?<n>\\d{1,2}|' + Object.keys(N).sort((a, b) => b.length - a.length).join('|') + ')';
const SPAN = '(?:(?:los |las |the )?(?:proxim[oa]s |siguientes |next )?' + COUNT + ' (?:whole |full )?(?<unit>dias?|days?|semanas?|weeks?|jornadas?|cycles?|mes|meses|months?))';
const UNTIL = '(?:hasta|until|till)(?: (?:el|la|the))?(?: (?:proxim[oa]|siguiente|next))? (?<until>monedia|coinsday|fiesta|feast|festival)';
const WORK = '(?:trabaj(?:o|amos|ar|ando)|(?:i|we) work|work)', REST = '(?:descans(?:o|amos|ar)|(?:i|we) rest|rest)';
const DO = '(?:entren(?:o|amos|ar)|practic(?:o|amos|ar)|busc(?:o|amos|ar)|celebr(?:o|amos|ar)|parrande(?:o|amos)|(?:me voy|nos vamos|salgo|salimos) de (?:parranda|fiesta|juerga|rumba)|(?:i |we )(?:train|practi[cs]e|revel|party|carouse|drink|listen|gather|look))(?: (?!(?:para|desde|hace|dentro|from|since) )[\\p{L}]{4,14}){0,2}';
const PASS = '(?:(?:dej(?:o|amos|ar|a|emos) |deja que |let |we let |i let )?(?:pas(?:ar|an|en|o|amos|emos))|esper(?:o|amos|ar)|adelant(?:a|o|amos|ar|emos)|salt(?:a|o|amos|ar|emos)|avanz(?:a|o|amos|ar)|(?:i |we )?(?:wait|skip|fast.?forward|let|spend|pass))';
const LINE = new RegExp('(?<!\\p{L})(?:(?<work>' + WORK + ')|(?<rest>' + REST + ')|(?<act>' + DO + ')|' + PASS + ')(?: (?:(?:con|with|el|la|mi|my|the) [\\p{L}\\d ]{2,40}?|aqui|here|tranquil[oa]s?|a|ahead|forward|for|durante|por|como [\\p{L}]+|as an? [\\p{L}]+|en [\\p{L} ]{2,24}?|at [\\p{L} ]{2,24}?|in [\\p{L} ]{2,24}?)){0,3} (?:' + SPAN + '|' + UNTIL + ')(?!\\p{L})(?! (?:antes|atras|ago|before))', 'u');
const DOING = new RegExp('(?<!\\p{L})(?:trabaj(?:ando|o|amos)|working|(?:i|we) work)(?!\\p{L})', 'u');
const NOT = /(?<!\p{L})(?:no|nunca|sin|si|cuando|despues de|never|not|don't|if|when|after)(?: [\p{L}']+){0,2} $/u;
const TOLD = /(?<!\p{L})(?:le|les|te|me) (?:dig|pregunt|pid|cuent|propon)\p{L}*[^.;]*$|(?<!\p{L})(?:tell|ask|say|suggest|promise)s? [^.;]*$|(?<!\p{L})(?:prometo|propongo|digo|recuerdo|pienso)(?!\p{L})[^.;]*$/u;
const SKILL_WORDS = { awareness: 'percepcion|awareness', investigation: 'investigacion|investigation', persuasion: 'persuasion|labia', intimidation: 'intimidacion|intimidation', survival: 'supervivencia|survival', athletics: 'atletismo|athletics', navigation: 'navegacion|navigation', lore: 'erudicion|lore|estudio', trade: 'comercio|regateo|trade|haggling', stealth: 'sigilo|stealth', deception: 'engano|deception', medicine: 'medicina|medicine', insight: 'intuicion|insight', craft: 'artesania|craft', nimble: 'combate agil|daga|dagas|nimble|dagger|daggers', aim: 'punteria|arco|tiro|aim|bow|archery', melee: 'combate|espada|pelea|lucha|fighting|sword|combat' };
const SKILL_READ = Object.entries(SKILL_WORDS).map(([k, r]) => [k, new RegExp('(?<!\\p{L})(?:' + r + ')(?!\\p{L})', 'u')]);
// What the days were for, from the same sentence: a skill, a person, rumours, or noise.
function purpose(f, people) {
  if (/(?<!\p{L})(?:entren|practic|train|practi[cs]e|practi[cs]ing)\p{L}*/u.test(f)) { const k = SKILL_READ.find(([, r]) => r.test(f))?.[0]; if (k) return 'train:' + k; }
  if (/(?<!\p{L})(?:rumor(?:es|s)?|rumours?|chismes?|gossip)(?!\p{L})/u.test(f)) return 'rumors';
  if (/(?<!\p{L})(?:parrand\p{L}*|juerga|rumba|de fiesta|carous\p{L}*|revel\p{L}*|partying|party)(?!\p{L})/u.test(f)) return 'revel';
  const m = /(?<!\p{L})(?:con|with|junto a) ([^.;,]{2,80})/u.exec(f)?.[1];
  if (m) for (const n of people) { const names = [n.name.en, n.name.es].map(x => fold(x)); if (names.some(x => m.includes(x) || new RegExp('(?<!\\p{L})' + x.split(' ')[0].replace(/[^\p{L}]/gu, '') + '(?!\\p{L})', 'u').test(m))) return 'with:' + n.id; }
  return null;
}
export function readDowntime(text, people = []) {
  const f = fold(String(text || '').replace(/"[^"]*"|“[^”]*”|«[^»]*»/gu, ' . ').replace(/[*_()]/gu, ' ')).replace(/\s+/gu, ' ');
  if (/[?¿]/u.test(f)) return null;
  const m = LINE.exec(f); if (!m) return null;
  const before = f.slice(0, m.index); if (NOT.test(before) || TOLD.test(before)) return null;
  const aim = purpose(f, people), what = m.groups.work || DOING.test(f) && !aim ? 'work' : aim || 'rest', g = m.groups;
  // "I look for work for three days" is a scene to play, not days already gone.
  if (g.act && !aim) return /^(?:entren|practic|(?:i |we )?(?:train|practi))/u.test(g.act) ? readDowntime('descanso ' + f.slice(m.index + g.act.length).match(new RegExp('(?:' + SPAN + '|' + UNTIL + ')', 'u'))[0], people) : null;
  if (g.until) return { until: /^(?:monedia|coinsday)$/u.test(g.until) ? 'coinsday' : 'feast', what };
  const n = (Number(g.n) || N[g.n] || 0) * (/^(?:sem|week)/u.test(g.unit) ? 7 : /^(?:jorn|cycle)/u.test(g.unit) ? CYCLE_LENGTH : /^(?:mes|month)/u.test(g.unit) ? MONTH_LENGTH : 1);
  return n >= 1 ? { days: Math.min(MAX_DAYS, n), what } : null;
}
// The panel. Training and company cost what rest costs, so one plan per kind is enough.
export function downtimeView(w, s, people = []) {
  const blocked = planDowntime(w, s, { days: 1, what: 'work' }).reason || null; if (blocked) return { blocked, plans: [] };
  const feast = nextFeast(w, s), plans = [];
  for (const what of ['rest', 'work', 'rumors', 'revel']) for (const key of [1, 2, 3, 5, 10, 20, 36, 'coinsday', 'feast']) {
    const x = planDowntime(w, s, typeof key === 'number' ? { days: key, what } : { until: key, what }), id = `downtime:${key}:${what}`;
    plans.push(x.reason ? { id, key, what, reason: x.reason } : { id, key, what, days: x.days, worked: x.worked, cost: x.cost, earn: x.earn, end: x.end, stop: x.stop, home: x.home, events: eventCount(x.worked) });
  }
  return { blocked: null, wage: wageOf(s), feast: feast ? { days: feast.days, name: feast.name } : null, plans,
    people: people.map(n => ({ id: n.id, name: n.name })),
    skills: Object.keys(CHECKS).map(k => ({ id: k, days: practiceDays(s, k), bonus: practiceBonus(s, k), next: PRACTICE_STEPS.find(n => n > practiceDays(s, k)) || null })) };
}
