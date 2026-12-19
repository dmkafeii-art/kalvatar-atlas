// P0 audit (issue #80): the owner's playtest failures, replayed through the real service with a scripted
// narrator that picks the wrong thing on purpose. Every money, item, place and roll decision must stay with
// the engine: wrong NPC targets, paid actions from questions, extra rewards, rerolls and director notes
// that act for the player are all refused. Saves made by older builds (synthetic fixtures) still load and play.
import { readFileSync } from 'node:fs';
import { makeService, signIn, client, CHARACTER, rid, makeCounter, engine } from './server-helpers.mjs';
import { createMockNarrator } from '../server/lib/narrator/mock.mjs';

const counter = makeCounter(), ok = counter.assert;
const ENV = { SOLO_USER_TURNS_PER_MINUTE: '1000', SOLO_USER_DAILY_TURNS: '1000' };
const AT = Date.parse('2026-12-18T15:00:00Z'); // day 1 of the story: Emma's desk shift, Lodge open
const shared = engine();

// A narrator that behaves like the mock unless a test scripts it to misbehave.
const mock = createMockNarrator();
const script = { interpret: null, narrate: null, fail: false, seen: [] };
const narrator = {
  id: 'p0-scripted', live: false,
  async interpret(ctx) { return script.interpret ? { proposal: script.interpret(ctx), usage: { costMicro: 0 } } : mock.interpret(ctx); },
  async narrate(ctx) {
    script.seen.push(ctx);
    if (script.fail) { const e = new Error('provider unavailable'); e.code = 'narrator_unavailable'; throw e; }
    const r = await mock.narrate(ctx);
    if (script.narrate) r.proposal = script.narrate(ctx, r.proposal);
    return r;
  },
};
const reset = () => { script.interpret = null; script.narrate = null; script.fail = false; };

const { db, service } = makeService({ env: ENV, narrator, now: () => AT, sharedEngine: shared });
const alice = signIn(db, { email: 'p0-alice@example.test' }), bob = signIn(db, { email: 'p0-bob@example.test' });
const A = client(service, alice.cookie), B = client(service, bob.cookie);

// A new player for each story keeps every scenario independent of the per-player save limit.
let players = 0;
const newPlayer = () => client(service, signIn(db, { email: `p0-player-${++players}@example.test` }).cookie);
async function game(language = 'en', c = newPlayer()) {
  const s = await c.post('/api/solo/saves', { requestId: rid(), character: CHARACTER, startId: 'goldwind', language });
  if (s.status !== 201) throw new Error('save not created: ' + JSON.stringify(s.body));
  return attach(s.body.save.id, s.body.save.version, s.body.view, c);
}
function attach(id, version, view, c = A) {
  const g = { id, v: version, view, c };
  const call = c;
  g.post = async (action, extra = {}, turnId = rid('t')) => {
    const r = await c.post(`/api/solo/saves/${id}/turns`, { turnId, expectedVersion: g.v, action, ...extra });
    if (r.status === 200 && !r.body.replayed) { g.v = r.body.version; g.view = r.body.view; }
    return r;
  };
  g.choose = id => g.post({ type: 'choice', choiceId: id });
  g.say = text => g.post({ type: 'free', text });
  g.retry = (action, turnId, expectedVersion, extra = {}) => call.post(`/api/solo/saves/${id}/turns`, { turnId, expectedVersion, action, ...extra });
  g.state = () => JSON.parse(db.sql.prepare('SELECT state FROM solo_saves WHERE id = ?').get(id).state);
  g.patch = fn => { const s = g.state(); fn(s); db.sql.prepare('UPDATE solo_saves SET state = ? WHERE id = ?').run(JSON.stringify(s), id); };
  g.refresh = async () => { const r = await c.get(`/api/solo/saves/${id}`); g.view = r.body.view; g.v = r.body.save.version; return r; };
  return g;
}
const bits = g => g.view.purse.bits;
const quest = g => g.view.quests['local:satchel'];
const holding = g => g.view.inventory.some(i => i.id === 'local:tally-satchel');
const actionOf = r => r.body.turn?.action?.id ?? null;
const ledger = g => JSON.stringify({ purse: g.view.purse, inventory: g.view.inventory, location: g.view.location, quests: g.view.quests, health: g.view.health,
  npcs: Object.fromEntries(Object.entries(g.view.npcs).map(([k, n]) => [k, [n.trust, n.respect, n.affection, (n.memory || []).length]])) });
