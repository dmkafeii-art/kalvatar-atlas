// NPC routines: deterministic public availability, continuity and voluntary waiting.
// Real engine and mock narrator; synthetic saves only.
import { engine,world,CHARACTER,makeCounter } from './server-helpers.mjs';
import { epochAt,clockAt } from '../server/lib/calendar.mjs';
import { syncLiving } from '../server/lib/living-world.mjs';
import { localRoutineView,routineWaitActions } from '../server/lib/npc-routines.mjs';
import { createMockNarrator } from '../server/lib/narrator/mock.mjs';
import { buildPrompt,BUDGET } from '../server/lib/narrator/prompt.mjs';
const counter=makeCounter(),ok=counter.assert,W=world(),E=engine(),narrator=createMockNarrator();
const epoch=epochAt(new Date('2026-12-18T15:00:00Z'));
const fresh=(lang='en')=>E.createState({characterInput:CHARACTER,origin:{},startId:'goldwind',language:lang,epoch});
const at=(s,h,m=0,site='sentinel-docks',day=0)=>{
  s.location={placeId:'goldwind',siteId:site};
  s.time.elapsedMinutes=day*1440+h*60+m-480;
  return syncLiving(W,s,clockAt(epoch,s.time.elapsedMinutes));
};
const clock=s=>clockAt(epoch,s.time.elapsedMinutes);
const nell=s=>s.npcs['local:nell'],oswin=s=>s.npcs['local:oswin'];
const actions=(s,id)=>E.affordances(s).some(a=>a.id===id&&a.available);
const play=(state,choiceId)=>E.playTurn({state,action:{type:'choice',choiceId},narrator,dice:{used:[]}});

let s=fresh();
ok(nell(s).siteId==='sentinel-docks'&&oswin(s).siteId==='sovereign-harbor','opening assignments unchanged');
ok(localRoutineView(W,s,clock(s)).length===0,'no names or routine hints before meeting');
at(s,18,15,'commons-harbor');
ok(nell(s).siteId==='commons-harbor'&&nell(s).status==='present','Nell off shift in public harbor');
ok(oswin(s).status==='away','Oswin off duty at evening bell');
at(s,22,0,'sentinel-docks');
ok(nell(s).status==='away'&&!actions(s,'meet:local:nell'),'no phantom NPC at night');
at(s,6,0,'sentinel-docks',1);
ok(nell(s).status==='present'&&actions(s,'beat:nell-crate'),'next day original beat available');
ok(oswin(s).status==='present','clerk returns to original workplace when inns wake at first bell');

s=fresh();at(s,16,59);const met=await play(s,'meet:local:nell');
ok(nell(met.state).met&&nell(met.state).status==='present'&&met.state.history.focus==='local:nell','meeting crossing shift is a continuous encounter');
ok(met.state.npcs['local:nell'].siteId==='sentinel-docks'&&actions(met.state,'talk:local:nell'),'no mid-conversation teleport');
ok(!met.response.narration.includes('arrives in the area'),'initial meeting is not a fictitious arrival');
let part=await play(met.state,'part:local:nell');
ok(nell(part.state).status==='away'&&!actions(part.state,'talk:local:nell'),'explicit goodbye releases schedule');
let w=routineWaitActions(W,part.state,clock(part.state)).find(a=>a.id==='routine:wait:local:nell');
ok(w&&w.minutes>0&&w.minutes<=1440,'known NPC has bounded public return wait');
ok(w.outcome.effects.length===0,'wait changes neither money nor quest nor relationship');
const purse=part.state.purse.bits,trust=nell(part.state).relationship.trust;
let waited=await play(part.state,w.id);
ok(waited.state.purse.bits===purse&&nell(waited.state).relationship.trust===trust,'waiting has no fabricated cost or affection');
ok(nell(waited.state).status==='present'&&waited.state.location.siteId==='sentinel-docks'&&actions(waited.state,'talk:local:nell'),'wait leads to actual return, no travel');
const saved=structuredClone(waited.state),snapshot=JSON.stringify(saved);
ok(E.playerView(saved).localScene.routines.some(n=>n.id==='local:nell'&&n.present),'known NPC activity visible in view');
ok(JSON.stringify(saved)===snapshot,'rendering view does not mutate persisted state');
ok(JSON.stringify(E.playerView(saved).localScene.routines)===JSON.stringify(E.playerView(saved).localScene.routines),'reload deterministic');

