// Who is in the scene: the player's words and the story's goodbyes count, nobody away is heard or seen, whoever is
// called comes back, and ordinary sentences send nobody away. Invented people, no provider.
import { engine, CHARACTER, makeCounter } from './server-helpers.mjs';
import { diceRoller } from '../server/lib/rng.mjs';
import { withoutStaleRoom } from '../server/lib/narrator/review.mjs';
import { epochAt } from '../server/lib/calendar.mjs';
import { buildPrompt, BUDGET } from '../server/lib/narrator/prompt.mjs';
import { validateState } from '../server/lib/state.mjs';
import { registerPerson } from '../server/lib/continuity.mjs';
import { farewellSearch, leavesBehind, callsBack, partsInProse, absentVoice, withoutAbsent } from '../server/lib/presence.mjs';

const E = engine(), counter = makeCounter(), ok = counter.assert, NELL = 'local:nell', t = (l, en, es) => l === 'es' ? es : en;
let seen = null, line = 'x', label = null;
const narrator = { id: 'script', live: false,
  async interpret() { return { proposal: { affordance: null, intent: 'test', check: null }, usage: {} }; },
  async narrate(ctx) { seen = ctx; const p = buildPrompt('narrate', ctx); ok(p.turn.length <= BUDGET.narrate.turn && !p.turn.includes('"absent":[') && p.turn.includes('"cast"'), 'the DM gets the cast and it fits'); return { proposal: { speaker: label, narration: line, speech: [], choices: [], proposals: [], summary: 'x' }, usage: {} }; } };
const run = async (s, text, told = 'The street goes on with its business, and nobody pays attention to you.') => { line = told; return E.playTurn({ state: structuredClone(s), action: typeof text === 'string' ? { type: 'free', text } : text, narrator, dice: diceRoller([10]) }); };
const here = () => seen.npcs.some(n => n.id === NELL);
const base = lang => { const s = E.createState({ characterInput: CHARACTER, startId: 'goldwind', language: lang, origin: {}, epoch: epochAt(new Date('2026-12-19T15:00:00Z')) }), n = s.npcs[NELL]; s.location = { placeId: n.placeId, siteId: n.siteId }; n.met = true; n.status = 'companion'; s.party.companions.push(NELL); s.history.focus = NELL; return s; };

