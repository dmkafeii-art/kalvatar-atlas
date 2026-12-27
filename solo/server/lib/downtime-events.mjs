// Small things that happen while days go by. Ordinary life only: no names, no canon, no wounds worse than a bruise.
// bits: coins won or lost. name: what the town says. hurt: a bruise. bond: needs a companion here, warms them.
const e = (id, en, es, o = {}) => ({ id, en, es, ...o });
export const DAY_EVENTS = Object.freeze([
  e('tip', 'Someone came back only to say your work held up, and left a tip.', 'Alguien volvió solo para decir que tu trabajo aguantó bien, y dejó propina.', { for: ['work'], bits: 5 }),
  e('late', 'You stayed late to finish what another had left half done. It was noticed.', 'Te quedaste hasta tarde para terminar lo que otro dejó a medias. Se notó.', { for: ['work'], bits: 4, name: 1 }),
  e('spill', 'A load came down on your side. It could have been worse.', 'Una carga cayó de tu lado. Pudo haber sido peor.', { for: ['work'], hurt: true }),
  e('short', 'The count came up short on your shift, and everyone on it paid a share.', 'La cuenta salió corta en tu turno y todos pusieron su parte.', { for: ['work'], bits: -3 }),
  e('blister', 'The first days you got it wrong every time. One morning your hands knew it before you did.', 'Los primeros días te salió mal todas las veces. Una mañana, tus manos lo supieron antes que tú.', { for: ['train'] }),
  e('watcher', 'An old hand watched you practise for three days before correcting one single thing. It was the right one.', 'Una persona mayor te vio practicar tres días antes de corregirte una sola cosa. Era la correcta.', { for: ['train'], practice: 1 }),
  e('overdo', 'You went on when you should have stopped, and your body sent the bill.', 'Seguiste cuando tocaba parar, y el cuerpo te pasó la cuenta.', { for: ['train'], hurt: true }),
  e('round', 'You paid one round too many. Nobody has forgotten it, which was the point.', 'Pagaste una ronda de más. Nadie lo ha olvidado, y de eso se trataba.', { for: ['revel'], bits: -6, name: 1 }),
  e('song', 'You sang. Opinions differ, but they are still talking about it.', 'Cantaste. Hay opiniones, pero todavía se habla de eso.', { for: ['revel'], name: 1 }),
  e('stool', 'An argument that was not yours ended with a stool that was.', 'Una discusión que no era tuya terminó con un banquito que sí te tocó.', { for: ['revel'], hurt: true }),
  e('dice', 'You sat down at a table for one hand and stood up ahead.', 'Te sentaste en una mesa para una sola mano y te levantaste ganando.', { for: ['revel', 'rumors'], bits: 8 }),
  e('purse', 'You found a purse in the street and returned it. The owner counted it in front of you, then blushed.', 'Encontraste una bolsa en la calle y la devolviste. La dueña la contó delante de ti, y luego se sonrojó.', { bits: 4, name: 1 }),
  e('hands', 'In the crowd at the market, somebody was quicker than you.', 'Entre la gente del mercado, alguien tuvo las manos más rápidas que tú.', { bits: -5 }),
  e('fever', 'One night a neighbor needed somebody to run for a healer. You ran.', 'Una noche, alguien del vecindario necesitaba quien corriera a buscar sanador. Corriste.', { name: 1 }),
  e('rain', 'It rained for two days. You learned which corner of the roof leaks.', 'Llovió dos días. Aprendiste qué esquina del techo gotea.'),
  e('bread', 'By the third day, the baker was already wrapping your bread before you asked.', 'Al tercer día, en la panadería ya te envolvían el pan antes de que lo pidieras.'),
  e('cat', 'A cat decided that your bed was its bed. There was no discussion.', 'Un gato decidió que tu cama era su cama. No hubo discusión.'),
  e('soup', '{who} got up before you, and there was soup.', '{who} se levantó antes que tú, y había sopa.', { bond: true }),
  e('laugh', 'You and {who} laughed at something so silly that neither of you can explain it.', '{who} y tú se rieron de algo tan tonto que nadie sabe explicarlo.', { bond: true }),
  e('mend', '{who} mended something of yours and said nothing. You saw the new stitches.', '{who} arregló algo tuyo y no dijo nada. Viste las puntadas nuevas.', { bond: true }),
  e('quarrel', 'You and {who} argued over nothing, and by supper it was over.', '{who} y tú discutieron por una tontería, y para la cena ya se había pasado.', { bond: true }),
]);
export const eventCount = days => days < 3 ? 0 : days < 10 ? 1 : days < 20 ? 2 : 3;
// `chance`: server dice, 1 to 20. `recent`: ids told lately, so the same thing does not happen every week.
export function drawEvents({ what, days, companions, recent = [], chance, bits }) {
  const out = [], pool = DAY_EVENTS.filter(x => (!x.for || x.for.includes(what)) && (!x.bond || companions.length) && !(x.bits < 0 && bits < 20) && !recent.includes(x.id));
  for (let i = 0; i < eventCount(days) && pool.length; i++) {
    const a = chance[i * 3], b = chance[i * 3 + 1], c = chance[i * 3 + 2]; if (!a || !b || !c) break;
    // What belongs to the activity comes up twice as often as street life.
    const own = pool.filter(x => x.for), from = own.length && c > 10 ? own : pool, pick = from[((a - 1) * 20 + b - 1) % from.length], who = pick.bond ? companions[(a + b) % companions.length] : null;
    pool.splice(pool.indexOf(pick), 1);
    out.push({ id: pick.id, bits: pick.bits || 0, name: pick.name || 0, hurt: Boolean(pick.hurt), practice: pick.practice || 0, who: who?.id || null, text: { en: pick.en.replaceAll('{who}', who?.name.en || ''), es: pick.es.replaceAll('{who}', who?.name.es || '') } });
  }
  return out;
}
