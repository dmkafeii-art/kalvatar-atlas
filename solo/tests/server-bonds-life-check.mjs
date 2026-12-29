// Relationships that are lived: who may begin a private moment and where, eight ways of loving that are not one list, love
// and anger at the same time, jealousy, making up, room to be alone, what was really shared, and no romantic loops.
// Synthetic adults, simulated GM. Each rule is seen from both sides.
import { atHome, CHARACTER, engine, makeCounter } from './server-helpers.mjs';
import { epochAt } from '../server/lib/calendar.mjs';
import { diceRoller } from '../server/lib/rng.mjs';
import { normalizeNarrative } from '../character.mjs';
import { validateState } from '../server/lib/state.mjs';
import { registerPerson } from '../server/lib/continuity.mjs';
import { buildPrompt, BUDGET } from '../server/lib/narrator/prompt.mjs';
import { playerWants, otherAgrees, holdsBack } from '../server/lib/closeness.mjs';
import { KINDS, LANGUAGES, STYLES, nextAct } from '../server/lib/affection.mjs';
import { gesturesIn, moodOf, needsRoom, tiesOf } from '../server/lib/feelings.mjs';
import { heartOf, natureOf } from '../server/lib/heart.mjs';
import { labContext, LAB_FIXTURES } from '../server/lib/narrator/lab.mjs';

const E = engine(), counter = makeCounter(), ok = counter.assert, NELL = 'local:nell', t = (l, en, es) => l === 'es' ? es : en, copy = structuredClone;
const PRIVATE = normalizeNarrative({ rating: 'mature', romance: 'private', adultPlayer: true, adultCharacter: true, topics: { npcRomance: true } });
let seen = null, reply = {}, longest = 0;
const dm = { id: 's', live: false, async interpret() { return { proposal: { affordance: null, intent: 'x', check: null }, usage: {} }; }, async narrate(c) { seen = c; const p = buildPrompt('narrate', c); longest = Math.max(longest, p.turn.length); ok(p.turn.length <= BUDGET.narrate.turn && p.system.length <= BUDGET.narrate.system, 'fits the prompt'); return { proposal: { speaker: null, speech: [], choices: [], proposals: [], summary: 'x', narration: 'x', ...reply }, usage: {} }; } };
const play = async (s, a) => { seen = null; const r = await E.playTurn({ state: copy(s), action: typeof a === 'string' ? { type: 'free', text: a } : a, narrator: dm, dice: diceRoller([12, 12, 12]) }); return { ...r, state: validateState(JSON.parse(JSON.stringify(r.state)), E.world) }; };
const rule = () => seen?.romanceRule || '', dayOf = s => E.playerView(s).clock.dayOfStory;
const couple = lang => { const s = E.createState({ characterInput: CHARACTER, startId: 'goldwind', language: lang, origin: {}, epoch: epochAt(new Date('2026-12-19T15:00:00Z')) }), n = s.npcs[NELL]; s.preferences = PRIVATE; s.history.turns = 3; n.placeId = s.location.placeId; n.siteId = s.location.siteId; n.met = true; n.status = 'companion'; s.party.companions = [NELL]; s.npcs[NELL].bond = { stage: 'together', since: 1, moments: 0 }; Object.assign(s.npcs[NELL].relationship, { trust: 4, respect: 3, affection: 6 }); s.history.focus = NELL; return s; };
const says = (text, more = {}) => ({ speaker: NELL, narration: text, speech: [{ index: 0, npc: NELL }], ...more });
const open = r => Boolean(r.state.history.intimate) || r.response.choices.some(c => c.id === 'romance:fade') || Boolean(r.response.interlude);

