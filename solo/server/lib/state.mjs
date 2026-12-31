import { validateWages } from './wages.mjs';
import { validateNight } from './night.mjs';
import { validateSaid } from './intimate-voice.mjs';
import { validNotebook } from './notebook.mjs';
import { validateFight } from './fight.mjs';
import { validateLaw } from './crime.mjs';
import { validateBond, validateKeepsakes } from './romance.mjs';
import { validateHeart } from './heart.mjs';
import { validateFeelings } from './feelings.mjs';
import { validateSecretTies } from './secret-ties.mjs';
import { validateBill } from './receipts.mjs';
import { validateMementos } from './mementos.mjs';
import { validateKnownAs } from './known-as.mjs';
import { validateTabs } from './tabs.mjs';
import { validateAccounts } from './accounts.mjs';
import { validateRolls } from './table-rolls.mjs';
import { validateBanking } from './banking.mjs';
import { validateHoldings } from './holdings.mjs';
import { practiceBonus, validatePractice } from './practice.mjs';
import { validateEquipment } from './pack.mjs';
import { validateCustomInventory } from './inventory-corrections.mjs';
// Versioned save state for Kalvatar: Tales of the Isles.
// A save is two JSON documents: `state` (everything the player may see) and `secret` (server only: the dice seed
// and the hidden truths of save-local scenes). Nothing in either is ever written back to the Atlas.
import { createCharacter, normalizeNarrative, SKILLS, CHECKS, characterMaxHealth, skillBonus } from '../../character.mjs';
import { RULES_VERSION, ATTRIBUTES, DIFFICULTIES } from '../../rules.mjs';
import { validatePersonalPlaces } from './personal-places.mjs';
import { validSceneFlow } from './scene-flow.mjs';
import { validateDirector } from './world-director.mjs';
import { validateObjectives } from './objectives.mjs';
import { validateContacts } from './contacts.mjs';
import { validateSocialContinuity } from './social-continuity.mjs';
import { SERVICES } from './continuity.mjs';
import { validateDeals } from './deals.mjs';
import { validateDebts } from './debts.mjs';
import { validateTable } from './table-orders.mjs';

export const STATE_SCHEMA_VERSION = 1;

export const LIMITS = Object.freeze({
  bits: 1_000_000_000,
  inventory: 200,
  stack: 9999,
  npcs: 200,
  npcMemory: 40,
  memoryText: 240,
  companions: 3,
  quests: 100,
  questLog: 30,
  discovered: 600,
  events: 200,
  eventText: 240,
  recentTurns: 12,
  outcomes: 30,
  outcomeText: 460,
  summary: 4000,
  flags: 300,
  factionStanding: 10,
  relationship: 10,
  conditions: 12,
  elapsedMinutes: 60 * 24 * 365 * 50,
});

// Draft mechanics pending Nova (rules owner). Kept here so there is one place to change them.
export const DRAFT = Object.freeze({
  maxHealth: attributes => 10 + 2 * attributes.endurance,
  startingPurseBits: 60,
  conditions: ['bruised', 'exhausted', 'soaked', 'shaken', 'seasick', 'wounded'],
  recruitTrust: 2,
});

export const ID = /^[a-z0-9][a-z0-9:._-]{0,95}$/;
const isInt = (v, min, max) => Number.isInteger(v) && v >= min && v <= max;
const isText = (v, max) => typeof v === 'string' && v.length <= max;
const isBilingual = (v, max) => v && typeof v === 'object' && isText(v.en, max) && isText(v.es, max);
const fail = message => { throw new TypeError('Invalid state: ' + message); };