for (const lang of ['es', 'en']) {
  const with_ = base(lang), look = t(lang, 'I watch the ships.', 'Miro los barcos.'), nellSays = t(lang, 'The masts creak in the wind and the gulls fight over a fish head. "Look at that one," Nell says beside you. A porter whistles.', 'Los mástiles crujen con el viento y las gaviotas se pelean por una cabeza de pescado. «Mira ese», dice Nell a tu lado. Un estibador silba.');
  for (const x of t(lang, ['*I leave Nell at home and go out alone.*', '"Stay here, Nell." *I go to the harbor*', '(Nell is not here, she stayed home)', '*I say goodbye to Nell and leave.*', 'I go to the harbor alone.'], ['*Dejo a Nell en casa y salgo solo.*', 'Nell, quédate aquí. Voy solo al puerto.', '(Nell no está aquí, se quedó en casa)', '*Me despido de Nell y me voy.*', 'Voy solo al puerto.'])) {
    const r = await run(with_, x); const q = await run(r.state, look, nellSays);
    ok(!here() && !/Nell/.test(q.response.narration) && /porter|estibador/.test(q.response.narration), lang + ' away and silent, the rest of the scene stays: ' + x);
    ok(seen.cast.away?.some(a => /Nell/.test(a.name)) && !seen.cast.here.some(a => /Nell/.test(a.name)), lang + ' the DM knows she is away');
    ok(q.state.party.companions.includes(NELL) && validateState(JSON.parse(JSON.stringify(q.state)), E.world).npcs[NELL].offDuty.stays, lang + ' still a companion, saved');
  }
  const gone = (await run(with_, t(lang, '*I leave Nell at home.*', '*Dejo a Nell en casa.*'))).state;
  // Mentioning her brings nobody; calling her does.
  for (const x of t(lang, ['I think about Nell.', 'I buy a ribbon for Nell.', '"Have you seen Nell?" I ask the porter.'], ['Pienso en Nell.', 'Compro una cinta para Nell.', '«¿Has visto a Nell?», pregunto al estibador.'])) { await run(gone, x); ok(!here(), lang + ' only mentioned: ' + x); }
  for (const x of t(lang, ['I go back to Nell.', '"Nell, are you awake?"', '(Nell is here with me)', '*I walk to the harbor with Nell*'], ['Voy a buscar a Nell.', '«Nell, ¿estás despierta?»', '(Nell está aquí conmigo)', '*Camino al puerto con Nell*'])) { await run(gone, x); ok(here(), lang + ' here again: ' + x); }
  ok(E.affordances(gone).some(a => a.id === 'approach:' + NELL && a.available), lang + ' and she can be sent for');
  // A goodbye told by the DM is a goodbye.
  const left = (await run(with_, t(lang, '"Are you coming?"', '«¿Vienes?»'), t(lang, 'Nell shakes her head. "Not today," Nell says. She says goodbye and goes home.', 'Nell niega con la cabeza. «Hoy no puedo», dice Nell. Se despide y se marcha a casa.'))).state;
  await run(left, look); ok(!here(), lang + ' she went home in the story and in the save');
  // Somebody who was never here, without any label, and with a false one.
  const far = base(lang); far.npcs[NELL].status = 'present'; far.party.companions = []; far.history.focus = null; far.location.siteId = E.world.place('goldwind').sites.find(x => x.id !== far.npcs[NELL].siteId).id;
  for (const l of [null, NELL]) { label = l; const r = await run(far, look, nellSays); ok(!/Nell/.test(r.response.narration) && !r.response.speaker, lang + ' nobody speaks from another district, label ' + l); } label = null;
  // Present means present.
  const r = await run(with_, look, nellSays); ok(r.response.narration.includes('Nell') && here(), lang + ' she speaks when she is here');
  // Kept waiting, she grows impatient; spoken to, she does not.
  const idle = structuredClone(with_); idle.history.focus = null; idle.history.turns = 20; idle.npcs[NELL].voiceTurn = 11; await run(idle, look); ok(/impatient/.test(seen.cast.here.find(a => /Nell/.test(a.name)).state), lang + ' impatient after being ignored');
  ok(!JSON.stringify(E.playerView(idle)).includes('impatient'), lang + ' and the player does not see it');
}
// Ordinary words send nobody away.
const N = [{ id: NELL, name: { en: 'Nell Brackwater', es: 'Nell Brackwater' }, status: 'companion' }];
for (const x of ['Dejo a Nell hablar', 'Dejo a Nell en la cama y la beso', 'Nell se queda conmigo', 'Nell se queda dormida', 'No quiero dejar a Nell', '¿Dejo a Nell en casa?', 'Si Nell se queda, yo también', 'No voy solo', 'Quédate conmigo, Nell', 'Beso a Nell', 'Un solo día más', 'Nell se fue conmigo', 'I let Nell speak', 'Nell stays with me', 'Stay with me, Nell', 'Should I leave Nell at home?', 'If Nell stays, I stay', 'I hold Nell', 'Only one more day'])
  ok(!leavesBehind(x, N, NELL).length, 'nobody leaves: ' + x);
