// Notes on somebody the player already knows, and a secret between two of them that the DM lets show little by little.
import { engine, CHARACTER, makeCounter } from './server-helpers.mjs';
import { diceRoller } from '../server/lib/rng.mjs';
import { epochAt } from '../server/lib/calendar.mjs';
import { normalizeNarrative } from '../character.mjs';
import { isYoung, romancePossible } from '../server/lib/romance.mjs';
import { editContact } from '../server/lib/contacts.mjs';
import { editNote, editTie, editBondDate, canTie, tieRule, settleTie, tiesView, restoreTies, validateSecretTies } from '../server/lib/secret-ties.mjs';
import { buildPrompt, estimateTokens } from '../server/lib/narrator/prompt.mjs';
import { validateState } from '../server/lib/state.mjs';
import './server-personal-promises-check.mjs';

const E = engine(), counter = makeCounter(), ok = counter.assert, NELL = 'local:nell', MERIT = 'local:scene:7', KID = 'local:didi';
let seen = null, reply = {};
const narrator = { id: 'script', live: false,
  async interpret() { return { proposal: { affordance: null, intent: 'test', check: null }, usage: {} }; },
  async narrate(ctx) { seen = ctx; return { proposal: { speaker: null, choices: [], proposals: [], summary: 'x', narration: 'The kettle sings.', ...reply }, usage: {} }; } };
