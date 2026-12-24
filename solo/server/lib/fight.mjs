// A fight, one exchange per turn: a roll of the player's, and either the foe is hurt or the player is. The engine
// owns wounds, who is still standing and how it ends; the DM tells the exchange. All numbers are house rules of
// this game, not canon. Fists never kill anybody. At the end the player decides what happens to the loser.
import { fold, isRefusal } from './continuity.mjs';
import { readsYoung } from './romance.mjs';

const pair = (en, es) => ({ en, es });
export const STRENGTHS = Object.freeze(['weak', 'even', 'strong', 'deadly']);
const HITS = [1, 2, 3, 4], WOUND = [0.08, 0.14, 0.2, 0.3], EASY = [10, 13, 13, 16], HARD = [10, 13, 16, 19];
const level = f => STRENGTHS.indexOf(f.strength);
const clip = s => String(s || '').replace(/\s+/gu, ' ').trim().slice(0, 60);
export const inFight = s => s.status === 'active' && s.combat || null;
const allows = s => s.preferences?.violence !== 'off';

export function makeFoe({ name, npc = null, strength = 'even', human = true, armed = false }, { started, lethal, turn }) {
  const max = HITS[STRENGTHS.indexOf(strength)];
  return { name: typeof name === 'string' ? pair(clip(name), clip(name)) : name, npc, strength, human, armed, left: max, max, started, lethal, turn };
}
export const canFight = (s, n) => allows(s) && !(n && (readsYoung([n.role?.en, n.role?.es].filter(Boolean).join(' | '), (n.memory || []).map(m => m.text).join(' . '))));

// What is in the hand changes how it goes. Names only; the Atlas gives weapons no numbers.
const ARMOURY = [
  ['gun', /\b(?:pistola?s?|muskets?|mosquetes?|blunderbuss|trabuco)\b/u], ['bow', /\b(?:crossbow|bow|horn-bow|ballesta|arco)\b/u],
  ['heavy', /\b(?:axe|hammer|mace|maul|club|greatsword|hacha|martillo|maza|garrote|mandoble)\b/u], ['reach', /\b(?:spear|pike|harpoon|halberd|staff|lanza|pica|arpon|alabarda|baston|vara)\b/u],
  ['quick', /\b(?:dagger|knife|rapier|stiletto|daga|cuchillo|punal|navaja|estoque)\b/u], ['blade', /\b(?:sword|cutlass|sabre|saber|espada|alfanje|sable)\b/u],
];
export const WEAPONS = Object.freeze(['gun', 'bow', 'heavy', 'reach', 'quick', 'blade', 'other']);
export const weaponKind = name => WEAPONS.includes(name) ? name : (ARMOURY.find(([, re]) => re.test(fold(name))) || [])[0] || null;
const SKILL = { fists: ['melee'], quick: ['nimble', 'melee'], blade: ['melee', 'nimble'], heavy: ['melee'], reach: ['melee', 'nimble'], bow: ['aim'], gun: ['aim'], other: ['melee'] };

