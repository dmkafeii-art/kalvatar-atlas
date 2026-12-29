// Nobody is sent from stall to stall again. A GM that never helps ("try another stall") is asked for ordinary things and
// places no list has; within two tries each one must be on offer, reached, or plainly refused. See solo/TRUTH.md.
import { E, party } from './truth-soak.mjs';
import { makeCounter } from './server-helpers.mjs';
import { diceRoller } from '../server/lib/rng.mjs';
import { validateState } from '../server/lib/state.mjs';
import { wantOf } from '../server/lib/wants.mjs';
import { normalizeNarrative } from '../character.mjs';
import { sceneKey } from '../server/lib/scene-flow.mjs';
import { namedAgain } from '../server/lib/trips.mjs';
const counter = makeCounter(), ok = counter.assert, L = (l, en, es) => l === 'es' ? es : en;
let n = 0, seen = null, romanticReply = false;
const dm = lang => ({ id: 's', live: false, async interpret() { return { proposal: { affordance: null, intent: 'x', check: null }, usage: {} }; }, async narrate(ctx) { seen = ctx; n++; return { proposal: { narration: romanticReply ? L(lang, "Nell smiles. I would love to.", "Nell sonríe. Me encantaría.") : L(lang, `Nell looks at awning ${n} and suggests another stall.`, `Nell mira el toldo ${n} y sugiere probar en otro puesto.`), speaker: null, speech: [], choices: [], proposals: romanticReply ? [{type:'bill',name:'Ribbons',bits:3,kind:'goods',npc:null}] : [], summary: 'x' }, usage: {} }; } });
const play = async (s, a, lang) => { const r = await E.playTurn({ state: structuredClone(s), action: typeof a === 'string' ? { type: 'free', text: a } : a, narrator: dm(lang), dice: diceRoller([12, 12, 12]) }); validateState(r.state, E.world); return r; };
const GOODS = { es: ['un ramo de flores', 'un peluche para Nell', 'un collar sencillo', 'un libro de cuentos', 'velas', 'una canasta', 'té', 'un perfume', 'una pulsera', 'jabón', 'un paraguas', 'una muñeca', 'una caña de pescar', 'una flauta', 'un sombrero', 'una bufanda', 'una caja de música para mi amiga', 'un broche de madera para su cumpleaños', 'una baraja de cartas', 'unos adornos para la fiesta'], en: ['a bouquet of flowers', 'a stuffed toy for Nell', 'a simple necklace', 'a storybook', 'some candles', 'a basket', 'some perfume', 'a bracelet', 'some soap', 'an umbrella', 'a doll', 'a fishing rod', 'a flute', 'a hat', 'a scarf', 'a music box for my friend', 'a wooden brooch for her birthday', 'a deck of cards', 'some decorations for the party'] };
const SERVICES = { es: ['Quiero un masaje', 'Pago a un músico para que toque', 'Alquilo un bote de remos', 'Pido que me hagan un retrato', 'Quiero una serenata para la fiesta'], en: ['I want a massage', 'I pay a musician to play', 'I rent a rowing boat', 'I want a portrait', 'I want a serenade for the party'] };
const PLACES = { es: ['Vamos al parque', 'Vamos a un café', 'Vamos a la librería', 'Vamos a los baños termales', 'Vamos al museo', 'Vamos a una fiesta', 'Vamos al circo', 'Vamos a la iglesia', 'Visitamos al papá de Dessa', 'Vamos a cenar con la mamá de Nell', 'Vamos al planetario', 'Vamos a la pista de hielo', 'Vamos al restaurante con Nell', 'Visitamos a la abuela de Dessa', 'Vamos al festival'], en: ['We go to the park', 'We go to a museum', 'We go to the church', 'We go to the bookshop', 'We go to the greenhouse', "We visit Dessa's father", 'We go to the planetarium', 'We go to the restaurant with Nell', "We visit Dessa's grandmother", 'We go to the gallery'] };
let tries = 0, asked = 0;
for (const lang of ['es', 'en']) {
  const s = party(lang), within = async (text, done) => { let at = s; for (let i = 1; i <= 2; i++) { const r = await play(at, text, lang); if (done(r)) { tries += i; asked++; return r; } at = r.state; } return null; };
  for (const thing of GOODS[lang]) {
    const text = L(lang, 'I buy ', 'Compro ') + thing, r = await within(text, r => r.state.history.bill || r.state.purse.bits !== s.purse.bits);
    ok(r, `${lang} on offer within two tries: ${text}`); if (!r?.state.history.bill) continue;
    const bill = r.state.history.bill;
    ok(r.state.purse.bits === s.purse.bits && /todavía no se ha cobrado|Nothing has been charged/i.test(r.response.narration) && r.response.choices[0].id === 'bill:pay', `${lang} priced, not charged, first button: ${text}`);
    const paid = await play(r.state, thing.length % 2 ? { type: 'choice', choiceId: 'bill:pay' } : L(lang, 'I pay', 'Pago'), lang);
    ok(paid.state.purse.bits === s.purse.bits - bill.bits && paid.state.inventory.some(i => i.name[lang] === bill.name), `${lang} paid and carried: ${bill.name}`);
  }
  for (const text of SERVICES[lang]) { const r = await within(text, r => r.state.history.bill); ok(r?.state.history.bill.kind === 'service' && r.state.purse.bits === s.purse.bits, `${lang} a service: ${text}`); }
  for (const text of PLACES[lang]) {
    const result=await within(text,r=>r.state.history.storyPlace);
    ok(result,`${lang} reached: ${text}`);
    if(/abuela|grandmother/u.test(text))ok(/abuela|grandmother/u.test(result.state.history.storyPlace.name[lang]) && /Dessa/u.test(result.state.history.storyPlace.name[lang]),lang+' named relative, not a generic house');
  }
  // First attempt, before the fallback bill exists: no unrelated initiative,
  // optional world offer or a fifth-beat diversion should consume the turn.
  const ready=structuredClone(s);
  ready.time.elapsedMinutes=660;
  ready.history.turns=9;
  ready.history.sceneFlow={key:sceneKey(ready),started:6,turn:9,beats:4,progress:null,replies:0};
  const gift=await play(ready,L(lang,'I buy a wooden brooch for Nell','Compro un broche de madera para Nell'),lang);
  ok(gift.state.history.bill && !seen.directorOffer && !seen.resolution.unasked && !seen.resolution.scene_pulse && !seen.tieRule,lang+' first gift request outranks every optional initiative');
  ok(gift.state.purse.bits===ready.purse.bits,lang+' gift requires confirmation');
  // Invitation to a date is social, not a service for sale. Exercise the
  // actual public engine and a model that even attempts to propose a bill.
  const couple=structuredClone(ready), nell=couple.npcs['local:nell'];
  couple.preferences=normalizeNarrative({rating:'mature',romance:'private',adultPlayer:true,adultCharacter:true,topics:{npcRomance:true}});
  nell.bond={stage:'together',since:1,moments:0};
  romanticReply=true;
  for(const text of L(lang,['I want a date with you, Nell','I want a smile from you','I want a hug'],['Quiero una cita contigo, Nell','Quiero una sonrisa de ti','Quiero un abrazo'])){
    let at=couple;
    for(let i=0;i<2;i++){
      const r=await play(at,text,lang);at=r.state;
      ok(!at.history.bill && !seen.billRule && at.purse.bits===couple.purse.bits && r.response.narration.includes(L(lang,'Nell smiles','Nell sonríe')),lang+' public relationship is not shopping: '+text);
    }
  }
  // Even an ordinary-looking proposal may not interrupt a still-open moment.
  const active=structuredClone(couple);
  active.history.intimate={npc:nell.id,turn:active.history.turns,placeId:active.location.placeId,siteId:active.location.siteId};
  const during=await play(active,L(lang,'I want a wooden brooch','Quiero un broche de madera'),lang);
  ok(!during.state.history.bill && !seen.billRule && during.state.purse.bits===active.purse.bits,lang+' open intimate exchange suppresses purchase offers');
  romanticReply=false;
  const purchased=await play(couple,L(lang,'I buy a wooden brooch for my girlfriend','Compro un broche de madera para mi novia'),lang);
  ok(purchased.state.history.bill && purchased.state.purse.bits===couple.purse.bits,lang+' explicit gift for a partner still gets an offer');
  let wish=couple;
  for(let i=0;i<2;i++)wish=(await play(wish,L(lang,'I want a wooden brooch for my girlfriend','Quiero un broche de madera para mi novia'),lang)).state;
  ok(wish.history.bill && wish.purse.bits===couple.purse.bits,lang+' ordinary wish for a partner still gets an offer');
  const innChoice=E.affordances(s).find(a=>a.available&&a.shopVerb==='enter'&&a.venueKind==='inn');
  const inn=(await play(s,{type:'choice',choiceId:innChoice.id},lang)).state;
  const cards=await play(inn,L(lang,'We play a game of Nine Ports','Jugamos una partida de Nueve Puertos'),lang);
  ok(cards.response.check && cards.state.purse.bits===inn.purse.bits && !seen.directorOffer,lang+' game for fun actually played, not a chase or unasked bet');
  // The same wish in other words, with a "yes" in between, and Nell a little fonder each time.
  let c = (await play(s, L(lang, 'I am looking for a music box', 'Busco una caja de música'), lang)).state;
  c = (await play(c, L(lang, 'yes', 'sí'), lang)).state;
  c = (await play(c, L(lang, 'I ask for a music box', 'Quiero una caja de música para Nell'), lang)).state;
  ok(/m[uú]sic/i.test(c.history.bill?.name || ''), lang + ' a wish said another way is the same wish: ' + JSON.stringify(c.history.bill || c.history.requestStall));
  // What is not for sale is refused plainly, and never priced by accident.
  for (const text of L(lang, ['I buy a sword of gold', 'I buy a horse', 'I buy the inn', 'I buy the lighthouse', 'I want to know the truth', 'I want a kiss', 'I need help', 'I buy Nell'], ['Compro una espada de oro', 'Compro un caballo', 'Compro la isla', 'Compro el faro', 'Compro la posada', 'Quiero saber la verdad', 'Quiero un beso', 'Necesito ayuda', 'Compro a Nell'])) { let at = s; for (let i = 0; i < 3; i++) at = (await play(at, text, lang)).state; ok(!at.history.bill && at.purse.bits === s.purse.bits, lang + ' not a stall purchase: ' + text + ' ' + JSON.stringify(at.history.bill)); }
}
for (const text of ['No compro flores', '¿Vendes flores?', 'Quiero hablar con Nell', 'Quiero que me cuentes algo', 'Vendo un collar', 'Me gusta el té', 'I want to go home', 'I need to sleep', 'Quiero ir a la playa', '"Yo necesito algo de ti"', 'Busco al capataz', 'Look for somewhere to eat', 'I get a firm offer', '*La miro largo rato y le acaricio el pelo antes de hablar* "Quiero una noche como esta, contigo, y un beso cada mañana"']) ok(/^¿/.test(text) || wantOf(text) === null, 'no wish to price: ' + text + ' ' + JSON.stringify(wantOf(text)));
for (const text of ['Vamos a la cama', 'Vamos al grano', 'Vamos a la mesa', 'Vamos a la posada', 'No vamos al planetario', '¿Vamos al planetario?', 'Vamos a comer']) ok(namedAgain(text) === null, 'not a place to walk to: ' + text);
console.log(`${counter.count} dead-end assertions passed, ${asked} requests in ${tries} tries`);
