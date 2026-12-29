// Synthetic adults only. No live model calls or private campaign data.
import { atHome, CHARACTER, engine, makeCounter } from './server-helpers.mjs';
import { epochAt } from '../server/lib/calendar.mjs';
import { diceRoller } from '../server/lib/rng.mjs';
import { normalizeNarrative } from '../character.mjs';
import { validateState } from '../server/lib/state.mjs';
import { registerPerson } from '../server/lib/continuity.mjs';
import { buildPrompt, BUDGET } from '../server/lib/narrator/prompt.mjs';

const E=engine(), counter=makeCounter(), ok=counter.assert, N='local:nell', copy=structuredClone;
let reply, context;
const dm={id:'test',live:false,async interpret(){return {proposal:{affordance:null,intent:'x',check:null},usage:{}};},async narrate(c){context=c;const p=buildPrompt('narrate',c);ok(p.system.length<=BUDGET.narrate.system&&p.turn.length<=BUDGET.narrate.turn,'within budget');return {proposal:{speaker:null,speech:[],choices:[],proposals:[],summary:'x',narration:'x',...reply},usage:{}};}};
const play=async(s,a)=>{const r=await E.playTurn({state:copy(s),action:typeof a==='string'?{type:'free',text:a}:a,narrator:dm,dice:diceRoller([12,12,12])});return {...r,state:validateState(JSON.parse(JSON.stringify(r.state)),E.world)};};
const open=r=>Boolean(r.state.history.intimate)||r.response.choices.some(c=>c.id==='romance:fade')||Boolean(r.response.interlude);
for(const lang of ['en','es']){
 const t=(en,es)=>lang==='es'?es:en;
 const s=E.createState({characterInput:CHARACTER,startId:'goldwind',language:lang,origin:{},epoch:epochAt(new Date('2026-12-19T15:00:00Z'))});
 s.preferences=normalizeNarrative({rating:'mature',romance:'private',adultPlayer:true,adultCharacter:true,topics:{npcRomance:true}});s.history.turns=3;
 const a=registerPerson(s,{name:'Maren Sol',...s.location,turn:2,limit:120,status:'companion'}), M=a.id;
 for(const n of [s.npcs[N],a]){n.placeId=s.location.placeId;n.siteId=s.location.siteId;n.met=true;n.status='companion';n.bond={stage:'together',since:1,moments:0};Object.assign(n.relationship,{trust:4,respect:3,affection:6});}
 s.party.companions=[N,M];s.history.focus=N;
 const street=copy(s);atHome(s,N);s.personalPlaces[0].hostId=M;
 const invite={type:'choice',choiceId:'romance:group'},fade={type:'choice',choiceId:'romance:fade'};
 const yes={speaker:N,narration:t('“Yes, I agree.” Nell says. “Yes, I agree.” Maren says.','«Sí, estoy de acuerdo.» dice Nell. «Sí, estoy de acuerdo.» dice Maren.'),speech:[{index:0,npc:N},{index:1,npc:M}],interlude:'privacy'};
 const no={...yes,narration:t('“Yes, I agree.” Nell says. “No.” Maren says.','«Sí, estoy de acuerdo.» dice Nell. «No.» dice Maren.')};
 ok(E.affordances(s).some(x=>x.id==='romance:group'),lang+' group invitation available in registered private interior');
 ok(!E.affordances(s).some(x=>x.id==='romance:fade'),lang+' no fade before independent agreement');
 reply=yes;const opened=await play(s,invite);
 ok(context.localScene.relationshipSetting==='private-group',lang+' setting recognized');
 ok(opened.state.history.intimate?.participants?.length===2&&opened.state.history.intimate.participants.includes(N)&&opened.state.history.intimate.participants.includes(M),lang+' both partners recorded');
 ok(opened.response.choices.some(x=>x.id==='romance:fade')&&!opened.response.interlude,lang+' player can choose fade, not automatic');
 reply={...yes,aftermath:t('Later, the three sit and talk.','Más tarde, los tres se sientan a conversar.')};
 const finished=await play(opened.state,fade);
 ok(!finished.state.history.intimate&&finished.response.interlude&&finished.state.npcs[N].night&&finished.state.npcs[M].night,lang+' fade remembers both, closes shared scene');
 reply=no;const stopped=await play(opened.state,fade);ok(!open(stopped),lang+' withdrawal even on fade cancels scene');
 reply=yes;ok(!open(await play(opened.state,t('Wait. Not tonight.','Espera. Esta noche no.'))),lang+' player withdraws and scene closes');
 const departed=copy(opened.state);departed.npcs[M].status='gone';departed.party.companions=[N];ok(!E.affordances(departed).some(a=>a.id==='romance:fade'),lang+' absent partner invalidates shared fade');
 for(const [label,r] of [['silence',{...yes,speech:[{index:0,npc:N}]}],['same speaker',{...yes,speech:[{index:0,npc:N},{index:1,npc:N}]}],['no',no],['duplicate attribution',{...yes,speech:[{index:0,npc:N},{index:0,npc:M}]}]]){reply=r;ok(!open(await play(s,invite)),lang+' closed: '+label);}
 const inn=copy(street);inn.lodging={...inn.location,paidBits:10,startAt:0,expiresAt:1440,inside:false,guestId:null,invitedId:null};
 reply={narration:t('You arrive.','Llegan.')};
 ok(E.affordances(inn).some(a=>a.id==='lodging:return:group'),lang+' group room return available');
 const entered=await play(inn,{type:'choice',choiceId:'lodging:return:group'});
 ok(entered.state.lodging?.inside&&entered.state.lodging.secondGuestId&&entered.state.lodging.guestId!==entered.state.lodging.secondGuestId&&!open(entered),lang+' both arrive without opening a romantic scene');
 reply=yes;const roomOpen=await play(entered.state,invite);ok(roomOpen.state.history.intimate?.participants?.length===2,lang+' actual paid room supports both partners');
 reply={narration:t('You step outside.','Salen.')};const left=await play(roomOpen.state,{type:'choice',choiceId:'lodging:leave'});
 ok(!left.state.lodging.inside&&!left.state.lodging.secondGuestId&&!open(left),lang+' leaving clears both occupancy and moment');
 reply=yes;const groupText=t('I want the three of us to share a private moment.','Quiero que los tres compartamos un momento privado.');
 ok(open(await play(s,groupText)),lang+' explicit free-text invitation');
 ok(!open(await play(s,t('Good morning.','Buenos días.'))),lang+' unsolicited cue rejected');
 ok(!open(await play(street,groupText)),lang+' public cue rejected');
 for(const [label,change] of [['off',x=>{x.preferences=normalizeNarrative({...x.preferences,romance:'off'});}],['only one partner',x=>{delete x.npcs[M].bond;}],['absent',x=>{x.npcs[M].status='gone';x.party.companions=[N];}],['paused',x=>{x.npcs[M].said={refusal:{paused:true}};}],['young',x=>{x.npcs[M].role={en:'child',es:'niña'};}],['player not adult',x=>{x.preferences=normalizeNarrative({...x.preferences,adultPlayer:false});}]]){const x=copy(s);change(x);ok(!E.affordances(x).some(a=>a.id==='romance:group'),lang+' no invitation: '+label);}
}
console.log(counter.count+' group relationship assertions passed');