const play = (state, action) => { seen = null; return E.playTurn({ state: structuredClone(state), action: typeof action === 'string' ? { type: 'free', text: action } : action, narrator, dice: diceRoller([10, 10, 10]) }); };
const throws = (f, m) => { let e = null; try { f(); } catch (x) { e = x; } ok(e, m); return e; };
for (const lang of ['en', 'es']) {
  const t = (en, es) => lang === 'es' ? es : en;
  let s = E.createState({ characterInput: CHARACTER, startId: 'goldwind', language: lang, origin: {}, epoch: epochAt(new Date('2026-12-19T15:00:00Z')) });
  const nell = s.npcs[NELL]; s.location = { placeId: nell.placeId, siteId: nell.siteId }; nell.met = true;
  s.preferences = normalizeNarrative({ rating: 'mature', romance: 'private', adultPlayer: true, adultCharacter: true, topics: { npcRomance: true } });
  nell.status = 'companion'; s.party.companions.push(NELL); nell.bond = { stage: 'together', since: 1, moments: 0 };
  // As the household brings her in: by name, with her place in the family.
  s.npcs[MERIT] = { ...structuredClone(nell), id: MERIT, name: { en: 'Merit', es: 'Merit' }, role: { en: "Didi's sister", es: 'Hermana de Didi' }, memory: [], bond: undefined, status: 'present' }; delete s.npcs[MERIT].bond;
  s.npcs[KID] = { ...structuredClone(s.npcs[MERIT]), id: KID, name: { en: 'Didi', es: 'Didi' }, role: { en: 'guide', es: 'guía' }, status: 'away' };
  validateState(s, E.world);
  ok(!isYoung(s, s.npcs[MERIT]) && isYoung(s, s.npcs[KID]), lang + ' the sister is an adult');
  {
    const saved=structuredClone(s),date={id:NELL,stage:'together',since:1};
    saved.npcs[NELL].bond.since=4;
    const before=structuredClone(saved);
    editBondDate(saved,date,4);
    before.npcs[NELL].bond.since=1;
    ok(JSON.stringify(saved)===JSON.stringify(before),lang+' date is the only change');
    validateState(JSON.parse(JSON.stringify(saved)),E.world);
    for(const bad of [{since:0},{since:5},{since:1.5},{stage:'married'},{id:MERIT},{id:KID},{id:'missing'}])
      throws(()=>editBondDate(saved,{...date,...bad},4),lang+' invalid date, stage or partner');
    saved.preferences.romance='off';
    throws(()=>editBondDate(saved,date,4),lang+' unavailable bond is protected');
  }
  // A change of speaker in the middle of an inn conversation. The person
  // taking the others shopping is not the keeper, buyer or passenger.
  {
    const group=structuredClone(s);
    for(const id of [MERIT,KID]){group.npcs[id].status='companion';group.party.companions.push(id);}
    const inn=(await play(group,{type:'choice',choiceId:'shop:inn'})).state;
    inn.history.focus=inn.history.publicInn;
    inn.purse.bits=1000;
    const request=t('"I am sure we can agree on a figure." *I look at Nell and Didi* "My love... would you take Merit shopping for clothes for the meetings? Take Didi too and the three of you can buy dresses and shoes."',
      '"estoy seguro que podemos encontrar una cifra que funcione." *miro a Nell y a Didi* "mi amor... llevarías a Merit a comprar ropa para las reuniones? llevate a Didi tambien y las tres pueden comprarse algunos vestidos y zapatos."');
    reply={speaker:NELL,narration:t('Nell turns to Merit. “Would you like to go with me?”','Nell se vuelve hacia Merit. “¿Te gustaría venir conmigo?”')};
    for(const line of [request,t('Nell, could you take Merit shopping for shoes?', 'Nell, ¿podrías llevar a Merit a comprar zapatos?')]){
      const result=await play(inn,line);
      ok(seen?.conversation.addressed?.id===NELL&&seen.conversation.focus?.id===NELL&&result.state.history.focus===NELL,lang+' Nell answers instead of the keeper');
      ok(seen?.resolution.shoppingInvitation&&!seen.clothingMarket&&!seen.billRule&&buildPrompt('narrate',seen).turn.includes('shoppingInvitation'),lang+' invitation reaches narrator without catalog');
      ok(result.response.speaker?.id===NELL&&!/vendedores de ropa|clothing sellers/iu.test(result.response.narration),lang+' in-character answer');
      ok(!result.response.delta.bits&&!result.state.history.purchaseOffer&&result.state.history.publicInn===inn.history.publicInn&&JSON.stringify(inn.party)===JSON.stringify(result.state.party)&&JSON.stringify(inn.inventory)===JSON.stringify(result.state.inventory),lang+' nobody moved or bought anything');
      if(line===request){
        const leave=t('*I give Nell 3 anchors for clothes. Nell, Merit and Didi go shopping. I stay here.*','*Le doy a Nell 3 anclas para ropa. Nell, Merit y Didi se van de compras. Me quedo aquí.*');
        const away=await play(result.state,leave);
        const ids=[NELL,MERIT,KID];
        ok(away.response.delta.bits===-300&&away.state.purse.bits===700&&ids.every(id=>away.state.npcs[id].offDuty?.stays),lang+' one handover for the group');
        ok(!seen&&!away.state.history.focus&&away.state.history.publicInn===inn.history.publicInn&&JSON.stringify(away.state.inventory)===JSON.stringify(inn.inventory),lang+' stay at the inn without purchasing');
        const again=await play(away.state,leave);
        ok(!again.response.delta.bits&&again.state.purse.bits===700,lang+' no second gift to absent companions');
        const back=await play(again.state,t('I wait until the girls return','Espero hasta que regresen las chicas'));
        ok(ids.every(id=>!back.state.npcs[id].offDuty&&back.state.party.companions.includes(id))&&back.state.purse.bits===700&&back.state.history.publicInn===inn.history.publicInn,lang+' companions return without another charge');
        for(const bad of [leave.replace('3 ','30 '),leave.replace('Nell','Robin')]){
          const blocked=await play(result.state,bad);
          ok(!blocked.response.delta.bits&&ids.every(id=>!blocked.state.npcs[id].offDuty),lang+' failed handover leaves everyone here');
        }
        const free=await play(result.state,t('All three of them go shopping. I wait here.','Las tres se van de compras. Las espero aquí.'));
        ok(!free.response.delta.bits&&ids.every(id=>free.state.npcs[id].offDuty),lang+' leaving implies no gift');
      }
    }
    reply={};
    reply={speaker:NELL,narration:t('Nell asks Merit, “Shall we go to the clothing shop?”','Nell le pregunta a Merit. “¿Vamos a la tienda de ropa?”')};
    const order=await play(inn,t('Nell, go to the clothing shop with Merit and Didi. I stay here.','Nell, vayan a la tienda de ropa con Merit y Didi. Me quedo aquí.'));
    ok(seen?.resolution.shoppingInvitation&&order.state.history.publicInn===inn.history.publicInn&&!order.state.history.clothingShop,lang+' sending others keeps the inn');
    reply={};
    const yes=await play(order.state,t('Yes','Sí'));
    ok(yes.state.history.publicInn===inn.history.publicInn&&!yes.state.history.clothingShop,lang+' assent to the errand does not move the player');
    const out=await play(yes.state,t('I leave the tavern','Salgo de la taberna'));
    ok(/leave the inn|sales de la posada/iu.test(out.response.narration)&&!out.state.history.publicInn,lang+' exit describes the actual inn');
    const returned=await play(out.state,t('I return to the tavern counter','Vuelvo al mostrador de la taberna'));
    ok(returned.state.history.publicInn===inn.history.publicInn,lang+' recover the same inn from the street');
    const trip=await play(inn,t('All three of them go to the clothing shop. I wait here.','Las tres se van a la tienda de ropa. Las espero aquí.'));
    ok(trip.state.history.publicInn===inn.history.publicInn&&[NELL,MERIT,KID].every(id=>trip.state.npcs[id].offDuty),lang+' only the companions leave');
    const visit=await play(inn,t('I go to the clothing shop','Voy a la tienda de ropa'));
    ok(visit.state.history.clothingShop&&!visit.state.history.publicInn,lang+' player can still visit the shop');
    const browse=await play(inn,t('How much are fine clothes?','¿Cuánto cuesta la ropa de gala?'));
    ok(!seen?.resolution?.shoppingInvitation&&browse.response.delta.bits===0,lang+' actual price question stays a price question');
  }
  const focused=structuredClone(s); focused.history.focus=MERIT;
  const detail=t('My favorite dish is fish','Mi plato favorito es el pescado');
  const remembered=(await play(focused,detail)).state;
  validateState(remembered,E.world);
  ok(remembered.npcs[MERIT].memory.some(m=>m.text.endsWith(detail))&&!remembered.npcs[NELL].memory.some(m=>m.text.endsWith(detail)),lang+' only the listener remembers');
  // A promise in a normal conversation is not a purchase, travel or new
  // relationship stage. The actual listener, not the group, gets it back.
  {
    const spoken=structuredClone(focused);
    reply={speaker:MERIT,speech:[{index:0,npc:MERIT}],narration:t('Merit nods. “I will be here.”','Merit asiente. «Estaré aquí.»')};
    const line=t('Merit, I promise to visit tomorrow','Merit, te prometo que volveré mañana');
    const result=await play(spoken,line), saved=result.state;
    validateState(saved,E.world);
    const promise=saved.history.notebook?.find(n=>n.personal?.npc===MERIT&&n.personal.from==='player');
    ok(promise?.dueDay===promise.day+1,lang+' explicit personal promise survives the turn with its deadline');
    ok(saved.purse.bits===spoken.purse.bits&&JSON.stringify(saved.location)===JSON.stringify(spoken.location),lang+' promise does not spend or move');
    await play(saved,t('Merit, how are you?', 'Merit, ¿cómo estás?'));
    ok(seen?.notebook?.some(n=>n.id===promise.id),lang+' actual addressee recalls the promise');
    reply={speaker:NELL,speech:[{index:0,npc:NELL}],narration:t('Nell smiles. “Fine.”','Nell sonríe. «Bien.»')};
    await play(saved,t('Nell, how are you?', 'Nell, ¿cómo estás?'));
    ok(!seen?.notebook?.some(n=>n.id===promise.id),lang+' another speaker does not receive the promise note');
    reply={};
  }
  // The owner's report: a connection with the name of somebody already there.
  const contact = { name: 'Merit', kind: 'other', role: '', notes: 'x', lead: '' };
  ok(throws(() => editContact(s, E.world, contact), 'refused').code === 'contact_known', lang + ' and the reason is told');
  const longText = t('She calls it gratitude. Nell broke a man’s nose for her.', 'Lo llama gratitud. Nell le rompió la nariz a un tipo por ella.');
  editNote(s, { id: MERIT, text: longText }); validateState(s, E.world);
  await play(s, t('I look at the sea', 'Miro el mar'));
  ok(seen.npcs.find(n => n.id === MERIT).identity.playerNotes === longText, lang + ' the note reaches the DM');
  ok(seen.npcs.find(n => n.id === NELL).identity.portrayal && !seen.npcs.find(n => n.id === NELL).identity.playerNotes, lang + ' Nell keeps her own portrayal');
  editNote(s, { id: NELL, text: 'n'.repeat(800) });
  await play(s, t('I look at the sea', 'Miro el mar')); ok(seen.npcs.find(n => n.id === NELL).identity.portrayal, lang + ' with the note beside it');
  throws(() => editNote(s, { id: NELL, text: 'n'.repeat(801) }), 'too long'); throws(() => editNote(s, { id: 'nobody', text: 'x' }), 'nobody'); throws(() => editNote(s, { id: '__proto__', text: 'x' }), 'proto');
  editNote(s, { id: NELL, text: '' }); ok(!s.npcNotes[NELL], 'cleared');
  // A note can close a door, never open one.
  const y = structuredClone(s); editNote(y, { id: MERIT, text: t('She is 15 years old.', 'Tiene 15 años.') }); ok(!romancePossible(y, y.npcs[MERIT]) && !canTie(y, MERIT), lang + ' an age in a note counts');
  const k = structuredClone(s); editNote(k, { id: KID, text: t('She is 25 now.', 'Ya tiene 25 años.') }); ok(!canTie(k, KID), lang + ' and does not unlock anybody');
  throws(() => editTie(k, { a: KID, b: NELL, stage: 'unnamed', auto: true }, { day: 1 }), 'no tie with the young');
  ok(!tiesView(s).people.some(p => p.id === KID) && tiesView(s).people.length === 2, lang + ' nor is she offered');
  // The tie.
  const pg = structuredClone(s); pg.preferences.romance = 'off'; throws(() => editTie(pg, { a: NELL, b: MERIT, stage: 'unnamed', auto: true }, { day: 1 }), 'romance is off');
  throws(() => editTie(s, { a: NELL, b: NELL, stage: 'unnamed', auto: true }, { day: 1 }), 'the same person'); throws(() => editTie(s, { a: NELL, b: MERIT, stage: 'x', auto: true }, { day: 1 }), 'stage');
  editTie(s, { a: NELL, b: MERIT, stage: 'unnamed', auto: true }, { day: 1 }); throws(() => editTie(s, { a: MERIT, b: NELL, stage: 'named', auto: true }, { day: 1 }), 'twice');
  validateState(s, E.world); ok(s.secretTies[0].id === 'tie:1', lang + ' kept');
  // The first turn may belong to the couple; the tie waits its turn.
  const gesture=t('Nell and Merit exchange a glance.','Nell y Merit cruzan una mirada.');
  reply={narration:gesture};
  let r = await play(s, t('I look at the sea', 'Miro el mar')), waited = 0; ok(/neither understands/.test(seen.tieRule), lang + ' the DM knows');
  while (!r.state.secretTies[0].shown && waited++ < 4) r = await play(r.state, t('I look at the sea', 'Miro el mar'));
  ok(/neither understands/.test(seen.tieRule) && /Nobody names it/.test(seen.tieRule) && /in passing/.test(seen.tieRule), lang + ' one small thing');
  const sent = buildPrompt('narrate', seen), body = JSON.stringify(sent); ok(body.includes('tie_rule') && body.includes('notesRule') && estimateTokens(sent.system + sent.scene + sent.turn) < 7200, lang + ' and it fits'); ok(!JSON.stringify(buildPrompt('interpret', seen)).includes('tie_rule'), 'only where it is told');
  ok(r.state.secretTies[0].shown === 1 && r.state.secretTies[0].turn === r.state.history.turns, 'counted');
  r = await play(r.state, t('I look at the sky', 'Miro el cielo')); ok(/Do not show it again/.test(seen.tieRule) && r.state.secretTies[0].shown === 1, lang + ' and not twice running');
  // Family company: nothing shows.
  reply={};
  const silent=structuredClone(s);
  settleTie(silent,{id:silent.secretTies[0].id,shows:true,signs:['Nell','Merit']},{day:2,turn:2,narration:'The kettle sings.'});
  ok(!silent.secretTies[0].shown, lang+' no advancement on an omitted beat');
  const home = structuredClone(s); home.npcs[KID].status = 'present'; await play(home, t('I look at the sea', 'Miro el mar')); ok(!/in passing/.test(seen.tieRule || ''), lang + ' nothing in front of the young');
  // Weeks of ordinary talk, simulated: it grows in order, is told in quiet by the partner, and never before.
  const long = structuredClone(s), stages = []; let early = false, confessedBy = null;
  for (let turn = 1; turn < 120; turn++) {
    const day = 1 + Math.floor(turn / 6), here = turn % 3 ? [long.npcs[NELL], long.npcs[MERIT]] : [long.npcs[NELL]]; long.history.turns = turn - 1;
    const rule = tieRule(long, here, { lang, day }); if (rule?.confess) { confessedBy = rule.text; if (long.secretTies[0].stage !== 'secret') early = true; }
    const moved = settleTie(long, rule, { day, turn, narration: rule?.confess ? t('I love Merit.', 'Estoy enamorada de Merit.') : gesture }); if (moved) stages.push(moved);
  }
  ok(stages.join() === 'named,secret,open' && !early, lang + ' in order: ' + stages); ok(/Nell[^.]*decides to tell the player/.test(confessedBy) && /never write how the player/.test(confessedBy), lang + ' the partner tells it');
  // Held back by the DM: it is not taken as told.
  const held = structuredClone(s); held.secretTies[0] = { ...held.secretTies[0], stage: 'secret', shown: 9, since: 1 }; held.history.turns = 50;
  const rule = tieRule(held, [held.npcs[NELL]], { lang, day: 9 }); ok(rule.confess && settleTie(held, rule, { day: 9, turn: 51, narration: 'She looks at the sea.' }) === null && held.secretTies[0].stage === 'secret', lang + ' only when it is said');
  ok(!tieRule(held, [held.npcs[NELL]], { lang, day: 9, calm: false })?.confess && !tieRule(held, [held.npcs[MERIT]], { lang, day: 9 })?.confess, lang + ' never over business, never by the other one first');
  // By hand, it stays where the player put it.
  ok(!settleTie(held,rule,{day:9,turn:51,narration:t('Merit is downstairs.', 'Merit está abajo.')}),lang+' a name alone is not a confession');
  editTie(held, { id: 'tie:1', stage: 'secret', auto: false }, { day: 9 }); ok(!tieRule(held, [held.npcs[NELL]], { lang, day: 9 })?.confess, lang + ' by hand');
  ok(/dodges, badly/.test(tieRule({ ...held, secretTies: [{ ...held.secretTies[0], turn: 50 }] }, [held.npcs[NELL]], { lang, day: 9, text: t('What is it with Merit?', '¿Qué pasa con Merit?') }).text), lang + ' asked outright');
  // Going back keeps what the player wrote and the older progress.
  const before = structuredClone(s); delete before.secretTies; delete before.npcNotes; restoreTies(before, s); ok(before.secretTies.length === 1 && before.npcNotes[MERIT], lang + ' restored');
  // Somebody the save let go of.
  const lost = structuredClone(s); delete lost.npcs[MERIT]; validateSecretTies(lost, m => { throw new Error(m); }); ok(!lost.secretTies && !lost.npcNotes, lang + ' and nothing breaks');
  editTie(held, { id: 'tie:1', remove: true }, { day: 9 }); ok(!held.secretTies, 'removed');
  const v = await E.playerView(s); ok(v.ties.list[0].names[0][lang] && v.npcs[MERIT].canNote && v.npcs[MERIT].playerNotes === longText, lang + ' on their screen');
}
console.log('server-ties-check: ' + counter.count + ' assertions passed');