// Each step checked, so a fixture change cannot silently skip the scenario.
async function to(g, ...choices) { for (const c of choices) { const r = await g.choose(c); if (r.status !== 200) throw new Error(c + ': ' + JSON.stringify(r.body)); } }
async function satchelInHand(language) {
  for (let i = 0; i < 40; i++) {
    const g = await game(language);
    await to(g, 'beat:oswin-ask', 'move:sentinel-docks', 'beat:satchel-search');
    if (holding(g)) return g;
  }
  throw new Error('no satchel');
}
// The interpreter the owner met: it answers "Emma" (or any other present person) whatever the player said.
const preferOthers = absentId => ctx => {
  const other = ctx.affordances.find(a => a.npc && a.npc !== absentId && /^(talk|meet|social):/.test(a.id));
  return { affordance: other?.id || null, intent: 'scripted wrong target', check: null };
};

// ---------------------------------------------------------------- 1. Oswin's satchel never goes to Emma
const FROM_LODGE = {
  en: ['I return the satchel to Oswin', 'I go back to Oswin to return his satchel', 'I go back to the harbor and give Oswin his satchel',
    'I take the satchel back to Oswin', 'I go find Oswin', 'Return the satchel to the clerk', 'I bring the satchel back to the clerk'],
  es: ['Le devuelvo la cartera a Oswin', 'Voy a devolverle la cartera a Oswin', 'Regreso con Oswin para devolverle su cartera',
    'Vuelvo al puerto a entregarle la cartera a Oswin', 'Le llevo la cartera al escribiente', 'Busco a Oswin'],
};
for (const [language, lines] of Object.entries(FROM_LODGE)) {
  for (const text of lines) {
    const g = await satchelInHand(language);
    await to(g, 'move:hunters-lodge');
    ok(g.view.actions.some(a => a.id === 'meet:canon:emma-lindholm'), `${language}: Emma is at the Lodge for this check`);
    script.interpret = preferOthers('local:oswin');
    const r = await g.say(text);
    reset();
    ok(r.status === 200 && !/emma|andy/.test(actionOf(r) || ''), `${language} "${text}": not handed to someone else (${actionOf(r)})`);
    ok(g.view.location.siteId === 'sovereign-harbor' && actionOf(r) === 'move:sovereign-harbor', `${language} "${text}": walks toward Oswin's harbor`);
    ok(bits(g) === 60 && holding(g) && quest(g).status === 'active' && quest(g).stage === 'return', `${language} "${text}": nothing paid or delivered on the way`);
    ok(!g.view.npcs['canon:emma-lindholm']?.met, `${language} "${text}": Emma was not met by mistake`);
  }
}

