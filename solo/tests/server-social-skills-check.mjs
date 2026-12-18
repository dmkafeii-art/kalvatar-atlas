// Player-owned training and social approaches; mock narrator only, no paid calls.
import { makeService, signIn, client, CHARACTER, rid, makeCounter } from './server-helpers.mjs';
import { createCharacter, skillCheck, skillBonus } from '../character.mjs';
import { createMockNarrator } from '../server/lib/narrator/mock.mjs';
const counter=makeCounter(),ok=counter.assert;
const hero={...CHARACTER,attributes:{...CHARACTER.attributes,presence:3,intellect:-1},electiveSkills:['persuasion','insight']};
const trained=createCharacter(hero);
ok(trained.trained.length===4&&trained.trained.includes('persuasion')&&trained.trained.includes('lore'),'profession plus two chosen skills');
ok(createCharacter(CHARACTER).trained.join(',')==='investigation,lore','legacy training unchanged');
for(const invalid of [['lore'],['persuasion','persuasion'],['persuasion','insight','trade'],['unknown']]){
 let rejected=false;try{createCharacter({...hero,electiveSkills:invalid})}catch{rejected=true}ok(rejected,'reject invalid electives '+invalid);
}
ok(createCharacter({...hero,trained:['trade']}).trained.includes('persuasion'),'derived training cannot be forged');
ok(skillBonus(trained,'persuasion').modifier===5&&skillBonus(trained,'deception').modifier===3,'trained vs untrained');
for(const [dc,plain,expert] of [[10,14,16],[13,11,13],[16,8,10],[19,5,7],[22,2,4]]){
 let a=0,b=0;for(let die=1;die<=20;die++){
  const r=skillCheck(trained,'persuasion',{dc,rollD20:()=>die});
  const u=skillCheck(trained,'deception',{dc,rollD20:()=>die});
  ok(r.modifier===5&&r.proficiency===2&&u.modifier===3&&u.proficiency===0,'same authoritative bonus and resolution');
  a+=Number(u.success);b+=Number(r.success);
 }
 ok(a===plain&&b===expert,'exact d20 probabilities for DC '+dc);
}
const mock=createMockNarrator();
let interpreted=null;
const narrator={...mock,async interpret(ctx){interpreted=ctx;return mock.interpret(ctx)}};
const {db,service}=makeService({narrator,env:{SOLO_USER_TURNS_PER_MINUTE:'1000',SOLO_USER_DAILY_TURNS:'1000'}});
for(const language of ['en','es']){
 const user=signIn(db,{email:'skills-'+language+'@example.test'}), A=client(service,user.cookie);
 const created=await A.post('/api/solo/saves',{requestId:rid(),character:hero,startId:'goldwind',language});
 ok(created.status===201,'create '+language);
 const path='/api/solo/saves/'+created.body.save.id;let version=created.body.save.version;
 const choice=choiceId=>({type:'choice',choiceId});
 async function play(action,interactiveChecks=false){
   const r=await A.post(path+'/turns',{turnId:rid('t'),expectedVersion:version,action,interactiveChecks});
   ok(r.status===200,'turn accepted: '+JSON.stringify(r.body.error||action));version=r.body.version;return r.body;
 }
 const met=await play(choice('beat:oswin-ask'));
 const p='social:persuasion:local:oswin',d='social:deception:local:oswin',i='social:insight:local:oswin';
 ok(met.turn.choices.some(a=>a.id===p)&&met.turn.choices.some(a=>a.id===d),'social checks reserved in suggested options');
 ok(met.view.actions.some(a=>a.id===i),'insight available');
 const preview=met.view.actions.find(a=>a.id===p).check;
 ok(preview.modifier===5&&preview.proficiency===2&&preview.attributeModifier===3,'visible server-owned breakdown');
 ok(met.view.actions.find(a=>a.id===d).check.modifier===3,'untrained check has only attribute');
 const afterQuestion=await play({type:'free',text:language==='en'?'What do you know about local fishing?':'¿Qué sabes de la pesca local?'},true);
 ok(interpreted&&!interpreted.affordances.some(a=>a.kind==='social'),'free interpretation cannot select preset');
 ok(!afterQuestion.pendingRoll&&!afterQuestion.turn.check,'ordinary dialogue does not roll');
 const current=afterQuestion.view.actions.find(a=>a.id===p).check;
 const pending=await play(choice(p),true);
 ok(pending.pendingRoll&&pending.view.pendingCheck.modifier===current.modifier&&pending.view.pendingCheck.dc===current.dc&&pending.view.pendingCheck.proficiency===2,'preview matches staged roll');
 ok(pending.view.history.turns===afterQuestion.view.history.turns,'no story turn before rolling');
 const locked=await A.post(path+'/profile',{expectedVersion:version,profile:{electiveSkills:['deception']}});
 ok(locked.status===409,'cannot change skill allocation while roll pending');
 const rolled=await play({type:'roll'},true);
 ok(rolled.turn.check.modifier===5&&rolled.turn.check.proficiency===2&&rolled.turn.check.attributeModifier===3,'actual dice breakdown');
 ok(rolled.turn.check.total===rolled.turn.check.die+5&&rolled.turn.check.success===(rolled.turn.check.total>=current.dc),'actual dice result');
 const edit=await A.post(path+'/profile',{expectedVersion:version,profile:{electiveSkills:['persuasion','deception']}});
 ok(edit.status===200&&edit.body.view.character.trained.includes('deception'),'existing save can choose electives');
 version=edit.body.save.version;
 ok(edit.body.view.history.turns===rolled.view.history.turns,'profile change is not a story turn');
 ok(edit.body.view.actions.find(a=>a.id===d).check.modifier===5,'updated preview');
 const departed=await play(choice('part:local:oswin'));
 ok(!departed.view.actions.some(a=>a.id.startsWith('social:')&&a.id.endsWith(':local:oswin')),'no check for departed NPC');
}
console.log(counter.count+' social skill assertions passed');