// Mundane personal possessions, not new canonical trade catalogue entries.
export function starterInventory(random = Math.random) {
  const item=(key,en,es,qty=1)=>({id:'gear:'+key,localId:'gear:'+key,name:{en,es},qty,source:'starting-gear',acquiredTurn:0});
  const choose=items=>items[Math.min(items.length-1,Math.floor(random()*items.length))];
  return [item('rations','Travel rations (one day)','Raciones de viaje (un día)',2),
    item('dagger','Plain dagger','Daga sencilla'),item('pack','Small travel pack','Bolsa de viaje pequeña'),
    item('clothes','Travel clothes','Ropa de viaje'),
    choose([item('boots','Worn boots','Botas gastadas'),item('sandals','Sturdy sandals','Sandalias resistentes')]),
    choose([item('spoon','Wooden spoon','Cuchara de madera'),item('ring','Plain iron ring','Anillo sencillo de hierro'),item('ribbon','Faded ribbon','Cinta desteñida'),item('comb','Wooden comb','Peine de madera'),item('button','Spare brass button','Botón de latón de repuesto')])];
}
export function newState({ characterInput, preferences, origin = {}, start, language, epoch, worldVersion, world }) {
  const character = createCharacter(characterInput);
  const homeland = origin.homeland ?? null, faith = origin.faith ?? null, people = origin.people ?? null;
  if (homeland !== null && !world.lore.homelands.some(h => h.id === homeland)) fail('unknown homeland');
  if (faith !== null && world.entry(faith)?.category !== 'gods') fail('unknown faith');
  if (people !== null && !world.lore.peoples.some(p => p.id === people && p.playable)) fail('unknown people');
  const max = characterMaxHealth(character);
  return {
    schemaVersion: STATE_SCHEMA_VERSION,
    worldVersion,
    rulesVersion: RULES_VERSION,
    language: language === 'es' ? 'es' : 'en',
    status: 'active',
    character: { ...character, origin: { people, homeland, faith } },
    preferences: normalizeNarrative(preferences),
    health: { current: max, max, conditions: [] },
    purse: { bits: DRAFT.startingPurseBits },
    inventory: starterInventory(),
    location: { placeId: start.placeId, siteId: start.siteId ?? null },
    start: { id: start.id, scenario: start.scenario ?? null },
    time: { epoch, elapsedMinutes: 0 },
    party: { companions: [] },
    npcs: {},
    factions: {},
    quests: {},
    discovered: [],
    events: [],
    flags: {},
    history: { turns: 0, recent: [], summary: '' },
    checkpoint: { turn: 0, reason: 'start', placeId: start.placeId },
  };
}

export const CHECKPOINT_REASONS = Object.freeze(['start', 'arrival', 'rest', 'quest']);

