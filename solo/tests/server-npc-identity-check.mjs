// Synthetic household and saved records, no private campaign export.
import { engine, CHARACTER, makeCounter } from './server-helpers.mjs';
import { diceRoller } from '../server/lib/rng.mjs';
import { epochAt } from '../server/lib/calendar.mjs';
import { registerPerson, properName, introducedPeople } from '../server/lib/continuity.mjs';
import { familyQuoteOwners, kinTold } from '../server/lib/household.mjs';
import { validateState } from '../server/lib/state.mjs';
const E=engine(), count=makeCounter(), ok=count.assert, N='local:nell';
const t=(lang,en,es)=>lang==='es'?es:en;
let reply={},seen;
const dm={id:'identity-test',live:false,async interpret(){return {proposal:{affordance:null,intent:'x',check:null},usage:{}};},async narrate(c){seen=c;return {proposal:{narration:'x',speaker:null,speech:[],choices:[],proposals:[],summary:'x',...reply},usage:{}};}};
const play=(s,a)=>E.playTurn({state:structuredClone(s),action:{type:'free',text:a},narrator:dm,dice:diceRoller([10])});
for(const lang of ['es','en']){
 const s=E.createState({characterInput:CHARACTER,startId:'goldwind',language:lang,origin:{},epoch:epochAt(new Date('2026-12-19T15:00:00Z'))}),nell=s.npcs[N];
 nell.met=true;nell.status='companion';s.party.companions=[N];s.location={placeId:nell.placeId,siteId:nell.siteId};s.history.focus=N;s.history.turns=3;
 const mother=registerPerson(s,{role:{en:"Nell's mother",es:'Madre de Nell'},...s.location,turn:2,limit:120}),sister=registerPerson(s,{role:{en:"Nell's sister",es:'Hermana de Nell'},...s.location,turn:2,limit:120});
 s.history.storyPlace={turn:3,...s.location,name:{en:"Nell's house",es:'Casa de Nell'},host:N,npc:null,folk:[mother.id,sister.id]};
 // Synthetic reproduction of the reported attribution shape: a parent's question, wrongly labelled as the daughter.
 reply={narration:t(lang,'Nell’s mother sets her cup on the table. “It is good to see her smiling.” Nell gives her an affectionate smile. “Would you offer my daughter a home together someday?” Nell’s sister puts down her spoon. Nell opens her mouth, but waits.','La madre de Nell deja su taza sobre la mesa. «Me alegra verla sonreír.» Nell le dedica una sonrisa cariñosa. «Dime, ¿le ofrecerías a mi hija compartir un hogar algún día?» La hermana de Nell deja la cuchara. Nell abre la boca, pero espera.'),speaker:mother.id,speech:[{index:0,npc:mother.id},{index:1,npc:N}]};
 const corrected=await play(s,t(lang,'I listen to them.','Las escucho.'));
 ok(corrected.response.speech.find(q=>q.index===1)?.id===mother.id,lang+' parent owns second quote');
 const m=corrected.state.npcs[mother.id], sis=corrected.state.npcs[sister.id];
 ok(!m.unnamed&&!sis.unnamed&&m.name.en!==sis.name.en&&m.name.en!==mother.name.en,lang+' separate stable proper names for known family');
 ok(corrected.response.speech.find(q=>q.index===1)?.name.en===m.name.en,lang+' quote shows generated name');
 reply={narration:t(lang,'The kettle sings.','La tetera silba.')};const again=await play(corrected.state,t(lang,'I drink tea.','Bebo té.'));
 ok(again.state.npcs[m.id].name.en===m.name.en&&again.state.npcs[sis.id].name.en===sis.name.en,lang+' names persist');
 const explicit={narration:t(lang,'“Please sit,” says Nell\'s mother.','«Siéntate, por favor», dice la madre de Nell.'),speech:[{index:0,npc:N}]};
 ok(familyQuoteOwners(explicit,[nell,m,sis])[0].npc===m.id,lang+' explicit family title overrides wrong label');
 const valid={narration:t(lang,'“I remember her.” Nell smiles. “My daughter is at school.” The sister drinks.','«La recuerdo.» Nell sonríe. «Mi hija está estudiando.» La hermana bebe.'),speech:[{index:0,npc:m.id},{index:1,npc:N}]};
 ok(familyQuoteOwners(valid,[nell,m,sis])[1].npc===N,lang+' no speculative correction absent reaction');
 // Legacy lexical errors have no authored identity, relationship, service or notes.
 const ghostIds=[];
 for(const word of ['Hombre','Te','Se','Todavía']){
  ok(!registerPerson(s,{name:word,...s.location,turn:3,limit:120}),lang+' register rejects '+word);
  const g=registerPerson(s,{name:'Fictor '+ghostIds.length,...s.location,turn:3,limit:120});g.name={en:word,es:word};ghostIds.push(g.id);
 }
 const named=registerPerson(s,{name:'Serwen',...s.location,turn:3,limit:120});
 const stranger=registerPerson(s,{role:{en:'Man',es:'Hombre'},...s.location,turn:3,limit:120});
 const protectedPerson=registerPerson(s,{name:'Cadrin',...s.location,turn:3,limit:120});protectedPerson.name={en:'Se',es:'Se'};s.npcNotes={[protectedPerson.id]:'Player-confirmed person; do not erase.'};
 s.history.focus=ghostIds[1];
 const view=E.playerView(s);
 ok(ghostIds.every(id=>!view.npcs[id]),lang+' ghosts hidden on refresh');
 ok(view.npcs[named.id]&&view.npcs[stranger.id]&&view.npcs[protectedPerson.id],lang+' legitimate and protected records retained');
 reply={narration:t(lang,'A bird lands on the sill.','Un pájaro se posa en el alféizar.')};const clean=await play(s,t(lang,'I look out.','Miro afuera.'));
 ok(ghostIds.every(id=>clean.state.npcs[id]?.status==='gone'&&!clean.state.npcs[id].met),lang+' quarantine persists with IDs, no journal deletion');
 ok(clean.state.npcs[named.id]?.met&&clean.state.npcs[stranger.id]?.met,lang+' no harm to real NPCs');
 validateState(clean.state,E.world);
 ok(ghostIds.every(id=>!seen.npcs.some(n=>n.id===id)),lang+' ghost absent from narrator cast');
}
for(const word of ['Te','Se','Todavía','Hombre','Man','Still'])ok(!properName(word),'not a personal name: '+word);
ok(introducedPeople('«Todavía», dice Te. Se sonroja. El hombre sonríe.').length===0,'generic words not introductions');
ok(kinTold(['Mi madre se llama Alina.'],'Nell')[0].name==='Alina','preserve explicitly named relative');
console.log(count.count+' NPC identity assertions passed');
