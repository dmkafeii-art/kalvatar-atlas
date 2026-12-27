// Food ordered in talk at an inn is kept, brought and charged by the engine. Synthetic people and prose only.
import { engine, CHARACTER, makeCounter } from './server-helpers.mjs';
import { diceRoller } from '../server/lib/rng.mjs';
import { epochAt } from '../server/lib/calendar.mjs';
import { validateState } from '../server/lib/state.mjs';
import { buildPrompt } from '../server/lib/narrator/prompt.mjs';
import { mealDebits, readTable } from '../server/lib/table-orders.mjs';
import { settlePurseCoins, coinTotal } from '../server/lib/banking.mjs';
const E = engine(), counter = makeCounter(), ok = counter.assert, NELL = 'local:nell', t = (l, en, es) => l === 'es' ? es : en;
let seen = null, reply = null;
const narrator = { id: 'script', live: false, async interpret() { return { proposal: { affordance: null, intent: 'x', check: null }, usage: {} }; },
  async narrate(ctx) { seen = ctx; return { proposal: { narration: 'The evening goes on.', speaker: null, choices: [], proposals: [], summary: 'x', ...reply }, usage: {} }; } };
const play = (state, a) => E.playTurn({ state: structuredClone(state), action: typeof a === 'string' ? { type: 'free', text: a } : a, narrator, dice: diceRoller([10]) });

