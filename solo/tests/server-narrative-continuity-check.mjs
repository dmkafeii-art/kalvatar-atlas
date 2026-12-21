// Narrative continuity: what the story confirmed is what the save knows. Synthetic people, places and prose
// only; no provider call and no real journal. Every scene runs in both languages where wording matters.
import { engine, CHARACTER, makeCounter, makeService, signIn, client, rid, world, lore } from './server-helpers.mjs';
import * as C from '../server/lib/continuity.mjs';
import { notAnAct } from '../server/lib/engine.mjs';
import { canonIdentity } from '../server/lib/npc-names.mjs';
import { diceRoller, canonical } from '../server/lib/rng.mjs';
import { epochAt } from '../server/lib/calendar.mjs';
import { validateState, LIMITS } from '../server/lib/state.mjs';
import { buildPrompt, BUDGET } from '../server/lib/narrator/prompt.mjs';
import { createProviderNarrator } from '../server/lib/narrator/provider.mjs';
import { createMockNarrator } from '../server/lib/narrator/mock.mjs';
import { activeObjective, autoObjective, applyObjectiveCommand, objectiveCommand } from '../server/lib/objectives.mjs';
import { requestSignature } from '../server/lib/request-stall.mjs';

const E = engine(), W = world(), counter = makeCounter(), ok = counter.assert, mock = createMockNarrator();
const NELL = 'local:nell';
const t = (lang, en, es) => lang === 'es' ? es : en;
const free = text => ({ type: 'free', text });
const reply = (narration, extra = {}) => ({ narration, speaker: null, choices: [], proposals: [], summary: narration.slice(0, 120), ...extra });
const seen = { interpret: null, narrate: null };
// A scripted narrator: `say` is a reply or a function of the context. `pick` is what the interpreter chooses.
const script = (say, pick = null) => ({ id: 'script', live: false,
  async interpret(ctx) { seen.interpret = ctx; return { proposal: { affordance: typeof pick === 'function' ? pick(ctx) : pick, intent: 'test', check: null }, usage: {} }; },
  async narrate(ctx) { seen.narrate = ctx; const p = typeof say === 'function' ? say(ctx) : say; return { proposal: typeof p === 'string' ? reply(p) : p, usage: {} }; } });
const play = (state, action, say, pick, extra = {}) => E.playTurn({ state, action: typeof action === 'string' ? free(action) : action, narrator: script(say, pick), dice: diceRoller([10, 10, 10]), ...extra });
function start(lang) {
  const s = E.createState({ characterInput: CHARACTER, startId: 'goldwind', language: lang, origin: {}, epoch: epochAt(new Date('2026-12-19T15:00:00Z')) });
  const nell = s.npcs[NELL];
  s.location = { placeId: nell.placeId, siteId: nell.siteId };
  nell.met = true; s.history.focus = NELL;
  return s;
}
const local = (s, name) => Object.values(s.npcs).find(n => [n.name.en, n.name.es].some(x => x.split(' ')[0] === name));
// Everything a recovery or a repeated agreement must leave exactly as it was.
const ledger = s => JSON.stringify([s.purse, s.inventory, s.quests, s.health, s.time, s.factions, s.flags, s.discovered, s.reckonersAccount ?? null, s.location]);

ok(!canonIdentity(W, 'Pim') && !canonIdentity(W, 'Orrik'), 'synthetic names are not Atlas people');

