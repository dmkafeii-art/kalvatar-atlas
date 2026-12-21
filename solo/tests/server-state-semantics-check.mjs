// State and action semantics after the living-conversation review (issue #95, P0). Synthetic data only.
// Typed purchases, meals, work and changes have the same engine effects as the equivalent buttons and are
// never charged twice; meals eaten at a table are not carried; nobody comes along without agreement;
// repeated searches lead somewhere; later work stages are kept; recipients are the person actually named.
import { engine, CHARACTER, makeCounter } from './server-helpers.mjs';
import { createMockNarrator } from '../server/lib/narrator/mock.mjs';
import { epochAt } from '../server/lib/calendar.mjs';
import { diceRoller } from '../server/lib/rng.mjs';
import { editContact } from '../server/lib/contacts.mjs';

const E = engine(), mock = createMockNarrator(), counter = makeCounter(), ok = counter.assert;
const play = (state, action, narrator = mock) => E.playTurn({ state, action: typeof action === 'string' ? { type: 'choice', choiceId: action } : action, narrator, dice: diceRoller([15, 15, 15]) });
const picks = id => ({ ...mock, async interpret() { return { proposal: { affordance: id, intent: 'scripted pick', check: null }, usage: {} }; } });
const free = text => ({ type: 'free', text });
const fresh = lang => E.createState({ characterInput: CHARACTER, startId: 'goldwind', language: lang, epoch: epochAt(new Date('2026-12-14T15:00:00Z')) });
const held = (s, id) => s.inventory.find(i => i.id === id)?.qty || 0;
const MEAL = 'pl-1-4', ALE = 'pl-1-7';
const L = (lang, en, es) => lang === 'en' ? en : es;

// ---------------------------------------------------------------- typed purchases = buttons, once
for (const lang of ['en', 'es']) {
  const s = fresh(lang);
  const twice = (await play((await play(s, 'buy:' + MEAL)).state, 'buy:' + MEAL)).state;
  for (const text of [L(lang, 'I buy two meals', 'Compro dos comidas'), L(lang, 'I buy 2 common-table meals', 'Compro 2 comidas de mesa común')]) {
    const r = await play(s, free(text));
    ok(r.state.purse.bits === twice.purse.bits && held(r.state, MEAL) === held(twice, MEAL), `${lang} "${text}" = pressing Buy twice`);
  }
  const r = await play(s, free(L(lang, 'I buy two mugs of small ale', 'Compro dos jarras de cerveza')));
  ok(r.state.purse.bits === s.purse.bits - 2 && held(r.state, ALE) === 2, `${lang}: two mugs of ale, 2 Bits, carried`);
  const again = await play(r.state, free(L(lang, 'I pay for the ale', 'Pago la cerveza')));
  ok(again.state.purse.bits === r.state.purse.bits, `${lang}: paying again for goods already bought charges nothing`);
  const quote = await play(s, free(L(lang, 'How much for two meals?', '¿Cuánto cuestan dos comidas?')));
  ok(quote.state.purse.bits === s.purse.bits && /6/.test(quote.response.narration + JSON.stringify(quote.response.action?.label)), `${lang}: a quote for two names the total and charges nothing`);
  const asked = await play(s, free(L(lang, 'I ask Oswin for directions', 'Le pido indicaciones a Oswin')));
  ok(asked.state.purse.bits === s.purse.bits && asked.response.action?.kind !== 'buy', `${lang}: "ask for"/"pido" without goods is not a purchase`);
}

// ---------------------------------------------------------------- meals at the table are not carried
for (const lang of ['en', 'es']) {
  const s = fresh(lang);
  for (const text of [
    L(lang, 'I order two common-table meals, one for me and one for Nell, and we eat at the table', 'Pido dos comidas de mesa común, una para mí y otra para Nell, y comemos en la mesa'),
    L(lang, 'I buy two meals and we eat them here', 'Compro dos comidas y las comemos aquí'),
    L(lang, 'I order meals for both of us', 'Pido comida para los dos'),
  ]) {
    const r = await play(s, free(text));
    ok(r.state.purse.bits === s.purse.bits - 6 && held(r.state, MEAL) === 0, `${lang} "${text}": two meals paid once and eaten, none carried`);
  }
  const toGo = await play(s, free(L(lang, 'I order two meals to go', 'Pido dos comidas para llevar')));
  ok(toGo.state.purse.bits === s.purse.bits - 6 && held(toGo.state, MEAL) === 2, `${lang}: food to go is carried`);
  const bought = await play(s, free(L(lang, 'I buy two meals', 'Compro dos comidas')));
  ok(held(bought.state, MEAL) === 2, `${lang}: buying (not ordering, not eating) keeps the meals`);
  for (const text of [L(lang, 'We eat both meals', 'Comemos las dos comidas'), L(lang, 'We eat the meals', 'Nos comemos las comidas')]) {
    const r = await play(bought.state, free(text));
    ok(held(r.state, MEAL) === 0 && r.state.purse.bits === bought.state.purse.bits, `${lang} "${text}": both eaten, nothing charged`);
  }
  const one = await play(bought.state, free(L(lang, 'I eat my common-table meal', 'Me como mi comida de mesa común')));
  ok(held(one.state, MEAL) === 1, `${lang}: eating one leaves the other as a deliberate leftover`);
  const spoken = await play(s, free(L(lang, '"I order two meals and we eat them here," I say', '"Pido dos comidas y las comemos aquí", digo')));
  ok(spoken.state.purse.bits === s.purse.bits, `${lang}: an order in quotes is dialogue, nothing charged`);
}

