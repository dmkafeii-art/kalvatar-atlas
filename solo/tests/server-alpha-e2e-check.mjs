// Alpha 01, end to end on the mock narrator: create a character, start in Goldwind, finish the optional errand,
// meet and recruit a companion, buy an item, sail an Atlas route, save, reload on a fresh server and carry on.
// Runs in English (mixing typed actions and choices) and in Spanish. Nothing here touches a network.
import { makeService, signIn, client, CHARACTER, rid, makeCounter, secretLeaks } from './server-helpers.mjs';

const counter = makeCounter(), ok = counter.assert;
const at = Date.parse('2026-12-14T15:00:00Z');
const ENV = { SOLO_USER_TURNS_PER_MINUTE: '1000', SOLO_USER_DAILY_TURNS: '1000' };

async function playthrough(language, script) {
  const { db, service } = makeService({ env: ENV, now: () => at });
  const me = signIn(db, { email: `${language}@example.test` });
  const api = client(service, me.cookie);
  const created = await api.post('/api/solo/saves', { requestId: rid(), character: { ...CHARACTER, deathMode: 'checkpoint' }, origin: { people: 'humans' }, startId: 'goldwind', language });
  ok(created.status === 201, `${language}: character created`);
  const id = created.body.save.id;
  let version = 1, view = created.body.view;
  ok(view.location.placeId === 'goldwind' && view.clock.year === 175, `${language}: starts in Goldwind, 175 EC`);
  const log = [];
  for (const step of script) {
    const action = typeof step === 'string' ? { type: 'choice', choiceId: step } : step;
    const r = await api.post(`/api/solo/saves/${id}/turns`, { turnId: rid('t'), expectedVersion: version, action });
    ok(r.status === 200, `${language}: ${JSON.stringify(action)} → ${r.status} ${r.body?.error || ''} [${(r.body?.view?.choices || []).map(c => c.id).join(', ')}]`);
    ok(r.body.turn.narration.length > 0 && r.body.turn.choices.length >= 2, `${language}: narration and choices`);
    version = r.body.version; view = r.body.view;
    log.push(r.body.turn);
  }
  return { db, me, id, version, view, log, api };
}

const EN = [
  { type: 'free', text: 'I look around the harbor' },
  'beat:oswin-ask',
  { type: 'free', text: 'I go to the Sentinel Docks' },
  'beat:satchel-search',
  'beat:nell-crate',
  { type: 'free', text: 'I head back to the Sovereign Harbor' },
  'beat:satchel-return',
  'move:sentinel-docks',
  'beat:nell-news',
  { type: 'free', text: 'Nell, will you travel with me?' },
  { type: 'free', text: 'I buy an oilskin coat' },
  'travel:duskmire-haven:deck',
];
const en = await playthrough('en', EN);
const turns = en.log;
ok(turns[0].action.id === 'look' && turns[0].delta.discovered.includes('goldwind#/summary'), 'typed "look" maps to the look action and records a public fact');
ok(turns[2].action.id === 'move:sentinel-docks', 'typed movement maps to the district');
ok(turns[3].check && turns[3].check.skill === 'investigation' && turns[3].delta.items.some(i => i.id === 'local:tally-satchel'), 'the search rolls a check and finds the satchel either way');
ok(turns[4].check && turns[4].delta.met.some(m => m.id === 'local:nell'), 'the companion is met');
ok(turns[6].delta.bits === 10 && turns[6].delta.quests.some(q => q.status === 'completed' && q.rewarded), 'errand completed and paid');
ok(turns[9].action.id === 'recruit:local:nell' && turns[9].delta.party?.includes('local:nell'), 'typed request recruits Nell');
ok(turns[10].action.id === 'buy:pl-6-1' && turns[10].delta.bits === -30 && turns[10].delta.items[0].name.en === 'An oilskin coat', 'typed purchase buys the coat at the Price List price');
ok(turns[11].delta.location.placeId === 'duskmire-haven' && turns[11].delta.bits === -3 && turns[11].delta.minutes >= 24 * 60, 'a day of deck passage to Duskmire Haven for 3 Bits');
const v = en.view;
ok(v.location.placeId === 'duskmire-haven' && v.npcs['local:nell'].placeId === 'duskmire-haven' && v.party.companions[0] === 'local:nell', 'the companion travels with you');
ok(v.purse.bits === 60 + 10 - 30 - 3, 'purse adds up');
ok(v.inventory.some(i => i.itemId === 'pl-6-1' && i.source.startsWith('price-list#')) && v.inventory.filter(i => i.source === 'starting-gear').length === 6, 'the coat is in the pack with its source');
ok(v.quests['local:satchel'].saveLocal && v.events.every(e => e.saveLocal), 'everything that happened is save-local');
ok(v.clock.dayOfStory === 2 && v.clock.saveLocal, 'the calendar moved on');
ok(v.history.turns === EN.length && v.history.recent.length === Math.min(12, EN.length), 'history kept and bounded');
ok(v.npcs['local:nell'].memory.length >= 2 && v.npcs['local:oswin'].memory.length >= 2, 'NPCs remember what happened');
ok(v.discovered.length >= 1, 'discovered facts kept');