for (const lang of ['en', 'es']) {
  const base = E.createState({ characterInput: CHARACTER, startId: 'goldwind', language: lang, origin: {}, epoch: epochAt(new Date('2026-12-19T22:00:00Z')) }), n = base.npcs[NELL];
  n.met = true; base.location = { placeId: n.placeId, siteId: n.siteId }; base.purse.bits = 500;
  const inn = (await play(base, { type: 'choice', choiceId: 'shop:inn' })).state; inn.history.focus = NELL;
  const steps = async (state, lines) => { let r; for (const x of lines) { r = await play(state, x); state = r.state; validateState(state, E.world); } return r; };

  const ask=t(lang,'Bring me a meal.','Tráeme una comida.');
  const corrected=t(lang,'(I already paid for the six portions.)','(Ya pagué las seis porciones.)');
  const past=t(lang,'"I had many jobs. I worked as a mercenary from a young age."','"pues... he tenido muchos trabajos. hice muchas como mercenario. desde muy temprana edad"');
  const pending=(await play(inn,ask)).state;
  ok(pending.table?.items[0]?.kind==='meal',lang+' generic order queued');
  const host=pending.npcs[pending.history.publicInn],interior=host.venueName||host.name;
  const sample={...pending,history:{...pending.history,turns:3}};
  const receipt={turn:3,...pending.location,interior,bits:-3,fact:'Brought to the table: 1 × comida. You pay 3 Bits. Actual coin change: -3 Bits',input:past};
  const note={turn:2,...pending.location,interior,bits:0,kind:'ooc',input:corrected};
  const audit=(a,b)=>mealDebits(sample,host,[{...receipt,...a},{...note,...b}]).length;
  ok(audit({}, {})===1&&audit({bits:0},{})===0&&audit({bits:-6},{})===0,lang+' only the exact purse delta');
  ok(!audit({fact:''},{})&&!audit({},{interior:'Elsewhere'})&&!audit({},{input:'(stay here)'}),lang+' require a receipt and same-visit evidence');
  ok(!audit({input:ask},{}),lang+' a new order supersedes a dispute');
  const cleared=await steps(pending,[corrected,past,'"Hm."']);
  ok(cleared.state.purse.bits===500&&!cleared.state.table?.items.length,lang+' private correction survives unrelated chat');
  const spoken=await steps(pending,[t(lang,'I already paid for the food.','Ya está pagada la comida.'),past]);
  ok(spoken.state.purse.bits===500&&!spoken.state.table?.items.length,lang+' spoken correction');
  const mixed=await steps(inn,[t(lang,'Bring me a meal and a beer.','Tráeme una comida y una cerveza.'),corrected]);
  ok(mixed.state.table?.items.length===1&&mixed.state.table.items[0].kind==='ale',lang+' separate drink stays on order');
  const check=t(lang,'(Reverse the duplicate meal charge)','(Corrige el cobro duplicado de la comida)');
  const legacy=await steps(pending,[t(lang,'(Stay here.)','(Seguimos aquí.)'),past]);
  ok(legacy.response.delta.bits===-3,lang+' delivery after unrelated note reproduces the old debit');
  ok((await play(legacy.state,check)).response.delta.bits===0,lang+' no earlier payment, no credit');
  ok(!readTable(t(lang,'Bring the food I already paid for.','Tráeme la comida que ya pagué.')),lang+' past payment is not a fresh order');

  // Ask, order "two" of what was asked, chat, and the food comes by itself; the pudding last.
  let r = await steps(inn, [t(lang, '*to the waitress* "Do you have roast? And potatoes?"', '*a la moza* "¿tienes asado? ¿y papas?"')]);
  ok(r.state.purse.bits === 500 && !r.state.table.items.length, lang + ' asking what there is orders nothing');
  r = await steps(r.state, [t(lang, '"Bring us two, and bring me a dessert with honey."', '"tráenos dos. Y resérvame algún postre con miel"')]);
  ok(r.state.table.items.length === 2 && r.state.table.items[0].qty === 2 && r.state.purse.bits === 500, lang + ' the order is kept and not charged yet');
  ok(/2 × /.test(r.response.narration) && seen.resolution.table.event === 'ordered', lang + ' dishes and price are shown');
  r = await steps(r.state, [t(lang, '"You look lovely tonight."', '"Te ves hermosa esta noche."'), t(lang, '"I mean it."', '"Lo digo en serio."')]);
  ok(r.state.purse.bits === 480 && r.state.table.served.length === 1, lang + ' the roast comes in the middle of the talk and is paid then');
  ok(/arrives NOW/.test(buildPrompt('narrate', seen).turn) && r.response.delta.bits === -20, lang + ' the narrator is told to show it');
  r = await steps(r.state, ['"Mmm."', '"Ha."', '"Mmm."']);
  ok(r.state.purse.bits === 479 && !r.state.table.items.length && r.state.table.served.length === 2, lang + ' then the pudding');
  const after = await steps(r.state, ['"Mmm."', '"Ha."', '"Mmm."', '"Ha."']);
  ok(after.state.purse.bits === 479 && /servedAndPaid/.test(buildPrompt('narrate', seen).turn), lang + ' nothing is charged twice, and the DM knows it was served');
  ok(after.state.history.outcomes.some(o => /You pay/.test(o.text.en)), lang + ' the payment is on record');

  const order = t(lang, '"Bring us two beers and a stew."', '"Tráenos dos cervezas y un estofado."');
  const typed = (await play(inn, order)).state;
  // A purse that tracks its actual coins (after using the bank) pays too, and still adds up.
  for (const coins of [{ orsals: 0, anchors: 5, tides: 0, bits: 0 }, { orsals: 0, anchors: 0, tides: 49, bits: 10 }, { orsals: 0, anchors: 0, tides: 0, bits: 500 }]) {
    const tracked = structuredClone(inn); tracked.purse.coins = coins; validateState(tracked, E.world);
    const paid = (await steps(tracked, [order, '"Mmm."', '"Ha."'])).state, c = paid.purse.coins;
    ok(paid.purse.bits === 495 && c.orsals * 1000 + c.anchors * 100 + c.tides * 10 + c.bits === 495, lang + ' tracked coins add up after the meal: ' + JSON.stringify(c));
  }
  ok(typed.table.items.length === 2 && typed.table.items.find(d => d.kind === 'ale').qty === 2, lang + ' several things in one line');
  ok((await play(typed, t(lang, '"Bring us our order, please."', '"Tráenos el pedido, por favor."'))).state.purse.bits === 495, lang + ' asked for, it comes at once');
  r = await play(typed, t(lang, '"Cancel the order."', '"Cancela el pedido."')); ok(!r.state.table.items.length && r.state.purse.bits === 500, lang + ' cancelled for free');
  r = await play(typed, { type: 'choice', choiceId: E.affordances(typed).find(a => a.shopVerb === 'leave').id }); ok(!r.state.table && r.state.purse.bits === 500, lang + ' leaving first costs nothing');
  r = await play(typed, t(lang, '(is the food paid?)', '(¿ya está pagada la comida?)')); ok(r.state.table.items.length === 2 && r.state.purse.bits === 500, lang + ' a private question neither serves nor charges');
  const poor = structuredClone(inn); poor.purse.bits = 1; r = await play(poor, order); ok(!r.state.table?.items?.length && r.state.purse.bits === 1, lang + ' no order beyond the purse');
  r = await play(inn, t(lang, '"Bring us what we ordered."', '"Trae lo que pedimos."')); ok(!r.state.table?.items?.length && seen.resolution.table.event === 'none', lang + ' with nothing on record the server asks, never pretends');
  ok(!(await play(base, order)).state.table, lang + ' only where there is a table');

  reply = { narration: '...', speaker: null };
  for (const x of t(lang, ['"I want that in my mouth too."', '"Your sweet lips are my dessert."', '"I want to have dinner with you tomorrow."', '"Do not bring us beer."', '"We had a roast yesterday."'],
    ['"yo también quiero eso en mi boca"', '"mi postre serán tus dulces labios"', '"quiero una cena contigo mañana"', '"no nos traigas cerveza"', '"ponme los pies encima"', '"ayer comimos asado"', '"trae esos dulces labios"'])) {
    const q = await play(inn, x); ok(!q.state.table?.items?.length && q.state.purse.bits === 500, lang + ' not an order: ' + x);
  }
  reply = null;
}
const open = [{ kind: 'good', name: 'asado', qty: 2, price: 10 }];
ok(readTable('"una sola rebanada está bien"', { open }).qty === 1 && !readTable('"solo cinco? y yo pensando"', { open }), 'a number is corrected only when it is about the food');
const was = { purse: { bits: 500, coins: { orsals: 0, anchors: 5, tides: 0, bits: 0 } } }, now = { purse: { bits: 479, coins: { ...was.purse.coins } } };
settlePurseCoins(was, now); ok(coinTotal(now.purse.coins) === 479, 'a charge that forgets the coins never blocks a turn');
console.log(counter.count + ' table order assertions passed');