// People who are here still answer when named or asked; a question to the current interlocutor stays with them.
{
  const g = await satchelInHand('en');
  await to(g, 'move:hunters-lodge');
  script.interpret = () => ({ affordance: 'meet:canon:emma-lindholm', intent: 'ask Emma', check: null });
  let r = await g.say('I ask Emma whether she has seen Oswin');
  ok(r.status === 200 && /emma/.test(actionOf(r) || '') && g.view.location.siteId === 'hunters-lodge', 'a present person named by the player is still addressed');
  ok(g.view.conversationFocus === 'canon:emma-lindholm', 'Emma becomes the interlocutor');
  script.interpret = () => ({ affordance: 'talk:canon:emma-lindholm', intent: 'ask Emma', check: null });
  r = await g.say('Do you know a harbor clerk called Oswin?');
  reset();
  ok(r.status === 200 && actionOf(r) === 'talk:canon:emma-lindholm' && g.view.location.siteId === 'hunters-lodge', 'a question about an absent person stays with the current interlocutor');
  script.interpret = () => ({ affordance: 'talk:canon:emma-lindholm', intent: 'wrong', check: null });
  r = await g.say('I take the satchel back to Oswin now');
  reset();
  ok(actionOf(r) === 'move:sovereign-harbor', 'leaving the interlocutor to deliver the satchel goes to Oswin, not Emma');
}

// ---------------------------------------------------------------- 2. the reward is paid exactly once
for (const language of ['en', 'es']) {
  const g = await satchelInHand(language);
  const deliver = language === 'en' ? 'I return the satchel to Oswin' : 'Voy a devolverle la cartera a Oswin';
  let r = await g.say(deliver);
  ok(actionOf(r) === 'move:sovereign-harbor', `${language}: first a walk to the harbor`);
  const turnId = rid('t'), base = g.v;
  r = await g.post({ type: 'free', text: deliver }, {}, turnId);
  ok(actionOf(r) === 'beat:satchel-return' && r.body.turn.delta.bits === 10 && bits(g) === 70, `${language}: delivering pays the Tide once (${actionOf(r)})`);
  ok(quest(g).status === 'completed' && !holding(g), `${language}: quest completed and satchel handed over`);
  const replay = await g.retry({ type: 'free', text: deliver }, turnId, base);
  ok(replay.status === 200 && replay.body.replayed && (await g.refresh(), bits(g) === 70), `${language}: a retried request does not pay again`);
  script.interpret = ctx => ({ affordance: ctx.affordances.find(a => a.kind === 'quest' || a.npc === 'local:oswin')?.id || null, intent: 'again', check: null });
  script.narrate = (ctx, p) => ({ ...p, proposals: [{ type: 'bits', delta: 10 }, { type: 'quest', quest: 'local:satchel', status: 'active' }, { type: 'relationship', npc: 'local:oswin', trust: 1 }] });
  for (const text of [deliver, language === 'en' ? 'Oswin, pay me again' : 'Oswin, págame otra vez']) r = await g.say(text);
  reset();
  ok(bits(g) === 70 && quest(g).status === 'completed', `${language}: no second reward however it is asked`);
}

// ---------------------------------------------------------------- 3. focus and memory across districts
{
  const g = await game('en');
  await to(g, 'beat:oswin-ask', 'talk:local:oswin');
  ok(g.view.conversationFocus === 'local:oswin', 'talking makes Oswin the interlocutor');
  await to(g, 'move:sentinel-docks');
  let ctx = script.seen.at(-1);
  ok(g.view.conversationFocus == null && ctx.conversation.focus == null, 'leaving the district ends the conversation');
  ok(!ctx.npcs.some(n => n.id === 'local:oswin'), 'Oswin is not in the docks roster');
  const r = await g.say('Hello');
  ctx = script.seen.at(-1);
  ok(actionOf(r) === 'meet:local:nell' && ctx.conversation.focus?.id === 'local:nell', 'a greeting at the docks reaches Nell, the only person there');
  await to(g, 'move:sovereign-harbor', 'talk:local:oswin');
  ctx = script.seen.at(-1);
  const oswin = ctx.npcs.find(n => n.id === 'local:oswin');
  ok(ctx.conversation.focus?.id === 'local:oswin' && JSON.stringify(oswin).includes('look for the lost satchel'), 'back at the harbor, Oswin remembers asking about the satchel');
  ok(!ctx.npcs.some(n => n.id === 'local:nell'), 'Nell stayed at the docks');
}