// Everything open to the player in this exchange. `foe` overrides the saved one when the first blow starts it.
export function fightActions(s, { preview, armour = false, guarded = false, mayKill = true, coins, foe = s.combat, weapon = 'fists', held = null, body = { might: 0, finesse: 0, endurance: 0 } }) {
  if (!foe) return [];
  // "Attack the sailor", "Ataca al marinero", "El marinero te alcanza".
  const top = t => t[0].toUpperCase() + t.slice(1), to = foe.name.es.replace(/^(?:el )?/iu, m => m ? 'al ' : 'a ');
  const out = [], n = l => foe.name[l], N = l => top(n(l)), big = Boolean(s.character.advanced), dc = (big ? HARD : EASY)[level(foe)], next = d => [10, 13, 16, 19, 22].find(x => x > d) || 22, prev = d => [19, 16, 13, 10].find(x => x < d) || 10;
  const monk = s.character.adventure?.class === 'monk', fresh = !foe.near, nimble = body.finesse >= 4, empty = weapon === 'gun' && foe.fired, now = empty ? 'fists' : weapon;
  const add = a => out.push({ kind: 'activity', fight: true, minutes: 1, available: true, reason: null, ...a });
  if (!foe.left) {
    add({ id: 'fight:spare', label: pair('Let ' + n('en') + ' live', 'Perdónale la vida ' + to), outcome: { text: pair('You lower your hand. ' + N('en') + ' will remember it.', 'Bajas la mano. ' + N('es') + ' no lo va a olvidar.'), effects: [], fight: { op: 'over', how: 'spared' } } });
    add({ id: 'fight:finish', available: mayKill, reason: mayKill ? null : 'fight', label: pair('Finish ' + n('en'), 'Acaba con ' + n('es')), outcome: { text: pair(N('en') + ' dies here, by your hand.', N('es') + ' muere aquí, por tu mano.'), effects: [], fight: { op: 'over', how: 'killed' } } });
    return out.filter(a => a.available);
  }
  const best = (skills, d, mode = 'normal') => { const skill = skills.map(k => [k, preview({ skill: k, dc: d }).probability]).sort((a, b) => b[1] - a[1])[0][0]; return { skill, dc: d, mode }; };
  const cur = s.health.current, raw = Math.max(1, Math.round(s.health.max * WOUND[level(foe)] * (armour ? 0.7 : 1) * (body.endurance >= 4 ? 0.8 : 1)));
  const hurt = part => {
    const want = Math.max(1, Math.round(raw * part)), falls = foe.lethal ? cur - want <= 0 : cur - want < 1, n_ = foe.lethal ? Math.min(cur, want) : Math.max(0, Math.min(cur - 1, want));
    const effects = []; for (let left = n_; left > 0; left -= 10) effects.push({ type: 'health', delta: -Math.min(10, left) });
    if (!foe.lethal && !s.health.conditions.includes('bruised')) effects.push({ type: 'condition_add', condition: 'bruised' });
    if (foe.lethal && !falls && cur - n_ <= s.health.max / 3 && !s.health.conditions.includes('wounded')) effects.push({ type: 'condition_add', condition: 'wounded' });
    return { effects, falls, points: n_ };
  };
  const loss = (part, en, es) => { const h = hurt(part); return { effects: h.effects, fight: { op: h.falls ? 'over' : 'round', how: 'beaten' }, text: pair(en + ' ' + (h.falls ? (foe.lethal ? 'You go down.' : 'You end up on the floor, and it is over.') : '−' + h.points + ' health.'), es + ' ' + (h.falls ? (foe.lethal ? 'Caes.' : 'Acabas en el suelo, y ahí termina.') : '−' + h.points + ' de salud.')) }; };
  const win = hits => {
    const left = Math.max(0, foe.left - hits), down = !left;
    const how = down ? (foe.human ? { op: 'mercy' } : { op: 'over', how: 'won' }) : { op: 'hit', hits };
    return { effects: [], fight: how, text: down ? (foe.human ? pair(N('en') + ' is beaten and at your mercy.', N('es') + ' cae, y queda a tu merced.') : pair(N('en') + ' is beaten.', N('es') + ' cae vencido.')) : pair('Your blow lands. ' + N('en') + (left === 1 ? ' is close to falling.' : ' is hurt.'), 'Tu golpe da en el blanco. ' + N('es') + (left === 1 ? ' está a punto de caer.' : ' acusa el golpe.')) };
  };
  const withIt = l => held && !empty ? (l === 'es' ? ' con ' : ' with ') + held[l] : '';
  // A hard blow counts double. Quick blades find the gap, great strength makes any blow a hard one.
  const hard = now !== 'fists' || body.might >= 4 || monk, margin = body.might >= 5 && !['bow', 'gun'].includes(now) ? 2 : now === 'quick' || now === 'heavy' && body.might >= 3 ? 3 : 5;
  const shot = now === 'gun' ? { fired: true } : {}, miss = now === 'bow' && fresh ? { effects: [], fight: { op: 'round' }, text: pair('The shot goes wide, and ' + n('en') + ' closes in.', 'El tiro se desvía, y ' + n('es') + ' se te echa encima.') } : loss(1, N('en') + ' gets through.', N('es') + ' te alcanza.');
  const fired = b => ({ ...b, fight: { ...b.fight, ...shot } });
  add({ id: 'fight:attack', margin, label: pair('Attack ' + n('en') + withIt('en'), 'Ataca ' + to + withIt('es')), check: best(monk && now === 'fists' ? ['melee', 'nimble'] : SKILL[now] || SKILL.other, dc, foe.edge || guarded || now === 'reach' && fresh ? 'advantage' : 'normal'), success: fired(win(now === 'gun' ? 2 : 1)), ...(hard ? { critical: fired(win(now === 'gun' ? 3 : 2)) } : {}), failure: fired(miss) });
  add({ id: 'fight:guard', label: pair('Hold your guard and look for an opening', 'Defiéndete y busca un hueco'), check: best(['athletics', 'awareness'], (d => nimble ? prev(d) : d)((big ? HARD : EASY)[Math.max(0, level(foe) - 1)])), success: { effects: [], fight: { op: 'edge' }, text: pair('Nothing gets past you, and you see the opening.' + (empty ? ' You reload.' : '') + ' Your next attack has advantage.', 'Nada te pasa, y ves el hueco.' + (empty ? ' Recargas.' : '') + ' Tu próximo ataque tiene ventaja.') }, failure: loss(now === 'blade' ? 0.3 : 0.5, 'You stop most of it.', 'Paras casi todo.') });
  if (foe.human || foe.left < foe.max) add({ id: 'fight:daunt', label: pair('Make ' + n('en') + ' give up', 'Haz que ' + n('es') + ' se rinda'), check: best(['intimidation', 'persuasion', ...(body.might >= 4 ? ['athletics'] : [])], foe.left < foe.max ? dc : next(dc)), success: { effects: [], fight: { op: 'over', how: 'yielded' }, text: pair(N('en') + ' has had enough, and stops.', N('es') + ' ya tuvo bastante, y se detiene.') }, failure: loss(1, N('en') + ' answers with a blow.', N('es') + ' responde con un golpe.') });
  add({ id: 'fight:flee', label: pair('Get away', 'Escapa'), check: best(['athletics', 'stealth'], nimble ? prev(EASY[level(foe)]) : EASY[level(foe)]), success: { effects: [], fight: { op: 'over', how: 'fled' }, text: pair('You get away.', 'Consigues escapar.') }, failure: loss(1, 'You turn your back too soon.', 'Das la espalda demasiado pronto.') });
  const cost = foe.started === 'foe' ? Math.floor(s.purse.bits / 10) : 0;
  if (foe.human) add({ id: 'fight:yield', label: pair('Give in' + (cost ? ' (they take ' + coins(cost, 'en') + ')' : ''), 'Ríndete' + (cost ? ' (se llevan ' + coins(cost, 'es') + ')' : '')), outcome: { effects: cost ? [{ type: 'bits', delta: -cost, why: 'robbed' }] : [], fight: { op: 'over', how: 'lost' }, text: pair('You put your hands up, and it stops there.' + (cost ? ' They take ' + coins(cost, 'en') + '.' : ''), 'Levantas las manos, y ahí se acaba.' + (cost ? ' Se llevan ' + coins(cost, 'es') + '.' : '')) } });
  return out;
}
// A move of the player's own invention, already rolled: it counts as a blow, or lets one through.
export const improvised = (actions, success) => { const a = actions.find(x => x.id === 'fight:attack'); return a ? (success ? a.success : a.failure) : null; };

