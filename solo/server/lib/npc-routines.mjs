// Save-local public routines for the Goldwind alpha cast, not new Atlas canon.
// Evaluate from the story clock, not wall time. No random spawn, persistence migration,
// background timer, or narrator-authorized movement. Never reveal a private home.
const pair=(en,es)=>({en,es});
const PLACE='goldwind', DAY=1440;
export const LOCAL_ROUTINES=Object.freeze({
  'local:nell':[
    {start:360,end:1020,siteId:'sentinel-docks',activity:pair('Working on the docks','Trabajando en los muelles'),startLabel:pair('first bell','primera campana')},
    {start:1080,end:1260,siteId:'commons-harbor',activity:pair('Off duty in the Lower Harbor','Fuera de turno en el Puerto Bajo'),startLabel:pair('evening bell','campana del atardecer')},
  ],
  'local:oswin':[
    {start:360,end:1080,siteId:'sovereign-harbor',activity:pair('Keeping the harbor tallies','Llevando las cuentas del puerto'),startLabel:pair('first bell','primera campana')},
  ],
});
const minute=clock=>clock.time.hour*60+clock.time.minute;
const slotAt=(slots,m)=>slots.find(s=>m>=s.start&&m<s.end)||null;
const sameSite=(a,b)=>a.placeId===b.placeId&&(a.siteId??null)===(b.siteId??null);
const apart=(state,id)=>(state.history?.sceneApart||[]).includes(id);
import { activePersonalPlace } from './personal-places.mjs';
const roomAt=state=>activePersonalPlace(state)||(state.lodging&&state.time.elapsedMinutes<state.lodging.expiresAt?state.lodging:null);
export function hasLocalRoutine(state,n){
  return Boolean(state.start?.scenario==='goldwind-alpha'&&n?.saveLocal&&n.placeId===PLACE&&Object.hasOwn(LOCAL_ROUTINES,n.id)&&n.status!=='gone'&&n.status!=='companion'&&!state.party?.companions?.includes(n.id));
}
function slotsFor(world,n){return (LOCAL_ROUTINES[n.id]||[]).filter(s=>world.siteOf(PLACE,s.siteId))}
const phaseKey=(clock,slot)=>clock.dayOfStory+':'+(slot?slot.siteId:'away');
// An authored placement (e.g. dismissing a companion) takes precedence for this phase.
export function holdRoutinePhase(world,state,n,clock){
  if(hasLocalRoutine(state,n))n.routineStamp=phaseKey(clock,slotAt(slotsFor(world,n),minute(clock)));
}
function protectedEncounter(state,n){
  if(!n.met||n.status!=='present'||apart(state,n.id))return false;
  const room=roomAt(state);
  // Respect an accepted invitation, an actual room guest, and a legacy repair
  // candidate in the same paid room. Do not create or grant any invitation.
  if(room?.inside&&sameSite(room,state.location)&&sameSite(room,n))return true;
  if(!sameSite(state.location,n))return false;
  return room?.invitedId===n.id||(state.personalPlaces||[]).some(p=>p.invitedId===n.id)||state.history?.focus===n.id;
}
export function syncLocalRoutines(world,state,clock){
  for(const n of Object.values(state.npcs||{})){
    if(!hasLocalRoutine(state,n)||protectedEncounter(state,n))continue;
    const slots=slotsFor(world,n);
    if(!slots.length)continue; // No new or missing Atlas location.
    const slot=slotAt(slots,minute(clock)),stamp=phaseKey(clock,slot);
    // Repeated reads / short turns must not undo an independently established
    // placement within a phase. Legacy co-present met NPCs retain their scene
    // until a later shift. Protected conversations defer, rather than consume,
    // the new phase so that the routine can resume after the encounter.
    if(n.routineStamp===stamp)continue;
    if(n.routineStamp==null&&n.met&&n.status==='present'&&sameSite(state.location,n)){
      n.routineStamp=stamp;continue;
    }
    n.routineStamp=stamp;
    const oldStatus=n.status,oldSite=n.siteId;
    if(slot){n.status='present';n.siteId=slot.siteId}
    else n.status='away'; // Retain last public site. Never invent a home or private whereabouts.
    // A later return after an actual departure is a new encounter.
    if((n.status!==oldStatus||n.siteId!==oldSite)&&apart(state,n.id)){
      state.history.sceneApart=state.history.sceneApart.filter(id=>id!==n.id);
    }
  }
  return state;
}
function nextSlot(slots,m,at=null){
  return slots.filter(s=>!at||s.siteId===at).map(s=>({slot:s,minutes:(s.start-m+DAY)%DAY||DAY})).sort((a,b)=>a.minutes-b.minutes)[0]||null;
}
function siteName(world,id){
  const s=world.siteOf(PLACE,id);
  return s?.name||s?.label||pair(id,id);
}
const hhmm=m=>String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0');
function hours(label,slot){
  const range=' · '+hhmm(slot.start)+'–'+hhmm(slot.end);
  return pair(label.en+range,label.es+range);
}
function hint(world,slot,prefix){
  const site=siteName(world,slot.siteId);
  return prefix==='current'
    ? pair('Usual public location: '+site.en+'.','Lugar público habitual: '+site.es+'.')
    : pair('Usually returns to '+site.en+' at '+slot.startLabel.en+'.','Suele volver a '+site.es+' a la '+slot.startLabel.es+'.');
}
// Only known NPCs in this city receive public leads. No off-screen tracking,
// secrets, names of unmet people, or routine hints from inside a private room.
export function localRoutineView(world,state,clock){
  if(state.location.placeId!==PLACE||roomAt(state)?.inside)return [];
  const m=minute(clock);
  return Object.values(state.npcs||{}).filter(n=>n.met&&hasLocalRoutine(state,n)).flatMap(n=>{
    const slots=slotsFor(world,n);if(!slots.length)return [];
    const slot=slotAt(slots,m);
    const present=n.status==='present'&&sameSite(state.location,n)&&!apart(state,n.id);
    if(present){
      return [{id:n.id,name:n.name,present:true,activity:slot?.siteId===n.siteId?hours(slot.activity,slot):pair('Spending time here','Pasando el rato aquí')}];
    }
    // The player explicitly parted ways; do not invite them back implicitly.
    if(n.status==='present'&&sameSite(state.location,n)&&apart(state,n.id))return [];
    const upcoming=nextSlot(slots,m);
    const availability=slot?hint(world,slot,'current'):upcoming?hint(world,upcoming.slot,'next'):null;
    return availability?[{id:n.id,name:n.name,present:false,availability:hours(availability,slot||upcoming.slot)}]:[];
  });
}
// When the known person is not here, waiting for their next public shift is a
// voluntary time action. Never move the player, pay, meet or complete a quest.
export function routineWaitActions(world,state,clock){
  if(state.location.placeId!==PLACE||roomAt(state)?.inside)return [];
  const m=minute(clock),out=[];
  for(const n of Object.values(state.npcs||{})){
    if(!n.met||!hasLocalRoutine(state,n)||n.status==='present'&&sameSite(state.location,n))continue;
    const next=nextSlot(slotsFor(world,n),m,state.location.siteId);if(!next||!state.location.siteId)continue;
    const label=pair('Wait for '+n.name.en+'’s next public shift','Espera el siguiente turno público de '+n.name.es);
    out.push({id:'routine:wait:'+n.id,kind:'wait',minutes:next.minutes,label,
      outcome:{text:pair('You wait until the next usual public shift. No meeting or conversation has taken place.','Esperas hasta el siguiente turno público habitual. Aún no has hablado ni te has encontrado con nadie.'),effects:[]}});
  }
  return out;
}