for (const lang of ['en', 'es']) {
  seen.interpret = seen.narrate = null;
  const HIRE = t(lang, '*I hire the boy as our guide and offer him 2 Tides* "What is your name?"', '*Contrato al muchacho como guía y le ofrezco 2 Mareas* "¿Cómo te llamas?"');
  const YES = t(lang, 'The boy grins. "Pim," he answers, and pockets the coins. He agrees to guide you.', 'El muchacho sonríe. "Pim", responde, y se guarda las monedas. Acepta guiarte.');
  const CALL = t(lang, 'Pim, lead the way', 'Pim, guía el camino');

  // 1. An improvised hire is saved with the scene: person, work, one payment, company.
  let s = start(lang), before = structuredClone(s);
  let r = await play(s, HIRE, YES); s = r.state;
  const pim = local(s, 'Pim');
  ok(pim && pim.saveLocal && pim.entry === null && pim.met, lang + ' improvised person is registered');
  ok(pim.service?.kind === 'guide' && pim.service.paid && s.party.companions.includes(pim.id), lang + ' agreement and company are registered');
  ok(before.purse.bits - s.purse.bits === 20 && r.response.delta.bits === -20, lang + ' the agreed coins move exactly once');
  ok(seen.interpret === null, lang + ' an offer of work is settled by the engine, not guessed by the interpreter');
  ok(seen.narrate.resolution.agreement.bits === 20 && seen.narrate.resolution.agreement.affordable, lang + ' the narrator is told what acceptance means');
  ok(r.response.narration.endsWith(t(lang, 'Pim is now accompanying you.', 'Pim ahora te acompaña.')), lang + ' the player sees the result in the story');
  validateState(s, W);

  // 2. Spoken to by name, they are the one in the conversation, for the interpreter and the narrator alike.
  let agreed = structuredClone(s);
  r = await play(s, CALL, t(lang, 'Pim nods. "This way," he says.', 'Pim asiente. "Por aquí", dice.'), 'look');
  ok(seen.interpret.conversation.addressed.id === pim.id && seen.narrate.conversation.addressed.id === pim.id, lang + ' both models receive the same addressee');
  ok(seen.interpret.npcs.find(n => n.id === pim.id).service.settled && seen.narrate.npcs.find(n => n.id === pim.id).service.settled, lang + ' both models know the work is already agreed');
  ok(r.state.history.focus === pim.id && r.response.speaker.id === pim.id, lang + ' the reply is theirs');
  ok(r.state.purse.bits === agreed.purse.bits, lang + ' working costs nothing more');

  // 3. If the model still lets somebody else answer, that answer never replaces theirs, and no bookkeeping shows.
  r = await play(agreed, CALL, { ...reply(t(lang, 'Nell looks around. "Pim? Who is that?" [GM: his hiring was not recorded in the game state. Would you like to hire him again?]', 'Nell mira alrededor. "¿Pim? ¿Quién es?" [GM: su contratación no quedó registrada en el estado del juego. ¿Quieres contratarlo otra vez?]'), { speaker: NELL, speech: [{ index: 0, npc: NELL }] }) }, 'talk:' + NELL);
  ok(r.response.speaker?.id !== NELL && r.state.history.focus === pim.id, lang + ' nobody answers in their place');
  ok(!/GM|game state|estado del juego/i.test(r.response.narration + r.state.history.lastExchange.reply + JSON.stringify(r.state.history.recent)), lang + ' the error stays out of the story and the memory');
  ok(r.record.rejected.some(x => /answered for/.test(x.why)), lang + ' the slip is on record for diagnosis');

  // 4. Company crosses districts, and is still there to be spoken to.
  const move = E.affordances(agreed).find(a => a.id.startsWith('move:') && a.available);
  r = await play(agreed, { type: 'choice', choiceId: move.id }, t(lang, 'You arrive together.', 'Llegan juntos.'));
  ok(r.state.location.siteId !== agreed.location.siteId && r.state.npcs[pim.id].siteId === r.state.location.siteId, lang + ' the hired guide arrives too');
  ok(E.playerView(r.state).companionPresence.some(p => p.id === pim.id && p.present), lang + ' and is shown as present');
  r = await play(r.state, CALL, t(lang, 'Pim points. "Down there," he says.', 'Pim señala. "Allá abajo", dice.'));
  ok(seen.narrate.conversation.addressed.id === pim.id, lang + ' still the addressee after moving');

  // 5. Hiring again never charges again.
  r = await play(agreed, t(lang, '*I hire Pim as our guide for 2 Tides*', '*Contrato a Pim como guía por 2 Mareas*'), t(lang, 'Pim laughs. "Deal," he says.', 'Pim ríe. "Trato hecho", dice.'));
  ok(r.state.purse.bits === agreed.purse.bits && r.state.party.companions.length === agreed.party.companions.length, lang + ' a repeated hire is free and changes nothing');
  ok(seen.narrate.resolution.agreement.settled, lang + ' the narrator is told it is settled');

  // 6. No, a counter-offer, or an empty purse: nothing moves and nobody joins.
  r = await play(start(lang), HIRE, t(lang, 'The boy shakes his head. "Not for hire," he says.', 'El muchacho niega con la cabeza. "No me interesa", dice.'));
  ok(r.state.purse.bits === before.purse.bits && !r.state.party.companions.length, lang + ' a refusal is a refusal');
  r = await play(start(lang), HIRE, { ...reply(YES), proposals: [{ type: 'agreement', npc: 'local:scene:1', accepted: false }] });
  ok(r.state.purse.bits === before.purse.bits && !r.state.party.companions.length && local(r.state, 'Pim'), lang + ' an explicit no outranks the prose, the person is still known');
  let poor = start(lang); poor.purse.bits = 5;
  r = await play(poor, HIRE, t(lang, 'The boy counts and shakes his head. "Not enough," he says.', 'El muchacho cuenta y niega con la cabeza. "No alcanza", dice.'));
  ok(r.state.purse.bits === 5 && seen.narrate.resolution.agreement.affordable === false, lang + ' coins the player lacks are never spent');

  // 7. A question is an offer, not a payment. The coins move when the player hands them over, once.
  r = await play(start(lang), t(lang, '"Would you guide us for 2 Tides? What is your name?"', '"¿Nos guías por 2 Mareas? ¿Cómo te llamas?"'), t(lang, '"Pim," he answers. "Deal. Follow me."', '"Pim", responde. "Trato hecho. Sígueme."'));
  ok(r.state.purse.bits === before.purse.bits, lang + ' asking a price pays nothing');
  if (!local(r.state, 'Pim')?.service) r = await play(r.state, t(lang, '*I hire Pim as our guide*', '*Contrato a Pim como guía*'), t(lang, 'Pim nods. "Deal," he says.', 'Pim asiente. "Trato hecho", dice.'));
  s = r.state;
  ok(s.party.companions.includes(local(s, 'Pim').id) && s.purse.bits === before.purse.bits, lang + ' joined without a charge');
  r = await play(s, t(lang, 'I hand Pim 2 Tides', 'Le pago 2 Mareas a Pim'), t(lang, 'Pim tucks the coins away.', 'Pim se guarda las monedas.'));
  ok(r.response.action.kind === 'pay' && r.response.delta.bits === -20 && r.state.npcs[local(s, 'Pim').id].service.paid, lang + ' an explicit payment is a real transaction');
  r = await play(r.state, t(lang, 'I hand Pim 9 Orsals', 'Le pago 9 Orsales a Pim'), 'x');
  ok(r.response.delta.bits === 0 && r.state.purse.bits === before.purse.bits - 20, lang + ' an impossible payment moves nothing');
  ok(!C.paymentIntent(t(lang, 'I pay 3 Bits for the bread', 'Pago 3 Olas por el pan'), { judge: notAnAct }), lang + ' buying goods stays with the market');

  // 8. "Deal, here you go" closes the price that was on the table.
  s = (await play(start(lang), t(lang, '"How much to be our guide? What is your name?"', '"¿Cuánto cobras por ser nuestro guía? ¿Cómo te llamas?"'), t(lang, '"Pim," he answers. "Three Tides for the day."', '"Pim", responde. "Tres Mareas por el día."'))).state;
  ok(local(s, 'Pim') && !s.party.companions.length && s.purse.bits === before.purse.bits, lang + ' a quote is only a quote');
  s.history.focus = local(s, 'Pim').id;
  r = await play(s, t(lang, '"Deal, here you go."', '"Trato hecho, aquí tienes."'), t(lang, 'Pim takes the coins. "Follow me," he says.', 'Pim toma las monedas. "Sígueme", dice.'));
  ok(r.response.delta.bits === -30 && r.state.party.companions.length === 1, lang + ' the quoted price is paid once');

  // 9. A yes from somebody nameless is still a yes; the name arrives later and is the same person.
  r = await play(start(lang), t(lang, '*I hire the boy as a guide*', '*Contrato al muchacho como guía*'), t(lang, 'The boy agrees and falls in beside you.', 'El muchacho acepta y echa a andar a tu lado.'));
  s = r.state; const nameless = s.party.companions[0];
  ok(nameless && s.npcs[nameless].unnamed && s.npcs[nameless].name.en === 'Guide', lang + ' joins under the name of their work');
  r = await play(s, t(lang, '"What is your name?"', '"¿Cómo te llamas?"'), t(lang, '"Pim," he answers.', '"Pim", responde.'));
  ok(r.state.npcs[nameless].name.es === 'Pim' && !r.state.npcs[nameless].unnamed && r.state.party.companions.length === 1, lang + ' then gives a name, without becoming a second person');

  // 10. Unpaid company is company too.
  s = (await play(start(lang), t(lang, '"What is your name?"', '"¿Cómo te llamas?"'), t(lang, '"Orrik," he answers.', '"Orrik", responde.'))).state;
  r = await play(s, t(lang, 'Orrik, come with us', 'Orrik, ven con nosotros'), t(lang, 'Orrik nods. "Happy to," he says.', 'Orrik asiente. "Con gusto", dice.'));
  ok(r.state.party.companions.includes(local(s, 'Orrik').id) && r.state.purse.bits === before.purse.bits, lang + ' an accepted invitation is saved');
  // Leaving is final: neither the story nor the journal brings them back into the party.
  r = await play(r.state, { type: 'choice', choiceId: 'dismiss:' + local(s, 'Orrik').id }, t(lang, 'You part ways.', 'Se separan.'));
  ok(!r.state.party.companions.length && !local(r.state, 'Orrik').service, lang + ' dismissal ends the agreement');

  // 11. Somebody else in focus never answers for a person who is absent or unknown.
  s = start(lang); const oswin = Object.values(s.npcs).find(n => n.id !== NELL && n.saveLocal && (n.siteId ?? null) !== s.location.siteId);
  oswin.met = true;
  await play(s, t(lang, oswin.name.en, oswin.name.es).split(' ')[0] + t(lang, ', are you there?', ', ¿estás ahí?'), t(lang, 'Nobody answers.', 'Nadie responde.'));
  ok(seen.narrate.conversation.absentAddressee?.id === oswin.id && seen.narrate.conversation.focus === null, lang + ' a known absent person is not replaced by the one in focus');
  await play(start(lang), t(lang, 'Orrik, are you there?', 'Orrik, ¿estás ahí?'), t(lang, 'Nobody answers.', 'Nadie responde.'));
  ok(seen.narrate.conversation.calledName?.name === 'Orrik', lang + ' an unknown name reaches the narrator as an unknown name');
  await play(start(lang), t(lang, 'Well, let us go', 'Bueno, vamos'), t(lang, 'The harbor hums.', 'El puerto murmura.'));
  ok(!seen.narrate.conversation.calledName && seen.narrate.conversation.focus?.id === NELL, lang + ' an interjection is not a person');
  r = await play(start(lang), t(lang, 'Orrik, over here', 'Orrik, por aquí'), t(lang, 'Orrik waves and comes over.', 'Orrik saluda y se acerca.'));
  ok(r.state.history.focus === local(r.state, 'Orrik')?.id, lang + ' if the story shows them here, they are saved and answer');

  // 12. A line belongs to whoever the prose says spoke it.
  s = (await play(start(lang), t(lang, '"What is your name?"', '"¿Cómo te llamas?"'), t(lang, '"Orrik," he answers.', '"Orrik", responde.'))).state;
  r = await play(s, t(lang, 'I look at the ships', 'Miro los barcos'), { ...reply(t(lang, '"Fine hulls," says Orrik.', '"Buenos cascos", dice Orrik.'), { speaker: NELL, speech: [{ index: 0, npc: NELL }] }) });
  ok(r.response.speaker.id === local(s, 'Orrik').id && r.response.speech[0].id === local(s, 'Orrik').id, lang + ' a wrong label is corrected from the prose');

  // A contact from the player's own sheet keeps their search and reunion; prose never finds them early.
  s = start(lang); s.personalContacts = [{ id: 'local:contact:1', name: 'Orrik Vane', kind: 'friend', role: 'Sailor', notes: '', lead: '', stage: 'unsearched' }];
  { const c = C.isContactName(s, 'Orrik'); ok(c && C.reconcileHistory({ ...structuredClone(s), history: { ...s.history, turns: 1 } }, [{ turn: 1, kind: 'free', text: '', narration: '"This way," says Orrik.', end: null }], { world: W, npcLimit: 200, companionLimit: 3 }).length === 0, lang + ' a personal contact is never duplicated'); }
  // Somebody improvised who walked away can come back under their own name, and is the same person.
  s = structuredClone(agreed); s.party.companions = []; Object.assign(s.npcs[pim.id], { status: 'away' }); delete s.npcs[pim.id].service;
  r = await play(s, t(lang, 'I wait by the pier', 'Me quedo junto al muelle'), t(lang, 'A boy named Pim waves at you. "Back already?" says Pim.', 'Un chico llamado Pim te saluda. "¿Ya de vuelta?", dice Pim.'));
  ok(r.state.npcs[pim.id].status === 'present' && Object.values(r.state.npcs).filter(n => n.name.en === 'Pim').length === 1 && r.response.speaker.id === pim.id, lang + ' a returning person is recognized');
  // A private casting note finds them the same way, with no talk of records.
  r = await play(s, t(lang, '(let Pim answer)', '(que responda Pim)'), ctx => ctx.conversation.directedSpeaker ? { ...reply(t(lang, '"Here I am."', '"Aquí estoy."')), speaker: pim.id, speech: [{ index: 0, npc: pim.id }] } : reply('x'));
  ok(r.response.speaker?.id === pim.id, lang + ' a private note reaches them too');

  // 13. Prompts stay inside their budgets with an agreement in the scene.
  for (const [kind, ctx] of Object.entries(seen)) if (ctx) { const p = buildPrompt(kind, E.contextFor(agreed, free(CALL), E.affordances(agreed), [])); ok(p.scene.length <= BUDGET[kind].scene && p.turn.length <= BUDGET[kind].turn && p.scene.includes('serviceRule'), lang + ' bounded ' + kind + ' prompt with a hire'); }
}