// ---------------------------------------------------------------- a named recipient's breakfast and the player's own ration
for (const lang of ['en', 'es']) {
  let s=(await play(fresh(lang),'move:sentinel-docks')).state;
  s=(await play(s,'meet:local:nell')).state;
  s.purse.bits=7;
  const rationCount=state=>state.inventory.find(i=>i.localId==='gear:rations')?.qty||0;
  const order=L(lang,'I want to buy Nell a decent breakfast and eat my own travel rations','Quiero comprarle a Nell un desayuno decente y comer mis propias raciones de viaje');
  const single=L(lang,'I buy a decent breakfast for Nell','Compro un desayuno decente para Nell');
  const assertReceipt=(r,before)=> {
    ok(r.response.action.id==='meal:with-ration:local:nell'&&r.state.purse.bits===before.purse.bits-3&&rationCount(r.state)===rationCount(before)-1&&held(r.state,MEAL)===held(before,MEAL),lang+': breakfast served to Nell, one payment, one personal ration, no carried meal');
    ok(/Nell/.test(r.response.narration)&&r.record.calls.length===0,lang+': truthful local receipt without an AI call');
  };
  assertReceipt(await play(s,free(order)),s);
  const ooc=await play(s,free('('+order+')'));
  ok(ooc.response.action.kind==='ooc'&&ooc.state.purse.bits===7&&rationCount(ooc.state)===rationCount(s)&&ooc.response.delta.minutes===0&&ooc.response.choices.some(x=>x.id==='meal:with-ration:local:nell'),lang+': GM clarification offers a real confirmation without spending');
  assertReceipt(await play(ooc.state,'meal:with-ration:local:nell'),ooc.state);
  const just=await play(s,free(single));
  ok(just.response.action.id==='meal:for:local:nell'&&just.state.purse.bits===4&&rationCount(just.state)===rationCount(s),lang+': buying only her breakfast leaves own rations alone');
  const poor=structuredClone(s);poor.purse.bits=2;
  const cannot=await play(poor,free(order));
  ok(cannot.state.purse.bits===2&&rationCount(cannot.state)===rationCount(poor)&&cannot.response.action.id==='look:meal-order',lang+': insufficient money never consumes food');
  const empty=structuredClone(s);empty.inventory=empty.inventory.filter(i=>i.localId!=='gear:rations');
  const noRation=await play(empty,free(order));
  ok(noRation.state.purse.bits===7&&noRation.response.action.id==='look:meal-order'&&noRation.response.choices.some(x=>x.id==='meal:for:local:nell'),lang+': no ration means no charge; meal alone remains an explicit option');
  const away=(await play(s,'move:old-quarter')).state;
  const absent=await play(away,free(single));
  ok(absent.state.purse.bits===away.purse.bits&&absent.response.action.id==='look:meal-order',lang+': absent recipient not charged');
  const quote=await play(s,free(L(lang,'How much is a decent breakfast for Nell?','¿Cuánto cuesta un desayuno decente para Nell?')));
  ok(quote.state.purse.bits===7&&rationCount(quote.state)===rationCount(s),lang+': price inquiry never purchases');
}

// ---------------------------------------------------------------- work stages are kept
for (const lang of ['en', 'es']) {
  const s = (await play(fresh(lang), 'move:commons-harbor')).state;
  const hour = (await play(s, 'work:hour')).state, two = (await play(hour, 'work:hour')).state;
  for (const text of [L(lang, 'I work for an hour and then another hour', 'Trabajo una hora y luego otra hora'), L(lang, 'I work an hour, then I work another hour', 'Trabajo una hora, luego trabajo otra hora')]) {
    const r = await play(s, free(text));
    ok(r.state.purse.bits === two.purse.bits && r.response.delta.minutes === 120 && r.response.action.steps?.length === 2, `${lang} "${text}": both shifts worked and paid, as two button presses`);
  }
  const r = await play(s, free(L(lang, 'I work two hours, eat my rations, then work two more hours', 'Trabajo dos horas, como mis raciones y luego trabajo otras dos horas')));
  ok(r.state.purse.bits === s.purse.bits + 4 && r.response.action.steps?.map(x => x.kind).join() === 'work,consume,work', `${lang}: work, a meal break and the second shift`);
}