for (const x of ['Voy sin Nell', 'Nell no viene hoy', 'Nell se queda en casa', 'Hasta mañana, Nell', 'I go without Nell', 'Nell stays home', 'See you later, Nell']) ok(leavesBehind(x, N, NELL).length === 1, 'left: ' + x);
for (const x of ['Nell no está aquí', 'hablo de Nell con Didi', 'le escribo a Nell']) ok(!callsBack(x, N).length, 'not a call: ' + x);
for (const x of ['Nell se va a casa contigo.', 'Nell se despide del tabernero y te sigue.', 'Nell se marcha a casa. Un minuto después, Nell vuelve por su bufanda.', '«Se marcha a casa», dice Nell.']) ok(!partsInProse(x, N).length, 'did not leave: ' + x);
// The guard leaves letters and memories alone.
{ const ctx = { language: 'es', npcs: [{ id: 'd', name: 'Didi' }], absent: [{ id: NELL, names: ['Nell Brackwater'] }] };
  for (const x of ['Recuerdas cómo Nell sonríe cuando gana.', 'La nota de Nell dice que te espera.', 'Didi pregunta por Nell.', '«Nell es lista», dice Didi.']) ok(!absentVoice(x, ctx), 'allowed: ' + x);
  for (const x of ['Nell sonríe desde la puerta.', '«Hola», murmura Nell.', 'Nell: «Hola».']) ok(absentVoice(x, ctx), 'caught: ' + x);
  ok(withoutAbsent('Didi cuenta las monedas dos veces y frunce el ceño. Nell se ríe. «Falta una», dice Didi.', ctx) === 'Didi cuenta las monedas dos veces y frunce el ceño. «Falta una», dice Didi.', 'only her sentence goes'); }