// ---------------------------------------------------------------- bookkeeping talk
{
  const cut = C.cleanReply(reply('"Didn\'t you hire him?" [GM: "Pim" was not recorded.] Nell shrugs. "Come on."', { speech: [{ index: 0, npc: NELL }, { index: 1, npc: NELL }, { index: 2, npc: NELL }] }));
  ok(cut.removed && cut.proposal.speech.map(x => x.index).join() === '0,1' && !cut.proposal.narration.includes('GM'), 'quotes keep their owners after cleaning');
  for (const line of ['The ship was not registered in the harbor ledger, says the clerk.', 'El barco no fue registrado en el libro del puerto, dice la escribana.', 'He leans in (the boy smells of tar) and whispers.', 'The state of the roads worries her.']) ok(C.stripSystemTalk(line).text === line, 'fiction is untouched: ' + line.slice(0, 40));
  for (const line of ['[Nota del DM: no quedó registrado.]', 'GM: he was never saved.', 'Lamentablemente no aparece en el estado de la partida.', '(OOC: continuity error, sorry.)']) ok(C.stripSystemTalk(line).text === '', 'bookkeeping is removed: ' + line);
}

// ---------------------------------------------------------------- names in prose
for (const [prose, names] of [
  ['A lanky youth named Pim hops down.', ['Pim']], ['"Name\'s Pim," he says.', ['Pim']], ['—Me llamo Pim —dice el chico.', ['Pim']], ['Tu guía, Pim, abre la marcha.', ['Pim']],
  ['Entras a una taberna llamada La Sirena Gris.', []], ['A ship named Brinewind creaks.', []], ['"Welcome to the Sovereign Harbor," says the clerk.', []], ['Nadie dice nada. "Bien", dice ella.', []], ['The Gullmarket shouts "Open!"', []],
  ['Una joven Cazadora del norte te mira.', []], ['"Pim is my cousin," says the clerk.', []],
]) ok(JSON.stringify(C.introducedPeople(prose, { world: W }).map(p => p.name)) === JSON.stringify(names), 'names read: ' + prose.slice(0, 40));
{
  const canon = [...W.entries.values()].find(e => e.category === 'folk' && /^\p{Lu}\p{Ll}{3,} \p{Lu}/u.test(e.title.en));
  ok(!C.introducedPeople(`"I'm ${canon.title.en}," he says.`, { world: W }).length, 'an improvised person never takes an Atlas identity');
}