// "I wait for Nell" / "espero a Nell": the voluntary wait for a known person's next public shift, typed.
// Only when that wait is offered here; a question ("when is Nell back?") stays a question.
const foldText=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
export function directRoutineWait(text,state,offered){
  if(/[?¿"“”«»]/u.test(text))return null;
  const t=foldText(text).replace(/^\*+|[.!*]+$/gu,'').replace(/^(?:i want to |i will |i'll |i |quiero |yo |we |nos )/u,'').trim();
  for(const a of offered.filter(a=>a.available&&a.id.startsWith('routine:wait:'))){
    const n=state.npcs[a.id.slice('routine:wait:'.length)];if(!n?.met)continue;
    const names=[...new Set([n.name.en,n.name.es].map(foldText).flatMap(f=>[f,f.split(/\s+/u)[0]]).filter(f=>f.length>=3))]
      .filter(f=>!Object.values(state.npcs).some(o=>o.id!==n.id&&o.met&&[o.name.en,o.name.es].map(foldText).some(x=>x===f||x.split(/\s+/u)[0]===f)));
    for(const name of names){
      const w=name.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
      if(new RegExp('^wait(?: here)? (?:for '+w+'(?: here| to (?:come back|return|show up|arrive|get here))?|until '+w+' (?:comes back|returns|shows up|arrives|gets here|is back))$','u').test(t)||
         new RegExp('^(?:espero|esperamos) (?:a '+w+'(?: aqui| aca)?|(?:aqui |aca )?(?:hasta )?(?:que|a que) (?:vuelva|llegue|regrese|aparezca) '+w+'|(?:aqui |aca )?(?:hasta )?(?:que|a que) '+w+' (?:vuelva|llegue|regrese|aparezca))$','u').test(t))return a;
    }
  }
  return null;
}