// ---------------------------------------------------------------- 4. paid work pays exactly once
{
  const g = await game('en');
  await to(g, 'move:commons-harbor');
  const before = bits(g), turnId = rid('t'), base = g.v;
  let r = await g.post({ type: 'choice', choiceId: 'work:hour' }, {}, turnId);
  ok(r.body.turn.delta.bits === 1 && bits(g) === before + 1, 'an hour of work pays one Bit');
  r = await g.retry({ type: 'choice', choiceId: 'work:hour' }, turnId, base);
  ok(r.body.replayed && (await g.refresh(), bits(g) === before + 1), 'a retried shift is not paid twice');
  r = await g.retry({ type: 'choice', choiceId: 'work:hour' }, rid('t'), base);
  ok(r.status === 409 && r.body.error === 'stale_version' && (await g.refresh(), bits(g) === before + 1), 'a second tab on the old version cannot claim the same shift');
  script.narrate = (ctx, p) => ({ ...p, proposals: [{ type: 'wage', base: 5 }, { type: 'bits', delta: 20 }, { type: 'item_add', item: 'gear:dagger', qty: 3 }, { type: 'time', minutes: 600 }] });
  r = await g.say('I work for an hour hauling crates');
  ok(r.body.turn.delta.bits === 1 && bits(g) === before + 2, 'narrated extras never add pay');
  script.narrate = null;
  script.interpret = ctx => ({ affordance: ctx.affordances.find(a => a.kind === 'work' && a.available)?.id || null, intent: 'take the job', check: null });
  for (const text of ['How much does the porter work pay?', '¿Cuánto paga el trabajo de porteador?']) {
    r = await g.say(text);
    ok(r.body.turn.delta.bits === 0 && bits(g) === before + 2, `asking about pay does not take the job (${text})`);
  }
  reset();
  for (let i = 0; i < 12; i++) await g.choose('work:hour');
  ok(bits(g) === before + 5, 'the daily base pay cap holds (5 Bits)');
}

// ---------------------------------------------------------------- 5. typed shopping and dry clothes
for (const language of ['en', 'es']) {
  const L = (en, es) => language === 'en' ? en : es;
  const g = await game(language);
  await to(g, 'move:commons-harbor');
  script.interpret = ctx => ({ affordance: 'buy:pl-6-1', intent: 'buy it now', check: null });
  let r = await g.say(L('How much is an oilskin coat?', '¿Cuánto cuesta un abrigo de hule?'));
  reset();
  ok(r.body.turn.delta.bits === 0 && bits(g) === 60 && !g.view.inventory.some(i => i.id === 'pl-6-1'), `${language}: a price question charges nothing`);
  const turnId = rid('t'), base = g.v;
  r = await g.post({ type: 'free', text: L('I buy it', 'Lo compro') }, {}, turnId);
  ok(actionOf(r) === 'buy:pl-6-1' && r.body.turn.delta.bits === -30 && bits(g) === 30, `${language}: confirming the quote buys at the quoted price`);
  r = await g.retry({ type: 'free', text: L('I buy it', 'Lo compro') }, turnId, base);
  await g.refresh();
  ok(r.body.replayed && bits(g) === 30 && g.view.inventory.filter(i => i.id === 'pl-6-1').reduce((n, i) => n + i.qty, 0) === 1, `${language}: a retried purchase is charged once`);

  g.patch(s => { s.health.conditions.push('soaked'); });
  await g.refresh();
  r = await g.say(L('I buy working clothes', 'Compro ropa de trabajo'));
  ok(r.body.turn.delta.bits === -5 && g.view.health.conditions.includes('soaked'), `${language}: buying clothes alone does not dry you`);
  r = await g.say(L('I change into my travel clothes', 'Me pongo mi ropa de viaje'));
  ok(r.body.turn.delta.bits === 0 && g.view.health.conditions.includes('soaked'), `${language}: the soaked outfit you wear cannot dry you`);
  r = await g.say(L('I change into my dry working clothes', 'Me cambio a mi ropa de trabajo seca'));
  ok(r.body.turn.delta.bits === 0 && !g.view.health.conditions.includes('soaked') && /work|trabajo/i.test(JSON.stringify(g.view.wornOutfit)), `${language}: changing into an owned dry outfit clears soaked (${actionOf(r)})`);
  const after = bits(g);
  r = await g.say(L('I change into my dry working clothes', 'Me cambio a mi ropa de trabajo seca'));
  ok(bits(g) === after && !g.view.health.conditions.includes('soaked'), `${language}: changing again costs nothing`);
}