// ---------------------------------------------------------------- the journal, the service and Retcon
for (const lang of ['en', 'es']) {
  let say = reply('…'), pick = null;
  const narrator = { id: 'script', live: false, interpret: async () => ({ proposal: { affordance: pick, intent: 'x', check: null }, usage: {} }), narrate: async ctx => ({ proposal: typeof say === 'function' ? say(ctx) : say, usage: {} }) };
  const { db, service } = makeService({ narrator, env: { SOLO_USER_TURNS_PER_MINUTE: '1000', SOLO_USER_DAILY_TURNS: '1000' } });
  const { cookie } = signIn(db, { email: `continuity-${lang}@example.test` }), A = client(service, cookie);
  const made = await A.post('/api/solo/saves', { requestId: rid(), character: CHARACTER, startId: 'goldwind', language: lang });
  const id = made.body.save.id, path = '/api/solo/saves/' + id;
  const row = () => db.sql.prepare('SELECT * FROM solo_saves WHERE id=?').get(id), state = () => JSON.parse(row().state);
  const put = s => db.sql.prepare('UPDATE solo_saves SET state=? WHERE id=?').run(JSON.stringify(s), id);
  const act = async (action, words) => { say = typeof words === 'string' ? reply(words) : words; const r = await A.post(path + '/turns', { turnId: rid('t'), expectedVersion: row().version, action: typeof action === 'string' ? free(action) : action }); if (r.status !== 200) throw new Error(lang + ' ' + JSON.stringify(r.body)); return r.body; };
  const undo = async () => { const r = await A.post(path + '/retcon', { expectedVersion: row().version, requestId: rid() }); if (r.status !== 200) throw new Error(JSON.stringify(r.body)); return r.body; };
  const begin = state(); begin.location = { placeId: begin.npcs[NELL].placeId, siteId: begin.npcs[NELL].siteId }; begin.npcs[NELL].met = true; begin.history.focus = NELL; put(begin);
  const HIRE = t(lang, '*I hire the boy as our guide and offer him 2 Tides* "What is your name?"', '*Contrato al muchacho como guía y le ofrezco 2 Mareas* "¿Cómo te llamas?"');
  const YES = t(lang, 'The boy grins. "Pim," he answers, and pockets the coins. He agrees to guide you.', 'El muchacho sonríe. "Pim", responde, y se guarda las monedas. Acepta guiarte.');
  // An older engine committed the same scenes and wrote down nobody: rebuild exactly that save.
  const forget = () => { const s = state(); for (const n of Object.values(s.npcs)) if (n.id.startsWith('local:scene:')) { delete s.npcs[n.id]; s.party.companions = s.party.companions.filter(x => x !== n.id); } delete s.socialContinuity; delete s.history.continuity; s.history.focus = NELL; s.history.lastExchange = null; put(s); return s; };

  await act(HIRE, YES);
  await act(t(lang, 'I look at the ships', 'Miro los barcos'), t(lang, 'Masts sway over the water.', 'Los mástiles se mecen sobre el agua.'));
  const lost = forget();
  ok(!lost.party.companions.length && !local(lost, 'Pim'), lang + ' synthetic older save has lost the guide');
  let view = (await A.get(path)).body.view;
  let guide = local(view, 'Pim');
  ok(guide && view.party.companions.includes(guide.id) && guide.service.kind === 'guide' && guide.service.paid, lang + ' the confirmed journal brings the person and the agreement back');
  ok(JSON.stringify([view.purse.bits, view.inventory, view.quests, view.time.elapsedMinutes]) === JSON.stringify([lost.purse.bits, lost.inventory, lost.quests, lost.time.elapsedMinutes]), lang + ' without repeating a payment, a reward, an item or an hour');
  ok(JSON.stringify(state()) === JSON.stringify(lost), lang + ' reading a save never writes it');
  let body = await act(t(lang, 'Pim, lead the way', 'Pim, guía el camino'), t(lang, 'Pim nods. "This way," he says.', 'Pim asiente. "Por aquí", dice.'));
  ok(body.turn.speaker?.id === guide.id && body.turn.delta.bits === 0, lang + ' the next line is answered by them, with nothing to pay');
  ok(ledger({ ...state(), time: lost.time }) === ledger(lost) && state().history.continuity === state().history.turns, lang + ' the turn commits the recovery');
  const settled = JSON.stringify(state());
  await A.get(path); ok(JSON.stringify(state()) === settled && Object.values(state().npcs).filter(n => n.name.en === 'Pim').length === 1, lang + ' a second pass changes nothing');

  // Retcon of a later scene keeps the recovered guide; only that scene is undone.
  view = (await undo()).view;
  ok(local(view, 'Pim') && view.party.companions.length === 1, lang + ' undoing a later scene keeps confirmed company');

  // Retcon of the hire itself: the coins come back, the guide goes, and the journal does not resurrect him.
  put(begin); db.sql.prepare('DELETE FROM solo_turns WHERE save_id=?').run(id);
  const purse = state().purse.bits;
  await act(HIRE, YES); ok(state().purse.bits === purse - 20, lang + ' hired and paid through the service');
  view = (await undo()).view;
  ok(view.purse.bits === purse && !local(view, 'Pim') && !view.party.companions.length, lang + ' an undone hire is undone completely');
  view = (await A.get(path)).body.view; ok(!local(view, 'Pim'), lang + ' and does not return from the journal');
  await act(HIRE, YES); ok(state().purse.bits === purse - 20 && state().party.companions.length === 1, lang + ' hiring again after a Retcon charges once');

  // Another timeline (a restored checkpoint) is not evidence for this one.
  forget(); { const s = state(); s.history.restores = 1; put(s); }
  ok(!local((await A.get(path)).body.view, 'Pim'), lang + ' events of a discarded branch stay discarded');

  // The slip can survive only as an admission in the DM's own words. That is enough, and is never shown again.
  put(begin); db.sql.prepare('DELETE FROM solo_turns WHERE save_id=?').run(id);
  await act(t(lang, 'I look around', 'Miro alrededor'), t(lang, 'Gulls wheel overhead.', 'Las gaviotas giran en lo alto.'));
  { const last = db.sql.prepare('SELECT turn_id,response FROM solo_turns WHERE save_id=? ORDER BY base_version DESC').get(id), old = JSON.parse(last.response);
    old.turn.narration = t(lang, 'Nell tilts her head. "Pim? The lad who was to show us around?"\n\n[GM: I understand that Pim is the young guide you intended to hire. Unfortunately, his hiring was not recorded in the game state. Would you like to arrange his services again?]', 'Nell ladea la cabeza. "¿Pim? ¿El chico que nos iba a mostrar la ciudad?"\n\n[GM: Entiendo que Pim es el joven guía que contrataste. Lamentablemente su contratación no quedó registrada en el estado del juego. ¿Quieres volver a contratarlo?]');
    old.journal.input = { type: 'free', text: t(lang, 'Pim, lead the way', 'Pim, guía el camino') };
    db.sql.prepare('UPDATE solo_turns SET response=? WHERE save_id=? AND turn_id=?').run(JSON.stringify(old), id, last.turn_id); }
  forget(); view = (await A.get(path)).body.view; guide = local(view, 'Pim');
  ok(guide?.service?.kind === 'guide' && view.party.companions.includes(guide.id) && view.purse.bits === begin.purse.bits, lang + ' an admitted slip is repaired, not asked of the player again');

  // Weak traces: only the name in an old scene. Calling them by name finds them where the story left them.
  put(begin); db.sql.prepare('DELETE FROM solo_turns WHERE save_id=?').run(id);
  await act(t(lang, 'I sit down', 'Me siento'), t(lang, 'By the crates, Orrik whittles a spoon.', 'Junto a las cajas, Orrik talla una cuchara.'));
  { const s = forget(); s.history.continuity = s.history.turns; put(s); }
  ok(!local((await A.get(path)).body.view, 'Orrik'), lang + ' a passing mention alone registers nobody');
  let ctxSeen; await act(t(lang, 'Orrik, come here', 'Orrik, ven aquí'), ctx => { ctxSeen = ctx; return reply(t(lang, 'Orrik looks up. "Yes?" he says.', 'Orrik levanta la vista. "¿Sí?", dice.')); });
  ok(ctxSeen.conversation.addressed?.name === 'Orrik' && state().history.focus === local(state(), 'Orrik').id, lang + ' called by name, they are found in the journal and answer');

  // Somebody who joined without a name gets theirs when the player uses the one the story had already said.
  put(begin); db.sql.prepare('DELETE FROM solo_turns WHERE save_id=?').run(id);
  await act(t(lang, 'I need a guide', 'Necesito un guía'), t(lang, 'Nell whistles. "Pim! Get over here." A skinny kid trots up.', 'Nell silba. "¡Pim! Ven acá." Un chico flaco llega al trote.'));
  await act(t(lang, '*I hire the kid as a guide*', '*Contrato al chico como guía*'), t(lang, 'The kid shakes your hand. "Deal, boss."', 'El chico te da la mano. "Trato hecho, jefe."'));
  forget(); view = (await A.get(path)).body.view; const unnamed = view.party.companions[0];
  ok(view.npcs[unnamed]?.unnamed && view.npcs[unnamed].service.kind === 'guide', lang + ' a nameless guide is recovered too');
  await act(t(lang, 'Pim, lead the way', 'Pim, guía el camino'), t(lang, 'Pim nods. "This way," he says.', 'Pim asiente. "Por aquí", dice.'));
  ok(state().npcs[unnamed].name.en === 'Pim' && state().party.companions.length === 1 && state().history.focus === unnamed, lang + ' and answers to the name the story had given');

  // A long journal: the agreement is found without reading everything, and an ending far later still counts.
  put(begin); db.sql.prepare('DELETE FROM solo_turns WHERE save_id=?').run(id);
  await act(HIRE, YES);
  const model = db.sql.prepare('SELECT * FROM solo_turns WHERE save_id=? ORDER BY base_version DESC').get(id);
  const fill = (n, narration, text) => { const q = JSON.parse(model.response); q.turn.turn = n; q.turn.narration = narration; q.turn.speaker = null; q.turn.speech = []; q.journal.input = { type: 'free', text }; db.sql.prepare('INSERT INTO solo_turns (save_id,turn_id,base_version,request_hash,response,record,created_at) VALUES (?,?,?,?,?,?,?)').run(id, 'fill-' + n, 1e6 + n, 'x', JSON.stringify(q), '{}', 'now'); };
  for (let n = 2; n <= 400; n++) fill(n, t(lang, 'Lanterns sway and the crowd thins as you walk on.', 'Los faroles se mecen y la gente se dispersa mientras avanzas.').repeat(12), t(lang, 'I walk on', 'Sigo caminando'));
  { const s = forget(); s.history.turns = 400; put(s); }
  const reads = [], open = db.prepare; db.prepare = q => { const p = open(q), watch = b => ({ ...b, all: async () => { const r = await b.all(); if (/AS narration/.test(q)) reads.push(r.results.length); return r; } }); return { ...watch(p), bind: (...args) => watch(p.bind(...args)) }; };
  view = (await A.get(path)).body.view;
  ok(local(view, 'Pim') && view.party.companions.length === 1 && reads.length <= 4 && reads.every(n => n <= 12), lang + ' a long journal is searched, not read whole');
  db.prepare = open;
  db.sql.prepare("UPDATE solo_turns SET response=json_set(response,'$.turn.narration',?) WHERE save_id=? AND turn_id='fill-300'").run(t(lang, 'Pim takes his leave at the bridge, pockets jingling.', 'Pim se despide en el puente, con las monedas sonando en el bolsillo.'), id);
  view = (await A.get(path)).body.view;
  ok(!view.party.companions.length && !local(view, 'Pim')?.service, lang + ' somebody who left later does not come back into the party');

  // A journal that cannot be read never blocks play.
  forget(); const real = db.prepare; db.prepare = q => { if (/AS narration/.test(q)) throw new Error('journal down'); return real(q); };
  ok((await A.get(path)).status === 200 && (await act(t(lang, 'Orrik, hello', 'Orrik, hola'), 'x')).turn, lang + ' the save opens and plays without the journal'); db.prepare = real;
}

