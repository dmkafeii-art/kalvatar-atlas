// The pack: wearing, holding, healing, giving and selling, tapped or in the player's own words. All synthetic.
import { engine, CHARACTER } from './server-helpers.mjs';
import { createMockNarrator } from '../server/lib/narrator/mock.mjs';
import { epochAt } from '../server/lib/calendar.mjs';
import { diceRoller } from '../server/lib/rng.mjs';
import { validateState } from '../server/lib/state.mjs';
import { slotOf, equippedOf, readPack } from '../server/lib/pack.mjs';

const E = engine(), mock = createMockNarrator(), failed = []; let count = 0;
const ok = (pass, label) => { count++; if (!pass) failed.push(label); };
const silent = { ...mock, interpret() { throw new Error('model called to interpret'); }, narrate() { throw new Error('model called to narrate'); } };
const play = (state, a, narrator = silent) => E.playTurn({ state, action: typeof a === 'string' ? { type: 'free', text: a } : a, narrator, dice: diceRoller([10]) });
const tap = id => ({ type: 'choice', choiceId: id });
const row = re => E.world.lore.economy.priceList.find(r => re.test(r.item.en));
const own = (s, re, qty = 1) => { const r = row(re); s.inventory.push({ id: r.id, itemId: r.id, name: r.item, qty, source: r.ref, acquiredTurn: 0 }); return r.id; };
const custom = (s, n, en, es, kind = 'other') => { const id = 'custom:item:' + n; s.history.turns = Math.max(1, s.history.turns); s.inventory.push({ id, localId: id, itemId: null, name: { en, es }, qty: 1, source: 'alpha-inventory', acquiredTurn: 1, details: { kind, description: '', origin: '', acquisition: '', documentation: '', assessment: '' } }); return id; };
const fresh = lang => { const s = E.createState({ characterInput: CHARACTER, startId: 'goldwind', language: lang, epoch: epochAt(new Date('2026-12-14T15:00:00Z')) }); s.purse.bits = 100; return s; };
const act = (s, id) => E.affordances(s).find(a => a.id === id);
const reload = s => validateState(JSON.parse(JSON.stringify(s)), E.world);

// Names decide the place; look-alikes do not.
for (const [en, slot] of [['A cutlass', 'hand'], ['Halberd of the old watch', 'hand'], ['A mail shirt', 'armor'], ['An oilskin coat', 'coat'], ['Good boots', 'feet'], ['An oilskin pack', 'back'], ['A hooded lantern', 'off'], ['Plain iron ring', 'adorn'], ['Working clothes in oat-and-blue (shirt, trousers, jerkin)', 'outfit'], ['Powder and shot for twenty', null], ['Rope, fifty feet', null], ['A loaf of bread', null], ['Spare brass button', null]])
  ok(slotOf({ itemId: 'x', name: { en, es: '' } }) === slot, 'place of ' + en);