s=fresh();nell(s).met=true;oswin(s).met=true;at(s,12,0);
oswin(s).siteId='sentinel-docks';s.history.focus='local:nell';
syncLiving(W,s,clock(s));
ok(oswin(s).siteId==='sentinel-docks'&&actions(s,'talk:local:oswin'),'authored co-present placement survives same-phase sync');
const other=await play(s,'talk:local:oswin');
ok(other.state.history.focus==='local:oswin'&&oswin(other.state).siteId==='sentinel-docks','named conversation partner stays in the shared scene');
s=fresh();nell(s).met=true;at(s,16,30);s.history.focus='local:nell';
const wait=await play(s,'wait');
ok(nell(wait.state).status==='away'&&!wait.state.history.focus,'long unrelated wait releases stale focus');
ok(wait.response.narration.includes('no longer here'),'mock narration reports observed departure');
s=fresh('es');nell(s).met=true;at(s,18,0,'sentinel-docks');
ok(!actions(s,'talk:local:nell')&&E.playerView(s).localScene.routines.find(n=>n.id==='local:nell').availability.es.includes('habitual'),'off-duty hint localized and no absent dialogue');
ok(E.playerView(s).localScene.routines.find(n=>n.id==='local:nell').availability.en.includes('Usual'),'same availability in English');
ok(E.playerView(s).localScene.routines.find(n=>n.id==='local:nell').availability.es.includes('18:00–21:00'),'public window follows current shift');
const ctx=E.contextFor(s,{type:'free',text:'¿Dónde está Nell?'},E.affordances(s),[]);
const prompt=buildPrompt('interpret',ctx);
ok(prompt.scene.includes('routine')&&prompt.scene.includes('habitual'),'grounded usual-location hint reaches the DM');
ok(prompt.system.length<=BUDGET.interpret.system&&prompt.scene.length<=BUDGET.interpret.scene&&prompt.turn.length<=BUDGET.interpret.turn,'interpret prompt within existing budget');
const narrationPrompt=buildPrompt('narrate',{...ctx,resolution:{authored:'Nell no está aquí.'}});
ok(narrationPrompt.system.length<=BUDGET.narrate.system&&narrationPrompt.scene.length<=BUDGET.narrate.scene&&narrationPrompt.turn.length<=BUDGET.narrate.turn,'narration prompt within existing budget');

s=fresh();nell(s).met=true;at(s,16,50);s.history.focus='local:nell';
s.lodging={placeId:'goldwind',siteId:'sentinel-docks',paidBits:8,startAt:s.time.elapsedMinutes,expiresAt:s.time.elapsedMinutes+1440,inside:true,guestId:'local:nell',invitedId:null};
at(s,22,0);
ok(nell(s).status==='present'&&actions(s,'talk:local:nell'),'private guest survives off-duty time');
ok(!E.playerView(s).localScene.routines?.length&&!routineWaitActions(W,s,clock(s)).length,'no schedule or waiting affordance in private room');
s.lodging.guestId=null;s.history.focus=null;at(s,22,5);
ok(E.playerView(s).roomRepairCandidates.some(n=>n.id==='local:nell'),'legacy continuity repair candidate still eligible');
ok(!actions(s,'talk:local:nell'),'legacy candidate not automatically invited into private room');

s=fresh();nell(s).met=true;at(s,16,55);s.lodging={placeId:'goldwind',siteId:'sentinel-docks',paidBits:8,startAt:s.time.elapsedMinutes,expiresAt:s.time.elapsedMinutes+1440,inside:false,guestId:null,invitedId:'local:nell'};
at(s,17,5);
ok(actions(s,'lodging:return:local:nell'),'accepted guest invitation remains available across shift');
s=fresh();nell(s).met=true;nell(s).status='companion';s.party.companions=['local:nell'];at(s,22,0,'hunters-lodge');nell(s).siteId='hunters-lodge';syncLiving(W,s,clock(s));
ok(nell(s).status==='companion'&&nell(s).siteId==='hunters-lodge','recruited companion never sent to work');
s.party.companions=[];nell(s).status='gone';at(s,8,0,'sentinel-docks',1);
ok(nell(s).status==='gone'&&!actions(s,'talk:local:nell'),'gone NPC not resurrected');
s=fresh();nell(s).met=true;nell(s).placeId='duskmire-haven';nell(s).siteId=null;nell(s).status='present';at(s,22,0);
ok(nell(s).placeId==='duskmire-haven','dismissed outside Goldwind not teleported home');

s=fresh();oswin(s).met=true;s.quests['local:satchel']={id:'local:satchel',title:{en:'The tally-satchel',es:'La cartera de cuentas'},status:'active',stage:'search',rewarded:false,saveLocal:true,log:[]};
at(s,20,0,'sovereign-harbor');
ok(!actions(s,'talk:local:oswin')&&actions(s,'routine:wait:local:oswin'),'active quest giver has a way to wait for return');
const qBefore=structuredClone(s.quests),ow=await play(s,'routine:wait:local:oswin');
ok(JSON.stringify(ow.state.quests)===JSON.stringify(qBefore)&&actions(ow.state,'talk:local:oswin'),'waiting never reassigns/completes or pays quest');
console.log(counter.count+' NPC routine assertions passed');

{
 const duo=fresh('es');
 duo.preferences={...duo.preferences,adultCharacter:true,romance:'light'};
 at(duo,11);
 const a=nell(duo),b=oswin(duo);
 a.met=b.met=true;b.siteId=a.siteId;
 const {setPrivatePair,notesFor,removeNote}=await import('../server/lib/notebook.mjs');
 const note=setPrivatePair(duo,[b.id,a.id,'interest'],1);
 const scene=()=>E.contextFor(duo,{type:'free',text:'Buenos días'},E.affordances(duo),[]);
 const hasCue=kind=>buildPrompt(kind,{...scene(),resolution:{authored:'Buenos días.'}}).scene.includes('privateSubtext');
 ok(hasCue('narrate')&&!hasCue('interpret'),'only the narrator gets subtext');
 ok(!notesFor(duo,'Nell').length,'private pair outside generic recall');
 b.siteId='sovereign-harbor';
 ok(!hasCue('narrate'),'offscene partner suppresses private subtext');
 b.siteId=a.siteId;duo.preferences.romance='off';
 ok(!hasCue('narrate'),'preferences checked again at recall');
 duo.preferences.romance='light';removeNote(duo,note.id);
 ok(!hasCue('narrate'),'deleting the note stops the cue');
}