// ---------------------------------------------------------------- nobody comes along without agreement
for (const lang of ['en', 'es']) {
  let s = (await play(fresh(lang), 'move:sentinel-docks')).state;
  s = (await play(s, 'meet:local:nell')).state;
  for (const text of [L(lang, 'I go to the Old Quarter with Nell', 'Voy al Barrio Viejo con Nell'), L(lang, 'Nell, come with me to the Old Quarter', 'Nell, acompáñame al Barrio Viejo')]) {
    const r = await play(s, free(text), picks('move:old-quarter'));
    ok(r.state.location.siteId === 'sentinel-docks' && r.response.action?.id === 'talk:local:nell' && !r.state.party.companions.length, `${lang} "${text}": Nell answers; nobody leaves, nobody is recruited`);
  }
  const alone = await play(s, free(L(lang, 'I go to the Old Quarter', 'Voy al Barrio Viejo')));
  ok(alone.state.location.siteId === 'old-quarter' && alone.state.npcs['local:nell'].siteId === 'sentinel-docks', `${lang}: walking alone still walks`);
  s.npcs['local:nell'].relationship.trust = 3;
  const party = (await play(s, 'recruit:local:nell')).state;
  const together = await play(party, free(L(lang, 'I go to the Old Quarter with Nell', 'Voy al Barrio Viejo con Nell')), picks('move:old-quarter'));
  ok(together.state.location.siteId === 'old-quarter' && together.state.party.companions.includes('local:nell'), `${lang}: an agreed companion comes along`);
}

// ---------------------------------------------------------------- repeated searches lead somewhere
for (const lang of ['en', 'es']) {
  let s = fresh(lang);
  editContact(s, E.world, { name: 'Mara Quill', kind: 'friend', role: 'Traveler', notes: 'A synthetic test acquaintance', lead: '' });
  s = (await play(s, 'search:local:contact:1')).state;
  const lead = s.personalContacts[0].siteId;
  ok(s.personalContacts[0].stage === 'lead' && lead !== s.location.siteId, `${lang}: the first search gives a lead elsewhere`);
  for (const text of [L(lang, 'I look for Mara Quill', 'Busco a Mara Quill'), L(lang, 'I search for Mara again', 'Busco a Mara otra vez')]) {
    const r = await play(s, free(text));
    ok(r.response.action?.id === 'move:' + lead && r.state.location.siteId === lead, `${lang} "${text}": searching again walks to the lead`);
  }
  const there = (await play(s, free(L(lang, 'I look for Mara Quill', 'Busco a Mara Quill')))).state;
  const met = await play(there, free(L(lang, 'I look for Mara Quill', 'Busco a Mara Quill')));
  ok(met.state.personalContacts[0].stage === 'met', `${lang}: and there the search finds her`);
}

// ---------------------------------------------------------------- recipients are the person named
for (const lang of ['en', 'es']) {
  let s = (await play(fresh(lang), 'move:hunters-lodge')).state;
  for (const id of ['meet:canon:emma-lindholm', 'meet:canon:andy-lodge-clerk', 'talk:canon:emma-lindholm']) s = (await play(s, id)).state;
  ok(s.history.focus === 'canon:emma-lindholm', `${lang}: talking with Emma`);
  for (const text of [L(lang, 'I hand my papers to Andy', 'Le entrego mis papeles a Andy'), L(lang, 'I give the coin to the clerk', 'Le doy la moneda al escribiente de la logia')]) {
    const r = await play(s, free(text), picks('talk:canon:emma-lindholm'));
    ok(r.response.action?.id === 'talk:canon:andy-lodge-clerk', `${lang} "${text}": Andy, not the current interlocutor (${r.response.action?.id})`);
  }
  const r = await play(s, free(L(lang, 'What do you think, Emma?', '¿Qué opinas, Emma?')), picks('talk:canon:emma-lindholm'));
  ok(r.response.action?.id === 'talk:canon:emma-lindholm', `${lang}: speaking to Emma stays with Emma`);
}

console.log(counter.count + ' state semantics assertions passed (purchases, meals, work stages, company, searches, recipients; EN/ES)');