// A goodbye to the group, then a separate conversation. No invented journey or permanent dismissal.
for(const lang of ['es','en']){
  const state=base(lang);
  const add=name=>registerPerson(state,{name,...state.location,turn:0,limit:120});
  const second=add('Tavia'),third=add('Sorrel'),target=add('Ruvan'),bystander=add('Aster');
  for(const n of [second,third]){n.status='companion';state.party.companions.push(n.id)}
  state.history.focus=third.id;
  const ask=t(lang,'I say goodbye to them and when they leave I look for ruvan','me despido de ellas y cuando se van busco a ruvan');
  const out={type:'direction',text:t(lang,'Get me out of here','Sácame de aquí')};
  for(const retry of [false,true]){
    const before=structuredClone(state);
    if(retry){
      before.history.turns=1;
      before.history.recent=[{turn:1,action:'free',summary:'Waiting.'}];
      before.history.lastExchange={...before.location,player:ask,reply:'They are still here.'};
    }
    const result=await run(before,retry?out:ask);
    const after=validateState(JSON.parse(JSON.stringify(result.state)),E.world);
    ok(after.history.focus===target.id&&result.response.narration.includes('Ruvan'),lang+' resolved the intended conversation '+retry);
    ok(after.party.companions.length===3&&after.party.companions.every(id=>after.npcs[id].offDuty?.stays),lang+' temporary parting only');
    ok(!after.history.sceneApart?.includes(bystander.id)&&after.location.siteId===before.location.siteId,lang+' bystander and location unchanged');
    if(!retry){
      const text=t(lang,'*I laugh* "Well, time to wait" (skip ahead until the girls arrive)','*me rio* "bueno.. toca esperar" (no me hagas rol hasta que lleguen las chicas)');
      const action={type:'free',text};
      ok(E.isLocalDeal(after,action),lang+' wait without reserving AI');
      const noCall=async()=>{throw Error('unexpected narrator call on party wait')};
      const joined=await E.playTurn({state:structuredClone(after),action,narrator:{id:'local',live:false,interpret:noCall,narrate:noCall},dice:diceRoller([10])});
      const back=validateState(JSON.parse(JSON.stringify(joined.state)),E.world);
      ok(back.party.companions.length===3&&back.party.companions.every(id=>!back.npcs[id].offDuty&&joined.response.narration.includes(back.npcs[id].name[lang])),lang+' all parted companions return in one turn');
      ok(back.purse.bits===after.purse.bits&&back.location.siteId===after.location.siteId&&back.time.elapsedMinutes>after.time.elapsedMinutes,lang+' time passes here without a charge');
      ok(!E.isLocalDeal(back,action),lang+' no duplicate return');
      ok(!E.isLocalDeal(after,{type:'free',text:t(lang,'I do not wait until the girls arrive','No espero hasta que lleguen las chicas')}),lang+' negation is not a reunion');
    }
    await run(after,t(lang,'How are you?','¿Cómo estás?'));
    ok(seen.conversation.focus?.id===target.id&&!here(),lang+' next reply belongs to the new person');
  }
  const old=structuredClone(state);
  const oldTarget=old.npcs[target.id];
  oldTarget.status='away';
  old.history.turns=42;
  old.history.recent=[{turn:42,action:'free',summary:'Waiting.'}];
  old.history.lastExchange={...old.location,player:ask,reply:'No sign of them.'};
  old.history.storyPlace={...old.location,turn:40,name:{en:'Courtyard',es:'Patio'},npc:null};
  const parted=await run(old,ask);
  ok(parted.state.history.focus===target.id&&parted.state.npcs[target.id].status==='present',lang+' re-find a local after a long absence');
  const prior=structuredClone(parted.state);
  prior.npcs[target.id]=structuredClone(oldTarget);
  prior.history.focus=null;
  prior.history.lastExchange=old.history.lastExchange;
  const option=E.playerView(prior).choices[0];
  ok(option.id==='seek:'+target.id,lang+' previous version saves offer the named search first');
  for(const act of [{type:'choice',choiceId:option.id},t(lang,'I look for Ruvan','Busco a Ruvan')]){
    const again=await run(prior,act);
    ok(again.state.history.focus===target.id&&again.state.party.companions.every(id=>again.state.npcs[id].offDuty),lang+' search from courtyard after farewell, no forced reunion');
  }
  prior.npcs[target.id].status='gone';
  ok(!E.playerView(prior).choices.some(a=>a.id===option.id),lang+' no dismissed person resurrected');
  target.siteId='sovereign-harbor';
  const far=await run(state,ask);
  ok(!far.state.history.focus&&far.state.npcs[target.id].siteId===target.siteId&&!far.response.speaker,lang+' no remote speaker or teleport');
  ok(far.response.choices[0].id==='move:'+target.siteId&&E.playerView(far.state).choices[0].id==='move:'+target.siteId,lang+' offer actual route after remote search and reload');
  const normal=await run(state,out);
  ok(!normal.state.history.focus&&normal.state.party.companions.every(id=>!normal.state.npcs[id].offDuty),lang+' generic scene break releases focus without sending friends away');
}
for(const hypothetical of ['¿Me despido de ellas y busco a Ruvan?', 'Si me despido de ellas y busco a Ruvan', 'No me despido de ellas y busco a Ruvan', 'I say goodbye to them and if they leave I look for Ruvan','«Me despido de ellas y busco a Ruvan»'])ok(!farewellSearch(hypothetical),'no forced parting: '+hypothetical);
// A patio and the inn's counter are different scenes in the same district.
for(const lang of ['es','en']){
  const s=base(lang);
  s.history.turns=5;
  s.history.focus=null;
  s.history.storyPlace={...s.location,turn:4,name:{en:'Courtyard',es:'Patio'},npc:null};
  s.npcs[NELL].offDuty={placeId:s.location.placeId,until:s.time.elapsedMinutes+180,stays:true};
  const add=name=>Object.assign(registerPerson(s,{name,...s.location,turn:1,limit:120}),{shopKind:'inn',role:{en:'Innkeeper',es:'Posadero'}});
  const other=add('Wren March'),host=add('Tovan Ember');
  host.venueName={en:'Brass Anchor',es:'Ancla de Latón'};
  s.lodging={...s.location,paidBits:12,startAt:s.time.elapsedMinutes,expiresAt:s.time.elapsedMinutes+1440,inside:false,innId:host.id};
  const search=t(lang,'*I look for Tovan Ember.*','*Busco a Tovan Ember.*');
  const counter=t(lang,'I go to the inn counter.','Voy al mostrador de la posada.');
  const saved=structuredClone(s);
  saved.history.recent=[{turn:5,action:'free',summary:'Search'}];
  saved.history.lastExchange={...s.location,player:search,reply:'Try the common room.'};
  const option=E.playerView(saved).choices[0];
  ok(option.id==='shop:inn'&&option.label.includes(host.name.en),lang+' saved search labels the correct counter');
  for(const [before,action] of [[s,search],[s,counter],[saved,{type:'choice',choiceId:option.id}]]){
    const r=await run(before,action),after=validateState(JSON.parse(JSON.stringify(r.state)),E.world);
    ok(after.history.publicInn===host.id&&!after.history.storyPlace&&after.history.focus===host.id,lang+' actual transition to correct counter');
    ok(after.lodging.innId===host.id&&after.lodging.expiresAt===s.lodging.expiresAt&&after.purse.bits===s.purse.bits&&after.npcs[NELL].offDuty?.stays,lang+' room, money and parting preserved');
    ok(r.response.narration.includes(host.name.en)&&!r.response.narration.includes(other.name.en)&&r.response.speaker?.id===host.id,lang+' known keeper answers');
  }
  const group=structuredClone(s);
  delete group.npcs[NELL].offDuty;
  group.history.focus=NELL;
  const mate=registerPerson(group,{name:'Valen',...group.location,turn:2,limit:120,status:'companion'});
  group.party.companions.push(mate.id);
  const combined=await run(group,t(lang,'I say goodbye to them and look for Tovan','Me despido de ellas y cuando se van busco a Tovan'));
  ok(combined.state.history.publicInn===host.id&&combined.state.history.focus===host.id&&combined.state.party.companions.every(id=>combined.state.npcs[id].offDuty?.stays),lang+' group goodbye reaches counter');
}
// Several at once, said or corrected.
{ const P = ['Nell Brackwater', 'Didi', 'Merit'].map(x => ({ id: x.split(' ')[0], name: { en: x, es: x }, status: 'companion', met: true })), who = (text, note) => leavesBehind(text, P, 'Didi', { note }).map(n => n.id).join();
  for (const text of ['Didi y Merit se fueron de compras', 'pero didi y merit se iban a comprar, solo nell y yo regresamos al puerto', 'la idea era que Didi y Merit disfrutaran de su tarde libre y nell y yo regresaramos solos', '¿no que Didi y Merit tenían la tarde libre?', '¿por qué didi y merit siguen aquí si se fueron de compras?', 'separa a Didi y a Merit del grupo', 'solo estamos Nell y yo', 'Didi and Merit are not with us', 'just Nell and I']) ok(who(text, true) === 'Didi,Merit', 'note: ' + text + ' → ' + who(text, true));
  for (const text of ['¿dónde están Didi y Merit?', 'Didi y Merit se quedan conmigo', '¿Didi está bien?', 'Nell y Didi van de compras con nosotros', 'que Merit hable más']) ok(who(text, true) === '', 'nobody leaves: ' + text);
  for (const text of ['Didi y Merit se van de compras. Nell y yo volvemos al Puerto Soberano a solas', 'Me despido de Didi y Merit', 'Dejo a Didi y a Merit de compras', 'Nell and I walk back alone']) ok(who(text) === 'Didi,Merit', 'story: ' + text);
  for (const text of ['Quiero estar solo con Nell', 'Si Didi y Merit se van de compras, yo espero', '¿Didi y Merit se van de compras?', 'Voy de compras con Didi y Merit', 'hablo a solas con Nell']) ok(who(text) === '', 'nobody left: ' + text); }