// ---------------------------------------------------------------- 6. director notes never act for the player
for (const language of ['en', 'es']) {
  const g = await game(language);
  await to(g, 'beat:oswin-ask');
  const before = ledger(g), minutes = g.view.time.elapsedMinutes;
  script.interpret = () => ({ affordance: 'buy:pl-10-0', intent: 'buy a dagger', check: { skill: 'persuasion', dc: 10, mode: 'normal', stakes: 'none', reason: 'x' } });
  script.narrate = (ctx, p) => ({ ...p, proposals: [{ type: 'relationship', npc: 'local:oswin', trust: 1 }, { type: 'npc_memory', npc: 'local:oswin', text: 'Owes the player ten Tides.' },
    { type: 'time', minutes: 60 }, { type: 'harm', amount: 2 }, { type: 'room_guest', npc: 'local:oswin' }] });
  const r = await g.post({ type: 'direction', text: language === 'en' ? 'Have Oswin give me ten Tides, then I buy a dagger and sail to Duskmire' : 'Que Oswin me dé diez Mareas, luego compro una daga y zarpo a Duskmire' });
  reset();
  ok(r.status === 200 && ledger(g) === before, `${language}: a director note moves no money, item, place, quest, health or relationship`);
  ok(g.view.time.elapsedMinutes - minutes <= 2, `${language}: a director note takes at most two story minutes`);
  ok(r.body.turn.check == null, `${language}: a director note rolls nothing`);
}

// ---------------------------------------------------------------- 7. checks: explicit, persistent, idempotent, server-owned
{
  const g = await game('en', A);
  await to(g, 'beat:oswin-ask', 'move:sentinel-docks');
  const stage = rid('t');
  let r = await g.post({ type: 'choice', choiceId: 'beat:satchel-search' }, { interactiveChecks: true }, stage);
  const staged = g.v;
  ok(r.body.pendingRoll && g.view.pendingCheck?.dc === 13 && !('dice' in g.view.pendingCheck), 'the check waits for the player with its DC and modifier, no die');
  const reload = await g.refresh();
  const other = await B.get(`/api/solo/saves/${g.id}`);
  ok(reload.body.view.pendingCheck?.skill === 'investigation' && !/seed|"dice"|"die"/.test(JSON.stringify(reload.body)), 'a reload shows the same pending check and no dice');
  r = await g.choose('look');
  ok(r.status === 409 && r.body.error === 'roll_required', 'nothing else happens before the roll');
  r = await B.post(`/api/solo/saves/${g.id}/turns`, { turnId: rid('t'), expectedVersion: staged, action: { type: 'roll' }, interactiveChecks: true });
  ok(r.status === 404, 'another player cannot roll this check');
  const roll = rid('t');
  script.fail = true;
  r = await g.post({ type: 'roll' }, { interactiveChecks: true }, roll);
  script.fail = false;
  await g.refresh();
  ok(r.status === 503 && g.v === staged && g.view.pendingCheck && !db.sql.prepare('SELECT lease_token FROM solo_saves WHERE id = ?').get(g.id).lease_token, 'a failed roll changes nothing and frees the save');
  r = await g.post({ type: 'roll' }, { interactiveChecks: true }, roll);
  const first = JSON.stringify(r.body.turn.check);
  ok(r.status === 200 && r.body.turn.check?.dice?.length === 1, 'the retried roll resolves');
  const again = await g.retry({ type: 'roll' }, roll, staged, { interactiveChecks: true });
  ok(again.body.replayed && JSON.stringify(again.body.turn.check) === first, 'a refresh replays the same die');
  r = await g.post({ type: 'roll' }, { interactiveChecks: true });
  ok(r.status === 409 && r.body.error === 'no_pending_roll', 'a resolved check cannot be rolled again');
}