for (const lang of ['es', 'en']) {
  const es = lang === 'es', w = t => es ? t[0] : t[1];
  let s = fresh(lang);
  ok(equippedOf(s).feet && equippedOf(s).back && !equippedOf(s).hand, lang + ': boots and pack start on, hands empty');
  ok((await play(s, w(['Me quito las ' + s.inventory.find(i => slotOf(i) === 'feet').name.es.split(' ')[0], 'I take off my ' + s.inventory.find(i => slotOf(i) === 'feet').name.en.split(' ').pop()]))).state.equipment.feet === null, lang + ': shoes come off');
  let r = await play(s, w(['Desenvaino mi daga.', 'I draw my dagger.']));
  ok(equippedOf(r.state).hand === 'gear:dagger' && r.state.inventory.length === s.inventory.length && r.response.delta.equipment.hand === 'gear:dagger', lang + ': dagger in hand, nothing lost');
  ok(E.contextFor(r.state, { type: 'free', text: 'Hi' }, E.affordances(r.state), []).character.equipped.hand === w(['Daga sencilla', 'Plain dagger']), lang + ': the narrator knows what is in hand');
  ok(equippedOf(reload(r.state)).hand === 'gear:dagger', lang + ': survives a reload');
  ok(!(await play(r.state, w(['Guardo la daga', 'I sheathe the dagger']))).state.equipment.hand, lang + ': put away');
  ok(/llevas|already/u.test((await play(r.state, w(['Empuño la daga', 'I wield the dagger']))).response.narration), lang + ': already held');
  const bow = own(r.state, /horn-bow/), lantern = own(r.state, /hooded lantern/);
  s = (await play(r.state, tap('equip:' + lantern))).state; ok(equippedOf(s).hand && equippedOf(s).off === lantern, lang + ': a hand for each');
  s = (await play(s, tap('equip:' + bow))).state; ok(equippedOf(s).hand === bow && !equippedOf(s).off, lang + ': a bow takes both hands');
  s = (await play(s, tap('equip:' + lantern))).state; ok(!equippedOf(s).hand && equippedOf(s).off === lantern, lang + ': and gives them back');
  const h = custom(s, 1, 'Halberd', 'Alabarda'); s = (await play(s, w(['Empuño mi alabarda', 'I wield my halberd']))).state; ok(equippedOf(s).hand === h, lang + ': a restored possession can be held');
  s = (await play(s, tap('drop:' + h))).state; ok(!equippedOf(s).hand && !s.inventory.some(i => i.id === h), lang + ': what is gone is not in hand');

  // Healing: only when hurt, spent once.
  s = fresh(lang); const draught = own(s, /^A lesser healing/, 2);
  ok(act(s, 'use:' + draught).available === false, lang + ': no draught wasted while healthy');
  ok(/herido|not hurt/u.test((await play(s, w(['Bebo la poción menor', 'I drink the lesser draught']))).response.narration) , lang + ': told so in words');
  s.health.current = 1; s.health.conditions = ['wounded'];
  r = await play(s, w(['Me bebo la poción menor de curación', 'I drink the lesser healing draught']));
  ok(r.state.health.current === 1 + Math.ceil(s.health.max / 2) && !r.state.health.conditions.length && r.state.inventory.find(i => i.id === draught).qty === 1, lang + ': half the health back, one spent');

  // Selling: half the lowest price, in a port that trades in it; asking first when no price was named.
  s = fresh(lang); const sword = own(s, /^A cutlass/), rope = own(s, /^Rope/), coats = own(s, /^An oilskin coat/, 3);
  r = await play(s, w(['Vendo el alfanje', 'I sell the cutlass']));
  ok(r.state.purse.bits === 100 && r.state.inventory.some(i => i.id === sword) && /5/u.test(r.response.narration), lang + ': an offer first: ' + r.response.narration);
  ok(!(await play((await play(r.state, tap('stow:gear:pack'))).state, tap('look'), mock)).state.history.sellOffer, lang + ': the offer does not linger');
  r = await play(r.state, w(['Trato hecho.', 'Deal.'])); ok(r.state.purse.bits === 600 && !r.state.inventory.some(i => i.id === sword) && r.response.delta.bits === 500, lang + ': sold once for half');
  ok((await play(r.state, w(['Sí', 'Yes']), mock)).state.purse.bits === 600, lang + ': a second yes sells nothing');
  ok((await play(s, w(['Vendo el alfanje por 5 anclas', 'I sell the cutlass for 5 anchors']))).state.purse.bits === 600, lang + ': a fair price named is a sale');
  ok((await play(s, w(['Vendo el alfanje por 9 anclas', 'I sell the cutlass for 9 anchors']))).state.purse.bits === 100, lang + ': too high a price is not');
  ok((await play(s, tap('sell:' + coats + ':all'))).state.purse.bits === 145, lang + ': the whole stack');
  ok(!act(s, 'sell:' + rope) && /nadie|Nobody/u.test((await play(s, w(['Vendo la cuerda', 'I sell the rope']))).response.narration), lang + ': no buyer here for rope');
  ok(!E.affordances(s).some(a => a.id === 'sell:gear:dagger'), lang + ': personal odds and ends have no market price');
  const krysta = custom(s, 2, 'Raw krysta', 'Krysta en bruto', 'krysta'); ok(!E.affordances(s).some(a => a.item === krysta && ['sell', 'give', 'drop'].includes(a.kind)), lang + ': krysta stays with the licensed broker');
  const inn = (await play(fresh(lang), tap('shop:inn'))).state; own(inn, /^A cutlass/); ok(!E.affordances(inn).some(a => a.kind === 'sell'), lang + ': an inn is no market');

  // Healers: only when hurt, at the published price, paid once.
  const p = fresh(lang); ok(!E.affordances(p).some(a => a.kind === 'service'), lang + ': no healer for the healthy');
  p.health.current = 1; p.health.conditions = ['wounded'];
  r = await play(p, w(['Busco un médico', 'I need a physician'])); ok(r.state.purse.bits === 100 && r.state.health.current === 1, lang + ': asking for a physician costs nothing');
  r = await play(p, w(['Pago al médico', 'I pay the physician'])); ok(r.state.purse.bits === 90 && r.state.health.current > 1 && !r.state.health.conditions.length, lang + ': a Tide to the physician');
  ok(act(p, 'healer:surgeon').price === 100 && !act(p, 'healer:village'), lang + ': surgeon for wounds, no village healer in Goldwind');
  p.purse.bits = 3; ok(!act(p, 'healer:physician').available && (await play(p, w(['Pago al médico', 'I pay the physician']))).state.purse.bits === 3, lang + ': no credit');

  // Giving is remembered, never affection by itself.
  const host = inn.history.publicInn, name = inn.npcs[host].name[lang].split(' ')[0];
  r = await play(inn, w(['Le doy la daga a ' + name, 'I give the dagger to ' + name]));
  ok(!r.state.inventory.some(i => i.id === 'gear:dagger') && /dagger/iu.test(r.state.npcs[host].memory.at(-1).text) && r.state.npcs[host].relationship.affection === inn.npcs[host].relationship.affection, lang + ': given and remembered');

  // Anything richer than one plain act belongs to the story.
  for (const t of es ? ['¿Vendo la daga?', 'Desenvaino la daga y ataco al guardia', 'Uso la daga para abrir la caja', 'Vendo mi alma', 'Me pongo nervioso', 'Guardo silencio', 'Tomo asiento', 'No guardo la daga'] : ['Should I sell the dagger?', 'I draw the dagger and attack the guard', 'I use the dagger to pry the box', 'I sell my soul', 'I give up', 'I wear a smile', 'I draw a map', 'I take off running'])
    ok(!readPack(t, fresh(lang).inventory, []), lang + ': left to the story: ' + t);
  const v = E.playerView(s); ok(v.pack.slots.length === 8 && v.pack.items['gear:dagger'].actions.includes('equip:gear:dagger') && v.pack.items[sword].category === 'arms', lang + ': the screen gets places and actions');
  ok(!E.contextFor(s, { type: 'free', text: 'Hi' }, E.affordances(s), []).affordances.some(a => ['equip', 'stow', 'sell', 'give', 'drop', 'use'].includes(a.kind)), lang + ': pack chores are not offered to the model');
}
// Saves: absent, stale or forged equipment.
{ const s = fresh('en'); ok(reload(s).equipment === undefined, 'older saves open as they are');
  s.equipment = { hand: 'gone' }; ok(equippedOf(reload(s)).hand === null, 'a missing item is simply not held');
  for (const bad of [{ tail: 'gear:dagger' }, { hand: 7 }, [], 'x']) { let refused = false; try { reload({ ...s, equipment: bad }); } catch { refused = true; } ok(refused, 'refuses ' + JSON.stringify(bad)); } }
if (failed.length) { console.error('FAILED ' + failed.length + '/' + count + '\n- ' + failed.join('\n- ')); process.exit(1); }
console.log(count + ' pack checks passed');
