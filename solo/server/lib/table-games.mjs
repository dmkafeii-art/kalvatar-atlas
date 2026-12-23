// A game at an inn's table, for fun or for coins: Nine Ports everywhere, and the board or card game of the region.
// Names, places and the turns of play are the Atlas's (adventurers.json, "games"); the odds are this game's. One
// roll decides. The opponent is chosen so that a bet is never better than even, and there are three bets a day.
import { fold, coinAmounts, isRefusal } from './continuity.mjs';

const pair = (en, es) => ({ en, es });
export const PLAY = Object.freeze({ bets: 3, most: 20, usual: 5, minutes: 40 });
const GAMES = {
  'nine-ports': { name: pair('Nine Ports', 'Nueve Puertos'), skills: ['deception', 'insight'], words: /\b(?:nueve puertos|nine ports)\b/u, beats: [
    pair('Somebody calls “Open the hold!” and the whole table leans in.', 'Alguien grita “¡Abre la bodega!” y toda la mesa se inclina.'),
    pair('Two tiles sworn as salt; one of them is a rock.', 'Dos fichas juradas como sal; una de ellas es una piedra.'),
    pair('It comes down to the ninth port.', 'Todo se decide en el noveno puerto.')] },
  council: { region: 'heartland', name: pair('Council', 'Consejo'), skills: ['deception', 'insight'], words: /\b(?:consejo|council|cartas|naipes|cards)\b/u, beats: [
    pair('An alliance is sworn, and broken before the next hand.', 'Se jura una alianza, y se rompe antes de la siguiente mano.'),
    pair('A bribe card changes hands under the table.', 'Una carta de soborno cambia de manos por debajo de la mesa.'),
    pair('Somebody laughs: it is exactly what happened last session.', 'Alguien se ríe: es exactamente lo que pasó en la última sesión.')] },
  gatehold: { region: 'northern-frontier', name: pair('Gatehold', 'Fortín de la Puerta'), skills: ['investigation', 'insight'], words: /\b(?:fortin de la puerta|gatehold)\b/u, beats: [
    pair('The gate holds a round longer than it should.', 'La puerta aguanta una ronda más de lo que debería.'),
    pair('A feint on the left, and the real push comes through the middle.', 'Un amago por la izquierda, y el empuje de verdad llega por el centro.'),
    pair('Three pieces lost to take one tower.', 'Tres piezas perdidas para tomar una torre.')] },
  sowing: { region: 'southern-wilds', name: pair('the sowing board', 'el tablero de siembra'), skills: ['investigation', 'insight'], words: /\b(?:tablero de siembra|siembra|sowing board|sowing)\b/u, beats: [
    pair('A long sowing lands the last seed in an empty pit, and takes the row.', 'Una siembra larga deja la última semilla en un hoyo vacío, y se lleva la fila.'),
    pair('Four pits empty in a single sowing.', 'Cuatro hoyos se vacían en una sola siembra.'),
    pair('A child watching whispers the right move, too late.', 'Un niño que mira susurra la jugada buena, demasiado tarde.')] },
};
export const gamesIn = region => Object.keys(GAMES).filter(k => !GAMES[k].region || GAMES[k].region === region);
const ID = /^game:([a-z-]+):(\d{1,2})$/u;
const betsLeft = (state, day) => PLAY.bets - (state.gaming?.day === day ? state.gaming.bets : 0);
const coins = (n, l) => n + (l === 'es' ? (n === 1 ? ' Ola' : ' Olas') : (n === 1 ? ' Bit' : ' Bits'));