// ---------------------------------------------------------------- many ways to write the same hire
// The interface in English and a player who writes in Spanish, as in real play. Each scene is played twice:
// live, and as an older journal that never wrote anybody down. Both must reach the same company.
{
  const scenes = [
    ['a bare name with a gesture', 1, 20, [['contrato a un guia', 'A freckled boy peels off the wall. "Pim," he says, tapping his chest. "Two Tides and I\'ll show you every alley."'], ['"trato hecho"', 'Pim beams and bows so low his cap falls off.']]],
    ['the narrator states it', 1, 0, [['contrato a un muchacho que conozca la ciudad como guia', 'You hire Pim, a quick-footed dock boy, as your guide. Nell rolls her eyes.']]],
    ['the name comes later', 1, 20, [['le pago al chico 2 mareas para que nos guie', 'The boy snatches the coins out of the air. "Follow me!"'], ['"como te llamas?"', '"Pim," he says over his shoulder.'], ['seguimos caminando', 'The street narrows.']]],
    ['you are our guide', 1, 0, [['"quien eres?"', '"Pim. Everybody knows Pim," the lad says.'], ['"ok pim, eres nuestro guia"', 'Pim salutes. "This way, then!"']]],
    ['Spanish prose', 1, 30, [['contrato al joven como guía por 3 mareas', 'El joven, que dice llamarse Pim, se guarda las monedas y les hace una seña. "Por aquí", dice.']]],
    ['a question', 1, 0, [['"quien eres?"', '"Pim," the lad says.'], ['"Pim, can you guide us?"', '"Course I can," says Pim, already walking.']]],
    ['a refusal', 0, 0, [['contrato al chico de guia', 'Pim, the lad by the crates, shakes his head. "Not for hire. My mother needs me."']]],
    ['bargaining', 0, 0, [['contrato al chico de guia por 1 marea', '"Three Tides, not one," says Pim, the boy.'], ['me voy', 'You walk off.']]],
    ['work that ended', 0, 0, [['contrato al chico de guia', '"Deal," says Pim, the boy, and leads on.'], ['llegamos?', 'Pim takes his leave with a bow and vanishes in the crowd.']]],
    ['mere friendliness', 0, 0, [['"hola, eres mi amigo?"', '"Sure," laughs Pim, the fishmonger\'s boy.']]],
  ];
  for (const [label, company, cost, turns] of scenes) {
    const clean = start('en'), purse = clean.purse.bits, people = s => Object.values(s.npcs).filter(n => n.id.startsWith('local:scene:'));
    let live = structuredClone(clean);
    for (const [text, prose] of turns) live = (await play(live, text, prose)).state;
    const old = structuredClone(clean); old.history.turns = turns.length;
    const back = E.reconcile(old, turns.map(([text, narration], i) => ({ turn: i + 1, kind: 'free', actionId: null, text, narration, end: null })));
    for (const [how, s] of [['live', live], ['recovered', back]]) {
      ok(s.party.companions.length === company && people(s).length === 1 && people(s)[0].name.en === 'Pim', label + ': same person and company, ' + how);
      ok(purse - s.purse.bits === (how === 'live' ? cost : 0), label + ': only a clear yes moves coins, ' + how);
    }
    ok(JSON.stringify(E.reconcile(back, turns.map(([text, narration], i) => ({ turn: i + 1, kind: 'free', text, narration })))) === JSON.stringify(back), label + ': recovering twice changes nothing');
  }
}