for (const lang of ['es', 'en']) {
  const street = couple(lang), home = atHome(copy(street), NELL), kiss = t(lang, '*I kiss her slowly*', '*la beso despacio*'), yes = t(lang, '"Come here," Nell says.', '«Ven aquí», dice Nell.');
  // ---------------------------------------------------------------- who may open a private moment
  reply = says(t(lang, '"Yes, I would like that," Nell says.', '«Sí, me gustaría», dice Nell.'), { interlude: 'privacy' });
  const stay = t(lang, '"Would you like to stay with me tonight, Nell?"', '«¿Te gustaría quedarte conmigo esta noche, Nell?»');
  ok(!open(await play(street, stay)), lang + ' Nova’s case: a warm yes in the street opens nothing');
  ok(!open(await play(home, stay)), lang + ' nor at home: an evening together is not an agreement to more');
  reply = says(yes, { interlude: 'privacy' });
  ok(!open(await play(street, kiss)), lang + ' in public, not even when both reach for each other');
  ok(/They are in public/.test(rule()) && !/add "interlude"/.test(rule()), lang + ' and the GM is told so');
  const on = await play(home, kiss); ok(open(on), lang + ' at home, wanted by both: it opens');
  reply = says(yes); ok(!open(await play(home, kiss)), lang + ' the engine invents no moment by itself');
  for (const [why, text, line] of [['the other says not yet', kiss, t(lang, '"Not yet. Let us talk first," Nell says.', '«Todavía no. Hablemos primero», dice Nell.')], ['the other only listens', kiss, t(lang, '"I hear you," Nell says.', '«Te escucho», dice Nell.')], ['the player only talks', t(lang, '"What a quiet house."', '"Qué casa tan tranquila."'), yes], ['a peck', t(lang, '*I kiss her on the cheek*', '*le doy un beso en la mejilla*'), yes]]) {
    reply = says(line, { interlude: 'privacy' }); ok(!open(await play(home, text)), lang + ' closed: ' + why);
  }
  // A third person in the room.
  const three = copy(street), ana = registerPerson(three, { name: 'Ana Ferro', ...three.location, turn: 2, limit: 120, status: 'companion' }); ana.met = true; three.party.companions.push(ana.id);
  reply = says(yes, { interlude: 'privacy' }); ok(!open(await play(three, kiss)), lang + ' not in company');
  // Changing one's mind, on either side.
  const mine = await play(on.state, t(lang, '"Wait. Not tonight."', '"Espera. Esta noche no."')); ok(!open(mine) && mine.state.npcs[NELL].said.refusal.paused && /said no to going further/.test(rule()), lang + ' the player changes their mind: it stops at once');
  reply = says(t(lang, '"Wait. I need a moment," Nell says.', '«Espera. Necesito un momento», dice Nell.')); const hers = await play(on.state, kiss); ok(!open(hers), lang + ' and so does she, with no cue from the model');
  reply = says(yes, { interlude: 'privacy' }); const out = await play(on.state, t(lang, '*I get dressed and open the door*', '*me visto y abro la puerta*')); ok(!open(out), lang + ' leaving closes it');
  // An old save with a moment left open in the street.
  const old = copy(street); old.history.intimate = { npc: NELL, turn: old.history.turns, placeId: old.location.placeId, siteId: old.location.siteId }; ok(!E.affordances(old).some(a => a.id === 'romance:fade'), lang + ' an old save offers no fade in public'); reply = says(yes); ok(!(await play(old, t(lang, '"Good morning."', '"Buenos días."'))).state.history.intimate, lang + ' and lets go of it');
  const off = copy(home); off.preferences = normalizeNarrative({ ...PRIVATE, romance: 'off' }); reply = says(yes, { interlude: 'privacy' }); ok(!open(await play(off, kiss)) && !rule(), lang + ' romance off');
  // The fade is the player's; the morning after belongs to both.
  reply = says(yes, { interlude: 'privacy', aftermath: t(lang, 'She plans to paint the boat with you.', 'Planea pintar el bote contigo.') });
  const night = await play(on.state, { type: 'choice', choiceId: 'romance:fade' }); ok(night.response.interlude && /boat|bote/.test(night.state.npcs[NELL].night.text), lang + ' the player closes the scene, and what was said stays');
  const dawn = copy(night.state); dawn.time.elapsedMinutes += 1440; reply = says(t(lang, '"Good morning," Nell says.', '«Buenos días», dice Nell.')); await play(dawn, t(lang, '"Good morning."', '"Buenos días."')); ok(/first time they face each other/.test(rule()) && /boat|bote/.test(rule()), lang + ' and the next day remembers it');

  // ---------------------------------------------------------------- love and anger at the same time
  reply = says(t(lang, '"I see," Nell says.', '«Ya veo», dice Nell.'));
  const hurt = (await play(street, t(lang, '"Shut up, Nell. You are useless."', '"Cállate, Nell. Eres una inútil."'))).state, n = hurt.npcs[NELL];
  ok(moodOf(n, dayOf(hurt))?.kind === 'hurt' && n.bond.stage === 'together' && n.relationship.affection >= 6, lang + ' hurt, and still in love');
  await play(hurt, t(lang, '"What news is there from the harbor?"', '"¿Qué noticias hay del puerto?"')); ok(/care for the player and are hurt/.test(rule()) && !/Longing|Shameless/.test(rule()), lang + ' it shows in ordinary talk, without flirting');
  { const h = atHome(copy(hurt), NELL); reply = says(yes, { interlude: 'privacy' }); const r = await play(h, kiss); ok(!open(r), lang + ' no closeness over an open hurt'); }
  reply = says(t(lang, '"I heard you," Nell says.', '«Te oí», dice Nell.'));
  const sorry = t(lang, '"I am sorry, Nell. I was wrong."', '"Perdóname, Nell. Me equivoqué."'); let made = (await play(hurt, sorry)).state;
  if (made.npcs[NELL].relationship.grievances.length) { const x = copy(made); x.time.elapsedMinutes += 1440; made = (await play(x, sorry)).state; }
  ok(!made.npcs[NELL].relationship.grievances.length && made.npcs[NELL].feelings.mended, lang + ' an apology is heard, at their own pace');
  await play(made, t(lang, '"I love you."', '"Te quiero."')); ok(/They made up/.test(rule()), lang + ' and what came before is remembered as closed');
  for (const text of [t(lang, '"Shut up," *I laugh and kiss her*', '"Cállate" *me río y la beso*'), t(lang, '"I do not hate you, Nell."', '"No te odio, Nell."'), t(lang, '"My father used to tell me: shut up."', '"Recuerdo que mi padre decía: cállate."')]) ok(!(await play(street, text)).state.npcs[NELL].relationship.grievances.length, lang + ' not a hurt: ' + text);
  { const later = copy(hurt); later.time.elapsedMinutes += 7 * 1440; ok(!moodOf(later.npcs[NELL], dayOf(later)), lang + ' nobody sulks for ever'); }

  // ---------------------------------------------------------------- jealousy: seen, not guessed
  const party3 = copy(three), flirt = t(lang, '"Ana, you are beautiful." *I kiss her*', '"Ana, eres hermosa." *la beso*'); Object.assign(party3.npcs[ana.id].relationship, { trust: 2, respect: 1, affection: 3 });
  reply = { speaker: ana.id, narration: t(lang, '"Well," Ana says.', '«Vaya», dice Ana.'), speech: [{ index: 0, npc: ana.id }] };
  const saw = (await play(party3, flirt)).state; ok(moodOf(saw.npcs[NELL], dayOf(saw))?.kind === 'jealous' && saw.npcs[NELL].relationship.grievances[0].by === ana.id, lang + ' a partner who sees it is jealous');
  reply = says(t(lang, '"Did you want something?" Nell says.', '«¿Querías algo?», dice Nell.')); await play(saw, t(lang, '"Nell, are you all right?"', '"Nell, ¿estás bien?"')); ok(/they saw the player court Ana/.test(rule()) && /do not flirt over it, control/.test(rule()), lang + ' in their own way, without control');
  const alone = copy(party3); alone.npcs[NELL].offDuty = { until: alone.time.elapsedMinutes + 600, placeId: alone.location.placeId, stays: true }; reply = { speaker: ana.id, narration: t(lang, '"Well," Ana says.', '«Vaya», dice Ana.'), speech: [{ index: 0, npc: ana.id }] };
  ok(!(await play(alone, flirt)).state.npcs[NELL].relationship.grievances.length, lang + ' whoever was not there does not know');

  // ---------------------------------------------------------------- what was really shared
  reply = says(t(lang, 'Nell kisses you back. "Again," she says.', 'Nell te besa. «Otra vez», dice.')); let k = (await play(street, t(lang, '*I kiss her*', '*la beso*'))).state;
  ok(k.npcs[NELL].feelings.shared.kiss.days === 1, lang + ' a kiss that happened'); await play(k, t(lang, '"I love you."', '"Te quiero."')); ok(/their first kiss/.test(rule()) && /Already shared in this scene: [^.]*a kiss/.test(rule()), lang + ' the first one is not ordinary, and is not offered again as new');
  // ---------------------------------------------------------------- twenty ordinary turns: they begin, and never in a loop
  let s = couple(lang); const steps = [], plain = [t(lang, '"What news is there?"', '"¿Qué noticias hay?"'), t(lang, '*I look at the sea*', '*miro el mar*'), t(lang, '"It is warm today."', '"Hoy hace calor."')];
  for (let i = 0; i < 40; i++) { reply = { narration: t(lang, `Gull number ${i} crosses the quay.`, `La gaviota número ${i} cruza el muelle.`) }; s = (await play(s, plain[i % 3])).state; const m = rule().match(/unasked, (.+?)\. It is their own act/); if (m) steps.push(m[1]); }
  ok(steps.length >= 6 && new Set(steps).size >= 4, lang + ' they take the first step, in several ways: ' + new Set(steps).size + '/' + steps.length); ok(steps.every((x, i) => !i || x !== steps[i - 1]), lang + ' never the same one twice running');
  ok(steps.every(x => STYLES[natureOf(s, s.npcs[NELL])].pub.some(([, y]) => y === x)), lang + ' all of them hers');
  // Two others who are together: a life of their own.
  const tied = copy(three), bo = registerPerson(tied, { name: 'Bruno Sal', ...tied.location, turn: 2, limit: 120, status: 'companion' }); bo.met = true; tied.party.companions.push(bo.id); const [a, b] = [ana.id, bo.id].sort(); tied.secretTies = [{ id: 'tie:1', a, b, stage: 'open', auto: false, since: 0, shown: 0 }]; tied.history.focus = ana.id;
  let shown = false; for (let i = 0; i < 6 && !shown; i++) { const x = copy(tied); x.history.turns += i; reply = { narration: 'x' }; await play(x, plain[1]); shown = /do not consult the player about them/.test(seen.tieRule || ''); } ok(shown, lang + ' two others have a life of their own');
}
// ------------------------------------------------------------------ eight people, not one list
{
  const all = Object.values(STYLES).flatMap(x => [...x.pub, ...x.priv]); ok(all.every(([k]) => KINDS.includes(k)) && new Set(all.map(x => x[1])).size === all.length && all.length === 80, 'eighty acts, none shared between two temperaments');
  for (const key of ['jealous', 'hurt', 'mend', 'space', 'bare', 'humor', 'open', 'lead', 'tender']) ok(new Set(Object.values(STYLES).map(x => x[key])).size === 8, 'eight ways: ' + key);
  const s = couple('en'), h = notes => { s.npcNotes = {}; s.personalContacts = [{ id: NELL, notes, role: '', kind: 'friend' }]; return natureOf(s, s.npcs[NELL]); }; ok(h('Very shy.') === 'shy' && h('Proud and stubborn.') === 'proud', 'the notes decide');
  for (const [name, style] of Object.entries(STYLES)) for (const language of Object.keys(LANGUAGES)) { const did = []; for (let i = 0; i < 5; i++) { const x = nextAct(style, language, { alone: true, did, seed: 3 }); did.push(x.key); } ok(new Set(did).size === 5, name + '/' + language + ' five acts, five different ones'); const pub = nextAct(style, language, { alone: false, did: [], seed: 1, chaste: true }); ok(!['kiss', 'embrace'].includes(pub.kind), name + ' no kiss out of nowhere before being a couple'); }
}
// ------------------------------------------------------------------ love, attraction, trust, friendship and commitment apart
{
  const s = couple('en'), n = s.npcs[NELL], at = (rel, stage, want, more = {}) => tiesOf(s, { ...n, feelings: undefined, said: undefined, ...more, relationship: rel }, { stage, want });
  const cases = [at({ trust: 0, respect: 3, affection: 7 }, 'together', 2), at({ trust: 2, respect: 2, affection: 3 }, undefined, 2), at({ trust: 4, respect: 3, affection: 6 }, 'interest', 2), at({ trust: 5, respect: 0, affection: 7 }, 'together', 2), at({ trust: 3, respect: 2, affection: 2 }, 'together', 1)];
  ok(/does not yet trust/.test(cases[0]) && /has not decided that they want a relationship/.test(cases[1]) && /nobody has said it/.test(cases[2]) && /not sure of their judgment/.test(cases[3]) && /still finding out/.test(cases[4]), 'five different places to stand: ' + cases.join(' | '));
}
// ------------------------------------------------------------------ reading words and gestures
for (const [line, want] of [['La beso en los labios', true], ['¿Puedo besarte?', false], ['No la beso', false], ['Ayer la besé', false], ['I kiss her on the forehead', false], ['I pull her against me', true], ['Quiero intimar contigo', true], ['Te quiero', false], ['Quédate conmigo', false], ['Bailamos', false]]) ok(playerWants(line) === want, 'the player’s wish: ' + line);
for (const [line, yes] of [['«Sí. Acércate», dice.', true], ['«Me gustaría», dice.', false], ['«Si llueve, entramos», dice.', false], ['«No pares», dice.', true], ['«Espérame», dice.', false], ['"I want you," she says.', true], ['"I can’t wait," she says. She kisses you.', true], ['"Not here," she says.', false], ['Nell casi te besa.', false], ['Nell se aparta. «Ven», dice.', false], ['«Quiero ir para casa», dice.', false]]) ok(otherAgrees({ narration: line, speech: [{ index: 0, npc: 'n' }], speaker: 'n', id: 'n' }) === yes, 'the other’s answer: ' + line);
ok(!holdsBack('Ven para acá') && !holdsBack('No pares') && holdsBack('Mejor no'), 'a preposition is not a stop');
for (const [text, lang, want] of [['Nell te besa y te toma de la mano.', 'es', 'kiss,hands'], ['Nell casi te besa.', 'es', ''], ['En la canción, ella lo besa.', 'es', ''], ['«Te besa mucho», ríe.', 'es', ''], ['You dance with her under the lanterns.', 'en', 'dance'], ['She would kiss you if she could.', 'en', '']]) ok(gesturesIn(text, lang).sort().join() === want.split(',').filter(Boolean).sort().join(), 'gestures: ' + text + ' → ' + gesturesIn(text, lang));
// ------------------------------------------------------------------ the lab runs the same rules
const bonds = LAB_FIXTURES.filter(f => f.id.startsWith('bond-')); ok(bonds.length === 12, 'lab scenes: ' + bonds.length);
for (const f of bonds) for (const lang of ['es', 'en']) { const c = labContext(f.id, lang, 'cinematic'); ok((c.romanceRule || c.tieRule || '').length > 80 && c.localScene.relationshipSetting && buildPrompt('narrate', c).turn.length <= BUDGET.narrate.turn, `${lang} ${f.id} has its rule`); }
ok(/jealous/.test(labContext('bond-jealousy', 'en', 'classic').romanceRule) && /apolog|sorry/.test(labContext('bond-reconcile', 'en', 'classic').romanceRule) && /first kiss/.test(labContext('bond-errand', 'en', 'classic').romanceRule), 'each scene tests what it says');
ok(!/Write desire/.test(labContext('bond-reconcile', 'es', 'classic').romanceRule), 'making up is not courting');
// ------------------------------------------------------------------ a forged or damaged save
for (const f of [{ shared: { kiss: { first: 3, last: 1, days: 1 } } }, { steps: ['nope'] }, { extra: 1 }, { scene: { place: 'x', turn: 1, did: ['act'] } }]) { const s = couple('en'); s.npcs[NELL].feelings = f; let bad = false; try { validateState(s, E.world); } catch { bad = true; } ok(bad, 'refused: ' + JSON.stringify(f)); }
{ const s = couple('en'); s.npcs[NELL].relationship.grievances = [{ kind: 'rage', cause: 'words', day: 1 }]; let bad = false; try { validateState(s, E.world); } catch { bad = true; } ok(bad, 'a forged grievance is refused'); }
{ const s = couple('en'); ok(!s.npcs[NELL].feelings && heartOf(s, s.npcs[NELL], { day: 3 }) && !needsRoom(s.npcs[NELL], 3), 'an old save needs nothing new'); }
console.log(counter.count + ' bonds and private moment assertions passed; longest turn ' + longest + ' of ' + BUDGET.narrate.turn);