for (const lang of ['en', 'es']) {
  const s = base(lang), mates = ['Valen', 'Orrin'].map(name => { const n = registerPerson(s, { name, ...s.location, turn: 2, limit: 120, status: 'companion' }); n.met = true; s.party.companions.push(n.id); return n; });
  s.history.focus = mates[0].id;
  const r = await run(s, t(lang, '(Valen and Orrin went shopping, just Nell and I walked back)', '(Valen y Orrin se fueron de compras, solo Nell y yo regresamos)')), after = validateState(JSON.parse(JSON.stringify(r.state)), E.world);
  ok(mates.every(n => after.npcs[n.id].offDuty?.stays && after.party.companions.includes(n.id)) && !after.npcs[NELL].offDuty && after.history.focus !== mates[0].id && r.response.delta.minutes === 0 && /Nell/.test(r.response.narration), lang + ' corrected for free: ' + r.response.narration);
  const back = await run(after, t(lang, 'I meet Valen and Orrin', 'Me reúno con Valen y Orrin')); ok(mates.every(n => !back.state.npcs[n.id].offDuty), lang + ' and together again');
}
// An evening appointment at the shared inn is not an immediate reunion.
for(const lang of ['es','en']){
  const s=base(lang), mates=['Valen','Orrin'].map(name=>{const n=registerPerson(s,{name,...s.location,turn:1,limit:120,status:'companion'});n.met=true;s.party.companions.push(n.id);return n;});
  const host=Object.assign(registerPerson(s,{name:'Tovan Ember',...s.location,turn:1,limit:120}),{met:true,shopKind:'inn',role:{en:'Innkeeper',es:'Posadero'},venueName:{en:'Brass Anchor',es:'Ancla de Latón'}});
  s.lodging={...s.location,paidBits:12,startAt:0,expiresAt:1440,inside:false,innId:host.id};
  s.time.elapsedMinutes=240;
  const note=t(lang,'(Valen and Orrin are not here. They return tonight at the inn.)','(Valen y Orrin no están aquí. Vienen esta noche a la posada.)');
  const part=await run(s,note), away=validateState(JSON.parse(JSON.stringify(part.state)),E.world);
  ok(mates.every(n=>away.npcs[n.id].offDuty?.appointment&&away.npcs[n.id].offDuty.until===600),lang+' evening appointment persisted');
  away.lodging.inside=true;away.lodging.guestId=NELL;
  const early=await run(away,t(lang,'I leave my room','Salgo de mi cuarto'));
  ok(mates.every(n=>early.state.npcs[n.id].offDuty)&&!seen.npcs.some(n=>mates.some(m=>m.id===n.id)),lang+' inn visit before evening does not summon companions');
  ok(early.state.party.companions.length===3 && early.state.purse.bits===s.purse.bits,lang+' party and purse intact');
  // Production repro: the party is still on its afternoon off, not silently back at the inn.
  const ghostLine=t(lang,'Valen and Orrin are there. Nell smiles softly at you. The keeper polishes a glass behind the counter.','Valen y Orrin están allí. Nell te sonríe con dulzura. El posadero limpia un vaso detrás del mostrador.');
  const protectedTurn=await run(early.state,t(lang,'I look around.','Miro alrededor.'),ghostLine);
  ok(!/Valen|Orrin/.test(protectedTurn.response.narration)&&/keeper|posadero/.test(protectedTurn.response.narration),lang+' group apparition removed, valid scene stays');
  ok(mates.every(n=>protectedTurn.state.npcs[n.id].offDuty)&&protectedTurn.state.purse.bits===early.state.purse.bits,lang+' apparition cannot rejoin or charge');
  ok(seen.localScene?.spatialFacts?.includes(host.venueName[lang]),lang+' named inn, not generic staging');
  const stale=t(lang,'You are still in your room. Nell smiles softly at you. The keeper polishes a glass behind the counter.','Sigues en tu cuarto. Nell te sonríe con dulzura. El posadero limpia un vaso detrás del mostrador.');
  const clean=await run(early.state,t(lang,'I look around.','Miro alrededor.'),stale);
  ok(!/still in your room|Sigues en tu cuarto/.test(clean.response.narration)&&/keeper|posadero/.test(clean.response.narration)&&!clean.state.lodging.inside,lang+' paid room is not current location');
  const late=structuredClone(early.state);late.time.elapsedMinutes=600;
  const joined=await run(late,t(lang,'I look around.','Miro alrededor.'));
  ok(mates.every(n=>!joined.state.npcs[n.id].offDuty&&seen.npcs.some(x=>x.id===n.id)),lang+' meeting happens when due at the inn');
  // A direct reunion must not be rerouted by the narrator, nor override an established appointment.
  const ask=t(lang,'We meet up with Valen and Orrin','Nos encontramos con Valen y Orrin');
  const redirect=t(lang,'Nell says, "I cannot see either of them. Ask the keeper. Let us dance while we wait."','Nell dice: «No veo a ninguno de los dos. Preguntémosle al posadero. Mientras esperamos, vamos a bailar.»');
  const tooEarly=await run(early.state,ask,redirect);
  ok(mates.every(n=>tooEarly.state.npcs[n.id].offDuty)&&tooEarly.response.narration.includes('18:00')&&!/dance|bailar/.test(tooEarly.response.narration),lang+' clear appointment time instead of unrelated initiative: '+tooEarly.response.narration);
  ok(tooEarly.record.calls.length===0&&tooEarly.state.time.elapsedMinutes===early.state.time.elapsedMinutes,lang+' no model call or implicit time skip');
  const direct=await run(late,ask,redirect);
  ok(mates.every(n=>!direct.state.npcs[n.id].offDuty)&&direct.response.narration.includes('Valen')&&direct.response.narration.includes('Orrin')&&!/dance|bailar|keeper|posadero/.test(direct.response.narration),lang+' first direct reunion at the inn, not the DM redirect: '+direct.response.narration);
  ok(direct.record.calls.length===0&&direct.state.purse.bits===late.purse.bits,lang+' no extra call or charge');
  const wrongPlace=structuredClone(late);delete wrongPlace.history.publicInn;
  const wrong=await run(wrongPlace,ask,redirect);
  ok(mates.every(n=>wrong.state.npcs[n.id].offDuty)&&wrong.response.narration.includes(host.venueName[lang])&&wrong.record.calls.length===0,lang+' the appointment does not move to another venue: '+wrong.response.narration);
  const repeat=await run(direct.state,ask,redirect);
  ok(mates.every(n=>!repeat.state.npcs[n.id].offDuty)&&repeat.record.calls.length===0&&!repeat.state.history.requestStall,lang+' repeating a confirmed reunion does not reopen it');
  const waited=await run(early.state,t(lang,'I wait until the girls arrive','Espero hasta que lleguen las chicas'));
  ok(waited.state.time.elapsedMinutes>=600&&mates.every(n=>!waited.state.npcs[n.id].offDuty),lang+' explicitly waiting advances to the appointment');
  const mentioned=await run(early.state,t(lang,'Valen and Orrin return tonight.','Valen y Orrin vuelven esta noche.'));
  ok(mates.every(n=>mentioned.state.npcs[n.id].offDuty),lang+' future meeting mentioned is not a recall');
  const singular=await run(early.state,t(lang,'Valen arrives tonight.','Valen llega esta noche.'));
  ok(mates.every(n=>singular.state.npcs[n.id].offDuty),lang+' singular future arrival is not a recall');
}
for(const lang of ['es','en']){
  const ctx={language:lang,npcs:[{id:'n',name:'Nell Brackwater'}],absent:[{id:'v',names:['Valen']},{id:'o',names:['Orrin']}]};
  for(const x of t(lang,['Valen and Orrin are there.','Valen is here.','Valen and Orrin smile.'],['Valen y Orrin están allí.','Valen está aquí.','Valen y Orrin sonríen.']))ok(absentVoice(x,ctx),lang+' catches staging: '+x);
  for(const x of t(lang,['Valen and Orrin are not here.','Valen and Orrin arrive tonight.','“Valen and Orrin are here.”','If Valen and Orrin are here, we can go.'],['Valen y Orrin no están aquí.','Valen y Orrin llegan esta noche.','«Valen y Orrin están aquí».','Si Valen y Orrin están aquí, podemos ir.']))ok(!absentVoice(x,ctx),lang+' not actual staging: '+x);
  const line=t(lang,'Nell brushes her hair. She seems eager to leave the room. “Shall we go?”','Nell se acomoda el pelo. Ya parece impaciente por salir del cuarto, pero te sonríe. «¿Vamos?»');
  const clean=withoutStaleRoom(line,lang);
  ok(clean.removed&&/Shall we go|Vamos/.test(clean.text),lang+' stale room beat only');
  ok(!withoutStaleRoom(t(lang,'“You are still in your room.”','«Sigues en tu cuarto».') ,lang).removed,lang+' quoted room reference allowed');
}
console.log(counter.count + ' presence assertions passed');