export function applyFight(s, fx, foe = null) {
  if (foe) s.combat = foe;
  const c = s.combat;
  if (!c) return null;
  if (s.health.current < 1 || fx.op === 'over') { delete s.combat; return { how: s.health.current < 1 ? 'beaten' : fx.how, foe: c }; }
  if (fx.op !== 'edge') delete c.edge;
  c.near = true;
  if (fx.fired) c.fired = true;
  if (fx.op === 'hit') c.left = Math.max(1, c.left - fx.hits);
  if (fx.op === 'mercy') c.left = 0;
  if (fx.op === 'edge') { c.edge = true; delete c.fired; }
  return null;
}

// ---- The player's words.
const quoted = /"[^"\n]*"|“[^”\n]*”|«[^»\n]*»/gu;
const plain = raw => fold(String(raw || '').replace(quoted, ' ').replace(/[*_]/gu, ' ')).replace(/\s+/gu, ' ').trim();
const BLADE = /(?<!\p{L})(?:mato|asesino|kill|murder|apunal\p{L}*|acuchill\p{L}*|daga|cuchillo|punal|espada|alfanje|hacha|lanza|pistola|ballesta|disparo|dispararle|tajo|estocada|clavo|stab|slash|shoot|knife|dagger|sword|cutlass|axe|spear|pistol|crossbow|blade)(?!\p{L})/u;
const STRIKE = /(?<!\p{L})(?<!(?:^|[^\p{L}])(?:no|ni|nunca|el|un|del|al|este|ese|jamas|never|not) )(?:(?:yo )?(?:(?:me|lo|la|le|los|las|les) )?(?:ataco|mato|asesino|golpeo|apunalo|acuchillo|embisto|pateo)|(?:me|le|les) (?:pego(?! un)|disparo|clavo|lanzo encima)|(?:le|les) (?:doy|pego|lanzo|suelto|asesto) (?:un |una )(?:punetazo|golpe|patada|tajo|estocada|codazo|cabezazo|rodillazo)|disparo (?:al?|contra)|me lanzo (?:contra|sobre)|(?:i|and) (?:\p{L}+ly )?(?:attack|kill|murder|punch|strike|stab|slash|shoot|kick|headbutt|tackle|lunge at|charge at|swing at|hit))(?!\p{L})(?<rest>[^.;!\n]*)/u;
// Play, tenderness and furniture are not a fight.
const HARMLESS = /(?<!\p{L})(?:bes(?:o|os|itos?)|kiss\p{L}*|cosquillas?|tickl\p{L}*|almohad\p{L}*|pillows?|jug\p{L}*|juego|broma|playful\p{L}*|jokingly|de mentira|suave\p{L}*|soft\p{L}*|gent\p{L}*|light\p{L}*|carin\p{L}*|hombro|shoulder|mesa|table|puerta|door|pared|wall|suelo|floor|piedra|stone|plato|plate|comida|food|cena|dinner|barril|barrel|tambor|drum|match|pose|time|tiempo|light|lights|luz|luces|hambre|sed|thirst|hunger|aburrimiento|deal|bargain|chord|road|hay|sack|bell|campana|nail|target|blanco|dummy|muneco|water|agua|soup|sopa|bread|pan|foto\p{L}*|entren\p{L}*|spar\p{L}*|practic\p{L}*)(?!\p{L})/u;
const STRONG = /(?<!\p{L})(?:guard\p{L}*|watch\p{L}*|soldier|soldado|captain|capitan\p{L}*|mercenar\p{L}*|hunter|cazador\p{L}*|knight|caballero|pirat\p{L}*|escolta|veteran\p{L}*|enforcer|maton|thug)(?!\p{L})/u;
const DEADLY = /(?<!\p{L})(?:bear|oso|shark|tiburon|troll?|giant|gigante|dragon|wyvern|kraken|basilisk|basilisco)(?!\p{L})/u;
const WEAK = /(?<!\p{L})(?:dog|perro|rats?|ratas?|drunk\p{L}*|borrach\p{L}*|old man|old woman|viej[oa]|clerk|escribiente|gull|gaviota)(?!\p{L})/u;
const BEAST = /(?<!\p{L})(?:bear|oso|shark|tiburon|troll?|giant|gigante|dragon|wyvern|kraken|basilisk|basilisco|dog|perro|wolf|lobo|rats?|ratas?|gull|gaviota|boar|jabali|snake|serpiente|spider|arana|beast|bestia|creature|criatura|monster|monstruo|saurian|saurio|crab|cangrejo|horse|caballo)(?!\p{L})/u;
export function readAttack(raw, judge) {
  const f = plain(raw), m = STRIKE.exec(f);
  if (!m || HARMLESS.test(f) || isRefusal(raw) || judge(raw)) return null;
  const target = m.groups.rest.replace(/^\s+/u, '').replace(/\s+(?:con|with|y|and|mientras|while|en|in|antes|before|hasta|until|sin|without)\s.*$/u, '').replace(/^(?:de |encima |at |on )/u, '').replace(/[,:].*$/u, '').trim();
  const object = /^(?:al|a la|a los|a las|a un|a una|a|contra (?:el|la|un|una)?|the|an?|this|that|this|him|her|them)\b\s*(.*)$/u.exec(target);
  const who = (object ? object[1] : '').slice(0, 50).trim(), pointing = !who && (/(?:^| )(?:lo|la|le|los|las|les) \p{L}+$/u.test(f.slice(0, m.index + m[0].length - m.groups.rest.length)) || /\b(?:him|her|them)\b/u.test(target));
  // "I punch Nell": a bare name is somebody only if they are here.
  const bare = !object && !pointing ? target.slice(0, 50) : '';
  if (!who && !pointing && !bare) return null;
  const about = who || '';
  const article = /^(?:al|a un|contra (?:el|un))\b/u.test(target) ? 'el ' : /^(?:a la|a una|contra (?:la|una))\b/u.test(target) ? 'la ' : /^a los\b/u.test(target) ? 'los ' : /^a las\b/u.test(target) ? 'las ' : /^(?:the|an?|this|that)\b/u.test(target) ? 'the ' : '';
  return { text: f, called: article + who, who: who || bare, bare: Boolean(bare), pointing, blade: BLADE.test(f), general: /ataco|mato|kill|embisto|attack|strike|lunge|charge|swing/u.test(m[0]), strength: DEADLY.test(about) ? 'deadly' : STRONG.test(about) ? 'strong' : WEAK.test(about) ? 'weak' : 'even', human: !BEAST.test(about), young: readsYoung(about) || /(?<!\p{L})(?:nin[oa]s?|children|kids|boys|girls)(?!\p{L})/u.test(about) };
}
export const strengthOf = role => STRONG.test(fold(role)) ? 'strong' : WEAK.test(fold(role)) ? 'weak' : 'even';

