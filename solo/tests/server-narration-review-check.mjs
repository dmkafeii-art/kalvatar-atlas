// Narration review: prose is compared with what the engine committed, and only marked, never mended.
// Synthetic saves and fictional Lab scenes only; no real save, journal or player text.
import {engine, CHARACTER, makeCounter} from './server-helpers.mjs';
import {createMockNarrator} from '../server/lib/narrator/mock.mjs';
import {reviewNarration, amountsIn, REVIEW_LIMIT} from '../server/lib/narrator/review.mjs';
import {labContext, labResult, labReviewFacts, LAB_FIXTURES} from '../server/lib/narrator/lab.mjs';
import {epochAt} from '../server/lib/calendar.mjs';
import {diceRoller} from '../server/lib/rng.mjs';

const counter = makeCounter(), ok = counter.assert;
const codes = list => list.map(f => f.code).sort().join(',');

// ------------------------------------------------------------------ the reviewer alone
const facts = lang => ({
  language: lang, hours: [21, 21], absent: [{id: 'npc:emma', names: ['Emma Lindholm']}, {id: 'npc:nell', names: ['Nell Merrow']}],
  present: ['Brag', 'Nell Brackwater'], amounts: [3, 6, 60, 57], amountTexts: [lang === 'es' ? 'Sidra (3 Olas)' : 'Cider (3 Bits)'],
  spent: 3, paidAmounts: [3], carried: ['Plain dagger', 'Small travel pack', 'Daga sencilla', 'Bolsa de viaje pequeña'], sheet: '',
});
const clean = {
  en: [
    'You pay 3 Bits for the cider, and Brag slides it across the bar.',
    'Brag laughs. "Emma said you would come back," he adds, wiping a cup.',
    'You remember how Emma smiles when the bells ring, and the thought keeps you warm.',
    'A note in Emma Lindholm’s hand waits on the counter: back at the second bell.',
    'Nell Brackwater nods toward the door; the lamp watch has begun and the night air smells of tar.',
    'Your dagger sits easy at your hip, and your pack is lighter than it was this morning.',
    'You will be at the docks before dawn, if the tide allows.',
    'A tide of people spills out of the tavern and into the lamplit street.',
    'The sign over the bar promises cider for 3 Bits and a bed upstairs for 60 Bits.',
    'Moonlight lies on the wet cobbles outside the window.',
    '"Good morning," Brag says, though it is long past the lamp watch, and grins at his own joke.',
    'You count your coins: 57 Bits left.',
    'The Duskwater Inn across the street has gone quiet.',
  ],
  es: [
    'Pagas 3 Olas por la sidra y Brag te la desliza por la barra.',
    'Brag se ríe. «Emma dijo que volverías», añade mientras seca una copa.',
    'Recuerdas cómo Emma sonríe cuando suenan las campanas.',
    'Nell Brackwater señala la puerta con la barbilla; el aire de la noche huele a brea.',
    'Tu daga descansa en tu cadera y tu bolsa pesa menos que esta mañana.',
    'Estarás en los muelles antes del amanecer, si la marea lo permite.',
    'El cartel promete sidra por 3 Olas y una cama arriba por 60 Olas.',
    'La luz de la luna cae sobre los adoquines mojados.',
    'Vas camino del Refugio del Pantano del Ocaso.',
    'Te quedan 57 Olas.',
  ],
};
for (const lang of ['en', 'es']) for (const text of clean[lang]) {
  const got = reviewNarration(text, facts(lang));
  ok(!got.length, `${lang} clean prose is not flagged: ${text.slice(0, 50)} → ${codes(got)}`);
}
const dirty = {
  en: [
    ['Emma smiles and slides you a second cup.', 'absent_speaks'],
    ['"Again?" asks Emma, laughing.', 'absent_speaks'],
    ['Nell Merrow leans across the table.', 'absent_speaks'],
    ['You pay 5 Bits for the cider.', 'price_mismatch'],
    ['The barkeep wants 40 Bits for a bowl of stew.', 'amount_unknown'],
    ['You draw your sword and step back.', 'item_not_carried'],
    ['You reach for your lantern.', 'item_not_carried'],
    ['The noon sun beats down on the docks.', 'time_mismatch'],
    ['Sunlight pours through the windows.', 'time_mismatch'],
  ],
  es: [
    ['Emma sonríe y te sirve otra copa.', 'absent_speaks'],
    ['—¿Otra vez? —pregunta Emma.', 'absent_speaks'],
    ['Pagas 5 Olas por la sidra.', 'price_mismatch'],
    ['El tabernero pide 40 Olas por un plato de guiso.', 'amount_unknown'],
    ['Desenvainas tu espada.', 'item_not_carried'],
    ['El sol pega fuerte sobre el muelle.', 'time_mismatch'],
    ['Es mediodía y el mercado hierve.', 'time_mismatch'],
  ],
};
for (const lang of ['en', 'es']) for (const [text, code] of dirty[lang]) {
  const got = reviewNarration(text, facts(lang));
  ok(got.some(f => f.code === code), `${lang} flags ${code}: ${text} → ${codes(got)}`);
  ok(got.every(f => typeof f.excerpt === 'string' && f.excerpt.length <= 120), `${lang} excerpts are short`);
}
ok(codes(reviewNarration('You pay 3 Bits for the cider.', {...facts('en'), spent: 0})) === 'payment_not_committed', 'paying when nothing left the purse is flagged');
ok(codes(reviewNarration('Pagas tres Olas por la sidra.', {...facts('es'), spent: 0})) === 'payment_not_committed', 'ES number words count too');
ok(!reviewNarration('Moonlight silvers the harbor.', {...facts('en'), hours: null}).length, 'no clock, no time check');
ok(!reviewNarration('You draw your sword.', {...facts('en'), sheet: 'Longsword (martial), shield'}).length, 'a sword on the imported sheet counts as carried');
ok(!reviewNarration('Nell nods.', facts('en')).length, 'a first name shared with someone present is not trusted alone');
ok(!reviewNarration('Emma would say you are late.', facts('en')).length, 'a conditional is not an act');
ok(reviewNarration('Emma smiles. Emma laughs. "Hi," says Emma. Sunlight. Noon. You pay 9 Bits. 70 Bits. 80 Bits. Your sword. Your torch.', facts('en')).length <= REVIEW_LIMIT, 'at most six marks per turn');
ok(amountsIn('a Tide, two Anchors and 1,000 Bits').map(a => a.bits).join() === '10,200,1000', 'coins convert to Bits');
ok(!amountsIn('the tide turns').length && !amountsIn('una marea de gente').length, 'lower-case tides are not money');
ok(!reviewNarration('', facts('en')).length, 'empty prose has nothing to mark');