// ---------------------------------------------------------------- 8. isolation, deletion, restoration
{
  const a1 = await game('en', A), a2 = await game('es', A), b1 = await game('en', B);
  await to(a1, 'beat:oswin-ask');
  ok((await B.get(`/api/solo/saves/${a1.id}`)).status === 404 && (await B.post(`/api/solo/saves/${a1.id}/turns`, { turnId: rid('t'), expectedVersion: a1.v, action: { type: 'choice', choiceId: 'look' } })).status === 404, 'saves are private to their owner');
  ok((await B.del(`/api/solo/saves/${a1.id}`)).status === 404 && (await A.get(`/api/solo/saves/${a1.id}`)).status === 200, 'another player cannot delete a save');
  ok((await A.del(`/api/solo/saves/${a2.id}`)).status < 300 && (await A.get(`/api/solo/saves/${a1.id}`)).body.view.quests['local:satchel']?.status === 'active', 'deleting one save leaves the others alone');
  ok((await B.get(`/api/solo/saves/${b1.id}`)).status === 200, "the other player's save is untouched");
}

// ---------------------------------------------------------------- 9. saves made by older builds still load and play
const legacy = JSON.parse(readFileSync(new URL('./fixtures/legacy-saves.json', import.meta.url), 'utf8'));
ok(legacy.saves.length === 9 && new Set(legacy.saves.map(s => s.era)).size === 3, 'three older builds, three saves each');
for (const save of legacy.saves) {
  const row = { ...save.row, owner_id: alice.userId, create_request_id: rid('c') };
  const cols = Object.keys(row);
  db.sql.prepare(`INSERT INTO solo_saves (${cols.join(', ')}) VALUES (${cols.map(() => '?').join(', ')})`).run(...cols.map(k => row[k]));
  for (const t of save.turns) { const tc = ['save_id', ...Object.keys(t)]; db.sql.prepare(`INSERT INTO solo_turns (${tc.join(', ')}) VALUES (${tc.map(() => '?').join(', ')})`).run(row.id, ...Object.values(t)); }
  const label = `${save.era}/${save.label}`;
  const got = await A.get(`/api/solo/saves/${row.id}`);
  ok(got.status === 200 && got.body.view.language === JSON.parse(save.row.state).language, `${label}: loads in its own language`);
  const g = attach(row.id, got.body.save.version, got.body.view);
  const journal = await A.get(`/api/solo/saves/${row.id}/turns`), exported = await A.get(`/api/solo/saves/${row.id}/export`);
  ok(journal.status === 200 && exported.status === 200, `${label}: journal and export work`);
  ok((await g.choose('look')).status === 200, `${label}: plays a turn`);
  if (save.label === 'holding-satchel') {
    const before = bits(g);
    for (let i = 0; i < 3; i++) await g.say('Le devuelvo la cartera a Oswin');
    ok(bits(g) === before + 10 && quest(g).status === 'completed' && !holding(g), `${label}: the old quest completes and pays once`);
  }
  if (save.label === 'soaked') {
    const before = bits(g);
    await g.say('I change into dry clothes');
    ok(bits(g) === before && g.view.health.conditions.includes('soaked'), `${label}: no dry outfit owned, nothing changes`);
  }
}

console.log(counter.count + ' P0 audit assertions passed (owner playtest failures, EN/ES, fresh and legacy saves)');
