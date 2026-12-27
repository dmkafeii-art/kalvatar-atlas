import assert from 'node:assert/strict';
import { addNote, closeNote, notesFor, personalPromise, rememberPersonalPromises, takeNotes, validNotebook } from '../server/lib/notebook.mjs';

for(const lang of ['en','es']){
 const t=(en,es)=>lang==='es'?es:en;
 const state={history:{turns:20},npcs:{merit:{met:true},nell:{met:true},stranger:{met:false}}};
 const npcLine=t('I promise to bring the book tomorrow','Te prometo que traeré el libro mañana');
 const playerLine=t('Merit, I promise to visit tomorrow','Merit, te prometo que volveré mañana');
 const opts={listener:'merit',alone:true,playerLine,narration:'«'+npcLine+'»',speech:[{index:0,npc:'merit'}],day:7,language:lang,name:'Merit'};
 for(const raw of [t('I promise to visit if I can','Te prometo que volveré si puedo'),t('Can you promise to visit?','¿Me prometes que volverás?'),t('I said I promised to visit','Dije que prometí volver'),t('*I promise to visit*','*Te prometo que volveré*'),t('I promise to pay tomorrow','Te prometo que pagaré mañana'),t('I promise to visit, but not tomorrow','Te prometo que volveré, pero no mañana')]){
  assert.equal(personalPromise(raw),null,raw);
 }
 assert.equal(personalPromise(t('I promise to visit in the morning','Te prometo que volveré por la mañana')).tomorrow,false);
 assert.equal(rememberPersonalPromises(state,{...opts,listener:'stranger'}).length,0);
 const added=rememberPersonalPromises(state,opts);
 assert.equal(added.length,2); assert.deepEqual(added.map(n=>n.personal.from),['player','npc']);
 assert(added.every(n=>n.dueDay===8));
 assert(validNotebook(state.history.notebook,20));
 assert.equal(rememberPersonalPromises(state,opts).length,0,'same open promise is not repeated');
 assert.equal(notesFor(state,'').length,0);
 assert.equal(notesFor(state,'',14,{listener:'nell',day:8}).length,0);
 assert.equal(notesFor(state,'',14,{listener:'merit',day:8}).length,2);
 const generic=addNote(state,{kind:'fact',text:'The lighthouse is red',by:'gm',day:7});
 assert.equal(notesFor(state,'',14,{listener:'nell',day:8})[0].id,generic.id);
 assert.equal(takeNotes(state,[{closes:added[0].id}],{day:8}).length,1);
 assert.equal(state.history.notebook[0].done,undefined);
 assert(closeNote(state,added[0].id));
 assert(!notesFor(state,'',14,{listener:'merit',day:8}).some(n=>n.id===added[0].id));
 assert(closeNote(state,added[0].id,false));
 assert.equal(notesFor(state,'',14,{listener:'merit',day:8}).length,3);
 const copied=structuredClone(state); copied.history.notebook[0].dueDay=9;
 assert(!validNotebook(copied.history.notebook,20));
 assert.equal(rememberPersonalPromises(state,{...opts,listener:'nell',name:'Nell',playerLine:'',alone:false}).length,0);
 assert.equal(rememberPersonalPromises(state,{...opts,listener:'nell',name:'Nell',playerLine:'',speech:[{index:0,npc:'merit'}]}).length,0);
 assert.equal(rememberPersonalPromises(state,{...opts,listener:'nell',name:'Nell',playerLine:'',speech:[]}).length,0);
 assert.equal(takeNotes(state,[{kind:'promise',text:'Duplicate'}],{day:7}).length,0);
 assert(!state.history.notebook.some(n=>n.text==='Duplicate'));
 // Signed-off promises can be made again; no silent rewriting of old dates.
 closeNote(state,added[0].id);
 state.history.turns++;
 assert.equal(rememberPersonalPromises(state,{...opts,day:8,narration:'',speech:[]})[0].dueDay,9);
}
console.log('personal promises: bilingual capture, date, privacy, deduplication, manual closure and old notebook compatibility OK');