export function validateState(state, world) {
  if (!state || typeof state !== 'object') fail('not an object');
  if (state.schemaVersion !== STATE_SCHEMA_VERSION) fail('schema version');
  if (!['en', 'es'].includes(state.language)) fail('language');
  if (!['active', 'defeated', 'ended'].includes(state.status)) fail('status');
  normalizeNarrative(state.preferences); // legacy saves default to PG-13
  const derived = createCharacter(state.character); // re-validates every character field
  if (JSON.stringify(derived.trained) !== JSON.stringify(state.character.trained)) fail('training does not match profession and elected skills');
  if (!ATTRIBUTES.every(a => Number.isInteger(state.character.attributes[a]))) fail('attributes');
  const h = state.health;
  if (!isInt(h?.max, 1, 999) || !isInt(h.current, 0, h.max) || !Array.isArray(h.conditions) || h.conditions.length > LIMITS.conditions || !h.conditions.every(c => DRAFT.conditions.includes(c))) fail('health');
  if(state.character.advanced&&h.max!==characterMaxHealth(state.character))fail('advanced health maximum');
  if (!isInt(state.purse?.bits, 0, LIMITS.bits)) fail('purse');
  validateBanking(state,LIMITS);
  validateHoldings(state,world,LIMITS,fail);validatePractice(state,fail);
  if(state.daysTold!=null&&(!Array.isArray(state.daysTold)||state.daysTold.length>8||!state.daysTold.every(x=>typeof x==='string'&&/^[a-z]{2,12}$/.test(x))))fail('days told');
  if (state.workDay != null) {
    const w=state.workDay;
    if (!isInt(w.day,1,1+Math.ceil(LIMITS.elapsedMinutes/1440)) || !isInt(w.minutes,0,480) || !isInt(w.base,0,5) || !isInt(w.bonus,0,2)) fail('work day ledger');
  }
  if (state.lastWorkDay != null && !isInt(state.lastWorkDay, 1, 1 + Math.ceil(LIMITS.elapsedMinutes / 1440))) fail('last work day');
  if (!Array.isArray(state.inventory) || state.inventory.length > LIMITS.inventory) fail('inventory');
  for (const it of state.inventory) {
    if (!ID.test(it.id) || !isInt(it.qty, 1, LIMITS.stack) || !isBilingual(it.name, 200) || typeof it.source !== 'string') fail('inventory item');
    if (it.itemId && !world.item(it.itemId)) fail('unknown item ' + it.itemId);
  }
  validateCustomInventory(state,LIMITS);
  validateMementos(state,fail);
  validateHeart(state,fail);
  if(!validateEquipment(state,v=>typeof v==='string'&&ID.test(v)))fail('equipment');
  if(state.history?.sellOffer!=null){const q=state.history.sellOffer;if(typeof q!=='object'||!isInt(q.turn,0,1e9)||typeof q.item!=='string'||!ID.test(q.item))fail('sell offer');}
  if(state.outfit!=null&&(!state.outfit||typeof state.outfit!=='object'||(state.outfit.worn!=null&&!ID.test(state.outfit.worn))||!Array.isArray(state.outfit.wet)||state.outfit.wet.length>LIMITS.inventory||state.outfit.wet.some(id=>typeof id!=='string'||!ID.test(id))))fail('outfit');
  if (!world.isPlace(state.location?.placeId)) fail('location');
  if (state.location.siteId !== null && !world.siteOf(state.location.placeId, state.location.siteId)) fail('site');
  if (!isInt(state.time?.elapsedMinutes, 0, LIMITS.elapsedMinutes) || !isInt(state.time.epoch?.ordinal, 1, 365)) fail('time');
  // Optional on legacy saves. A room is a paid, save-local reservation, not Atlas geography.
  if(state.lodging!=null){
    const r=state.lodging;
    if(!world.isPlace(r.placeId)||(r.siteId!=null&&!world.siteOf(r.placeId,r.siteId))||
      !isInt(r.paidBits,1,LIMITS.bits)||!isInt(r.startAt,0,LIMITS.elapsedMinutes)||
      r.expiresAt!==r.startAt+1440*(r.nights||1)||r.startAt>state.time.elapsedMinutes||typeof r.inside!=='boolean'||
      (r.inside&&(state.location.placeId!==r.placeId||state.location.siteId!==r.siteId||state.time.elapsedMinutes>=r.expiresAt))||
      (r.guestId!=null&&(!ID.test(r.guestId)||!state.npcs[r.guestId]?.met||!state.npcs[r.guestId]?.saveLocal||!r.inside))||
      (r.secondGuestId!=null&&(!r.inside||!r.guestId||r.guestId===r.secondGuestId||!ID.test(r.secondGuestId)||!state.npcs[r.secondGuestId]?.met||!state.npcs[r.secondGuestId]?.saveLocal||state.npcs[r.secondGuestId]?.status!=='companion'||!state.party.companions.includes(r.secondGuestId)))||
      (r.invitedId!=null&&(!ID.test(r.invitedId)||!state.npcs[r.invitedId]?.met||!state.npcs[r.invitedId]?.saveLocal||r.inside))||
      (r.innId!=null&&(state.npcs[r.innId]?.shopKind!=='inn'||state.npcs[r.innId]?.placeId!==r.placeId||(state.npcs[r.innId]?.siteId??null)!==(r.siteId??null))))fail('lodging');
  }
  const npcs = Object.values(state.npcs || {});
  if (npcs.length > LIMITS.npcs) fail('npcs');
  for (const n of npcs) {
    if (!ID.test(n.id) || state.npcs[n.id] !== n || !isBilingual(n.name, 120) || typeof n.saveLocal !== 'boolean') fail('npc');
    if (!n.saveLocal && !world.entry(n.entry)) fail('canon npc without entry');
    if (!['present', 'away', 'companion', 'gone'].includes(n.status) || typeof n.met !== 'boolean') fail('npc status');
    if (!world.isPlace(n.placeId) || (n.siteId != null && !world.siteOf(n.placeId, n.siteId))) fail('npc place');
    for (const k of ['trust', 'respect', 'affection']) if (!isInt(n.relationship?.[k], -LIMITS.relationship, LIMITS.relationship)) fail('relationship');
    if (!Array.isArray(n.relationship.grievances) || n.relationship.grievances.length > 10) fail('grievances');
    if (!Array.isArray(n.memory) || n.memory.length > LIMITS.npcMemory || !n.memory.every(m => isInt(m.turn, 0, 1e7) && isText(m.text, LIMITS.memoryText))) fail('npc memory');
    if(n.routineStamp!=null&&(typeof n.routineStamp!=='string'||!/^\d{1,5}:(?:sentinel-docks|commons-harbor|sovereign-harbor|away)$/.test(n.routineStamp)))fail('npc routine phase');
    if(n.companionSeparated!=null&&typeof n.companionSeparated!=='boolean')fail('companion separation');
    // Optional, for people born in the story: the last turn they were in the scene, whether they still have no
    // name of their own, and the agreement they made with the player (settled terms, never a pending charge).
    if(n.shopKind!=null&&(!['clothing','inn','arms'].includes(n.shopKind)||!n.saveLocal||n.entry!=null))fail('shopkeeper');
    if(n.venueName!=null&&(!n.shopKind||!isBilingual(n.venueName,100)||!n.venueName.en||!n.venueName.es))fail('venue name');
    if(n.belongings!=null&&(!Array.isArray(n.belongings)||!n.belongings.length||n.belongings.length>12||n.belongings.some(b=>!b||!isBilingual(b.name,120)||!isInt(b.qty,1,9999)||!isInt(b.turn,0,1e7))))fail('npc belongings');
    if(n.seenTurn!=null&&!isInt(n.seenTurn,0,1e7))fail('npc last seen');
    if(n.unnamed!=null&&n.unnamed!==true)fail('npc unnamed');
    if(n.offDuty!=null&&(typeof n.offDuty!=='object'||!isInt(n.offDuty.until,0,LIMITS.elapsedMinutes+4320)||!isText(n.offDuty.placeId,120)||n.offDuty.stays!=null&&n.offDuty.stays!==true||n.offDuty.spot!=null&&!isText(n.offDuty.spot,240)||n.offDuty.appointment!=null&&n.offDuty.appointment!==true))fail('npc off duty');
    if(n.softCount!=null&&!isInt(n.softCount,1,3)||n.softTurn!=null&&!isInt(n.softTurn,0,1e7))fail('npc nudges');
    if(n.voiceTurn!=null&&!isInt(n.voiceTurn,0,1e9))fail('npc voice');
    if(n.service!=null&&(typeof n.service!=='object'||!Object.hasOwn(SERVICES,n.service.kind)||!isInt(n.service.since,0,1e7)||!isInt(n.service.bits,0,LIMITS.bits)||typeof n.service.paid!=='boolean'))fail('npc agreement');
    validateBond(n,fail);validateKeepsakes(n,fail);validateSaid(n,fail);validateNight(n,fail);validateFeelings(n,fail);validateKnownAs(n,fail);
    if(n.lastExchange!=null&&(!isText(n.lastExchange.player,180)||!isText(n.lastExchange.reply,280)))fail('npc exchange');
  }
  validateDeals(state,world,LIMITS,fail);
  validateBill(state,LIMITS,world,fail);
  validateRolls(state,fail);
  // Left by the first version of the table games, which counted bets. Nothing reads it.
  delete state.gaming;
  validateDebts(state,LIMITS,fail);validateTabs(state,LIMITS,fail);validateAccounts(state,LIMITS,fail);
  validateFight(state,fail);
  if(state.history?.intimate!=null){const h=state.history.intimate;if(typeof h!=='object'||!Object.hasOwn(state.npcs,h.npc)||(h.participants!==undefined&&(!Array.isArray(h.participants)||h.participants.length!==2||new Set(h.participants).size!==2||!h.participants.includes(h.npc)||h.participants.some(id=>!Object.hasOwn(state.npcs,id))))||!isInt(h.turn,0,1e7)||!world.isPlace(h.placeId)||h.siteId!=null&&typeof h.siteId!=='string')fail('intimate scene');}
  validateLaw(state,world,LIMITS,fail);
  validateTable(state,world,LIMITS,fail);
  validateContacts(state,world);
  validateSecretTies(state,fail);
  validateSocialContinuity(state);
  validateObjectives(state);
  validateDirector(state,world);
  validatePersonalPlaces(state,world);
  const companions = state.party?.companions;
  if (!Array.isArray(companions) || companions.length > LIMITS.companions || !companions.every(id => state.npcs[id]?.status === 'companion')) fail('party');
  for (const [id, f] of Object.entries(state.factions || {})) if (!world.factions.has(id) || !isInt(f.standing, -LIMITS.factionStanding, LIMITS.factionStanding)) fail('faction');
  const quests = Object.values(state.quests || {});
  if (quests.length > LIMITS.quests) fail('quests');
  for (const q of quests) if (!ID.test(q.id) || !['offered', 'active', 'completed', 'failed'].includes(q.status) || typeof q.rewarded !== 'boolean' || !Array.isArray(q.log) || q.log.length > LIMITS.questLog) fail('quest');
  if (!Array.isArray(state.discovered) || state.discovered.length > LIMITS.discovered) fail('discovered');
  for (const d of state.discovered) if (!['atlas', 'rumor', 'local'].includes(d.kind) || typeof d.ref !== 'string' || (d.kind !== 'local' && !refExists(world, d.ref))) fail('discovered ref');
  if (!Array.isArray(state.events) || state.events.length > LIMITS.events || !state.events.every(e => e.saveLocal === true && isText(e.text, LIMITS.eventText))) fail('events');
  if (Object.keys(state.flags || {}).length > LIMITS.flags) fail('flags');
  const hist = state.history;
  if (!isInt(hist?.turns, 0, 1e7) || !Array.isArray(hist.recent) || hist.recent.length > LIMITS.recentTurns || !isText(hist.summary, LIMITS.summary)) fail('history');
  if(!validSceneFlow(hist.sceneFlow,hist.turns))fail('scene flow');
  if(hist.requestStall!=null){
    const r=hist.requestStall;
    if(!r||typeof r.signature!=='string'||!/^([0-9a-f]{8}):[0-9]{1,3}$/.test(r.signature)||!isInt(r.count,1,9)||(r.scope!=null&&!isText(r.scope,512))||!world.isPlace(r.placeId)||(r.siteId!=null&&!world.siteOf(r.placeId,r.siteId))||r.idle!=null&&!(Number.isInteger(r.idle)&&r.idle>=0&&r.idle<=2)||r.ask!=null&&(!isText(r.ask.act,10)||!Array.isArray(r.ask.about)||r.ask.about.length>6||r.ask.about.some(w=>!isText(w,40))))fail('request stall');
  }
  if(hist.bookmarks!=null&&(!Array.isArray(hist.bookmarks)||hist.bookmarks.length>200||new Set(hist.bookmarks).size!==hist.bookmarks.length||hist.bookmarks.some(n=>!isInt(n,1,hist.turns))))fail('journal bookmarks');
  validateWages(state,fail);
  if(!validNotebook(hist.notebook,hist.turns))fail('notebook');
  if(hist.castOffer!=null){
    const q=hist.castOffer;
    if(!q||!isInt(q.turn,1,hist.turns)||!world.isPlace(q.placeId)||(q.siteId!=null&&!world.siteOf(q.placeId,q.siteId))||!isText(q.name,120)||!q.name.trim()||!isText(q.note,500)||!q.note.trim()||!isText(q.candidateId,96)||!ID.test(q.candidateId))fail('scene cast offer');
  }
  if(hist.krystaBrokerQuote!=null){
    const q=hist.krystaBrokerQuote;
    if(!isInt(q.turn,1,hist.turns)||!/^custom:item:[0-9]+$/u.test(q.itemId)||!isInt(q.appraisalTurn,1,q.turn)||!isInt(q.paperTurn,q.appraisalTurn,q.turn)||!isInt(q.gross,1,LIMITS.bits)||q.tax!==Math.ceil(q.gross/10)||q.net!==q.gross-q.tax||q.net<=0)fail('Krysta broker quote');
  }
  if(hist.purchaseOffer!=null){
    const q=hist.purchaseOffer;
    if(q.for!=null&&(!Array.isArray(q.for.ids)||q.for.ids.length<1||q.for.ids.length>8||q.for.ids.some(id=>!state.npcs[id])||typeof q.for.mine!=='boolean'))fail('market quote for');
    if(q.explicitOnly!=null&&q.explicitOnly!==true||!isInt(q.turn,1,hist.turns)||!world.isPlace(q.placeId)||(q.siteId!=null&&!world.siteOf(q.placeId,q.siteId))||!Array.isArray(q.items)||q.items.length<1||q.items.length>8||q.items.some(i=>!i||!world.item(i.id)||(i.good!=null&&!world.good(i.good))||!isInt(i.qty,1,20)||!isInt(i.price,1,LIMITS.bits))||(q.discount!=null&&!isInt(q.discount,0,Array.isArray(q.items)?q.items.reduce((n,i)=>n+i.qty*i.price,0)-1:0))||(q.tip!=null&&(!isInt(q.tip.bits,1,LIMITS.bits)||typeof q.tip.npc!=='string'||state.npcs[q.tip.npc]?.shopKind!=='clothing'||q.tip.npc!==hist.clothingShop)))fail('market quote');
  }
  if (hist.replies != null && (!Array.isArray(hist.replies) || hist.replies.length > 4 || hist.replies.some(r => typeof r !== 'string' || !r || r.length > 600))) fail('replies');
  if (hist.lastExchange != null) {
    const x = hist.lastExchange;
    if (!world.isPlace(x.placeId) || (x.siteId != null && !world.siteOf(x.placeId, x.siteId)) ||
      !isText(x.player, 220) || !isText(x.reply, 360)) fail('history exchange');
  }
  if(hist.clothingShop!=null&&state.npcs[hist.clothingShop]?.shopKind!=='clothing')fail('clothing shop');
  if(hist.armory!=null&&(state.npcs[hist.armory]?.shopKind!=='arms'||hist.clothingShop!=null||hist.publicInn!=null))fail('armory');
  if(hist.storyPlace!=null){const q=hist.storyPlace;if(typeof q!=='object'||!isInt(q.turn,1,hist.turns)||!world.isPlace(q.placeId)||q.siteId!=null&&!world.siteOf(q.placeId,q.siteId)||!isBilingual(q.name,100)||!q.name.en||!q.name.es||q.npc!=null&&!state.npcs[q.npc]||q.host!=null&&!state.npcs[q.host]||q.folk!=null&&(!Array.isArray(q.folk)||q.folk.length>4||q.folk.some(id=>!state.npcs[id])))fail('story place');}
  if(hist.publicInn!=null&&(state.npcs[hist.publicInn]?.shopKind!=='inn'||hist.clothingShop!=null))fail('public inn');
  if (hist.focus != null && (typeof hist.focus !== 'string' || !ID.test(hist.focus))) fail('history focus');
  if (hist.sceneApart != null && (!Array.isArray(hist.sceneApart) || hist.sceneApart.length > LIMITS.npcs ||
    new Set(hist.sceneApart).size !== hist.sceneApart.length || hist.sceneApart.some(id=>typeof id!=='string'||!ID.test(id)||!state.npcs[id]))) fail('history scene separation');
  if(hist.outcomes!=null&&(!Array.isArray(hist.outcomes)||hist.outcomes.length>LIMITS.outcomes||hist.outcomes.some((f,i)=>
    !f||!isInt(f.turn,1,hist.turns)||(i>0&&f.turn<=hist.outcomes[i-1].turn)||!world.isPlace(f.placeId)||
    (f.siteId!=null&&!world.siteOf(f.placeId,f.siteId))||!isBilingual(f.text,LIMITS.outcomeText)||!f.text.en.trim()||!f.text.es.trim())))fail('confirmed outcomes');
  // The last turn whose confirmed narration is already reflected in this state (absent on older saves).
  if (hist.continuity != null && !isInt(hist.continuity, 0, hist.turns)) fail('history continuity');
  if (hist.held != null && (typeof hist.held !== 'object' || !isInt(hist.held.turn, 1, hist.turns) || !isInt(hist.held.count, 1, 99) || !['addressee', 'absent', 'name', 'bookkeeping', 'attribution'].includes(hist.held.reason) || (hist.held.npc != null && !ID.test(hist.held.npc)))) fail('held reply');
  if (hist.restores != null && !isInt(hist.restores, 0, 1e7)) fail('history restores');
  // Optional, backward-compatible server-staged check. No die is stored or exposed.
  if(state.pendingCheck!=null){
    const p=state.pendingCheck,c=p.check,a=p.action;
    if(state.status!=='active'||!isInt(p.baseVersion,1,1e9)||!isText(p.requestId,64)||!isText(p.requestHash,64)||!(/^[a-f0-9]{64}$/).test(p.requestHash)||
      typeof p.diagnostics!=='boolean'||!(a&&(a.type==='free'&&isText(a.text,500)&&a.text.trim()||a.type==='choice'&&isText(a.choiceId,120)))||
      !(p.selected===null||isText(p.selected,120))||!c||!Object.hasOwn(CHECKS,c.skill)||!DIFFICULTIES.includes(c.dc)||!['normal','advantage','disadvantage'].includes(c.mode)||
      !['harm','time','trust','opportunity','none'].includes(c.stakes)||!isText(c.reason,160)||!isInt(p.modifier,state.character.advanced?-5:-1,state.character.advanced?18:7)||p.modifier!==skillBonus(state.character,c.skill,practiceBonus(state,c.skill)).modifier)fail('pending check');
  }
  const cp = state.checkpoint;
  if (cp != null && (!isInt(cp.turn, 0, hist.turns) || !CHECKPOINT_REASONS.includes(cp.reason) || !world.isPlace(cp.placeId))) fail('checkpoint');
  return state;
}