export function readMove(raw, s, judge) {
  if (!inFight(s)) return null;
  const f = plain(raw), said = fold(raw), why = judge(raw);
  if (why && why !== 'speech') return null;
  const down = !s.combat.left;
  if (down) {
    if (/\b(?:(?:le|les) perdono|(?:lo|la|los|las) (?:dejo (?:ir|vivir|en paz)|perdono|suelto)|le perdono la vida|i (?:spare|let) (?:him|her|them)|i spare)\b/u.test(f)) return 'fight:spare';
    if (/\b(?:me voy|nos vamos|me alejo|huyo|corro|salgo corriendo|bajo (?:la mano|el arma|la guardia)|i (?:walk away|leave|run|back off|lower my))\b/u.test(f)) return 'fight:spare';
    if (/\b(?:(?:lo|la|los|las) (?:mato|remato|degollo|ejecuto)|acabo con (?:el|ella|ellos)|i (?:kill|finish|execute) (?:him|her|them)|i finish (?:him|her|them) off)\b/u.test(f)) return 'fight:finish';
    return null;
  }
  if (/\b(?:me rindo|i surrender|i give up|i yield)\b/u.test(said)) return 'fight:yield';
  if (/\b(?:rindete|rindanse|ya basta|surrender|give up|yield|drop (?:it|your weapon)|suelta (?:el|la|eso))\b/u.test(said) || /\b(?:(?:lo|la|los|las) (?:intimido|amenazo)|i (?:threaten|intimidate|stare (?:him|her|them) down))\b/u.test(f)) return 'fight:daunt';
  if (/\b(?:huyo|me escapo|escapo|echo a correr|salgo corriendo|corro (?:hacia|a) |me retiro|i run|i flee|i escape|i retreat)\b/u.test(f)) return 'fight:flee';
  if (/\b(?:me defiendo|me cubro|bloqueo|esquivo|paro (?:el|su) golpe|mantengo la guardia|i (?:defend|block|dodge|parry|cover)|i hold my guard)\b/u.test(f)) return 'fight:guard';
  if (STRIKE.test(f) || /\b(?:contraataco|vuelvo a (?:atacar|golpear)|otro golpe|otra vez el pu\p{L}+|i (?:attack|strike|hit|punch|stab|counterattack))\b/u.test(f)) return 'fight:attack';
  return null;
}