// ---------------------------------------------------------------- wanting to hire is not hiring
// Asked by Nova before the merge. A wish, a price, a plan, a memory or "I'll think about it" hires nobody and
// costs nothing, even when the person is willing and even when the model marks it as accepted.
{
  const known = async lang => (await play(start(lang), t(lang, '"What is your name?"', '"¿Cómo te llamas?"'), t(lang, '"Pim," the boy answers.', '"Pim", responde el chico.'))).state;
  const wishes = {
    en: ['I want to hire Pim as a guide for 2 Tides', "I'd like to hire Pim for 2 Tides", 'I am thinking about hiring Pim as our guide for 2 Tides', "I'll hire Pim as our guide for 2 Tides after lunch", 'I will hire Pim tomorrow for 2 Tides', "Let's hire Pim as a guide for 2 Tides", '"Should I hire you as a guide for 2 Tides, Pim?"', '"How much do you charge to guide us, Pim?"', 'I hired Pim yesterday for 2 Tides', 'I look for a way to hire Pim for 2 Tides'],
    es: ['Quiero contratar a Pim como guía por 2 Mareas', 'Quisiera contratar a Pim por 2 Mareas', 'Estoy pensando en contratar a Pim como guía por 2 Mareas', 'Voy a contratar a Pim como guía por 2 Mareas', 'Contrataré a Pim por 2 Mareas', 'Contratemos a Pim como guía por 2 Mareas', '"Pim, ¿te contrato como guía por 2 Mareas?"', '"Pim, ¿cuánto cobras por guiarnos?"', 'Contraté a Pim ayer por 2 Mareas', 'Busco la forma de contratar a Pim por 2 Mareas', 'Le pago luego 2 Mareas a Pim'],
  };
  for (const lang of ['en', 'es']) {
    const base = await known(lang), pim = local(base, 'Pim').id, yes = t(lang, 'Pim nods. "Happy to," he says.', 'Pim asiente. "Con gusto", dice.');
    for (const text of wishes[lang]) for (const extra of [{}, { proposals: [{ type: 'agreement', npc: pim, accepted: true }] }]) {
      const r = await play(structuredClone(base), text, { ...reply(yes), ...extra });
      ok(!r.state.party.companions.length && !r.state.npcs[pim].service && r.state.purse.bits === base.purse.bits, lang + ' not a hire: ' + text);
    }
    // The person is willing and waits; the player's own yes closes it, once.
    let r = await play(structuredClone(base), t(lang, 'I want to hire Pim as a guide for 2 Tides', 'Quiero contratar a Pim como guía por 2 Mareas'), yes);
    ok(seen.narrate.resolution.agreement.undecided && seen.narrate.resolution.agreement.noPayment && r.response.narration.endsWith(t(lang, 'Pim waits for your decision.', 'Pim espera tu decisión.')), lang + ' the willing person waits for the player');
    r = await play(r.state, t(lang, '"Deal, 2 Tides."', '"Trato hecho, 2 Mareas."'), t(lang, 'Pim pockets the coins. "This way," he says.', 'Pim se guarda las monedas. "Por aquí", dice.'));
    ok(r.state.party.companions.includes(pim) && base.purse.bits - r.state.purse.bits === 20, lang + ' the player closes the deal and pays once');
    r = await play(structuredClone(base), t(lang, '"Deal? I will think about it."', '"De acuerdo, lo pensaré."'), yes);
    ok(!r.state.party.companions.length && r.state.purse.bits === base.purse.bits, lang + ' putting it off is not a deal');
    // Somebody else's nod is not the hired person's yes.
    r = await play(structuredClone(base), t(lang, '*I hire the boy as a guide for 2 Tides*', '*Contrato al chico como guía por 2 Mareas*'), t(lang, 'Nell nods. "Good idea," she says. The boy studies your boots.', 'Nell asiente. "Buena idea", dice. El chico te mira las botas.'));
    ok(!r.state.party.companions.length && r.state.purse.bits === base.purse.bits, lang + ' only their own yes counts');
    // An old journal: a wish recovers a hire only when the story itself settled it, and never charges.
    const old = lines => { const s = start(lang); s.history.turns = lines.length; return E.reconcile(s, lines.map(([text, narration], i) => ({ turn: i + 1, kind: 'free', actionId: null, text, narration, end: null }))); };
    const ask = [t(lang, '"What is your name?"', '"¿Cómo te llamas?"'), t(lang, '"Pim," the boy answers.', '"Pim", responde el chico.')], wish = wishes[lang][0];
    let s = old([ask, [wish, yes]]); ok(local(s, 'Pim') && !s.party.companions.length, lang + ' an old wish stays a wish');
    s = old([ask, [wish, t(lang, 'You hire Pim as your guide. "Deal," he says.', 'Contratas a Pim como guía. "Trato hecho", dice.')]]); ok(s.party.companions.length === 1 && s.purse.bits === start(lang).purse.bits, lang + ' an old hire the story settled is recovered for free');
  }
}

// ---------------------------------------------------------------- opening and closing, again and again
for (const lang of ['en', 'es']) {
  let say = reply('…');
  const narrator = { id: 'script', live: false, interpret: async () => ({ proposal: { affordance: null, intent: 'x', check: null }, usage: {} }), narrate: async () => ({ proposal: say, usage: {} }) };
  const env = { SOLO_USER_TURNS_PER_MINUTE: '1000', SOLO_USER_DAILY_TURNS: '1000' };
  const first = makeService({ narrator, env }), { db } = first, { cookie } = signIn(db, { email: `reopen-${lang}@example.test` });
  // A new service each time: nothing can be remembered between openings except the database.
  const open = () => client(makeService({ db, narrator, env }).service, cookie);
  const made = await open().post('/api/solo/saves', { requestId: rid(), character: CHARACTER, startId: 'goldwind', language: lang });
  const id = made.body.save.id, path = '/api/solo/saves/' + id, raw = () => db.sql.prepare('SELECT state,version FROM solo_saves WHERE id=?').get(id), state = () => JSON.parse(raw().state), put = s => db.sql.prepare('UPDATE solo_saves SET state=? WHERE id=?').run(JSON.stringify(s), id);
  const act = async (action, words) => { say = reply(words); const r = await open().post(path + '/turns', { turnId: rid('t'), expectedVersion: raw().version, action: typeof action === 'string' ? free(action) : action }); if (r.status !== 200) throw new Error(JSON.stringify(r.body)); return r.body; };
  const crowd = s => Object.values(s.npcs).filter(n => n.id.startsWith('local:scene:')).map(n => n.id + ':' + n.name.en + ':' + n.status + ':' + (n.service?.kind || '')).join('|');
  { const s = state(); s.location = { placeId: s.npcs[NELL].placeId, siteId: s.npcs[NELL].siteId }; s.npcs[NELL].met = true; s.history.focus = NELL; put(s); }
  await act(t(lang, '*I hire the boy as our guide and offer him 2 Tides* "What is your name?"', '*Contrato al muchacho como guía y le ofrezco 2 Mareas* "¿Cómo te llamas?"'), t(lang, '"Pim," he answers, and pockets the coins. "Deal."', '"Pim", responde, y se guarda las monedas. "Trato hecho."'));
  await act(t(lang, '"And you?"', '"¿Y tú quién eres?"'), t(lang, '"Orrik," says the porter. "I carry crates."', '"Orrik", dice el cargador. "Cargo cajas."'));
  { const s = state(); for (const n of Object.values(s.npcs)) if (n.id.startsWith('local:scene:')) delete s.npcs[n.id]; s.party.companions = []; delete s.socialContinuity; delete s.history.continuity; s.history.focus = NELL; s.history.lastExchange = null; put(s); }
  const stored = raw().state, before = state();
  const one = JSON.stringify((await open().get(path)).body);
  for (let i = 0; i < 25; i++) { const A = open(); if (JSON.stringify((await A.get(path)).body) !== one) throw new Error('view changed'); await A.get(path + '/turns'); await A.get(path + '/export'); }
  ok(raw().state === stored, lang + ' opening twenty-six times writes nothing');
  const view = JSON.parse(one).view, cast = crowd(view), guide = view.party.companions[0];
  ok(view.party.companions.length === 1 && view.npcs[guide].name.en === 'Pim' && view.purse.bits === before.purse.bits, lang + ' and always shows the same recovered guide');
  // Writes that are not turns, then more openings, then play, then more openings.
  for (const language of [lang === 'es' ? 'en' : 'es', lang]) ok((await open().post(path + '/language', { expectedVersion: raw().version, language })).status === 200, lang + ' language switch');
  for (let i = 0; i < 5; i++) await open().get(path);
  ok(crowd(state()) === cast && state().party.companions.length === 1 && state().purse.bits === before.purse.bits, lang + ' saved once by the first write, not once per write');
  for (let i = 0; i < 4; i++) { await act(t(lang, 'I walk on', 'Sigo caminando'), t(lang, 'The street narrows.', 'La calle se estrecha.')); await open().get(path); }
  ok(crowd(state()) === cast && state().npcs[guide].memory.filter(m => /guide/.test(m.text)).length === 1 && state().purse.bits === before.purse.bits, lang + ' playing and reopening adds nobody and nothing');
  const undone = await open().post(path + '/retcon', { expectedVersion: raw().version, requestId: rid() });
  for (let i = 0; i < 5; i++) await open().get(path);
  ok(undone.status === 200 && crowd(state()) === cast, lang + ' nor does a Retcon in between');
  // The id shown when opening is the id that can be acted on, and a goodbye survives every reopening.
  await act({ type: 'choice', choiceId: 'dismiss:' + guide }, t(lang, 'You part ways.', 'Se separan.'));
  for (let i = 0; i < 10; i++) await open().get(path);
  ok(!state().party.companions.length && !(await open().get(path)).body.view.party.companions.length, lang + ' a dismissed guide stays dismissed');
}