export function refExists(world, ref) {
  if (/^rumors\.json#rumor-\d+$/.test(ref)) return world.lore.rumors.some(r => r.ref === ref);
  const m = String(ref).match(/^([a-z0-9-]+)#\/(summary|facts\/(\d+)|sections\/(\d+))$/);
  if (!m) return false;
  const e = world.entry(m[1]);
  if (!e) return false;
  if (m[2] === 'summary') return true;
  if (m[3] != null) return Boolean(e.facts[+m[3]]);
  return e.sections.some(s => s.ref === ref);
}

// Upgrades older saves to the current schema. Each step is pure and tested; v1 is the first schema.
const MIGRATIONS = Object.freeze({});
export function migrateState(state) {
  let s = state;
  while (s.schemaVersion < STATE_SCHEMA_VERSION) {
    const step = MIGRATIONS[s.schemaVersion];
    if (!step) throw new TypeError(`No migration from schema ${s.schemaVersion}`);
    s = step(s);
  }
  if (s.schemaVersion > STATE_SCHEMA_VERSION) throw new TypeError('Save is newer than this server');
  return s;
}

export function newSecret(seed) {
  return { schemaVersion: STATE_SCHEMA_VERSION, seed, scene: {} };
}





// A sheet correction changes capacity, not the proportion of injury. No healing and no lost conditions.
export function rebaseProfileHealth(state){const max=characterMaxHealth(state.character),old=state.health;if(old.max!==max)state.health={...old,max,current:old.current===0?0:Math.max(1,Math.min(max,Math.floor(old.current*max/old.max)))};return state}
