// Explicit clothes changes in mixed roleplay: no live provider, no real user transcript.
import {engine,CHARACTER,makeCounter} from './server-helpers.mjs';
import {createMockNarrator} from '../server/lib/narrator/mock.mjs';
import {diceRoller} from '../server/lib/rng.mjs';
import {epochAt} from '../server/lib/calendar.mjs';
import {buildPrompt,BUDGET} from '../server/lib/narrator/prompt.mjs';
const E=engine(),mock=createMockNarrator(),counter=makeCounter(),ok=counter.assert;
let seen,interpretations=0;
const narrator={...mock,async interpret(ctx){interpretations++;return {proposal:{affordance:null,check:null,intent:'Unresolved roleplay'},usage:{}}},async narrate(ctx){seen=ctx;return mock.narrate(ctx)}};
const play=(state,text)=>E.playTurn({state,action:typeof text==='object'?text:{type:'free',text},narrator,dice:diceRoller([12]),deferChecks:true});
const start=lang=>{
 const s=E.createState({characterInput:CHARACTER,startId:'goldwind',language:lang,epoch:epochAt(new Date('2026-12-14T15:00:00Z'))});
 s.purse.bits=100;s.health.conditions.push('soaked');return s;
};
const clothes=E.world.marketAt('goldwind').find(i=>i.name.en.startsWith('Working clothes'));
ok(Boolean(clothes),'canonical full outfit exists');
for(const language of ['en','es']){
 const initial=start(language);
 const bought=(await play(initial,'I buy new clothes.')).state;
 ok(bought.health.conditions.includes('soaked')&&bought.inventory.some(i=>i.itemId===clothes.id),'owned spare is not automatically worn');
 const dock=(await play(bought,{type:'choice',choiceId:'move:sentinel-docks'})).state;
 ok(dock.location.siteId==='sentinel-docks','test reaches docks');
 const purse=dock.purse.bits,room=E.affordances(dock).find(a=>a.id==='lodging:rent');
 ok(room&&room.available,'private room available');
 // The text language deliberately differs from the save language.
 const phrase=language==='en'?'*sonrío* "Vuelvo en un momento." *quiero ir a separar una habitación he irme a cambiar. no quiero tardar*':'*I smile* "Back in a moment." *I rent a private room and change into my dry clothes.*';
 const beforeInterpret=interpretations;
 const rent=await play(dock,phrase);
 ok(interpretations===beforeInterpret&&!rent.pending,'clear compound action needs no AI interpretation or check '+language);
 ok(rent.state.lodging?.inside&&rent.state.purse.bits===purse-room.price&&rent.response.delta.bits===-room.price,'rental committed once '+language);
 ok(rent.state.outfit.worn===clothes.id&&!rent.state.health.conditions.includes('soaked')&&rent.state.outfit.wet.includes('gear:clothes'),'dry outfit worn and old outfit remains wet '+language);
 ok(rent.response.delta.minutes===room.minutes+5&&rent.response.delta.outfit?.en===clothes.name.en,'complete transaction and duration exposed '+language);
 ok(seen.resolution.outfitChange===true&&!seen.character.conditions.includes('soaked')&&seen.character.wornOutfit.en===clothes.name.en,'narrator receives dry outfit before writing '+language);
 ok(rent.state.history.outcomes.at(-1).text.en.includes('Worn outfit:'),'outfit recorded as confirmed continuity');
 const p=buildPrompt('narrate',seen);ok(p.system.length<=BUDGET.narrate.system&&JSON.parse(p.turn).state.resolution.outfitChange,'prompt remains bounded and authoritative');
 const down=await play(rent.state,language==='en'?'*bajo con el abrigo bajo el brazo ahora con ropa nueva*':'I go downstairs wearing my new clothes.');
 ok(down.state.lodging&&!down.state.lodging.inside&&down.state.purse.bits===rent.state.purse.bits&&!down.state.health.conditions.includes('soaked')&&down.state.outfit.worn===clothes.id,'descent exits room with no new charge or repeated change');
 // Regression for saves that already reached a room with a wet outfit from earlier turns.
 const old=(await play(dock,'I rent a private room.')).state;
 ok(old.lodging.inside&&old.health.conditions.includes('soaked'),'rental alone leaves clothing wet');
 const recovered=await play(old,language==='en'?'*bajo con mi abrigo ahora con ropa nueva*':'I walk downstairs wearing my new clothes.');
 ok(!recovered.state.lodging.inside&&recovered.state.purse.bits===old.purse.bits&&recovered.state.outfit.worn===clothes.id&&!recovered.state.health.conditions.includes('soaked'),'explicit wearing during room exit repairs prior missed change');
 const returned=await play({...recovered.state,outfit:{worn:'gear:clothes',wet:['gear:clothes']},health:{...recovered.state.health,conditions:['soaked']}},'I return to my room to change into dry clothes.');
 ok(returned.state.lodging.inside&&returned.state.purse.bits===recovered.state.purse.bits&&!returned.state.health.conditions.includes('soaked'),'return to paid room and change without duplicate rental');
 for(const text of ['"I change into dry clothes."','¿Me cambio de ropa?','No me cambio de ropa.','If I change into dry clothes, will I look better?','I tell her about my new clothes.','(me cambio de ropa)']){
  const other=await play(dock,text);
  ok(other.state.health.conditions.includes('soaked')&&other.state.purse.bits===purse&&!other.state.lodging,'non-action or private aside cannot change clothes or rent: '+text);
 }
 const separated=await play(dock,'*I laugh* "One moment." *me voy a cambiar*');
 ok(!separated.state.health.conditions.includes('soaked')&&separated.state.purse.bits===purse&&!separated.state.lodging,'explicit mixed-roleplay change without rental');
 const wetSpare=structuredClone(dock);wetSpare.outfit={worn:'gear:clothes',wet:['gear:clothes',clothes.id]};
 const refused=await play(wetSpare,'I rent a room and change into dry clothes.');
 ok(refused.state.health.conditions.includes('soaked')&&refused.state.purse.bits===purse&&!refused.state.lodging,'no rental charge for impossible compound outfit request');
 const unfunded=structuredClone(dock);unfunded.purse.bits=0;
 const notRented=await play(unfunded,'I rent a room and change into dry clothes.');
 ok(notRented.state.health.conditions.includes('soaked')&&notRented.state.purse.bits===0&&!notRented.state.lodging,'unaffordable room cannot silently change outfit');
}
console.log(counter.count+' typed outfit and room continuity assertions passed');