// ---------------------------------------------------------------- the emergency reply
// It waits with the player: no time, coins, items, health, attempts or memory, and never the same one twice.
for (const lang of ['en', 'es']) {
  const cost = s => { const c = structuredClone(s); for (const k of ['turns', 'continuity', 'held', 'focus']) delete c.history[k]; return canonical(c); };
  let s = (await play(start(lang), t(lang, '"What is your name?"', '"¿Cómo te llamas?"'), t(lang, '"Pim," the boy answers.', '"Pim", responde el chico.'))).state;
  const pim = local(s, 'Pim').id, room = E.affordances(s).find(a => a.id === 'lodging:rent');
  if (room?.available) { s = (await play(s, { type: 'choice', choiceId: 'lodging:rent' }, 'x')).state; s = (await play(s, { type: 'choice', choiceId: 'lodging:leave' }, 'x')).state; s.time.elapsedMinutes = s.lodging.expiresAt - 8; s = (await play(s, t(lang, 'I walk on', 'Sigo caminando'), 'x')).state; }
  ok(s.lodging && s.time.elapsedMinutes === s.lodging.expiresAt - 3, lang + ' a paid room with three minutes left');
  const wrong = { ...reply(t(lang, 'Nell shrugs. "No idea," says Nell.', 'Nell se encoge de hombros. "Ni idea", dice Nell.')), speaker: NELL, proposals: [{ type: 'time', minutes: 60 }, { type: 'npc_memory', npc: NELL, text: 'x' }, { type: 'event', text: 'x' }] };
  const line = t(lang, 'Pim, what do you think?', 'Pim, ¿qué opinas?');
  let r = await play(s, line, wrong), h = r.state;
  ok(r.response.action.kind === 'held' && r.response.narration.startsWith('Pim') && r.response.delta.minutes === 0 && r.response.delta.bits === 0, lang + ' the emergency reply is free');
  ok(cost(h) === cost(s) && h.lodging && h.history.focus === pim && h.history.turns === s.history.turns + 1, lang + ' nothing of the character is spent, not even the room');
  ok(!JSON.stringify([h.history.recent, h.history.lastExchange, h.history.summary, h.npcs[pim]]).includes(r.response.narration), lang + ' the narrator never reads it back');
  // The same failure again does not produce it again: the scene goes on.
  r = await play(h, line, wrong);
  ok(seen.narrate.conversation.retryNote && r.response.action.kind !== 'held' && r.response.narration.includes('Nell') && !r.state.history.held, lang + ' never twice in a row');
  r = await play(h, line, t(lang, 'Pim grins. "Left at the well," he says.', 'Pim sonríe. "A la izquierda en el pozo", dice.'));
  ok(r.response.speaker.id === pim && !r.state.history.held, lang + ' and the conversation simply continues');
  await play(r.state, line, 'x'); ok(!seen.narrate.conversation.retryNote, lang + ' the note to the narrator is given once');
  // A hire caught by it is neither closed nor charged, and the offer on the table survives.
  const offered = (await play(structuredClone(s), t(lang, '"How much to be our guide?"', '"¿Cuánto por ser nuestro guía?"'), { ...reply(t(lang, '"Two Tides," says Pim.', '"Dos Mareas", dice Pim.')), speaker: pim })).state;
  r = await play(offered, t(lang, '*I hire Pim as our guide for 2 Tides*', '*Contrato a Pim como guía por 2 Mareas*'), wrong);
  ok(r.response.action.kind === 'held' && !r.state.party.companions.length && r.state.purse.bits === offered.purse.bits, lang + ' no hire and no coins on an emergency reply');
  r = await play(r.state, t(lang, '"Deal, here you go."', '"Trato hecho, aquí tienes."'), t(lang, 'Pim takes the coins. "This way," he says.', 'Pim toma las monedas. "Por aquí", dice.'));
  ok(r.state.party.companions.includes(pim) && offered.purse.bits - r.state.purse.bits === 20, lang + ' the terms were not forgotten: closed and paid once');
  // What the engine had already resolved is told as such: the coins the player handed over, once.
  r = await play(offered, t(lang, 'I hand Pim 1 Tide', 'Le pago 1 Marea a Pim'), wrong);
  ok(r.response.action.kind === 'pay' && offered.purse.bits - r.state.purse.bits === 10 && /10/.test(r.response.narration), lang + ' an ordered payment is reported, not hidden behind a neutral line');
  // Turning to somebody else is the player's move, and stands even if the reply is unusable.
  r = await play(s, t(lang, 'I ask another person about the tide', 'Pregunto a otra persona por la marea'), wrong);
  ok(r.response.action.kind === 'held' && r.state.history.focus === null && r.state.history.lastExchange === null, lang + ' the previous conversation does not come back by itself');
  // Other unusable replies: ten in a row cost nothing, and no two consecutive lines are the same.
  const oswin = Object.values(s.npcs).find(n => n.id !== NELL && !n.id.startsWith('local:scene:') && n.saveLocal && (n.siteId ?? null) !== s.location.siteId); oswin.met = true;
  const canon = [...W.entries.values()].find(e => e.category === 'folk' && /^\p{Lu}\p{Ll}{3,} \p{Lu}\p{Ll}+$/u.test(e.title.en)).title.en;
  for (const [reason, bad] of [['absent', { ...reply('"x"'), speaker: oswin.id }], ['name', reply(t(lang, `A man named ${canon} nods.`, `Un hombre llamado ${canon} asiente.`))], ['bookkeeping', reply(t(lang, '[GM: not recorded in the game state.]', '[GM: no quedó registrado en el estado del juego.]'))]]) {
    let now = structuredClone(s), last = ''; const begin = cost(now);
    for (let i = 0; i < 10; i++) { const q = await play(now, t(lang, 'I look at the sails', 'Miro las velas'), bad); if (q.state.history.held?.reason !== reason) throw new Error('FAILED: ' + lang + ' ' + reason + ' ' + q.response.narration); if (q.response.narration === last) throw new Error('FAILED: repeated ' + reason); last = q.response.narration; now = q.state; }
    ok(cost(now) === begin, lang + ' ten unusable replies in a row cost nothing: ' + reason);
    validateState(now, W);
  }
}
{
  // Through the service: it is a turn like any other (version, journal, Retcon), and never evidence of anything.
  let say; const narrator = { id: 'script', live: false, interpret: async () => ({ proposal: { affordance: null, intent: 'x', check: null }, usage: {} }), narrate: async () => ({ proposal: say, usage: {} }) };
  const { db, service } = makeService({ narrator, env: { SOLO_USER_TURNS_PER_MINUTE: '1000', SOLO_USER_DAILY_TURNS: '1000' } }), { cookie } = signIn(db, { email: 'held@example.test' }), A = client(service, cookie);
  const id = (await A.post('/api/solo/saves', { requestId: rid(), character: CHARACTER, startId: 'goldwind', language: 'en' })).body.save.id, path = '/api/solo/saves/' + id;
  const row = () => db.sql.prepare('SELECT state,version FROM solo_saves WHERE id=?').get(id), act = async (text, p) => { say = p; return (await A.post(path + '/turns', { turnId: rid('t'), expectedVersion: row().version, action: free(text) })).body; };
  { const s = JSON.parse(row().state); s.location = { placeId: s.npcs[NELL].placeId, siteId: s.npcs[NELL].siteId }; s.npcs[NELL].met = true; db.sql.prepare('UPDATE solo_saves SET state=? WHERE id=?').run(JSON.stringify(s), id); }
  await act('"What is your name?"', reply('"Pim," the boy answers.'));
  const purse = JSON.parse(row().state).purse.bits, clock = JSON.parse(row().state).time.elapsedMinutes;
  const heldTurn = await act('Pim, I hire you as our guide for 2 Tides', { ...reply('Nell laughs. "Deal!" says Nell.'), speaker: NELL });
  ok(heldTurn.turn.action.kind === 'held' && heldTurn.retconAvailable && JSON.parse(row().state).time.elapsedMinutes === clock, 'held through the service, with Retcon available');
  { const s = JSON.parse(row().state); s.history.continuity = 0; for (const n of Object.values(s.npcs)) if (n.id.startsWith('local:scene:')) delete s.npcs[n.id]; delete s.socialContinuity; s.history.focus = null; delete s.history.held; db.sql.prepare('UPDATE solo_saves SET state=? WHERE id=?').run(JSON.stringify(s), id); }
  const view = (await A.get(path)).body.view; ok(!view.party.companions.length && view.purse.bits === purse, 'an emergency reply is never read as an agreement');
  ok((await A.get(path + '/turns')).body.turns.length === 2, 'the journal stays readable');
}