// Save and reload on a fresh server, then carry on.
const fresh = makeService({ db: en.db, env: ENV, now: () => at });
const again = client(fresh.service, en.me.cookie);
const reloaded = await again.get(`/api/solo/saves/${en.id}`);
ok(reloaded.status === 200 && JSON.stringify(reloaded.body.view) === JSON.stringify(en.view), 'reload is identical');
const more = await again.post(`/api/solo/saves/${en.id}/turns`, { turnId: rid('t'), expectedVersion: en.version, action: { type: 'free', text: 'I look around' } });
ok(more.status === 200 && more.body.view.location.placeId === 'duskmire-haven', 'play continues where it stopped');
const exported = await again.get(`/api/solo/saves/${en.id}/export`);
ok(exported.body.turns.length === EN.length + 1 && exported.body.state.history.turns === EN.length + 1, 'export holds the whole story');

// Spanish, with typed Spanish actions.
const ES = [
  { type: 'free', text: 'Miro a mi alrededor' },
  'beat:oswin-ask',
  { type: 'free', text: 'Voy a los Muelles del Centinela' },
  'beat:satchel-search',
  'beat:nell-crate',
  'move:sovereign-harbor',
  'beat:satchel-return',
  'move:sentinel-docks',
  'beat:nell-news',
  'recruit:local:nell',
  { type: 'free', text: 'Compro un abrigo encerado' },
  { type: 'free', text: 'Quiero zarpar a Refugio del Pantano del Ocaso en pasaje en cubierta' },
];
const es = await playthrough('es', ES);
ok(es.log[2].narration.startsWith('Te diriges a los Muelles del Centinela'), 'Spanish narration with Atlas names');
ok(es.log[6].narration.includes('Marea'), 'Spanish errand text');
ok(es.view.location.placeId === 'duskmire-haven' && es.view.party.companions.includes('local:nell'), 'Spanish run reaches Duskmire Haven with Nell');
ok(es.view.inventory.some(i => i.itemId === 'pl-6-1'), 'Spanish run bought the coat');

// Nothing the player's browser received in either playthrough carries GM material.
const everything = [en.log, en.view, es.log, es.view, exported.body, reloaded.body, more.body];
const leaks = secretLeaks(everything);
ok(leaks.compared > 150 && leaks.leaks.length === 0, 'no GM secret in any response of either playthrough');
ok(!/Game Master’s secrets|"secret"|"seed"/.test(JSON.stringify(everything)), 'no GM section, secret field or dice seed in any response');

console.log(`${counter.count} alpha end-to-end assertions passed (EN ${EN.length + 1} turns, ES ${ES.length} turns)`);