// The action for a game and a stake, or null when it is not played here.
export function gameAction(state, id, { region, day, preview, dcs, partner = null, limit = Infinity }) {
  const m = ID.exec(id || ''), g = m && GAMES[m[1]], stake = m ? Number(m[2]) : 0;
  if (!g || !gamesIn(region).includes(m[1]) || stake > PLAY.most) return null;
  // The hand the player holds best, against somebody at least their match.
  const odds = g.skills.map(skill => dcs.map(dc => ({ skill, dc, p: preview(state, { skill, dc }).probability })));
  const best = odds.sort((a, b) => b[0].p - a[0].p)[0], half = best[0].p > 1 ? 50 : 0.5;
  const check = best.find(x => x.p <= half) || best.at(-1);
  const reason = stake && betsLeft(state, day) < 1 ? 'bets' : state.purse.bits < stake || state.purse.bits + stake > limit ? 'purse' : null;
  const beat = g.beats[(state.history.turns + stake) % g.beats.length], who = l => partner ? (l === 'es' ? ' con ' : ' with ') + partner[l] : '';
  const upper = s => s[0].toUpperCase() + s.slice(1), n = l => l === 'es' ? g.name.es.replace(/^el /u, '') : g.name.en.replace(/^the /u, '');
  const end = (won, l) => l === 'es' ? beat.es + ' ' + (won ? 'Ganas la partida' + (stake ? ' y te llevas ' + coins(stake, l) + '.' : '.') : 'Pierdes la partida' + (stake ? ' y pagas ' + coins(stake, l) + '.' : '.'))
    : beat.en + ' ' + (won ? 'You win the game' + (stake ? ' and take ' + coins(stake, l) + '.' : '.') : 'You lose the game' + (stake ? ' and pay ' + coins(stake, l) + '.' : '.'));
  const side = won => ({ text: pair(upper(n('en')) + who('en') + '. ' + end(won, 'en'), upper(n('es')) + who('es') + '. ' + end(won, 'es')), effects: stake ? [won ? { type: 'winnings', bits: stake } : { type: 'bits', delta: -stake, why: 'wager' }] : [] });
  return { id: `game:${m[1]}:${stake}`, kind: 'activity', minutes: PLAY.minutes, wager: stake, game: m[1], available: !reason, reason,
    keywords: ['play', 'game', 'juego', 'juega', 'partida', fold(g.name.en), fold(g.name.es)],
    label: pair('Play ' + g.name.en + (stake ? ' · bet ' + coins(stake, 'en') : ' · for fun'), 'Juega a ' + g.name.es.replace(/^el /u, '') + (stake ? ' · apuesta ' + coins(stake, 'es') : ' · sin apuesta')),
    check: { skill: check.skill, dc: check.dc, mode: 'normal' }, success: side(true), failure: side(false) };
}
export const gameChoices = region => gamesIn(region).map(k => `game:${k}:${PLAY.usual}`).concat('game:nine-ports:0');

const PLAYING = /\b(?:jug(?:amos|uemos|ar|ando)|juego (?:a|una|un)|echamos una partida|una partida|partida de|apuesto|apostamos|apostar|(?:i|we|let's|to) (?:play|bet)|play a (?:game|round)|a game of|a round of|(?:i|we) (?:bet|wager))\b/u;
const NOT = /\b(?:no|nunca|never|don't|do not|not|manana|tomorrow|luego|later|algun dia|someday|si|if|ayer|yesterday|juego de palabras|jugar con(?:tigo| fuego| mi| tu| su))\b/u;
// "*apuesto 10 Olas a Nueve Puertos*", "¿jugamos una partida?": the id of the game asked for, or null.
export function readGame(text, { region, judge }) {
  const f = fold(text).replace(/\s+/gu, ' ');
  if (!PLAYING.test(f) || NOT.test(f.replace(/\bsin apuesta\b/gu, ' ')) || isRefusal(text)) return null;
  const why = judge(text); if (why && !['speech', 'question'].includes(why)) return null;
  const known = gamesIn(region), named = known.find(k => GAMES[k].words.test(f)), bits = coinAmounts(text)[0] || 0;
  const table = /\b(?:partida|a la mesa|game of|round of|a game|a round|al? (?:juego|tablero))\b/u.test(f);
  if (!named && !table) return null;
  // A question only proposes; coins are never bet by one.
  if (bits && /[?¿]/u.test(text)) return null;
  return `game:${named || 'nine-ports'}:${Math.min(bits, 99)}`;
}
export function countBet(state, stake, day) { if (stake) state.gaming = { day, bets: (state.gaming?.day === day ? state.gaming.bets : 0) + 1 }; }
export function validateGaming(state, fail) {
  const g = state.gaming;
  if (g != null && (!Number.isSafeInteger(g.day) || g.day < 1 || !Number.isSafeInteger(g.bets) || g.bets < 1 || g.bets > PLAY.bets)) fail('gaming');
}