// ---------------------------------------------------------------- the provider repairs inside its allowance
{
  const calls = [], answers = [];
  const fetchImpl = async (url, init) => { calls.push(JSON.parse(init.body)); return new Response(JSON.stringify({ choices: [{ message: { content: JSON.stringify(answers.shift()) }, finish_reason: 'stop' }], usage: { prompt_tokens: 10, completion_tokens: 10 } }), { status: 200, headers: { 'content-type': 'application/json' } }); };
  const n = createProviderNarrator({ format: 'openai', model: 'synthetic', apiKey: 'synthetic', pricing: { inputPerMTok: 1, outputPerMTok: 1 }, fetchImpl });
  let s = (await play(start('en'), '*I hire the boy as our guide* "What is your name?"', '"Pim," he answers. "Deal."')).state;
  const ctx = { ...E.contextFor(s, free('Pim, lead the way'), E.affordances(s), []), resolution: { affordance: null, delta: {} } }, id = local(s, 'Pim').id;
  const wrong = reply('Nell shrugs. "Who is that?" she asks the crowd around her, and waits for an answer.', { speaker: NELL }), right = reply('Pim nods. "This way," he says, and sets off along the quay.', { speaker: id });
  answers.push(wrong, right); let r = await n.narrate(ctx);
  ok(calls.length === 2 && r.proposal.speaker === id && /speaking to Pim/.test(calls[1].messages.at(-1).content), 'someone else answering gets one repair');
  calls.length = 0; answers.push(wrong, wrong); r = await n.narrate(ctx);
  ok(calls.length === 2 && r.proposal.speaker === NELL, 'never a third call; the engine settles the rest');
  calls.length = 0; answers.push(wrong); await n.withAttempts(1).narrate(ctx); ok(calls.length === 1, 'a single-attempt turn is respected');
  calls.length = 0; answers.push(reply('Pim pockets the coins and grins. "Deal," he says.', { speaker: id }), right);
  await n.narrate({ ...ctx, resolution: { affordance: null, delta: {}, agreement: { undecided: true, noPayment: true } } });
  ok(calls.length === 2 && /has not agreed or paid/.test(calls[1].messages.at(-1).content), 'a wish narrated as a closed deal gets the same single repair');
  const echo = 'The clerk taps the counter and says the office opens at the third bell, that the queue forms by the blue door and that nobody gets in without a stamped slip from the harbor.';
  calls.length = 0; answers.push(reply(echo), right); await n.narrate({ ...ctx, conversation: { focus: null, lastExchange: { player: 'x', reply: echo } } });
  ok(calls.length === 2, 'the same reply twice in a row is asked to move on');
}

// ---------------------------------------------------------------- objectives and loops
for (const lang of ['en', 'es']) {
  let s = start(lang);
  autoObjective(s, t(lang, 'I am looking for the harbor clerk', 'Busco a la escribana del puerto'), 1);
  const first = activeObjective(s).id; s.history.turns = 3;
  autoObjective(s, t(lang, 'I am looking for a dress shop', 'Busco una tienda de vestidos'), 4); s.history.turns = 4;
  ok(activeObjective(s).id !== first && s.objectives.find(g => g.id === first).status === 'paused', lang + ' a new search replaces the one in progress');
  validateState(s, W);
  s = start(lang); applyObjectiveCommand(s, objectiveCommand(t(lang, 'Goal: Find my sister', 'Objetivo: Encontrar a mi hermana')), 1); s.history.turns = 1;
  ok(!autoObjective(s, t(lang, 'I am looking for a dress shop', 'Busco una tienda de vestidos'), 2) && /sister|hermana/.test(activeObjective(s).title), lang + ' an objective the player wrote stays');
  s = start(lang); let r = await play(s, t(lang, 'I am looking for a guide', 'Busco un guía'), t(lang, 'Porters shout across the quay.', 'Los cargadores gritan en el muelle.'));
  ok(activeObjective(r.state), lang + ' search captured');
  r = await play(r.state, t(lang, '*I hire the boy as a guide* "What is your name?"', '*Contrato al muchacho como guía* "¿Cómo te llamas?"'), t(lang, '"Pim," he answers. "Deal."', '"Pim", responde. "Trato hecho."'));
  ok(!activeObjective(r.state) && r.state.objectives[0].status === 'completed', lang + ' finding who you were looking for closes the search');
  s = (await play(start(lang), t(lang, 'I am looking for a lost locket', 'Busco un relicario perdido'), 'x')).state;
  for (let i = 0; i < 13; i++) s = (await play(s, t(lang, 'I enjoy the breeze', 'Disfruto la brisa'), t(lang, 'The breeze is mild.', 'La brisa es suave.'))).state;
  ok(!activeObjective(s) && s.objectives[0].status === 'paused', lang + ' a search left behind stops steering');
}
ok(requestSignature('Le pido al guía que me lleve al puerto') === requestSignature('Le pido al guía que me lleve al puerto, por favor'), 'courtesy does not hide a repeated request');
ok(requestSignature('Lead me to the harbor') === requestSignature('Please lead me to the harbor again'), 'filler does not hide a repeated request');
ok(requestSignature('Lead me to the harbor') !== requestSignature('Lead me to the market'), 'another destination is another request');

// ---------------------------------------------------------------- bounds
{
  const s = start('en');
  for (let i = 0; Object.keys(s.npcs).length < LIMITS.npcs; i++) C.registerPerson(s, { name: 'Extra' + i, ...s.location, turn: 0, limit: LIMITS.npcs });
  const r = await play(s, '*I hire the boy as our guide for 2 Tides* "What is your name?"', '"Pim," he answers. "Deal."');
  ok(Object.keys(r.state.npcs).length === LIMITS.npcs && r.state.purse.bits === s.purse.bits, 'a full cast charges nobody for a guide it cannot keep');
  const full = start('en'); for (const x of ['Ada', 'Bex', 'Cam']) C.recordAgreement(full, C.registerPerson(full, { name: x, ...full.location, turn: 0, limit: 200 }), { service: 'helper', turn: 0, companions: 3 });
  const f = await play(full, '*I hire the boy as our guide* "What is your name?"', '"Pim," he answers. "Deal."');
  ok(f.state.party.companions.length === 3 && local(f.state, 'Pim').service && /party is full/.test(f.response.narration), 'a full party is said in the story, not lost');
  const bad = structuredClone(full); bad.npcs[full.party.companions[0]].service.kind = 'king'; let threw = false; try { validateState(bad, W); } catch { threw = true; } ok(threw, 'an invented kind of agreement is refused');
  const old = start('en'); ok(validateState(old, W) && old.history.continuity === undefined, 'older saves need no new field');
}
console.log(`${counter.count} narrative continuity assertions passed`);