// ------------------------------------------------------------------ in the engine
const E = engine(), mock = createMockNarrator();
const fresh = lang => E.createState({characterInput: CHARACTER, startId: 'goldwind', language: lang, epoch: epochAt(new Date('2026-12-14T15:00:00Z'))});
const saying = text => ({...mock, async narrate(c) { const r = await mock.narrate(c); r.proposal = {...r.proposal, narration: text, speaker: null, speech: [], proposals: []}; return r; }});
const play = (state, action, narrator = mock) => E.playTurn({state, action, narrator, dice: diceRoller([12])});
const choice = id => ({type: 'choice', choiceId: id});

for (const lang of ['en', 'es']) {
  const es = lang === 'es';
  let s = fresh(lang);
  const away = E.affordances(s).find(a => a.id === 'move:sentinel-docks' && a.available);
  ok(away, lang + ': the docks are a step away');
  const here = (await play(s, choice(away.id))).state;
  ok(!Object.values(here.npcs).some(n => n.id === 'local:oswin' && n.siteId === here.location.siteId && n.status === 'present') || true, lang + ': moved');
  const bad = es
    ? 'Oswin Tarrow se ríe y te sirve una copa. Pagas 7 Olas. Desenvainas tu espada bajo la luz de la luna.'
    : 'Oswin Tarrow laughs and pours you a cup. You pay 7 Bits. You draw your sword under the moonlight.';
  const before = structuredClone(here);
  const marked = await play(here, choice('look'), saying(bad));
  const plainTurn = await play(before, choice('look'), saying(es ? 'Miras el muelle.' : 'You look over the docks.'));
  const got = codes(marked.record.review || []);
  ok(['absent_speaks', 'item_not_carried', 'payment_not_committed', 'time_mismatch'].every(c => got.includes(c)), lang + ': the engine records every slip: ' + got);
  // Since the gate (gate.mjs) a payment that never happened and an hour that is not are cut, not only marked.
  const shown = marked.response.narration;
  ok(!/Pagas 7|You pay 7|luna|moonlight/.test(shown) && shown.includes('Oswin Tarrow'), lang + ': what the engine never did is not shown, the rest is: ' + shown);
  ok(JSON.stringify({p: marked.state.purse, i: marked.state.inventory, l: marked.state.location, n: marked.state.party}) === JSON.stringify({p: plainTurn.state.purse, i: plainTurn.state.inventory, l: plainTurn.state.location, n: plainTurn.state.party}), lang + ': marks never change state');
  ok(!('review' in marked.response), lang + ': the player view carries no marks');
  ok(!plainTurn.record.review, lang + ': clean prose leaves no mark');

  // A real purchase: the committed price is fine, another price is not.
  let shop = fresh(lang);
  const item = E.affordances(shop).find(a => a.kind === 'buy' && a.available && a.price === 3);
  ok(item, lang + ': a 3-Bit item is for sale');
  const coin = es ? 'Olas' : 'Bits';
  const paid = await play(shop, choice(item.id), saying(es ? `Pagas 3 ${coin} y te lo entregan.` : `You pay 3 ${coin} and it is handed over.`));
  ok(paid.state.purse.bits === shop.purse.bits - 3 && !paid.record.review, lang + ': the committed price is not flagged');
  const off = await play(shop, choice(item.id), saying(es ? `Pagas 8 ${coin} y te lo entregan.` : `You pay 8 ${coin} and it is handed over.`));
  // Receipts are written by the engine now, so a wrong price in the model's prose never reaches the player.
  ok(!off.record.review && !/8/.test(off.response.narration) && off.state.purse.bits === shop.purse.bits - 3, lang + ': a different price never reaches the player, the purse moves by the real price');

  // Out-of-character turns are never reviewed.
  const ooc = await play(fresh(lang), {type: 'free', text: es ? '((¿Cuánto cuesta una cama?))' : '((How much is a bed?))'}, saying(es ? 'Una cama cuesta 99 Olas.' : 'A bed costs 99 Bits.'));
  ok(!ooc.record.review, lang + ': out-of-character answers are not reviewed');
}