// ---- For the DM.
const TENSE = /(?<!\p{L})(?:amenaz\p{L}*|threat\p{L}*|cuchillo|navaja|knife|desenvain\p{L}*|draws? (?:a|his|her|their) (?:blade|knife|sword)|pun(?:o|os)|fists?|emboscad\p{L}*|ambush\p{L}*|ladron\p{L}*|thie(?:f|ves)|bandid\p{L}*|bandits?|pirat\p{L}*|pelea|fight|provoc\p{L}*|insult\p{L}*|empuj\p{L}*|shov\p{L}*|gru[nñ]\p{L}*|growl\p{L}*)(?!\p{L})/u;
export function fightRule(s, { text, last, failed }) {
  const c = inFight(s);
  if (c) return c.left
    ? 'A fight is on. Tell only the exchange in resolution: who hits, who is hurt, how the foe fights and what they say. Never add wounds, foes, helpers or an ending of your own; companions react and may shout, pull or cover, but do not decide it. No gore beyond the violence setting. End with the foe about to act.'
    : 'The foe is beaten and at the player’s mercy. Give them a line or a look, by who they are, and stop there. What happens to them is the player’s choice.';
  if (!allows(s) || !(failed || TENSE.test(fold(text)) || TENSE.test(fold(last)) || STRIKE.test(fold(text)))) return null;
  return 'Only if somebody here really attacks the player now, with a reason the scene already gave: {"type":"fight","name":string,"npc":id|null,"strength":"weak"|"even"|"strong"|"deadly","human":bool,"armed":bool}. Tell the first move, not the outcome or a wound. Most tension ends in words; never use it to punish a choice.';
}
export function fightContext(s, lang) {
  const c = inFight(s);
  return c ? { foe: c.name[lang], ...(c.npc ? { npc: c.npc } : {}), state: !c.left ? 'beaten, at the player’s mercy' : c.left === c.max ? 'unhurt' : c.left === 1 ? 'about to fall' : 'hurt', startedBy: c.started, blades: c.lethal } : null;
}
export function validateFight(s, fail) {
  const c = s.combat;
  if (c == null) return;
  const k = STRENGTHS.indexOf(c.strength);
  if (k < 0 || c.max !== HITS[k] || !Number.isInteger(c.left) || c.left < 0 || c.left > c.max || !['en', 'es'].every(l => typeof c.name?.[l] === 'string' && c.name[l] && c.name[l].length <= 120) || !['player', 'foe'].includes(c.started) || ['human', 'armed', 'lethal'].some(x => typeof c[x] !== 'boolean') || !Number.isInteger(c.turn) || c.npc != null && !Object.hasOwn(s.npcs, c.npc) || c.arm != null && !WEAPONS.includes(c.arm) || ['edge', 'near', 'fired'].some(x => c[x] != null && c[x] !== true) || c.crime != null && typeof c.crime !== 'string') fail('fight');
}