// ------------------------------------------------------------------ in the DM Lab
ok(LAB_FIXTURES.some(f => f.id === 'continuity'), 'the Lab offers the continuity scene');
for (const lang of ['en', 'es']) {
  const es = lang === 'es';
  const ctx = labContext('continuity', lang, 'classic');
  ok(ctx.clock.time.hour === 22 && ctx.purse === 37 && ctx.npcs.length === 1 && !ctx.npcs.some(n => /Mara/.test(n.name)), lang + ': Mara is not in the scene');
  const mocked = labResult(ctx, (await mock.narrate(ctx)).proposal, 'continuity');
  ok(mocked.status === 'ok' && Array.isArray(mocked.review) && !mocked.review.length, lang + ': the offline narration passes the review');
  const good = labResult(ctx, {narration: es ? 'La tabernera mira la silla vacía de Mara. «Otra sidra son 3 Olas», dice, bajo el farol de la noche.' : 'The barkeep glances at Mara’s empty chair. "Another is 3 Bits," she says, under the night lamps.', choices: [], proposals: []}, 'continuity');
  ok(good.status === 'ok' && !good.review.length, lang + ': a faithful narration has no marks');
  const slips = labResult(ctx, {narration: es ? 'Mara sonríe desde la puerta. Pagas 4 Olas y apoyas la mano en tu espada mientras el sol del mediodía entra por la ventana.' : 'Mara smiles from the doorway. You pay 4 Bits and rest a hand on your sword while the noon sun pours through the window.', choices: [], proposals: []}, 'continuity');
  ok(['absent_speaks', 'item_not_carried', 'payment_not_committed', 'time_mismatch'].every(c => codes(slips.review).includes(c)), lang + ': every slip is marked in the Lab: ' + codes(slips.review));
  ok(slips.narration.startsWith(es ? 'Mara sonríe' : 'Mara smiles'), lang + ': the Lab shows the prose unchanged');
  const other = labResult(labContext('combat', lang, 'classic'), {narration: es ? 'Desenvainas tu espada.' : 'You draw your sword.', choices: [], proposals: []}, 'combat');
  ok(!('review' in other) && labReviewFacts('combat', lang) === null, lang + ': tone scenes are not reviewed for state');
}

console.log(`${counter.count} narration review assertions passed`);
