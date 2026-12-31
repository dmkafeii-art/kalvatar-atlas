import { addNote, takeNotes, dictatedNote, notesFor, oldRecaps, trimMemories, rememberPersonalPromises, personalPromise } from './notebook.mjs';
import { npcNameCandidates, reservedNpcNames, conflictingIntroduction, canonIdentity, NAME_ROLES, foldNpcName } from './npc-names.mjs';
import { keepReply, circlesBack, goesOnward, isQuestion, takeAside, withAside, SERVICES, agreementIntent, paymentIntent, groupPaymentIntent, coinAmounts, exactCoins, hiredName, isAcceptance, introducedPeople, withoutOthers, quoteNames, calledName, actsInProse, cleanReply, wrongVoice, staysOn, isImprovised, isContactName, knownAs, registerPerson, recordAgreement, returnToScene, settleSeen, reconcileHistory, sceneRanges, leavesInProse, endAgreement } from './continuity.mjs';
import { wantedGarment, onlyDescribes, pickGarment, garmentPrices, isOutfitKey, spokenPrice } from './goods.mjs';
import { conflicts, settleTruth } from './truth.mjs';
import { plainTruth, readCorrection, withoutFalseClaims } from './gate.mjs';
import { exchangeAsked, exchangeRepair, exchangePurse, exchangeText, readExchange } from './coin-change.mjs';
import { practiceBonus } from './practice.mjs';
import { downtimeChoice, readDowntime, planDowntime, applyDowntime, downtimeText, downtimeView, drawDays } from './downtime.mjs';
import { runShareOuts, investmentContext } from './working-account.mjs';
import { runHoldings, holdingsContext, holdingsView, kindOf } from './holdings.mjs';
import { christening, followCabins, sail, sailings, voyageText, RIGS } from './ship.mjs';
import { asksMaster, cargoLine, masterOrder, npcKey, plans, PLANS, outlook, runMasters, seafarers } from './ship-master.mjs';
import { bankAccess, coinsForBits, coinMoney, bankChoice, bankView, applyBanking, reconcilePurseCoins, settlePurseCoins } from './banking.mjs';
import { parseMealOrder } from './meal-orders.mjs';
import { MEALS, MEAL_NAMES, MEAL_HOURS, HIRE_NAMES, DAY, MAX_DAYS, DEAL_TURNS, SETTLED_TURNS, readDeal, authorizesWages, onlyBusiness, dealDays, dealMeals, dealServings, dealRates, boardText, extrasText, billKey, priceDeal, dealTotal, bargain, temperOf, pastTips, activeServices, nightsLeft, settleDeal, termsText, daysText, mealText, claimsPayment, withoutDunning, isHiredPerson, hireKindOf, namesIn } from './deals.mjs';
import { nextGrowth, shareDays, personalDetail, socialBeat, npcPairBeat, recordSocialTurn, socialContext, bondMood, tieMood } from './social-continuity.mjs';
import { repeatedRequest, updateRequestStall } from './request-stall.mjs';
import { krystaAppraisalLore, appraisalText, appraisalMoney, currentKrystaEstimate } from './krysta-appraisal.mjs';
import { readDeferred, addDebt, payDebts } from './debts.mjs';
import { receivers, forMe, share, handsOver } from './gifts.mjs';
import { isHouse, kinTold, familyQuoteOwners, nameHouseholdMember } from './household.mjs';
import { rentIntent, rentFigures, rentTotal, rentName, rentMeant } from './rent.mjs';
import { namedAgain, storyTrip, pendingTrip, leavesTrip, comesAlong, waitsFor, onlyUs, sameRole } from './trips.mjs';
import { claimedTies, claimedHome, HISTORY } from './claims.mjs';
import { wantOf } from './wants.mjs';
import { readTreat } from './treats.mjs';
import { meets, standaloneMeeting } from './meeting.mjs';
import { statedFacts } from './stated.mjs';
import { daysLeft, logMove, paidAhead, readWagePaid, readWagePay, readWork, setWage } from './accounts.mjs';
import { keeperBalance, paidHere, payFromTab, readDeposit, readTabNote, setTab, tabText, tabWith } from './tabs.mjs';
import { knownAsNote, mendPronouns, readKnownAs, recallKnownAs } from './known-as.mjs';
import { isRefusal } from './continuity.mjs';
import { keepMemento, paperWords, readMemento, writePaper } from './mementos.mjs';
import { spokenVisit, withoutMachineTalk, goesTogether } from './visits.mjs';
import { atTheTill, thingIn } from './till.mjs';
import { toldPayment, toldPrice, mealName, claimsRoom, goesToRoom, strangerCalled, strangerTold, strangerWord, ROOM, FOOD } from './told.mjs';
import { headedTo, agreesToGo, proposedPlace, turnedVoice, openingVoice, openedBy, sameVoice, saidBy, statesAct, PLACE_WORD } from './bound.mjs';
import { spokenExit, goesUp, speaksOfRoom, speaksOfLeaving, headsOut, mendPlaces, byMyself } from './exits.mjs';
import { readClockCorrection, rewindClock } from './clock-correction.mjs';
import { BILL, readBill, answersBill, paysNow, priceIsClear, mayBill, everyday, oneOff, atTheTable, billRule, keepGoods } from './receipts.mjs';
import { rollReason, rollTable, rollNote } from './table-rolls.mjs';
import { bearing, BEARING_RULE, effortless } from './bearing.mjs';
import { STRENGTHS, weaponKind, inFight, makeFoe, canFight, fightActions, improvised, applyFight, readAttack, strengthOf, readMove, fightRule, fightContext } from './fight.mjs';
import { CRIMES, commit, addName, nameHere, lawStop, lawActions, applyLaw, lawTick, stopText, readTheft, theftAction, readLaw, readsOffence, lawRule, lawContext, lawView } from './crime.mjs';
import { gameAction, gameChoices, readGame } from './table-games.mjs';
import { worksForThem, claimsPay, WAGE, wageIntent, wageFigures, wageOutcome, wageRule, mayWage, saidByGm, paidToday, noteWage } from './wages.mjs';
import { bedtime, sleepMinutes } from './bedtime.mjs';
import { takesTime, spentMinutes, minutesBeforeTalk } from './scene-time.mjs';
import { farewellSearch, farewellGroup, leavesBehind, callsBack, partsInProse, sendAway, bringBack, castOf, absentVoice, withoutAbsent } from './presence.mjs';
import { isOff, sentHome, sendHome, backOnDuty, eveningMeeting } from './off-duty.mjs';
import { mealDebits, mealCorrection, dropMeal, disputedDebit, tableTurn, tableNames, tableTotal } from './table-orders.mjs';
import { brokerActions, applyBrokerStep, isBrokerChoice, KRYSTA_BROKER_ID } from './krysta-broker.mjs';
import { SLOTS, equippedOf, setEquipped, slotOf, isOutfit, healingOf, healingEffects, categoryOf, resale, readPack, isPackChoice, PACK_KINDS } from './pack.mjs';
import { applyInventoryCorrection, customInventoryContext, correctionRequest, draftInstructions, editableItem, examinationActions, recordExamination, appraisableKrysta } from './inventory-corrections.mjs';
// The validated game engine. It owns every authoritative change: dice, money, items, health, place, quests,
// party and standing. The narrator only (1) picks one of the actions the engine offers or asks for a check
// within fixed bounds, and (2) narrates a result the engine has already decided, with a few small, bounded
// "soft" proposals (an NPC's memory, a nudge of trust, a lore reference it was shown). Anything else it
// proposes is dropped and recorded.
import { advanceDirector, expireDirector, resolveDirector, directorActions, directorView, matchDirectorAction, directorChanges } from './world-director.mjs';
import { syncLiving, livingScene, livingActions, sceneLoreIds, npcIdentity, NPC_ART, playerSocialContext, firstImpression, withVisibleNpc, isScheduledRosterNpc } from './living-world.mjs';
import { hasLocalRoutine, holdRoutinePhase, directRoutineWait } from './npc-routines.mjs';
import { DIFFICULTIES, checkProbability } from '../../rules.mjs';
import { sheetRecall, SKILLS, skillBonus, skillCheck, effectiveAttributes, effectiveTraining, proficiencyBonus, normalizeNarrative, privacyInterlude } from '../../character.mjs';
import { doing, walkOf, groupOf, toldPlace, oneOf, looksFor, spokenAfter, awaitedRole, awaitedRule, dropWrongHour, FOUND } from './compound.mjs';
import { relationshipSetting } from './scene-boundaries.mjs';
import { learnAges, PRIVATE_MINUTES, romanceLocked, romancePossible, isYoung, youngHere, NEAR_YOUNG, bondOf, setBond, recordPrivate, bondContext, romanceRule, suggestive, boldNow, boldWith, modest, unwillingWords, isCouple, speaksOfMarriage, wedAction, asksToWed, setIntimate, fadeAction, asksToFade, addKeepsake, movesOn, speaksOfCloseness } from './romance.mjs';
import { signalOf, signalRule } from './signals.mjs';
import { rememberNight, nightRule, metAfter, speaksOfNight } from './night.mjs';
import { asksToResume, noteInvite, stillAsking, RESUME_RULE, lineHolds, refusesCloseness, rememberSaid } from './intimate-voice.mjs';
import { noteOf, restoreTies, tieRule, settleTie, tiesView } from './secret-ties.mjs';
import { natureOf, ownMove, heartOf, firstStep, noteStep, awayWord, saysNotNow, quietNow } from './heart.mjs';
import { eligible, intimateWith as momentWith, momentStep, momentIds, groupEligible, groupInvitation, groupMomentAction, groupSceneRule } from './closeness.mjs';
import { hearLine, settleFeelings, takeSpace } from './feelings.mjs';
import { voiceDirection } from './dialogue-voice.mjs';
import { personalInitiative, noteOpportunity } from './personal-initiative.mjs';
import { preferenceRecall } from './npc-preferences.mjs';
import { wishOpportunity } from './npc-wishes.mjs';
import { personalDirection, dialogueDirection } from './narrative-director.mjs';
import { sceneKey, sceneFlowFor, sceneReplies, recordSceneFlow, unqualifiedForward, ONWARD_DIRECTION, sceneProgressDirection, walkingContinuation, inTransit, scenePulseDue, SCENE_PULSE } from './scene-flow.mjs';
import { DRAFT, LIMITS, ID, newState, validateState, migrateState, refExists , rebaseProfileHealth } from './state.mjs';
import { clockAt, MINUTES_PER_DAY } from './calendar.mjs';
import { PASSENGER_MODES } from './world.mjs';
import { validateInterpretation, validateNarration } from './narrator/contract.mjs';
import { amountsIn, reviewNarration, withoutStaleRoom } from './narrator/review.mjs';
import { splitPlayerInput, requestedNpcSpeaker } from './narrator/prompt.mjs';
import { editPersonalPlace, activePersonalPlace, privateInterior, placeSites, clearPrivateGuest, restorePersonalPlaces, directPersonalPlace } from './personal-places.mjs';
import { investigationTrail, krystaInquiry, activeKrystaInquiry, krystaLead, krystaAppraiserAction, meetKrystaAppraiser, KRYSTA_APPRAISER_ID } from './investigation.mjs';
import { activeObjective, objectiveCommand, applyObjectiveCommand, autoObjective, objectiveLead, objectiveEngaged, objectiveContext, recordObjective, restIdleObjective, objectiveMet } from './objectives.mjs';
import { contactsHere, advanceContact, contactContext, contactPortrayal, restoreContacts, directContactSearch, restoreContactHere } from './contacts.mjs';

export const MODES = Object.freeze(['normal', 'advantage', 'disadvantage']);
export const STAKES = Object.freeze(['harm', 'time', 'trust', 'opportunity', 'none']);
const TRUSTED_EFFECTS = new Set(['time', 'credit_back', 'downtime', 'wage', 'earned', 'bits', 'winnings', 'item_add', 'item_remove', 'move', 'health', 'condition_add', 'condition_remove', 'quest', 'reward', 'relationship', 'npc_memory', 'meet', 'recruit', 'dismiss', 'flag', 'discover', 'event', 'faction', 'equip', 'sale', 'npc_item']);
const SCENARIO_EFFECTS = new Set(['time', 'item_add', 'item_remove', 'health', 'condition_add', 'condition_remove', 'quest', 'reward', 'relationship', 'npc_memory', 'meet', 'flag', 'event', 'faction']);
export const SOFT_EFFECTS = Object.freeze(['npc_memory', 'relationship', 'discover', 'event', 'time', 'harm', 'room_guest', 'companion_join', 'npc_tie']);
const SOFT_LIMITS = Object.freeze({ relationship: 2, npc_memory: 3, discover: 4, event: 1, time: 1, harm: 1, maxMinutes: 60, maxHarm: 2 });
const LOCAL_MOVE_MINUTES = 15; // draft: crossing between two districts of a city
const NEAR_MINUTES = 5; // a door in this same district
// Kafeii, 25 December 2026: a couple of lines must not eat the day. A spoken line is a minute; a day holds hundreds.
const TALK_MINUTES = 1, ACT_MINUTES = 2, TRY_MINUTES = 5, DRIFT_MINUTES = 15;
const GRAVEDAY = 6; // cycle index of Graveday: "never set sail on a Graveday" (calendar.json, cycle#/facts/3)
// Clear information-seeking is never a transaction. Bilingual, conservative: explicit choice clicks
// remain authoritative and ordinary ambiguous free text still goes through the interpreter.
const folded = v => String(v || '').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().trim();

// Only explicit addresses to known, present NPCs may switch the interlocutor locally.
// Mere mentions, group addresses and ambiguous aliases are left to interpretation.
const GREETING_WORDS = /^(?:hello|hi|hey|good morning|good afternoon|good evening|hola|buenas|buenos dias|buenas tardes|buenas noches)[,\s]+/u;
const ADDRESS_WORDS = /^(?:i (?:ask|tell|say to|speak to|talk to|address|turn to)|le (?:pregunto|digo|hablo) a|pregunto a|digo a|hablo con|me dirijo a|me giro hacia|me vuelvo hacia)[,\s]+/u;
export function resolveNamedAddress(text, people, lang='en') {
  const plain=folded(text).replace(/^[\s*"'“«¡¿]+/u,'');
  const greet=plain.match(GREETING_WORDS), directed=plain.match(ADDRESS_WORDS);
  const rest=plain.slice((greet||directed)?.[0].length||0);
  const hits=[];
  for(const npc of people||[]){
    if(!npc.met&&npc.status!=='companion')continue;
    const names=typeof npc.name==='object'?Object.values(npc.name):[npc.name];
    const aliases=new Set(names.flatMap(n=>{const full=folded(n),first=full.split(/\s+/u)[0];return [full,...(first.length>=3?[first]:[])];}).filter(Boolean));
    for(const alias of aliases){
      if(!rest.startsWith(alias))continue;
      const tail=rest.slice(alias.length);
      if(tail&&!/^[\s.,!?;:*"'”»¿¡]/u.test(tail))continue;
      if(!greet&&!directed&&tail&&!/^\s*[,!:?¿¡]/u.test(tail))continue;
      if(/^\s*,?\s*(?:and|y|e)\s+/u.test(tail))continue;
      hits.push({npc,alias,tail});
    }
  }
  hits.sort((a,b)=>b.alias.length-a.alias.length);
  if(!hits.length||hits.some(h=>h.alias.length===hits[0].alias.length&&h.npc.id!==hits[0].npc.id))return null;
  const {npc,tail}=hits[0];
  return {id:npc.id,name:typeof npc.name==='object'?(npc.name[lang]||npc.name.en):npc.name,greeting:Boolean(greet&&/^[\s.,!?;:*"'”»¿¡]*$/u.test(tail))};
}
// Moving about inside the same room is staging, not travel: "I go back to our table", "vuelvo a la barra".
const SEATS='(?:table|seat|chair|stool|bar|counter|corner|window|hearth|fire|fireplace|mesa|mesita|silla|asiento|taburete|barra|mostrador|rincon|ventana|chimenea|fuego)';
const STAGE_VERB='(?:return|go|go back|head back|walk|walk back|walk over|come back|sit back down|sit down|sit|regreso|regresar|vuelvo|volver|voy|ir|camino|me acerco|me siento|me vuelvo a sentar|me vuelvo)';
const STAGE_SPOT='(?:(?:to|at|by|al|a|en|hasta|junto a|cerca de) (?:(?:the|my|our|his|her|their|la|el|mi|nuestra|nuestro|su) )?'+SEATS+')';
const STAGING=new RegExp('^(?:(?:i|we|yo) )?'+STAGE_VERB+'(?: (?:again|otra vez|de nuevo|nuevamente))? '+STAGE_SPOT+'(?: (?:again|otra vez|de nuevo|nuevamente))?(?: (?:with|beside|next to|con|junto a|al lado de) [\\p{L}\x27 ]{1,50})?$','u');
const REJOIN=new RegExp('^(?:(?:i|we|yo) )?(?:rejoin|'+STAGE_VERB+'(?: (?:again|otra vez|de nuevo|nuevamente))?(?: '+STAGE_SPOT+')?(?: (?:again|otra vez|de nuevo|nuevamente))? (?:to|with|beside|next to|con|donde|junto a|al lado de)) (.+)$','u');
export const isStaging=clause=>STAGING.test(folded(clause));
// Who the player goes back to inside the scene ("I say goodbye to Ann and return to the table with Bo"):
// from there on they are talking to that person. Quoted speech and questions never count.
export function resolveRejoined(text,people,lang='en'){
  const acts=folded(text).replace(/"[^"]*"|“[^”]*”|«[^»]*»/gu,' ; ').split(/[*;.,\n]+|\s+(?:and then|and|then|y luego|y|luego|despues)\s+/u).map(c=>c.trim().replace(/!+$/u,'')).filter(Boolean);
  for(const act of acts.reverse()){
    const m=/[?¿]/u.test(act)?null:act.match(REJOIN);if(!m)continue;
    const hits=(people||[]).filter(n=>(n.met||n.status==='companion')&&Object.values(n.name).some(v=>{const full=folded(v);return m[1]===full||m[1]===full.split(/\s+/u)[0];}));
    return hits.length===1?{id:hits[0].id,name:hits[0].name[lang]||hits[0].name.en,greeting:false}:null;
  }
  return null;
}
// Clear requests to visit a named, already known person. Do not route questions or mere mentions.
export function resolveNamedVisit(text,people,lang='en',quests=[]){
  const plain=folded(text).replace(/^[\s*]+|[\s.!*]+$/gu,'');
  const m=plain.match(/^(?:(?:i (?:want|would like) to|i|quiero|quisiera|voy a)\s+)?(?:go back to|head back to|return to|walk back to|go (?:to see|see|to)|visit|regres(?:o|ar|a) (?:con|a ver a|donde|a donde esta|a)|vuelvo (?:con|a ver a|donde|a)|volver (?:con|a ver a|donde|a)|voy (?:con|a ver a|donde)|ir (?:con|a ver a|donde)|visito|visitar)\s+(.+)$/u);
  const delivery=!m?plain.match(/^(?:(?:i (?:want|would like) to|i|quiero|quisiera|voy a)\s+)?(?:(?:return|give|hand|bring|deliver|take)\s+(.+?)\s+(?:back\s+)?to|(?:le\s+|se\s+l[ao]s?\s+)?(?:devuelvo|devolver(?:le|sel[ao]s?)?|entrego|entregar(?:le|sel[ao]s?)?|llevo|llevar(?:le|sel[ao]s?)?|doy|dar(?:le|sel[ao]s?)?)\s+(.+?)\s+a)\s+(.+)$/u):null;
  if(!m&&!delivery)return null;
  const target=(m?m[1]:delivery[3]).trim();
  const hits=(people||[]).filter(n=>{
    if(!n.met&&n.status!=='companion')return false;
    const names=typeof n.name==='object'?Object.values(n.name):[n.name];
    return names.some(name=>{const full=folded(name),first=full.split(/\s+/u)[0];return target===full||(first.length>=3&&target===first);});
  });
  if(hits.length!==1)return null;
  const n=hits[0];
  if(delivery){
    const noun=delivery[1]||delivery[2];
    if(/\b(?:another|different|other|otra|otro|distinta|distinto)\b/u.test(noun))return null;
    const words=new Set(noun.match(/[\p{L}\p{N}]{4,}/gu)||[]);
    const candidates=quests.filter(q=>q.status==='active'&&q.next?.npc===n.id&&q.next.requiredItem&&folded(q.next.requiredItem).match(/[\p{L}\p{N}]{4,}/gu)?.some(w=>words.has(w)&&!folded(n.name?.[lang]||n.name?.en||n.name).split(/\s+/u).includes(w)));
    if(candidates.length!==1)return null;
    return {id:n.id,name:typeof n.name==='object'?(n.name[lang]||n.name.en):n.name,handover:candidates[0].next.id};
  }
  return {id:n.id,name:typeof n.name==='object'?(n.name[lang]||n.name.en):n.name};
}
function conversationExcerpt(value,max){
  const text=String(value||'');
  if(text.length<=max)return text;
  const start=Math.floor((max-3)*.42);
  return text.slice(0,start)+' … '+text.slice(-(max-3-start));
}

const memoryKey = text => String(text||'').trim().toLowerCase().replace(/\s+/gu,' ');
const MEMORY_STOP = new Set('that this there where when with from have had your you they them their want would could should does did what about tell talk remember player character the and not was were are for por para con que como cuando donde entonces este esta estos estas sus tus mis los las del una uno unos unas sobre quiero puedes podria deberia recuerdas recordar hablo habla dijo tiene tenia jugador personaje'.split(' '));
const memoryWords = text => new Set((folded(text).match(/[\p{L}\p{N}]{3,}/gu)||[]).filter(w=>!MEMORY_STOP.has(w)));
// The words of an action's label are the same turn after turn. Bounded, read only.
const labelWordCache = new Map();
const labelWords = text => { let w=labelWordCache.get(text);if(!w){if(labelWordCache.size>=2000)labelWordCache.clear();labelWordCache.set(text,w=memoryWords(text))}return w; };
// Prioritize fresh knowledge and older memories matching the actual in-character words.
// Memory is still private to the NPC who originally learned it; no new world facts are inferred.
export function recallNpcMemory(memories, inCharacter='', preferences=null) {
  const unique=[],seen=new Set();
  for(const m of [...(memories||[])].reverse()){
    const k=memoryKey(m.text);if(!k||seen.has(k))continue;seen.add(k);unique.push(m.text);
  }
  const taste=preferenceRecall(preferences,inCharacter);
  if(!unique.length)return taste?[taste]:[];
  const query=memoryWords(inCharacter);
  const relevant=unique.slice(1).map((text,i)=>({text,i,score:[...memoryWords(text)].filter(w=>query.has(w)).length}))
    .filter(m=>m.score>0).sort((a,b)=>b.score-a.score||a.i-b.i).slice(0,2).map(m=>m.text);
  return [...new Set([unique[0],...(taste?[taste]:[]),...relevant,...unique])].slice(0,4);
}
// The GM's ledger is separate from model-written recaps and private NPC memories.
export function recallOutcomes(outcomes, inCharacter='', lang='en', placeId=null, siteId=null){
  const newest=[...(outcomes||[])].reverse(), query=memoryWords(inCharacter);
  if(!newest.length)return [];
  const relevant=newest.slice(1).map((f,i)=>({f,i,score:[...memoryWords(textOf(f.text,lang))].filter(w=>query.has(w)).length*4
    +(f.placeId===placeId?1:0)+(siteId&&f.siteId===siteId&&f.placeId===placeId?1:0)}))
    .filter(x=>x.score>=4).sort((a,b)=>b.score-a.score||a.i-b.i).slice(0,2).map(x=>x.f);
  const selected=[...new Set([newest[0],...relevant,...newest])].slice(0,4);
  return selected.map(f=>({turn:f.turn,placeId:f.placeId,siteId:f.siteId,text:textOf(f.text,lang)}));
}
// Relevance ordering happens before the bounded list/prompt pack, without creating new actions.
export function prioritizeActions(offered,{text='',lang='en',target=null,visit=null,questSteps=[],choiceId=null}={}){
  const query=memoryWords(text);
  return offered.filter(a=>a.available&&!PACK_KINDS.includes(a.kind)).map((a,i)=>{
    // Labels in both languages: a player may write in one and keep the save in the other.
    const words=labelWords([textOf(a.label,'en'),textOf(a.label,'es'),a.id.replace(/[:_-]/g,' '),...(a.keywords||[]),...(a.topics||[])].join(' '));
    const match=[...query].filter(w=>words.has(w)).length;
    const directed=target&&a.npc===target&&['talk','approach','contact'].includes(a.kind);
    const route=visit?.siteId&&a.id==='move:'+visit.siteId;
    return {a,i,score:(a.id===choiceId?100:0)+(a.id===visit?.handover?90:0)+(directed?45:0)+(route?40:0)+match*5+(questSteps.includes(a.id)?3:0)};
  }).sort((a,b)=>b.score-a.score||a.i-b.i).map(x=>x.a);
}
// Talk is not action. Why a line of free text does not commit the player to anything (a question, a request
// for information, a refusal, a maybe or a deferral, or dialogue in quotes with only a speech tag around it),
// or null when it reads as something the player does now. Conservative: when in doubt it is not an act, and
// the player can still say it plainly or press the button. Deterministic local routes never pass through here.
export function notAnAct(raw){
  const lower=String(raw||'').toLowerCase().replace(/[*_]/g,' ').replace(/\s+/g,' ').trim(), t=folded(lower);
  if(!t)return 'empty';
  const quoted=/"[^"\n]*"|“[^”\n]*”|«[^»\n]*»/u;
  if(quoted.test(lower)){const outside=folded(lower.replace(/"[^"\n]*"|“[^”\n]*”|«[^»\n]*»/gu,' ')).match(/[\p{L}\p{N}']+/gu)||[];if(outside.length<=4)return 'speech';}
  if(/[?¿]/u.test(lower))return 'question';
  if(/^(?:what|where|when|why|how|who|which|whose|is|are|was|were|do|does|did|can|could|would|should|will|shall|may|might|have|has)\b/u.test(t))return 'question';
  if(/^[¡]?(?:qué|dónde|adónde|cuándo|por qué|cómo|quién|quiénes|cuál|cuáles|cuánto|cuánta|cuántos|cuántas)(?![\p{L}])/u.test(lower))return 'question';
  if(/\b(?:tell me about|talk (?:to me )?about|describe|what about|i wonder|(?:hablame|hableme|cuentame|cuenteme|describeme|explicame|expliqueme) (?:de|del|sobre|acerca|como|que|lo|la|el)|cuentame|cuenteme|describeme|me pregunto)\b/u.test(t))return 'inquiry';
  if(/\b(?:don'?t|do not|doesn'?t|won'?t|will not|wouldn'?t|never|not (?:going|yet|now|today|tonight)|i'?m not|i am not|no longer|nunca|jamas|todavia no|aun no|ya no|tampoco)\b/u.test(t)||/\bno (?:voy|vamos|quiero|queremos|pienso|puedo|debo|deberia|me|te|lo|la|le|nos|zarpo|zarpare|navego|trabajo|trabajare|duermo|dormire|descanso|alquilo|alquilare|compro|comprare|pago|subo|bajo|salgo|regreso|vuelvo|recluto|dejo|suelto|tiro|viajo)\b/u.test(t))return 'negation';
  const plain=t.replace(/\b(?:would like|i'?d like|quisiera|quisieramos|me gustaria|nos gustaria)\b/gu,' ').replace(/\b(?:check|see|look|find out|ask|verify|test|wonder)(?: \w+)? (?:if|whether)\b/gu,' ').replace(/\b(?:veo|miro|reviso|compruebo|averiguo|pregunto|verifico)(?: \w+)? si\b/gu,' ').replace(/\b(?:la|esta|una|por la|de la) manana\b/gu,' ');
  if(/\b(?:maybe|perhaps|might|if|would|could|should|someday|some day|one day|later|tomorrow|next week|eventually|quizas|quiza|tal vez|a lo mejor|podria|podriamos|deberia|deberiamos|algun dia|mas tarde|manana|la proxima)\b/u.test(plain))return 'hypothetical';
  if(/(?:^|[^\p{L}])si (?!,)/u.test(lower.replace(/\b(?:veo|miro|reviso|compruebo|averiguo|pregunto|verifico)(?: \S+)? si\b/gu,' ')))return 'hypothetical';
  return null;
}

export function informationIntent(text) {
  const t=folded(text);
  const seeking=/\b(?:look(?:ing)? (?:around|for)|search(?:ing)? for|find|where (?:can|could|is|are|do|would)|(?:see|check) (?:if|whether)|busc\w*|encontr\w*|observ\w*|mir\w* alrededor|(?:donde|adonde) (?:puedo|podria|hay|esta|est[a-z]+|se))\b/.test(t);
  const food=/\b(?:eat|food|meal|tavern|inn|restaurant|hungry|comer|comida|alimento|taberna|posada|restaurante|hambre)\b/.test(t);
  if(seeking&&/\b(?:room|cuarto|habitacion|bed|cama)\b/u.test(t))return 'inquiry';
  if(seeking&&food)return 'meal';
  const inquiry=/\b(?:how much|what (?:does|is|are) .{0,45}(?:cost|price|fare|wage)|ask (?:about|how much)|(?:cuanto|cuesta)\b|pregunt\w* (?:por|sobre|cuanto)|(?:what|which) .{0,30}(?:price|menu|options))\b/.test(t);
  if(inquiry||seeking&&/\b(?:bed|room|passage|ticket|shop|market|work|job|cama|cuarto|habitacion|pasaje|boleto|tienda|mercado|trabajo|empleo)\b/.test(t))return 'inquiry';
  return null;
}
// Clear scene exits and new addressees; do not infer a separation from a mere name or suggestion.
function separationTarget(text, people, focus, lang){
  const t=folded(text).replace(/^[*\s]+|[.!*\s]+$/gu,'');
  const m=t.match(/^(?:(?:i|we)\s+)?(?:part ways(?: with)?|split up(?: with)?|go our separate ways|say goodbye(?: to)?|walk away(?: from)?|leave (?:him|her|them) behind|nos separamos|cada uno sigue su camino|me separo(?: de)?|me despido(?: de)?|me alejo(?: de)?|ya nos separamos|we already parted ways)(?:\s+(.+))?$/u);
  if(!m)return null;
  if(!m[1]||/^(?:him|her|them|each other|el|ella|ellos|la|lo)$/u.test(m[1]))return people.some(n=>n.id===focus)?focus:null;
  const hits=people.filter(n=>{const name=folded(textOf(n.name,lang));return [name,name.split(' ')[0]].includes(m[1]);});
  return hits.length===1?hits[0].id:null;
}
function newAddressee(text){
  const t=folded(text).replace(/^[*\s]+/u,'');
  const m=t.match(/^(?:(?:i|then i)\s+)?(?:ask|approach|talk to|speak to|turn to|pregunto a|le pregunto a|me acerco a|hablo con|me dirijo a)\s+(?:(?:a|an|the|another|some|a different|un|una|al|el|la|otro|otra)\s+)([^.!?,;:*]+)/u);
  const target=m?m[1].trim().split(/\s+(?:about|where|if|whether|for|how|what|who|por|sobre|si|donde|cuando|como|que)\b/u)[0].slice(0,80):null;
  // Asking a question, a favor, a price or the same person does not address a new NPC.
  if(!target||/^(?:(?:next|same|another|follow-up|siguiente|misma|mismo|otra|otro)\s+)*(?:question|favor|favour|price|cost|time|name|way|details|pregunta|precio|hora|nombre|camino|detalles|same person|misma persona|mismo personaje)$/u.test(target))return null;
  return target;
}
// What the narrator is told after a reply that could not be used, once.
const HELD_NOTES=Object.freeze({
  addressee:'In the previous reply somebody else answered. The person addressed speaks for themselves now.',
  absent:'In the previous reply somebody who is not here spoke. Only people in this scene speak.',
  name:'The previous reply used a reserved name. Use a name candidate exactly, or leave the person unnamed.',
  bookkeeping:'The previous reply talked about records. Stay inside the story.',
});
const CLOTHES=Object.freeze('clothes clothing outfit outfits dress dresses gown suit garment garments shirt trousers tailor dressmaker boutique ropa vestido vestidos traje trajes prenda prendas camisa pantalon atuendo sastre sastreria modista'.split(' '));
const BOOTS=Object.freeze('boots footwear shoes cobbler botas calzado zapatos zapatero'.split(' '));
const SHOPPING=/\b(?:buy|buying|purchase|shop|shops|shopping|store|stall|market|tailor|dressmaker|boutique|compr(?:o|a|as|amos|ar|arle|arles|arme|arnos|arte|emos|as)|tiendas?|puestos?|mercado|sastre(?:ria)?|modista)\b/u;
// A private note that holds the purchase back ("don't pay yet"). Any other note leaves it standing.
const HOLDS_BACK=/\b(?:no|not|don'?t|do not|sin|todavia no|aun no|before|antes de)\b[^.;!?]{0,25}\b(?:compr\w*|buy\w*|purchas\w*|pag\w*|pay\w*|gast\w*|spend\w*|cobr\w*|charge\w*)|\b(?:wait|espera|cancel\w*|olvidalo|forget it|how much|cuanto)\b/u;
const isCommitment = a => a && (['buy','rest','travel','work','drop','sell','give','use','recruit','dismiss','lodging','consume'].includes(a.kind)||a.price!=null);
const textOf = (v, lang) => (v && typeof v === 'object' ? v[lang] ?? v.en : v) ?? '';
const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
// "Go to the Sentinel Docks" / "Ve a los Muelles del Centinela": articles after a preposition.
export const goTo = { en: n => `Go to ${n.replace(/^The /, 'the ')}`, es: n => `Ve ${n.replace(/^El /, 'al ').replace(/^(La|Los|Las) /, (m, a) => 'a ' + a.toLowerCase() + ' ').replace(/^(?!al |a )/, 'a ')}` };

export class TurnError extends Error {
  constructor(code, message, status = 422) { super(message || code); this.code = code; this.status = status; }
}

// ---------------------------------------------------------------- scenarios

export function loadScenario(scenario, world) {
  const bad = m => { throw new TypeError(`Scenario ${scenario?.id}: ${m}`); };
  if (!scenario || !ID.test(scenario.id) || scenario.saveLocal !== true) bad('must be save-local and have an id');
  if (!world.isPlace(scenario.start.placeId) || (scenario.start.siteId && !world.siteOf(scenario.start.placeId, scenario.start.siteId))) bad('start place');
  const npcIds = new Set();
  for (const n of scenario.npcs) {
    if (!/^local:[a-z0-9-]+$/.test(n.id) || npcIds.has(n.id)) bad('npc id ' + n.id);
    if (!world.isPlace(n.placeId) || (n.siteId && !world.siteOf(n.placeId, n.siteId))) bad('npc place ' + n.id);
    npcIds.add(n.id);
  }
  const items = scenario.items || {};
  for (const id of Object.keys(items)) if (!/^local:[a-z0-9-]+$/.test(id)) bad('item id ' + id);
  for (const [id, q] of Object.entries(scenario.quests || {})) {
    if (!/^local:[a-z0-9-]+$/.test(id)) bad('quest id ' + id);
    if (!Number.isInteger(q.reward?.bits) || q.reward.bits < 0 || q.reward.bits > 10_000) bad('quest reward ' + id);
    for (const r of q.reward.relationships || []) if (!npcIds.has(r.npc)) bad('reward npc ' + r.npc);
  }
  const beatIds = new Set();
  for (const b of scenario.beats) {
    if (!/^beat:[a-z0-9-]+$/.test(b.id) || beatIds.has(b.id)) bad('beat id ' + b.id);
    beatIds.add(b.id);
    if (!world.isPlace(b.at.placeId) || (b.at.siteId && !world.siteOf(b.at.placeId, b.at.siteId))) bad('beat place ' + b.id);
    if (b.check && (!Object.hasOwn(SKILLS, b.check.skill) || !DIFFICULTIES.includes(b.check.dc))) bad('beat check ' + b.id);
    if (b.npc && !npcIds.has(b.npc)) bad('beat npc ' + b.id);
    const branches = b.check ? [b.success, b.failure] : [b.outcome];
    for (const br of branches) {
      if (!br?.text?.en || !br.text.es) bad('beat text ' + b.id);
      for (const e of br.effects) {
        if (!SCENARIO_EFFECTS.has(e.type)) bad(`effect ${e.type} not allowed in ${b.id}`);
        if (['item_add', 'item_remove'].includes(e.type) && !items[e.item] && !world.item(e.item)) bad('item ' + e.item);
        if (['quest', 'reward'].includes(e.type) && !scenario.quests?.[e.quest]) bad('quest ' + e.quest);
        if (e.npc && !npcIds.has(e.npc)) bad('effect npc ' + e.npc);
        if (e.type === 'faction' && !world.factions.has(e.faction)) bad('faction ' + e.faction);
      }
    }
  }
  return Object.freeze({ ...scenario, npcIndex: new Map(scenario.npcs.map(n => [n.id, n])) });
}

// ---------------------------------------------------------------- engine

const PRIORITY = { restore: 0, recover: 0, quest: 0, lodging: 1, contact: 1, ship: 8, talk: 1, approach: 2, part: 9, work: 2, activity: 2, recruit: 2, look: 3, move: 4, rest: 5, travel: 6, buy: 7, wait: 8, dismiss: 9 };
// Up to n suggestions: story beats and people first, then a spread of kinds before more of the same kind.
export function suggest(list, n) {
  const sorted = list.filter(a => !PACK_KINDS.includes(a.kind)).sort((x, y) => (PRIORITY[x.kind] ?? 9) - (PRIORITY[y.kind] ?? 9));
  const out = [], perKind = {};
  for (const cap of [1, 2, Infinity]) for (const a of sorted) {
    if (out.length >= n) return out;
    if (out.includes(a) || (perKind[a.kind] || 0) >= cap) continue;
    out.push(a); perKind[a.kind] = (perKind[a.kind] || 0) + 1;
  }
  return out;
}

// What the narration review compares the prose against: only committed facts of this turn.
function narrationFacts({ before, after, ctx, offered, selected, here, clockBefore, clockAfter }) {
  const both = v => [...new Set([textOf(v, 'en'), textOf(v, 'es')].filter(Boolean))];
  const hereIds = new Set(here.map(n => n.id));
  const prices = [...offered].flatMap(a => [a.price, a.wage].filter(Number.isSafeInteger));
  const steps = (selected?.routinePlan?.steps || []).map(s => s.bits).filter(Number.isSafeInteger);
  return {
    language: after.language,
    hours: [clockBefore.time.hour, clockAfter.time.hour],
    absent: Object.values(after.npcs).filter(n => !hereIds.has(n.id)).map(n => ({ id: n.id, names: both(n.name) })),
    present: here.flatMap(n => both(n.name)),
    amounts: [...prices.flatMap(p => [1, 2, 3, 4, 5, 6].map(q => p * q)), ...steps, steps.reduce((a, b) => a + Math.abs(b), 0),
      before.purse.bits, after.purse.bits, Math.abs(after.purse.bits - before.purse.bits), ...[...(before.debts || []), ...(after.debts || [])].map(d => d.bits)],
    amountTexts: [...offered.map(a => textOf(a.label, after.language)), ctx.resolution?.authored || '', ctx.input?.inCharacter || '',
      ...(ctx.lore || []).map(l => l.text || ''), ...(ctx.sceneEvents || []), ...(ctx.recent || []).map(t => t.summary || '')],
    spent: Math.max(0, before.purse.bits - after.purse.bits),
    paidAmounts: [selected?.price, ...steps.map(Math.abs)].filter(Number.isSafeInteger),
    carried: [...before.inventory, ...after.inventory].flatMap(i => both(i.name)),
    sheet: [after.character.sheetReference, after.character.appearance, after.character.bio, after.character.profession].filter(x => typeof x === 'string').join(' '),
  };
}

export function createEngine({ world, scenarios = [] }) {
  learnAges(world);
  const byScenario = new Map(scenarios.map(s => { const x = loadScenario(s, world); return [x.id, x]; }));
  const byStart = new Map([...byScenario.values()].map(s => [s.start.placeId, s]));

  const scenarioOf = state => (state.start.scenario ? byScenario.get(state.start.scenario) : null);
  const itemName = (state, id) => scenarioOf(state)?.items?.[id]?.name || world.item(id)?.item || world.good(id)?.name || null;
  // The Atlas about the people of this save. Nell of the docks is Nell Brackwater; asked about herself, she answers with
  // her own published facts. And where somebody the player knows shares a name with an entry, what was lived here wins.
  // Somebody known by the short name of a published person also learns their full one: Merit is Merita Threadgold.
  const PUBLISHED_SELF={'local:nell':'nell-brackwater'},ABOUT_SELF=/\b(?:birthday|born|family|mother|mom|father|brothers?|sisters?|siblings?|surname|(?:last|full|real|whole|your|her|his) name|dreams?|cumpleanos|naciste|nacio|nacida|familia|madre|mama|padre|papa|herman[oa]s?|apellidos?|nombre|te llamas|se llama|suenos?|suenas?)\b/u;
  const FAMILY=new Set(['didi','marit','house-of-four-chairs']),byName=lang=>lang==='es'?'[De Didi se habla solo por su nombre, sin decir hermano ni hermana, él ni ella] ':'[Didi is spoken of by name only, never brother or sister, he or she] ';
  const namesOf=n=>(typeof n?.name==='string'?[n.name]:[n?.name?.en,n?.name?.es]).filter(Boolean).map(foldNpcName);
  const folkByName=new Map();
  for(const e of world.entries.values())if(e.category==='folk')for(const x of [...(e.aliases?.en||[]),...(e.aliases?.es||[]),e.title.en,e.title.es])folkByName.set(foldNpcName(x),e);
  const publishedAs=n=>n?world.entry(PUBLISHED_SELF[n.id]||n.entry||n.atlasId)||namesOf(n).map(x=>folkByName.get(x)).find(Boolean)||null:null;
  async function loreFor(state,q){
    const said=folded(q.text||''),lang=q.language==='es'?'es':'en',people=[...Object.values(state.npcs),...(state.personalContacts||[])].filter(n=>n.saveLocal!==false);
    const self=ABOUT_SELF.test(said)?[...new Set(people.filter(n=>state.history.focus===n.id||namesIn(said,typeof n.name==='string'?{...n,name:{en:n.name,es:n.name}}:n)).map(n=>publishedAs(n)?.id).filter(Boolean))].slice(0,2):[];
    const lore=await world.retrieve({...q,priorityIds:[...self,...(q.priorityIds||[])]});
    const known=new Map();for(const n of people){const e=publishedAs(n);if(e?.category==='folk')known.set(e.id,n);}
    return lore.map(l=>{
      // The family of the four chairs speaks of Didi by name. A save that already says more keeps it.
      const n=known.get(l.entry);if(!n)return FAMILY.has(l.entry)?{...l,text:byName(lang)+l.text}:l;
      const e=world.entry(l.entry),called=textOf(typeof n.name==='string'?{en:n.name,es:n.name}:n.name,lang),full=e.title[lang],also=foldNpcName(called)!==foldNpcName(full)&&!foldNpcName(e.title.en).includes(' and ');
      return {...l,text:(lang==='es'?'[Atlas publicado; si algo choca, vale lo vivido en esta partida'+(also?'. '+called+' es como le dicen; su nombre completo es '+full:'')+'] ':'[Published Atlas; if anything clashes, what happened in this save stands'+(also?'. '+called+' is what they are called; the full name is '+full:'')+'] ')+(FAMILY.has(l.entry)&&!known.has('didi')?byName(lang):'')+l.text};
    });
  }
  const clockOf = state => clockAt(state.time.epoch, state.time.elapsedMinutes);
  const here = state => state.location;
  const workLedger=(state,day)=>state.workDay?.day===day?state.workDay:state.lastWorkDay===day?{day,minutes:480,base:5,bonus:0}:{day,minutes:0,base:0,bonus:0};

  // Full outfits, not a coat, boots or an accessory. Other goods retain their normal effects.
  const fullOutfit = isOutfit;
  const itemKey = it => it.itemId||it.localId;
  const immutableCharacter=({bio,goal,appearance,adventure,sheetReference,electiveSkills,trained,advanced,...base})=>base;
  function outfitState(state){
    const owned=state.inventory.filter(fullOutfit);
    const worn=owned.find(i=>itemKey(i)===state.outfit?.worn)||owned.find(i=>i.localId==='gear:clothes')||null;
    const wet=(state.outfit?.wet||[]).filter(id=>owned.some(i=>itemKey(i)===id));
    if(worn&&state.health.conditions.includes('soaked')&&!wet.includes(itemKey(worn)))wet.push(itemKey(worn));
    return {worn:worn?itemKey(worn):null,wet};
  }
  const dryOutfits=state=>{const o=outfitState(state);return state.inventory.filter(i=>fullOutfit(i)&&itemKey(i)!==o.worn&&!o.wet.includes(itemKey(i)))};
  const productName=name=>folded(name).replace(/\s*\([^)]*\)/g,'').replace(/^(?:a |an |the |un |una |el |la |los |las )/,'').trim();
  // An explicit clothes change may coexist with dialogue and one room action. Keep this
  // deterministic: only owned complete dry outfits, one existing rental action, no model effects.
  // Quoted speech, questions, conditional plans and mere mentions do not authorize a change.
  function typedOutfitSequence(state,offered,text){
    const clauses=folded(text).replace(/"[^"]*"|“[^”]*”|«[^»]*»/gu,' * ').split(/[*;!.\n]+/u)
      .map(x=>x.trim().replace(/^¡/u,'')).filter(x=>x&&!/[?¿]/u.test(x));
    const spanishChange=/^(?:(?:yo )?(?:me cambio|me voy a cambiar|voy a cambiarme|quiero cambiarme|quiero ir a cambiarme|me pongo|me visto)|(?:irme a cambiar(?:me)?|ir a cambiar(?:me)?|cambiarme))(?:\s+(?:de ropa|(?:con|la|mi|una|el|un|mis|los|las|en)\s+.+|ropa(?:\s+.+)?))?$/u;
    const englishChange=/^(?:(?:i (?:want to |will |am going to |go to )?|i'll )?(?:change (?:clothes|(?:into|to) .+|my clothes)|put on .+|wear .+))$/u;
    const roomRent=/^(?:(?:i (?:want to |would like to |will |go to |want to go (?:and|to) )?|i'll |quiero (?:ir a )?|quisiera |voy a )?)(?:rent|book|reserve|alquilo|alquilar|reservo|reservar|separo|separar)\s+(?:a |un |una )?(?:private room|room|cuarto(?: privado)?|habitacion(?: privada)?)(?: (?:at|in|en) (?:the |an |a |la |una )?(?:inn|posada))?\s+(?:and (?:then |go (?:and|to) )?|to |y |e |he |para )(.+)$/u;
    const roomReturn=/^(?:(?:i (?:want to |will )?|i'll |quiero |voy a )?)(?:return to|go back to|go to|head back to|regreso a|regresar a|vuelvo a|volver a|voy a)\s+(?:my (?:rented )?room|mi cuarto(?: alquilado)?|mi habitacion(?: alquilada)?)\s+(?:and (?:then )?|to |y |e |para )(.+)$/u;
    const exit=/^(?:i (?:come|go|walk|head) (?:back )?downstairs|i (?:leave|step out of) (?:my|the) room|bajo\b|desciendo\b|salgo (?:de (?:mi|el) cuarto|de (?:mi|la) habitacion))/u;
    const wearing=/\b(?:(?:with|in|wearing|dressed in) (?:my |the )?(?:new|fresh|dry) (?:clothes|clothing|outfit)|(?:con|vestid[oa] con|llevando) (?:mi |la |un |una )?(?:ropa (?:nueva|seca|limpia)|conjunto (?:nuevo|seco|limpio)))\b/u;
    const directWearing=/^(?:i (?:am (?:now )?wearing|put on)|i'm (?:now )?wearing|(?:ya )?(?:llevo|estoy vestid[oa] con|tengo puesta))\s+(?:my |the |mi |la )?(?:new clothes|fresh clothes|dry clothes|new outfit|dry outfit|ropa nueva|ropa seca|ropa limpia|conjunto nuevo|conjunto seco)$/u;
    const allowedChange=x=>spanishChange.test(x)||englishChange.test(x)||/^(?:change|change into (?:my |the )?(?:new|fresh|dry) (?:clothes|outfit)|(?:me )?cambio(?: de ropa)?|irme a cambiar(?:me)?|cambiarme(?: de ropa)?)$/u.test(x);
    let request=null;
    for(const clause of clauses){
      if(informationIntent(clause)||/\b(?:don't|do not|not going to|no me|sin cambiar|without changing|if i|si me|maybe|quizas|tal vez|perhaps|could|podria)\b/u.test(clause))continue;
      const rent=clause.match(roomRent), back=clause.match(roomReturn);
      if(rent&&allowedChange(rent[1]))request={mode:'rent',text:rent[1]};
      else if(back&&allowedChange(back[1]))request={mode:'return',text:back[1]};
      else if(exit.test(clause)&&wearing.test(clause))request={mode:'exit',text:clause,descriptive:true};
      else if(directWearing.test(clause))request={mode:'change',text:clause,descriptive:true};
      else if(allowedChange(clause))request={mode:'change',text:clause};
      if(request)break;
    }
    if(!request)return null;
    const clarify=(en,es)=>({id:'look:outfit',kind:'look',minutes:2,label:{en:'Clarify the outfit',es:'Aclara el conjunto'},outcome:{text:{en,es},effects:[]},marketResult:'unresolved'});
    const owned=state.inventory.filter(fullOutfit),current=outfitState(state),available=dryOutfits(state);
    const named=owned.filter(i=>[productName(i.name.en),productName(i.name.es)].some(n=>n&&request.text.includes(n)));
    const generic=/\b(?:clothes|clothing|outfit|ropa|conjunto)\b/u.test(request.text)||/^(?:change|(?:me )?cambio|me voy a cambiar|voy a cambiarme|quiero cambiarme|quiero ir a cambiarme|irme a cambiar(?:me)?|ir a cambiar(?:me)?|cambiarme)$/u.test(request.text);
    if(!named.length&&!generic)return null;
    const worn=owned.find(i=>itemKey(i)===current.worn);
    const alreadyDry=Boolean(worn&&!current.wet.includes(current.worn)&&!state.health.conditions.includes('soaked'));
    // A follow-up describing the new outfit does not put on another set or repeat the change.
    const alreadyWearing=alreadyDry&&(named.length===1&&itemKey(named[0])===current.worn||request.descriptive&&named.length===0&&worn.localId!=='gear:clothes');
    const chosen=!alreadyWearing&&(named.length===1?available.find(i=>itemKey(i)===itemKey(named[0])):named.length===0&&generic&&available.length===1?available[0]:null);
    const change=chosen?offered.find(a=>a.available&&a.id==='change:'+itemKey(chosen)):null;
    if(!alreadyWearing&&!change)return clarify('You have not changed clothes. Choose an owned, dry complete outfit; nothing was charged.','No te has cambiado. Elige un conjunto completo y seco que ya poseas; no se descontó nada.');
    const r=activeRoom(state);let room=null,roomId=null;
    if(request.mode==='rent')roomId=r?(r.inside?null:'lodging:return'):'lodging:rent';
    else if(request.mode==='return')roomId=r?.inside?null:'lodging:return';
    else if(request.mode==='exit'&&r?.inside)roomId='lodging:leave';
    if(roomId){
      room=offered.find(a=>a.id===roomId&&a.available);
      if(!room)return clarify('The requested room action is not available. No room payment or clothing change was made.','Esa acción de habitación no está disponible. No se realizó ningún pago ni cambio de ropa.');
    }
    if(!room){
      if(change)return change;
      // If the outfit is already worn, keep the fact without consuming another action on the wardrobe.
      return {id:'look:outfit',kind:'look',minutes:2,label:{en:'Already wearing the outfit',es:'Ya llevas el conjunto'},outcome:{text:{en:'You are already wearing the dry outfit.',es:'Ya llevas el conjunto seco.'},effects:[]}};
    }
    if(!change)return room;
    const leave=room.id==='lodging:leave';
    const combined={en:leave?change.outcome.text.en+' '+room.outcome.text.en:room.outcome.text.en+' '+change.outcome.text.en,es:leave?change.outcome.text.es+' '+room.outcome.text.es:room.outcome.text.es+' '+change.outcome.text.es};
    return {...room,wearItem:change.wearItem,minutes:room.minutes+change.minutes,label:{en:room.label.en+' · change clothes',es:room.label.es+' · cambiar de ropa'},outcome:{text:combined,effects:[...room.outcome.effects,...change.outcome.effects]}};
  }
  // One owned unit; only single-serving foods/drinks and rations, not barrels, bottles or services.
  function consumable(it){
    if(it?.localId==='gear:rations')return 'eat';
    const row=world.item(it?.itemId);
    if(row?.section?.en!=='Food and drink')return null;
    const name=row.item.en;
    if(/^(?:mug of|cup of|tot of|ironfort black ale)/i.test(name))return 'drink';
    if(/^(?:fishbread|three pickets|a loaf of bread|a bowl of chowder|a common-table meal|a good dinner|ship's rations)/i.test(name))return 'eat';
    return null;
  }
  // What a trader here would pay for one of these: only goods sold in this port, never at an inn or indoors.
  function saleOffer(state,it){
    const good=world.good(it.localId),row=world.item(good?.row||it.itemId);
    if(!row||row.section.en==='Food and drink'||privateScene(state)||activeInn(state)||activeShop(state)&&row.section.en!=='Clothing'||activeArmory(state)&&row.section.en!==ARMS)return 0;
    return world.tradesIn(here(state).placeId,row.section.en)?(good?Math.floor(good.price/2):resale(row)):0;
  }
  const questItem=(state,it)=>Boolean(scenarioOf(state)?.items?.[itemKey(it)]);
  // Every route from here, aboard the player's own ship.
  function ownSailings(state,add,graveday){
    const all=sailings(world,state),ids=[...new Set(all.map(x=>x.holding))];
    for(const x of all){
      const to=world.entry(x.to).title,reason=x.reason||(graveday?'graveday':state.purse.bits<x.bits?'purse':null);
      add({id:'travel:'+x.to+':own'+(x.holding===ids[0]?'':':'+x.holding),kind:'travel',to:x.to,mode:'own',days:x.days,price:x.bits,sail:{holding:x.holding,to:x.to,days:x.days},
        label:{en:'Sail the '+x.name+' to '+to.en+': '+x.days+(x.days===1?' day, ':' days, ')+checkoutMoney(x.bits,'en')+' in rations, uninsured',es:'Navega en '+x.name+' a '+to.es+': '+x.days+(x.days===1?' día, ':' días, ')+checkoutMoney(x.bits,'es')+' de raciones, sin seguro'},
        minutes:x.days*MINUTES_PER_DAY,keywords:['sail','my ship','navega','mi barco',x.name.toLowerCase(),to.en.toLowerCase(),to.es.toLowerCase()],available:!reason,reason,
        outcome:{text:null,effects:[{type:'bits',delta:-x.bits,why:'rations'},{type:'move',placeId:x.to,siteId:x.siteId}]},source:x.source});
    }
  }
  const shipsHere=state=>(state.holdings?.list||[]).filter(h=>h.ship&&!h.ship.run&&h.placeId===state.location.placeId);
  const firstName=n=>({en:n.name.en.split(' ')[0],es:n.name.es.split(' ')[0]});
  // Clean: after wages, bond and rations. A crossing without cargo says what it costs and what waits at the other end.
  const clean=(v,l)=>{const m=n=>checkoutMoney(n,l),es=l==='es';return (v.net>0?es?'; ganancia limpia: unas '+m(v.net):'; clean profit: about '+m(v.net):v.net<0?es?'; este tramo cuesta '+m(-v.net):'; this leg costs '+m(-v.net):'')+(v.net<=0&&v.next?es?' y el siguiente deja unas '+m(v.next.net)+' limpias':' and the next brings about '+m(v.next.net)+' clean':'');};
  // What the captain proposes from this port, and the orders that put people in charge of the ship. A plan is one tap:
  // the hold is filled, the ship sails and the cargo is sold on arrival.
  function masterActions(state,add,graveday){
    const heads=1+state.party.companions.length,savings=state.reckonersAccount?.balanceBits||0;
    for(const h of shipsHere(state)){
      const x=h.ship,cap=x.captain?state.npcs[x.captain]:null,who=cap&&firstName(cap),order=(op,rest,en,es,available=true,reason=null)=>add({id:'holding:ship:'+op+':'+h.id+rest,kind:'ship',minutes:0,available,reason,label:{en,es},outcome:{text:null,effects:[]}});
      if(!x.crew)order('crew','','Sign a crew for the '+x.name+' ('+checkoutMoney(RIGS[h.kind].crew,'en')+' a month)','Contrata tripulación para '+x.name+' ('+checkoutMoney(RIGS[h.kind].crew,'es')+' al mes)');
      if(!cap){
        for(const n of seafarers(state,h))order('captain',':'+npcKey(n.id),'Ask '+firstName(n).en+' to captain the '+x.name+' ('+checkoutMoney(RIGS[h.kind].captain,'en')+' a month)','Pide a '+firstName(n).es+' que capitanee '+x.name+' ('+checkoutMoney(RIGS[h.kind].captain,'es')+' al mes)');
        order('captain','','Hire a captain for the '+x.name+' ('+checkoutMoney(RIGS[h.kind].captain,'en')+' a month)','Contrata a alguien que capitanee '+x.name+' ('+checkoutMoney(RIGS[h.kind].captain,'es')+' al mes)');
      }
      if(!x.crew)continue;
      const stop=sailings(world,state).find(a=>a.holding===h.id)?.reason||(graveday?'graveday':null),best=plans(world,state,h,{money:Math.max(state.purse.bits,savings),heads}).slice(0,PLANS);
      for(const v of best){
        const rations=2*v.days*heads+v.bond,purse=state.purse.bits>=v.cost+rations,to=world.entry(v.to).title,hold=l=>v.load.length?cargoLine(v.load,l):l==='es'?'sin carga'+(v.next?', y de allí '+cargoLine(v.next.load.slice(0,1),l)+' a '+world.entry(v.next.to).title.es:''):'empty'+(v.next?', and from there '+cargoLine(v.next.load.slice(0,1),l)+' to '+world.entry(v.next.to).title.en:'');
        add({id:'voyage:'+h.id+':'+v.to,kind:'travel',to:v.to,mode:'own',days:v.days,price:rations,sail:{holding:h.id,to:v.to,days:v.days,load:v.load,from:purse?'purse':'savings',sell:true,insured:true},shipPlan:h.id,
          label:{en:(who?who.en+' proposes '+to.en:'A trading voyage to '+to.en)+': '+hold('en')+'; '+v.days+(v.days===1?' day':' days')+clean(v,'en'),es:(who?who.es+' propone '+to.es:'Viaje de comercio a '+to.es)+': '+hold('es')+'; '+v.days+(v.days===1?' día':' días')+clean(v,'es')},
          minutes:v.days*MINUTES_PER_DAY,keywords:['trade','voyage','comerciar','viaje',to.en.toLowerCase(),to.es.toLowerCase()],available:!stop&&state.purse.bits>=rations,reason:stop||(state.purse.bits>=rations?null:'purse'),
          outcome:{text:null,effects:[{type:'bits',delta:-rations,why:'rations'},{type:'move',placeId:v.to,siteId:v.to==='goldwind'?'sentinel-docks':null}]}});
      }
      if(cap)for(const reach of ['near','far']){
        const from=savings>=state.purse.bits?'savings':'purse',see=outlook(world,state,h,reach,Math.max(savings,state.purse.bits));if(!see)continue;const chest=see.chest;
        order('trade',':'+reach+':'+chest+':'+from,'Let '+who.en+' trade alone with the '+x.name+(reach==='near'?', close to home':', wherever pays best')+' (chest: '+checkoutMoney(chest,'en')+' from your '+(from==='savings'?'savings':'purse')+'; about '+checkoutMoney(see.month,'en')+' clean a month)','Que '+who.es+' comercie por su cuenta con '+x.name+(reach==='near'?', cerca de casa':', donde más se gane')+' (caja: '+checkoutMoney(chest,'es')+' de '+(from==='savings'?'tus ahorros':'tu bolsa')+'; deja unas '+checkoutMoney(see.month,'es')+' limpias al mes)',!h.owed,h.owed?'ship_hurt':null);
      }
    }
    for(const h of (state.holdings?.list||[]).filter(h=>h.ship?.run&&!h.ship.run.back))add({id:'holding:ship:recall:'+h.id,kind:'ship',minutes:0,quiet:true,available:true,reason:null,label:{en:'Call the '+h.ship.name+' back',es:'Haz volver '+h.ship.name},outcome:{text:null,effects:[]}});
  }
  // "Oswin, elige tú el rumbo", "que Nell sea la capitana", "encárgate del barco".
  function masterSaid(state,offered,text){
    const h=shipsHere(state)[0],o=h&&[null,undefined,false,'speech'].includes(notAnAct(text))&&masterOrder(text);if(!o)return null;
    const find=q=>offered.find(a=>a.id.startsWith(q)),no=(en,es)=>({id:'ship:wait',kind:'activity',minutes:0,available:true,reason:null,label:{en:'The ship',es:'El barco'},outcome:{text:{en,es},effects:[]}}),cannot=a=>a.available?a:no((NO_SAIL[a.reason]||NO_SAIL.no_crew).en,(NO_SAIL[a.reason]||NO_SAIL.no_crew).es);
    if(o.op==='voyage'){const a=find('voyage:'+h.id+':');return a?cannot(a):h.ship.crew?null:no(NO_SAIL.no_crew.en,NO_SAIL.no_crew.es);}
    if(o.op==='trade'){if(!h.ship.captain)return no('The '+h.ship.name+' has no captain yet to leave it to.','Todavía no hay nadie al mando de '+h.ship.name+' a quien encargárselo.');if(!h.ship.crew)return no(NO_SAIL.no_crew.en,NO_SAIL.no_crew.es);const a=find('holding:ship:trade:'+h.id+':'+o.reach);return a?cannot(a):null;}
    if(o.op==='crew')return find('holding:ship:crew:'+h.id)||null;
    if(o.op==='captain')return offered.find(a=>a.id==='holding:ship:captain:'+h.id)||null;
    const t=folded(text),n=npcsHere(state).find(n=>n.met&&t.split(/[^\p{L}'’-]+/u).includes(folded(firstName(n).en)))||(state.history.focus&&npcsHere(state).length===1?state.npcs[state.history.focus]:null);if(!n||h.ship.captain)return null;
    return offered.find(a=>a.id==='holding:ship:captain:'+h.id+':'+npcKey(n.id))||(n.shopKind?null:no(firstName(n).en+' does not know the sea well enough to take the helm. Somebody who does could, or a hired captain.',firstName(n).es+' no conoce el mar lo bastante para tomar el timón. Podría hacerlo alguien que sí, o un capitán a sueldo.'));
  }
  // The buttons that answer a question about the ship, and what the captain may say in their own voice.
  function shipAdvice(state,open,{text='',selected=null}={}){
    const h=shipsHere(state)[0];if(!h)return null;
    const cap=h.ship.captain?state.npcs[h.ship.captain]:null,asked=asksMaster(text,[h.ship.name,cap&&firstName(cap).es])||Boolean(cap)&&state.history.focus===cap.id&&asksMaster(text+' barco',[]);
    if(!asked&&!selected?.sail&&selected?.kind!=='ship')return null;
    const mine=open.filter(a=>a.available&&(a.shipPlan===h.id||a.kind==='ship'&&a.id.split(':')[3]===h.id)),people=mine.filter(a=>/^holding:ship:(?:crew|captain):/u.test(a.id)),voy=mine.filter(a=>a.shipPlan).slice(0,2),alone=mine.filter(a=>a.id.startsWith('holding:ship:trade:')).slice(0,1);
    return {asked,captain:cap,here:Boolean(cap&&npcsHere(state).some(n=>n.id===cap.id)),options:[...people,voy[0],alone[0],voy[1]].filter(Boolean).slice(0,3)};
  }
  const NO_SAIL={no_crew:{en:'No crew has signed on yet. Hire one under Property.',es:'Todavía no hay tripulación. Contrátala en Propiedades.'},ship_hurt:{en:'The hull needs its repairs first. See Property.',es:'El casco necesita antes su reparación. Está en Propiedades.'},wages_due:{en:'The crew will not leave port until their back wages are paid. See Property.',es:'La tripulación no deja el puerto hasta cobrar los sueldos atrasados. Está en Propiedades.'},graveday:{en:'No ship leaves port on Graveday.',es:'Nunca se zarpa en Tumbadía.'},purse:{en:'Your purse does not cover the rations.',es:'Tu bolsa no alcanza para las raciones.'}};
  // "Zarpamos hacia Bastión del Sol": with a ship of one's own in port, that is an order, and an order that cannot be
  // carried out says why.
  function sailSaid(state,offered,text){
    const own=offered.filter(a=>a.sail&&!a.shipPlan),t=folded(text);
    if(!own.length||/[?¿]/u.test(text)||![null,undefined,false,'speech'].includes(notAnAct(text))||!/(?<!\p{L})(?:zarp\p{L}*|naveg\p{L}*|levamos? anclas?|levad anclas?|soltamos amarras|ponemos rumbo|pongo rumbo|rumbo a|set sail|sail|sails|sailing|cast off|weigh anchor|make for)(?!\p{L})/u.test(t)||/(?<!\p{L})(?:pasaje|billete|boleto|passage|ticket|fare|manana|tomorrow|algun dia|some day)(?!\p{L})/u.test(t))return null;
    const named=own.filter(a=>{const e=world.entry(a.to).title;return [e.en,e.es].some(n=>t.includes(folded(n).replace(/^(?:the|el|la|los|las) /u,'')));}),mine=named.filter(a=>state.holdings.list.some(h=>h.id===a.sail.holding&&t.includes(folded(h.ship.name)))),a=mine[0]||named[0];
    if(!a)return null;
    return a.available?a:{id:'ship:wait',kind:'activity',minutes:0,available:true,reason:null,label:a.label,outcome:{text:NO_SAIL[a.reason]||NO_SAIL.no_crew,effects:[]}};
  }
  function packActions(state,add){
    const on=equippedOf(state),people=npcsHere(state).filter(n=>n.met||n.status==='companion').slice(0,6);
    for(const it of state.inventory){
      const key=itemKey(it),n=it.name,slot=slotOf(it),hand=['hand','off'].includes(slot),quest=questItem(state,it),step=(id,kind,en,es,minutes,text,effects,more={})=>add({id,kind,item:key,minutes,dealStage:'pack',label:{en:en+n.en,es:es+n.es},outcome:{text,effects},...more});
      if(slot&&slot!=='outfit'){
        if(on[slot]===key)step('stow:'+key,'stow',hand?'Put away: ':'Take off: ',hand?'Guarda: ':'Quítate: ',1,hand?{en:'You put it away: '+n.en+'.',es:'Lo guardas: '+n.es+'.'}:{en:'You take it off: '+n.en+'.',es:'Te lo quitas: '+n.es+'.'},[{type:'equip',slot,item:null}]);
        else step('equip:'+key,'equip',hand?'Take in hand: ':'Put on: ',hand?'Empuña: ':'Ponte: ',slot==='armor'?5:1,hand?{en:'Now in your hand: '+n.en+'.',es:'Ahora en tu mano: '+n.es+'.'}:{en:'Now on you: '+n.en+'.',es:'Ahora lo llevas puesto: '+n.es+'.'},[{type:'equip',slot,item:key}]);
      }
      const heal=healingOf(it);
      if(heal){
        const effects=healingEffects(heal,state.health),hurt=state.health.current<state.health.max||effects.some(e=>e.type==='condition_remove');
        step('use:'+key,'use',heal==='salve'?'Apply: ':'Drink: ',heal==='salve'?'Aplícate: ':'Bebe: ',heal==='salve'?10:1,heal==='salve'?{en:'The salve goes on cool. The pain eases.',es:'El ungüento entra frío. El dolor afloja.'}:{en:'You drain the draught. Warmth runs to where it hurts.',es:'Apuras la poción. El calor corre hacia donde duele.'},[{type:'item_remove',item:key,qty:1},...effects],hurt?{}:{available:false,reason:'not_hurt'});
      }
      const each=saleOffer(state,it);
      if(each)for(const qty of it.qty>1?[1,it.qty]:[1])add({id:'sell:'+key+(qty>1?':all':''),kind:'sell',item:key,minutes:10,dealStage:'pack',label:{en:'Sell'+(qty>1?' all '+qty:'')+': '+n.en+' (+'+checkoutMoney(each*qty,'en')+')',es:'Vende'+(qty>1?' las '+qty+' unidades':'')+': '+n.es+' (+'+checkoutMoney(each*qty,'es')+')'},
        outcome:{text:{en:'Sold'+(qty>1?' ('+qty+')':'')+': '+n.en+'. '+checkoutMoney(each*qty,'en')+' in your purse.',es:'Vendido'+(qty>1?' ('+qty+')':'')+': '+n.es+'. '+checkoutMoney(each*qty,'es')+' a tu bolsa.'},effects:[{type:'sale',item:key,qty,bits:each*qty}]}});
      if(quest||it.details?.kind==='krysta')continue;
      for(const p of people)step('give:'+key+':'+p.id,'give','Give ','Entrega ',1,{en:'You hand it to '+p.name.en+': '+n.en+'.',es:'Se lo entregas a '+p.name.es+': '+n.es+'.'},[{type:'item_remove',item:key,qty:1},{type:'npc_item',npc:p.id,name:{en:n.en,es:n.es},qty:1},{type:'npc_memory',npc:p.id,text:('The player gave me: '+n.en).slice(0,150)+' (turn '+(state.history.turns+1)+').'}],{npc:p.id,label:{en:'Give to '+p.name.en+': '+n.en,es:'Dale a '+p.name.es+': '+n.es}});
      step('drop:'+it.id,'drop','Discard: ','Desecha: ',1,{en:'You set aside one '+n.en.toLowerCase()+'.',es:'Dejas un objeto: '+n.es+'.'},[{type:'item_remove',item:key,qty:1}]);
    }
  }
  // Healers of the Price List: a physician in Goldwind, a village healer elsewhere, a surgeon in the great ports for
  // real wounds. Prices are the published lower bound; how much each one mends is a game rule.
  function healerActions(state,add){
    const place=world.entry(here(state).placeId),h=state.health,port=here(state).placeId;
    if(activeShop(state)||activeInn(state)||privateScene(state)||!world.tradesIn(port,'Food and drink')||!place)return;
    if(h.current>=h.max&&!h.conditions.some(c=>['bruised','wounded'].includes(c)))return;
    const offer=(id,re,how,minutes,en,es,text)=>{const row=world.lore.economy.priceList.find(x=>x.section.en==='Healing'&&re.test(x.item.en)),price=row?.bits[0]?.[0];if(!price)return;
      const effects=[...healingEffects(how,h)];if(!effects.length)return;
      add({id:'healer:'+id,kind:'service',price,minutes,dealStage:'pack',available:state.purse.bits>=price,reason:state.purse.bits>=price?null:'purse',label:{en:'See '+en+' ('+checkoutMoney(price,'en')+')',es:'Acude a '+es+' ('+checkoutMoney(price,'es')+')'},outcome:{text,effects:[{type:'bits',delta:-price,why:'healing'},...effects]}});};
    if(port==='goldwind')offer('physician',/^A physician in Goldwind/i,'lesser',60,'a physician','un médico',{en:'The physician cleans, stitches and binds, and says little. You leave steadier than you came.',es:'El médico limpia, cose y venda, y habla poco. Sales con el paso más firme.'});
    else offer('village',/^A village healer/i,'salve',45,'the local healer','la curandera del lugar',{en:'Strong hands, a bitter poultice, a clean bandage. The ache lets go.',es:'Manos fuertes, un emplasto amargo, una venda limpia. El dolor suelta.'});
    if(h.conditions.includes('wounded')&&world.tradesIn(port,'Arms, armor, and firearms'))offer('surgeon',/^A surgeon/i,'greater',180,'a surgeon','un cirujano',{en:'It takes three hours and a strap to bite on. When it is over, the wound is closed.',es:'Son tres horas y una correa que morder. Cuando termina, la herida está cerrada.'});
  }
  function healerRequest(state,offered,raw){
    const t=folded(raw).replace(/[.!¡]+$/u,'').trim(),m=t.match(/^(pago (?:al?|por)(?: la)?|le pago (?:al?)(?: la)?|i pay(?: for)?|busco|necesito|quiero ver|quiero|voy|voy a ver|acudo|llamo|i need|i look for|i see|i go to|i want) ?(?:al?|to)? ?(?:un|una|el|la|a|the)? ?(medico|curandera|curandero|huesero|sanador|sanadora|cirujan[oa]|physician|doctor|healer|bonesetter|surgeon)$/u);
    if(!m)return null;
    const list=offered.filter(a=>a.id.startsWith('healer:')),surgeon=/^(?:cirujan|surgeon)/u.test(m[2]),a=surgeon?list.find(x=>x.id==='healer:surgeon'):list.find(x=>x.id!=='healer:surgeon');
    if(!a)return null;
    if(a.available&&/pago|pay/u.test(m[1]))return {...a,packed:true};
    const price=l=>checkoutMoney(a.price,l);
    return {id:'look:healer',kind:'look',minutes:0,dealStage:'pack',packed:true,label:{en:'Ask for a healer',es:'Pregunta por un sanador'},outcome:{text:a.available?{en:'There is someone who can see you now, for '+price('en')+'. Nothing has been charged.',es:'Hay quien puede atenderte ahora, por '+price('es')+'. No se ha cobrado nada.'}:{en:'It costs '+price('en')+', more than you carry.',es:'Cuesta '+price('es')+', más de lo que llevas.'},effects:[]}};
  }
  // "I draw my dagger", "me quito las botas", "vendo la cuerda por dos olas": one clear act on one thing owned.
  function packRequest(state,offered,raw){
    const t=folded(raw).replace(/[.!¡]+$/u,'').trim(),open=state.history.sellOffer;
    const note=(en,es,more={})=>({id:'look:pack',kind:'look',minutes:0,dealStage:'pack',packed:true,label:{en:'Check your pack',es:'Revisa tu mochila'},outcome:{text:{en,es},effects:[]},...more});
    const ready=(id)=>{const a=offered.find(x=>x.id===id&&x.available);return a?{...a,packed:true}:null;};
    if(open?.turn===state.history.turns&&/^(?:si|yes|vale|ok|acepto|trato hecho|deal|de acuerdo|i accept|i agree|sold|vendido|hecho|done|sell it|vendelo|vendela|lo vendo|la vendo|los vendo|las vendo)(?:,? (?:trato hecho|deal|gracias|thanks|lo vendo|la vendo))?$/u.test(t))return ready('sell:'+open.item+(open.all?':all':''));
    const x=readPack(raw,state.inventory,npcsHere(state).filter(n=>n.met||n.status==='companion'));
    if(!x)return null;
    const key=itemKey(x.item),n=x.item.name,slot=slotOf(x.item);
    if(x.act==='equip'||x.act==='stow'){
      if(!slot||slot==='outfit')return null;
      return ready(x.act+':'+key)||(x.act==='equip'?note('You already have it on you: '+n.en+'.','Ya lo llevas: '+n.es+'.'):note('It is already in your pack: '+n.en+'.','Ya está en tu mochila: '+n.es+'.'));
    }
    if(x.act==='use'){
      if(!healingOf(x.item))return null;
      return ready('use:'+key)||note('You are not hurt. You keep it: '+n.en+'.','No estás herido. Lo conservas: '+n.es+'.');
    }
    if(x.item.details?.kind==='krysta')return null;
    if(x.act==='give')return ready('give:'+key+':'+x.npc)||note('That one stays with you: '+n.en+'.','Eso se queda contigo: '+n.es+'.');
    const each=saleOffer(state,x.item),qty=x.all?x.item.qty:1,total=each*qty;
    // Restored or personal belongings have no published price; bargaining over them belongs to the story.
    if(!each)return x.item.itemId?note('Nobody here deals in that. You keep it: '+n.en+'.','Aquí nadie compra eso. Lo conservas: '+n.es+'.'):null;
    const asked=x.price?coinAmounts(x.price)[0]:null;
    if(asked!=null&&asked<=total)return ready('sell:'+key+(qty>1?':all':''));
    return note('They offer '+checkoutMoney(total,'en')+' for it: '+n.en+(qty>1?' ×'+qty:'')+'. Sell it?','Te ofrecen '+checkoutMoney(total,'es')+': '+n.es+(qty>1?' ×'+qty:'')+'. ¿Lo vendes?',{sellQuote:{item:key,all:qty>1}});
  }
  function packView(state,offered){
    const on=equippedOf(state),worn=outfitState(state).worn,held=new Set([...Object.values(on),worn].filter(Boolean));
    return {slots:SLOTS.map(s=>({id:s.id,name:s.name,item:s.id==='outfit'?worn:on[s.id]})),
      items:Object.fromEntries(state.inventory.map(it=>{const key=itemKey(it);return [it.id,{key,slot:slotOf(it),on:held.has(key),category:categoryOf(it,world.item(it.itemId)?.section.en,questItem(state,it)),
        actions:offered.filter(a=>a.item===key&&PACK_KINDS.includes(a.kind)||a.id==='change:'+key||a.id==='consume:'+key).map(a=>a.id)}]}))};
  }
  function consumeActions(state,add){
    for(const it of state.inventory){
      const mode=consumable(it);if(!mode||it.qty<1)continue;
      const name=it.name,key=itemKey(it),en=mode==='eat'?'Eat':'Drink',es=mode==='eat'?'Come':'Bebe';
      add({id:'consume:'+key,kind:'consume',consumeMode:mode,item:key,minutes:mode==='eat'?10:5,label:{en:en+': '+name.en,es:es+': '+name.es},outcome:{text:{en:'You '+mode+' one unit of '+name.en+'.',es:'Consumes una unidad de '+name.es+'.'},effects:[{type:'item_remove',item:key,qty:1}]}});
    }
  }
  // The meal belongs to the recipient, not the player's inventory. Its price
  // comes from the same local market as other meals. Both parts of a shared
  // breakfast commit together, or neither does.
  function companionMealActions(state,add){
    const row=world.marketAt(state.location.placeId).find(it=>/^a common-table meal/i.test(it.name.en));
    if(!row||!Number.isInteger(row.price)||row.price<1)return;
    const ration=state.inventory.find(i=>i.localId==='gear:rations'&&i.qty>0);
    for(const n of npcsHere(state).filter(n=>n.met||n.status==='companion')){
      for(const ownRation of [false,true]){
        if(ownRation&&!ration)continue;
        const price=row.price;
        add({id:'meal:'+(ownRation?'with-ration:':'for:')+n.id,kind:'buy',npc:n.id,mealFor:n.id,ownRation,price,minutes:15,
          available:state.purse.bits>=price,reason:state.purse.bits<price?'purse':null,marketResult:'paid',
          label:{en:'Buy a meal for '+n.name.en+(ownRation?' and eat your own ration':'')+' · '+price+' Bits',es:'Compra comida para '+n.name.es+(ownRation?' y come tu propia ración':'')+' · '+price+' Olas'},
          outcome:{text:{en:'You pay '+price+' Bits for a common-table meal served to '+n.name.en+'.'+(ownRation?' You eat one of your own travel rations.':''),
            es:'Pagas '+price+' Olas por una comida de mesa común servida a '+n.name.es+'.'+(ownRation?' Comes una de tus propias raciones de viaje.':'')},
            effects:[{type:'bits',delta:-price,why:'purchase'},...(ownRation?[{type:'item_remove',item:itemKey(ration),qty:1}]:[]),
              {type:'npc_memory',npc:n.id,text:state.language==='es'?'El jugador me compró una comida.':'The player bought me a meal.'}]}});
      }
    }
  }
  function resolveCompanionMeal(state,offered,text){
    const order=parseMealOrder(text);
    if(!order)return null;
    const fail=(en,es,fallback=null)=>({offer:null,fallback,message:{en,es}});
    const present=npcsHere(state).filter(n=>n.met||n.status==='companion');
    const pronoun=/^(?:her|him|them|ella|el)$/u.test(order.recipient);
    const hits=present.filter(n=>pronoun?n.id===state.history.focus:[n.name.en,n.name.es,n.name.en.split(' ')[0],n.name.es.split(' ')[0]].some(name=>folded(name)===order.recipient));
    if(hits.length!==1)return fail('The meal recipient is not uniquely identified and present here. Nothing was charged.','No hay un destinatario identificado y presente aquí. No se descontó nada.');
    const n=hits[0],single=offered.find(a=>a.id==='meal:for:'+n.id);
    if(!single)return fail('There is no common-table meal offered here. Nothing was charged.','Aquí no se ofrece una comida de mesa común. No se descontó nada.',offered.find(a=>a.available&&a.id==='lodging:leave')?.id||null);
    if(!single.available)return fail('A meal for '+n.name.en+' costs '+single.price+' Bits. You have '+state.purse.bits+'. Nothing was charged.','Una comida para '+n.name.es+' cuesta '+single.price+' Olas. Tienes '+state.purse.bits+'. No se descontó nada.');
    const offer=order.ownRation?offered.find(a=>a.id==='meal:with-ration:'+n.id&&a.available):single;
    if(!offer)return fail('You have no travel ration to eat. Nothing was charged or consumed. You can still confirm a meal just for '+n.name.en+'.','No tienes una ración de viaje para comer. No se descontó ni consumió nada. Puedes confirmar una comida solo para '+n.name.es+'.',single.id);
    return {offer,message:{en:'A meal for '+n.name.en+' costs '+offer.price+' Bits.'+(order.ownRation?' You will also eat one of your own travel rations.':'')+' Nothing has been charged yet. Confirm the action below to proceed.',
      es:'Una comida para '+n.name.es+' cuesta '+offer.price+' Olas.'+(order.ownRation?' También comerás una de tus propias raciones de viaje.':'')+' Todavía no se ha descontado nada. Confirma la acción de abajo para continuar.'}};
  }

  // The catalog is authoritative, not the narrator's truncated choices. A
  // clothing lead gives concrete alternatives even if the request uses a
  // descriptive name the Price List does not have.
  const clothingWords=/\b(?:clothes|clothing|outfits?|attire|garments?|shirts?|trousers|pants|jerkins?|collars?|cuffs?|tailor|boots?|coats?|suits?|dress(?:es)?|gowns?|ropa|conjuntos?|vestimenta|atuendos?|camisas?|pantalones?|jubones?|sastre|costurera|botas?|abrigos?|vestidos?|trajes?)\b/u;
  // Clothes are in half the scenes of a story. Shopping is a trade word next to them, or wanting, needing or looking
  // for a garment that is nobody's yet; "I want to take off my coat" or "she wears a red dress" is the scene itself.
  const tradeWords=/\b(?:buy|buying|purchase|shop|shops|shopping|store|stalls?|sell|sells|selling|seller|sellers|vendors?|market|tailors?|dressmaker|boutique|for sale|price|prices|cost|costs|how much|compr\w*|tiendas?|puestos? de|mercado|vend(?:e|en|es|er|edor\w*)|venden|sastre\w*|modista|costurera|precios?|cuest\w*|a la venta)\b/u;
  const wantsOne=new RegExp('\\b(?:i want|we want|i need|we need|need|looking for|look for|search for|find|get|show me|show us|quiero|queremos|quisiera|necesit\\w+|busc\\w+|consig\\w+|conseguir\\w*|muestr\\w+|ensena\\w*|do you have|tienes?|tienen)\\s+(?!(?:to|that|que|a)\\b)(?:(?!(?:my|your|his|her|their|our|mi|mis|tu|tus|su|sus|nuestr[oa]s?|to|that|que|a|with|con|la|el|the)\\b)[\\p{L}]+\\s+){0,3}?'+clothingWords.source.replace(/^\\b/,''),'u');
  // Somebody's own clothes, or taking them off, is a scene. The garment and the shopping have to be in
  // the same breath: "I need something from you" and "her shirt" two lines apart are not a visit to a tailor.
  const worn=/\b(?:(?:tu|tus|su|sus|mi|mis|your|his|her|their|my)\s+(?:\p{L}+\s+)?(?:clothes|clothing|outfits?|shirts?|trousers|pants|jerkins?|collars?|cuffs?|boots?|coat|suits?|dress(?:es)?|ropas?|camisas?|pantalones?|jubon(?:es)?|botas?|abrigos?|vestidos?|trajes?)|(?:quit|desabroch|desaboton|desnud|desvist|arranc|desgarr)\p{L}*|undress\p{L}*|unbutton\p{L}*|unlac\p{L}*|(?:take|takes|taking|slip|pull|peel) (?:it |them |off |\p{L}+ )*off)\b/u;
  // "Algo que traje conmigo" is something brought, not a suit.
  const clothingTopic=text=>folded(text).replace(/\b(que|lo|la|los|las|le|te|me|se|yo|no|ya|nos) traje\b/gu,'$1 ').split(/[*"“”«».!?¿¡…;\n]+/u).some(part=>{
    // A tailor mentioned in passing ("the tailor can come later") sells nothing; one looked for does.
    const goods=part.replace(/\b(?:tailors?|sastres?|costureras?)\b/gu,' '),seeks=wantsOne.test(part.replace(/\b(want|need|for|find|get|have|me|us) an? /gu,'$1 '));
    return clothingWords.test(part)&&!worn.test(part)&&(seeks||tradeWords.test(part)&&(clothingWords.test(goods)||/\b(?:where|donde|hay|is there|any)\b/u.test(part)));
  });
  const offerName=a=>(a.good?world.good(a.good)?.name:null)||world.item(a.item).item;
  const clothingOffers=offered=>offered.filter(a=>a.kind==='buy'&&a.item&&world.item(a.item)?.section.en==='Clothing').sort((a,b)=>a.price-b.price);
  // Public interiors are save-local encounters anchored to real districts.
  // A shopkeeper is only present inside their own interior, even in the same district.
  const venueKeeperAt=(state,kind)=>Object.values(state.npcs).find(n=>n.shopKind===kind&&n.placeId===state.location.placeId&&(n.siteId??null)===(state.location.siteId??null)&&n.status!=='gone');
  const shopKeeperAt=state=>venueKeeperAt(state,'clothing');
  const ARMS='Arms, armor, and firearms',VENUE_KEY={inn:'publicInn',clothing:'clothingShop',arms:'armory'};
  const sellsArms=state=>world.tradesIn(state.location.placeId,ARMS);
  const activeVenue=(state,kind)=>{const n=state.npcs[state.history[VENUE_KEY[kind]]];return !privateScene(state)&&n?.shopKind===kind&&n.placeId===state.location.placeId&&(n.siteId??null)===(state.location.siteId??null)&&n.status==='present'?n:null;};
  const activeShop=state=>activeVenue(state,'clothing');
  const activeInn=state=>activeVenue(state,'inn');
  const activeArmory=state=>activeVenue(state,'arms');
  const publicKeeper=state=>activeShop(state)||activeInn(state)||activeArmory(state);
  const interiorName=state=>publicKeeper(state)?.venueName||(activeShop(state)?{en:'Clothing shop',es:'Tienda de ropa'}:activeInn(state)?{en:'Inn / tavern',es:'Posada / taberna'}:activeArmory(state)?{en:'Armory',es:'Armería'}:storyHere(state)?.name||null);
  // The landlord's, the old warehouse: somewhere in this district that only the story knows.
  const storyHere=state=>{const p=state.history.storyPlace;return p&&sameSpot(state,p)&&!publicKeeper(state)&&!privateScene(state)?p:null;};
  const clearPublicInterior=state=>{delete state.history.clothingShop;delete state.history.publicInn;delete state.history.armory;};
  const hasLocalInn=state=>Boolean(world.lodgingAt(state.location.placeId)||world.privateRoomAt(state.location.placeId)||world.marketAt(state.location.placeId).some(it=>it.section.en==='Food and drink'));
  // Extract an actual movement or an order to a present companion. A question
  // asking where a business is, a farewell alone, or a future plan is not travel.
  function shopRequest(state,offered,text){
    if(state.status!=='active'||privateScene(state))return null;
    const raw=folded(text).replace(/[’]/g,"'").replace(/^[*\s"“«]+|[.!*\s"”»]+$/gu,'');
    const people=npcsHere(state),matchPerson=name=>people.filter(n=>[n.name.en,n.name.es,n.name.en.split(' ')[0]].some(v=>folded(v)===name));
    const addressed=raw.match(/^([^,!:]{1,60})[,!:]\s*(.+)$/u);
    const indirect=raw.match(/^(?:i (?:ask|tell) |(?:le (?:digo|pido)|digo|pido) a )(.+?) (?:to |que )(.+)$/u);
    const loose=people.filter(n=>state.party.companions.includes(n.id)).flatMap(n=>[...new Set([folded(n.name.en),folded(n.name.es),folded(n.name.en.split(' ')[0])])].filter(name=>raw.startsWith(name+' '))).sort((a,b)=>b.length-a.length)[0];
    const named=addressed||indirect||(loose?[raw,loose,raw.slice(loose.length).trim()]:null),who=named?matchPerson(named[1]):[];
    const guide=who.length===1&&state.party.companions.includes(who[0].id)?who[0]:!named?people.find(n=>n.id===state.history.focus&&state.party.companions.includes(n.id))||null:null;
    let t=who.length===1?named[2]:raw;
    // Strip stage directions, not quoted hypotheticals or another person's orders.
    // "Nell y yo entramos a la posada": the player is one of them.
    t=t.replace(/^[*\s¿]+|[.!*\s]+$/gu,'').replace(/^(?:[\p{L}'’-]+(?: [\p{L}'’-]+)? (?:y|and) (?:yo|i)|(?:yo|i) (?:y|and) [\p{L}'’-]+|(?:y|and) (?:yo|i)|(?:los|las) dos|both of us) /u,'').replace(/^(?:okay|ok|vale|bien|alright|perfecto)[,! ]+/u,'').replace(/^(?:please|por favor)[, ]+/u,'').trim();
    const judgment=notAnAct(text);
    const polite=guide&&judgment==='question'&&/^(?:can you|could you|would you|puedes|podrias|nos llevas|me llevas)\b/u.test(t)&&!/\b(?:if|maybe|later|tomorrow|quizas|manana|mas tarde|si)\b/u.test(t);
    if(judgment&&!(judgment==='speech'&&Boolean(guide))&&!polite)return null;
    t=t.replace(/^[¿]+|[?]+$/gu,'').replace(/^(?:can you|could you|would you|puedes|podrias)\s+/u,'').replace(/^(?:please|por favor)[, ]+/u,'');
    const get=id=>offered.find(a=>a.id===id&&a.available);
    const current=publicKeeper(state),leave=get('shop:leave');
    // The last explicit clause may follow thanks or a farewell; never require the
    // player to repeat the exact name of the premises. A goodbye alone is not an exit.
    const exit=/^(?:(?:i|we) )?(?:leave(?: (?:the|this) (?:clothing shop|shop|store|inn|tavern|armou?ry|premises|building))?|exit(?: (?:the|this) (?:clothing shop|shop|store|inn|tavern|armou?ry|premises|building))?|(?:step|walk|head|go) (?:outside|out(?: of (?:the|this) (?:shop|store|inn|tavern|building))?)|(?:salgo|salimos|salir)(?: (?:del local|de la (?:tienda(?: de ropa)?|posada|taberna|sastreria|armeria)|a la calle|afuera))?|(?:nos vamos|me voy)(?: (?:del local|de la (?:tienda|posada|taberna)|a la calle))?|vamonos|let's go (?:outside|out))(?: together| juntos| juntas)?$/u;
    const clauses=t.split(/(?:[;.]+|\s+(?:and then|and|then|y luego|y|luego|despues)\s+|,\s*)/gu).map(x=>x.trim().replace(/^[*"“«]+|[.*"”»]+$/gu,'').trim()).filter(Boolean);
    if(current&&leave&&(exit.test(t)||clauses.length>1&&exit.test(clauses.at(-1))))return leave;
    const travel=/^(?:(?:i|we) (?:want to |will )?|i'll |let(?:'s| us) |(?:yo |nosotros )?|quiero |vamos a |vayamos a )?(?:go (?:back )?to|head to|walk (?:to|into)|step into|enter|visit|find|look for|return to|take (?:me|us) to|llevame a|llevanos a|voy a|vamos a|ir a|vayamos a|vamonos a|entro (?:a|en)|entramos (?:a|en)|entrar (?:a|en)|buscar|busco|buscamos|llego a|llegamos a|regreso a|regresamos a|regresar a|regresemos a|volvemos a|volver a|volvamos a|vuelvo a|entremos (?:a|en)|nos vamos a|we return to|we go back to|(?:walk|head|go|get) back (?:in)?to)\s+(.+)$/u;
    const lead=guide?t.match(/^(?:take|lead|guide|escort|bring) (?:me|us) (?:to|into)\s+(.+)$|^(?:show (?:me|us) the way to)\s+(.+)$|^(?:(?:nos|me) (?:lleve|lleves|lleva|llevas|guie|guias|acompanes)|llevanos|llevame|llevenos|llevarnos|llevarme|guianos|guiame|acompananos|acompaname)\s+(?:a|al|hasta)\s+(.+)$/u):null;
    const target=(lead?.slice(1).find(Boolean)||t.match(travel)?.[1]||(guide&&named?t.match(/^(?:to|a|al|hasta)\s+(.+)$/u)?.[1]:null)||'').trim();
    if(!target)return null;
    const innNoun=/^(?:(?:the|an|a|our|la|una|mi|nuestra|al|el) )?(?:(?:nice|good|nearby|local|decent|buena|cercana|decente) )?(?:inn|tavern|posada|taberna)\b/u;
    const specific=/\b(?:clothes shop|clothing (?:shop|store|seller|vendor)|clothing market|(?:dress|gown|coat|boot|shoe) (?:shop|store)|tailor(?:'s)?|dressmaker|bootmaker|shoemaker|cobbler|boutique|tienda de (?:ropa|vestidos|trajes|abrigos|botas|moda)|sastreria|sastre|costurera|modista|zapater(?:ia|o)|vendedor de ropa)\b/u;
    const arms=/\b(?:armou?ry|armou?rer(?:'s)?|weapons? ?smith(?:'s)?|sword ?smith|(?:weapons?|arms|armou?r|sword|blade) (?:shop|store|dealer|seller|market|merchant)|armeria|armero|tienda de (?:armas|espadas|armaduras)|(?:herrero|herreria|forja) de (?:armas|espadas)|vendedor de armas|espadero)\b/u;
    const other=/^(?:(?:the|a|an|la|el|una|un) )?(?:other|next|another|different|otra|otro|siguiente|proxima|proximo) (?:shop|store|place|stop|tienda|local|lugar|parada)\b|^(?:there|alli|alla|ahi|a donde dijiste|al otro lugar)$/u;
    // Never use the last clothing purchase as a destination. Resolve an
    // anaphoric guide request only from an unambiguous latest inn lead.
    const previous=guide?[guide.lastExchange?.player,guide.lastExchange?.reply,state.history.lastExchange?.reply].filter(Boolean).join(' '):'';
    const innLead=other.test(target)&&/\b(?:inn|tavern|posada|taberna)\b/u.test(folded(previous))&&!/\b(?:another|other|different|otra|otro) (?:inn|tavern|posada|taberna)\b/u.test(folded(previous));
    const guideText=offer=>offer&&guide?{...offer,guide:guide.id}:offer;
    // Exact chart destinations take precedence over categories (e.g. named venues).
    const destination=exactSite(state,target,offered);
    const hereSite=world.siteOf(state.location.placeId,state.location.siteId);
    if(current&&leave&&hereSite&&[hereSite.id.replace(/-/g,' '),hereSite.name?.en,hereSite.name?.es,hereSite.label?.en,hereSite.label?.es].some(v=>v&&normTarget(v)===normTarget(target)))return guideText(leave);
    if(destination&&(guide||current)){
      const site=world.siteOf(state.location.placeId,destination.id.slice(5));
      const label=site.name||site.label;
      return guideText({...destination,sceneRoute:true,outcome:{...destination.outcome,text:{en:(guide?guide.name.en+' leads the way. ':'')+'You arrive at '+label.en+'.',es:(guide?guide.name.es+' te guía. ':'')+'Llegas a '+label.es+'.'}}});
    }
    if(innNoun.test(target)||innLead){
      if(activeInn(state))return guideText({id:'look:inn-arrived',kind:'look',minutes:0,sceneRoute:true,label:{en:'You are already at the inn',es:'Ya estás en la posada'},outcome:{text:{en:'You are already inside the inn. The innkeeper is at the counter; you may ask about rooms, food or drink.',es:'Ya estás dentro de la posada. El encargado está en el mostrador; puedes preguntar por cuartos, comida o bebida.'},effects:[]}});
      const inn=get('shop:inn');
      if(inn)return guideText(inn);
      return guideText({...(current&&leave?leave:{id:'look:inn-unavailable',kind:'look',minutes:0,label:{en:'Find an inn',es:'Busca una posada'}}),sceneRoute:true,outcome:{text:{en:(current?'You step outside. ':'')+'There is no inn offer in this port. Choose a known destination.',es:(current?'Sales a la calle. ':'')+'No hay una posada disponible en este puerto. Elige un destino conocido.'},effects:[]}});
    }
    // A bare "the shop" is allowed only as an immediate follow-up to
    // an explicit clothing browse, never based on a previous exit or purchase.
    const browseFollowup=state.history.recent.at(-1)?.action==='look:clothing'&&/^(?:the|a|la|una) (?:shop|store|tienda)$/u.test(target);
    if(!activeShop(state)&&(specific.test(target)||browseFollowup)&&!other.test(target))return guideText(get('shop:clothing'))||null;
    if(!activeArmory(state)&&arms.test(target)&&!other.test(target))return guideText(get('shop:arms'))||null;
    if(guide&&other.test(target)){
      return guideText({...(current&&leave?leave:{id:'look:guide-destination',kind:'look',minutes:0,label:{en:'Choose the next destination',es:'Elige el próximo destino'}}),sceneRoute:true,marketChoices:[...offered.filter(a=>a.id==='shop:inn'||a.kind==='move').map(a=>a.id)],outcome:{text:{en:(current?'You step out into the street. ':'')+guide.name.en+' turns to you. “Which place next? The inn, or another district?”',es:(current?'Sales a la calle. ':'')+guide.name.es+' se vuelve hacia ti. “¿Adónde vamos ahora? ¿A la posada o a otro distrito?”'},effects:[]}});
    }
    return null;
  }
  function clothingLead(state,offered,text){
    if(!clothingTopic(text)||notAnAct(text)==='negation')return null;
    const rows=clothingOffers(offered);
    const list=lang=>rows.map(a=>offerName(a)[lang]+' — '+spokenPrice(a.price,lang)).join('; ');
    const exit=offered.find(a=>a.available&&(a.id==='lodging:leave'||a.id.startsWith('home:leave:')));
    return {id:'look:clothing',kind:'look',minutes:0,marketResult:'browse',
      marketChoices:[...offered.filter(a=>a.id==='shop:clothing'&&a.available).map(a=>a.id),...rows.filter(a=>a.available).map(a=>a.id),...(exit?[exit.id]:[])],
      label:{en:'Browse the clothing stalls',es:'Mira los puestos de ropa'},
      outcome:{text:rows.length&&!activeShop(state)&&/\b(?:where|find|look for|donde|busc\w*)\b/u.test(folded(text))?{en:'A clothing shop is within reach in this district. You can go inside and speak with the shopkeeper.',es:'Hay una tienda de ropa cerca, en este distrito. Puedes entrar y hablar con el encargado.'}:rows.length?{en:'The local clothing sellers have these ready-made offers: '+list('en')+'. Choose an outfit or ask for an exact quote. No money has changed hands.',
        es:'Los vendedores de ropa ofrecen estas prendas listas para llevar: '+list('es')+'. Elige un conjunto o pide un precio concreto. No ha cambiado de manos ninguna moneda.'}:
        {en:exit?'You are in a private interior. Return outside to reach the town’s sellers.':'There is no clothing market recorded for this port. No purchase was made.',
         es:exit?'Estás en un interior privado. Sal para acceder a los vendedores de la ciudad.':'No hay un mercado de ropa registrado en este puerto. No se realizó ninguna compra.'},effects:[]}};
  }
  function checkoutMoney(bits,lang){
    const units=lang==='es'?[[1000,'Orsal','Orsales'],[100,'Ancla','Anclas'],[10,'Marea','Mareas'],[1,'Ola','Olas']]:[[1000,'Orsal','Orsals'],[100,'Anchor','Anchors'],[10,'Tide','Tides'],[1,'Bit','Bits']];
    return units.flatMap(([unit,one,many])=>{const qty=Math.floor(bits/unit);bits%=unit;return qty?[qty+' '+(qty===1?one:many)]:[];}).join(' + ');
  }
  function checkoutWithTip(state,result,tip){
    if(!tip)return result;
    const vendor=activeShop(state);
    if(!vendor||vendor.id!==tip.npc||!Number.isSafeInteger(tip.bits)||tip.bits<=0||tip.bits>LIMITS.bits||result?.kind!=='buy'||result.price+tip.bits>state.purse.bits)return null;
    const total=result.price+tip.bits;
    const tipLabel={en:'Tip '+vendor.name.en+' ('+checkoutMoney(tip.bits,'en')+')',es:'Propina para '+vendor.name.es+' ('+checkoutMoney(tip.bits,'es')+')'};
    const tipFact={en:'You leave '+checkoutMoney(tip.bits,'en')+' as a tip for '+vendor.name.en+'.',es:'Dejas '+checkoutMoney(tip.bits,'es')+' de propina para '+vendor.name.es+'.'};
    const steps=[{id:result.id,kind:'buy',label:result.label,bits:-result.price,minutes:result.minutes,fact:result.outcome.text},{id:'tip:'+vendor.id,kind:'tip',label:tipLabel,bits:-tip.bits,minutes:0,fact:tipFact}];
    return {...result,price:total,checkoutTip:tip,checkoutSteps:steps,shopPayment:true,label:{en:result.label.en+' + tip',es:result.label.es+' + propina'},
      outcome:{text:{en:result.outcome.text.en+' '+tipFact.en+' Total paid: '+checkoutMoney(total,'en')+'.',es:result.outcome.text.es+' '+tipFact.es+' Total pagado: '+checkoutMoney(total,'es')+'.'},
        effects:[...result.outcome.effects,{type:'bits',delta:-tip.bits,why:'tip'},{type:'npc_memory',npc:vendor.id,text:'Received a voluntary tip of '+tip.bits+' Bits after a purchase (turn '+(state.history.turns+1)+').'}]}};
  }

  function marketRequest(state,offered,text,{tipOverride}={}){
    const vendor=activeShop(state);
    if(vendor){const named=folded(text).match(/^([^,]{1,120}),\s*(.+)$/u);if(named&&[vendor.name.en,vendor.name.es,vendor.name.en.split(' ')[0],'shopkeeper','encargado','encargada','sir','senor','senora'].some(n=>folded(n)===named[1]))text=named[2];}
    const t=folded(text).replace(/^[*"“¿¡«]+|[.!?*"”»]+$/gu,'').trim();
    const ordered=/^(?:yes[, ]+|si[, ]+)?(?:i (?:order|ask for|will have|would like)|i'll have|i'd like|order|pido|me pido|ordeno|nos trae|me trae|traiganos|traigame)\s+/u.test(t);
    // "Le compro un vestido a Didi por 2 Anclas": whom it is for and what the player means to pay are read apart.
    const forWhom=/^(?:yes[, ]+|si[, ]+)?(?:(?:le|les|te|nos|me)\s+(?:compro|quiero comprar|voy a comprar)|(?:quiero|voy a) comprar(?:le|les|te|nos|me)|i(?:'ll| will)? (?:buy|get) (?:her|him|them|us|me|you)\b)/u.test(t);
    const buy=(forWhom?t.replace(/^(yes[, ]+|si[, ]+)?(?:le|les|te|nos|me)\s+(?=compro|quiero|voy)/u,'$1').replace(/\bcomprar(?:le|les|te|nos|me)\b/u,'comprar').replace(/\b(buy|get) (?:her|him|them|us|me|you)\b/u,'buy'):t).match(/^(?:yes[, ]+|si[, ]+)?(?:i (?:buy|purchase|will buy|would like to buy|want to buy|take|will take|order|ask for|will have|would like)|i'll (?:buy|take|have)|i'd like|buy|order|compro|comprar|quiero comprar|voy a comprar|me llevo|lo compro|la compro|los compro|las compro|pido|me pido|ordeno|nos trae|me trae|traiganos|traigame)\s*(.*)$/u);
    const quote=t.match(/^(?:how much (?:is|are|for)|how much (?:does|do)|what is the price of|cuanto (?:cuesta|cuestan|sale)|cual es el precio de)\s+(.+?)(?: cost)?$/u);
    const change=t.match(/^(?:i (?:change|put on|wear)|i'll (?:change|put on)|change|me cambio|me pongo|me visto|cambio de ropa)\b(.*)$/u);
    const tail=/\s*(?:and (?:i )?(?:change|put (?:it|them) on|put on|wear)|y (?:me )?(?:(?:lo|la|los|las) )?(?:cambio|pongo|visto))\b.*$/u;
    const fail=(en,es)=>({id:'look:market',kind:'look',minutes:0,label:{en:'Clarify the request',es:'Aclara la petición'},outcome:{text:{en,es},effects:[]},marketResult:'unresolved'});
    const takeOnly=!!buy&&/^(?:yes[, ]+)?(?:i (?:take|will take)|i'll take)\b/.test(t);
    const alternative=()=>{
      // Descriptive full-outfit requests can receive a concrete comparable
      // without inventing color, fabric, tailor services or a price. A quote
      // is explicitly a category offer, not an automatic substitute.
      if((buy||quote)&&!change&&!['hypothetical','negation'].includes(notAnAct(text))){
        const requested=buy?.[1]||quote?.[1]||'';
        const outfit=/\b(?:outfit|clothes|clothing|attire|ropa|atuendo|conjunto|vestimenta)\b/u.test(requested)
          ||/\b(?:shirt|camisa)\b/u.test(requested)&&/\b(?:trousers|pants|pantalon(?:es)?)\b/u.test(requested);
        const style=/\b(?:fine|elegant|formal|fancy|tailored|smart|nice|black|white|silk|linen|elegante|formal|fino|fina|negro|negra|blanco|blanca|seda|lino)\b/u.test(requested);
        const restricted=/\b(?:reefpurple|kin-knit|purple|purpura|enchanted|magic|magical|magia|encantad[oa]|armor|armadura|boots?|botas?|coats?|abrigos?|dresses?|vestidos?|two|three|dos|tres|[0-9]+)\b/u.test(requested);
        // The comparable can itself be ambiguous in this market. Fall back
        // to the local list rather than asking for the same quote again.
        if(t!=='how much are fine clothes'&&outfit&&style&&!restricted&&clothingOffers(offered).some(a=>/^Clothes fit for the Turning$/i.test(world.item(a.item).item.en))){
          const comparable=marketRequest(state,offered,'How much are fine clothes?');
          if(comparable?.quote){
            comparable.outcome.text.en='A ready-made fine outfit is offered as the closest clothing category (exact cut and color are not guaranteed). '+comparable.outcome.text.en;
            comparable.outcome.text.es='Te ofrecen un conjunto elegante listo para llevar como la categoría más cercana (el corte y color exactos no están garantizados). '+comparable.outcome.text.es;
            return comparable;
          }
        }
      }
      return clothingLead(state,offered,text);
    };
    // What is really on sale here, closest to what was asked for: an honest answer instead of a dead end.
    const both=a=>['en','es'].map(l=>textOf(a.label,l).replace(/^[^:]+:/u,'')).join(' ');
    const near=()=>{const q=memoryWords(t),cloth=CLOTHES.some(w=>q.has(w));return offered.filter(a=>a.kind==='buy'&&a.item&&a.available).map((a,i)=>({a,i,n:(cloth&&a.topics?10:0)+[...memoryWords(both(a))].filter(w=>q.has(w)).length})).filter(x=>x.n).sort((x,y)=>y.n-x.n||x.i-y.i).slice(0,4).map(x=>x.a);};
    const sold=world.clothesAt(state.location.placeId);
    const cannot=()=>{
      const other=alternative();
      if(other)return other;
      if(takeOnly&&!validQuote)return null;
      const goods=near(),list=l=>goods.map(a=>textOf(a.label,l).replace(/^[^:]+:\s*/u,'')).join(l==='es'?'; ':'; ');
      // The price of a bed is no mystery, and it is not on the market stalls.
      const bed=/(?<!\p{L})(?:rooms?|cuartos?|habitacion(?:es)?)(?!\p{L})/u.test(t)&&world.privateRoomAt(state.location.placeId);
      if(bed&&!goods.length)return fail('A private room at the inn here costs '+checkoutMoney(bed.price,'en')+' for 24 hours.'+(activeRoom(state)?' Yours is already paid.':' You rent it at the inn. You have spent nothing.'),'Un cuarto privado en la posada de aquí cuesta '+checkoutMoney(bed.price,'es')+' por 24 horas.'+(activeRoom(state)?' El tuyo ya está pagado.':' Se alquila en la posada. No has gastado nada.'));
      return goods.length?fail('You do not find exactly that here. The closest on sale: '+list('en')+'. You have spent nothing.','No encuentras exactamente eso por aquí. Lo más parecido a la venta: '+list('es')+'. No has gastado nada.')
        :{...fail('Nobody here sells that. You have spent nothing.','Aquí nadie vende eso. No has gastado nada.'),nobodySells:true};
    };
    const validQuote=state.history.purchaseOffer;
    const accept= /^(?:yes[, ]+|si[, ]+)?(?:i'll take (?:it|them|that|those)|i (?:buy|take|will take) (?:it|them|that|those)|buy (?:it|them)|i'll buy (?:it|them)|lo compro|la compro|los compro|las compro|me lo llevo|me los llevo|compro eso|compro (?:ese|esa|esos|esas))$/u.test(t.replace(tail,''));
    const bareYes=Boolean(validQuote&&!validQuote.explicitOnly)&&/^(?:yes|si|deal|agreed|de acuerdo|trato hecho|i'll pay|i pay|pago|acepto)$/.test(t);
    if(!buy&&!quote&&!change&&!accept&&!bareYes)return vendor?null:clothingLead(state,offered,text);
    // Passage is bought at the harbor, not at a market stall: leave it to the travel offers.
    if((buy||quote)&&/\b(?:passage|ticket|fare|berth|voyage|pasaje|boleto|billete|pasaje|travesia|plaza a bordo)\b/u.test(t)&&offered.some(a=>a.kind==='travel'))return null;
    if(change&&!buy){
      const available=dryOutfits(state);
      const named=available.filter(i=>[productName(i.name.en),productName(i.name.es)].some(n=>n&&t.includes(n)));
      const generic=/\b(?:clothes|clothing|outfit|ropa|conjunto)\b/.test(t);
      if(!named.length&&!generic)return null;
      const chosen=named.length===1?named[0]:generic&&available.length===1?available[0]:null;
      if(!chosen)return fail('You have not changed clothes: specify an owned dry outfit.','No te has cambiado: indica un conjunto seco que ya poseas.');
      return offered.find(a=>a.id==='change:'+itemKey(chosen))||null;
    }
    if(buy&&(informationIntent(text)||['question','negation','hypothetical'].includes(notAnAct(text))))return clothingLead(state,offered,text);
    const market=offered.filter(a=>a.kind==='buy'&&a.id.startsWith('buy:')&&a.item&&world.item(a.item));
    let raw=buy?.[1]||quote?.[1]||'',wear=tail.test(raw)||accept&&tail.test(t);
    raw=raw.replace(tail,'').trim();
    const stated=buy?coinAmounts(raw):[];
    if(stated.length)raw=raw.replace(/\s*,?\s*\b(?:for|at|por|a)\s+(?:\d+(?:[.,]\d+)?½?|½|[\p{L}]+(?: and a half| y medi[ao])?)\s+(?:bits?|olas?|tides?|mareas?|anchors?|anclas?|orsals?|orsales)\b.*$/u,'').trim();
    if(forWhom)raw=raw.replace(/\s+a\s+(?:mi |nuestr[oa] )?[\p{L}]+$/u,'').trim();
    // Eaten at the table or taken away: food and drink ordered or bought to eat here are served, not carried.
    // Ordering at a table means eating there unless the player asks to take it away.
    const toGo=/\b(?:to go|to take away|for later|for the road|para llevar|para despues|para el camino)\b/u.test(raw);
    const eatTail=/\s*,?\s*(?:(?:and|y)\s+)?(?:(?:we|i)\s+)?(?:(?:eat|drink|have)\s+(?:it|them|both|here|there|at the table|together)|(?:sit down|sit|share)\b|(?:nos\s+)?(?:la |lo |las |los )?(?:comemos|bebemos|cenamos|almorzamos|desayunamos)|me (?:la|lo) (?:como|bebo)|(?:to eat|to drink) here|para (?:comer|tomar|beber) aqui|en la mesa|at the table)\b.*$/u;
    const spoken=/["“”«»]/u.test(text);
    const eatIn=!spoken&&!toGo&&(eatTail.test(raw)||ordered);
    if(!spoken)raw=raw.replace(eatTail,'');
    raw=raw.replace(/\s*\b(?:to go|to take away|for later|for the road|para llevar|para despues|para el camino)\b/u,'').trim();
    // "for both of us" sets two when no number is given; "one for me, one for Nell" only splits that number.
    let pair=false;
    raw=raw.replace(/\s*\b(?:for|para)\s+(?:both of us|the two of us|us both|los dos|ambos|ambas|nosotros|nosotras)\b/u,()=>{pair=true;return '';}).trim();
    const words={one:1,a:1,an:1,two:2,three:3,four:4,five:5,six:6,'a couple of':2,un:1,una:1,uno:1,dos:2,tres:3,cuatro:4,cinco:5,seis:6,'un par de':2};
    const parts=raw.split(/\s+(?:and|y)\s+|\s*,\s*/).filter(Boolean)
      .filter(p=>!/^(?:(?:and |y )?(?:one|another|the other|una|uno|otra|otro|la otra|el otro)\s+(?:for|para)\s+.+|(?:for|para)\s+(?:me|mi|myself|.+))$/u.test(p))
      .map(p=>p.replace(/\s+(?:for|para)\s+(?:me|mi|myself|[\p{L}]+)$/u,'').trim()).filter(Boolean);
    const singular=name=>name.split(/\s+/u).map(w=>w.length>3?w.replace(/(?<=[^s])es$|(?<=[^s])s$/u,''):w).join(' ');
    const served=name=>/(?:meal at a tavern|^mug of|^cup of|black ale|^a glass of)/i.test(name);
    let basket=[];
    if(accept||bareYes||/^(?:it|them|that|those|eso|ese|esa|esos|esas)$/.test(raw)){
      if(!validQuote||validQuote.turn!==state.history.turns||validQuote.placeId!==state.location.placeId||validQuote.siteId!==state.location.siteId)return cannot();
      basket=validQuote.items.map(x=>({a:market.find(a=>a.item===x.id&&a.price===x.price),qty:x.qty,...(x.good?{good:world.good(x.good)}:{})}));
    }else{
      for(let i=parts.length-1;i>0;i--)if(onlyDescribes(parts[i])&&wantedGarment(parts.slice(0,i).join(' ')))parts[i-1]+=' '+parts.splice(i,1)[0];
      for(let i=parts.length-2;i>=0;i--)if(onlyDescribes(parts[i])&&wantedGarment(parts[i+1]))parts.splice(i,2,parts[i]+' '+parts[i+1]);
      for(const part of parts){
        const m=part.match(/^(\d{1,2}|two|three|four|five|six|a couple of|dos|tres|cuatro|cinco|seis|un par de)\s+(.+)$/u),qty=m?(Number(m[1])||words[m[1]]):(pair?2:1),name=productName(m?m[2]:part);
        const plain=n=>productName(n).replace(/\s+(?:at a tavern|en una taberna|en la taberna|de taberna)$/u,'');
        const hits=market.filter(a=>{
          if(a.good)return Boolean(world.good(a.good)?.arms)&&/^(?:(?:buenas? |nuevas? )?espadas? largas?(?: buenas?| nuevas?)?|(?:good |new )?long ?swords?)$/u.test(name);
          const item=world.item(a.item).item;
          return [productName(item.en),productName(item.es),plain(item.en),plain(item.es)].some(n=>n===name||singular(n)===singular(name))||
            (/^(?:(?:travel |road )?rations?|raciones|racion|raciones de (?:viaje|camino)|racion de (?:viaje|camino))$/.test(name)&&/^ship's rations/i.test(item.en))||
            (/^(?:food|some food|something to eat|algo de comer|algo para comer|meals?|comidas?|plates? of food|platos? de comida|common.table meals?|comidas? de mesa comun)$/.test(name)&&/^a common-table meal/i.test(item.en))||
            (/^(?:mugs? of ale|ales?|beers?|(?:mugs?|tankards?|pints?|jugs?) of beer|small ales?|cervezas?|cervezas? floja?s?|jarras? de cerveza)$/.test(name)&&/^mug of small ale/i.test(item.en))||
            (/^(?:oilskin coat|waxed coat|waterproof coat|abrigo encerado|abrigo impermeable|abrigo de hule)$/.test(name)&&/oilskin coat/i.test(item.en))||
            (/^(?:working clothes|work clothes|new clothes|dry clothes|clothes|ropa de trabajo|ropa nueva|ropa seca|ropa)$/.test(name)&&/^working clothes\b/i.test(item.en))||
            (/^(?:breads?|loaf of bread|loaves(?: of bread)?|pan|panes|hogazas? de pan)$/.test(name)&&/^a loaf of bread$/i.test(item.en))||
            (/^(?:meal|comida)$/.test(name)&&/^a common-table meal/i.test(item.en))||
            (/^(?:coffee|cafe)$/.test(name)&&/^cup of southhaven coffee/i.test(item.en));
        });
        // "I take off my boots", "me llevo el abrigo": outside a shop, and without a price, that is no purchase.
        const handled=!vendor&&!stated.length&&/^(?:i (?:take|will take)|i'll take|me llevo)\b/u.test(t)||worn.test(t);
        // Clothes by quality: "un vestido", "ropa buena", "a fine suit", "algo de gala por 6 Anclas".
        const want=(!hits.length||hits.length===1&&sold.some(g=>g.key===hits[0].item))&&qty>=1&&qty<=20&&!handled?wantedGarment(name):null;
        if(want){
          if(quote&&!want.tier){
            const list=garmentPrices(want.style,sold);
            if(list.length){const say=l=>list.map(g=>g.name[l]+', '+spokenPrice(g.price,l)).join('; ');
              return {id:'look:quote',kind:'look',minutes:0,label:{en:'Ask the price',es:'Pregunta el precio'},marketResult:'quote',shelf:{en:say('en'),es:say('es')},...(want.style==='clothes'||want.style==='boots'?{marketChoices:market.filter(a=>a.available&&list.some(g=>g.row===a.item&&g.price===a.price)).map(a=>a.id)}:{}),outcome:{text:{en:'By quality: '+say('en')+'. Nothing has been bought yet.',es:'Según la calidad: '+say('es')+'. Aún no has comprado nada.'},effects:[]}};}
          }
          // Plain or working clothes are the published working clothes, not a dearer make.
          const plain=want.tier==='plain'&&want.style==='clothes'&&!stated.length?market.find(a=>!a.good&&/^working clothes\b/i.test(world.item(a.item).item.en)):null;
          if(plain){const same=basket.find(x=>!x.good&&x.a.item===plain.item);if(same)same.qty+=qty;else basket.push({a:plain,qty});continue;}
          const good=pickGarment(want,sold,stated.length===1?stated[0]/qty:null),a=good&&market.find(a=>a.item===good.row&&a.price===good.price);
          // Nothing of an Anchor or more is charged before the player has seen or named its price.
          const confirm=Boolean(good)&&!stated.length&&good.price>=100;
          if(a){
            const same=basket.find(x=>x.good?.id===good.id);
            // A shirt and trousers are one outfit, not two.
            if(!same)basket.push({a,qty,good,piece:want.piece,confirm});else if(!(same.piece&&want.piece))same.qty+=qty;
            continue;
          }
        }
        if(hits.length!==1||qty<1||qty>20)return alternative()||(ordered&&!hits.length?null:cannot());
        const existing=basket.find(x=>(x.good?.id||null)===(hits[0].good||null)&&x.a.item===hits[0].item);
        if(existing)existing.qty+=qty;else basket.push({a:hits[0],qty,...(hits[0].good?{good:world.good(hits[0].good),confirm:!stated.length}:{})});
      }
    }
    if(!basket.length||basket.length>8||basket.some(x=>!x.a||x.qty>20))return cannot();
    const confirming=accept||bareYes||/^(?:it|them|that|those|eso|ese|esa|esos|esas)$/.test(raw);
    const total=basket.reduce((n,x)=>n+x.a.price*x.qty,0)-(confirming?validQuote?.discount||0:0);
    const keyOf=x=>x.good?.key||x.a.item,nameOf=x=>x.good?.name||world.item(x.a.item).item;
    const names=lang=>basket.map(x=>x.qty+' × '+nameOf(x)[lang]).join(', ');
    const cost=lang=>basket.some(x=>x.good)?spokenPrice(total,lang):total+(lang==='es'?' Olas':' Bits');
    // The player named less than it costs: say the price, never charge more than they meant to pay.
    if(stated.length===1&&stated[0]<total)return Object.assign(fail('The price is '+cost('en')+' for '+names('en')+'. You have spent nothing.','El precio es de '+cost('es')+' por '+names('es')+'. No has gastado nada.'),{priceIs:{en:cost('en'),es:cost('es')}});
    if(quote||(!accept&&!bareYes&&!/^(?:it|them|that|those|eso|ese|esa|esos|esas)$/.test(raw)&&basket.some(x=>x.confirm||!x.good&&x.a.variable)))return {id:'look:quote',kind:'look',minutes:2,label:{en:'Ask the price',es:'Pregunta el precio'},quote:basket.map(x=>({id:x.a.item,qty:x.qty,price:x.a.price,...(x.good?{good:x.good.id}:{})})),marketResult:'quote',outcome:{text:{en:names('en')+' — '+cost('en')+'. Confirm this offer to complete the purchase; nothing has been charged.',es:names('es')+' — '+cost('es')+'. Confirma esta oferta para completar la compra; no se ha descontado nada.'},effects:[]}};
    if(total>state.purse.bits)return {...fail('You cannot afford this purchase ('+cost('en')+'). Nothing was charged.','No puedes pagar esta compra ('+cost('es')+'). No se descontó nada.'),...(validQuote?.tip&&(accept||bareYes)?{keepQuote:true,shopPayment:true}:{})};
    const atTable=x=>eatIn&&served(nameOf(x).en);
    const carried=basket.filter(x=>!atTable(x)),table=basket.filter(atTable);
    if(state.inventory.length+carried.filter(x=>!state.inventory.some(i=>itemKey(i)===keyOf(x))).length>LIMITS.inventory||carried.some(x=>(state.inventory.find(i=>itemKey(i)===keyOf(x))?.qty||0)+x.qty>LIMITS.stack))return fail('There is no room for these goods. Nothing was charged.','No tienes espacio para esos artículos. No se descontó nada.');
    const outfits=basket.filter(x=>fullOutfit({name:nameOf(x),localId:keyOf(x)}));
    const wearItem=wear&&outfits.length===1?keyOf(outfits[0]):null;
    const result={id:basket.length===1?basket[0].a.id:'buy:bundle',kind:'buy',price:total,minutes:5*basket.length,wearItem,marketResult:'paid',label:{en:'Buy '+names('en'),es:'Compra '+names('es')},
      ...(table.length?{servedAtTable:table.map(x=>({item:x.a.item,qty:x.qty}))}:{}),
      outcome:{text:{en:'You purchase '+names('en')+' for '+cost('en')+'.'+(table.length?' It is served and eaten at the table; nothing is carried away.':'')+(wearItem?' You change into the fresh outfit.':''),es:'Compras '+names('es')+' por '+cost('es')+'.'+(table.length?' Se sirve y se consume en la mesa; no te llevas nada.':'')+(wearItem?' Te cambias al conjunto seco.':'')},effects:[{type:'bits',delta:-total,why:'purchase'},...carried.map(x=>({type:'item_add',item:keyOf(x),qty:x.qty})),...(wearItem?[{type:'condition_remove',condition:'soaked'}]:[])]}};
    const confirms=accept||bareYes||/^(?:it|them|that|those|eso|ese|esa|esos|esas)$/.test(raw);
    const tip=confirms?(tipOverride===undefined?validQuote?.tip:tipOverride):null;
    return tip?checkoutWithTip(state,result,tip)||{...fail('The bill and tip cannot both be paid here with your current purse. Nothing was charged.','La cuenta y la propina no se pueden pagar juntas aquí con tu bolsa actual. No se descontó nada.'),keepQuote:true,shopPayment:true}:result;
  }

  // An explicit payment in a shop is a checkout, not improvised dialogue or
  // an unrelated gift. A spoken yes is still distinct from a payment after
  // browsing. A quote may only be settled at its actual location and price.
  // Split a voluntary gratuity from the purchase amount. We accept common
  // EN/ES phrasing and mixed currency, while refusing unspecified or
  // differently addressed gratuities rather than silently paying a subset.
  function checkoutGratuity(rest){
    if(!/\b(?:tip|gratuity|propina)\b/u.test(rest))return {bill:rest,tip:undefined};
    const boundaries=[...rest.matchAll(/(?:\s*,\s*|(?:^|\s+)(?:and(?: then)?|y(?: luego)?|plus|mas)\s+)/gu)];
    const noTip=rest.match(/^(?:(.*?)\s+)?(?:no tip|sin propina|without (?:a )?tip)$/u);
    if(noTip)return {bill:(noTip[1]||'').replace(/\s+(?:and|y)$/u,'').trim(),tip:0};
    for(const m of boundaries){
      const tail=rest.slice(m.index+m[0].length).trim();
      if(/^(?:no tip|sin propina|without a tip)$/u.test(tail))return {bill:rest.slice(0,m.index).trim(),tip:0};
      let amount=tail.match(/^(?:(?:(?:i|we) )?(?:leave|give|add|hand|put down|dejo|dejamos|le dejo|te dejo|le doy|te doy|doy|anado|agrego|sumo)\s+(?:(?:him|her|you)\s+)?)?(?:(?:a )?tip of\s+|(?:una )?propina de\s+)(.+)$/u)?.[1];
      amount??=tail.match(/^(?:(?:(?:i|we) )?(?:leave|give|add|hand|put down|dejo|dejamos|le dejo|te dejo|le doy|te doy|doy|anado|agrego|sumo)\s+(?:(?:him|her|you)\s+)?)?(.+?)\s+(?:as (?:a )?tip|for the tip|in gratuity|as gratuity|de propina|como propina|para la propina|tip|propina)$/u)?.[1];
      amount??=tail.match(/^(?:(?:i|we) )?tip\s+(?:(?:him|her|you)\s+)?(.+)$/u)?.[1];
      const bits=amount?exactCoins(amount):null;
      if(bits&&bits<=LIMITS.bits)return {bill:rest.slice(0,m.index).trim(),tip:bits};
    }
    return {bill:rest,tip:null};
  }
  function shopPaymentRequest(state,offered,raw){
    const vendor=activeShop(state);
    if(!vendor||state.status!=='active'||/[?¿]/u.test(raw))return null;
    const judgment=notAnAct(raw);
    if(judgment&&judgment!=='speech')return null;
    let t=folded(raw).replace(/^[*_"“«¡\s]+|[.!*_"”»\s]+$/gu,'').trim();
    let addressed=false;
    const prefix=t.match(/^([^,]{1,120}),\s*(.+)$/u);
    if(prefix&&[vendor.name.en,vendor.name.es,vendor.name.en.split(' ')[0],'shopkeeper','encargado','encargada','sir','senor','senora'].some(n=>folded(n)===prefix[1])){
      t=prefix[2];addressed=true;
    }
    t=t.replace(/^(?:yes|si|okay|ok|vale|de acuerdo)[,! ]+/u,'').replace(/,\s*(?=(?:and|y|plus|mas)\b)/gu,' ').trim();
    // Only an explicit present-tense handover, or an unambiguous commitment to
    // pay now. Do not infer a payment from questions, conditionals or bargaining.
    const pay=t.match(/^(?:i pay|i'll pay|i will pay|we pay|we'll pay|we will pay|(?:yo )?(?:le |te |les )?pago|(?:yo )?voy a (?:pagarle|pagarte|pagar)|(?:yo )?le voy a pagar|paguemos|let's pay)(?:\s+(.*))?$/u);
    if(!pay)return null;
    let rest=(pay[1]||'').replace(/\s+(?:now|right now|ahora|ya)$/u,'').trim();
    if(/^(?:now|right now|ahora|ya)$/u.test(rest))rest='';
    for(const name of [...new Set([vendor.name.en,vendor.name.es,vendor.name.en.split(' ')[0]].map(folded))].sort((a,b)=>b.length-a.length)){
      const recipient=[name,'a '+name,'to '+name].find(n=>rest===n||rest.startsWith(n+' '));
      if(recipient){rest=rest.slice(recipient.length).trim();addressed=true;break;}
    }
    rest=rest.replace(/^(?:(?:him|her|you|the shopkeeper|the seller|al encargado|a la encargada|al vendedor|a la vendedora)(?:\s+|$))/u,'').trim();
    // A named recipient other than the keeper must not settle the shop bill.
    if(!addressed&&state.history.focus&&state.history.focus!==vendor.id)return null;
    const gratuity=checkoutGratuity(rest);
    rest=gratuity.bill;
    const whole=/^(?:it|them|all|everything|the bill|the full amount|the total|for (?:it|them|all(?: three)?|everything|the clothes|the outfits?|the three outfits)|all (?:three|of them)|the three outfits|todo|la cuenta|el total|lo acordado|las tres|los tres|por (?:todo|la ropa|los tres|las tres|los conjuntos|las prendas))$/u;
    const pending=state.history.purchaseOffer;
    const valid=pending&&pending.turn===state.history.turns&&pending.placeId===state.location.placeId&&(pending.siteId??null)===(state.location.siteId??null);
    const clarify=(en,es,keepQuote=false)=>({id:'look:market',kind:'look',minutes:0,marketResult:'unresolved',keepQuote,shopPayment:true,
      label:{en:'Check the bill',es:'Comprueba la cuenta'},marketChoices:clothingOffers(offered).filter(a=>a.available).map(a=>a.id),outcome:{text:{en,es},effects:[]}});
    if(gratuity.tip===null)return clarify('Please specify the exact additional tip for the shopkeeper. Neither the purchase nor a tip was charged.','Indica la propina adicional exacta para el encargado. No se ha cobrado ni la compra ni la propina.',Boolean(valid));
    const amount=rest&& !whole.test(rest)?exactCoins(rest):null;
    if(rest&&!whole.test(rest)&&amount===null)return gratuity.tip!==undefined?clarify('The purchase amount is unclear. No part of the payment was charged.','El importe de la compra no está claro. No se ha cobrado ninguna parte del pago.',Boolean(valid)):null;
    const tip=gratuity.tip===undefined?(valid?pending.tip||null:null):gratuity.tip?{bits:gratuity.tip,npc:vendor.id}:null;
    if(tip&&tip.npc!==vendor.id)return clarify('This tip belongs to another counter. Nothing was charged.','Esta propina corresponde a otro mostrador. No se ha cobrado nada.',Boolean(valid));
    // Legacy saves may contain only the keeper's most recent narrated offer.
    // Recover a *reviewable* basket, never money, from a clear current-scene
    // canonical item and quoted unit price. Parcel count is a proposal, not
    // authorization; the recovered total must be accepted explicitly.
    const last=state.history.lastExchange;
    const reply=last?.placeId===state.location.placeId&&(last.siteId??null)===(state.location.siteId??null)&&state.history.focus===vendor.id?folded(last.reply):'';
    const qtyMatch=reply.match(/\b(\d{1,2}|one|two|three|four|five|six|un|una|uno|dos|tres|cuatro|cinco|seis)\s+(?:parcels?|outfits?|packages?|paquetes?|conjuntos?|atuendos?)\b/u);
    const quantityWords={one:1,two:2,three:3,four:4,five:5,six:6,un:1,una:1,uno:1,dos:2,tres:3,cuatro:4,cinco:5,seis:6};
    const qty=qtyMatch?(quantityWords[qtyMatch[1]]||Number(qtyMatch[1])):0;
    const quoted=coinAmounts(reply);
    const possible=clothingOffers(offered).filter(a=>{
      const item=offerName(a);
      return [item.en,item.es].some(n=>reply.includes(productName(n)))&&quoted.length===1&&quoted[0]===a.price;
    });
    const unpaid=/\b(?:payment is (?:still )?pending|purse remains untouched|shall (?:we|i)|would you like|nothing (?:has been|was) charged|pago (?:sigue|esta) pendiente|no se ha descontado|empezamos|quieres que|te (?:lo|los) preparo)\b/u.test(reply);
    if(unpaid&&qty>=1&&qty<=20&&possible.length===1&&(!valid||pending.items.length===1&&pending.items[0].id===possible[0].item&&pending.items[0].qty!==qty)){
      const a=possible[0],item=offerName(a);
      const total=a.price*qty;
      return {id:'look:quote',kind:'look',minutes:0,marketResult:'quote',shopPayment:true,recoveredQuote:true,quote:[{id:a.item,price:a.price,qty,...(a.good?{good:a.good}:{})}],...(tip?{quoteTip:tip}:{}),label:{en:'Review the complete order',es:'Revisa el pedido completo'},
        outcome:{text:{en:'The order is '+qty+' × '+item.en+' for '+appraisalMoney(total,'en')+'. Confirm this complete order; no money has changed hands.',es:'El pedido es '+qty+' × '+item.es+' por '+appraisalMoney(total,'es')+'. Confirma el pedido completo; no ha cambiado de manos ninguna moneda.'},effects:[]}};
    }
    if(!valid)return clarify('There is nothing outstanding on the bill. I have not taken any more coins. Tell me which garments you want and I can give you the total.','No hay ninguna cuenta pendiente. No he cobrado más monedas. Dime qué prendas quieres y te doy el total.');
    const total=pending.items.reduce((sum,x)=>sum+x.qty*x.price,0)-(pending.discount||0);
    if(amount!==null&&amount!==total)return clarify('The outstanding total is '+appraisalMoney(total,'en')+'. No money was taken. Confirm the exact bill or change the order.','El total pendiente es '+appraisalMoney(total,'es')+'. No se ha descontado nada. Confirma la cuenta exacta o cambia el pedido.',true);
    const due=total+(tip?.bits||0);
    if(due>state.purse.bits)return clarify('The purchase and tip total '+checkoutMoney(due,'en')+'. You do not have enough in your purse. Neither was charged.','La compra y la propina suman '+checkoutMoney(due,'es')+'. No tienes suficiente dinero en la bolsa. No se ha cobrado ninguna.',true);
    const result=marketRequest(state,offered,"I'll take it",{tipOverride:tip});
    if(!result||result.kind!=='buy'){
      return clarify(result?.outcome?.text?.en||'The previous order is no longer available at those terms. Nothing was charged.',result?.outcome?.text?.es||'El pedido anterior ya no está disponible en esas condiciones. No se ha descontado nada.',true);
    }
    const names=lang=>pending.items.map(x=>x.qty+' × '+textOf(world.good(x.good)?.name||world.item(x.id).item,lang)).join(', ');
    if(tip)return result;
    return {...result,shopPayment:true,outcome:{...result.outcome,text:{en:'You pay '+appraisalMoney(total,'en')+' and receive '+names('en')+'.',es:'Pagas '+appraisalMoney(total,'es')+' y recibes '+names('es')+'.'}}};
  }

  // ---------------------------------------------------------------- deals: stays, board, hires
  // One path for everything paid by the day. Reads the line, prices it, and returns the single action that moves
  // the deal one stage on. The purse, the service and the record change together in applyResolvedStep, or not at all.
  const dealMoney=(bits,lang)=>checkoutMoney(bits,lang).replace(/ \+ (?=[^+]*$)/u,lang==='es'?' y ':' and ').replace(/ \+ /gu,', ');
  const INNKEEPING=/\b(?:inn|tavern|hostel|lodging|posad\w*|tabern\w*|hosped\w*|hostal\w*)/u;
  const keepsInn=n=>Boolean(n)&&(n.shopKind==='inn'||n.status!=='companion'&&INNKEEPING.test(folded(n.role?.en)+' '+folded(n.role?.es)));
  function innHost(state,text=''){
    if(activeShop(state)||privateScene(state))return null;
    const here=npcsHere(state).filter(n=>n.met&&keepsInn(n));
    return activeInn(state)||here.find(n=>text&&namesIn(text,n))||here.find(n=>n.id===state.history.focus)||(here.length===1?here[0]:null);
  }
  // What the house charges, so that nobody says that a price is still unknown.
  function innPrices(state,lang){const r=dealRates(world,state.location.placeId),M=n=>dealMoney(n,lang);return {...(r.lodging!=null?{roomPerNight:M(r.lodging)}:{}),mealPerHead:M(r.meal),hotBath:M(r.bath),twoExtraBuckets:M(r.water),note:'Final. The engine charges when the player says they pay.'};}
  const sameSpot=(state,x)=>Boolean(x)&&x.placeId===state.location.placeId&&(x.siteId??null)===(state.location.siteId??null);
  const openDeal=state=>{const d=state.history.deal;return sameSpot(state,d)&&state.history.turns-d.turn<DEAL_TURNS&&!privateScene(state)&&(!d.npc||npcsHere(state).some(n=>n.id===d.npc))?d:null;};
  const recentlySettled=state=>{const s=state.history.settled;return sameSpot(state,s)&&state.history.turns-s.turn<SETTLED_TURNS?s:null;};
  const name1=(n,lang)=>n?textOf(n.name,lang):null;
  const vary=(state,xs)=>xs[(state.history.turns+xs.length)%xs.length];
  // A line said by the keeper, with the same facts in plain words for the record.
  const spoken=(npc,lang,lead,line,plain)=>npc?name1(npc,lang)+' '+lead+' “'+line+'”':plain;
  const upper=s=>s.charAt(0).toUpperCase()+s.slice(1);

  function dealAct(state,id,npc,label,text,say,{minutes=0,effects=[],deal=null,...extra}={}){
    return {id:'deal:'+id,kind:'deal',...(npc?{npc:npc.id}:{}),minutes,label,outcome:{text,say,effects,deal},...extra};
  }
  function dealQuote(state,d,npc,{note=null,hold=false}={}){
    const total=dealTotal(d),T=lang=>upper(termsText(d,dealMoney,state.npcs,lang)),again=state.history.deal&&dealTotal(state.history.deal)===total&&state.history.deal.days===d.days&&!note;
    const people=1+d.guests.length,board=d.board?{en:' The room is '+dealMoney(d.unit,'en')+' a night, and each meal '+dealMoney(d.per||d.board/(d.days*people*Math.max(1,d.meals.length-(d.gift||[]).length)),'en')+' a head.',es:' El cuarto son '+dealMoney(d.unit,'es')+' por noche, y cada comida '+dealMoney(d.per||d.board/(d.days*people*Math.max(1,d.meals.length-(d.gift||[]).length)),'es')+' por persona.'}:{en:'',es:''};
    if(d.kind!=='lodging'||d.addon){board.en='';board.es='';}
    if(d.extra&&!(d.addon&&!d.meals.length)){board.en+=' '+upper(extrasText(d.extras,'en'))+': '+dealMoney(d.extra,'en')+'.';board.es+=' '+upper(extrasText(d.extras,'es'))+': '+dealMoney(d.extra,'es')+'.';}
    const money=lang=>dealMoney(total,lang),pre=lang=>note?note[lang]+' ':'';
    const text={en:pre('en')+T('en')+': '+money('en')+'. Nothing has been paid yet.',es:pre('es')+T('es')+': '+money('es')+'. Todavía no se ha pagado nada.'};
    const lead={es:hold?'niega con la cabeza, sin perder la calma.':again?'da un golpecito en la página.':vary(state,['hace la cuenta en el margen del libro.','lo piensa un momento, contando con los dedos.','pasa una página y apunta.']),
      en:hold?'shakes their head, unbothered.':again?'taps the page.':vary(state,['works the sum in the margin of the ledger.','thinks it over, counting on their fingers.','turns a page and writes.'])};
    const close={es:hold?' Es lo mejor que puedo hacer. Tuyo si lo quieres.':again?' Sigue en pie.':' Cuando quieras.',en:hold?' It’s the best I can do. Yours if you want it.':again?' It still stands.':' Whenever you like.'};
    const say=lang=>spoken(npc,lang,lead[lang],pre(lang)+T(lang)+': '+money(lang)+'.'+board[lang]+close[lang],text[lang]);
    return dealAct(state,'quote',npc,{en:'Price: '+T('en'),es:'Precio: '+T('es')},text,{en:say('en'),es:say('es')},{minutes:2,deal:{store:{...d,turn:state.history.turns+1}},dealStage:'quote'});
  }
  function dealClarify(state,npc,text,{keep=true,lead=null}={}){
    return dealAct(state,'clarify',npc,{en:'Settle the terms',es:'Aclara el acuerdo'},text,{en:spoken(npc,'en',lead?.en||'looks up from the ledger.',text.en,text.en),es:spoken(npc,'es',lead?.es||'levanta la vista del libro.',text.es,text.es)},{deal:keep?null:{clear:true},dealStage:'clarify'});
  }
  function dealPay(state,d,npc,p={}){
    const total=dealTotal(d),M=dealMoney,purse=state.purse.bits;
    const given=p.given??p.amount??null;
    if(given!=null&&given<total)return dealClarify(state,npc,{en:'That comes to '+M(total,'en')+', and '+M(given,'en')+' does not cover it. No coin has changed hands.',es:'Son '+M(total,'es')+', y '+M(given,'es')+' no alcanza. No ha cambiado de manos ninguna moneda.'});
    const change=given!=null?given-total:0,tip=p.keep&&change?change:p.tip||0,back=change&&!p.keep?change-(p.tip&&p.tip<=change?p.tip:0):0;
    if(total+tip>purse)return dealClarify(state,npc,{en:'It is '+M(total+tip,'en')+(tip?', tip included':'')+', and you are carrying '+M(purse,'en')+'. No coin has changed hands.',es:'Son '+M(total+tip,'es')+(tip?', con la propina':'')+', y llevas '+M(purse,'es')+'. No ha cambiado de manos ninguna moneda.'});
    if(given!=null&&given>purse)return dealClarify(state,npc,{en:'You do not have '+M(given,'en')+' to hand over; you are carrying '+M(purse,'en')+'. The price is '+M(total,'en')+'. Nothing was taken.',es:'No tienes '+M(given,'es')+' para entregar; llevas '+M(purse,'es')+'. El precio es '+M(total,'es')+'. No se ha cobrado nada.'});
    const room=activeRoom(state),extends_=d.kind==='lodging'&&!d.addon&&sameSpot(state,room);
    const plus=lang=>d.extras?(lang==='es'?', más ':', plus ')+extrasText(d.extras,lang):'';
    const T=lang=>termsText(d,M,state.npcs,lang),brief=lang=>d.kind!=='lodging'||d.addon?upper(T(lang)):upper(daysText(d.days,d.kind,lang))+(d.meals.length?(lang==='es'?' con ':' with ')+boardText(d,lang):'')+plus(lang),who=lang=>npc?(lang==='es'?' a '+name1(npc,'es'):' '+name1(npc,'en')):'';
    const text={en:'You pay'+who('en')+' '+M(total,'en')+': '+T('en')+(extends_?', added to the stay you already have':'')+'.'+(back?' You get '+M(back,'en')+' back from '+M(given,'en')+'.':'')+(tip?' You leave '+M(tip,'en')+' as a tip.':'')+' It is settled.',
      es:'Le pagas'+who('es')+' '+M(total,'es')+': '+T('es')+(extends_?', que se suman a la estancia que ya tenías':'')+'.'+(back?' De '+M(given,'es')+' te devuelven '+M(back,'es')+'.':'')+(tip?' Dejas '+M(tip,'es')+' de propina.':'')+' Queda saldado.'};
    if(!npc)text.es=text.es.replace('Le pagas','Pagas');
    const lodging=d.kind==='lodging';
    const lead={es:lodging&&!d.addon&&!extends_?vary(state,['cuenta las monedas, las guarda en la caja y descuelga una llave.','desliza las monedas al cajón y escribe tu nombre en el libro.']):'cuenta las monedas y asiente.',en:lodging&&!d.addon&&!extends_?vary(state,['counts the coins, drops them in the box and takes a key off its hook.','sweeps the coins into the drawer and writes your name in the ledger.']):'counts the coins and nods.'};
    const line={es:(extends_?'Sumo '+daysText(d.days,d.kind,'es')+' más'+(d.meals.length?', con '+boardText(d,'es'):'')+plus('es')+'. ':brief('es')+'. ')+(d.extras?'Son '+M(total,'es')+'. ':'')+'Todo pagado.'+(back?' Aquí tienes '+M(back,'es')+' de vuelta.':'')+(tip?' Y gracias por el detalle, no se me va a olvidar.':'')+(lodging&&!d.addon&&!extends_?' El cuarto es tuyo: entra y sal cuando quieras.':''),
      en:(extends_?daysText(d.days,d.kind,'en')+' more'+(d.meals.length?', with '+boardText(d,'en'):'')+plus('en')+'. ':brief('en')+'. ')+(d.extras?M(total,'en')+'. ':'')+'All paid.'+(back?' Here’s '+M(back,'en')+' back.':'')+(tip?' And thank you for that. I won’t forget it.':'')+(lodging&&!d.addon&&!extends_?' The room’s yours: come and go as you please.':'')};
    const label={en:upper(T('en')),es:upper(T('es'))},steps=[{id:'deal:'+d.kind,kind:'deal',label,bits:-total,minutes:5},...(tip?[{id:'tip',kind:'tip',label:{en:'Tip',es:'Propina'},bits:-tip,minutes:0}]:[])];
    const payee=npc||(d.target?state.npcs[d.target]:null);
    const effects=[{type:'bits',delta:-total,why:'service'},...(tip?[{type:'bits',delta:-tip,why:'tip'}]:[]),
      ...(payee?[{type:'npc_memory',npc:payee.id,text:'The player paid in full: '+termsText(d,M,state.npcs,'en').slice(0,150)+' (turn '+(state.history.turns+1)+').'}]:[]),
      ...(payee&&tip?[{type:'npc_memory',npc:payee.id,text:'Received a voluntary tip of '+tip+' Bits (turn '+(state.history.turns+1)+').'}]:[])];
    return dealAct(state,'pay',npc,label,text,{en:spoken(npc,'en',lead.en,line.en,text.en),es:spoken(npc,'es',lead.es,line.es,text.es)},{minutes:5,effects,price:total+tip,checkoutSteps:steps,dealStage:'paid',deal:{settle:d,total,back}});
  }
  function tipOnly(state,npc,bits){
    const M=dealMoney;
    if(bits>state.purse.bits)return dealClarify(state,npc,{en:'You are carrying '+M(state.purse.bits,'en')+'. No tip was left.',es:'Llevas '+M(state.purse.bits,'es')+'. No has dejado propina.'},{lead:{en:'waits.',es:'espera.'}});
    const text={en:'You leave '+M(bits,'en')+' as a tip for '+name1(npc,'en')+'.',es:'Dejas '+M(bits,'es')+' de propina para '+name1(npc,'es')+'.'};
    return dealAct(state,'tip',npc,{en:'Tip for '+name1(npc,'en'),es:'Propina para '+name1(npc,'es')},text,{en:text.en+' “That’s kind of you.”',es:text.es+' “Muy amable.”'},{minutes:1,price:bits,dealStage:'paid',deal:{tip:bits},
      effects:[{type:'bits',delta:-bits,why:'tip'},{type:'npc_memory',npc:npc.id,text:'Received a voluntary tip of '+bits+' Bits (turn '+(state.history.turns+1)+').'}]});
  }

  // Bargaining over a bill: granted outright, refused outright, or a Persuasion check when it could go either way.
  function dealHaggle(state,d,npc,ask,{pays=null}={}){
    if(d.haggled)return pays?null:dealQuote(state,d,npc,{hold:true});
    const base=dealTotal(d),b=bargain(npc,d.days,d.base,ask);
    if(b.granted){const n={...d,discount:Math.max(d.discount||0,b.granted)};return pays?dealPay(state,n,npc,pays):dealQuote(state,n,npc,{note:{en:'Fair enough, paying it all at once.',es:'Pagándolo todo de una vez, me parece justo.'}});}
    if(b.absurd)return dealQuote(state,{...d,haggled:true},npc,{hold:true});
    const won={...d,discount:Math.min(d.base-1,Math.max(d.discount||0,b.win)),haggled:true},lost={...d,discount:Math.max(d.discount||0,b.given||0),haggled:true};
    const yes=pays&&dealTotal(won)<=(pays.amount??Infinity)?dealPay(state,won,npc,{tip:pays.tip}):dealQuote(state,won,npc,{note:{en:'You drive a fair bargain.',es:'Sabes negociar.'}});
    const no=dealQuote(state,lost,npc,{hold:true});
    return {id:'deal:haggle',kind:'deal',...(npc?{npc:npc.id}:{}),minutes:5,dealStage:'haggle',label:{en:'Bargain over the price ('+dealMoney(base,'en')+')',es:'Regatea el precio ('+dealMoney(base,'es')+')'},
      check:{skill:'persuasion',dc:b.dc,mode:'normal'},success:{...yes.outcome,from:yes},failure:{...no.outcome,from:no}};
  }

  function dealRequest(state,raw,{ai=null}={}){
    if(state.status!=='active'||activeShop(state)||privateScene(state))return null;
    const heard=readDeal(raw,{judge:notAnAct}),p=ai?{...ai,text:folded(raw),act:heard?.act==='pay'?'pay':null,keep:heard?.keep,given:heard?.given,tip:heard?.tip}:heard;
    if(!p||/\b(?:pasajes?|camarotes?|cubierta|travesia|passage|cabin|berth|deck|voyage|boletos?|tickets?)\b/u.test(p.text))return null;
    const loc=state.location,rates=dealRates(world,loc.placeId),here=npcsHere(state).filter(n=>n.met||n.status==='companion');
    const host=innHost(state,p.text),open=openDeal(state),done=recentlySettled(state),room=activeRoom(state),mine=sameSpot(state,room);
    const named=here.filter(n=>namesIn(p.text,n)),focus=here.find(n=>n.id===state.history.focus)||null;
    // A trip limit or job listing isn't a room reservation either.
    if(p.days&&/\b(?:de viaje|de ida y vuelta|incluido el regreso|como maximo|maximo de|of travel|round trip|including the return|at most)\b/u.test(p.text)&&
       !/\b(?:habitacion|cuarto|noches?|room|nights?)\b/u.test(p.text)&&
       !authorizesWages(raw,p.hire||hireKindOf(focus),p.days,notAnAct))return null;
    // Paid service by a person or a mount, unless the talk is about a room.
    let kind='lodging',target=null;
    if(p.hire&&!(p.lodging&&host)&&rates[p.hire]!=null){
      if(isHiredPerson(p.hire)){
        target=named.find(n=>hireKindOf(n)===p.hire)||here.filter(n=>hireKindOf(n)===p.hire).length===1&&here.find(n=>hireKindOf(n)===p.hire)||null;
        if(!target&&!host)return null;
      }
      if(target||!isHiredPerson(p.hire))kind=p.hire;
    }else if(!host&&!open&&focus&&hireKindOf(focus)&&p.days&&!p.lodging){
      if(!authorizesWages(raw,hireKindOf(focus),p.days,notAnAct))return null;
      kind=hireKindOf(focus);target=focus;
    }else if(open&&isHiredPerson(open.kind)&&!p.lodging&&!p.hire){
      // An existing offer stays attached to its worker, never to a room.
      if(p.days||!/^(?:si|yes|vale|ok|de acuerdo|trato hecho|acepto|pago|te pago|i pay|deal|agreed|i accept)[.!]?$/u.test(p.text))return null;
      kind=open.kind;target=state.npcs[open.target];
      if(!target||!here.includes(target)||target.id!==state.history.focus)return null;
    }
    // Somebody already paid for these days is not hired and charged by the day on top of it.
    if(target&&isHiredPerson(kind)&&paidAhead(state,target.id))return null;
    if(isHiredPerson(kind)){
      const confirming=open?.kind===kind&&open.target===target?.id&&!p.days&&!p.hire;
      if(!confirming&&(p.act==='pay'||p.act==='accept'||p.act==='yes')&&!authorizesWages(raw,kind,p.days,notAnAct))return null;
    }
    // A bath is ordered from the keeper, not wished for in talk with somebody else.
    const asksHost=Boolean(host)&&(state.history.focus===host.id||namesIn(p.text,host)||p.act==='pay');
    const orders=/\b(?:quier\w+|quisier\w+|prepar\w+|necesit\w+|pid\w+|orden\w+|agreg\w+|anad\w+|sum\w+|inclu\w+|want|would like|prepare|draw|need|order|add|include|have)\b/u.test(p.text);
    const extra=kind==='lodging'&&host&&p.extras?.bath&&asksHost&&(p.act==='pay'||p.asks||open||orders)?{bath:p.extras.bath,...(p.extras.bucket?{bucket:p.extras.bucket}:{})}:null;
    if(p.again&&!asksHost)return null;
    const counterpart=kind==='lodging'?host||(open?.npc?state.npcs[open.npc]:null):target||(focus&&focus.status!=='companion'&&!focus.shopKind?focus:null);

    // A tip on its own never needs a bill.
    const pays=p.act==='pay';
    if(!ai&&p.tip&&!p.days&&!open&&!p.meals.add.length&&!p.amount&&!notAnAct(raw)){
      const to=named.find(n=>n.status!=='companion')||host||(focus&&focus.status!=='companion'?focus:null);
      return to?tipOnly(state,to,p.tip):null;
    }
    if(open&&p.cancel&&!p.days)return dealClarify(state,counterpart,{en:'No harm done. Ask again if you change your mind.',es:'No pasa nada. Si cambias de idea, aquí estoy.'},{keep:false,lead:{en:'closes the ledger.',es:'cierra el libro.'}});
    // Already paid moments ago: the same words again are not a second order.
    if(done&&!open&&pays&&!p.more&&!p.wantsLess&&!p.asks&&!extra&&!p.meals.add.length&&(!p.days||p.days===done.days)&&done.kind===kind){
      if(p.keep&&done.back&&counterpart)return tipOnly(state,counterpart,done.back);
      return dealAct(state,'settled',counterpart,{en:'Already paid',es:'Ya está pagado'},{en:'It is already paid: '+daysText(done.days,done.kind,'en')+'. Nothing more was charged.',es:'Ya está pagado: '+daysText(done.days,done.kind,'es')+'. No se ha cobrado nada más.'},
        {en:spoken(counterpart,'en','waves the coin away.','You’ve paid already, '+daysText(done.days,done.kind,'en')+'. Put that away.','It is already paid. Nothing more was charged.'),es:spoken(counterpart,'es','aparta la moneda con un gesto.','Ya me pagaste, '+daysText(done.days,done.kind,'es')+'. Guarda eso.','Ya está pagado. No se ha cobrado nada más.')},{dealStage:'settled'});
    }

    // What the keeper already said counts: a stay talked over in the story becomes a real bill the first time
    // the player acts on it, at the Atlas price, with a breakfast the keeper promised kept.
    let days=p.days,gift=open?.gift||null,told=null,meals=new Set(open&&!p.week?open.meals:[]),addon=false;
    if(!days&&!open&&mine&&host&&p.meals.add.length&&(pays||p.extra||p.asks||/\b(?:agreg|anad|inclu|sum|add|include)\w*/u.test(p.text))){days=nightsLeft(room,state.time.elapsedMinutes);addon=true;}
    // Only a bath, or a bath with meals for the room already paid.
    if(!days&&!open&&extra){days=1;addon=true;}
    const last=host&&!open&&!done&&!addon?(host.lastExchange||(sameSpot(state,state.history.lastExchange)&&state.history.focus===host.id?state.history.lastExchange:null)):null;
    if(last&&kind==='lodging'){
      const reply=dealDays(last.reply),before=dealDays(last.player);
      if(!days&&(p.act||p.wantsLess||p.offers||p.extra||p.meals.add.length)&&(reply.days||before.days))days=reply.days||before.days;
      if(days&&(reply.days===days||before.days===days)){
        told=coinAmounts(last.reply);
        if(/\binclu\w+|\bincluded\b/u.test(folded(last.reply))&&dealMeals(last.reply).add.includes('breakfast')){meals.add('breakfast');gift=['breakfast'];}
      }
    }
    if(!days&&open)days=open.days;
    if(open?.addon&&!p.days)addon=true;
    if(p.week)return kind==='lodging'&&!host?null:dealClarify(state,counterpart,{en:'A week? We count by the Cycle here, ten days. Seven nights, or a full Cycle?',es:'¿Una semana? Aquí contamos por jornadas, de diez días. ¿Siete noches, o la jornada completa?'});
    if(!days&&host&&p.asks&&p.lodging)days=1;
    if(!days)return null;
    // Talk of days gone by, or of a voyage, is not an order.
    if(!ai&&!open&&!pays&&!p.asks&&!p.wants&&!p.wantsLess&&!p.offers&&!p.extra&&!addon&&!extra&&p.act!=='accept')return null;
    if(p.partial&&(pays||p.act))return dealClarify(state,counterpart,{en:'I take it all at once or by the night, not in parts. Nothing was charged. Fewer nights, perhaps?',es:'Cobro todo de una vez o noche por noche, no por partes. No se ha cobrado nada. ¿Menos noches, tal vez?'});
    if(kind==='lodging'){
      if(rates.lodging==null||world.siteOf(loc.placeId,loc.siteId)?.kind==='venue')return null;
      // Without a keeper in the scene, only an unmistakable request for a room books one at the district inn.
      if(!host&&!open&&!(pays&&/\b(?:habitacion|cuarto|alojamiento|hospedaje|posada|room|lodgings?|inn)\b/u.test(p.text)))return null;
      if(p.tonight&&!pays&&!p.asks)return null;
      if(room&&!mine)return dealClarify(state,counterpart,{en:'You still hold a paid room in '+textOf(roomView(state).district||roomView(state).town,'en')+'. A second room was not booked and nothing was charged.',es:'Todavía tienes un cuarto pagado en '+textOf(roomView(state).district||roomView(state).town,'es')+'. No se reservó un segundo cuarto ni se cobró nada.'},{lead:{en:'raises an eyebrow.',es:'arquea una ceja.'}});
    }
    if(!Number.isInteger(days)||days<1||days>MAX_DAYS||mine&&!addon&&(room.nights||1)+days>400)return dealClarify(state,counterpart,{en:'I take bookings for up to '+MAX_DAYS+' days at a time. How many shall it be?',es:'Reservo hasta '+MAX_DAYS+' días de una vez. ¿Cuántos serían?'});
    if(kind==='lodging'){for(const m of p.meals.add)meals.add(m);for(const m of p.meals.drop){meals.delete(m);if(gift)gift=gift.filter(x=>x!==m);}}else meals=new Set();
    if(addon&&!p.meals.add.length&&!extra&&!open)return null;
    if(addon&&open?.addon)for(const m of open.meals)meals.add(m);
    if(addon&&!mine&&meals.size)return dealClarify(state,counterpart,{en:'Meals on the bill go with a room, and you have none here. I can charge the bath alone, or a night with it all. Nothing was charged.',es:'Las comidas en la cuenta van con un cuarto, y aquí no tienes. Puedo cobrarte solo el baño, o una noche con todo. No se ha cobrado nada.'});
    // Whoever went home for the night is not lodged. "For the two of us" is one other person, the partner before the guide.
    const party=state.party.companions.filter(id=>state.npcs[id]&&!isOff(state.npcs[id])).sort((a,b)=>Boolean(state.npcs[a].service)-Boolean(state.npcs[b].service));
    const two=/\b(?:los dos|las dos|ambos|ambas|both|two of us|para dos|for two)\b/u.test(p.text),servings=kind==='lodging'?{...(open?.servings||{}),...(p.servings||{})}:{};
    for(const m of Object.keys(servings))if(!meals.has(m))delete servings[m];
    const extras=kind!=='lodging'||p.extras?.none?null:extra?{...(open?.extras||{}),...extra}:open?.extras||null;
    const guests=kind!=='lodging'?[]:[...new Set([...(open?.guests||(addon?room?.guests||[]:[])),...(p.us?(two?party.slice(0,1):party):party.filter(id=>new RegExp('(?:para|con|for|with|y|and|e)\\s+(?:\\p{L}+\\s+)?'+folded(state.npcs[id].name.en).split(' ')[0].replace(/[^\p{L}]/gu,''),'u').test(p.text)))])].slice(0,6);
    // Two breakfasts for one night are for two: the companion beside the player eats too.
    for(const id of party)if(!guests.includes(id)&&guests.length<6&&Object.values(servings).some(n=>n>days*(1+guests.length)))guests.push(id);
    let d=priceDeal({placeId:loc.placeId,siteId:loc.siteId??null,npc:counterpart?.id||null,...(target?{target:target.id}:{}),kind,days,meals:MEALS.filter(m=>meals.has(m)),guests,...(gift?.length?{gift}:{}),...(addon?{addon:true}:{}),...(Object.keys(servings).length?{servings}:{}),...(extras?{extras}:{}),...(activeInn(state)&&kind==='lodging'?{innId:activeInn(state).id}:{}),...(open?.haggled?{haggled:true}:{})},addon?{...rates,lodging:0}:rates);
    if(pays&&d.extras&&done?.key===billKey(d)&&!/\b(?:otr[oa]|another|segund[oa]|second)\b/u.test(p.text.replace(/\b(?:otra noche|another night)\b/gu,'')))return dealAct(state,'settled',counterpart,{en:'Already paid',es:'Ya está pagado'},{en:'It is already paid: '+termsText(d,dealMoney,state.npcs,'en')+'. Nothing more was charged.',es:'Ya está pagado: '+termsText(d,dealMoney,state.npcs,'es')+'. No se ha cobrado nada más.'},{en:spoken(counterpart,'en','waves the coin away.','That is paid already. Put it away.','It is already paid.'),es:spoken(counterpart,'es','aparta la moneda con un gesto.','Eso ya está pagado. Guárdala.','Ya está pagado.')},{dealStage:'settled'});
    if(open?.discount)d.discount=Math.min(d.base-1,Math.floor(open.discount*d.base/open.base));
    if(d.base<1||d.base>LIMITS.bits)return null;
    const total=dealTotal(d);

    // Less than the bill, said as an offer or a discount, is bargaining.
    const extraFor=p.extra&&p.amount!=null&&p.meals.add.length?Math.max(0,p.meals.add.length*(1+guests.length)*days*(rates.meal||0)-p.amount):0;
    const ask=p.less??(p.percent!=null?Math.max(1,Math.floor(d.base*p.percent/100)):extraFor||(p.offers&&p.amount!=null&&!p.extra&&p.amount<total&&(!pays||p.wantsLess||(p.days||open)&&p.amount*2>=total)?d.base-p.amount:null));
    if(!ai&&(p.wantsLess||ask)){
      const offer=pays&&(ask!=null)?{amount:p.offers?p.amount:undefined,tip:p.tip||0}:null;
      const h=dealHaggle(state,d,counterpart,ask,{pays:offer});
      if(h)return h;
    }
    const agreed=pays||(open||told?.includes(total))&&p.act==='accept'||open&&p.act==='yes'&&open.turn===state.history.turns;
    // A figure the keeper gave in the story that does not match the Atlas is shown, never charged by surprise.
    if(agreed&&!(p.asks&&p.act!=='pay')&&!(told?.length&&!told.includes(total)&&!(p.given>=total)&&!p.days))return dealPay(state,d,counterpart,p);
    return p.asks||p.days||p.meals.add.length||p.meals.drop.length||p.extra||extra||p.wantsLess||pays?dealQuote(state,d,counterpart):null;
  }

  // The clothing counter keeps its own basket (purchaseOffer); this adds bargaining, change and "keep it" to it.
  function basketDeal(state,offered,raw){
    const q=state.history.purchaseOffer;
    if(!q||q.turn!==state.history.turns||!sameSpot(state,q)||state.status!=='active')return null;
    const p=readDeal(raw,{judge:notAnAct}),vendor=activeShop(state);
    if(!p||p.days||p.hire)return null;
    const base=q.items.reduce((n,x)=>n+x.qty*x.price,0),total=base-(q.discount||0),M=dealMoney;
    const names=lang=>q.items.map(x=>(x.qty>1?x.qty+' × ':'')+textOf(world.item(x.id).item,lang)).join(', ');
    const quote=(discount,{hold=false,note=null}={})=>{
      const due=base-discount,text={en:(note?note.en+' ':'')+names('en')+': '+M(due,'en')+'. Nothing has been paid yet.',es:(note?note.es+' ':'')+names('es')+': '+M(due,'es')+'. Todavía no se ha pagado nada.'};
      const line=lang=>(note?note[lang]+' ':'')+names(lang)+': '+M(due,lang)+'.'+(hold?(lang==='es'?' No puedo bajar más.':' I can’t go lower.'):'');
      return dealAct(state,'basket',vendor,{en:'Price: '+names('en'),es:'Precio: '+names('es')},text,{en:spoken(vendor,'en',hold?'smooths the cloth and shakes their head.':'smooths the cloth.',line('en'),text.en),es:spoken(vendor,'es',hold?'alisa la tela y niega con la cabeza.':'alisa la tela.',line('es'),text.es)},{minutes:3,dealStage:'quote',deal:{basket:{...q,discount,haggled:true}}});
    };
    if(p.given!=null&&p.given>=total&&(p.act==='pay')){
      const tip=p.keep?p.given-total:p.tip||0;
      if(p.given>state.purse.bits)return null;
      const paid=marketRequest(state,offered,"I'll take it",{tipOverride:tip&&vendor?{bits:tip,npc:vendor.id}:null});
      if(paid?.kind!=='buy')return paid;
      const back=p.given-total-(p.keep?tip:0);
      return {...paid,shopPayment:true,outcome:{...paid.outcome,text:{en:paid.outcome.text.en+(back&&!p.keep?' You get '+M(back,'en')+' back.':''),es:paid.outcome.text.es+(back&&!p.keep?' Te devuelven '+M(back,'es')+'.':'')}}};
    }
    const ask=p.less??(p.percent!=null?Math.max(1,Math.floor(base*p.percent/100)):p.offers&&p.amount<total&&p.act!=='pay'?base-p.amount:null);
    if(!p.wantsLess&&ask==null)return null;
    if(q.haggled)return quote(q.discount||0,{hold:true});
    const b=bargain(vendor,1,base,ask);
    if(b.granted)return quote(b.granted);
    if(b.absurd)return quote(0,{hold:true});
    const yes=quote(b.win,{note:{en:'You drive a fair bargain.',es:'Sabes negociar.'}}),no=quote(0,{hold:true});
    return {id:'deal:haggle',kind:'deal',...(vendor?{npc:vendor.id}:{}),minutes:5,dealStage:'haggle',label:{en:'Bargain over the price ('+M(total,'en')+')',es:'Regatea el precio ('+M(total,'es')+')'},check:{skill:'persuasion',dc:b.dc,mode:'normal'},success:{...yes.outcome,from:yes},failure:{...no.outcome,from:no}};
  }

  // Meals that come with a paid room are served, not sold.
  const mealToday=(state,r,m)=>r.mealDay?.day===clockOf(state).dayOfStory&&r.mealDay.taken.includes(m);
  const minuteOf=state=>{const c=clockOf(state).time;return c.hour*60+c.minute;};
  const servingNow=(state,m)=>{const now=minuteOf(state);return now>=MEAL_HOURS[m][0]&&now<MEAL_HOURS[m][1];};
  function boardActions(state,r){
    return MEALS.filter(m=>r.meals?.[m]>0&&!mealToday(state,r,m)&&servingNow(state,m)).map(m=>({id:'lodging:meal:'+m,kind:'lodging',mealUse:m,minutes:20,label:{en:'Have your '+MEAL_NAMES[m].en+' (included)',es:(m==='dinner'?'Toma tu ':'Toma tu ')+MEAL_NAMES[m].es+' ('+(m==='dinner'?'incluida':'incluido')+')'},
      outcome:{text:{en:'Your '+MEAL_NAMES[m].en+' is served. It came with the room; there is nothing to pay.',es:(m==='dinner'?'Te sirven la cena. Venía':'Te sirven el '+MEAL_NAMES[m].es+'. Venía')+' con el cuarto; no hay nada que pagar.'},effects:[]}}));
  }
  function mealRequest_(state,offered,raw){
    const r=activeRoom(state);
    if(!r?.meals||!sameSpot(state,r)||openDeal(state)||activeShop(state)||readDeal(raw)?.days)return null;
    const t=folded(raw),why=notAnAct(raw);
    if(['negation','hypothetical','inquiry'].includes(why)||/\b(?:cuanto|how much|agreg\w*|anad\w*|incluye\w*|incluir|add|include|manana|tomorrow|compr\w+|buy|propina|tip)\b/u.test(t.replace(/\b(?:esta|por la|de la|in the|this) (?:manana|morning)\b/gu,'')))return null;
    if(!/\b(?:pido|pedir|quiero|quisiera|tomo|tomar|como|comer|desayun\w+|almuerz\w+|almorz\w+|cen(?:o|ar|amos)|sirv\w+|trae\w*|traig\w+|bajo a|vengo a|vamos a|me siento|order|have|eat|want|like|bring|serve|sit down|ask for|come down)\b/u.test(t))return null;
    const asked=MEALS.find(m=>dealMeals(raw).add.includes(m))||(/\b(?:desayunar|desayuno|desayunamos)\b/u.test(t)?'breakfast':/\b(?:almorzar|almorzamos)\b/u.test(t)?'lunch':/\b(?:ceno|cenar|cenamos)\b/u.test(t)?'dinner':/\b(?:comida|algo de comer|meal|something to eat)\b/u.test(t)?MEALS.find(m=>r.meals[m]>0&&!mealToday(state,r,m)&&servingNow(state,m)):null);
    if(!asked||!r.meals[asked])return null;
    const ready=offered.find(a=>a.id==='lodging:meal:'+asked&&a.available);
    if(ready)return ready;
    const es=MEAL_NAMES[asked].es,en=MEAL_NAMES[asked].en,la=asked==='dinner'?'La cena':'El '+es;
    const text=mealToday(state,r,asked)?{en:'You already had today’s '+en+'. Nothing was charged.',es:'Hoy ya tomaste '+(asked==='dinner'?'la cena':'el '+es)+'. No se cobró nada.'}:{en:upper(en)+' is included with your room, but the kitchen is not serving it at this hour. Nothing was charged.',es:la+' está incluid'+(asked==='dinner'?'a':'o')+' con tu cuarto, pero a esta hora la cocina no '+(asked==='dinner'?'la':'lo')+' sirve. No se cobró nada.'};
    return {id:'look:board',kind:'look',minutes:0,dealStage:'clarify',label:{en:'Ask for '+en,es:'Pide '+(asked==='dinner'?'la cena':'el '+es)},outcome:{text,effects:[]}};
  }
  // The bill the narrator proposed and the engine accepted. It waits a few turns, where it was offered.
  const openBill=state=>{const b=state.history.bill;return b&&state.status==='active'&&sameSpot(state,b)&&state.history.turns-b.turn<BILL.turns&&(!b.npc||npcsHere(state).some(n=>n.id===b.npc))?b:null;};
  function payBill(state,b){
    const M=lang=>dealMoney(b.bits,lang),who=b.npc?state.npcs[b.npc]:null,to=lang=>who?(lang==='es'?' a ':' ')+textOf(who.name,lang):'';
    const room=b.kind!=='goods'||state.inventory.length<LIMITS.inventory,available=state.purse.bits>=b.bits&&room;
    return {id:'bill:pay',kind:'service',...(who?{npc:who.id}:{}),minutes:2,price:b.bits,billPaid:b,available,reason:available?null:room?'purse':'inventory_full',
      label:{en:'Pay: '+b.name+' · '+M('en'),es:'Paga: '+b.name+' · '+M('es')},
      outcome:available?{text:{en:'You pay'+to('en')+' '+M('en')+': '+b.name+'. It is settled.',es:(who?'Le pagas':'Pagas')+to('es')+' '+M('es')+': '+b.name+'. Queda saldado.'},
        effects:[{type:'bits',delta:-b.bits,why:'service'},...(who?[{type:'npc_memory',npc:who.id,text:'The player paid '+b.bits+' Bits for '+b.name+'.'}]:[])]}
        :{text:room?{en:'It is '+M('en')+', and you are carrying '+dealMoney(state.purse.bits,'en')+'. No coin changed hands.',es:'Son '+M('es')+', y llevas '+dealMoney(state.purse.bits,'es')+'. No ha cambiado de manos ninguna moneda.'}:{en:'You have no room for it. No coin changed hands.',es:'No tienes espacio. No ha cambiado de manos ninguna moneda.'},effects:[]}};
  }
  // An apple pie is bought by saying so: in the street, at an inn or wherever the story stands, never behind a private door.
  function treatRequest(state,action){
    if(!['free','direction'].includes(action.type)||state.status!=='active'||state.pendingCheck||inFight(state)||lawStop(state)||privateScene(state)||activeShop(state)||activeArmory(state)||openDeal(state))return null;
    const parts=splitPlayerInput(action.text||''),raw=action.type==='direction'?action.text:parts.oocOnly?parts.outOfCharacter.join('. '):parts.inCharacter,last=state.history.lastExchange;
    if(openBill(state)&&answersBill(raw,openBill(state),{judge:notAnAct,latest:true}))return null;
    if(readWork(raw))return null; // A month of work is not sold at a stall.
    const t=readTreat(raw,{judge:notAnAct,heard:sameSpot(state,last)?(last.player||'')+' . '+(last.reply||''):''});if(!t)return null;
    const listed=world.marketAt(state.location.placeId).some(r=>[r.name.en,r.name.es].some(n=>[t.name.en,t.name.es].some(x=>productName(n)===productName(x))));
    if(listed)return null;
    const bill={turn:state.history.turns+1,placeId:state.location.placeId,siteId:state.location.siteId??null,name:t.name[state.language],kind:'goods',bits:t.bits,npc:null},pay=payBill(state,bill),M=l=>dealMoney(t.bits,l);
    return {...pay,treat:true,minutes:5,label:{en:'Buy: '+t.name.en+' · '+M('en'),es:'Compra: '+t.name.es+' · '+M('es')},outcome:{...pay.outcome,...(pay.available?{text:{en:'You find a stall nearby and pay '+M('en')+'. You now carry: '+t.name.en+'.',es:'Encuentras un puesto cercano y pagas '+M('es')+'. Ahora llevas: '+t.name.es+'.'}}:{})}};
  }
  function billRequest(state,raw){
    const b=openBill(state);if(!b||(state.history.deal?.turn||0)>b.turn)return null;
    const answer=answersBill(raw,b,{judge:notAnAct,latest:b.turn===state.history.turns});
    return answer==='pay'?payBill(state,b):null;
  }
  // A new meal at the counter is separate from a paid stay. Only use the
  // keeper's latest quote, or one explicit retry after the old rent refusal.
  function counterMeal(state,raw){
    const h=state.history,host=activeInn(state);
    if(!host||h.focus!==host.id||!sameSpot(state,h.lastExchange)||state.status!=='active'||state.pendingCheck||inFight(state)||state.table||openDeal(state)||openBill(state)||h.purchaseOffer?.turn===h.turns)return null;
    const t=folded(raw).replace(/[*.!]/gu,'').trim();
    const simple=/^(?:(?:le |te )?pago|(?:i |we )?pay(?: him| her| them)?)$/u.test(t);
    const explicit=/^(?:(?:le |te )?pago \d+ olas? por (?:el |la |las |los )?|(?:i |we )?pay(?: him| her| them)? \d+ bits? for (?:the )?)(?:(?:\d+|\p{L}+) (?:porciones (?:del? |de la )?|servings of ))?(?:almuerzos?|comidas?|cenas?|desayunos?|lunch(?:es)?|meals?|dinners?|breakfasts?)$/u.test(t);
    if(!simple&&!explicit)return null;
    const last=folded(h.lastExchange.reply);
    const short=/(?:no alcanza\. no ha cambiado de manos ninguna moneda|does not cover it\. no coin has changed hands)/u.test(last);
    const retry=explicit&&(/ya me pagaste, \d+ noches?|you.ve paid already, \d+ nights?/u.test(last)||short);
    // Deal refusals replace lastExchange but are not appended to replies.
    const quote=retry?h.replies?.at(-1):h.lastExchange.reply;
    const clarify=()=>({id:'look:told-price',kind:'look',minutes:0,dealStage:'clarify',label:{en:'Check the meal bill',es:'Revisa la cuenta de la comida'},outcome:{text:{en:'Ask the keeper for the meal total again. Nothing was charged.',es:'Pide de nuevo el total de la comida al posadero. No se cobró nada.'},effects:[]}});
    if(explicit&&h.recent.at(-1)?.action==='bill:pay'){
      const receipt=clarify();
      receipt.outcome.text={en:'The last bill was settled. Nothing more was charged.',es:'La última cuenta ya está saldada. No se cobró nada más.'};
      return receipt;
    }
    if(!quote||ROOM.test(folded(quote))||/\b(?:no cobro|gratis|incluid[oa]s?|included|free|no charge|pagad[oa]s?|paid|cada|each|por persona|per person)\b/u.test(folded(quote)))return explicit?clarify():null;
    const food=toldPrice([quote],FOOD),p=toldPayment(raw,{replies:[quote],judge:notAnAct});
    if(!food||food.each||food.bits<1||food.bits>BILL.service||p?.kind!=='meal'||explicit&&p.bits!==food.bits||coinAmounts(quote).length!==1)return explicit?clarify():null;
    const meals=dealMeals(quote).add,counts=dealServings(quote),ordered=dealServings(t);
    if(explicit&&(dealMeals(t).add.some(m=>!meals.includes(m))||Object.keys(ordered).some(m=>counts[m]&&counts[m]!==ordered[m])))return clarify();
    if(retry&&short){
      // An older client priced the meal as board. The rejected tender must
      // match the actual meal quote, never the larger lodging calculation.
      const amounts=coinAmounts(last);
      if(amounts.length!==2||amounts[1]!==food.bits||amounts[0]<=food.bits)return clarify();
    }
    const board=activeRoom(state)?.meals;
    if(board&&meals.some(m=>board[m]>0))return explicit?clarify():null;
    return payBill(state,{turn:h.turns+1,placeId:state.location.placeId,siteId:state.location.siteId??null,name:mealName(raw,state.language).slice(0,60),kind:'service',bits:food.bits,npc:host.id});
  }
  // "Te voy a pagar 1 Ancla por un mes de trabajo": wages promised are not wages paid, by any of the ways below.
  const wagesPromised=raw=>Boolean(readWork(raw))&&/\b(?:voy a|vamos a|will|going to|pagare|pagaremos|dare|daremos|manana|tomorrow|cuando|when|puedo|can|podria|could)\b|['’]ll\b/u.test(folded(raw));
  const directDealOf=(state,offered,raw)=>wagesPromised(raw)?null:(asksToWed(raw)&&!inFight(state)?offered.find(a=>a.wed&&a.available):null)||fightRequest(state,raw)||(inFight(state)?null:lawRequest(state,raw))||billRequest(state,raw)||gameRequest(state,raw)||packRequest(state,offered,raw)||healerRequest(state,offered,raw)||counterMeal(state,raw)||mealRequest_(state,offered,raw)||basketDeal(state,offered,raw)||dealRequest(state,raw)||roomRequest(state,raw)||toldRequest(state,offered,raw);
  // The last replies, without those from before the latest payment: a price that was paid is not owed again.
  function heardLately(state){
    const paid=state.history.recent.findLast?.(x=>['bill:pay','lodging:rent'].includes(x.action))?.turn??-1,since=state.history.turns-paid;
    if(since<=0)return [];
    const last=sameSpot(state,state.history.lastExchange)?state.history.lastExchange.reply||'':'',old=(state.history.replies||[]).slice(-since);
    return last&&old.at(-1)?.slice(0,30)!==last.replace(/\s+/gu,' ').slice(0,30)?[...old,last]:old;
  }
  // A breakfast or a room whose price was only said in the story, and that the player now pays. The room is the one the
  // town lets, at its own price; food costs what was asked for it. Nothing is charged without the player's word.
  function toldRequest(state,offered,raw){
    if(state.status!=='active'||state.pendingCheck||activeShop(state)||privateScene(state)||inFight(state)||state.table||state.history.purchaseOffer?.turn===state.history.turns||openDeal(state))return null;
    const heard=heardLately(state),M=(n,l)=>dealMoney(n,l),clarify=(en,es,deal=null)=>({id:'look:told-price',kind:'look',minutes:0,dealStage:'clarify',label:{en:'Ask the price',es:'Pregunta el precio'},outcome:{text:{en,es},effects:[],...(deal?{deal}:{})}});
    const rent=offered.find(a=>a.id==='lodging:rent'),room=activeRoom(state);
    // Coins for the room were handed over as coins and nothing more. Going to it now makes it theirs, once.
    if(!room&&rent&&claimsRoom(raw)){
      const got=npcsHere(state).flatMap(n=>n.memory.map(m=>({n,m,bits:Number(m.text.match(/^Received (\d+) Bits from the player\.$/u)?.[1]||0)}))).filter(x=>x.bits>=rent.price&&state.history.turns-x.m.turn<=40&&(namesIn(folded(raw),x.n)||ROOM.test(folded((x.n.lastExchange?.player||'')+' '+(x.n.lastExchange?.reply||''))))).at(-1);
      if(got)return {...rent,npc:got.n.id,price:0,available:true,reason:null,roomReceipt:{npc:got.n.id,turn:got.m.turn,text:got.m.text,bits:rent.price},label:{en:'Go up to the room you paid for',es:'Sube al cuarto que pagaste'},outcome:{text:{en:'You already paid '+got.n.name.en+' '+M(got.bits,'en')+'. The room is yours for 24 hours, and you go in. Nothing more is charged.',es:'Ya le pagaste '+M(got.bits,'es')+' a '+got.n.name.es+'. El cuarto es tuyo por 24 horas, y entras. No se cobra nada más.'},effects:[]}};
    }
    if(!room&&rent&&!(state.personalPlaces||[]).length&&goesToRoom(raw)&&state.history.recent.at(-1)?.action!=='look:told-price')return clarify('You have no paid room here right now; a room lasts 24 hours from when it is paid. Another 24 hours is '+M(rent.price,'en')+'. Nothing has been charged; pay for the room and it is yours. If you live here, say where: my house, or my room at somebody\'s.','Ahora mismo no tienes un cuarto pagado aquí; cada cuarto dura 24 horas desde que se paga. Otras 24 horas son '+M(rent.price,'es')+'. No se ha cobrado nada; paga el cuarto y es tuyo. Si vives aquí, di dónde: mi casa, o mi cuarto en casa de alguien.');
    const p=toldPayment(raw,{replies:heard,judge:notAnAct});
    if(!p){
      // The same coins again, right after paying.
      const last=state.history.recent.at(-1);
      return last?.action==='bill:pay'&&toldPayment(raw,{replies:state.history.replies||[],judge:notAnAct})&&!directSale(state,offered,raw)?clarify('It is already paid. Nothing more was charged.','Ya está pagado. No se ha cobrado nada más.'):null;
    }
    if(directSale(state,offered,raw))return null;
    if(p.kind==='room'){
      if(!rent||room)return null;
      const told=toldPrice(heard,ROOM);
      if(rent.price>state.purse.bits)return clarify('The room is '+M(rent.price,'en')+' for 24 hours, and you are carrying '+M(state.purse.bits,'en')+'. No coin changed hands.','El cuarto son '+M(rent.price,'es')+' por 24 horas, y llevas '+M(state.purse.bits,'es')+'. No ha cambiado de manos ninguna moneda.');
      const asked=state.history.recent.at(-1)?.action==='look:told-price';
      if(!asked&&(p.bits!=null?p.bits<rent.price:told&&told.bits!==rent.price))return clarify('The room is '+M(rent.price,'en')+' for 24 hours. Nothing has been charged yet; pay for the room and it is yours.','El cuarto son '+M(rent.price,'es')+' por 24 horas. Todavía no se ha cobrado nada; paga el cuarto y es tuyo.');
      return rent;
    }
    const r=room;if(r?.meals&&Object.values(r.meals).some(n=>n>0)&&sameSpot(state,r))return null;
    const last=state.history.recent.at(-1);
    if(last?.action==='bill:pay'&&!toldPrice(heard,FOOD))return clarify('It is already paid. Nothing more was charged.','Ya está pagado. No se ha cobrado nada más.');
    const open=openBill(state);
    if(open)return p.bits==null||p.bits===open.bits?payBill(state,open):null;
    const people=npcsHere(state).filter(n=>n.status!=='companion'),t=folded(raw),lines=folded(heard.at(-1)||'');
    const who=people.find(n=>namesIn(t,n))||people.find(n=>namesIn(lines,n))||people.find(n=>n.id===state.history.focus)||null;
    const heads=1+npcsHere(state).filter(n=>n.status==='companion').length,told=toldPrice(heard,FOOD),due=told&&(told.each?told.bits*heads:told.bits);
    const bill=bits=>({turn:state.history.turns+1,placeId:state.location.placeId,siteId:state.location.siteId??null,name:mealName(raw,state.language).slice(0,60),kind:'service',bits,npc:who?.id||null});
    if(p.bits==null&&due==null){
      if(state.history.recent.slice(-3).some(x=>/^(?:compras|pagas|compra:|you (?:purchase|buy|pay)|buy:)/u.test(folded(x.summary||'').trim())||String(x.action||'').startsWith('buy:')))return null;
      if(!who&&!heard.some(x=>FOOD.test(folded(x))))return null;
      const bits=dealRates(world,state.location.placeId).meal*heads;
      return bits>BILL.service?null:clarify('That is '+M(bits,'en')+' for '+(heads>1?heads+' of you':'you')+'. Nothing has been charged yet; say that you pay.','Son '+M(bits,'es')+' por '+(heads>1?'los '+heads:'tu comida')+'. Todavía no se ha cobrado nada; di que pagas.',{bill:bill(bits)});
    }
    const bits=p.bits??due;
    if(p.bits!=null&&due!=null&&p.bits<due&&!told.each)return clarify('It is '+M(due,'en')+'. Nothing has been charged yet.','Son '+M(due,'es')+'. Todavía no se ha cobrado nada.',due<=BILL.service?{bill:bill(due)}:null);
    if(due==null&&bits>BILL.service)return null;
    return payBill(state,bill(bits));
  }
  const directSale=(state,offered,raw)=>{const m=marketRequest(state,offered,raw);return Boolean(m&&(m.kind==='buy'||m.quote));};
  // "*alquilo un cuarto para los dos*", "¿nos das una habitación?": a room without a number of nights is tonight's.
  // The keeper names the price for whoever is staying; nothing is paid until the player says yes.
  function roomRequest(state,raw){
    const host=innHost(state,folded(raw));if(!host||state.status!=='active'||activeRoom(state)||openDeal(state)||privateScene(state))return null;
    const t=folded(raw).replace(/[*"“”«»¡!¿?.,]/gu,' ').replace(/\s+/gu,' ').trim();
    if(!/\b(?:habitacion|cuarto|recamara|room)\b/u.test(t)||/\b(?:mi|nuestr[oa]|su|tu|my|our|his|her|your) (?:habitacion|cuarto|recamara|room)\b|\b(?:cuarto de (?:bano|hora)|subi\w*|limpi\w*|common room|quarter)\b/u.test(t))return null;
    if(['negation','hypothetical'].includes(notAnAct(raw.replace(/["“”«»]/gu,' '))))return null;
    if(!/\b(?:quier\w+|queremos|quisier\w+|necesit\w+|pid[eoi]\w*|alquil\w+|rent\w*|reserv\w+|tom(?:o|amos|aremos)|pag(?:o|amos)|den(?:os|me)|dan(?:os)|dame|nos (?:das?|da|dan|alquilas?)|me (?:das?|da|alquilas?)|tien(?:es?|en)|hay|want|need|would like|take|book|give (?:us|me)|have|get)\b/u.test(t)&&!/^(?:una?|a) (?:cuarto|habitacion|room)\b/u.test(t))return null;
    const together=npcsHere(state).filter(n=>n.status==='companion'&&!isOff(n)),alone=/\b(?:para mi(?: solo| sola)?$|para una persona|solo para mi|for myself|just (?:for )?me|for one)\b/u.test(t);
    return dealRequest(state,raw,{ai:{days:1,meals:{add:[],drop:[]},us:!alone&&together.length>0,lodging:true,asks:false}});
  }
  function isLocalDeal(state,action,catalog=[]){
    if(shoppingInvitation(state,action))return false;
    if(groupWait(state,action)||shoppingDeparture(state,action))return true;
    if(state.status!=='active'||state.pendingCheck)return false;
    if(action.type==='choice')return action.choiceId==='deal:confirm'||isPackChoice(action.choiceId)||/^(?:change|consume|healer|lodging:meal):/u.test(action.choiceId||'');
    if(action.type!=='free')return false;
    const input=splitPlayerInput(action.text||'');
    if(input.outOfCharacter.length||rentIntent(input.inCharacter,{judge:notAnAct})||wageIntent(input.inCharacter)||storyTrip(input.inCharacter,{replies:lately(state)}))return false;
    state=syncLiving(world,structuredClone(state),clockOf(state));expireRoom(state);
    const offered=affordances(state,catalog);
    if(shopCheckoutSequence(state,offered,input.inCharacter)||shopPaymentRequest(state,offered,input.inCharacter)?.kind==='buy')return false;
    const x=directDealOf(state,offered,input.inCharacter);
    return Boolean(x&&!x.check&&(x.packed||onlyBusiness(input.inCharacter)));
  }
  // Who the keeper is, how they trade, and what is already closed. Facts for the narrator, never a new offer.
  function tradeContext(state){
    const lang=state.language,host=innHost(state)||activeShop(state),d=openDeal(state),s=recentlySettled(state),services=activeServices(state);
    if(!host&&!d&&!s&&!services.length)return null;
    return {...(host?{keeper:host.id,temper:temperOf(host),...(pastTips(host)?{rememberedTipsBits:pastTips(host)}:{})}:{}),
      ...(d?{openQuote:{terms:termsText(d,dealMoney,state.npcs,lang),totalBits:dealTotal(d),paid:false,...(d.haggled?{final:true}:{})}}:{}),
      ...(s?{settled:{paid:true,totalBits:s.total,days:s.days,note:'Closed. Never quote, ask for coins or confirm it again; move the scene on.'}}:{}),
      ...(services.length?{services:services.map(x=>({what:HIRE_NAMES[x.kind][lang],...(x.npc?{npc:x.npc}:{}),paid:true,daysLeft:Math.ceil((x.expiresAt-state.time.elapsedMinutes)/DAY)}))}:{})};
  }

  function startable() {
    return world.lore.starts.filter(s => s.status !== 'blocked').map(s => ({ ...s, scenario: byStart.get(s.id)?.id || null }));
  }

  function createState({ characterInput, preferences, origin, startId, language, epoch }) {
    const start = world.start(startId);
    if (!start || start.status === 'blocked') throw new TurnError('start_unavailable', 'This start is not available', 422);
    const scenario = byStart.get(start.id) || null;
    const state = newState({
      characterInput, preferences, origin, language, epoch, worldVersion: world.worldVersion, world,
      start: { id: start.id, scenario: scenario?.id || null, placeId: start.id, siteId: scenario?.start.siteId ?? start.sites?.[0]?.id ?? null },
    });
    for (const n of scenario?.npcs || []) {
      state.npcs[n.id] = {
        id: n.id, entry: null, saveLocal: true, name: n.name, role: n.role, placeId: n.placeId, siteId: n.siteId ?? null,
        status: 'present', met: false, relationship: { trust: 0, respect: 0, affection: 0, grievances: [] }, memory: [],
      };
    }
    return validateState(syncLiving(world,state,clockOf(state)), world);
  }

  const activeRoom = state => state.lodging && state.time.elapsedMinutes < state.lodging.expiresAt ? state.lodging : null;
  // What the player wrote about somebody they know goes beside the portrayal that person already has.
  const withNote = (state, n, identity) => noteOf(state, n.id) ? { ...(identity || { saveLocal: true }), playerNotes: noteOf(state, n.id) } : identity;
  const privateScene = state => Boolean(privateInterior(state));
  const physicallyHere = state => Object.values(state.npcs).filter(n => privateScene(state)
    ? [privateInterior(state).guestId,privateInterior(state).secondGuestId,privateInterior(state).hostId].includes(n.id) && n.met && !isOff(n) && (n.status==='present'||(n.status==='companion'&&state.party.companions.includes(n.id)))
    : n.status === 'companion' && !isOff(n) || n.status !== 'companion' && (n.shopKind?publicKeeper(state)?.id===n.id:!publicKeeper(state)&&n.status === 'present' && n.placeId === here(state).placeId && (!n.siteId || n.siteId === here(state).siteId)));
  // The room, inn, shop or home somebody stayed in; a street or a district is not a place to find them again.
  const spotOf = state => { const inside=privateInterior(state),keeper=publicKeeper(state),id=inside?'in:'+(inside.id||'room'):keeper?'at:'+keeper.id:null; return id?[state.location.placeId,state.location.siteId||'',id].join('|').slice(0,240):null; };
  const npcsHere = state => physicallyHere(state).filter(n=>!(state.history.sceneApart||[]).includes(n.id));
  // Restore an already narrated public-scene visitor only after explicit player
  // confirmation. Do not replace a scheduled actor, move a known remote NPC,
  // grant room access, revive anyone, recruit, or create canonical lore.
  const castNames=(name,query)=>[name?.en,name?.es].filter(Boolean).some(n=>folded(n)===query||folded(n.split(/\s+/u)[0])===query);
  function castCandidate(state,query){
    if(state.status!=='active'||state.pendingCheck||privateScene(state)||typeof query!=='string'||!query.trim()||query.length>60)return null;
    const actors=Object.values(state.npcs).filter(n=>castNames(n.name,query));
    const contacts=(state.personalContacts||[]).filter(c=>!state.npcs[c.id]&&castNames({en:c.name,es:c.name},query));
    if(actors.length+contacts.length>1)return null;
    if(actors.length===1){
      const n=actors[0],contact=(state.personalContacts||[]).find(c=>c.id===n.id);
      if(n.shopKind&&publicKeeper(state)?.id!==n.id)return null;
      if(n.status!=='present'||n.companionSeparated||(state.history.sceneApart||[]).includes(n.id))return null;
      if(physicallyHere(state).some(x=>x.id===n.id))return {id:n.id,name:n.name,kind:contact?'contact':'existing'};
      if(contact&&contact.placeId===state.location.placeId)return {id:n.id,name:n.name,kind:'contact'};
      // Save-local visitors in the same town can have their earlier scene restored.
      if(n.saveLocal&&n.id.startsWith('local:scene:')&&n.placeId===state.location.placeId)return {id:n.id,name:n.name,kind:'visitor'};
      return null;
    }
    if(Object.keys(state.npcs).length>=LIMITS.npcs)return null;
    if(contacts.length===1){
      const c=contacts[0];
      return c.placeId===state.location.placeId?{id:c.id,name:{en:c.name,es:c.name},kind:'contact'}:null;
    }
    const folk=[...world.entries.values()].filter(e=>e.category==='folk'&&castNames(e.title,query));
    if(folk.length>1)return null;
    const entry=folk[0];
    if(entry&&(isScheduledRosterNpc(entry.id)||Object.values(state.npcs).some(n=>n.entry===entry.id)||(state.personalContacts||[]).some(c=>c.atlasId===entry.id)))return null;
    if(!/^[\p{L}][\p{L}'’-]*(?: [\p{L}][\p{L}'’-]*){0,2}$/u.test(query))return null;
    const name=query.split(' ').map(n=>n[0].toUpperCase()+n.slice(1)).join(' ');
    const id='local:scene:'+Array.from({length:LIMITS.npcs},(_,i)=>i+1).find(i=>!state.npcs['local:scene:'+i]);
    return {id,name:entry?.title||{en:name,es:name},kind:'new',entry:entry?.id||null};
  }
  function castOffer(state){
    const q=state.history.castOffer;
    if(!q||q.turn!==state.history.turns||q.placeId!==state.location.placeId||q.siteId!==(state.location.siteId??null))return null;
    const candidate=castCandidate(state,q.name);
    return candidate?.id===q.candidateId?{...q,candidate,actionId:'cast:confirm:'+q.turn}:null;
  }
  function restoreCast(state,candidate){
    if(candidate.kind==='contact')return restoreContactHere(state,world,candidate.id);
    if(candidate.kind==='new'){
      state.npcs[candidate.id]={id:candidate.id,entry:candidate.entry,saveLocal:true,name:candidate.name,role:{en:'Visitor in this scene',es:'Visitante en esta escena'},placeId:state.location.placeId,siteId:state.location.siteId??null,status:'present',met:true,relationship:{trust:0,respect:0,affection:0,grievances:[]},memory:[]};
    }else{
      const n=state.npcs[candidate.id];
      n.met=true;
      if(candidate.kind==='visitor')n.siteId=state.location.siteId??null;
    }
    return state.npcs[candidate.id];
  }
  // Somebody of a companion's family, met at their house, may come along if asked. They are not guests of the player's room.
  const ofTheHouse = (state,n) => Boolean(n?.met&&!n.unnamed&&!n.shopKind&&!n.service&&isImprovised(state,n)&&((state.history.storyPlace?.folk||[]).includes(n.id)||/'s (?:mother|father|(?:little )?(?:sister|brother)|grandmother|grandfather|aunt|uncle)$/u.test(n.role?.en||'')));
  const mayJoin = (state,n) => personalCompanion(state,n)||ofTheHouse(state,n);
  const personalCompanion = (state,n) => n?.met&&n.saveLocal&&(state.personalContacts||[]).some(c=>c.id===n.id&&c.stage==='met');
  const partyPresence = state => state.party.companions.map(id=>({
    id,name:state.npcs[id].name,present:npcsHere(state).some(n=>n.id===id),...(isOff(state.npcs[id])?{away:state.npcs[id].offDuty.appointment?'Away until the agreed evening meeting; not present.':'Away for now; still in the party, not in this scene.'}:{}),
  }));
  // Contacts have a second authoritative location record, which must move with their NPC.
  function placeNpc(state,id,placeId,siteId){
    Object.assign(state.npcs[id],{placeId,siteId:siteId??null});
    const c=(state.personalContacts||[]).find(x=>x.id===id);
    if(c)Object.assign(c,{placeId,siteId:siteId??null});
  }
  function preserveRoutineEncounter(before,next,selected,addressed=null){
    if(JSON.stringify(before.location)!==JSON.stringify(next.location)||privateScene(before)!==privateScene(next))return;
    const target=selected?.npc&&['talk','quest','social','approach','lodging'].includes(selected.kind)?selected.npc:(!selected?addressed:null);
    // A newly met actor or a rejoined acquaintance can finish the chosen conversation.
    if(target&&hasLocalRoutine(next,next.npcs[target])&&next.npcs[target].met&&npcsHere(next).some(n=>n.id===target)){
      next.history.focus=target;
      return;
    }
    const old=next.history.focus;
    if(old&&hasLocalRoutine(next,next.npcs[old])&&next.time.elapsedMinutes-before.time.elapsedMinutes>=60){
      next.history.focus=null;
      next.history.lastExchange=null;
    }
  }
  function routineTransitions(before,next,selected,lang){
    // Only witnesses in the same public scene get a transition; don't report travel,
    // parting, room scenes, companions, unseen NPCs or private whereabouts.
    if(JSON.stringify(before.location)!==JSON.stringify(next.location)||privateScene(before)||privateScene(next)||
      before.time.elapsedMinutes===next.time.elapsedMinutes||['part','dismiss','approach','recruit'].includes(selected?.kind))return [];
    const a=new Set(npcsHere(before).filter(n=>n.met&&hasLocalRoutine(before,n)).map(n=>n.id));
    const b=new Set(npcsHere(next).filter(n=>n.met&&hasLocalRoutine(next,n)).map(n=>n.id));
    const notes=[];
    for(const id of a)if(!b.has(id)&&hasLocalRoutine(next,next.npcs[id]))notes.push(lang==='es'?textOf(next.npcs[id].name,lang)+' ya no está aquí.':textOf(next.npcs[id].name,lang)+' is no longer here.');
    for(const id of b)if(!a.has(id)&&before.npcs[id]?.met&&hasLocalRoutine(before,before.npcs[id]))notes.push(lang==='es'?textOf(next.npcs[id].name,lang)+' llega al lugar.':textOf(next.npcs[id].name,lang)+' arrives in the area.');
    return notes.slice(0,2);
  }
  const roomView = state => {
    const r=activeRoom(state);if(!r)return null;
    const site=r.siteId?world.siteOf(r.placeId,r.siteId):null;
    return {...r,town:world.entry(r.placeId)?.title,district:site?.name||site?.label||null,minutesLeft:r.expiresAt-state.time.elapsedMinutes,nightsLeft:nightsLeft(r,state.time.elapsedMinutes),until:clockAt(state.time.epoch,r.expiresAt),board:MEALS.filter(m=>r.meals?.[m]>0).map(m=>({meal:m,name:MEAL_NAMES[m],left:r.meals[m],today:mealToday(state,r,m)})),shares:(r.guests||[]).map(id=>state.npcs[id]?.name).filter(Boolean),
      guest:r.guestId?state.npcs[r.guestId]?.name:null,invited:r.invitedId?state.npcs[r.invitedId]?.name:null};
  };
  const roomScene = state => privateScene(state)?{venue:null,present:[],karnivool:null,spatialFacts:activePersonalPlace(state)?(state.language==='es'?'Dentro de '+activePersonalPlace(state).name+'. Acceso personal establecido; no es una posada. Solo el reparto presente está dentro. Quienes están ausentes siguen fuera de escena.':'Inside '+activePersonalPlace(state).name+'. Established personal access; not an inn. Only the present cast is inside. Away companions remain off-scene.'):(state.language==='es'?'Interior de tu cuarto privado en la posada. Solo el reparto presente está dentro. Los ausentes siguen fuera de escena.':'Inside your rented private inn room. Only the present cast is inside. Away companions remain off-scene.')} : publicKeeper(state)?{venue:null,present:[],karnivool:null,spatialFacts:state.language==='es'?'Dentro de '+textOf(interiorName(state),'es')+' del distrito, atendida por '+publicKeeper(state).name.es+'. Solo el reparto presente está aquí; los ausentes no han llegado. Tu cuarto reservado no es esta escena. No narres llegadas o salidas que no se hayan resuelto.':'Inside '+textOf(interiorName(state),'en')+' in this district, attended by '+publicKeeper(state).name.en+'. Only the present cast is here; away companions have not arrived. Your rented room is not this scene. Do not narrate uncommitted arrivals or exits.'}:(()=>{const scene=livingScene(world,state,clockOf(state)),at=storyHere(state);return {...scene,...(at?{spatialFacts:state.language==='es'?'El grupo YA llegó: '+at.name.es+', en este distrito. El trayecto terminó y la escena ocurre aquí, no en la calle ni en los muelles. Nunca digas que el traslado está pendiente o que falta una ruta. Inventa cómo es el sitio.'+(hostOf(state,at.name.es)?' Es un hogar: quienes viven aquí y están en la escena salen a recibirlos y contestan; no digas que nadie responde.':''):'The party HAS arrived: '+at.name.en+', in this district. The walk is over and the scene happens here, not in the street. Never say the trip is pending or lacks a route. Invent what the place is like.'+(hostOf(state,at.name.en)?' It is a home: those who live here and are in the scene come to meet them and answer; never say that nobody replies.':'')}:{}),present:scene.present.filter(entry=>npcsHere(state).some(n=>n.entry===entry))};})();
  function expireRoom(state){
    if(state.lodging&&!activeRoom(state))delete state.lodging;
  }
  // Scenario companions (e.g. Nell) have the same invitation workflow as met
  // personal connections; authored non-companion quest givers remain excluded.
  const eligibleRoomGuest=(state,n)=>n.met&&n.saveLocal&&
    (n.status==='present'||(n.status==='companion'&&state.party.companions.includes(n.id)))&&
    ((state.personalContacts||[]).some(c=>c.id===n.id&&c.stage==='met')||
      Boolean(scenarioOf(state)?.npcs?.find(x=>x.id===n.id)?.recruitable));
  // Whoever travels with the player as a friend or a partner, not for hire, goes where they sleep. Nobody has to
  // be asked at every door, and nobody is left in the corridor (owner playtest).
  const roommate=state=>npcsHere(state).filter(n=>n.status==='companion'&&n.met&&n.saveLocal&&!n.service&&!n.shopKind&&!isOff(n)&&!isYoung(state,n))
    .sort((a,b)=>Number(isCouple(bondOf(state,b)))-Number(isCouple(bondOf(state,a)))||Number(b.id===state.history.focus)-Number(a.id===state.history.focus))[0]||null;
  // Exact paid-room sleep commands. OOC and quoted dialogue remain informational.
  function roomRestIntent(text,state=null){
    const exact=exactRest(text),kind=exact?null:bedtime(text);
    if(!kind)return exact;
    if(kind==='nap')return null;
    // At nightfall a night lasts until the first bell; at other hours it is eight hours of sleep.
    const c=state&&clockOf(state).time,minutes=c?sleepMinutes(kind,c.hour*60+c.minute):480;
    return kind==='dawn'||minutes!==480?'lodging:morning':'lodging:rest';
  }
  function exactRest(text){
    // "We sleep in each other's arms until morning" is still going to sleep.
    const t=folded(text).replace(/^\*+|[.!*]+$/gu,'').trim().replace(/^(?:me|nos) (?:duermo|dormimos|quedo dormid[oa]|quedamos dormid[oa]s)\b/u,m=>/^me/u.test(m)?'duermo':'dormimos').replace(/^(dormimos|duermo|descansamos|we sleep|sleep|we rest) (?:abrazad[oa]s?|juntos|juntas|bien|profundamente|together|soundly|in each other's arms|side by side)(?= |$)/u,'$1');
    if(/^(?:(?:i want to|i would like to|i|we|let's|quiero|quisiera|yo|vamos a|nos) )?(?:sleep|rest|duermo|dormimos|dormir|descanso|descansamos|descansar) (?:until (?:the )?(?:morning|tomorrow(?: morning)?|dawn|first bell)|through the night|hasta (?:la manana|manana(?: por la manana)?|el amanecer|la primera campana))$/u.test(t)||
      /^(?:quiero que (?:ya )?sea manana|que (?:ya )?sea manana|(?:skip|advance|fast.forward) to (?:the )?(?:morning|tomorrow(?: morning)?|dawn)|(?:quiero )?(?:avanzar|saltar|pasar) (?:a |hasta )?(?:manana|el amanecer|la manana siguiente))$/u.test(t))return 'lodging:morning';
    if(/^(?:(?:i want to|i would like to|i|we|let's|quiero|quisiera|yo|vamos a|nos) )?(?:sleep|rest|duermo|dormimos|dormir|descanso|descansamos|descansar)(?: (?:for the night|overnight|for 8 hours|for eight hours|8 hours|eight hours|8 horas|ocho horas|por la noche|en mi cuarto|in my room))?$/u.test(t))return 'lodging:rest';
    return null;
  }

  function lodgingActions(state,add){
    if(activePersonalPlace(state))return;
    const r=activeRoom(state),loc=state.location,offer=world.privateRoomAt(loc.placeId);
    const row=(id,label,text,minutes,effects=[],extra={})=>add({id:'lodging:'+id,kind:'lodging',label,text,minutes,outcome:{text,effects},...extra});
    if(!r&&offer&&world.siteOf(loc.placeId,loc.siteId)?.kind!=='venue'){
      row('rent',{en:'Rent a private room for 24 hours ('+offer.price+' Bits)',es:'Alquila un cuarto privado por 24 horas ('+offer.price+' Olas)'},{en:'You pay for a private room for 24 hours and enter it. You have not slept; you may leave and return.',es:'Pagas un cuarto privado por 24 horas y entras. No has dormido; puedes salir y regresar.'},5,[{type:'bits',delta:-offer.price,why:'private-room-rental'}],{price:offer.price,available:state.purse.bits>=offer.price,reason:state.purse.bits>=offer.price?null:'purse'});
    }
    if(!r||r.placeId!==loc.placeId)return;
    if(sameSpot(state,r))for(const a of boardActions(state,r))add(a);
    if(r.inside){
      row('leave',{en:'Leave your room',es:'Sal de tu cuarto'},{en:'You leave the private room; the reservation remains yours.',es:'Sales del cuarto privado; conservas la reserva.'},2);
      // A registered guest does not invalidate the player's paid room or forbid sleep.
      // Rest never creates an invitation, evicts the guest, changes the party, or pays again.
      const remaining=r.expiresAt-state.time.elapsedMinutes;
      const recovery=[{type:'health',set:'max'},{type:'condition_remove',condition:'exhausted'},{type:'condition_remove',condition:'soaked'}];
      const c=clockOf(state),now=c.time.hour*60+c.time.minute;
      const dawn=((6*60-now)+MINUTES_PER_DAY)%MINUTES_PER_DAY||MINUTES_PER_DAY;
      if(remaining>=480)row('rest',{en:'Sleep in your paid room (8 hours, free)',es:'Duerme en tu cuarto pagado (8 horas, gratis)'},{en:'You sleep in your already-paid room and awaken rested.',es:'Duermes en el cuarto ya pagado y despiertas con fuerzas.'},480,recovery,{kind:'rest'});
      if(remaining>=dawn){
        const full=dawn>=480;
        row('morning',{en:'Sleep until the first bell (6 am, '+(full?'free':'short rest, free')+')',es:'Duerme hasta la primera campana (6 a. m., '+(full?'gratis':'descanso breve, gratis')+')'},
          full?{en:'You spend the rest of the night in your paid room and are rested when the first bell rings.',es:'Pasas el resto de la noche en tu cuarto pagado y estás descansado cuando suena la primera campana.'}:
          {en:'You rest in your paid room until the first bell rings. The shorter sleep does not grant a full rest.',es:'Descansas en tu cuarto pagado hasta que suena la primera campana. El sueño más breve no concede un descanso completo.'},
          dawn,full?recovery:[],{kind:'rest',fullRest:full});
      }
      return;
    }
    const duration=loc.siteId===r.siteId?2:LOCAL_MOVE_MINUTES;
    if(r.expiresAt-state.time.elapsedMinutes<=duration)return;
    const move=loc.siteId===r.siteId?[]:[{type:'move',placeId:r.placeId,siteId:r.siteId}];
    const friend=roommate(state),mates=npcsHere(state).filter(n=>n===friend||r.guests?.includes(n.id)&&n.met&&n.saveLocal&&n.status==='companion');
    const alone=()=>row('return',mates.length?{en:'Return to your paid room alone',es:'Regresa a tu cuarto a solas'}:{en:'Return to your paid room (free)',es:'Regresa a tu cuarto pagado (gratis)'},{en:'You return to the same room you already paid for. No further payment is due.',es:'Regresas al mismo cuarto que ya pagaste. No hay que pagar otra vez.'},duration,move);
    // Whoever shares the room comes first among the ways up.
    if(!mates.length)alone();
    for(const n of npcsHere(state).filter(n=>(eligibleRoomGuest(state,n)||mates.includes(n))&&!isYoung(state,n))){
      if(r.invitedId===n.id||mates.includes(n))row('return:'+n.id,{en:'Go to your room with '+n.name.en,es:'Ve a tu cuarto con '+n.name.es},r.guests?.includes(n.id)?{en:n.name.en+' comes with you to the room you paid for you both.',es:n.name.es+' va contigo al cuarto que pagaste para los dos.'}:n===friend?{en:n.name.en+' goes up to the room with you.',es:n.name.es+' sube contigo al cuarto.'}:{en:n.name.en+' agreed to talk in private and accompanies you to your paid room.',es:n.name.es+' aceptó conversar en privado y te acompaña a tu cuarto pagado.'},duration,move,{npc:n.id});
      else row('invite:'+n.id,{en:'Invite '+n.name.en+' to talk in your room',es:'Invita a '+n.name.es+' a conversar en tu cuarto'},null,2,[],{npc:n.id});
    }
    const together=npcsHere(state).filter(n=>n.status==='companion'&&n.met&&n.saveLocal&&!n.shopKind&&!n.service&&!isOff(n)&&!isYoung(state,n)&&isCouple(bondOf(state,n)));
    if(together.length===2){
      const [a,b]=together;
      row('return:group',{en:'Go to your room with '+a.name.en+' and '+b.name.en,es:'Ve a tu cuarto con '+a.name.es+' y '+b.name.es},{en:'The three of you go to your already-paid room to spend time together.',es:'Los tres entran en tu cuarto ya pagado para pasar tiempo juntos.'},duration,move,{npc:a.id,secondGuest:b.id});
    }
    if(mates.length)alone();
  }

  function personalPlaceActions(state,add){
    if(activeRoom(state)?.inside)return;
    const interior=activePersonalPlace(state),loc=state.location;
    for(const p of (state.personalPlaces||[]).filter(p=>p.placeId===loc.placeId&&!(state.holdings?.list||[]).some(h=>h.ship?.run&&h.home===p.id)&&(!interior||interior.id===p.id))){
      const row=(verb,label,text,minutes,effects=[],npc=null)=>add({id:'home:'+verb+':'+p.id+(npc?':'+npc:''),kind:'lodging',personalPlaceId:p.id,personalPlaceVerb:verb,label,minutes,outcome:{text,effects},...(npc?{npc}:{})});
      if(p.inside){row('leave',{en:'Leave '+p.name,es:'Sal de '+p.name},{en:'You step outside '+p.name+'. Your established access remains.',es:'Sales de '+p.name+'. Conservas tu acceso establecido.'},2);continue;}
      const move=loc.siteId===p.siteId?[]:[{type:'move',placeId:p.placeId,siteId:p.siteId}],minutes=move.length?LOCAL_MOVE_MINUTES:2;
      row('enter',{en:'Enter '+p.name,es:'Entra en '+p.name},{en:'You enter '+p.name+' using your established access. No new payment or reservation.',es:'Entras en '+p.name+' con tu acceso establecido. No hay un nuevo pago ni reserva.'},minutes,move);
      if(p.guestsAllowed)for(const n of npcsHere(state).filter(n=>eligibleRoomGuest(state,n)&&n.placeId===loc.placeId&&n.siteId===loc.siteId)){
        if(p.invitedId===n.id||n===roommate(state))row('enter',{en:'Go to '+p.name+' with '+n.name.en,es:'Ve a '+p.name+' con '+n.name.es},{en:n.name.en+' goes into '+p.name+' with you.',es:n.name.es+' entra contigo en '+p.name+'.'},minutes,move,n.id);
        else row('invite',{en:'Invite '+n.name.en+' to '+p.name,es:'Invita a '+n.name.es+' a '+p.name},null,2,[],n.id);
      }
    }
  }
  function questStage(state, id) {
    const q = state.quests[id];
    return q ? `${q.status}:${q.stage}` : 'none';
  }

  function beatConditions(state, b) {
    const w = b.when || {};
    for (const [q, want] of Object.entries(w.quest || {})) {
      const stage = questStage(state, q);
      if (want === 'none' ? stage !== 'none' : !(stage === want || stage.startsWith(want + ':') || state.quests[q]?.status === want)) return false;
    }
    if (w.has && !state.inventory.some(i => (i.itemId || i.localId) === w.has)) return false;
    if (w.met && !state.npcs[w.met]?.met) return false;
    if (w.notMet && state.npcs[w.notMet]?.met) return false;
    if (w.flag && !state.flags[w.flag]) return false;
    if (w.notFlag && state.flags[w.notFlag]) return false;
    return true;
  }

  function beatOpen(state,b){
    const loc=here(state);
    if(b.at.placeId!==loc.placeId||(b.at.siteId&&b.at.siteId!==loc.siteId))return false;
    return beatConditions(state,b)&&(!b.npc||npcsHere(state).some(n=>n.id===b.npc));
  }

  // Authoritative quest context comes from the existing scenario, not a model summary.
  function knownLocation(state,n){
    const lang=state.language;
    const site=n.siteId?world.siteOf(n.placeId,n.siteId):null;
    return {placeId:n.placeId,siteId:n.siteId??null,place:textOf(world.entry(n.placeId)?.title,lang),site:site?textOf(site.name||site.label,lang):null};
  }
  function questContinuity(state){
    const scenario=scenarioOf(state),lang=state.language;
    return Object.values(state.quests)
      .filter(q=>q.status!=='completed'||q.log.at(-1)?.turn>=state.history.turns-2)
      .sort((a,b)=>Number(b.status==='active')-Number(a.status==='active')||(b.log.at(-1)?.turn||0)-(a.log.at(-1)?.turn||0))
      .slice(0,4).map(q=>{
        const def=scenario?.quests?.[q.id],giver=state.npcs[def?.giver];
        const initial=scenario?.beats.find(b=>b.outcome?.effects.some(x=>x.type==='quest'&&x.quest===q.id&&x.status==='active'&&b.when?.quest?.[q.id]==='none'));
        const next=q.status==='active'?scenario?.beats.find(b=>b.when?.quest?.[q.id]===`${q.status}:${q.stage}`&&beatConditions(state,b)):null;
        const stepNpc=next?.npc?state.npcs[next.npc]:null;
        return {id:q.id,title:textOf(q.title,lang),status:q.status,stage:q.stage,
          ...(giver?.met?{giver:{id:giver.id,name:textOf(giver.name,lang),...knownLocation(state,giver),present:npcsHere(state).some(n=>n.id===giver.id)}}:{}),
          ...(initial?{brief:conversationExcerpt(textOf(initial.outcome.text,lang),250)}:{}),
          ...(next?{next:{id:next.id,label:textOf(next.label,lang),...knownLocation(state,next.at),...(stepNpc?.met?{npc:stepNpc.id}:{}),...(next.when?.has?{requiredItem:textOf(itemName(state,next.when.has),lang)}:{})}}:{}),
          ...(q.status==='completed'?{rewarded:q.rewarded}:{})};
      });
  }

  // An explicit, unique name, never a mention in dialogue or a question.
  function searchPerson(state,text){
    const m=folded(text).replace(/^[*\s]+|[*.!\s]+$/gu,'').match(/^(?:(?:yo )?(?:busco a|voy a buscar a|quiero buscar a|sigo buscando a|intento encontrar a)|(?:i )?(?:look for|search for|go looking for|keep looking for|try to find)) ([\p{L}'’-]+(?: [\p{L}'’-]+){0,3}?)(?: a solas| en privado| alone| in private)?$/u);
    if(!m)return null;
    const matches=knownAs(state,m[1]).filter(n=>n.met&&!n.unnamed);
    return matches.length===1?matches[0]:null;
  }
  function canSeekHere(state,n){
    return n&&n.status!=='gone'&&!n.companionSeparated&&!n.shopKind&&!n.offDuty&&!n.service&&
      n.placeId===state.location.placeId&&isImprovised(state,n)&&!hasLocalRoutine(state,n)&&
      !inFight(state)&&!lawStop(state)&&!privateScene(state)&&!publicKeeper(state)&&!state.history.intimate;
  }
  // Resolve a known keeper at their actual counter, even when a courtyard is
  // a separate scene inside the same district. Reuse the normal entry action.
  function keeperVisit(state,offered,target){
    if(!target?.met||target.shopKind!=='inn'||target.status==='gone'||target.offDuty||!sameSpot(state,target)||
       privateScene(state)||publicKeeper(state)||state.history.intimate||inFight(state)||lawStop(state))return null;
    const enter=offered.find(a=>a.available&&a.id==='shop:inn');
    if(!enter)return null;
    const label={en:'Go to the counter to see '+target.name.en,es:'Ve al mostrador a hablar con '+target.name.es};
    return {...enter,keeperId:target.id,label};
  }
  function counterRequest(state,offered,text){
    const line=folded(text).replace(/^[*\s]+|[*.!\s]+$/gu,'');
    const named=searchPerson(state,line);
    if(named&&Object.values(named.name).some(v=>[folded(v),folded(v).split(' ')[0]].some(name=>line.endsWith(' '+name))))return keeperVisit(state,offered,named);
    if(!/^(?:(?:voy|vuelvo|regreso|me acerco) al mostrador(?: de la (?:posada|taberna)| del salon principal)?|(?:i )?(?:go|return|walk|head) (?:back )?to the (?:inn |tavern )?counter)$/u.test(line))return null;
    const room=activeRoom(state);
    const keepers=Object.values(state.npcs).filter(n=>n.met&&n.shopKind==='inn'&&n.status!=='gone'&&sameSpot(state,n));
    const target=room?.innId&&sameSpot(state,room)?state.npcs[room.innId]:keepers.length===1?keepers[0]:null;
    return keeperVisit(state,offered,target);
  }
  // Existing saves can already have the unsuccessful farewell in lastExchange.
  // Recompute the next step from the player's own words and available actions.
  function searchFollowup(state,list){
    const last=state.history.lastExchange;
    if(!sameSpot(state,last)||state.history.focus||state.history.recent.at(-1)?.action!=='free'||inFight(state)||lawStop(state)||state.history.intimate)return;
    const prior=farewellSearch(last.player);
    const target=searchPerson(state,prior?'busco a '+prior.name:last.player);
    if(!target||target.status==='gone')return;
    const ready=id=>list.find(a=>a.available&&a.id===id);
    const direct=ready('talk:'+target.id)||ready('approach:'+target.id);
    if(direct){direct.searchLead=true;return}
    if(target.placeId!==state.location.placeId||target.offDuty)return;
    const route=target.siteId&&target.siteId!==state.location.siteId?ready('move:'+target.siteId):null;
    if(route){route.searchLead=true;return}
    if(target.shopKind==='inn'){
      const visit=keeperVisit(state,list,target);
      if(visit)Object.assign(ready(visit.id),visit,{searchLead:true});
      return;
    }
    if(target.shopKind){
      const shop=list.find(a=>a.available&&a.shopVerb==='enter'&&a.venueKind===target.shopKind&&venueKeeperAt(state,a.venueKind)?.id===target.id&&!a.discoveryVenue);
      if(shop)shop.searchLead=true;
      return;
    }
    if(!canSeekHere(state,target)||!sameSpot(state,target)||target.status!=='away'||(state.history.sceneApart||[]).includes(target.id))return;
    list.push({id:'seek:'+target.id,kind:'look',available:true,reason:null,minutes:NEAR_MINUTES,searchLead:true,seekId:target.id,
      label:{en:'Look for '+target.name.en+' nearby',es:'Buscar a '+target.name.es+' por aquí'},outcome:{text:null,effects:[]}});
  }

  // The one known, absent person a free action points at: named outright, or implied by the quest item
  // the player carries for them. Nobody when someone present is named or explicitly addressed, or when
  // the text is ambiguous. Returns the last known place and district, and whether the text moves or hands over.
  function absentTarget(state,ctx){
    const text=folded(ctx.input.inCharacter);
    if(!text||ctx.conversation.addressed||ctx.conversation.visit||ctx.conversation.newAddressee)return null;
    const tokens=text.match(/[\p{L}\p{N}]+/gu)||[], words=new Set(tokens), joined=' '+tokens.join(' ')+' ';
    const nameWords=n=>(typeof n.name==='object'?Object.values(n.name):[n.name]).map(folded).filter(Boolean);
    const named=n=>nameWords(n).some(full=>{
      const t=full.match(/[\p{L}\p{N}]+/gu)||[];
      return t.length>0&&(joined.includes(' '+t.join(' ')+' ')||(t[0].length>=3&&words.has(t[0])));
    });
    const present=physicallyHere(state);
    if(present.some(named))return null;
    const ids=new Set(present.map(n=>n.id));
    const known=Object.values(state.npcs).filter(n=>(n.met||n.status==='companion')&&!ids.has(n.id));
    const moving=/\b(?:go|goes|going|head|heading|walk|run|hurry|return|returning|back|bring|take|deliver|give|hand|visit|find|seek|look for|voy|vamos|ir|vuelvo|volver|regres\w*|llev\w*|devuelv\w*|devolv\w*|entreg\w*|doy|dar\w*|visit\w*|busc\w*|camino|corro)\b/u.test(text);
    const byName=known.filter(named);
    if(byName.length>1)return null;
    if(byName.length===1){const n=byName[0];return {id:n.id,placeId:n.placeId,siteId:n.siteId??null,moving};}
    const owed=questContinuity(state).filter(q=>q.status==='active'&&q.next?.npc&&q.next.requiredItem&&!ids.has(q.next.npc)&&state.npcs[q.next.npc]).filter(q=>{
      const own=new Set(nameWords(state.npcs[q.next.npc]).flatMap(n=>n.split(/\s+/u)));
      return (folded(q.next.requiredItem).match(/[\p{L}\p{N}]{4,}/gu)||[]).some(w=>words.has(w)&&!own.has(w.replace(/s$/u,''))&&!own.has(w));
    });
    if(owed.length!==1)return null;
    const q=owed[0];
    return {id:q.next.npc,placeId:q.next.placeId,siteId:q.next.siteId??null,moving};
  }

  // Searching again for a personal contact whose lead points to another district of this town walks there,
  // instead of asking around in the same place without progress. Only the exact search phrasings.
  // The walk inside a longer message, by the name of the district.
  function walkBy(state,offered,text){
    if(inFight(state)||lawStop(state))return null;
    const moves=offered.filter(a=>a.available&&a.kind==='move'&&a.id.startsWith('move:')).map(a=>{const s=world.siteOf(state.location.placeId,a.id.slice(5)),n=s?.name||s?.label;return {id:a.id,names:[n?.en,n?.es].filter(Boolean)};});
    const id=walkOf(text,moves);return id?offered.find(a=>a.id===id):null;
  }
  // "Hasta donde están las pescaderas": the way there is the one the story gave, lately or in the journal.
  async function walkToThem(state,offered,text,recallPerson){
    if(inFight(state)||lawStop(state)||['question','negation','hypothetical'].includes(notAnAct(doing(text))))return null;
    const group=groupOf(text);if(!group)return null;
    const moves=offered.filter(a=>a.available&&a.kind==='move'&&a.id.startsWith('move:')).map(a=>{const s=world.siteOf(state.location.placeId,a.id.slice(5)),n=s?.name||s?.label;return {id:a.id,names:[n?.en,n?.es].filter(Boolean)};});
    const texts=[state.history.lastExchange?.reply,...[...(state.history.replies||[])].reverse()];
    let id=moves.length?toldPlace(texts,group,moves):null;
    if(!id&&moves.length&&recallPerson)try{id=toldPlace((await recallPerson(group)).filter(r=>state.history.turns-r.turn<=60).sort((a,b)=>b.turn-a.turn).map(r=>r.narration),group,moves);}catch{ /* a journal read never blocks a turn */ }
    return id?offered.find(a=>a.id===id):null;
  }
  const metHere=state=>npcsHere(state).filter(n=>n.met||n.status==='companion').map(n=>({id:n.id,name:n.name.en}));
  function contactLeadRoute(state,offered,text){
    const t=folded(text).replace(/[.!]+$/u,'').trim();
    const m=/^(?:(?:i )?(?:look for|search for|ask around for|go looking for|try to find)|(?:yo )?(?:busco a|pregunto por|quiero buscar a|voy a buscar a))\s+(.+?)(?: again| de nuevo| otra vez)?$/u.exec(t);
    if(!m||notAnAct(text))return null;
    const wanted=m[1].trim();
    const leads=(state.personalContacts||[]).filter(c=>c.stage==='lead'&&c.placeId===state.location.placeId&&c.siteId&&c.siteId!==state.location.siteId&&(folded(c.name)===wanted||folded(c.name).split(/\s+/u)[0]===wanted));
    if(leads.length!==1)return null;
    const move=offered.find(a=>a.available&&a.id==='move:'+leads[0].siteId);
    return move?{...move,leadFor:leads[0].id}:null;
  }

  // The present person a free action is addressed or handed to, by name or by a unique role word after
  // "to/for/a/al/para" ("I give the coin to the clerk"). Null when nobody, several people or nobody here.
  function presentRecipient(state,ctx){
    const text=folded(ctx.input.inCharacter);
    if(!text)return null;
    const here=npcsHere(state).filter(n=>n.met||n.status==='companion');
    const tokens=text.match(/[\p{L}\p{N}]+/gu)||[], words=new Set(tokens), joined=' '+tokens.join(' ')+' ';
    const named=here.filter(n=>(typeof n.name==='object'?Object.values(n.name):[n.name]).map(folded).some(full=>{
      const t=full.match(/[\p{L}\p{N}]+/gu)||[];
      return t.length>0&&(joined.includes(' '+t.join(' ')+' ')||(t[0].length>=3&&words.has(t[0])));
    }));
    if(named.length)return named.length===1?named[0].id:null;
    const tail=text.match(/\b(?:to|for|para|a|al)\s+(?:the |la |el |los |las )?([\p{L}' -]{3,40})$/u)?.[1];
    if(!tail)return null;
    const roleWords=n=>new Set((folded(typeof n.role==='object'?Object.values(n.role).join(' '):n.role||'').match(/[\p{L}]{4,}/gu)||[]).map(w=>w.replace(/e?s$/u,'')));
    const nouns=(tail.match(/[\p{L}]{4,}/gu)||[]).map(w=>w.replace(/e?s$/u,''));
    const byRole=here.filter(n=>{const r=roleWords(n);return nouns.some(w=>r.has(w));});
    return byRole.length===1?byRole[0].id:null;
  }

  // Whether a free action asks someone to come along, and who: a person here named in the text, or the
  // current interlocutor. "Alone", "by myself", "solo", "sin nadie" are explicit, so they are never company.
  function companyIntent(state,ctx){
    const text=folded(ctx.input.inCharacter);
    if(!text||/\b(?:alone|by myself|on my own|without (?:anyone|company)|solo|sola|a solas|por mi cuenta|sin compania|sin nadie)\b/u.test(text))return null;
    const tokens=text.match(/[\p{L}\p{N}]+/gu)||[], words=new Set(tokens), joined=' '+tokens.join(' ')+' ';
    const named=physicallyHere(state).filter(n=>(typeof n.name==='object'?Object.values(n.name):[n.name]).map(folded).some(full=>{
      const t=full.match(/[\p{L}\p{N}]+/gu)||[];
      return t.length>0&&(joined.includes(' '+t.join(' ')+' ')||(t[0].length>=3&&words.has(t[0])));
    }));
    const plural=/\b(?:together|with me|let'?s|let us|we (?:go|head|walk|climb|go up|head up)|come (?:up )?with me|follow me|juntos|juntas|conmigo|vamos|vamonos|subamos|subimos|vayamos|acompaname|acompaneme|sigueme|ven conmigo|venga conmigo)\b/u.test(text);
    const pronoun=/\b(?:take|bring|lead|guide|escort|walk|accompany) (?:him|her|them)\b|\b(?:la|lo|le|los|las) (?:llevo|guio|acompano|traigo|subo|invito)\b/u.test(text);
    const leading=named.length>0&&/\b(?:take|bring|lead|guide|escort|walk|accompany|with|llevo|guio|acompano|traigo|escolto|subo|con)\b/u.test(text);
    if(!plural&&!pronoun&&!leading)return null;
    const ids=named.map(n=>n.id);
    if(named.length>1)return {target:null,named:ids,pronoun};
    const focus=npcsHere(state).some(n=>n.id===state.history.focus)?state.history.focus:null;
    return {target:named[0]?.id||focus,named:ids,pronoun};
  }

  // Somebody the player calls by name: found in the saved cast, or in the confirmed journal when an earlier
  // scene never wrote them down. They step back in only where the story left them; no travel, no summons.
  async function bringCalled(state,name,recallPerson,historyOnly=false){
    if(!name||isContactName(state,name))return null;
    name=name.replace(/(^|\s)\p{Ll}/gu,c=>c.toUpperCase());
    let hits=knownAs(state,name);
    if(!hits.length&&recallPerson&&!canonIdentity(world,name)){
      try{reconcileHistory(state,(await recallPerson(name)).map(inCharacterTurn),{world,npcLimit:LIMITS.npcs,companionLimit:LIMITS.companions,judge:notAnAct,only:name});}catch{ /* a journal read never blocks a turn */ }
      hits=knownAs(state,name);
    }
    if(historyOnly||hits.length!==1||privateScene(state)||hits[0].shopKind&&publicKeeper(state)?.id!==hits[0].id)return null;
    if(!physicallyHere(state).some(n=>n.id===hits[0].id))returnToScene(state,hits[0]);
    return hits[0].id;
  }
  // "Lilibeth is my teacher", "I go to my room at Lilibeth's", "voy a mi casa": the player tells their own life and the
  // table says yes. The person and the place are saved in this save only. Nothing is paid or granted, nobody of the
  // Atlas or of the adventure is claimed, and an innkeeper who just named a price is still an innkeeper.
  function claimLife(state,action){
    if(state.status!=='active'||state.pendingCheck||inFight(state))return null;
    const parts=splitPlayerInput(action.text||''),note=action.type==='direction'||parts.oocOnly;
    const text=action.type==='direction'?action.text:[parts.inCharacter,...parts.outOfCharacter].filter(Boolean).join('. ');
    const ties=claimedTies(text),home=claimedHome(text);if(!ties.length&&!home)return null;
    const turn=state.history.turns,loc=state.location,sites=placeSites(world,loc.placeId),siteId=sites.length?(sites.find(x=>x.id===loc.siteId)||sites[0]).id:null;
    const contactOf=name=>(state.personalContacts||[]).find(c=>castNames({en:c.name,es:c.name},folded(name)));
    const personOf=name=>{const hits=knownAs(state,name);return hits.length===1?hits[0]:null;};
    const mine=n=>Boolean(n&&(isImprovised(state,n)||(state.personalContacts||[]).some(c=>c.id===n.id)));
    const remember=(n,line)=>{const row=(HISTORY+line).slice(0,LIMITS.memoryText);if(!n.memory.some(m=>m.text===row)){n.memory.push({turn,text:row});trimMemories(n.memory,LIMITS.npcMemory);}};
    const person=(name,tie,line)=>{
      let n=personOf(name);
      if(n){if(!mine(n))return null;if(tie&&isImprovised(state,n)&&!n.service)n.role={...tie};if(line)remember(n,line);return n;}
      if(knownAs(state,name).length||contactOf(name)||canonIdentity(world,name))return null;
      n=registerPerson(state,{name,role:tie||{en:'Someone you know',es:'Alguien que conoces'},placeId:loc.placeId,siteId,turn,limit:LIMITS.npcs});
      if(!n)return null;
      // Being spoken of is not being here.
      state.history.sceneApart=[...new Set([...(state.history.sceneApart||[]),n.id])];
      if(line)remember(n,line);return n;
    };
    for(const t of ties){
      const name=t.name||home?.host||null;
      if(name){const known=personOf(name),n=person(name,t.tie,t.line);if(n&&!known&&t.here&&!note&&!privateScene(state)){returnToScene(state,n);state.history.sceneApart=state.history.sceneApart.filter(id=>id!==n.id);state.history.focus=n.id;}}
      else{const n=state.npcs[state.history.focus];if(n&&isImprovised(state,n)){if(!n.service)n.role={...t.tie};remember(n,t.line);}}
    }
    if(!home)return null;
    // "Home" is the rented room, or a place already theirs, when there is one.
    if(home.bare&&(activeRoom(state)||(state.personalPlaces||[]).some(p=>p.placeId===state.location.placeId)))return null;
    let host=null,contact=null;
    if(!home.own){
      const tied=n=>n.memory.some(m=>m.text.startsWith(HISTORY));
      if(!home.host){
        const hits=Object.values(state.npcs).filter(n=>mine(n)&&(n.role?.en===home.tie?.en));
        if(hits.length!==1)return null;host=hits[0];
      }else{
        contact=contactOf(home.host)||null;host=personOf(home.host);
        if(!host&&!contact&&!home.room)return null;
        if(host&&!mine(host))return null;
        if(!contact&&!(host&&tied(host))&&(!home.room||toldPrice(heardLately(state),ROOM)))return null;
        if(!host&&!contact){host=person(home.host,null,home.line);if(!host)return null;}
      }
      if((contact||host).placeId!==loc.placeId)return null;
    }
    const who=contact?.name||host?.name[state.language]||null,es=state.language==='es',name=(home.own?(es?'Mi casa':'My house'):es?'Casa de '+who:who+"'s house").slice(0,60);
    const list=state.personalPlaces||[];
    let place=home.own?list.find(p=>p.kind==='home'&&!p.hostId&&p.placeId===loc.placeId)||null:list.find(p=>p.placeId===loc.placeId&&(folded(p.name).includes(folded(who).split(' ')[0])));
    if(!place){
      try{editPersonalPlace(state,world,{name,kind:home.own?'home':'room',siteId,terms:(HISTORY+home.line).slice(0,300),guestsAllowed:true,confirmed:true});}catch{if(state.personalPlaces&&!state.personalPlaces.length)delete state.personalPlaces;return null;}
      place=state.personalPlaces.find(p=>p.name===name);
    }
    if(!home.own&&place&&!place.hostId)place.hostId=contact?.id||host.id;
    return place&&home.goes&&!note&&!place.inside?{id:place.id}:null;
  }
  // "The man" the story sent over, whom nobody has named: when the player turns to him he is somebody, with a place in
  // the scene, and answers. Only a person already told of counts, never the player's word alone.
  async function meetStranger(state,action,recallPerson){
    if(privateScene(state))return null;
    const parts=splitPlayerInput(action.text||''),note=action.type==='direction'||parts.oocOnly,text=action.type==='direction'?action.text:parts.oocOnly?parts.outOfCharacter.join('. '):parts.inCharacter;
    const call=strangerCalled(text);if(!call||note&&!call.kind)return null;
    const lang=state.language,here=npcsHere(state).filter(n=>n.met||n.status==='companion'),word=strangerWord(call,lang);
    // Somebody here already goes by that word: a guard, a merchant, the man of a moment ago.
    if(word&&here.some(n=>[n.name.en,n.name.es,n.role?.en,n.role?.es].some(x=>x&&strangerCalled('the '+x)?.kind===call.kind)))return null;
    if(here.filter(n=>n.unnamed).length>=4||!note&&parts.inCharacter&&call.pronoun&&here.some(n=>n.unnamed))return null;
    const known=Object.values(state.npcs).filter(n=>n.met&&!n.unnamed).flatMap(n=>[n.name.en,n.name.es]),last=state.history.lastExchange?.reply||'';
    let told=strangerTold(call,[...(state.history.replies||[]),last].filter(Boolean),{known});
    if(!told&&call.kind&&recallPerson){
      try{const rows=(await recallPerson(word)).filter(r=>state.history.turns-r.turn<=20&&(!r.end||r.end.placeId===state.location.placeId&&(r.end.siteId??null)===(state.location.siteId??null)));told=strangerTold(call,rows.map(r=>r.narration).filter(x=>typeof x==='string'),{known});}catch{ /* a journal read never blocks a turn */ }
    }
    if(!told)return null;
    const old=Object.values(state.npcs).find(n=>n.unnamed&&n.name.en===told.name.en&&n.placeId===state.location.placeId&&n.status!=='gone');
    const n=old||registerPerson(state,{role:told.name,placeId:state.location.placeId,siteId:state.location.siteId,turn:state.history.turns,limit:LIMITS.npcs});
    if(!n)return null;
    if(old)returnToScene(state,old);else n.memory.push({turn:state.history.turns,text:('How they came into the story: '+told.line).slice(0,LIMITS.memoryText)});
    if(!note)state.history.focus=n.id;
    return n;
  }
  // An offer of work or company to somebody improvised. Scenario, personal and Atlas people keep their own
  // recruitment rules, so this returns null for them.
  function agreementFor(state,ctx){
    const text=ctx.input.inCharacter,t=folded(text);
    const intent=agreementIntent(text,{judge:notAnAct,before:state.history.lastExchange});
    if(!intent)return null;
    // Whoever is offered pay for a job is taking it, not hiring.
    if(intent.form!=='hire'&&worksForThem(text,state.history.lastExchange))return null;
    // A song, a portrait or a massage is a thing done once, not somebody who joins the party.
    if(oneOff(text)&&!intent.bits)return null;
    const here=physicallyHere(state),name=hiredName(text),byName=name?knownAs(state,name):[];
    const focus=here.find(n=>n.id===state.history.focus)||null;
    const you=/\b(?:te contrat\w*|contratarte|te (?:pago|ofrezco)|(?:se|eres|seras) (?:mi|nuestr[oa])|trabaja(?:r)? para (?:mi|nosotros)|hire you|you'?re (?:hired|my|our)|(?:pay|offer) you|be (?:my|our)|work for (?:me|us))\b/u.test(t),them=/\b(?:lo|la) contrat\w*|\b(?:contratarl[oa]|hire (?:him|her|them))\b/u.test(t);
    let target=byName.length===1?byName[0]:ctx.conversation.addressed?state.npcs[ctx.conversation.addressed.id]:null;
    if(!target){const id=presentRecipient(state,ctx);if(id)target=state.npcs[id];}
    if(!target&&!ctx.conversation.calledName&&!name&&(intent.form!=='hire'||you))target=focus;
    if(!target&&!ctx.conversation.calledName&&!name&&them&&focus&&isImprovised(state,focus))target=focus;
    if(target&&(!isImprovised(state,target)||target.shopKind))return null;
    if(target&&!here.some(n=>n.id===target.id))return null;
    if(!target&&['serve','invite'].includes(intent.form)&&!ctx.conversation.calledName)return null;
    // Someone already travelling under an agreement just gets on with it: nothing to settle twice.
    const settled=Boolean(target?.service&&state.party.companions.includes(target.id));
    if(settled&&['serve','invite'].includes(intent.form))return null;
    return {...intent,target:target?.id||null,with:target?textOf(target.name,state.language):name||ctx.conversation.calledName?.name||null,
      settled,undecided:!settled&&intent.level==='wish',full:!settled&&state.party.companions.length>=LIMITS.companions,affordable:!intent.bits||intent.bits<=state.purse.bits,pays:intent.pays&&!settled};
  }
  function agreementNote(a,lang){
    const as=textOf(SERVICES[a.service].role,lang);
    if(a.settled)return {as,with:a.with,settled:true,note:'Already agreed and settled earlier. Nothing is charged again and nobody asks to repeat it.'};
    if(a.undecided)return {as,with:a.with,undecided:true,noPayment:true,note:'The player shows interest but has not agreed. This person may accept the idea, name terms or decline, then waits for the player to decide. Nobody joins, starts working or is paid in this turn.'};
    return {as,with:a.with,...(a.pays?{bits:a.bits,affordable:a.affordable}:{noPayment:true}),...(a.full?{partyFull:true}:{}),
      note:'If this person accepts, show it plainly and add {"type":"agreement","npc":id,"accepted":true} to proposals (a new person uses their newNpc id); if they decline or bargain, accepted:false. '+(a.pays?(a.affordable?'On acceptance exactly these Bits are paid, once, by the engine.':'The purse does not cover it: no coins change hands.'):'No coins change hands in this turn.')};
  }
  // Shopping that the engine did not settle: the narrator gets the real goods and prices, so nobody in the story
  // denies what is on sale, invents a price or explains what the program can do.
  function shopNote(state,text,offered,lang){
    const goods=prioritizeActions(offered.filter(a=>a.kind==='buy'&&a.item),{text,lang}).slice(0,5).map(a=>textOf(a.label,lang).replace(/^[^:]+:\s*/u,''));
    if(!goods.length)return null;
    return {bought:false,onSale:goods,note:'Nothing was bought in this turn. If it fits, somebody in the scene names what is really on sale and its price. Keep it in the story: no controls, menus or what you can process.'};
  }
  // Coins handed to a present person, outside shops, rent and passage.
  const debtOffer=(state,d)=>({id:'debt:'+d.id,kind:'pay',npc:d.npc,minutes:2,price:d.bits,available:d.bits<=state.purse.bits,reason:d.bits<=state.purse.bits?null:'not_enough_bits',
    label:{en:'Pay '+d.name.en+' what you owe ('+checkoutMoney(d.bits,'en')+')',es:'Págale a '+d.name.es+' lo que le debes ('+checkoutMoney(d.bits,'es')+')'},
    outcome:{text:{en:'You hand '+d.name.en+' '+checkoutMoney(d.bits,'en')+'. The debt is settled.',es:'Le entregas '+checkoutMoney(d.bits,'es')+' a '+d.name.es+'. La deuda queda saldada.'},effects:[{type:'bits',delta:-d.bits,why:'payment'}]}});
  const tableText=(c,lang)=>{const what=tableNames(c.items),cost=checkoutMoney(tableTotal(c.items),lang),es=lang==='es';
    return {ordered:c.credit?es?'Pedido: '+what+'. Son '+cost+'; salen de tu crédito cuando llegue a la mesa.':'Ordered: '+what+'. That is '+cost+', out of your credit when it reaches the table.':es?'Pedido: '+what+'. Son '+cost+'; se paga cuando llegue a la mesa.':'Ordered: '+what+'. That is '+cost+', paid when it reaches the table.',
      served:(es?'Llega a la mesa: '+what+'. ':'Brought to the table: '+what+'. ')+(c.tab?tabText(c.tab,coinMoney,lang):es?'Pagas '+cost+'.':'You pay '+cost+'.'),
      cancelled:es?'Pedido cancelado. No se cobra nada.':'Order cancelled. Nothing is charged.',
      left:es?'Te vas antes de que llegue el resto del pedido. No se cobra.':'You leave before the rest of the order comes. It is not charged.',
      short:es?'No te alcanza para '+what+' ('+cost+'). No se cobra nada.':'You cannot afford '+what+' ('+cost+'). Nothing is charged.'}[c.event];};
  const tableNote=c=>({event:c.event,...(c.items.length?{dishes:tableNames(c.items)}:{}),note:{
    ordered:'The order is taken. Food is NOT served yet. The price is shown apart; do not state or change it.',
    served:'This food arrives NOW and is already paid. Show it being served in a sentence or two, then go on with the scene. Do not say it is late, pending or unpaid.',
    cancelled:'The order is cancelled.',left:'They left before the food came.',short:'They cannot afford it; the server says so kindly.',
    none:'Nothing is on order. The server asks what to bring; do not claim anything was ordered, served or paid.'}[c.event]});
  // Wages, to one person or several: each gets theirs, or nothing moves.
  function wagePaymentFor(state,text){
    if(inFight(state)||lawStop(state)||openBill(state))return null;
    const rows=readWagePay(text,npcsHere(state).filter(n=>(n.met||n.status==='companion')&&!n.offDuty&&!n.shopKind),{judge:notAnAct});if(!rows)return null;
    const total=rows==='unclear'?0:rows.reduce((n,r)=>n+r.bits,0),ok=total>0&&total<=state.purse.bits,list=l=>rows.map(r=>textOf(state.npcs[r.npc].name,l)+': '+coinMoney(r.bits,l)).join('; ');
    const text2=ok?{en:'Wages paid: '+list('en')+'.',es:'Sueldos pagados: '+list('es')+'.'}:rows==='unclear'?{en:'It is not clear how much is for each of them. No coins changed hands. Write, for example: 1 Anchor each.',es:'No queda claro cuánto es para cada persona. No cambió de manos ninguna moneda. Escribe, por ejemplo: 1 Ancla a cada una.'}:{en:'Your purse does not hold that much. No coins changed hands.',es:'Tu bolsa no tiene tanto. No cambió de manos ninguna moneda.'};
    return {id:'pay:group',kind:'pay',minutes:2,groupPayments:ok?rows:[],label:ok?{en:'Pay wages: '+list('en'),es:'Paga sueldos: '+list('es')}:{en:'Unresolved wages',es:'Sueldos sin resolver'},...(ok?{price:total}:{}),outcome:{text:text2,effects:ok?[{type:'bits',delta:-total,why:'payment'}]:[]}};
  }
  function groupPaymentFor(state,text){
    const asked=groupPaymentIntent(text,{judge:notAnAct});
    if(!asked||inFight(state)||lawStop(state))return null;
    const people=npcsHere(state).filter(n=>(n.met||n.status==='companion')&&!n.offDuty&&!n.shopKind);
    const rows=asked.map(p=>{
      const matches=people.filter(n=>Object.values(n.name).some(v=>[folded(v),folded(v).split(' ')[0]].includes(p.name)));
      return matches.length===1?{npc:matches[0].id,bits:p.bits}:null;
    });
    const total=asked.reduce((n,p)=>n+p.bits,0);
    const valid=rows.every(Boolean)&&new Set(rows.map(r=>r?.npc)).size===rows.length;
    const ok=valid&&Number.isSafeInteger(total)&&total<=state.purse.bits;
    const list=l=>rows.map(r=>textOf(state.npcs[r.npc].name,l)+': '+coinMoney(r.bits,l)).join('; ');
    const fact=ok?{en:'Payments completed: '+list('en')+'.',es:'Pagos realizados: '+list('es')+'.'}:valid?
      {en:'You cannot afford both payments. No coins changed hands.',es:'No tienes suficiente para todos los pagos. No cambió de manos ninguna moneda.'}:
      {en:'Not all named recipients are confirmed present or distinct. No coins changed hands.',es:'No pude confirmar que todos los destinatarios estén presentes y sean distintos. No cambió de manos ninguna moneda.'};
    return {id:'pay:group',kind:'pay',minutes:2,groupPayments:ok?rows:[],label:ok?{en:'Pay '+list('en'),es:'Paga a '+list('es')}:{en:'Unresolved group payment',es:'Pago conjunto sin resolver'},
      ...(ok?{price:total}:{}),outcome:{text:fact,effects:ok?[{type:'bits',delta:-total,why:'payment'}]:[]}};
  }
  function paymentFor(state,ctx){
    const text=ctx.input.inCharacter,p=paymentIntent(text,{judge:notAnAct});
    if(!p&&state.debts?.length&&!notAnAct(text)&&/\b(?:pay|settle|clear|pago|saldo|liquido|entrego|doy)\b[^.!?]{0,40}\b(?:i owe|my debt|the debt|lo que (?:le|te|les) debo|mi deuda|la deuda)\b/u.test(folded(text))){
      const mine=state.debts.filter(d=>npcsHere(state).some(n=>n.id===d.npc)),d=mine.length===1?mine[0]:mine.find(x=>x.npc===(presentRecipient(state,ctx)||state.history.focus));
      const offer=d&&debtOffer(state,d);
      if(offer?.available)return offer;
    }
    if(!p||state.history.purchaseOffer)return null;
    const here=npcsHere(state).filter(n=>n.met||n.status==='companion');
    const id=presentRecipient(state,ctx)||ctx.conversation.addressed?.id||(/\b(?:le|te|him|her|you)\b/u.test(folded(text))&&!ctx.conversation.calledName&&!ctx.conversation.absentAddressee?state.history.focus:null);
    const n=here.find(x=>x.id===id);
    if(!n||['clothing','arms'].includes(n.shopKind))return null;
    const ok=p.bits<=state.purse.bits,coins={en:p.bits+(p.bits===1?' Bit':' Bits'),es:p.bits+(p.bits===1?' Ola':' Olas')};
    return {id:'pay:'+n.id,kind:'pay',npc:n.id,minutes:2,price:p.bits,label:{en:'Give '+n.name.en+' '+coins.en,es:'Entrega '+coins.es+' a '+n.name.es},
      outcome:ok?{text:{en:'You hand '+n.name.en+' '+coins.en+'.',es:'Le entregas '+coins.es+' a '+n.name.es+'.'},effects:[{type:'bits',delta:-p.bits,why:'payment'}]}
        :{text:{en:'You do not have '+coins.en+' on you. No coins change hands.',es:'No llevas '+coins.es+' encima. No cambia de manos ninguna moneda.'},effects:[]}};
  }
  // Saves the people a scene introduced and the agreement it closed. Works from the confirmed prose, so it
  // does not depend on the model remembering a field, and never pays or joins more than once.
  function keepScene(before,next,{nv,narrateCtx,ctx,agreement,terms,turn,scenario,notes,rejected,direction}){
    const prose=nv.value.narration,lang=next.language,seen=new Set(),out={focus:null,seen};
    if(privateScene(next))return out;
    const show=n=>{if(!narrateCtx.npcs.some(x=>x.id===n.id))narrateCtx.npcs.push({id:n.id,name:textOf(n.name,lang),role:textOf(n.role,lang),companion:n.status==='companion',relationship:n.relationship,memory:[]});seen.add(n.id);};
    const called=ctx.conversation.calledName?.name||null;
    const people=introducedPeople(prose,{ask:ctx.input.inCharacter,world,self:next.character.name,before:before.history.lastExchange?.reply||''});
    for(const name of [called,agreement?.target?null:agreement?.with].filter(Boolean))
      if(!people.some(p=>folded(p.name).split(' ')[0]===folded(name).split(' ')[0])&&!canonIdentity(world,name)&&actsInProse(prose,name))people.push({name,via:'acts'});
    let fresh=nv.value.newNpc?next.npcs[nv.value.newNpc.id]:null;
    if(fresh){fresh.seenTurn=turn;seen.add(fresh.id);}
    for(const p of people){
      const hits=knownAs(next,p.name);
      if(hits.length>1||isContactName(next,p.name))continue;
      let n=hits[0]||null;
      const nameless=npcsHere(next).filter(x=>x.unnamed);
      if(!n&&(p.via==='self'||p.via==='acts'&&p.name===called)&&nameless.length===1){n=nameless[0];n.name={en:p.name,es:p.name};delete n.unnamed;}
      if(!n){
        n=registerPerson(next,{name:p.name,placeId:next.location.placeId,siteId:next.location.siteId,turn,limit:LIMITS.npcs});
        if(!n)break;
        fresh=fresh||n;
      }else if(isImprovised(next,n)&&!n.shopKind&&n.status!=='companion'&&n.status!=='gone'&&n.placeId===next.location.placeId&&!(next.history.sceneApart||[]).includes(n.id)&&['self','speaks','acts'].includes(p.via))Object.assign(n,{status:'present',siteId:next.location.siteId??null});
      if(!npcsHere(next).some(x=>x.id===n.id))continue;
      if(isImprovised(next,n))show(n);
      if(['self','speaks'].includes(p.via)&&!nv.value.speaker&&isImprovised(next,n))nv.value.speaker=n.id;
      if(called&&folded(called).split(' ')[0]===folded(p.name).split(' ')[0])out.focus=n.id;
    }
    // A line belongs to whoever the prose says spoke it, not to whoever the label guessed.
    // Except a gesture that opens the next beat ("«…» Didi sonríe"), when the line before it had turned to another.
    const cards=[...prose.matchAll(/"[^"\r\n]+"|“[^”\r\n]+”|«[^»\r\n]+»/gu)],around=npcsHere(next).map(n=>({id:n.id,name:textOf(n.name,lang)}));
    const named=quoteNames(prose),spokeAt=i=>{const q=named.find(x=>x.index===i),hit=q?knownAs(next,q.name):[];return hit.length===1?hit[0].id:(nv.value.speech||[]).find(x=>x.index===i)?.npc||null;};
    const nextBeat=q=>{const c=cards[q.index],p=cards[q.index-1];if(!c||saidBy(prose.slice(c.index+c[0].length)))return false;const before=prose.slice(p?p.index+p[0].length:0,c.index),said=knownAs(next,q.name)[0],who=turnedVoice(before,c[0],around)||said&&openingVoice(before,c[0],prose.slice(c.index+c[0].length,cards[q.index+1]?.index),said.id,around,spokeAt(q.index-1));return Boolean(who)&&!knownAs(next,q.name).some(n=>n.id===who);};
    // A guess never overrules the label the DM gave; with no label, a gesture that leads into the next line names nobody
    // here, unless the prose had already turned to one person before it.
    const labelled=i=>(nv.value.speech||[]).some(x=>x.index===i&&around.some(p=>p.id===x.npc));
    const beforeOf=i=>prose.slice(i?cards[i-1].index+cards[i-1][0].length:0,cards[i].index);
    const reads=q=>{if(!q.guess)return !nextBeat(q)?[q]:[];if(labelled(q.index))return [];const t=openedBy(beforeOf(q.index),cards[q.index][0],around);if(t)return [{index:q.index,name:t.name}];return nextBeat(q)||q.leads&&around.length>1?[]:[q];};
    const quotes=quoteNames(prose).flatMap(reads).flatMap(q=>{const hit=knownAs(next,q.name).filter(n=>npcsHere(next).some(x=>x.id===n.id));return hit.length===1?[{index:q.index,npc:hit[0].id}]:[];});
    if(quotes.length){
      const owner=new Map([...(nv.value.speech||[]).map(x=>[x.index,x.npc]),...quotes.map(q=>[q.index,q.npc])]);
      if(quotes.some(q=>(nv.value.speech||[]).some(x=>x.index===q.index&&x.npc!==q.npc)))rejected.push({stage:'narrate',why:'quote attribution corrected from the prose'});
      nv.value.speech=[...owner].map(([index,npc])=>({index,npc})).sort((a,b)=>a.index-b.index);
      const voices=new Set(nv.value.speech.map(x=>x.npc));
      if(!voices.has(nv.value.speaker))nv.value.speaker=nv.value.speech[0].npc;
    }
    // A newcomer who has just answered is who the player is talking to, unless the previous person spoke too.
    if(!out.focus&&fresh&&!ctx.conversation.addressed&&nv.value.speaker===fresh.id&&!(nv.value.speech||[]).some(x=>x.npc===before.history.focus))out.focus=fresh.id;
    if(agreement&&!direction&&!agreement.settled){
      const said=terms.find(p=>typeof p.accepted==='boolean');
      const others=npcsHere(next).filter(n=>!isImprovised(next,n)&&(n.met||n.status==='companion')).map(n=>textOf(n.name,lang));
      const yes=said?said.accepted:isAcceptance(withoutOthers(prose,others),agreement.bits);
      // Company needs only that they stay; coins need a clear yes.
      const stays=!said&&!yes&&agreement.level==='act'&&[agreement.target&&textOf(next.npcs[agreement.target]?.name,lang),fresh&&textOf(fresh.name,lang)].filter(Boolean).some(name=>staysOn(prose,name,agreement.bits));
      if(agreement.undecided){
        // Wanting to hire somebody hires nobody. If they are willing, they wait for the player's word.
        const willing=yes&&[agreement.target,fresh?.id,said?.npc].map(id=>id&&next.npcs[id]).find(n=>n&&isImprovised(next,n)&&npcsHere(next).some(x=>x.id===n.id));
        if(willing){
          out.focus=willing.id;seen.add(willing.id);
          const notice=textOf(willing.name,lang)+(lang==='es'?' espera tu decisión.':' waits for your decision.');
          nv.value.narration=nv.value.narration.slice(0,Math.max(0,2400-notice.length-2))+'\n\n'+notice;
        }
      }else if(yes||stays){
        const mine=id=>{const n=id&&next.npcs[id];return n&&isImprovised(next,n)&&npcsHere(next).some(x=>x.id===id)?n:null;};
        let n=agreement.target?mine(agreement.target):mine(said?.npc)||(agreement.with&&knownAs(next,agreement.with).length===1?mine(knownAs(next,agreement.with)[0].id):null)||mine(fresh?.id)||mine(nv.value.speaker);
        // They said yes but not who they are: they join under the name of their work until they say it.
        if(yes&&!n&&!agreement.target&&!nv.value.speaker&&['hire','close'].includes(agreement.form)){n=registerPerson(next,{name:agreement.with&&!canonIdentity(world,agreement.with)?agreement.with:null,serviceKind:agreement.service,placeId:next.location.placeId,siteId:next.location.siteId,turn,limit:LIMITS.npcs});if(n)show(n);}
        if(n){
          const pays=yes&&agreement.pays&&agreement.affordable&&agreement.bits>0;
          const done=recordAgreement(next,n,{service:agreement.service,turn,bits:agreement.bits||0,paid:pays||!agreement.bits,companions:LIMITS.companions});
          if(pays&&!done.repeated){applyEffects(next,[{type:'bits',delta:-agreement.bits}],turn,scenario,notes);reconcilePurseCoins(before,next);}
          out.focus=n.id;seen.add(n.id);
          const name=textOf(n.name,lang);
          const notice=done.joined?(lang==='es'?name+' ahora te acompaña.':name+' is now accompanying you.'):(lang==='es'?name+' acepta, pero tu grupo está completo y te espera aquí.':name+' agrees, but your party is full, so they wait for you here.');
          nv.value.narration=nv.value.narration.slice(0,Math.max(0,2400-notice.length-2))+'\n\n'+notice;
        }else rejected.push({stage:'narrate',why:'agreement without a person to keep it'});
      }
    }
    for(const id of [...next.party.companions]){const n=next.npcs[id];if(isImprovised(next,n)&&n.service&&n.service.since!==turn&&leavesInProse(prose,textOf(n.name,lang))){endAgreement(next,n);n.status='away';}}
    return out;
  }

  // A social check is an optional approach toward the current interlocutor,
  // never a substitute for normal dialogue, a guaranteed favor or consent.
  function socialActions(state,add){
    const known=npcsHere(state).filter(n=>n.met||n.status==='companion');
    const n=known.find(n=>n.id===state.history.focus)||(known.length===1?known[0]:null);
    if(!n)return;
    // Whoever travels with you judges for themselves; the rest have heard what the town says.
    const fame=n.status==='companion'?0:nameHere(state,undefined,clockOf(state).dayOfStory),t=n.relationship.trust+(fame<=-4?-2:fame>=3?1:0);
    const approaches=[
      {skill:'persuasion',dc:t>=2?10:t<0?16:13,
       en:'Persuade '+n.name.en+' to offer a useful lead',es:'Intenta persuadir a '+n.name.es+' para que te dé una pista útil',
       good:['Your appeal is convincing; the NPC can offer a useful lead within their own knowledge and limits.','Tu argumento resulta convincente; el PNJ puede ofrecer una pista útil dentro de lo que sabe y sus límites.'],
       bad:['Your appeal is not convincing; the NPC may decline, explain why or suggest another approach.','Tu argumento no convence; el PNJ puede negarse, explicar por qué o sugerir otro enfoque.']},
      {skill:'deception',dc:t<0?16:13,
       en:'Bluff to '+n.name.en+' that you know more than you do',es:'Engaña a '+n.name.es+' fingiendo saber más de lo que sabes',
       good:['Your bluff sounds credible, but does not create facts, evidence or permissions.','Tu engaño suena creíble, pero no crea hechos, pruebas ni permisos.'],
       bad:['Your bluff fails to convince; the NPC may become wary or ask for clarification.','Tu engaño no convence; el PNJ puede desconfiar o pedir una aclaración.']},
      {skill:'insight',dc:13,
       en:'Read '+n.name.en+'’s reactions',es:'Interpreta las reacciones de '+n.name.es,
       good:['You notice a meaningful observable cue, without reading thoughts or discovering hidden facts.','Notas una señal observable y relevante, sin leer pensamientos ni descubrir hechos ocultos.'],
       bad:['Their reactions are inconclusive; do not invent a false fact.','Sus reacciones no son concluyentes; no inventes un hecho falso.']}
    ];
    for(const a of approaches)add({id:'social:'+a.skill+':'+n.id,kind:'social',npc:n.id,minutes:2,
      label:{en:a.en,es:a.es},check:{skill:a.skill,dc:a.dc},
      success:{text:{en:a.good[0],es:a.good[1]},effects:[]},failure:{text:{en:a.bad[0],es:a.bad[1]},effects:[]}});
  }
  function bondActions(state,add){
    const known=npcsHere(state).filter(n=>n.met&&state.socialContinuity?.bonds?.[n.id]);
    const n=known.find(n=>n.id===state.history.focus)||(known.length===1?known[0]:null);
    if(!n)return;
    const mood=bondMood(n);
    const options=[
      ['past',{en:'Ask '+n.name.en+' about their past',es:'Pregunta a '+n.name.es+' por su pasado'},{en:'You ask about their own life, leaving them free to answer or decline.',es:'Preguntas por su propia vida, dejando que decida si quiere responder o no.'}],
      ['plans',{en:'Ask '+n.name.en+' what matters to them',es:'Pregunta a '+n.name.es+' qué le importa'},{en:'You ask about their goals and priorities; no promise or commitment is made.',es:'Preguntas por sus metas y prioridades; no se hace ninguna promesa ni compromiso.'}],
      ...(['wary','strained'].includes(mood)?[['reconcile',{en:'Clear the air with '+n.name.en,es:'Aclara las cosas con '+n.name.es},{en:'You open a conversation about the strained relationship. They may respond honestly; forgiveness is not assumed.',es:'Abres una conversación sobre la relación tensa. Puede responder con sinceridad; no se da por hecho el perdón.'}]]:[])
    ];
    for(const [topic,label,text] of options)add({id:'bond:'+topic+':'+n.id,kind:'talk',npc:n.id,minutes:3,label,outcome:{text,effects:[]}});
  }

  // Reserve two approaches whenever a present, known interlocutor exists,
  // without replacing quest beats, ordinary talk or the opportunity to leave.
  function suggestedActions(open,preferred=[],focus=null,lead=null){
    if(open.some(a=>a.stop))return open.filter(a=>a.stop).slice(0,5);
    const search=open.find(a=>a.searchLead);
    const ordinary=open.filter(a=>(!search||a===search||a.kind!=='approach')&&!a.quiet&&a.kind!=='social'&&!PACK_KINDS.includes(a.kind)&&!a.fight&&(!a.law||a.id==='law:pay'));
    const social=open.filter(a=>a.kind==='social');
    const reserved=social.length?2:0, out=[];
    const add=(a,cap)=>{if(a&&out.length<cap&&!out.some(x=>x.id===a.id))out.push(a)};
    add(open.find(a=>a.id==='romance:fade'||a.id==='romance:group'),5-reserved);
    add(open.find(a=>a.id==='lodging:return:group'),5-reserved);
    if(search)add(search,5-reserved);
    if(lead)add(ordinary.find(a=>a.id===lead),5-reserved);
    for(const ch of preferred)add(ordinary.find(a=>a.id===ch.id),5-reserved);
    const focusExit=ordinary.find(a=>a.npc===focus&&['part','dismiss'].includes(a.kind));
    add(focusExit,5-reserved);
    // Preserve a normal conversation option even if the narrator suggested only movement.
    const talk=ordinary.find(a=>a.kind==='talk'&&a.npc===focus)||ordinary.find(a=>a.kind==='talk');
    if(talk&&!out.some(a=>a.kind==='talk')&&reserved&&out.length>=5-reserved)out.pop();
    if(reserved)add(talk,5-reserved);
    for(const a of suggest(ordinary,5))add(a,5-reserved);
    for(const a of social.filter(a=>a.check.skill==='persuasion'||a.check.skill==='deception'))add(a,5);
    for(const a of [...social,...ordinary])add(a,5);
    // Indoors the way out is always in sight.
    const door=ordinary.find(a=>['shop:leave','lodging:leave'].includes(a.id)||a.id.startsWith('home:leave:'));
    if(door&&!out.includes(door)&&!out.some(a=>a.id===door.id))out.length<5?out.push(door):out.splice(4,1,door);
    return out;
  }

  // The way out a roleplay line takes, from the shop, the inn or a rented room.
  function exitOffer(state,offered,text){
    const inRoom=Boolean(activeRoom(state)?.inside),last=(!state.history.sceneFlow||sceneFlowFor(state,sceneKey(state)))?state.history.lastExchange:null;
    const where=spokenExit(text)||headsOut(text,{inRoom})||(inRoom&&goesOnward(text)&&unqualifiedForward(text)&&last&&speaksOfLeaving(text+' '+(last.player||'')+' '+(last.reply||''))?'room':null);if(!where)return null;
    const get=id=>offered.find(a=>a.available&&a.id===id);
    if(where==='street'){
      const door=get('shop:leave');if(door)return door;
      const room=get('lodging:leave');
      return room?{...room,toStreet:true,outcome:{text:{en:'You leave the private room and the inn, out to the street; the reservation remains yours.',es:'Sales del cuarto y de la posada, a la calle; conservas la reserva.'},effects:[]}}:null;
    }
    return get('lodging:leave')||null;
  }

  // Every action the engine will accept this turn, with its mechanics already decided.
  function previewCheck(state,c) {
    const bonus=skillBonus(state.character,c.skill,practiceBonus(state,c.skill));
    const probability=checkProbability(bonus.modifier,c.dc,c.mode||'normal',Boolean(state.character.advanced));
    return {...c,...bonus,probability};
  }
  // Recruitment is a relationship/party operation, independent of the room or district.
  // A separated NPC can be invited again if physically reachable; no remote recruitment.
  function companionInvitation(state,n,add) {
    if(!n.met||n.status!=='present')return;
    const def=scenarioOf(state)?.npcIndex.get(n.id),personal=mayJoin(state,n);
    if(!def?.recruitable&&!personal)return;
    const full=state.party.companions.length>=LIMITS.companions;
    const need=def?.recruitable?(def.recruitTrust??DRAFT.recruitTrust):null;
    const reason=full?'party_full':need!=null&&n.relationship.trust<need?'not_enough_trust':null;
    const name=n.name;
    add({id:'recruit:'+n.id,kind:'recruit',npc:n.id,minutes:personal?2:5,
      label:{en:'Ask '+name.en+' to join your party',es:'Invita a '+name.es+' a unirse a tu grupo'},
      keywords:['join','travel with','recruit','come with','companion','acompa','unete','grupo','viaja conmigo',name.en.toLowerCase().split(' ')[0]],
      available:!reason,reason,outcome:personal?{text:null,effects:[]}:{
        text:{en:name.en+' agrees to accompany you and joins your party.',es:name.es+' acepta acompañarte y se une a tu grupo.'},
        effects:[{type:'recruit',npc:n.id},{type:'npc_memory',npc:n.id,text:'Agreed to travel with the player.'}]}});
  }
  // Games at the inn's table. The partner is whoever is being talked to, if they travel along and nothing is at stake.
  const gameTable=(state,id)=>{
    if(!activeInn(state)||privateScene(state)||state.status!=='active')return null;
    const f=state.npcs[state.history.focus],friend=/:0$/u.test(id)&&f?.status==='companion'&&!isOff(f)?f.name:null;
    return gameAction(state,id,{region:world.regionOf(state.location.placeId),preview:previewCheck,dcs:DIFFICULTIES,coins:dealMoney,partner:friend,limit:LIMITS.bits});
  };
  function gameRequest(state,raw){
    if(!activeInn(state)||privateScene(state))return null;
    const id=readGame(raw,{region:world.regionOf(state.location.placeId),judge:notAnAct,purse:state.purse.bits});if(!id)return null;
    const a=gameTable(state,id);if(a?.available)return a;
    const text={en:'You do not carry enough to cover that bet. No coin changed hands.',es:'No llevas suficiente para cubrir esa apuesta. No ha cambiado de manos ninguna moneda.'};
    return {id:'look:game',kind:'look',minutes:0,label:{en:'Ask about the game',es:'Pregunta por la partida'},outcome:{text,effects:[]}};
  }
  // One exchange of a fight. The first blow in the player's own words starts it.
  const armedNow=(state,read=null)=>{const it=state.inventory.find(i=>itemKey(i)===equippedOf(state).hand),holds=Boolean(it)&&/\b(?:dagger|knife|sword|cutlass|axe|spear|pike|pistol|crossbow|bow|mace|hammer|club|staff|rapier|daga|cuchillo|navaja|espada|alfanje|hacha|lanza|pica|pistola|ballesta|arco|maza|martillo|garrote|baston|vara|estoque)\b/u.test(folded(it.name.en+' '+it.name.es));return read?read.blade?read.text:holds&&read.general:holds;};
  const weaponNow=(state,armed)=>{
    const it=armed&&state.inventory.find(i=>itemKey(i)===equippedOf(state).hand),named=l=>(l==='es'?'tu ':'your ')+textOf(it.name,l).replace(/^(?:an?|the|una?|unos|unas|el|la) /iu,'').replace(/\s*\([^)]*\)/gu,'').toLowerCase().slice(0,40);
    const kind=it?weaponKind(it.name.en+' '+it.name.es):null;
    return {weapon:!armed?'fists':kind||(typeof armed==='string'?weaponKind(armed):null)||'other',held:kind?{en:named('en'),es:named('es')}:null,body:effectiveAttributes(state.character)};
  };
  const fightHere=(state,foe=state.combat,armed=armedNow(state)||state.combat?.arm||false)=>!foe?[]:fightActions(state,{preview:c=>previewCheck(state,c),armour:Boolean(equippedOf(state).armor),guarded:npcsHere(state).some(n=>n.status==='companion'&&n.service?.kind==='guard'),
    mayKill:!foe.npc||Boolean(state.npcs[foe.npc]?.saveLocal&&!scenarioOf(state)?.npcIndex.get(foe.npc)),coins:dealMoney,foe,...weaponNow(state,armed)}).map(a=>a.check&&previewCheck(state,a.check).probability===0?{...a,available:false,reason:'impossible_check'}:a);
  function fightRequest(state,raw){
    if(state.status!=='active')return null;
    if(inFight(state)){const id=readMove(raw,state,notAnAct);return id?fightHere(state).find(a=>a.id===id&&a.available)||null:null;}
    const read=readAttack(raw,notAnAct);if(!read||read.young)return null;
    const here=npcsHere(state),named=read.who?here.find(n=>[n.name.en,n.name.es].some(x=>{const f=folded(x);return read.who===f||read.who.split(' ')[0]===f.split(' ')[0];})||[n.role?.en,n.role?.es].some(x=>x&&folded(x).length>3&&read.who===folded(x))):here.find(n=>n.id===state.history.focus);
    // Laying a hand on somebody who travels with you is a scene for the DM, not a brawl by default.
    if((!read.who||read.bare)&&!named||named?.status==='companion'||!canFight(state,named))return null;
    const armed=armedNow(state,read),foe=makeFoe({name:named?named.name:read.called,npc:named?.id||null,strength:named?strengthOf(named.role?.en+' '+named.role?.es):read.strength,human:named?true:read.human,armed:Boolean(armed)},{started:'player',lethal:(armed||!read.human)&&state.preferences?.violence!=='light',turn:state.history.turns+1});
    if(armed)foe.arm=weaponNow(state,armed).weapon;
    const a=fightHere(state,foe,armed).find(x=>x.id==='fight:attack');
    return a?.available?{...a,id:'fight:start',foe}:null;
  }
  // What the law offers whoever it stops, and a fine paid of one's own accord.
  const lawHere=state=>state.status!=='active'||!state.law||inFight(state)?[]:lawActions(state,{region:world.regionOf(state.location.placeId),preview:c=>previewCheck(state,c),dcs:DIFFICULTIES,coins:dealMoney,priv:privateScene(state),
    routes:world.routesFrom(state.location.placeId).slice(0,1).map(r=>({id:r.to,name:world.entry(r.to).title}))}).map(a=>a.check&&previewCheck(state,a.check).probability===0?{...a,available:false,reason:'impossible_check'}:a);
  function lawRequest(state,raw){
    if(state.status!=='active')return null;
    const answer=readLaw(raw,state,notAnAct);
    if(answer)return lawHere(state).find(a=>a.id===answer&&a.available)||null;
    if(lawStop(state)||privateScene(state)&&!npcsHere(state).length)return null;
    const read=readTheft(raw,notAnAct);if(!read)return null;
    const owner=folded(read.owner),npc=npcsHere(state).find(n=>[n.name.en,n.name.es].some(x=>{const f=folded(x);return owner.includes(f)||owner.split(/[^\p{L}]+/u).includes(f.split(' ')[0]);})||n.role&&[n.role.en,n.role.es].some(x=>folded(x).length>3&&owner.includes(folded(x))))||null;
    const a=theftAction(state,read,{coins:dealMoney,goods:world.marketAt(state.location.placeId),region:world.regionOf(state.location.placeId),npc,bold:(state.law?.records||[]).filter(r=>r.placeId===state.location.placeId&&!r.seen).length});
    return previewCheck(state,a.check).probability===0?null:a;
  }
  // Nobody walks off, sleeps or goes to work with the watch holding their arm.
  const HELD=new Set(['move','travel','rest','work','lodging','shop','approach','contact','recruit','buy']);
  function affordances(state,catalog=[]) {
    const fight=inFight(state)?fightHere(state):[],law=lawHere(state),stopped=Boolean(lawStop(state))||fight.length>0;
    // Sending your partner away is possible, never a suggestion.
    const list=affordancesOpen(state,catalog).map(a=>a.kind==='dismiss'&&isCouple(bondOf(state,state.npcs[a.npc]))?{...a,quiet:true}:a);
    const occupants=npcsHere(state),close=!stopped&&intimateWith(state,occupants);
    const shared=!stopped&&!close&&state.status==='active'&&groupEligible(state,occupants,{inside:privateScene(state),day:clockOf(state).dayOfStory});
    const betrothed=!stopped&&state.status==='active'?npcsHere(state).filter(n=>bondOf(state,n)?.stage==='engaged').map(wedAction):[];
    return [...(close?[fadeAction(close)]:shared?[groupMomentAction(occupants)]:[]),...betrothed,...(stopped?list.map(a=>HELD.has(a.kind)||a.shopVerb||/^(?:lodging:|home:|game:)/u.test(a.id)?{...a,available:false,reason:fight.length?'fight':'law'}:a):list),...fight.map(a=>({...a,stop:true})),...law.map(a=>({...a,...(stopped?{stop:true}:{})}))];
  }
  function affordancesOpen(state,catalog=[]) {
    const b=openBill(state),games=activeInn(state)&&!privateScene(state)?gameChoices(world.regionOf(state.location.placeId)).map(id=>gameTable(state,id)).filter(Boolean):[];
    return [...affordancesHere(state,catalog),...games,...(b?[payBill(state,b)]:[])];
  }
  function affordancesHere(state,catalog=[]) {
    const lang = state.language, loc = here(state), list = [];
    const add = a => {
      const entry={available:true,reason:null,...a};
      if(entry.available&&entry.check&&previewCheck(state,entry.check).probability===0){
        entry.available=false;entry.reason='impossible_check';
      }
      list.push(entry);
    };
    if (state.status === 'defeated') {
      // Defeat: "checkpoint" returns to the last safe snapshot; "consequences" (or a save without a snapshot) comes to.
      const cp = state.checkpoint;
      if (state.character.deathMode === 'checkpoint' && cp) {
        const where = world.entry(cp.placeId)?.title || { en: cp.placeId, es: cp.placeId };
        add({ id: 'restore', kind: 'restore', checkpoint: cp, minutes: 0, label: { en: `Return to your last checkpoint (${where.en}, turn ${cp.turn})`, es: `Vuelve a tu último punto de control (${where.es}, turno ${cp.turn})` }, outcome: { text: null, effects: [] } });
      } else {
        add({ id: 'recover', kind: 'recover', label: { en: 'Come to', es: 'Recobra el sentido' }, minutes: 8 * 60,
          outcome: { text: null, effects: [{ type: 'health', set: 1 }, { type: 'condition_add', condition: 'exhausted' }] } });
      }
      return list;
    }
    if (state.status !== 'active') return list;
    if(!publicKeeper(state)&&!privateScene(state)){
      const go=storyAct(state,pendingTrip(lately(state),{agreed:true}));if(go)add(go);
      if(storyHere(state))add(storyBack(state));
    }
    const cast=castOffer(state);
    if(cast)add({id:cast.actionId,kind:'continuity',label:{en:'Confirm '+cast.candidate.name.en+' is already here · Continue their reply',es:'Confirma que '+cast.candidate.name.es+' ya está aquí · Continuar su respuesta'},minutes:0,outcome:{text:null,effects:[]}});
    for(const it of dryOutfits(state))add({id:'change:'+itemKey(it),kind:'change',wearItem:itemKey(it),minutes:5,label:{en:'Change into '+it.name.en,es:'Ponte '+it.name.es},outcome:{text:{en:'You change into dry clothes.',es:'Te cambias a ropa seca.'},effects:[{type:'condition_remove',condition:'soaked'}]}});
    consumeActions(state,add);
    lodgingActions(state,add);
    personalPlaceActions(state,add);
    socialActions(state,add);
    // Being in the same district is not the same as being in the same encounter.
    for(const n of Object.values(state.npcs).filter(n=>n.offDuty&&n.status==='companion'&&n.offDuty.placeId===here(state).placeId))if(!privateScene(state))add({id:'approach:'+n.id,kind:'approach',npc:n.id,label:{en:'Send for '+n.name.en,es:'Manda llamar a '+n.name.es},minutes:20,outcome:{text:{en:n.name.en+' comes back to join you.',es:n.name.es+' vuelve contigo.'},effects:[]}});
    // Somebody waiting in another town can still be let go, so the place in the party is never stuck.
    for(const n of Object.values(state.npcs).filter(n=>n.offDuty&&n.status==='companion'))add({id:'dismiss:'+n.id,kind:'dismiss',npc:n.id,minutes:2,label:{en:'End your arrangement with '+n.name.en,es:'Termina el trato con '+n.name.es},outcome:{text:null,effects:[{type:'dismiss',npc:n.id}]}});
    for(const n of physicallyHere(state).filter(n=>n.met&&(state.history.sceneApart||[]).includes(n.id))){
      add({id:'approach:'+n.id,kind:'approach',npc:n.id,label:{en:'Rejoin '+n.name.en,es:'Vuelve con '+n.name.es},minutes:2,outcome:{text:{en:'You approach '+n.name.en+' again.',es:'Vuelves a acercarte a '+n.name.es+'.'},effects:[]}});
    }
    for(const n of npcsHere(state).filter(n=>n.met&&n.status!=='companion'&&!n.shopKind)){
      add({id:'part:'+n.id,kind:'part',npc:n.id,label:{en:'Part ways with '+n.name.en,es:'Despídete de '+n.name.es},minutes:2,outcome:{text:{en:'You part ways with '+n.name.en+'.',es:'Te despides de '+n.name.es+'.'},effects:[]}});
    }
    for(const n of physicallyHere(state))companionInvitation(state,n,add);
    if(privateScene(state)){
      add({id:'look',kind:'look',label:activePersonalPlace(state)?{en:'Look around '+activePersonalPlace(state).name,es:'Observa '+activePersonalPlace(state).name}:{en:'Look around your room',es:'Observa tu cuarto'},minutes:2,outcome:{text:null,effects:[]}});
      add({id:'wait',kind:'wait',label:{en:'Wait a while',es:'Espera un rato'},minutes:60,outcome:{text:null,effects:[]}});
      for(const n of npcsHere(state)){
        add({id:'talk:'+n.id,kind:'talk',npc:n.id,label:{en:'Talk with '+n.name.en,es:'Habla con '+n.name.es},minutes:TALK_MINUTES,outcome:{text:null,effects:[]}});
        if(n.status==='companion')add({id:'dismiss:'+n.id,kind:'dismiss',npc:n.id,minutes:2,label:{en:'Part ways with '+n.name.en,es:'Sepárate de '+n.name.es},outcome:{text:null,effects:[{type:'dismiss',npc:n.id}]}});
      }
      bondActions(state,add);
      return list;
    }
    const shop=activeShop(state),inn=activeInn(state),armory=activeArmory(state);
    if(armory)add({id:'shop:leave',kind:'look',shopVerb:'leave',minutes:2,label:{en:'Leave the armory',es:'Sal de la armería'},outcome:{text:{en:'You step out of the armory into the street.',es:'Sales de la armería a la calle.'},effects:[]}});
    if(shop||inn){
      add({id:'shop:leave',kind:'look',shopVerb:'leave',minutes:2,label:inn?{en:'Leave the inn',es:'Sal de la posada'}:{en:'Leave the clothing shop',es:'Sal de la tienda de ropa'},outcome:{text:inn?{en:'You leave the inn and step into the street.',es:'Sales de la posada a la calle.'}:{en:'You step out of the clothing shop into the street.',es:'Sales de la tienda de ropa a la calle.'},effects:[]}});
    }
    if(!shop&&(shopKeeperAt(state)||Object.keys(state.npcs).length<LIMITS.npcs)&&world.marketAt(loc.placeId).some(it=>it.section.en==='Clothing')){
      add({id:'shop:clothing',kind:'look',shopVerb:'enter',venueKind:'clothing',minutes:5,label:{en:'Visit a clothing and footwear shop',es:'Entra en una tienda de ropa y calzado'},outcome:{text:{en:'You enter a clothing shop.',es:'Entras en una tienda de ropa.'},effects:[]}});
    }
    // The Price List sells arms in the great ports; the engine only had no door to where they are kept.
    if(!armory&&sellsArms(state)&&(venueKeeperAt(state,'arms')||Object.keys(state.npcs).length<LIMITS.npcs))add({id:'shop:arms',kind:'look',shopVerb:'enter',venueKind:'arms',minutes:NEAR_MINUTES,marketChoices:armsRows(state).filter(r=>r.price<=state.purse.bits&&/sword|cutlass|dagger|crossbow/i.test(r.name.en)).sort((a,b)=>/sword/i.test(b.name.en)-/sword/i.test(a.name.en)||b.price-a.price).slice(0,3).map(r=>'buy:'+(r.good||r.item)),label:{en:'Visit an armory',es:'Entra en una armería'},outcome:{text:{en:'You enter an armory.',es:'Entras en una armería.'},effects:[]}});
    if(!inn&&(venueKeeperAt(state,'inn')||Object.keys(state.npcs).length<LIMITS.npcs)&&hasLocalInn(state)){
      add({id:'shop:inn',kind:'look',shopVerb:'enter',venueKind:'inn',minutes:NEAR_MINUTES,label:{en:'Go to an inn or tavern',es:'Ve a una posada o taberna'},outcome:{text:{en:'You arrive at a local inn and enter its common room.',es:'Llegas a una posada del distrito y entras en su salón común.'},effects:[]}});
    }
    // Approved named venues are actual destinations, not narrative teleportation.
    for(const v of catalog){
      if(v.placeId!==loc.placeId||!['inn','clothing'].includes(v.kind)||v.siteId&&!world.siteOf(v.placeId,v.siteId)||!v.keeper?.en||canonIdentity(world,v.keeper.en))continue;
      if(v.kind==='inn'?!hasLocalInn(state):!world.marketAt(loc.placeId).some(it=>it.section.en==='Clothing'))continue;
      const same=Object.values(state.npcs).filter(n=>folded(n.name.en)===folded(v.keeper.en));
      if(same.length&&(same.length!==1||same[0].shopKind!==v.kind||same[0].placeId!==v.placeId||(same[0].siteId??null)!==(v.siteId??null)||same[0].status==='gone'))continue;
      if(!same.length&&Object.keys(state.npcs).length>=LIMITS.npcs)continue;
      if(same[0]&&same[0].id===publicKeeper(state)?.id&&same[0].venueName?.en===v.name.en)continue;
      add({id:'shop:catalog:'+v.id,kind:'look',shopVerb:'enter',venueKind:v.kind,discoveryVenue:v,minutes:NEAR_MINUTES,
        label:{en:'Visit '+v.name.en,es:'Visita '+v.name.es},outcome:{text:{en:'You arrive at '+v.name.en+'.',es:'Llegas a '+v.name.es+'.'},effects:(v.siteId??null)===(loc.siteId??null)?[]:[{type:'move',placeId:v.placeId,siteId:v.siteId??null}]}});
    }
    const scenario = scenarioOf(state);
    for (const b of scenario?.beats || []) if (beatOpen(state, b)) add({ ...b, source: 'scenario' });

    add({ id: 'look', kind: 'look', label: { en: 'Take in your surroundings', es: 'Observa lo que te rodea' }, minutes: 3, keywords: ['look', 'around', 'observe', 'mira', 'observa', 'alrededor'],
      outcome: { text: null, effects: [{ type: 'discover', ref: `${loc.placeId}#/summary`, kind: 'atlas' }] } });
    if(!shop&&!inn&&!armory&&(!loc.siteId||['commons-harbor','sovereign-harbor'].includes(loc.siteId))&&world.marketAt(loc.placeId).some(it=>it.section.en==='Food and drink')){
      add({id:'look:meal',kind:'look',label:{en:'Look for somewhere to eat',es:'Busca un lugar donde comer'},minutes:5,outcome:{text:{
        en:'There are food sellers within reach of this market. You have only looked: you have not entered a premises, ordered or paid. A seller nearby is available to speak with.',
        es:'Hay vendedores de comida al alcance de este mercado. Solo has mirado: no has entrado a un local, pedido ni pagado. Puedes hablar con un vendedor cercano.'
      },effects:[]}});
    }
    add({ id: 'wait', kind: 'wait', label: { en: 'Wait a while', es: 'Espera un rato' }, minutes: 60, keywords: ['wait', 'espera'], outcome: { text: null, effects: [] } });

    for (const site of world.place(loc.placeId)?.sites || []) {
      if (site.id === loc.siteId) continue;
      add({ id: `move:${site.id}`, kind: 'move', ...(site.kind==='venue'?{venue:site.entry}:{}), label: site.name ? { en: goTo.en(site.name.en), es: goTo.es(site.name.es) } : site.label, minutes: LOCAL_MOVE_MINUTES, keywords: [site.id.replace(/-/g, ' ')],
        outcome: { text: null, effects: [{ type: 'move', placeId: loc.placeId, siteId: site.id }] } });
    }
    for(const a of livingActions(world,state,clockOf(state)))add(a);
    const appraiser=krystaAppraiserAction(world,state,LIMITS.npcs);if(appraiser)add(appraiser);
    // The explicit appraisal action can find or rejoin the known local expert
    // in the banking quarter, rather than requiring another narrative-only conversation.
    const presentExpert=npcsHere(state).some(n=>n.id===KRYSTA_APPRAISER_ID&&n.met);
    const expertAccess=presentExpert?null:appraiser?'meet':physicallyHere(state).some(n=>n.id===KRYSTA_APPRAISER_ID&&n.met)?'rejoin':null;
    for(const a of examinationActions(state,presentExpert?[KRYSTA_APPRAISER_ID]:[],KRYSTA_APPRAISER_ID,expertAccess))add(a);
    for(const a of brokerActions(world,state,LIMITS))add(a);
    for(const a of contactsHere(state,world,LIMITS.npcs))add(a);
    // Draft short jobs, in the public wage ranges. A local ledger prevents rounding
    // one-Bit jobs into an unlimited hourly income. No named employer is invented.
    if (loc.placeId === 'goldwind' && loc.siteId === 'commons-harbor' && world.entry('jobs-and-wages')) {
      const clock=clockOf(state),minute=clock.time.hour*60+clock.time.minute,day=clock.dayOfStory;
      const ledger=workLedger(state,day);
      const jobs=[
        {id:'meal',minutes:30,base:0,meal:true,en:'Help unload a small crate for a meal',es:'Ayuda a descargar una caja a cambio de una comida'},
        {id:'hour',minutes:60,base:1,en:'Load or unload cargo',es:'Carga o descarga mercancía'},
        {id:'two-hours',minutes:120,base:2,en:'Help with a cargo consignment',es:'Ayuda con una partida de mercancía'},
        {id:'half-day',minutes:240,base:3,en:'Work a half-day at the docks',es:'Trabaja media jornada en los muelles'},
        {id:'labor',minutes:480,base:3,en:'Take a day of general labor',es:'Acepta una jornada de trabajo general'},
        {id:'porter',minutes:480,base:5,meal:true,en:'Join a paid dockside porter shift',es:'Acepta una jornada remunerada de estibador'},
        {id:'heavy',minutes:60,base:1,bonus:1,skill:'athletics',en:'Unload a heavy cargo for a performance bonus',es:'Descarga una carga pesada con bonificación por rendimiento'},
        {id:'negotiate',minutes:60,overhead:10,base:1,bonus:1,skill:'persuasion',en:'Negotiate a bonus and take an hour of cargo work',es:'Negocia una bonificación y trabaja una hora con la carga'}
      ];
      for(const job of jobs){
        const duration=job.minutes+(job.overhead||0),bonus=job.bonus||0;
        const reason=ledger.minutes+job.minutes>480||ledger.base+job.base>5?'worked_today':bonus&&ledger.bonus+bonus>2?'bonus_limit':state.health.conditions.includes('exhausted')?'too_exhausted':minute<360||minute+duration>1080?'work_hours':state.purse.bits+job.base+bonus>LIMITS.bits?'purse_full':null;
        const outcome=(extra)=>({text:{
          en:job.base?('You complete the agreed work and collect '+(job.base+extra)+' '+(job.base+extra===1?'Bit':'Bits')+'.'+(job.meal?' A meal is included.':'')):'You finish the small unloading task and receive the agreed meal.',
          es:job.base?('Terminas el trabajo acordado y cobras '+(job.base+extra)+' '+(job.base+extra===1?'Ola':'Olas')+'.'+(job.meal?' Recibes una comida.':'')):'Terminas la pequeña descarga y recibes la comida acordada.'
        },effects:[{type:'wage',base:job.base,bonus:extra,minutes:job.minutes,day}]});
        const range=bonus?job.base+'–'+(job.base+bonus):String(job.base);
        add({id:'work:'+job.id,kind:'work',wage:job.base,...(bonus?{maxWage:job.base+bonus}:{}),minutes:duration,workMinutes:job.minutes,
          label:{en:job.en+' · '+(job.base?range+' Bits':'Meal')+' / '+duration+' min',es:job.es+' · '+(job.base?range+' Olas':'Comida')+' / '+duration+' min'},
          available:!reason,reason,source:'jobs-and-wages#/summary',
          ...(job.skill?{check:{skill:job.skill,dc:13},success:outcome(bonus),failure:outcome(0)}:{outcome:outcome(0)})});
      }
    }
    for (const n of npcsHere(state)) {
      if(!n.met)add({id:'meet:'+n.id,kind:'talk',npc:n.id,label:{en:'Speak with '+(n.saveLocal?n.role.en:n.name.en),es:'Habla con '+(n.saveLocal?n.role.es:n.name.es)},minutes:2,outcome:{text:{en:n.name.en+' is '+n.role.en+' and is now known to you.',es:n.name.es+' es '+n.role.es+' y ahora le conoces.'},effects:[{type:'meet',npc:n.id},...(!n.saveLocal?[{type:'discover',ref:n.entry+'#/summary',kind:'atlas'}]:[])]}});
      for(const d of state.debts||[])if(d.npc===n.id&&n.met)add(debtOffer(state,d));
      if (n.met || n.status === 'companion') add({ id: `talk:${n.id}`, kind: 'talk', npc: n.id, label: { en: `Talk with ${n.name.en}`, es: `Habla con ${n.name.es}` }, minutes: TALK_MINUTES, keywords: [n.name.en.toLowerCase().split(' ')[0], 'talk', 'habla'], outcome: { text: null, effects: [] } });
      if (n.status === 'companion') add({ id: `dismiss:${n.id}`, kind: 'dismiss', npc: n.id, label: { en: `Part ways with ${n.name.en}`, es: `Sepárate de ${n.name.es}` }, minutes: 2, keywords: ['part ways', 'dismiss', 'separ'], outcome: { text: null, effects: [{ type: 'dismiss', npc: n.id }] } });
    }
    bondActions(state,add);
    for (const it of world.marketAt(loc.placeId).filter(it=>shop?it.section.en==='Clothing':inn?it.section.en==='Food and drink':armory?it.section.en===ARMS:true)) {
      add({ id: `buy:${it.id}`, kind: 'buy', item: it.id, price: it.price, variable:!!it.variable, label: { en: `Buy: ${it.name.en} (${it.section.en==='Clothing' ? spokenPrice(it.price,'en') : it.price+(it.price === 1 ? ' Bit' : ' Bits')})`, es: `Compra: ${it.name.es} (${it.section.en==='Clothing' ? spokenPrice(it.price,'es') : it.price+(it.price === 1 ? ' Ola' : ' Olas')})` }, minutes: 5,
        ...(it.section.en==='Clothing'&&/clothes|coat/i.test(it.name.en)?{topics:CLOTHES}:{}),
        keywords: ['buy', 'purchase', 'compra', ...it.name.en.toLowerCase().split(/[^a-z]+/).filter(w => w.length > 3)],
        available: state.purse.bits >= it.price && (state.inventory.find(x=>itemKey(x)===it.id)?state.inventory.find(x=>itemKey(x)===it.id).qty<LIMITS.stack:state.inventory.length<LIMITS.inventory), reason: state.purse.bits < it.price ? 'purse' : (state.inventory.find(x=>itemKey(x)===it.id)?state.inventory.find(x=>itemKey(x)===it.id).qty>=LIMITS.stack:state.inventory.length>=LIMITS.inventory)?'inventory_full':null,
        outcome: { text: {en:'You buy '+it.name.en+' for '+appraisalMoney(it.price,'en')+'.',es:'Compras '+it.name.es+' por '+appraisalMoney(it.price,'es')+'.'}, effects: [{ type: 'bits', delta: -it.price, why: 'purchase' }, { type: 'item_add', item: it.id, qty: 1 }] } });
    }
    // One button per quality; the words the player types decide whether it is a dress, a suit or clothes.
    for(const g of [...(armory?[]:world.clothesAt(loc.placeId).filter(g=>['clothes','boots'].includes(g.style)&&g.key===g.id)),...(shop||inn?[]:world.armsAt(loc.placeId))]){
      const have=state.inventory.find(x=>itemKey(x)===g.id),room=have?have.qty<LIMITS.stack:state.inventory.length<LIMITS.inventory;
      add({id:'buy:'+g.id,kind:'buy',item:g.row,good:g.id,price:g.price,minutes:5,...(g.arms?{}:{topics:g.style==='boots'?BOOTS:CLOTHES}),
        label:{en:'Buy: '+g.name.en+' ('+spokenPrice(g.price,'en')+')',es:'Compra: '+g.name.es+' ('+spokenPrice(g.price,'es')+')'},
        keywords:['buy','purchase','compra',...g.name.en.toLowerCase().split(/[^a-z]+/).filter(w=>w.length>4)],
        available:state.purse.bits>=g.price&&room,reason:state.purse.bits<g.price?'purse':room?null:'inventory_full',
        outcome:{text:{en:'You buy '+g.name.en+' for '+spokenPrice(g.price,'en')+'.',es:'Compras '+g.name.es+' por '+spokenPrice(g.price,'es')+'.'},effects:[{type:'bits',delta:-g.price,why:'purchase'},{type:'item_add',item:g.id,qty:1}]}});
    }
    if(state.history.purchaseOffer?.turn===state.history.turns){
      const confirmation=marketRequest(state,list,state.history.purchaseOffer.explicitOnly?"I'll take it":'yes');
      if(confirmation?.kind==='buy')add({...confirmation,id:'buy:confirm:'+state.history.turns,label:{en:'Confirm: '+confirmation.label.en+' · '+(confirmation.checkoutTip?checkoutMoney(confirmation.price,'en'):spokenPrice(confirmation.price,'en')),es:'Confirma: '+confirmation.label.es+' · '+(confirmation.checkoutTip?checkoutMoney(confirmation.price,'es'):spokenPrice(confirmation.price,'es'))}});
    }
    const deal=openDeal(state);
    if(deal){const pay=dealPay(state,deal,deal.npc?state.npcs[deal.npc]:null);if(pay.dealStage==='paid')add({...pay,id:'deal:confirm',label:{en:'Pay: '+pay.label.en+' · '+checkoutMoney(pay.price,'en'),es:'Paga: '+pay.label.es+' · '+checkoutMoney(pay.price,'es')}});}
    if(!shop)companionMealActions(state,add);
    const bed = world.lodgingAt(loc.placeId);
    if (bed && activeRoom(state)?.placeId!==loc.placeId) {
      const clock = clockOf(state), now = clock.time.hour * 60 + clock.time.minute;
      const untilMorning = ((6 * 60 - now) + MINUTES_PER_DAY) % MINUTES_PER_DAY || MINUTES_PER_DAY;
      add({ id: 'rest:inn', kind: 'rest', price: bed.price, label: { en: `Take a bed for the night (${bed.price} Bits)`, es: `Toma una cama para la noche (${bed.price} Olas)` }, minutes: Math.max(8 * 60, untilMorning),
        keywords: ['rest', 'sleep', 'bed', 'inn', 'descans', 'dormir', 'cama', 'posada'], available: state.purse.bits >= bed.price, reason: state.purse.bits >= bed.price ? null : 'purse',
        outcome: { text: null, effects: [{ type: 'bits', delta: -bed.price, why: 'lodging' }, { type: 'health', set: 'max' }, { type: 'condition_remove', condition: 'exhausted' }, { type: 'condition_remove', condition: 'soaked' }] } });
    }
    const graveday = clockOf(state).cycle === GRAVEDAY;
    for (const r of world.routesFrom(loc.placeId)) {
      const dest = world.entry(r.to);
      for (const mode of PASSENGER_MODES) {
        const fare = world.fare(mode, r.days, loc.placeId, r.to);
        if (!fare) continue;
        const afford = state.purse.bits >= fare.bits;
        add({ id: `travel:${r.to}:${mode}`, kind: 'travel', to: r.to, mode, days: fare.days, price: fare.bits,
          label: { en: `Sail to ${dest.title.en}: ${world.modes.get(mode).name.en}, ${fare.days} ${fare.days === 1 ? 'day' : 'days'}, ${fare.bits} ${fare.bits === 1 ? 'Bit' : 'Bits'}`, es: `Navega a ${dest.title.es}: ${world.modes.get(mode).name.es}, ${fare.days} ${fare.days === 1 ? 'día' : 'días'}, ${fare.bits} ${fare.bits === 1 ? 'Ola' : 'Olas'}` },
          minutes: fare.days * MINUTES_PER_DAY, keywords: ['sail', 'travel', 'passage', 'go to', 'navega', 'viaja', 'pasaje', dest.title.en.toLowerCase(), dest.title.es.toLowerCase(), mode],
          available: afford && !graveday, reason: graveday ? 'graveday' : afford ? null : 'purse',
          outcome: { text: null, effects: [{ type: 'bits', delta: -fare.bits, why: 'passage' }, { type: 'move', placeId: r.to, siteId: null }] }, source: r.source });
      }
    }
    ownSailings(state,add,graveday);
    tabActions(state,add);
    masterActions(state,add,graveday);
    searchFollowup(state,list);
    packActions(state,add);
    healerActions(state,add);
    for(const a of directorActions(world,state,list,npcsHere(state).map(n=>n.id)))add(a);
    if(shop||inn)return list.filter(a=>a.shopVerb||a.id==='look'||a.id==='wait'||inn&&/^(?:lodging:|rest:|meal:|deal:)/u.test(a.id)||isPackChoice(a.id)||/^(?:buy:|talk:|social:|change:|consume:|move:|travel:|dismiss:|part:|approach:|tab:)/u.test(a.id));
    return list;
  }

  // ------------------------------------------------------------ effects

  function checkEffect(state, e, scenario) {
    switch (e.type) {
      case 'time': return Number.isInteger(e.minutes) && e.minutes >= 0 && e.minutes <= 90 * MINUTES_PER_DAY;
      case 'downtime': return Number.isSafeInteger(e.plan?.cost) && e.plan.cost >= 0 && Number.isSafeInteger(e.plan.earn) && e.plan.earn >= 0 && state.purse.bits >= e.plan.cost;
      case 'wage': {
        const day=clockOf(state).dayOfStory,w=workLedger(state,day);
        return e.day===day && Number.isInteger(e.minutes) && e.minutes>0 && w.minutes+e.minutes<=480 && Number.isInteger(e.base) && e.base>=0 && w.base+e.base<=5 && Number.isInteger(e.bonus) && e.bonus>=0 && w.bonus+e.bonus<=2 && state.purse.bits+e.base+e.bonus<=LIMITS.bits;
      }
      case 'earned': return Number.isInteger(e.bits) && e.bits >= 1 && e.bits <= WAGE.most && paidToday(state, clockOf(state).dayOfStory) + e.bits <= WAGE.day && state.purse.bits + e.bits <= LIMITS.bits;
      // Only what is written down as the player's, and all of it.
      case 'credit_back': return tabWith(state,e.npc)?.bits===e.bits && state.purse.bits+e.bits<=LIMITS.bits;
      case 'winnings': return Number.isInteger(e.bits) && e.bits >= 1 && state.purse.bits + e.bits <= LIMITS.bits;
      case 'bits': return Number.isInteger(e.delta) && (e.delta < 0 ? state.purse.bits + e.delta >= 0 : false);
      case 'item_add': return Number.isInteger(e.qty) && e.qty > 0 && e.qty <= 100 && Boolean(itemName(state, e.item));
      case 'equip': return SLOTS.some(x=>x.id===e.slot&&x.id!=='outfit') && (e.item===null || state.inventory.some(i=>itemKey(i)===e.item&&slotOf(i)===e.slot));
      case 'sale': { const it=state.inventory.find(i=>itemKey(i)===e.item); return Boolean(it) && Number.isInteger(e.qty) && e.qty>0 && it.qty>=e.qty && e.bits===saleOffer(state,it)*e.qty && e.bits>0 && state.purse.bits+e.bits<=LIMITS.bits; }
      case 'item_remove': return Number.isInteger(e.qty) && e.qty > 0 && (state.inventory.find(i => (i.itemId || i.localId) === e.item)?.qty || 0) >= e.qty;
      case 'move': return world.isPlace(e.placeId) && (e.siteId == null || Boolean(world.siteOf(e.placeId, e.siteId)));
      case 'health': return e.set === 'max' || e.set === 1 || (Number.isInteger(e.delta) && Math.abs(e.delta) <= 10);
      case 'condition_add': case 'condition_remove': return DRAFT.conditions.includes(e.condition);
      case 'quest': return Boolean(scenario?.quests?.[e.quest]) && ['offered', 'active', 'completed', 'failed'].includes(e.status) && typeof e.stage === 'string';
      case 'reward': return Boolean(scenario?.quests?.[e.quest]);
      case 'relationship': return Boolean(state.npcs[e.npc]) && ['trust', 'respect', 'affection'].every(k => e[k] == null || (Number.isInteger(e[k]) && Math.abs(e[k]) <= 3));
      case 'npc_item': return Boolean(state.npcs[e.npc]) && typeof e.name?.en === 'string' && typeof e.name?.es === 'string' && Number.isInteger(e.qty) && e.qty > 0 && e.qty <= LIMITS.stack;
      case 'npc_memory': return Boolean(state.npcs[e.npc]) && typeof e.text === 'string' && e.text.length > 0 && e.text.length <= LIMITS.memoryText;
      case 'meet': return Boolean(state.npcs[e.npc]);
      case 'recruit': return !state.npcs[e.npc]?.shopKind && state.npcs[e.npc]?.status === 'present' && state.party.companions.length < LIMITS.companions;
      case 'dismiss': return state.npcs[e.npc]?.status === 'companion';
      case 'flag': return /^[a-z0-9-]{1,40}$/.test(e.flag) && typeof e.value === 'boolean';
      case 'discover': return ['atlas', 'rumor'].includes(e.kind) && refExists(world, e.ref);
      case 'event': return typeof e.text === 'string' && e.text.length > 0 && e.text.length <= LIMITS.eventText;
      case 'faction': return world.factions.has(e.faction) && Number.isInteger(e.delta) && Math.abs(e.delta) <= 1;
      default: return false;
    }
  }

  // Applies already-checked effects to a draft state. Returns a list of what changed, for the delta.
  function applyEffects(s, effects, turn, scenario, notes) {
    for (const e of effects) {
      switch (e.type) {
        case 'time': s.time.elapsedMinutes = Math.min(LIMITS.elapsedMinutes, s.time.elapsedMinutes + e.minutes); break;
        case 'downtime': applyDowntime(s,e.plan,LIMITS,{turn,day:clockOf(s).dayOfStory,closeness:closenessOf(s)}); break;
        case 'wage': { const w=workLedger(s,e.day); s.purse.bits+=e.base+e.bonus; s.workDay={day:e.day,minutes:w.minutes+e.minutes,base:w.base+e.base,bonus:w.bonus+e.bonus}; s.lastWorkDay=e.day; break; }
        case 'credit_back': s.purse.bits += e.bits; setTab(s,s.npcs[e.npc],0,turn,LIMITS); break;
        case 'winnings': s.purse.bits += e.bits; break;
        case 'earned': s.purse.bits += e.bits; break;
        case 'bits': s.purse.bits += e.delta; break;
        case 'item_add': {
          const have = s.inventory.find(i => (i.itemId || i.localId) === e.item);
          if (have) have.qty = Math.min(LIMITS.stack, have.qty + e.qty);
          else if (s.inventory.length < LIMITS.inventory) {
            const local = scenario?.items?.[e.item], good = world.good(e.item);
            s.inventory.push({ id: e.item.replace(/[^a-z0-9:._-]/g, '-'), itemId: local || good ? null : e.item, localId: local || good ? e.item : undefined, name: itemName(s, e.item), qty: e.qty, source: local ? `save-local:${scenario.id}` : good ? good.ref : world.item(e.item).ref, acquiredTurn: turn });
          }
          break;
        }
        case 'equip': setEquipped(s,e.slot,e.item); break;
        case 'sale': s.purse.bits+=e.bits; applyEffects(s,[{type:'item_remove',item:e.item,qty:e.qty}],turn,scenario,notes); break;
        case 'item_remove': {
          const have = s.inventory.find(i => (i.itemId || i.localId) === e.item);
          have.qty -= e.qty;
          if (have.qty <= 0) s.inventory.splice(s.inventory.indexOf(have), 1);
          break;
        }
        case 'move':
          s.location = { placeId: e.placeId, siteId: e.siteId ?? null };
          for (const id of s.party.companions) placeNpc(s,id,e.placeId,e.siteId);
          break;
        case 'health':
          s.health.current = e.set === 'max' ? s.health.max : e.set === 1 ? 1 : clamp(s.health.current + e.delta, 0, s.health.max);
          break;
        case 'condition_add': if (!s.health.conditions.includes(e.condition)) s.health.conditions.push(e.condition); break;
        case 'condition_remove': s.health.conditions = s.health.conditions.filter(c => c !== e.condition); break;
        case 'quest': {
          const q = s.quests[e.quest] || (s.quests[e.quest] = { id: e.quest, title: scenario.quests[e.quest].title, status: 'offered', stage: 'start', rewarded: false, saveLocal: true, log: [] });
          q.status = e.status; q.stage = e.stage;
          q.log.push({ turn, status: e.status, stage: e.stage });
          if (q.log.length > LIMITS.questLog) q.log.shift();
          break;
        }
        case 'reward': {
          const q = s.quests[e.quest];
          if (!q || q.status !== 'completed' || q.rewarded) { notes.push(`reward for ${e.quest} not paid again`); break; }
          const r = scenario.quests[e.quest].reward;
          s.purse.bits = Math.min(LIMITS.bits, s.purse.bits + r.bits);
          for (const rel of r.relationships || []) applyEffects(s, [{ type: 'relationship', npc: rel.npc, trust: rel.trust || 0, respect: rel.respect || 0, affection: rel.affection || 0 }], turn, scenario, notes);
          q.rewarded = true;
          break;
        }
        case 'relationship': {
          const r = s.npcs[e.npc].relationship;
          for (const k of ['trust', 'respect', 'affection']) if (e[k]) r[k] = clamp(r[k] + e[k], -LIMITS.relationship, LIMITS.relationship);
          if (e.soft) { const n = s.npcs[e.npc], day = clockOf(s).dayOfStory; n.softCount = n.softDay === day ? Math.min(3, (n.softCount || 1) + 1) : 1; n.softDay = day; n.softTurn = turn; }
          break;
        }
        case 'npc_item': {
          const n=s.npcs[e.npc],own=n.belongings||[],old=own.find(b=>b.name.en===e.name.en);
          if(old){old.qty=Math.min(LIMITS.stack,old.qty+e.qty);old.turn=turn;}else own.push({name:{en:e.name.en,es:e.name.es},qty:e.qty,turn});
          n.belongings=own.slice(-12);break;
        }
        case 'npc_memory': {
          const m = s.npcs[e.npc].memory;
          if(m.some(old=>memoryKey(old.text)===memoryKey(e.text)))break;
          m.push({ turn, text: e.text });
          trimMemories(m, LIMITS.npcMemory);
          break;
        }
        case 'meet': s.npcs[e.npc].met = true; break;
        case 'recruit': s.npcs[e.npc].status = 'companion'; delete s.npcs[e.npc].companionSeparated; s.party.companions.push(e.npc); placeNpc(s,e.npc,s.location.placeId,s.location.siteId); break;
        case 'dismiss':
          s.party.companions = s.party.companions.filter(id => id !== e.npc);
          s.npcs[e.npc].status='present'; delete s.npcs[e.npc].service; placeNpc(s,e.npc,s.location.placeId,s.location.siteId);
          break;
        case 'flag': if (e.value) s.flags[e.flag] = true; else delete s.flags[e.flag]; break;
        case 'discover':
          if (!s.discovered.some(d => d.ref === e.ref)) { s.discovered.push({ ref: e.ref, kind: e.kind, turn }); if (s.discovered.length > LIMITS.discovered) s.discovered.shift(); }
          break;
        case 'event':
          s.events.push({ id: `event-${turn}-${s.events.length}`, turn, placeId: s.location.placeId, siteId:s.location.siteId??null, text: e.text, saveLocal: true });
          if (s.events.length > LIMITS.events) s.events.shift();
          break;
        case 'faction': {
          const f = s.factions[e.faction] || (s.factions[e.faction] = { standing: 0 });
          f.standing = clamp(f.standing + e.delta, -LIMITS.factionStanding, LIMITS.factionStanding);
          break;
        }
      }
    }
  }

  function endFight(before,next,{how,foe},{turn,day,region,scenario,notes}){
    const n=foe.npc&&next.npcs[foe.npc],open=!privateScene(next),r=foe.crime&&next.law?.records.find(x=>x.id===foe.crime);
    if(how==='killed'){
      const seen=open||npcsHere(next).some(x=>x.met&&x.id!==foe.npc&&x.status!=='companion');
      commit(next,'murder',{seen,turn,day,region,victim:foe.npc});
      if(seen)witnessed(before,next,'murder',null,turn,scenario,notes);
      if(n){next.party.companions=next.party.companions.filter(id=>id!==n.id);n.status='gone';if(next.history.focus===n.id)next.history.focus=null;clearPrivateGuest(next,n.id);}
      return;
    }
    // Behind a closed door only the other one can tell, and they will.
    if(r&&!r.seen){r.seen=true;addName(next,CRIMES[r.crime][0]?-4:-1,CRIMES[r.crime][2],turn,day);}
    if(n)applyEffects(next,[{type:'npc_memory',npc:n.id,text:{spared:'Fought the player, lost, and was let live.',yielded:'Fought the player and gave up.',beaten:'Fought the player and won.',lost:'Fought the player, who gave in.',fled:'Fought the player, who got away.',won:'Fought the player and lost.'}[how]}],turn,scenario,notes);
    if(foe.started==='foe'&&open&&['spared','yielded','won'].includes(how))addName(next,1,{en:'Stood up to '+foe.name.en,es:'Le hizo frente a '+foe.name.es},turn,day);
  }
  // Whoever saw it remembers, and whoever it was done to remembers it better.
  function witnessed(before,next,crime,victim,turn,scenario,notes){
    for(const n of npcsHere(before).filter(n=>n.met&&next.npcs[n.id])){
      const hurt=n.id===victim;
      applyEffects(next,[{type:'npc_memory',npc:n.id,text:(hurt?'The player did this to them: ':'Saw the player commit: ')+CRIMES[crime][2].en.split(':')[0]+'.'},...(hurt?[{type:'relationship',npc:n.id,trust:-3,respect:-1}]:n.status==='companion'?[]:[{type:'relationship',npc:n.id,trust:-1}])],turn,scenario,notes);
    }
  }
  // Narrator proposals that may touch soft state, with tighter bounds than trusted effects.
  function softEffects(state, proposals, ctx, check, rejected) {
    const counts = {}, out = [];
    const present = new Set(npcsHere(state).filter(n => n.met&&ctx.npcs.some(visible=>visible.id===n.id)).map(n => n.id));
    for (const p of proposals || []) {
      const reject = why => rejected.push({ proposal: p, why });
      if (!p || !SOFT_EFFECTS.includes(p.type)) { reject('not a soft effect'); continue; }
      counts[p.type] = (counts[p.type] || 0) + 1;
      if (counts[p.type] > SOFT_LIMITS[p.type]) { reject('too many of this kind'); continue; }
      switch (p.type) {
        case 'npc_memory':
          if (!present.has(p.npc) || typeof p.text !== 'string' || !p.text.trim() || p.text.length > LIMITS.memoryText) { reject('npc not present or text invalid'); continue; }
          out.push({ type: 'npc_memory', npc: p.npc, text: p.text.trim() }); break;
        case 'relationship': {
          const deltas = ['trust', 'respect', 'affection'].filter(k => p[k] != null);
          if (!present.has(p.npc) || deltas.length === 0 || deltas.some(k => ![-1, 0, 1].includes(p[k]))) { reject('relationship out of bounds'); continue; }
          // Canon NPC relationships are professional/social; do not convert canon to romance.
          if(!state.npcs[p.npc].saveLocal&&npcIdentity(state.npcs[p.npc])&&p.affection!=null){reject('canon affection locked');continue;}
          // Up to three narrated nudges per person and day of the story, some turns apart: a day can hold a whole evening of play.
          if (state.npcs[p.npc].softDay === clockOf(state).dayOfStory && ((state.npcs[p.npc].softCount || 1) >= 3 || state.history.turns + 1 - (state.npcs[p.npc].softTurn ?? state.history.turns) < 4) || out.some(e => e.type === 'relationship' && e.npc === p.npc)) { reject('already nudged today'); continue; }
          out.push({ type: 'relationship', npc: p.npc, soft: true, ...Object.fromEntries(deltas.map(k => [k, p[k]])) }); break;
        }
        case 'discover':
          if (!ctx.lore.some(l => l.ref === p.ref)) { reject('reference was not in the context'); continue; }
          out.push({ type: 'discover', ref: p.ref, kind: ctx.lore.find(l => l.ref === p.ref).kind === 'rumor' ? 'rumor' : 'atlas' }); break;
        case 'event':
          if (typeof p.text !== 'string' || !p.text.trim() || p.text.length > LIMITS.eventText) { reject('event text invalid'); continue; }
          out.push({ type: 'event', text: p.text.trim() }); break;
        case 'time':
          if(ctx.resolution?.affordance?.kind==='work'||ctx.resolution?.affordance?.kind==='consume'||ctx.resolution?.steps||ctx.resolution?.outfitChange){reject('action duration already resolved');continue;}
          // What the engine has already timed, and a line of talk, never take longer because the teller says so.
          if(ctx.resolution?.timePassed||ctx.resolution?.affordance&&!['talk','look'].includes(ctx.resolution.affordance.kind)){reject('action duration already resolved');continue;}
          if(!takesTime(ctx.input?.inCharacter)){reject('a line of talk does not skip time');continue;}
          if (!Number.isInteger(p.minutes) || p.minutes < 0 || p.minutes > SOFT_LIMITS.maxMinutes) { reject('time out of bounds'); continue; }
          out.push({ type: 'time', minutes: Math.min(DRIFT_MINUTES, p.minutes) }); break;
        case 'harm':
          if (!check || check.success || check.stakes !== 'harm' || check.source !== 'narrator') { reject('harm needs a failed risky check'); continue; }
          if (!Number.isInteger(p.amount) || p.amount < 1 || p.amount > SOFT_LIMITS.maxHarm) { reject('harm out of bounds'); continue; }
          out.push({ type: 'health', delta: -p.amount });
          if (p.condition && DRAFT.conditions.includes(p.condition) && p.condition !== 'wounded') out.push({ type: 'condition_add', condition: p.condition });
          break;
      }
    }
    return out.filter(e => checkEffect(state, e, null));
  }

  // ------------------------------------------------------------ context for the narrator

  function contextFor(state, action, offered, lore) {
    const lang = state.language, loc = here(state), place = world.entry(loc.placeId), site = loc.siteId ? world.siteOf(loc.placeId, loc.siteId) : null;
    const c = state.character, socialProfile = playerSocialContext(world,state);
    const known = npcsHere(state).filter(n => n.met || n.status === 'companion');
    const input = splitPlayerInput(action.type==='direction'?'':action.text || '');
    const invitation=shoppingInvitation(state,action);
    const addressed = invitation?invitation.to:action.type==='free'&&!input.oocOnly?(resolveRejoined(input.inCharacter,physicallyHere(state),lang)||resolveNamedAddress(input.inCharacter,physicallyHere(state),lang)):null;
    // A person called by name who is not in this scene. Whoever is in focus never answers in their place.
    const call = action.type==='free'&&!input.oocOnly&&!addressed?calledName(input.inCharacter):null;
    const callHits = call?knownAs(state,call.name).filter(n=>n.met||n.status==='companion'):[];
    const absent = callHits.length===1&&!physicallyHere(state).some(n=>n.id===callHits[0].id)?callHits[0]:null;
    const unmet = call&&!call.lower&&!knownAs(state,call.name).length?call:null;
    const other = action.type==='free'&&!input.oocOnly&&!addressed?(newAddressee(input.inCharacter)||(unmet?.sure?unmet.name:null)):null;
    const roleHits=other?npcsHere(state).filter(n=>{const role=folded(textOf(n.role,lang));return role===other||role.split(/\s+/u).includes(other);}):[];
    const roleTarget=roleHits.length===1?roleHits[0].id:null;
    const quests=questContinuity(state);
    const namedVisit = !invitation&&action.type==='free'&&!input.outOfCharacter.length?resolveNamedVisit(input.inCharacter,Object.values(state.npcs),lang,quests):null;
    const visitNpc=namedVisit?state.npcs[namedVisit.id]:null;
    const visit=visitNpc?{...namedVisit,...knownLocation(state,visitNpc),present:known.some(n=>n.id===visitNpc.id),lastKnown:visitNpc.status!=='present'&&visitNpc.status!=='companion'}:null;
    const focus = invitation&&!addressed?null:known.find(n => n.id === (addressed?.id || visit?.id || (other||absent?roleTarget:state.history.focus)));
    const apart=(state.history.sceneApart||[]).map(id=>state.npcs[id]).filter(Boolean).map(n=>({id:n.id,name:textOf(n.name,lang)}));
    const prioritized=prioritizeActions(offered,{text:input.inCharacter,lang,target:addressed?.id||visit?.id||roleTarget,visit,questSteps:quests.map(q=>q.next?.id).filter(Boolean),choiceId:action.choiceId});
    const last = state.history.lastExchange, scope=sceneKey(state,focus?.id||null), flow=sceneFlowFor(state,scope);
    const sameScene=!state.history.sceneFlow||Boolean(flow);
    const lastExchange = !other&&sameScene&&last?.placeId === loc.placeId && (last.siteId ?? null) === (loc.siteId ?? null) ? { player: last.player, reply: last.reply } : null;
    const scopedReplies=sceneReplies(state,scope);
    const echo=scopedReplies.length>1&&circlesBack(scopedReplies.at(-1),scopedReplies.slice(0,-1));
    const investigation=investigationTrail(state,input.inCharacter);
    const goalLead=objectiveLead(world,state,offered);
    const engaged=action.type!=='direction'&&!input.oocOnly&&objectiveEngaged(state,input.inCharacter,action.choiceId,goalLead);
    const legacyKrysta=!(state.objectives||[]).length&&activeKrystaInquiry(state.history,input.inCharacter);
    const activeLead=(legacyKrysta||activeObjective(state)?.kind!=='krysta'&&krystaInquiry(state.history,input.inCharacter))?krystaLead(world,state):null;
    const lead=(activeLead&&offered.some(a=>a.available&&a.id===activeLead.route)?activeLead.route:null)||(engaged?goalLead:null);
    const objective=objectiveContext(state,engaged,lead);
    const repeated=repeatedRequest(state,input,action,{scope});
    // Conversation length is not a stall. Only an actual repeated request/reply
    // or a stalled engine objective provides evidence of a problem.
    const pacing=repeated?.count>=2||objective?.stalled||investigation?.revisited||echo?'possible_stall':null;
    return {
      input,
      sceneScope:scope,sceneEcho:echo,
      social: socialContext(state,known.map(n=>n.id),focus?.id),
      ...(correctionRequest(input)?{inventoryCorrectionRequest:draftInstructions}:{}),
      customInventory:customInventoryContext(state,input.inCharacter||action.text||'',action.choiceId||'',focus?.id||''),
      ...(pacing?{pacing}:{}),...(repeated?.count>=2?{repeatedRequest:{attempt:repeated.count}}:{}),
      ...(investigation?{investigation}:{}),...(lead?{inquiryLead:lead}:{}),...(objective?{objective}:{}),
      sceneEvents:state.events.filter(e=>e.placeId===loc.placeId&&(e.siteId??null)===(loc.siteId??null)&&e.turn>state.history.turns-12).slice(-2).map(e=>e.text),
      cast:castOf(state,npcsHere(state).filter(n=>n.met||n.status==='companion'),{text:input.inCharacter||'',name:n=>textOf(n.name,lang),where:n=>textOf(world.entry(n.placeId)?.title,lang)||''}),
      conversation: { apart, ...(k=>k?{genders:k}:{})(knownAsNote(state,(action.text||'')+' '+(state.history.lastExchange?.reply||''),npcsHere(state).map(n=>n.id),lang)),...(other?{newAddressee:other,roleTarget}:{}),
        ...(state.history.held?.turn===state.history.turns&&HELD_NOTES[state.history.held.reason]?{retryNote:HELD_NOTES[state.history.held.reason]}:{}),
        ...(absent?{absentAddressee:{id:absent.id,name:textOf(absent.name,lang),note:'Known, but not in this scene. Nobody answers as them; someone present may say so in the story.'}}:{}),
        ...(unmet?{calledName:{name:unmet.name,note:isContactName(state,unmet.name)?'A personal contact who has not been found yet. They are not here; nobody answers as them.':'If this is a name, the player is calling that person. If the story so far puts them here, they answer for themselves; otherwise nobody answers to it. No one else answers as them.'}}:{}), focus: focus ? { id: focus.id, name: textOf(focus.name, lang) } : null, ...(addressed?{addressed}:{}), ...(visit?{visit}:{}), ...(focus?.lastExchange?{previousWithFocus:focus.lastExchange}:{}), lastExchange, notes: state.history.recent.filter(t => t.action === 'ooc').slice(-2).map(t => t.summary) },
      language: lang,
      playerHistory: Object.values(state.npcs).filter(n=>!npcsHere(state).includes(n)&&n.memory.some(m=>m.text.startsWith(HISTORY))&&namesIn(folded((action.text||'')+' '+(state.history.lastExchange?.reply||'')),n)).slice(0,3).map(n=>({name:textOf(n.name,lang),tie:textOf(n.role,lang),said:n.memory.filter(m=>m.text.startsWith(HISTORY)).slice(-2).map(m=>m.text.slice(HISTORY.length)),here:false})),
      personalPlaces: (state.personalPlaces||[]).filter(p=>p.placeId===loc.placeId||folded(input.inCharacter).includes(folded(p.name))).map(p=>({id:p.id,name:p.name,district:textOf(world.siteOf(p.placeId,p.siteId)?.name||world.siteOf(p.placeId,p.siteId)?.label,lang),town:textOf(world.entry(p.placeId)?.title,lang),inside:p.inside,guestsAllowed:p.guestsAllowed,guest:p.guestId,invited:p.invitedId,...(p.inside||action.choiceId?.includes(p.id)||folded(input.inCharacter).includes(folded(p.name))||(state.personalPlaces||[]).filter(x=>x.placeId===loc.placeId).length===1&&p.placeId===loc.placeId?{terms:p.terms}:{})})),
      personalContact: contactContext(state,action.type==='direction'?{}:action,focus?.id,world),
      localScene: {...roomScene(state),relationshipSetting:relationshipSetting(state,npcsHere(state),privateScene(state))},
      ...(activeShop(state)?{clothingShop:{keeper:activeShop(state).id,name:textOf(activeShop(state).name,lang)}}:{}),
      ...(activeArmory(state)?{armory:{keeper:activeArmory(state).id,name:textOf(activeArmory(state).name,lang),sells:armsRows(state).map(a=>textOf(a.name,lang)+' '+spokenPrice(a.price,lang)).slice(0,12)}}:{}),
      ...(activeInn(state)?{publicInn:{keeper:activeInn(state).id,name:textOf(activeInn(state).name,lang),prices:innPrices(state,lang)}}:{}),
      companions:partyPresence(state).map(n=>({...n,name:textOf(n.name,lang)})),
      lodging: activeRoom(state)?{paid:true,town:textOf(roomView(state).town,lang),district:textOf(roomView(state).district,lang),inside:activeRoom(state).inside,minutesLeft:roomView(state).minutesLeft,nightsLeft:roomView(state).nightsLeft,...(roomView(state).board.length?{mealsIncluded:roomView(state).board.map(b=>({meal:textOf(b.name,lang),left:b.left,...(b.today?{hadToday:true}:{})}))}:{}),...(roomView(state).shares.length?{alsoPaidFor:roomView(state).shares.map(n=>textOf(n,lang))}:{}),guest:state.lodging.secondGuestId?[state.lodging.guestId,state.lodging.secondGuestId]:state.lodging.guestId,invited:state.lodging.invitedId}:null,
      ...(tradeContext(state)?{trade:tradeContext(state)}:{}),
      preferences: normalizeNarrative(state.preferences),
      turn: state.history.turns + 1,
      character: {
        name: c.name, appearance: (c.appearance || '').slice(0,600), pronouns: c.pronouns || '', socialContext: socialProfile, sex: c.sex || 'unspecified', ...(c.orientation && c.orientation !== 'unspecified' ? { orientation: c.orientation } : {}), ancestry: c.ancestry, profession: c.profession === 'custom' ? c.customProfession : c.profession,
        ...(bearing(c)?{bearing:bearing(c),bearingRule:BEARING_RULE}:{}),
        background: c.background === 'custom' ? c.customBackground : c.background, bio: c.bio || '', goal: c.goal, attributes: effectiveAttributes(c), trained: effectiveTraining(c),...(c.advanced?{advanced:{scores:c.advanced.scores,proficiency:proficiencyBonus(c),subclass:c.advanced.subclass,maxHp:c.advanced.maxHp}}:{}),
        ...(c.lifePath?{lifePath:c.lifePath}:{}),...(c.adventure?{adventure:c.adventure}:{}),
        ...(c.sheetReference?{sheetReference:sheetRecall(c.sheetReference,input.inCharacter||action.text||'')}:{}),
        wornOutfit:state.inventory.find(i=>itemKey(i)===outfitState(state).worn)?.name||null,
        equipped:Object.fromEntries(Object.entries(equippedOf(state)).filter(([,k])=>k).map(([slot,k])=>[slot,textOf(state.inventory.find(i=>itemKey(i)===k).name,lang)])),
        health: { current: state.health.current, max: state.health.max }, conditions: state.health.conditions,
      },
      place: { id: loc.placeId, name: textOf(place.title, lang), region: world.regionOf(loc.placeId), site: site ? { id: site.id, name: textOf(site.name || site.label, lang), label: textOf(site.label, lang) } : null, ...(interiorName(state)?{interior:textOf(interiorName(state),lang)}:{}) },
      clock: clockOf(state),
      npcs: npcsHere(state).filter(n => n.met || n.status === 'companion').map(n => ({ id: n.id, name: textOf(n.name, lang), role: textOf(n.role, lang), identity:withVisibleNpc(world,n,lang,withNote(state,n,n.saveLocal&&romanceLocked(state,n)?{...(contactPortrayal(state,n.id)||npcIdentity(n,lang)||{saveLocal:true}),romanceAllowed:false}:contactPortrayal(state,n.id)||npcIdentity(n,lang))), companion: n.status === 'companion', ...(bondContext(state,n,clockOf(state).dayOfStory)?{bond:bondContext(state,n,clockOf(state).dayOfStory)}:{}), ...(firstImpression(socialProfile,n,lang)?{reaction:firstImpression(socialProfile,n,lang)}:{}), ...(n.service?{service:{as:textOf(SERVICES[n.service.kind].role,lang),since:n.service.since,...(n.service.paid||!n.service.bits?{settled:true}:{agreedBits:n.service.bits,paid:false})}}:{}), relationship: n.relationship, ...(n.belongings?.length?{has:n.belongings.slice(-4).map(b=>(b.qty>1?b.qty+' × ':'')+textOf(b.name,lang).slice(0,60))}:{}), memory: recallNpcMemory(n.memory,input.inCharacter,state.socialContinuity?.bonds?.[n.id]?.preferences) })),
      strangers: npcsHere(state).filter(n => !n.met && n.status !== 'companion').map(n => ({ action: 'meet:'+n.id, role: textOf(n.role, lang),...(!n.saveLocal?{name:textOf(n.name,lang)}:{}),identity:withVisibleNpc(world,n,lang,npcIdentity(n,lang)),...(firstImpression(socialProfile,n,lang)?{reaction:firstImpression(socialProfile,n,lang)}:{}) })),
      quests,
      purse: state.purse.bits,
      ...(h=>h?{holdings:h}:{})(holdingsContext(world,state,lang,[input.inCharacter,...input.outOfCharacter].join(' '))),
      ...(state.reckonersAccount?{reckonersSavingsBits:state.reckonersAccount.balanceBits}:{}),
      ...((state.reckonersInvestmentAccount||state.reckonersAccount||state.location.siteId==='banking-quarter')?{reckonersInvestment:investmentContext(state,lang,state.location.siteId==='banking-quarter')}:{}),
      ...(!invitation&&(activeShop(state)||clothingTopic(input.inCharacter||input.outOfCharacter.join(' ')))?{clothingMarket:clothingOffers(offered).map(a=>({id:a.id,name:textOf(offerName(a),lang),price:a.price,affordable:a.available}))}:{}),
      inventory: state.inventory.slice(0, 12).map(i => ({ name: textOf(i.name, lang), qty: i.qty })),
      affordances: (lead?[...prioritized.filter(a=>a.id===lead),...prioritized.filter(a=>a.id!==lead)]:prioritized).slice(0, 48).map(a => ({ id: a.id, kind: a.kind, label: textOf(a.label, lang), ...(a.npc?{npc:a.npc}:{}), ...(a.check ? { check: { skill: a.check.skill, dc: a.check.dc } } : {}), ...(a.price != null ? { price: a.price } : {}), ...(a.wage != null ? { wage: a.wage, maxWage: a.maxWage ?? a.wage, minutes: a.minutes } : {}), ...(a.days ? { days: a.days } : {}) })),
      unavailable: offered.filter(a => !a.available).slice(0, 12).map(a => ({ id: a.id, label: textOf(a.label, lang), reason: a.reason })),
      lore,
      recent: state.history.recent.filter(t => t.action !== 'ooc').slice(-7),
      summary: state.history.summary,
      ...((about=>{const notes=notesFor(state,about).map(n=>({...n,text:suggestive(n.text,lang)||n.text})),old=oldRecaps(state.history.summary,about);return {notebook:notes,...(old.length?{earlier:old}:{})};})([input.inCharacter,...input.outOfCharacter,...npcsHere(state).filter(n=>n.met).slice(0,6).map(n=>textOf(n.name,lang)),focus?textOf(focus.name,lang):''].join(' '))),
      ...(fightContext(state,lang)?{fight:fightContext(state,lang)}:{}),
      ...(lawContext(state,lang,clockOf(state).dayOfStory,dealMoney)?{law:lawContext(state,lang,clockOf(state).dayOfStory,dealMoney)}:{}),
      ...((state.tabs||[]).length?{credit:{accounts:state.tabs.map(t=>({with:textOf(t.name,lang),bits:t.bits})),rule:'Money of the player already left with these people. The engine takes what is bought from them out of it and prints it: nobody asks the player to pay again while it lasts, and nobody states another figure.'}}:{}),
      ...((rows=>rows.length?{wages:{paid:rows.map(x=>({who:textOf(x.name,lang),...(x.bits?{bits:x.bits}:{}),daysLeft:daysLeft(state,x)})),rule:'Work the player has already paid for. While days are left these people ask for no more pay for it; at zero or below, the paid time is over and they may say so.'}}:{})((state.accounts?.wages||[]).filter(x=>x.until!=null&&npcsHere(state).some(n=>n.id===x.npc)))),
      ...(state.debts?.length?{debts:state.debts.map(d=>({to:textOf(d.name,lang),bits:d.bits,...(d.dueAt!=null?{daysLeft:Math.ceil((d.dueAt-state.time.elapsedMinutes)/1440)}:{})}))}:{}),
      ...(state.table&&(state.table.items.length||state.table.served.length)?{table:{...(state.table.items.length?{onTheWay:tableNames(state.table.items)}:{}),...(state.table.served.length?{servedAndPaid:tableNames(state.table.served)}:{})}}:{}),
      confirmedOutcomes: recallOutcomes(state.history.outcomes,input.inCharacter,lang,loc.placeId,loc.siteId),
      action,
      allowed: { skills: Object.keys(SKILLS), dcs: [...DIFFICULTIES], maxDCBySkill:Object.fromEntries(Object.keys(SKILLS).map(skill=>[skill,DIFFICULTIES.filter(dc=>previewCheck(state,{skill,dc}).probability>0).at(-1)])), modes: [...MODES], stakes: [...STAKES], soft: [...SOFT_EFFECTS], conditions: DRAFT.conditions.filter(c => c !== 'wounded') },
    };
  }

  function summarizeDelta(before, after) {
    const items = [];
    const count = s => Object.fromEntries(s.inventory.map(i => [i.itemId || i.localId, i]));
    const a = count(before), b = count(after);
    for (const id of new Set([...Object.keys(a), ...Object.keys(b)])) {
      const d = (b[id]?.qty || 0) - (a[id]?.qty || 0);
      if (d) items.push({ id, name: (b[id] || a[id]).name, qty: d });
    }
    const rel = [];
    for (const [id, n] of Object.entries(after.npcs)) {
      const o = before.npcs[id];
      for (const k of ['trust', 'respect', 'affection']) if (o && o.relationship[k] !== n.relationship[k]) rel.push({ npc: id, [k]: n.relationship[k] - o.relationship[k] });
    }
    const quests = Object.values(after.quests).filter(q => JSON.stringify(q) !== JSON.stringify(before.quests[q.id])).map(q => ({ id: q.id, title: q.title, status: q.status, stage: q.stage, rewarded: q.rewarded }));
    return {
      bits: after.purse.bits - before.purse.bits,
      ...((after.reckonersAccount?.balanceBits||0)!==(before.reckonersAccount?.balanceBits||0)||Boolean(after.reckonersAccount)!==Boolean(before.reckonersAccount)?{bank:{institution:'reckoners-hall',deltaBits:(after.reckonersAccount?.balanceBits||0)-(before.reckonersAccount?.balanceBits||0),balanceBits:after.reckonersAccount?.balanceBits||0}}:{}),
      ...(JSON.stringify(after.purse.coins||null)!==JSON.stringify(before.purse.coins||null)?{coins:after.purse.coins||null}:{}),
      items,
      ...(after.inventory.some(i=>i.examination&&!before.inventory.find(b=>b.id===i.id)?.examination)?{examined:after.inventory.filter(i=>i.examination&&!before.inventory.find(b=>b.id===i.id)?.examination).map(i=>({id:i.id,name:i.name}))}:{}),
      ...(after.inventory.some(i=>currentKrystaEstimate(i.examination?.appraisal)&&!currentKrystaEstimate(before.inventory.find(b=>b.id===i.id)?.examination?.appraisal))?{appraised:after.inventory.filter(i=>currentKrystaEstimate(i.examination?.appraisal)&&!currentKrystaEstimate(before.inventory.find(b=>b.id===i.id)?.examination?.appraisal)).map(i=>({id:i.id,name:i.name,appraisal:i.examination.appraisal}))}:{}),
      ...(after.inventory.some(i=>i.examination?.writtenAppraisal&&!before.inventory.find(b=>b.id===i.id)?.examination?.writtenAppraisal)?{appraisalDocuments:after.inventory.filter(i=>i.examination?.writtenAppraisal&&!before.inventory.find(b=>b.id===i.id)?.examination?.writtenAppraisal).map(i=>({id:i.id,name:i.name,turn:i.examination.writtenAppraisal.turn}))}:{}),
      health: after.health.current - before.health.current,
      conditions: { added: after.health.conditions.filter(c => !before.health.conditions.includes(c)), removed: before.health.conditions.filter(c => !after.health.conditions.includes(c)) },
      location: JSON.stringify(after.location) !== JSON.stringify(before.location) ? after.location : null,
      ...(publicKeeper(before)?.id!==publicKeeper(after)?.id?{interior:interiorName(after)}:{}),
      minutes: after.time.elapsedMinutes - before.time.elapsedMinutes,
      ...(JSON.stringify(equippedOf(before))!==JSON.stringify(equippedOf(after))?{equipment:equippedOf(after)}:{}),
      ...(outfitState(before).worn!==outfitState(after).worn?{outfit:after.inventory.find(i=>itemKey(i)===outfitState(after).worn)?.name||null}:{}),
      ...(JSON.stringify(before.lodging||null)!==JSON.stringify(after.lodging||null)?{lodging:roomView(after),...(before.lodging&&!after.lodging?{lodgingExpired:true}:{})}:{}),
      ...(JSON.stringify(shore(before))!==JSON.stringify(shore(after))?{personalPlace:activePersonalPlace(after)?.name||null}:{}),
      quests,
      director: directorChanges(before,after),
      relationships: rel,
      party: JSON.stringify(after.party.companions) !== JSON.stringify(before.party.companions) ? after.party.companions : null,
      met: Object.values(after.npcs).filter(n => n.met && !before.npcs[n.id]?.met).map(n => ({ id: n.id, name: n.name })),
      discovered: after.discovered.filter(d => !before.discovered.some(x => x.ref === d.ref)).map(d => d.ref),
      status: after.status !== before.status ? after.status : null,
    };
  }

  // A cabin that sailed on is not a room somebody left.
  const shore=s=>(s.personalPlaces||[]).map(({placeId,siteId,...p})=>p);
  // Derive arrivals from the resolved movement, not from the narrator's prose.
  function arrivalFact(before,after,selected){
    if(!selected||privateScene(after))return null;
    const moved=!sameSpot(before,after.location);
    const entered=Boolean(publicKeeper(after)&&publicKeeper(before)?.id!==publicKeeper(after).id);
    const story=Boolean(selected.storyTrip&&storyHere(after)&&storyHere(before)?.turn!==storyHere(after).turn);
    if(!(moved||entered||story))return null;
    const place=world.entry(after.location.placeId),site=after.location.siteId?world.siteOf(after.location.placeId,after.location.siteId):null;
    const label=lang=>[interiorName(after),site?.name||site?.label,place?.title].filter(Boolean).map(x=>textOf(x,lang)).filter(Boolean).filter((x,i,a)=>a.indexOf(x)===i).join(' · ');
    return {en:label('en'),es:label('es')};
  }

  // The ledger records actual committed changes, never a narrator's intent, summary or proposals.
  // It is historical evidence, not a grant of NPC knowledge or a replacement for current state.
  function confirmedOutcome(before,after,selected,check,turn,restoring){
    const d=summarizeDelta(before,after);
    const arrived=restoring?null:arrivalFact(before,after,selected);
    const important=restoring||arrived||check||d.bits!==0||d.items.length||d.location||Object.hasOwn(d,'interior')||d.health!==0||d.conditions.added.length||d.conditions.removed.length||
      d.quests.length||d.examined?.length||d.appraised?.length||d.appraisalDocuments?.length||d.director.length||d.met.length||d.party!==null||d.status||Object.hasOwn(d,'lodging')||Object.hasOwn(d,'personalPlace')||Object.hasOwn(d,'outfit')||['work','part','dismiss','approach','rest','recruit','sequence','consume','equip','stow','use','sell','give'].includes(selected?.kind);
    if(!important)return null;
    const sign=n=>n>0?'+'+n:String(n);
    const describe=lang=>{
      const es=lang==='es', parts=[];
      if(restoring)return es?'Regreso al punto de control del turno '+before.checkpoint.turn+'. Los sucesos de la rama descartada ya no cuentan.':'Returned to checkpoint turn '+before.checkpoint.turn+'. Discarded-branch outcomes no longer count.';
      if(selected)parts.push((es?'Acción resuelta: ':'Resolved action: ')+textOf(selected.label,lang).slice(0,120));
      if(check)parts.push((es?'Prueba: ':'Check: ')+check.skill+' · '+(check.success?(es?'éxito':'success'):(es?'fallo':'failure')));
      if(d.bits||selected?.kind==='work')parts.push((es?'Cambio real de dinero: ':'Actual coin change: ')+sign(d.bits)+(es?' Olas':' Bits'));
      if(Object.hasOwn(d,'lodging')){
        if(!d.lodging)parts.push(es?'La habitación dejó de estar disponible.':'Rental ended.');
        else if(selected?.kind==='deal')parts.push((es?'Pagado y vigente: ':'Paid and in force: ')+daysText(nightsLeft(after.lodging,after.time.elapsedMinutes),'lodging',lang));
        else if(selected?.mealUse)parts.push(es?'Comida incluida en el alojamiento, sin cargo.':'Meal included with the room, no charge.');
        else if(selected?.id==='lodging:rent')parts.push(es?'Habitación alquilada y pagada.':'Room rented and paid.');
        else parts.push(es?(d.lodging.inside?'Dentro de la habitación alquilada.':'Fuera de la habitación alquilada.'):(d.lodging.inside?'Inside the rented room.':'Outside the rented room.'));
      }
      if(Object.hasOwn(d,'personalPlace')&&selected?.personalPlaceVerb!=='invite')parts.push(d.personalPlace?(es?'Dentro de ':'Inside ')+d.personalPlace:(es?'Fuera del lugar personal.':'Outside the personal location.'));
      if(d.quests.length)parts.push(...d.quests.slice(0,3).map(q=>(es?'Misión: ':'Quest: ')+textOf(q.title,lang)+' · '+q.status+'/'+q.stage+(q.rewarded?(es?' · recompensada':' · rewarded'):'')));
      for(const e of d.director)parts.push((es?'Oportunidad: ':'Opportunity: ')+textOf(e.title,lang)+' · '+(es?({open:'disponible',resolved:'resuelta',expired:'vencida'})[e.status]:e.status));
      if(d.appraised?.length)parts.push(...d.appraised.map(i=>(es?'Tasación provisional: ':'Provisional appraisal: ')+textOf(i.name,lang)+' · '+appraisalMoney(i.appraisal.valueBits,lang)));
      if(d.appraisalDocuments?.length)parts.push(...d.appraisalDocuments.map(i=>(es?'Papel de tasación recibido: ':'Written appraisal received: ')+textOf(i.name,lang)));
      if(d.examined?.length&&!d.appraised?.length)parts.push((es?'Examinado, valor sin confirmar: ':'Examined, value unconfirmed: ')+d.examined.map(i=>textOf(i.name,lang)).join(', '));
      if(d.items.length)parts.push((es?'Objetos: ':'Items: ')+d.items.slice(0,5).map(it=>sign(it.qty)+' '+textOf(it.name,lang)).join(', '));
      if(d.outfit)parts.push((es?'Ropa puesta: ':'Worn outfit: ')+textOf(d.outfit,lang));
      if(selected?.routinePlan||selected?.checkoutSteps)parts.push((es?'Pasos: ':'Steps: ')+(selected.routinePlan?.steps||selected.checkoutSteps).map(s=>textOf(s.label,lang).slice(0,60)+(s.bits?' ('+sign(s.bits)+')':'')).join(' → '));
      if(d.met.length)parts.push((es?'Conociste a: ':'Met: ')+d.met.slice(0,4).map(n=>textOf(n.name,lang)).join(', '));
      if(Object.hasOwn(d,'interior'))parts.push(d.interior?(es?'Dentro de: ':'Inside: ')+textOf(d.interior,lang):(es?'Fuera del local, en la calle.':'Outside the premises, in the street.'));
      if(arrived)parts.push((es?'Llegada: ':'Arrival: ')+textOf(arrived,lang));
      else if(d.location){const place=world.entry(d.location.placeId),site=d.location.siteId?world.siteOf(d.location.placeId,d.location.siteId):null;parts.push((es?'Llegada: ':'Arrival: ')+textOf(place?.title,lang)+(site?' / '+textOf(site.name||site.label,lang):''));}
      if(d.party!==null)parts.push((es?'Compañía: ':'Party: ')+(d.party.map(id=>textOf(after.npcs[id]?.name,lang)).join(', ')||(es?'ninguna':'none')));
      if(d.health)parts.push((es?'Salud: ':'Health: ')+sign(d.health));
      if(d.conditions.added.length||d.conditions.removed.length)parts.push((es?'Estados: ':'Conditions: ')+[...d.conditions.added.map(x=>'+'+x),...d.conditions.removed.map(x=>'-'+x)].join(', '));
      if(d.status)parts.push((es?'Estado: ':'Status: ')+d.status);
      if(selected?.kind==='work')parts.push((es?'Duración: ':'Duration: ')+d.minutes+' min');
      return parts.join('; ').slice(0,LIMITS.outcomeText);
    };
    return {turn,placeId:after.location.placeId,siteId:after.location.siteId??null,text:{en:describe('en'),es:describe('es')}};
  }

  // Shared state transition for one authoritative action, used by both normal turns and routine plans.
  function applyResolvedStep(before,next,selected,effects,minutes,turn,scenario,notes,{restoring=false,oocOnly=false,direction=false}={}){
    const priorOutfit=outfitState(next);
    applyEffects(next, effects, turn, scenario, notes);
    if(selected?.groupPayments){for(const p of selected.groupPayments)payDebts(next,p.npc,p.bits);}
    else if(selected?.kind==='pay')payDebts(next,selected.npc,-effects.filter(e=>e.type==='bits').reduce((n,e)=>n+e.delta,0));
    if(!restoring&&!oocOnly&&!direction){
      const priorQuote=next.history.purchaseOffer;
      if(selected?.sellQuote)next.history.sellOffer={turn,...selected.sellQuote};else delete next.history.sellOffer;
      delete next.history.purchaseOffer;
      // While browsing in the same shop, retain the offer but require explicit
      // acceptance after an intervening conversation: a casual "yes" cannot pay.
      if(priorQuote&&activeShop(before)&&activeShop(next)&&!selected?.shopVerb&&(!selected?.marketResult||selected?.keepQuote)&&(!selected||['talk','look','social'].includes(selected.kind))&&priorQuote.turn===before.history.turns){
        next.history.purchaseOffer={...priorQuote,turn,explicitOnly:true};
      }
      if(selected?.broker)applyBrokerStep(next,selected.broker,turn);
      if(selected?.quote)next.history.purchaseOffer={turn,placeId:next.location.placeId,siteId:next.location.siteId,items:selected.quote,...(selected.quoteFor?.ids.length?{for:selected.quoteFor}:{}),...(selected.quoteTip?{tip:selected.quoteTip}:{})};
      if(selected?.wearItem)next.outfit={worn:selected.wearItem,wet:priorOutfit.wet.filter(id=>id!==selected.wearItem)};
      else if(priorOutfit.worn)next.outfit={worn:priorOutfit.worn,wet:priorOutfit.wet.filter(id=>id!==priorOutfit.worn||next.health.conditions.includes('soaked'))};
    }
    if(restoring){delete next.history.sellOffer;delete next.history.deal;delete next.history.settled;delete next.history.purchaseOffer;delete next.history.krystaBrokerQuote;clearPublicInterior(next);}
    if (!restoring && !oocOnly) applyEffects(next, [{ type: 'time', minutes }], turn, scenario, notes);
    if(!restoring)reconcilePurseCoins(before,next);

    // No room state can be created or moved by arbitrary narrator proposals.
    if(!restoring&&!oocOnly){
      expireRoom(next);
      const home=(next.personalPlaces||[]).find(p=>p.id===selected?.personalPlaceId);
      const moved=JSON.stringify(before.location)!==JSON.stringify(next.location);
      for(const p of next.personalPlaces||[]){
        if(moved||selected?.storyTrip||selected?.personalPlaceVerb==='enter'||selected?.id==='lodging:rent'||selected?.id.startsWith('lodging:return')){p.inside=false;p.guestId=null;p.invitedId=null;}
      }
      if(home&&selected.personalPlaceVerb==='enter'){
        if(next.lodging)next.lodging.invitedId=null;
        home.inside=true;home.guestId=selected.npc||null;home.invitedId=null;
        if(home.guestId)placeNpc(next,home.guestId,home.placeId,home.siteId);
        // Whoever lives there is in, unless they already travel with the player or are gone.
        if(home.hostId&&home.hostId!==home.guestId){
          const h=next.npcs[home.hostId],c=(next.personalContacts||[]).find(c=>c.id===home.hostId);
          next.history.sceneApart=(next.history.sceneApart||[]).filter(id=>id!==home.hostId);
          if(h?.status==='present')placeNpc(next,h.id,home.placeId,home.siteId);else if(!h&&c&&c.placeId===home.placeId){try{restoreContactHere(next,world,c.id);}catch{ /* they are out */ }}
        }
      }else if(home&&selected.personalPlaceVerb==='leave'){home.inside=false;home.guestId=null;home.invitedId=null;}
      const plan=selected?.outcome?.deal;
      if(selected?.billPaid&&selected.available){if(selected.billPaid.kind==='goods')keepGoods(next,selected.billPaid,turn,LIMITS);delete next.history.bill;}
      if(plan?.bill)next.history.bill=plan.bill;
      if(selected?.roomReceipt){const x=selected.roomReceipt,m=next.npcs[x.npc]?.memory.find(m=>m.turn===x.turn&&m.text===x.text);if(m)m.text=x.text.slice(0,-1)+', for the room.';}
      if(plan?.store)next.history.deal=plan.store;
      if(plan?.clear)delete next.history.deal;
      if(plan?.basket)next.history.purchaseOffer={...plan.basket,turn};
      if(plan?.settle){settleDeal(next,plan.settle,{turn,total:plan.total});if(plan.back)next.history.settled.back=plan.back;}
      const open=next.history.deal;
      if(open&&(!sameSpot(next,open)||turn-open.turn>=DEAL_TURNS||privateScene(next)||selected?.shopVerb||open.npc&&!npcsHere(next).some(n=>n.id===open.npc)))delete next.history.deal;
      if(next.history.settled&&turn-next.history.settled.turn>=SETTLED_TURNS)delete next.history.settled;
      if(next.services){next.services=activeServices(next);if(!next.services.length)delete next.services;}
      if(selected?.mealUse&&next.lodging?.meals?.[selected.mealUse]>0){
        const day=clockOf(next).dayOfStory,lodge=next.lodging;
        lodge.meals[selected.mealUse]--;lodge.mealDay={day,taken:[...(lodge.mealDay?.day===day?lodge.mealDay.taken:[]),selected.mealUse]};
      }
      if(selected?.id==='lodging:rent')next.lodging={placeId:next.location.placeId,siteId:next.location.siteId,paidBits:selected.roomReceipt?.bits??selected.price,startAt:next.time.elapsedMinutes,expiresAt:next.time.elapsedMinutes+1440,inside:true,guestId:selected.alone?null:roommate(before)?.id||null,invitedId:null,...(activeInn(before)?{innId:activeInn(before).id}:{})};
      if(selected?.id==='lodging:rent'&&next.lodging.guestId)placeNpc(next,next.lodging.guestId,next.location.placeId,next.location.siteId);
      const r=activeRoom(next);
      if(r&&selected?.id==='lodging:leave'){r.inside=false;r.guestId=null;delete r.secondGuestId;r.invitedId=null;const keeper=!selected.toStreet&&r.innId&&next.npcs[r.innId];if(keeper?.shopKind==='inn'&&keeper.placeId===next.location.placeId&&(keeper.siteId??null)===(next.location.siteId??null)){keeper.status='present';next.history.publicInn=keeper.id;}}
      else if(r&&selected?.id.startsWith('lodging:return')){
        r.inside=true;r.guestId=selected.npc||null;r.invitedId=null;delete r.secondGuestId;
        if(r.guestId)placeNpc(next,r.guestId,r.placeId,r.siteId);
        if(selected.secondGuest){r.secondGuestId=selected.secondGuest;placeNpc(next,r.secondGuestId,r.placeId,r.siteId);}
      }else if(r&&(moved||selected?.storyTrip)){r.inside=false;r.guestId=null;delete r.secondGuestId;r.invitedId=null;}
      if(moved||selected?.storyTrip||privateScene(next)||selected?.shopVerb||selected?.kind==='work'||selected?.broker||selected?.id==='look:meal'||selected?.id==='look:krysta-appraiser'){clearPublicInterior(next);if(publicKeeper(before))delete next.history.purchaseOffer;}
    }
  }

  // Routine text is split only at explicit action boundaries. Conjunctions inside product
  // names/baskets stay intact; quoted dialogue and OOC never become mechanical steps.
  const routineVerb='(?:buy|purchase|compro|comprar|me llevo|rent|book|reserve|alquilo|alquilar|reservo|reservar|separo|separar|go|walk|head|return|leave|exit|voy|ir a|regreso|regresar|vuelvo|volver|salgo|salir|bajo|change|put on|put (?:it|them) on|wear|me lo pongo|me la pongo|me los pongo|me las pongo|me cambio|me pongo|me visto|cambiarme|irme a cambiar|eat|drink|consume|como|comer|bebo|beber|me como|me bebo|me (?:lo|la) (?:como|bebo)|sleep|rest|duermo|dormir|descanso|descansar|work|unload|trabajo|trabajar|descargo|descargar|talk|speak|ask|hablo|hablar|pregunto|preguntar|wait|esper[oa]|esperar|look|observo|observar|part ways|me despido|me separo|try|intento|ataco|attack|sneak|persuade|persuado)';
  const stepLead='(?:(?:i(?: want to| would like to| will| am going to)?|i\\x27ll|yo|quiero(?: ir a)?|quisiera|voy a)\\s+)?';
  const routineBoundary=new RegExp('(?:\\s+(?:and(?: then)?|then|y(?: luego)?|e|he|luego|despues|a continuacion)\\s+|,\\s*)(?='+stepLead+routineVerb+'\\b)','gu');
  const routineNorm=text=>folded(text).replace(/^(?:(?:i(?: want to| would like to| will| am going to)?|i'll|yo|quiero(?: ir a)?|quisiera)\s+)/u,'').replace(/^voy a\s+(?=(?:comprar|alquilar|reservar|separar|cambiarme|comer|beber|dormir|descansar|trabajar|hablar|preguntar|esperar)\b)/u,'').trim();
  function routineFamily(text){
    const t=routineNorm(text);
    if(/^(?:buy|purchase|compro|comprar|me llevo)\b/u.test(t))return 'buy';
    if(/^(?:rent|book|reserve|alquilo|alquilar|reservo|reservar|separo|separar)\b/u.test(t))return 'room';
    if(/^(?:return to|go back to|head back to|go to|walk to|head to|voy (?:a|al)|ir a|ve (?:a|al)|camino (?:a|al|hasta)|regreso (?:a|al)|regresar a|vuelvo (?:a|al)|volver a)\b/u.test(t))return 'move';
    if(/^(?:leave|exit|salgo|salir|bajo|go downstairs|walk downstairs|head downstairs)\b/u.test(t))return 'leave';
    if(/^(?:change|put on|put (?:it|them) on|wear|me (?:lo|la|los|las) pongo|me cambio|me voy a cambiar|voy a cambiarme|me pongo|me visto|cambiarme|irme a cambiar|ir a cambiar)\b/u.test(t))return 'change';
    if(/^(?:eat|drink|consume|como|comer|bebo|beber|me como|me bebo|me (?:lo|la) (?:como|bebo)|we eat|we drink|we share|comemos|bebemos|compartimos|nos (?:comemos|bebemos)|(?:nos )?(?:las|los|la|lo) (?:comemos|bebemos))\b/u.test(t))return 'consume';
    if(/^(?:sleep|rest|duermo|dormir|descanso|descansar)\b/u.test(t))return 'rest';
    if(/^(?:work|unload|trabajo|trabajar|descargo|descargar)\b/u.test(t))return 'work';
    if(/^(?:talk (?:to|with)|speak (?:to|with)|chat with|ask|hablo con|hablar con|converso con|charlo con|pregunto a|preguntar a)\b/u.test(t))return 'talk';
    if(/^(?:wait|espero|espera|esperar)\b/u.test(t))return 'wait';
    if(/^(?:look (?:around|about)|observo|observar|miro (?:a mi )?alrededor|echo un vistazo)\b/u.test(t))return 'look';
    if(/^(?:part ways|me despido|me separo)\b/u.test(t))return 'part';
    return null;
  }
  function routineClauses(text){
    const clauses=folded(text).replace(/"[^"]*"|“[^”]*”|«[^»]*»/gu,' ; ')
      .replace(/\s+(?:and then|then|and|y luego|luego|y despues|y)\s+(?=(?:another hour|one more hour|an extra hour|another two hours|two more hours|otra hora|una hora mas|otras dos horas|dos horas mas)\b)/gu,' ; ')
      .replace(routineBoundary,' ; ').split(/[*;.\n]+|,\s*(?=(?:then|luego|despues)\b)/u)
      .map(x=>x.trim().replace(/[,:]+$/u,'').trim().replace(/^(?:then|luego|despues|a continuacion)\s+/u,'')).filter(Boolean);
    // A confirmed further shift ("then another hour", "y luego otras dos horas") is a work step of its
    // own, never silently dropped after the first one.
    for(let i=0;i<clauses.length;i++){
      const more=clauses[i].match(/^(?:(?:i )?(?:work|will work) |(?:trabajo|trabajar) )?(?:for |durante |por )?(another hour|one more hour|an extra hour|another two hours|two more hours|otra hora|una hora mas|otras dos horas|dos horas mas)$/u);
      if(more&&(i>0&&routineFamily(clauses[i-1])==='work'||/^(?:(?:i )?(?:work|will work)|trabajo|trabajar)\b/u.test(clauses[i])))clauses[i]=/two|dos/.test(more[1])?'work for two hours':'work for an hour';
    }
    return clauses;
  }
  const routineFlavor=t=>/^(?:i (?:smile|laugh|nod|sigh|blush|grin)|(?:me )?(?:rio|sonrio|asiento|suspiro|sonrojo)|(?:i )?try not to (?:take too long|be long)|(?:trato de|intento) no (?:demorar|tardar)|no quiero tardar)\b/u.test(t)||isStaging(t);
  const unsafeRoutine=t=>/[?¿]/u.test(t)||informationIntent(t)||/\b(?:don't|do not|if i|if we|unless|maybe|perhaps|could|would|no me|no voy|sin comprar|sin cambiar|si me|si puedo|quizas|tal vez|podria)\b/u.test(t);
  const normTarget=t=>productName(t).replace(/^(?:my |mi |mis |al |a los |a las |del |de la )/u,'').trim();
  function exactSite(state,noun,offered){
    const requested=normTarget(noun);
    const matches=(world.place(state.location.placeId)?.sites||[]).filter(s=>[s.id.replace(/-/g,' '),s.name?.en,s.name?.es,s.label?.en,s.label?.es].filter(Boolean).some(n=>normTarget(n)===requested));
    return matches.length===1?offered.find(a=>a.id==='move:'+matches[0].id&&a.available):null;
  }
  function consumeRequest(state,offered,clause,lastBought=[]){
    const t=routineNorm(clause).replace(/^me (lo|la) (como|bebo)$/u,'me $2 $1').replace(/^(?:nos )?(las|los|la|lo) (comemos|bebemos)$/u,'$2 $1'),m=t.match(/^(eat|drink|consume|como|comer|bebo|beber|me como|me bebo|we eat|we drink|we share|comemos|bebemos|compartimos|nos comemos|nos bebemos)\s+(.+)$/u);
    if(!m||unsafeRoutine(clause))return null;
    const mode=/^(?:drink|bebo|beber|me bebo|we drink|bebemos|nos bebemos)$/.test(m[1])?'drink':['consume','we share','compartimos'].includes(m[1])?null:'eat';
    // "We eat both meals" / "comemos las dos comidas": everyone at the table eats; the units come off once.
    const shared=/^(?:we |comemos|bebemos|compartimos|nos )/u.test(m[1]);
    let countWord=m[2].match(/^(?:both(?: of)?|the two|two|ambas|ambos|las dos|los dos|dos)\s+/u);
    const rest=countWord?m[2].slice(countWord[0].length):m[2];
    const noun=normTarget(rest).split(/\s+/u).map(w=>w.length>3?w.replace(/(?<=[^s])es$|(?<=[^s])s$/u,''):w).join(' '),items=state.inventory.filter(it=>consumable(it)&&(!mode||consumable(it)===mode));
    const aliases=it=>{
      const n=it.name.en,base=[normTarget(it.name.en),normTarget(it.name.es)];
      if(/^(?:a loaf of bread)/i.test(n))base.push('bread','pan','hogaza de pan');
      if(/^(?:travel rations|ship's rations)/i.test(n))base.push('travel ration','ship ration','ration','rations','raciones','racion','racion de viaje','raciones de viaje');
      if(/^a common-table meal/i.test(n))base.push('meal','comida','common-table meal','common table meal','comida de mesa comun','plate','plato');
      if(/^cup of southhaven coffee/i.test(n))base.push('coffee','cafe');
      if(/^mug of small ale/i.test(n))base.push('ale','small ale','cerveza','cerveza floja');
      return base;
    };
    const matches=/^(?:it|that|them|lo|la|eso|los|las)$/u.test(noun)?items.filter(it=>lastBought.includes(itemKey(it))):items.filter(it=>aliases(it).includes(noun));
    const offer=matches.length===1?offered.find(a=>a.available&&a.id==='consume:'+itemKey(matches[0])):null;
    if(!offer)return null;
    const held=matches[0].qty||1,qty=Math.min(held,countWord||(shared&&/(?:s|them|los|las)$/u.test(m[2].trim()))?2:1);
    if(qty===1)return offer;
    const name=matches[0].name;
    return {...offer,id:offer.id,consumeQty:qty,outcome:{text:{en:'Two units of '+name.en+' are eaten at the table.',es:'Se consumen dos unidades de '+name.es+' en la mesa.'},effects:[{type:'item_remove',item:itemKey(matches[0]),qty}]}};
  }
  function resolveRoutineStep(state,offered,clause,lastBought=[]){
    const t=routineNorm(clause),family=routineFamily(clause),get=id=>offered.find(a=>a.id===id&&a.available)||null;
    if(!family||unsafeRoutine(clause))return null;
    if(family==='buy'){const meal=resolveCompanionMeal(state,offered,clause);return meal?meal.offer:marketRequest(state,offered,clause);}
    if(family==='consume')return consumeRequest(state,offered,clause,lastBought);
    if(family==='change'){
      if(/^(?:put (?:it|them) on|change into (?:it|them)|wear (?:it|them)|me lo pongo|me la pongo|me los pongo|me las pongo)$/u.test(t)){
        const bought=state.inventory.filter(i=>fullOutfit(i)&&lastBought.includes(itemKey(i)));
        return bought.length===1?get('change:'+itemKey(bought[0])):null;
      }
      return typedOutfitSequence(state,offered,clause)||marketRequest(state,offered,clause);
    }
    if(family==='room'){
      if(!/^(?:rent|book|reserve|alquilo|alquilar|reservo|reservar|separo|separar)\s+(?:a |un |una )?(?:private room|room|cuarto(?: privado)?|habitacion(?: privada)?)(?: (?:at|in|en) (?:the |an |a |la |una )?(?:inn|posada))?$/u.test(t))return null;
      return get('lodging:rent')||get('lodging:return');
    }
    if(family==='move'){
      const match=t.match(/^(?:return to|go back to|head back to|go to|walk to|head to|voy (?:a|al)|ir a|ve (?:a|al)|camino (?:a|al|hasta)|regreso (?:a|al)|regresar a|vuelvo (?:a|al)|volver a)\s+(.+)$/u);
      if(!match)return null;
      if(/^(?:my (?:rented )?room|mi (?:cuarto|habitacion)(?: alquilad[oa])?)$/u.test(match[1]))return get('lodging:return');
      return exactSite(state,match[1],offered);
    }
    if(family==='leave'){
      const outfit=typedOutfitSequence(state,offered,clause);
      if(outfit?.id==='lodging:leave')return outfit;
      return /^(?:leave (?:my|the) room|exit (?:my|the) room|go downstairs|walk downstairs|head downstairs|bajo|salgo de (?:mi|el) cuarto|salir de (?:mi|el) cuarto|salgo de (?:mi|la) habitacion|salir de (?:mi|la) habitacion)$/u.test(t)?get('lodging:leave'):null;
    }
    if(family==='rest'){
      if(!/^(?:sleep|rest|duermo|dormir|descanso|descansar)(?: (?:for the night|overnight|for 8 hours|8 horas|por la noche|en mi cuarto|in my room|at the inn|en la posada))?$/u.test(t))return null;
      return get('lodging:rest')||(/\b(?:at the inn|en la posada)\b/u.test(t)?get('rest:inn'):null);
    }
    if(family==='work'){
      const hours=t.match(/^(?:work|unload cargo|trabajo|trabajar|descargo mercancia|descargar mercancia)\s+(?:(?:for|durante|por) )?(an hour|one hour|1 hour|two hours|2 hours|four hours|4 hours|una hora|1 hora|dos horas|2 horas|cuatro horas|4 horas|half a day|a half.day|media jornada)$/u);
      if(!hours)return null;
      return /two|2|dos/.test(hours[1])?get('work:two-hours'):/four|4|cuatro|half|media/.test(hours[1])?get('work:half-day'):get('work:hour');
    }
    if(family==='talk'){
      const m=t.match(/^(?:talk (?:to|with)|speak (?:to|with)|chat with|ask|hablo con|hablar con|converso con|charlo con|pregunto a|preguntar a)\s+(.+?)(?:\s+(?:about|for|por|sobre|acerca de)\s+.+)?$/u);
      if(!m)return null;
      const wanted=normTarget(m[1]),people=npcsHere(state);
      const matches=people.filter(n=>[(!n.saveLocal||n.met)?n.name.en:null,(!n.saveLocal||n.met)?n.name.es:null,(!n.saveLocal||n.met)?n.name.en.split(' ')[0]:null,(!n.saveLocal||n.met)?n.name.es.split(' ')[0]:null,n.role.en,n.role.es].filter(Boolean).some(v=>normTarget(v)===wanted));
      if(matches.length!==1)return null;
      return get('talk:'+matches[0].id)||get('meet:'+matches[0].id);
    }
    if(family==='wait')return /^(?:wait(?: a while| an hour| for an hour| 1 hour)?|espero(?: un rato| una hora| 1 hora)?|espera un rato|esperar una hora)$/u.test(t)?get('wait'):null;
    if(family==='look')return /^(?:look (?:around|about)(?: (?:the|this) [\p{L}' ]{1,30})?|observo el lugar|observar el lugar|observo a mi alrededor|observar a mi alrededor|observo (?:el|la|los|las) [\p{L} ]{1,30}|miro (?:a mi )?alrededor|echo un vistazo(?: alrededor)?)$/u.test(t)&&!/\b(?:for|por|buscando|searching)\b/u.test(t)?get('look'):null;
    if(family==='part'){
      const id=separationTarget(clause,npcsHere(state).filter(n=>n.met),state.history.focus,state.language);
      return id?get('part:'+id):null;
    }
    return null;
  }
  // One plain everyday step (walk to a district of this town, talk to someone here by name, wait, look
  // around, leave the room) needs no interpretation call: the engine already knows which offer it is.
  // "We go to the Old Quarter", "Dante y yo vamos al Barrio Viejo": the player and their own party only.
  // Spoken for the party, the step is the same as the player's; nobody outside the party is implied.
  function companionVoice(state,text){
    const party=(state.party?.companions||[]).map(id=>state.npcs[id]).filter(Boolean);
    if(!party.length)return text;
    const names=party.flatMap(n=>[...new Set([n.name.en,n.name.es].map(folded).flatMap(f=>[f,f.split(/\s+/u)[0]]))]).filter(f=>f.length>=3).sort((a,b)=>b.length-a.length);
    let t=folded(text).replace(/[.!]+$/u,'').trim(),changed=false;
    const lead=t.match(/^(?:we |let'?s |nosotros |nosotras )/u);if(lead){t=t.slice(lead[0].length);changed=true;}
    for(const n of names)for(const l of [n+' and i ',n+' y yo ','i and '+n+' ','yo y '+n+' '])if(t.startsWith(l)){t=t.slice(l.length);changed=true;}
    for(const n of names)for(const tail of [' with '+n,' con '+n])if(t.endsWith(tail)){t=t.slice(0,-tail.length);changed=true;}
    if(/\s(?:together|juntos|juntas)$/u.test(t)){t=t.replace(/\s(?:together|juntos|juntas)$/u,'');changed=true;}
    const plural={'vamos':'voy','nos vamos':'me voy','caminamos':'camino','regresamos':'regreso','volvemos':'vuelvo','salimos':'salgo','esperamos':'espero','miramos':'miro','nos dirigimos':'voy'};
    const verb=t.match(/^(nos vamos|nos dirigimos|vamos|caminamos|regresamos|volvemos|salimos|esperamos|miramos)\b/u);
    if(verb){t=plural[verb[1]]+t.slice(verb[1].length);changed=true;}
    return changed?t:text;
  }
  function singleRoutine(state,offered,text){
    text=companionVoice(state,text);
    const clauses=routineClauses(text).filter(c=>!routineFlavor(c));
    if(clauses.length!==1||/["“”«»]/u.test(text)||notAnAct(text))return null;
    const family=routineFamily(clauses[0]);
    if(!['move','talk','wait','look','leave'].includes(family))return null;
    // A topic ("ask Oswin about…") or a story beat with that person is the interpreter's call.
    if(family==='talk'&&/\b(?:about|for|whether|if|what|why|how|where|sobre|acerca|por|si|que|como|donde)\b/u.test(routineNorm(clauses[0]).replace(/^\S+\s+\S+/u,'')))return null;
    const step=resolveRoutineStep(state,offered,clauses[0]);
    if(step?.npc&&offered.some(a=>a.available&&a.npc===step.npc&&/^beat:/.test(a.id)))return null;
    return step&&step.available!==false&&!step.check&&['move','talk','wait','look','lodging'].includes(step.kind)?step:null;
  }
  // What the last replies and small purchases have put in front of the player.
  const servedLately=state=>[...lately(state),...(state.history.replies||[]).slice(-4),...state.inventory.filter(i=>i.localId&&/^Bought for /u.test(i.details?.acquisition||'')).map(i=>textOf(i.name,state.language))];
  function routinePlan(state,text,turn,scenario,checkoutClauses=null){
    const clauses=checkoutClauses||routineClauses(text),buys=clauses.some(c=>routineFamily(c)==='buy'),told=clauses.filter(c=>!routineFlavor(c)&&!resolveRejoined(c,npcsHere(state))
      // Eating what the scene has served is telling, not a step to settle, unless it is bought in this same line.
      &&!(!buys&&!checkoutClauses&&routineFamily(c)==='consume'&&!consumeRequest(state,affordances(state),c)&&atTheTable(c,servedLately(state))));
    // A goodbye to somebody who travels with the player, in the middle of other acts, is manners: it does not
    // end their work. (Said on its own, or on the way out, it keeps its usual meaning.)
    const leaving=told.some(c=>['move','leave'].includes(routineFamily(c)));
    const meaningful=told.filter(c=>{
      if(leaving||routineFamily(c)!=='part'||told.length<2)return true;
      const id=separationTarget(c,npcsHere(state).filter(n=>n.met),state.history.focus,state.language);
      return !id||!state.party.companions.includes(id);
    });
    const count=meaningful.filter((c,i)=>checkoutClauses&&i===0||routineFamily(c)).length;
    // Only a plan that spends, takes, sleeps or works needs every step settled or none. Goodbyes, crossing the
    // room and turning to someone are roleplay: when a step is not a known offer the scene is simply told.
    const binding=Boolean(checkoutClauses)||meaningful.some(c=>['buy','room','consume','change','rest','work'].includes(routineFamily(c)));
    const refuse=reason=>({id:'look:sequence',kind:'look',minutes:2,label:{en:'Think the plan over',es:'Repasa el plan'},marketResult:'unresolved',outcome:{text:{
      en:'You stop before you begin. '+reason.en+' You have not paid for anything or done any of it yet.',
      es:'Te detienes antes de empezar. '+reason.es+' Todavía no has pagado ni hecho nada de eso.'
    },effects:[]}});
    const fail=(at,reason)=>binding||reason.risky?refuse(reason):null;
    if(count<2){if(count===1&&meaningful.some(c=>/^(?:try|intento|ataco|attack|sneak|persuade|persuado)\b/u.test(routineNorm(c))&&!routineFlavor(c)))return fail(2,{risky:true,en:'Something that risky deserves your full attention, on its own.',es:'Algo tan arriesgado merece toda tu atención, por separado.'});return null;}
    if(meaningful.length>4)return fail(5,{en:'That is a great deal to do at once; better a few things at a time.',es:'Es demasiado para hacerlo de una vez; mejor unas pocas cosas cada vez.'});
    // Do not treat a question, hypothetical or unrecognized clause as permission to transact.
    const draft=structuredClone(state),steps=[],notes=[];let lastBought=[],finalNpc=null,checkpointReason=null,wear=false;
    for(let i=0;i<meaningful.length;i++){
      const clause=meaningful[i],family=checkoutClauses&&i===0?'checkout':routineFamily(clause),offered=affordances(draft);
      const chosen=family==='checkout'?shopPaymentRequest(draft,offered,clause):checkoutClauses&&family==='leave'&&/^(?:leave|exit) (?:the |this )?(?:clothing )?(?:shop|store)$|^(?:salgo|salir) de (?:la |esta )?(?:tienda(?: de ropa)?|sastreria)$/u.test(routineNorm(clause))?offered.find(a=>a.id==='shop:leave'&&a.available):resolveRoutineStep(draft,offered,clause,lastBought);
      // Buying something to wear at once: the price comes first, and the rest waits for the yes.
      if(i===0&&family==='buy'&&chosen?.marketResult==='quote'&&chosen.quote)return chosen;
      if(!family||!chosen||chosen.marketResult==='unresolved'||chosen.marketResult==='quote'||chosen.available===false)
        return fail(i+1,{en:'Part of what you have in mind is unclear, or cannot be done here.',es:'Una parte de lo que tienes en mente no está clara o no se puede hacer aquí.'});
      const final=i===meaningful.length-1;
      if(chosen.check||!chosen.outcome||!['buy','consume','change','lodging','move','work','rest','wait','look','talk','part'].includes(chosen.kind)||chosen.npc&&!chosen.mealFor&&!['talk','part'].includes(chosen.kind)||['rest','talk','look'].includes(chosen.kind)&&!final&&chosen.shopVerb!=='leave')
        return fail(i+1,{en:'Part of it needs time of its own, or has to come last.',es:'Una parte necesita su propio momento, o tiene que ir al final.'});
      if(chosen.kind==='work'&&chosen.check)return fail(i+1,{en:'Part of it could go wrong and needs time of its own.',es:'Una parte puede salir mal y necesita su propio momento.'});
      const effects=chosen.outcome.effects||[];
      if(effects.some(x=>!TRUSTED_EFFECTS.has(x.type)||!checkEffect(draft,x,scenario)))return fail(i+1,{en:'Part of it is not possible as things stand.',es:'Una parte no es posible tal como están las cosas.'});
      const before=structuredClone(draft);
      applyResolvedStep(before,draft,chosen,effects,chosen.minutes||0,turn,scenario,notes);
      if(JSON.stringify(before.location)!==JSON.stringify(draft.location)||privateScene(before)!==privateScene(draft)||publicKeeper(before)?.id!==publicKeeper(draft)?.id){
        finalNpc=null;draft.history.sceneApart=[];draft.history.focus=null;draft.history.lastExchange=null;
      }
      if(chosen.kind==='part'){
        if(personalCompanion(draft,draft.npcs[chosen.npc]))draft.npcs[chosen.npc].companionSeparated=true;
        draft.history.sceneApart=[...new Set([...(draft.history.sceneApart||[]),chosen.npc])];
        draft.history.focus=null;draft.history.lastExchange=null;
        clearPrivateGuest(draft,chosen.npc);
      }
      preserveRoutineEncounter(before,draft,chosen);
      syncLiving(world,draft,clockOf(draft));
      if(chosen.kind==='talk'){
        if(!npcsHere(draft).some(n=>n.id===chosen.npc&&(n.met||n.status==='companion')))return fail(i+1,{en:'The person you want to speak to is not here.',es:'La persona con quien quieres hablar no está aquí.'});
        draft.history.focus=chosen.npc;finalNpc=chosen.npc;
      }
      if(chosen.kind==='rest'&&chosen.fullRest!==false)checkpointReason='rest';
      if(chosen.wearItem)wear=true;
      if(chosen.kind==='buy'){lastBought=effects.filter(x=>x.type==='item_add').map(x=>x.item);if(checkoutClauses)finalNpc=activeShop(draft)?.id||null;}
      const delta=summarizeDelta(before,draft);
      const label=chosen.label;
      const fact=chosen.outcome.text||{en:chosen.kind==='move'?'You arrive at '+textOf(world.siteOf(draft.location.placeId,draft.location.siteId)?.name||world.siteOf(draft.location.placeId,draft.location.siteId)?.label,'en')+'.':label.en+'.',es:chosen.kind==='move'?'Llegas a '+textOf(world.siteOf(draft.location.placeId,draft.location.siteId)?.name||world.siteOf(draft.location.placeId,draft.location.siteId)?.label,'es')+'.':label.es+'.'};
      if(chosen.checkoutSteps)steps.push(...chosen.checkoutSteps);else steps.push({id:chosen.id,kind:chosen.kind,label,fact,bits:delta.bits,minutes:delta.minutes});
    }
    // Going back to someone at the end of the errand: the conversation is with them.
    if(!finalNpc&&!leaving)finalNpc=resolveRejoined(text,npcsHere(draft))?.id||null;
    return {id:'routine:sequence',kind:'sequence',label:{en:'Routine sequence',es:'Secuencia de rutina'},minutes:draft.time.elapsedMinutes-state.time.elapsedMinutes,
      ...(finalNpc?{npc:finalNpc}:{}),...(wear?{wearItem:outfitState(draft).worn}:{}),
      routinePlan:{draft,steps,notes,checkpointReason,finalNpc},outcome:{text:{en:steps.map(s=>s.fact.en).join(' '),es:steps.map(s=>s.fact.es).join(' ')},effects:[]}};
  }

  // Route a checkout followed by known routine actions through the same
  // all-or-nothing draft planner. Keep the tip attached to the bill, not
  // confused with a "leave the shop" movement. Do not debit on partial plans.
  function shopCheckoutSequence(state,offered,text){
    if(!activeShop(state)||/["“”«»?¿]|\d[.,]\d/u.test(text)||notAnAct(text))return null;
    const clauses=routineClauses(text).filter(c=>!routineFlavor(c));
    if(clauses.length<2)return null;
    // "I pay ... and leave ... as a tip" is one checkout clause.
    if(/^((?:i |we )?leave)\b/u.test(clauses[1])&&/\b(?:tip|gratuity|propina)\b/u.test(clauses[1])){
      clauses.splice(0,2,clauses[0]+' and '+clauses[1]);
    }
    if(clauses.length<2||!shopPaymentRequest(state,offered,clauses[0]))return null;
    const plan=routinePlan(state,text,state.history.turns+1,scenarioOf(state),clauses);
    return plan?{...plan,checkoutSequence:true,shopPayment:true,keepQuote:true}:null;
  }

  // ------------------------------------------------------------ a turn

  // Exact buttons and unmistakable requests to the present appraiser are local, free
  // appraisal results, not another AI-assisted conversation or a transaction.
  function localAppraisalAction(state,action,offered){
    if(state.status!=='active'||!['choice','free'].includes(action.type))return null;
    const people=npcsHere(state),expert=people.find(n=>n.id===KRYSTA_APPRAISER_ID&&n.met);
    const options=offered.filter(a=>a.available&&a.examineItem);
    if(action.type==='choice')return options.find(a=>a.id===action.choiceId)||null;
    if(objectiveCommand(action.text))return null;
    const input=splitPlayerInput(action.text||'');
    // IC requests remain actionable with private notes attached. A standalone GM
    // note must explicitly ask to execute the appraisal, not merely discuss prices.
    const privateRequest=input.oocOnly?folded(input.outOfCharacter.join(' ')):'';
    // Physical handover requests, including terse follow-ups about the paper.
    // Scope generic paper requests to this appraisal encounter, never unrelated paperwork.
    const paperRequest=q=>/^(?:(?:please|por favor)[, ]+)?(?:the paper|the document|the written appraisal|el papel|la hoja|el documento|la tasacion escrita)[, ?!.]*(?:please|por favor)?[?!. ]*$/u.test(q)||/\b(?:paper|papers|paperwork|document|documentation|written appraisal|written valuation|receipt|certificate|report|appraisal note|in writing|papel|papeles|hoja|documento|documentacion|certificado|constancia|comprobante|recibo|informe|tasacion escrita|por escrito)\b/u.test(q)&&/\b(?:give|hand|pass|deliver|issue|write|sign|prepare|receive|take|collect|get|want|need|have|can i|could i|may i|would like|ask|accept|ask for|pick up|where is|dame|entrega\w*|pasa\w*|firma\w*|escribe\w*|recibo|recibir|recojo|recoger|tomo|toma|quiero|necesito|puedes|podrias|pido|donde esta|me das|me da|me entrega)\b/u.test(q);
    if(input.oocOnly&&!paperRequest(privateRequest)&&!/^(?:(?:gm|dm|ooc)[,: ]+)?(?:(?:please|por favor|can you|puedes|podrias|quiero que|necesito que)\s+)?(?:complete|finish|perform|appraise|reappraise|recalculate|tasa(?:r|lo|la|me|s)?|tases|recalcula(?:r|lo|la)?|completa(?:r)?|termina(?:r)?|haz|realiza(?:r)?)\b/u.test(privateRequest))return null;
    const request=input.oocOnly?privateRequest:input.inCharacter;
    const q=folded(request).replace(/^[*\s"“«¿¡]+|[*\s"”»?!]+$/gu,'').trim();
    const paper=paperRequest(q);
    // Do not turn handing over one's own paper into receiving a new document.
    if(/\b(?:paper|papers|paperwork|document|receipt|certificate|report|papel|papeles|documento|recibo|certificado|informe)\b/u.test(q)&&/\b(?:i\s+(?:give|hand|pass|deliver|write|sign|prepare)|(?:yo\s+)?(?:le\s+)?(?:doy|entrego|paso|firmo|escribo|preparo))\b/u.test(q)&&!/\b(?:can i have|i ask|i need|i want|i would like|quiero|necesito|pido)\b/u.test(q))return null;
    // Asking for a record to use in a later sale is not authorizing the sale.
    const guard=paper?q.replace(/\b(?:so (?:that )?i can sell(?: it| the crystal| my crystal| the krysta)?|para (?:poder )?vender(?:lo|la| el cristal| mi cristal| la krysta)?)[.!? ]*$/u,''):q;
    if(!q||/\b(?:don't|do not|never|no quiero|no necesito|no me des|no me entregues|no lo|no la|nunca|not yet|later|tomorrow|maybe|quizas|manana|despues|luego|mas tarde|si pudiera|if|who|quien|sell|buy|vender|comprar|venta|purchase|and then|y luego|another|different|other crystal|otro cristal|otra piedra|distinto)\b/u.test(guard)||/\b(?:where|donde)\b/u.test(q)&&!(paper&&/^(?:(?:dm|gm|ooc)[,: ]+)?(?:where is|donde esta)\b/u.test(q)))return null;
    // Asking a unit price is not asking for a physical appraisal.
    if(/\b(?:per thumb|por pulgar)\b/u.test(q)&&!/\b(?:my crystal|mi cristal|my stone|mi piedra|the crystal|el cristal)\b/u.test(q))return null;
    const named=resolveNamedAddress(request,people,state.language);
    if(named&&named.id!==KRYSTA_APPRAISER_ID)return null;
    if(people.some(n=>n.id!==KRYSTA_APPRAISER_ID&&n.met&&Object.values(n.name||{}).some(v=>v&&folded(v).length>=4&&q.includes(folded(v)))))return null;
    const asks=/\b(?:apprais(?:e|ed|es|ing|al|als)|reapprais\w*|recalcula\w*|examin\w*|valuat\w*|tas(?:a|ar|alo|ala|ame|acion|e|en|es|arlo|arla|ado|ada)|valor(?:ar|acion|alo|ala|ame)|cuanto (?:vale|valdria|cuesta|es|me das)|how much.{0,30}(?:worth|value|would you|is it)|what.{0,20}(?:worth|value)|(?:give|tell) me.{0,25}(?:price|value|estimate|number|result)|(?:dame|dime|digame|decime).{0,25}(?:precio|valor|cifra|tasacion|resultado|cantidad))\b/u.test(q);
    const itemMention=/\b(?:krysta|crystal|cristal|stone|piedra)\b/u.test(q);
    const addressing=state.history.focus===KRYSTA_APPRAISER_ID||named?.id===KRYSTA_APPRAISER_ID||/\b(?:tasador|krystawright|appraiser)\b/u.test(q);
    const paperScoped=paper&&(addressing||itemMention||/\b(?:appraisal|valuation|tasacion|valoracion)\b/u.test(q)||Boolean(expert&&options.some(a=>state.inventory.find(i=>i.id===a.examineItem)?.examination)));
    if(!(asks||paperScoped)||(!addressing&&!itemMention&&!paperScoped))return null;
    // Away from an appraiser, do not intercept generic exploration, examination or
    // lore questions about arbitrary stones; only explicit personal Krysta appraisal.
    if(!paperScoped&&!expert&&!options.length&&!addressing&&!(/\b(?:apprais(?:e|al|ing)|reapprais\w*|tas(?:a|ar|acion|alo|ala|ame)|valoracion|recalcula\w*|cuanto vale|how much.{0,30}worth)\b/u.test(q)&&/\b(?:krysta|my crystal|mi cristal|my stone|mi piedra|the crystal|el cristal)\b/u.test(q)))return null;
    // Multiple stones require an unambiguous name or a button; no item is guessed.
    const exact=options.filter(a=>{const item=state.inventory.find(i=>i.id===a.examineItem);return Object.values(item?.name||{}).some(v=>folded(v).length>=5&&q.includes(folded(v)));});
    if(exact.length===1)return exact[0];
    if(options.length===1)return options[0];
    if(!addressing&&!itemMention&&!paperScoped)return null;
    const label={en:'Clarify appraisal',es:'Aclara la tasación'};
    const hasStone=state.inventory.some(appraisableKrysta);
    const text=options.length?{en:'Which crystal? Select its appraisal action in Inventory. No time, item or money has been spent.',es:'¿Qué cristal? Selecciona su tasación en Inventario. No se ha gastado tiempo, objetos ni dinero.'}:hasStone?{en:privateScene(state)?'Leave the private room and visit the Krystawright in Goldwind’s banking quarter. Select Appraise in Inventory when available; your crystal is intact and nothing was charged.':'The crystal is registered. Go to Goldwind’s banking quarter and select its appraisal in Inventory. No payment or time has been spent.',es:privateScene(state)?'Sal del cuarto privado y visita al tasador en el barrio bancario de Goldwind. Selecciona Tasar en Inventario; conservas tu cristal y no se ha cobrado nada.':'El cristal está registrado. Ve al barrio bancario de Goldwind y selecciona su tasación en Inventario. No se ha gastado dinero ni tiempo.'}:{en:'There is no Krysta crystal registered in your inventory. Restore the established possession in Inventory → Add item (kind: Krysta), or correct its kind. Then select Appraise. Nothing has been charged.',es:'No hay un cristal de Krysta registrado en tu inventario. Restáuralo en Inventario → Añadir objeto (tipo: Krysta), o corrige su tipo. Después selecciona Tasar. No se ha cobrado nada.'};
    return {id:'appraisal:clarify',kind:'activity',...(expert?{npc:expert.id}:{}),minutes:0,label,appraisalClarification:true,outcome:{text,effects:[]}};
  }
  function isLocalAppraisal(state,action){
    state=syncLiving(world,structuredClone(state),clockOf(state));expireRoom(state);
    return Boolean(localAppraisalAction(state,action,affordances(state)));
  }

  function isLocalBroker(state,action){
    if(action.type!=='choice'||!isBrokerChoice(action.choiceId))return false;
    state=syncLiving(world,structuredClone(state),clockOf(state));expireRoom(state);
    return affordances(state).some(a=>a.id===action.choiceId&&a.broker&&a.available);
  }

  // The bank uses only explicit, validated local choice IDs. It never asks a narrator to
  // determine money or authorization. Same versioned journal/Retcon transaction as a normal turn.
  function namedDiscoveryRequest(state,offered,text){
    const line=folded(text).replace(/^[*\s]+|[.!*\s]+$/gu,'');
    const address=line.match(/^([^,!:]{1,60})[,!:]\s*(.+)$/u);
    const guide=address?npcsHere(state).find(n=>state.party.companions.includes(n.id)&&[n.name.en,n.name.es,n.name.en.split(' ')[0]].some(x=>folded(x)===address[1])):null;
    if(address&&!guide)return null;
    const t=(address?address[2]:line).replace(/^¿|\?$/gu,'').trim();
    const match=t.match(/^(?:please\s+|por favor\s+)?(?:i (?:go to|head to|enter|visit)|we (?:go to|head to|enter|visit)|go to|head to|enter|visit|(?:can you |could you )?take (?:me|us) to|let'?s go to|voy a|vamos a|entro (?:a|en)|visito|visitemos|(?:puedes |podrias )?(?:llevame|llevanos|llevarme|llevarnos) (?:a|hasta))\s+(.+)$/u);
    if(!match||/[?¿]/u.test(line)&&!guide)return null;
    const matches=offered.filter(a=>a.available&&a.discoveryVenue&&[folded(a.discoveryVenue.name.en),folded(a.discoveryVenue.name.es)].includes(match[1]));
    return matches.length===1?{...matches[0],...(guide?{guide:guide.id}:{})}:null;
  }
  // The door that leads to a place the player or somebody else named, if this port has it. `leave`: it is reached
  // only by stepping out of the rented room, which nobody should have to ask for apart.
  function wayTo(state,offered,target,guide=''){
    const line=guide+(state.language==='es'?'vamos a '+target:'let\'s go to '+target);
    const find=(s,list)=>{const a=namedDiscoveryRequest(s,list,line)||shopRequest(s,list,line)||exactSite(s,target,list);return a&&(!a.id.startsWith('look:')||a.id==='look:inn-arrived')?a:null;};
    const here=find(state,offered);if(here)return {line,offer:here};
    if(!activeRoom(state)?.inside||!offered.some(a=>a.id==='lodging:leave'&&a.available))return null;
    const out=structuredClone(state);stepOut(out);const offer=find(out,affordances(out));
    return offer?{line,offer,leave:true}:null;
  }
  // A walk to a place or a person of the story. Nothing has to be on the map: it takes the time of crossing the town,
  // whoever travels with the player comes, and the person they went to see is there.
  const lately=state=>[state.history.recent.at(-1)?.summary,...(state.history.replies||[]).slice(-1),sameSpot(state,state.history.lastExchange)?state.history.lastExchange.reply:null].filter(Boolean);
  function storyAct(state,trip){
    if(!trip||state.status!=='active'||state.pendingCheck||inFight(state)||lawStop(state))return null;
    const es=state.language==='es',f=folded(trip.label),bare=f.replace(/^(?:el|la|los|las|the) /u,'');
    if(storyHere(state)&&folded(storyHere(state).name[state.language]).includes(bare))return null;
    if(!trip.place&&trip.role&&npcsHere(state).some(n=>[n.role?.en,n.role?.es,n.name.en].some(x=>x&&sameRole(x,trip.role))))return null;
    // Districts and Atlas places keep their own ways and distances.
    if([...world.entries.values()].some(e=>[e.title?.en,e.title?.es].some(x=>x&&folded(x).length>4&&(folded(x)===f||folded(x)===bare))))return null;
    // "Vamos a tu casa", said to Didi, is Didi's house.
    if(trip.place&&/^(?:tus?|your) /iu.test(trip.label)){
      const team=npcsHere(state).filter(n=>n.status==='companion'||n.id===state.history.focus),host=team.find(n=>namesIn(folded(trip.said||''),n))||team.find(n=>n.id===state.history.focus)||(team.length===1?team[0]:null);
      if(host){const first=textOf(host.name,state.language).split(' ')[0],what=trip.label.replace(/^(?:tus?|your) /iu,'');trip={...trip,label:es?(/^(?:casas?|oficina|tienda|bodega|granja|finca|escuela)$/iu.test(what)?'la ':'el ')+what+' de '+first:first+"'s "+what};}
    }
    const yours=trip.label.replace(/^mis? /iu,m=>/s /u.test(m)?'tus ':'tu ').replace(/^my /iu,'your '),cap=x=>x[0].toUpperCase()+x.slice(1);
    const where=es?(trip.place?('a '+yours).replace(/^a el /iu,'al '):'donde '+yours):(trip.place?'to ':'to see ')+yours;
    const mates=npcsHere(state).filter(n=>n.status==='companion').map(n=>textOf(n.name,state.language).split(' ')[0]),team=mates.length?(es?'con ':'with ')+mates.reduce((s,x,i)=>s+(i?i===mates.length-1?(es?' y ':' and '):', ':'')+x,''):'';
    const both=x=>({en:x,es:x}),name=trip.place?cap(yours.replace(/^(?:el|la|los|las|the) /iu,'')):(es?'Con ':'With ')+yours;
    return {id:'go:story',kind:'look',minutes:LOCAL_MOVE_MINUTES,storyTrip:{place:trip.place,role:trip.role,label:trip.label,name:both(name.slice(0,80))},label:both((es?'Ve ':'Go ')+where),
      outcome:{text:both(es?'Llegas '+(team?team+' ':'')+where+'. El trayecto ya terminó.':'You arrive '+(trip.place?'at ':'to see ')+yours+(team?' '+team:'')+'. The walk is over.'),effects:[]}};
  }
  // Somebody else's rent or debt, paid by the player. The figures are the ones the story gave, here or in the journal;
  // if it never gave one, whoever collects names it now and nothing is charged.
  async function rentRequest(state,action,recallPerson){
    if(state.status!=='active'||state.pendingCheck||inFight(state)||lawStop(state)||!['free','direction'].includes(action.type))return null;
    const parts=splitPlayerInput(action.text||''),note=action.type==='direction'||parts.oocOnly,text=action.type==='direction'?action.text:parts.oocOnly?parts.outOfCharacter.join('. '):parts.inCharacter;
    if(note&&requestedNpcSpeaker(text))return null;
    const recent=state.history.recent,es=state.language==='es',turns=state.history.turns;
    if(readWork(text))return null; // "Un mes de trabajo" is somebody's wages, never a month of rent.
    let want=rentIntent(text,{note,judge:notAnAct});
    const look=(en,s2)=>({id:'look:rent',kind:'look',minutes:TALK_MINUTES,label:{en:'Settle the rent',es:'Arregla la renta'},outcome:{text:{en,es:s2},effects:[]}});
    const settled=/(?:Paga: [^·]*(?:renta|deuda)|Pay: [^·]*(?:rent|debt))(?!\p{L})/u;
    let paidAt=(state.history.outcomes||[]).filter(o=>settled.test(o.text.es)||settled.test(o.text.en)).at(-1)?.turn??-1;
    const last=sameSpot(state,state.history.lastExchange)?state.history.lastExchange.reply:'';
    const texts=[...(paidAt<0?state.history.replies||[]:[]),...(turns>paidAt?[last]:[])].filter(Boolean);
    // "Le pago", said to the figure they have just named.
    if(!want&&recent.at(-1)?.action==='look:rent'&&paysNow(text,notAnAct)&&!coinAmounts(text).length)want={bits:null,months:0,all:true,rent:false,named:true};
    if(!want)return null;
    let f=rentFigures(texts),bits=want.named?f.total??f.owed??f.month:rentTotal(want,f);
    if((bits==null&&!want.named||want.nudge&&want.bits==null)&&recallPerson){
      const rows=new Map();
      for(const w of es?['renta','alquiler','deben','mes']:['rent','month','owe'])try{for(const x of await recallPerson(w))if(x.turn>paidAt&&turns-x.turn<=60&&typeof x.narration==='string'){rows.set(x.turn,x);if(x.actionId==='bill:pay'&&rentIntent(x.text||'',{told:true}))paidAt=Math.max(paidAt,x.turn);}}catch{ /* a journal read never blocks a turn */ }
      const old=[...rows.values()].filter(x=>x.turn>paidAt).sort((a,b)=>a.turn-b.turn),meant=want.nudge&&want.bits==null?rentMeant(old,{judge:notAnAct}):null;
      if(meant)want={...meant,nudge:true};
      f=rentFigures([...old.map(x=>x.narration),...texts]);bits=rentTotal(want,f);
    }
    const name=rentName(want,state.language),collects=n=>[n.role?.en,n.role?.es].some(x=>x&&sameRole(x,'landlord'));
    if(paidAt>=0&&(bits==null||turns-paidAt<=2&&want.bits!=null))return {...look('That rent is already paid. Nothing more was charged.','Esa renta ya está pagada. No se ha cobrado nada más.'),minutes:0,dealStage:'clarify'};
    if(bits==null&&!want.named&&!want.sure)return null;
    if(bits==null)return look('The player means to pay: '+name+'. No figure has been said yet. Whoever collects names it now in coins, for one month and in total. Nothing has been charged.','El jugador quiere pagar: '+name+'. Todavía nadie ha dicho la cifra. Quien cobra la dice ahora en monedas, por mes y en total. No se ha cobrado nada.');
    const here=npcsHere(state).filter(n=>!n.shopKind),who=here.find(collects)||here.find(n=>n.status!=='companion'&&n.id===state.history.focus)||null;
    return {...payBill(state,{turn:turns+1,name,kind:'service',bits,npc:who?.id||null}),rentPaid:true};
  }
  // The player asks for what they have earned. The figure is the GM's, said in the story or in an aside after the last
  // coins that came in; without one, or while the work is only offered, the narrator settles it with the wage rule.
  async function wageRequest(state,action,recallPerson){
    if(state.status!=='active'||state.pendingCheck||inFight(state)||lawStop(state)||!['free','direction'].includes(action.type))return null;
    const parts=splitPlayerInput(action.text||''),note=action.type==='direction'||parts.oocOnly,text=action.type==='direction'?action.text:parts.oocOnly?parts.outOfCharacter.join('. '):parts.inCharacter;
    const want=wageIntent(text,{note});if(!want)return null;
    let since=Math.max(state.history.wages?.at(-1)?.turn??0,state.history.gained??0);
    const turns=state.history.turns,texts=[],came=new Set();
    if(recallPerson){
      const rows=new Map();
      for(const x of state.language==='es'?['ola','marea','ancla']:['bit','tide','anchor'])try{for(const r of await recallPerson(x))if(turns-r.turn<=WAGE.back&&typeof r.narration==='string')rows.set(r.turn,r);}catch{ /* a journal read never blocks a turn */ }
      const old=[...rows.values()].sort((a,b)=>b.turn-a.turn);
      since=Math.max(since,...old.filter(r=>r.bits>0&&/^(?:work|wage|quest)/u.test(r.actionId||'')).map(r=>r.turn));
      for(const r of old)if(r.turn>since&&r.bits>0)came.add(r.bits);
      // What was said in an aside settles everyday pay only.
      for(const r of old)if(r.turn>since)texts.push({text:r.narration,aside:r.kind==='ooc'});
    }else if(since<turns)texts.push(...[...(state.history.replies||[])].reverse().map(x=>({text:x})));
    if(state.history.lastExchange?.reply&&since<turns)texts.push({text:state.history.lastExchange.reply});
    const told=wageFigures(texts.filter(x=>!x.aside).map(x=>x.text)),aside=wageFigures(texts.filter(x=>x.aside).map(x=>x.text));
    const all=wageFigures(texts.map(x=>x.text)),earned=told.earned!=null&&all.earned===told.earned?told.earned:all.earned!=null&&all.earned<=WAGE.aside?all.earned:told.earned;
    const bits=earned??(want.done&&told.offer!=null?told.offer:null);
    // The same sum already came in since then: it is not owed again.
    if(bits==null||came.has(bits)||want.amounts.length&&!want.amounts.includes(bits))return null;
    const here=npcsHere(state),f=folded(text),who=here.find(n=>n.status!=='companion'&&namesIn(f,n))||here.find(n=>n.id===state.history.focus&&n.status!=='companion')||here.find(n=>n.id===state.history.focus)||null;
    const day=clockOf(state).dayOfStory,effect={type:'earned',bits};
    if(!checkEffect(state,effect,null))return null;
    return {id:'wage:collect',kind:'pay',...(who?{npc:who.id}:{}),minutes:2,available:true,earned:{bits,npc:who?.id||null,day},label:{en:'Collect your pay · '+dealMoney(bits,'en'),es:'Cobra tu paga · '+dealMoney(bits,'es')},
      outcome:{text:wageOutcome(who,bits,dealMoney),effects:[effect]}};
  }
  // The house of somebody the player knows: whose it is, or null. "Tu casa" is the one of whoever they are with.
  function hostOf(state,name){
    if(!name||!isHouse(name))return null;
    const f=folded(name),people=Object.values(state.npcs).filter(n=>n.met&&!n.unnamed&&!n.shopKind);
    if(/^(?:tu |your )/u.test(f)){const team=npcsHere(state).filter(n=>n.status==='companion');return team.find(n=>n.id===state.history.focus)||(team.length===1?team[0]:null);}
    const hits=people.filter(n=>namesIn(f,n));return hits.length===1?hits[0]:null;
  }
  // Everything the story has said of a family, newest last. Only read when the player is at their door.
  async function familyTexts(state,host,said,recallPerson){
    const rows=new Map(),es=state.language==='es';
    if(recallPerson)for(const w of es?['mam','madre','herman','abuel','padre']:['mother','mom','sister','brother','grand','father'])try{for(const r of await recallPerson(w))if(state.history.turns-r.turn<=200)rows.set(r.turn,(r.narration||'')+'\n'+(r.text||''));}catch{ /* a journal read never blocks a turn */ }
    const first=folded(host.name.en).split(' ')[0];
    // "Mi hermano", said by somebody else, is their brother.
    const theirs=x=>{const by=new Map(quoteNames(x).map(q=>[q.index,folded(q.name).split(' ')[0]]));let i=-1;return x.replace(/"[^"\r\n]+"|“[^”\r\n]+”|«[^»\r\n]+»/gu,q=>{i++;return by.has(i)&&by.get(i)!==first?' ':q;});};
    return [...[...rows].sort((a,b)=>a[0]-b[0]).map(x=>x[1]).filter(x=>folded(x).includes(first)),...(state.history.replies||[]),state.history.lastExchange?.reply||''].map(theirs).concat(said);
  }
  // They come in: those already saved keep being themselves, the rest are saved with their tie, named or not yet.
  function fillHouse(next,host,texts,turn,publicNames){
    const others=Object.values(next.npcs).filter(n=>n.met&&!n.unnamed&&n.id!==host.id).map(n=>folded(n.name.en).split(' ')[0]),first=host.name.en.split(' ')[0],ids=[];
    for(const {kin,name} of kinTold(texts,host.name.en,others.filter(o=>!texts.some(x=>new RegExp('(?:herman[oa]|sister|brother|madre|mother|t[ií]a|aunt),? '+o,'iu').test(folded(x)))))){
      const role={en:first+"'s "+kin.en,es:kin.es+' de '+first};
      let n=(name?knownAs(next,name)[0]:null)||Object.values(next.npcs).find(x=>x.role?.en===role.en);
      if(n){if(!isImprovised(next,n)||n.status!=='present'&&n.status!=='gone')continue;Object.assign(n,{status:'present',placeId:next.location.placeId,siteId:next.location.siteId??null,met:true});if(!n.service)n.role=role;}
      else{n=registerPerson(next,{name,role,placeId:next.location.placeId,siteId:next.location.siteId,turn,limit:LIMITS.npcs});if(!n)break;n.memory.push({turn,text:'Lives with '+first+'. At home when the player came.'});}
      if(name&&n.unnamed&&!canonIdentity(world,name)&&!knownAs(next,name).some(x=>x.id!==n.id)){n.name={en:name,es:name};delete n.unnamed;}
      nameHouseholdMember(next,world,n,LIMITS.npcs,publicNames);
      ids.push(n.id);
    }
    next.history.sceneApart=(next.history.sceneApart||[]).filter(id=>!ids.includes(id));
    return ids;
  }
  const storyBack=state=>{const site=world.siteOf(state.location.placeId,state.location.siteId),n=site?.name||site?.label||world.entry(state.location.placeId).title;return {id:'go:story:leave',kind:'look',minutes:NEAR_MINUTES,label:{en:'Go back to '+n.en,es:'Regresa a '+n.es},outcome:{text:{en:'You leave and go back to '+n.en+'.',es:'Te vas y regresas a '+n.es+'.'},effects:[]}};};
  // Companions who went home for now, in this same town: the player may wait for them or fetch them.
  const resting = state => Object.values(state.npcs).filter(n=>n.offDuty&&n.status==='companion'&&n.offDuty.placeId===state.location.placeId);
  // Whoever the story placed in a house or behind a door ("the landlord", "Didi's mother") is met there, not in the street.
  const storyFolk = state => Object.values(state.npcs).filter(n=>n.status==='present'&&!n.shopKind&&isImprovised(state,n)&&n.memory?.some(m=>/^(?:Who they are in the story: |Lives with )/u.test(m.text))).map(n=>n.id);
  // Skip the small talk only for an explicit wait for one local, separated
  // party. A private pacing note is never spoken by a character.
  function groupWait(state,action){
    if(action.type!=='free'||state.status!=='active'||state.pendingCheck||privateScene(state)||inFight(state)||lawStop(state)||state.table?.items?.length||state.history.intimate)return null;
    const input=splitPlayerInput(action.text);
    if(input.oocOnly||input.outOfCharacter.length>1)return null;
    const clean=s=>folded(s).replace(/[*"“”«».,!]/gu,' ').replace(/\s+/gu,' ').trim();
    const line=clean(input.inCharacter),note=clean(input.outOfCharacter[0]);
    if(note&&!/^(?:(?:me rio|sonrio|i laugh|i smile) )?(?:bueno |well )?(?:toca esperar|a esperar|espero|we wait|i wait|time to wait)$/u.test(line))return null;
    const m=(note||line).match(/^(?:(?:no (?:me )?hagas (?:mas )?rol|salta|avanza|espero|esperamos|esperar) hasta que (?:lleguen|vuelvan|regresen) (las chicas|los chicos|mis companeros|ellas|ellos|las dos|las tres|los dos|los tres)|(?:(?:i |we )?wait|skip(?: ahead)?|no (?:more )?roleplay) until (the girls|the guys|my companions|they|both of them|all three) (?:arrive|return|come back))$/u);
    if(!m)return null;
    const group=resting(state),who=m[1]||m[2];
    if(group.length<2||!group.some(n=>n.offDuty.stays)||group.some(n=>!n.met||n.offDuty.until!==group[0].offDuty.until||n.offDuty.spot!==group[0].offDuty.spot))return null;
    if((/dos|both/u.test(who)&&group.length!==2)||(/tres|three/u.test(who)&&group.length!==3))return null;
    const list=(key,and)=>group.slice(0,-1).map(n=>n.name[key]).join(', ')+and+group.at(-1).name[key];
    if(group.some(n=>n.offDuty.appointment&&n.offDuty.spot!==spotOf(state)))return null;
    const until=Math.max(...group.map(n=>n.offDuty.appointment?n.offDuty.until-state.time.elapsedMinutes:0));
    return {id:'go:story:join',kind:'look',minutes:Math.max(until,group.every(n=>sameSpot(state,n))?NEAR_MINUTES:20),along:group.map(n=>n.id),groupWait:true,
      label:{es:'Esperar al grupo',en:'Wait for the group'},outcome:{effects:[],text:{
        es:'Al cabo de un rato, '+list('es',' y ')+' vuelven a reunirse contigo.',
        en:'After a while, '+list('en',' and ')+' return to join you.'}}};
  }
  // Already outside, and she was the one they were waiting for.
  function storyJoin(state,text){
    const waiting=/\b(?:esper\p{L}*|aguard\p{L}*|wait\p{L}*)\b/u.test(folded(text));
    const back=privateScene(state)||eveningMeeting(text,state.time.elapsedMinutes)!==null&&!waiting?null:waitsFor(text,resting(state))[0];
    if(back){const near=(back.siteId??null)===(state.location.siteId??null),scheduled=back.offDuty.appointment&&waiting;
      if(scheduled&&back.offDuty.spot!==spotOf(state))return null;
      return {id:'go:story:join',kind:'look',minutes:Math.max(near?NEAR_MINUTES:20,scheduled?back.offDuty.until-state.time.elapsedMinutes:0),along:[back.id],label:{en:'Meet '+back.name.en,es:'Reúnete con '+back.name.es},outcome:{text:{en:back.name.en+' comes to join you, and you are together.',es:back.name.es+' llega a reunirse contigo, y ya están juntos.'},effects:[]}};}
    if(storyHere(state)||privateScene(state)||publicKeeper(state)||/[?¿]/u.test(text))return null;
    const near=Object.values(state.npcs).filter(n=>ofTheHouse(state,n)&&n.status==='present'&&(state.history.sceneApart||[]).includes(n.id)&&n.placeId===state.location.placeId&&(n.siteId??null)===(state.location.siteId??null));
    const n=near.length?comesAlong(text,near)[0]:null;if(!n)return null;
    const joins=state.party.companions.length<LIMITS.companions;
    return {id:'go:story:join',kind:'look',minutes:NEAR_MINUTES,along:[n.id],label:{en:'Meet '+n.name.en,es:'Reúnete con '+n.name.es},outcome:{text:{en:n.name.en+' comes out to join you, and you are together.',es:n.name.es+' sale a reunirse contigo, y ya están juntos.'},
      effects:joins?[{type:'recruit',npc:n.id},{type:'npc_memory',npc:n.id,text:'Went out with the player.'}]:[]}};
  }
  // Out of the house in the player's own words, with whoever they said, and without the one who lives there when it is "only us".
  function storyOut(state,text){
    const out=storyBack(state),p=storyHere(state),here=npcsHere(state),family=here.filter(n=>(p.folk||[]).includes(n.id)&&n.status==='present'&&!n.unnamed),room=LIMITS.companions-state.party.companions.length;
    const host=here.find(n=>n.id===p.host&&n.status==='companion'),stays=host&&onlyUs(text)&&!namesIn(folded(text),host)?host:null;
    const along=[...comesAlong(text,family),...resting(state).filter(n=>n.id!==stays?.id&&(waitsFor(text,[n]).length||comesAlong(text,[n]).length))],join=along.filter(n=>ofTheHouse(state,n)).slice(0,Math.max(0,room)),list=(l,and)=>l.length>1?l.slice(0,-1).join(', ')+and+l.at(-1):l[0];
    const site=world.siteOf(state.location.placeId,state.location.siteId),at=site?.name||site?.label||world.entry(state.location.placeId).title;
    if(along.length||stays)out.outcome={text:{en:'You go out and are outside now, in '+at.en+'.'+(along.length?' '+list(along.map(n=>n.name.en),' and ')+(along.length>1?' come':' comes')+' out to join you, and you are together.':'')+(stays?' '+stays.name.en+' stays at home.':''),
      es:'Sales y ahora estás afuera, en '+at.es+'.'+(along.length?' '+list(along.map(n=>n.name.es),' y ')+(along.length>1?' salen':' sale')+' a reunirse contigo, y ya están juntos.':'')+(stays?' '+stays.name.es+' se queda en casa.':'')},
      effects:join.flatMap(n=>[{type:'recruit',npc:n.id},{type:'npc_memory',npc:n.id,text:'Went out with the player.'}])};
    return {...out,along:along.map(n=>n.id),stays:stays?.id||null};
  }
  function arrival(state,offered,id){
    const a=id&&offered.find(x=>x.id===id&&x.available);if(!a||a.kind!=='move')return null;
    const site=world.siteOf(state.location.placeId,a.id.slice(5)),label=site?.name||site?.label;
    return label?{...a,sceneRoute:true,outcome:{...a.outcome,text:{en:'You arrive at '+label.en+'.',es:'Llegas a '+label.es+'.'}}}:null;
  }
  function stepOut(state){const r=activeRoom(state);if(r){Object.assign(r,{inside:false,guestId:null,invitedId:null});delete r.secondGuestId;}clearPublicInterior(state);}
  const siteNames=state=>(world.place(state.location.placeId)?.sites||[]).flatMap(s=>[s.name?.[state.language]||s.label?.[state.language]]).filter(Boolean);
  // "(quiero llegar a la zapatería YA)", "sí, vamos" to whoever proposed it, or a destination said inside a longer
  // line: the player goes. The same act as writing "vamos a la zapatería", never a promise that it will be settled later.
  function setOff(state,offered,action){
    if(state.status!=='active'||state.pendingCheck||inFight(state)||lawStop(state)||!['free','direction'].includes(action.type))return null;
    const parts=splitPlayerInput(action.text||''),note=action.type==='direction'?action.text:parts.outOfCharacter.join('. '),said=parts.inCharacter;
    if(note&&(note.length>480||requestedNpcSpeaker(note)))return null;
    const named=state.party.companions.map(id=>state.npcs[id]).find(n=>n&&npcsHere(state).includes(n)&&folded(note||said).split(/[^\p{L}'’-]+/u).includes(folded(n.name.en.split(' ')[0])));
    const guide=named?named.name.en.split(' ')[0]+', ':'';
    let target=note?headedTo(note,{note:true}):null,agreed=false;
    if(!note){
      if(shopRequest(state,offered,said)||namedDiscoveryRequest(state,offered,said))return null;
      target=headedTo(said);
      const yes=target?null:agreesToGo(said),last=state.history.lastExchange;
      // A short assent to someone else's errand is not consent to travel.
      if(yes&&last?.player&&sameSpot(state,last)&&shoppingInvitation(state,{type:'free',text:last.player}))return null;
      if(yes&&last?.reply&&last.placeId===state.location.placeId&&!state.history.purchaseOffer&&!openDeal(state)&&!openBill(state)){const p=proposedPlace(last.reply,siteNames(state));if(p&&(yes==='go'||p.asked)){target=p.name;agreed=true;}}
    }
    let continuing=false;
    const previous=state.history.lastExchange;
    if(!target&&walkingContinuation(note||said)&&(!note||!said)&&!privateScene(state)&&!state.history.intimate&&
       !state.history.purchaseOffer&&!openDeal(state)&&!openBill(state)&&sameSpot(state,previous)&&
       state.history.recent.at(-1)?.action==='free'&&(!state.history.sceneFlow||sceneFlowFor(state,sceneKey(state)))){
      const destination=headedTo(previous.player);
      if(destination&&inTransit(previous.reply,destination)){target=destination;continuing=true;}
    }
    if(!target)return null;
    // A district by its own name, whole or by either half of a double one ("El Común · Puerto Bajo").
    const bare=v=>folded(v).replace(/[^\p{L}\p{N}]+/gu,' ').replace(/^(?:the|el|la|los|las) /u,'').trim(),want=bare(target);
    const all=' '+bare(note||said)+' ',district=siteNames(state).filter(n=>[n,...n.split('·')].some(x=>bare(x)===want)||bare(n).startsWith(want.split(' ')[0]+' ')&&all.includes(' '+bare(n)+' '));
    if(district.length===1)target=district[0];
    const way=wayTo(state,offered,target,guide);
    // Never turn a continuation into a fare, transaction or an invented destination.
    if(continuing&&(!way||way.offer.price!=null||!(way.offer.kind==='move'||way.offer.shopVerb==='enter')))return null;
    if(way&&(note||agreed||continuing||way.offer.shopVerb==='enter'))return {action:{type:'free',text:way.line},leave:way.leave===true,offer:way.offer.id};
    // No door for it in the engine, but plainly a place: the story takes them there instead of answering a note.
    return note&&!way&&PLACE_WORD.test(target)&&!exitOffer(state,offered,note)?{action:{type:'free',text:guide+(state.language==='es'?'vamos a '+target:'let\'s go to '+target)},leave:false}:null;
  }
  // Named people get what was bought or given for them. `spoken` is what the player wrote, before any reading of ours.
  const nearby=state=>npcsHere(state).filter(n=>(n.met||n.status==='companion')&&!n.shopKind).map(n=>({id:n.id,name:n.name.en}));
  const partyHere=state=>nearby(state).filter(p=>state.party.companions.includes(p.id));
  function forOthers(state,selected,spoken,offered){
    const wish=spoken?{ids:receivers(spoken,nearby(state),partyHere(state)),mine:forMe(spoken)}:{ids:[],mine:false};
    // "Unas botas para Nell y para Didi" are two pairs.
    const need=wish.ids.length+(wish.mine?1:0),one=selected?.quote||selected?.marketResult==='paid'&&selected.outcome.effects.filter(e=>e.type==='item_add');
    if(need>1&&one?.length===1&&one[0].qty===1&&thingIn(spoken)){
      const more=marketRequest(state,offered,(selected.quote?'cuánto cuestan ':'compro ')+need+' '+thingIn(spoken));
      if(more?.quote||more?.marketResult==='paid')selected=more;
    }
    if(selected?.quote)return wish.ids.length?{...selected,quoteFor:wish}:selected;
    if(selected?.kind!=='buy'||selected.marketResult!=='paid'&&!selected.item)return selected;
    const offer=state.history.purchaseOffer,to=wish.ids.length?wish:offer?.turn===state.history.turns&&offer.for||wish,here=new Set(nearby(state).map(p=>p.id));
    const lines=selected.outcome.effects.filter(e=>e.type==='item_add'),parts=share(lines,to.ids.filter(id=>here.has(id)),to);
    if(!parts.length)return selected;
    const nameOf=e=>world.good(e.item)?.name||world.item(e.item)?.item;
    // Food stays where the player can share it out at the table.
    if(lines.some(e=>!nameOf(e)||world.item(world.good(e.item)?.row||e.item)?.section.en==='Food and drink'))return selected;
    const left=lines.map((e,i)=>({...e,qty:e.qty-parts.filter(p=>p.line===i).reduce((n,p)=>n+p.qty,0)}));
    const effects=[...selected.outcome.effects.filter(e=>e.type!=='item_add'),...left.filter(e=>e.qty>0),
      ...parts.flatMap(p=>{const name=nameOf(lines[p.line]);return [{type:'npc_item',npc:p.id,name:{en:name.en,es:name.es},qty:p.qty},{type:'npc_memory',npc:p.id,text:('The player bought me: '+name.en).slice(0,150)+' (turn '+(state.history.turns+1)+').'}];})];
    const who=lang=>parts.map(p=>textOf(state.npcs[p.id].name,lang).split(' ')[0]+' ('+p.qty+' × '+nameOf(lines[p.line])[lang]+')').reduce((s,x,i,a)=>s+(i?i===a.length-1?(lang==='es'?' y ':' and '):', ':'')+x,'');
    const text=selected.outcome.text;
    return {...selected,handed:parts.map(p=>p.id),outcome:{...selected.outcome,effects,text:{en:text.en+' It goes straight to '+who('en')+'.',es:text.es+' Se lo entregan a '+who('es')+'.'}}};
  }
  // "Le doy un par a Nell y otro a Didi", "(un par es para cada uno)".
  function giftRequest(state,offered,text,note=false){
    if(state.status!=='active'||inFight(state)||lawStop(state))return null;
    const own=state.inventory.filter(i=>!questItem(state,i)&&i.details?.kind!=='krysta'),bought=[...own].reverse().find(i=>!String(itemKey(i)).startsWith('gear:'));
    const hit=handsOver(text,own.map(i=>({key:itemKey(i),name:i.name,qty:i.qty,own:String(itemKey(i)).startsWith('gear:')})),nearby(state),partyHere(state),{note,last:bought?itemKey(bought):null});
    if(!hit)return null;
    // At a counter, "le regalo unas botas" with only one's old pair at hand is a purchase.
    if(activeShop(state)&&hit.key.startsWith('gear:'))return null;
    const steps=hit.ids.map(id=>offered.find(a=>a.id==='give:'+hit.key+':'+id&&a.available));if(steps.some(a=>!a))return null;
    if(steps.length===1)return {...steps[0],packed:true,handed:hit.ids};
    const name=own.find(i=>itemKey(i)===hit.key).name,list=lang=>hit.ids.map(id=>textOf(state.npcs[id].name,lang).split(' ')[0]).reduce((s,x,i,a)=>s+(i?i===a.length-1?(lang==='es'?' y ':' and '):', ':'')+x,'');
    return {...steps[0],packed:true,handed:hit.ids,label:{en:'Give to '+list('en')+': '+name.en,es:'Dale a '+list('es')+': '+name.es},outcome:{text:{en:'You hand one each to '+list('en')+': '+name.en+'.',es:'Entregas uno a cada cual, '+list('es')+': '+name.es+'.'},effects:steps.flatMap(a=>a.outcome.effects)}};
  }
  const armsRows=state=>world.marketAt(state.location.placeId).filter(it=>it.section.en===ARMS&&!/^silvering/i.test(it.name.en)).map(it=>({item:it.id,price:it.price,name:it.name})).concat(world.armsAt(state.location.placeId).map(g=>({item:g.row,good:g.id,price:g.price,name:g.name}))).sort((a,b)=>a.price-b.price);
  // "Busco una espada larga": where arms are sold, that is a walk to the armory or a price told there. A plain
  // sword is the soldier's; a long or a good one is the longsword. The price is told, and never charged unasked.
  function armsRequest(state,offered,action){
    if(!sellsArms(state)||privateScene(state)||activeShop(state)||activeInn(state)||state.status!=='active'||state.pendingCheck||inFight(state)||lawStop(state)||!['free','direction'].includes(action.type))return null;
    const parts=splitPlayerInput(action.text||''),note=action.type==='direction'?action.text:parts.outOfCharacter.join('. '),text=note||parts.inCharacter,t=folded(text);
    if(!text||text.length>300||note&&requestedNpcSpeaker(note)||/^[^\p{L}]*(?:si|if)\s/iu.test(text)||shopRequest(state,offered,text)||['negation','hypothetical'].includes(notAnAct(text)))return null;
    const go=line=>({type:'free',text:line}),inside=activeArmory(state),q=state.history.purchaseOffer;
    if(inside&&q?.turn===state.history.turns&&(note||/^(?:(?:quiero |vamos a |voy a )?pag(?:ar|o|amos)(?:la|lo|las|los)?|(?:me|nos) l[oa]s? llev(?:o|amos)|l[oa]s? compr(?:o|amos)|(?:i|we)(?:'ll)? (?:pay|take it))(?: (?:por )?(?:la|el|for the) [\p{L} ]{3,30})?[.! ]*$/u.test(t.trim()))&&/\b(?:pag\w*|cobr\w*|llev\w*|compr\w*|pay|charge|take|buy)\b/u.test(t)&&!/\bcuant|how much|otr[oa]|another/u.test(t))return go('lo compro');
    const seek=/\b(?:busc(?:o|amos|ar)|necesit(?:o|amos)|quier[oe]|queremos|quisiera|looking for|look for|need|want|find)\b/u.test(t),buy=/\b(?:compr(?:o|ar|arme|arle|amos)|buy|purchase)\b/u.test(t),ask=/\b(?:cuanto|cuanta|precio|cuestan?|how much|price)\b/u.test(t);
    // A wish about somebody else ("que Oswin me dé…, luego compro una daga") stays a wish.
    if(!note&&buy&&['quote','paid'].includes(marketRequest(state,offered,text)?.marketResult))return null;
    if(!seek&&!buy&&!ask||note&&/^(?:que|haz|have|make|let|si|if)\b/u.test(t.replace(/^[^\p{L}]+/u,'')))return null;
    const sword=/\b(?:espada|espadas|espadon|mandoble|long ?swords?|swords?|broadsword)\b/u.test(t)&&!/\b(?:soldado|soldier|magic\w*|encantad\w*|plata|silver|mi espada|my sword|tu espada|your sword)\b/u.test(t);
    if(!inside&&!buy&&!ask&&/\b(?:un[oa]?s?|algun[ao]?s?|a|an|some|new) (?:[\p{L}]+ )?(?:espadas?|armas?|armaduras?|dagas?|ballestas?|hachas?|lanzas?|(?:long ?)?swords?|weapons?|armou?r|daggers?|crossbows?|axes?|spears?)\b/u.test(t))return go(state.language==='es'?'vamos a la armería':'let\'s go to the armory');
    const long=/\b(?:largas?|buenas?|long ?swords?|good|bastarda|mandoble|espadon)\b/u.test(t);
    return sword?go(state.language==='es'?'cuánto cuesta una espada '+(long?'larga':'de soldado'):'how much is a '+(long?'longsword':"soldier's sword")):note&&(buy||ask)&&/\b(?:espadas?|dagas?|alfanjes?|hachas?|lanzas?|arcos?|ballestas?|pistolas?|cotas? de malla|jubon|swords?|daggers?|cutlass|axes?|spears?|bows?|crossbows?|pistols?|mail shirt|jerkin)\b/u.test(t)?go(note.replace(/[()]/gu,' ').trim()):null;
  }
  // What was said at the counter, in the form the engine charges. Its own parsers go first; this only catches what they
  // would have left to talk, where nothing is ever bought. A dear price is still told once before it is charged.
  function tillRequest(state,offered,action){
    const vendor=activeShop(state);
    if(!vendor||state.status!=='active'||state.pendingCheck||inFight(state)||lawStop(state)||!['free','direction'].includes(action.type))return null;
    const parts=splitPlayerInput(action.text||''),note=action.type==='direction'?action.text:parts.outOfCharacter.join('. '),said=parts.inCharacter;
    if(note&&requestedNpcSpeaker(note))return null;
    const text=note||said,done=a=>a&&a.marketResult!=='unresolved'?a:null;
    // An answer that names what is missing (too little money, no such garment) stands. Only a bare "los compro" is read again.
    const answered=marketRequest(state,offered,said);
    const counter=!note&&shopPaymentRequest(state,offered,said);
    if(!note&&(shopCheckoutSequence(state,offered,said)||done(counter)||(answered&&(thingIn(said)||done(answered)))||directDealOf(state,offered,said)||typedOutfitSequence(state,offered,said)))return null;
    const last=state.history.lastExchange,fresh=last&&last.placeId===state.location.placeId&&(last.siteId??null)===(state.location.siteId??null),reply=fresh?last.reply||'':'';
    const others=npcsHere(state).filter(n=>n.id!==vendor.id).map(n=>n.name.en.split(' ')[0]);
    const wish=atTheTill(text,{note:Boolean(note),heard:(fresh?last.player||'':'')+' . '+reply,others});
    if(!wish||wish.kind==='pay'&&!wish.own&&!wish.pairs&&!wish.said&&!note&&state.history.focus&&state.history.focus!==vendor.id)return null;
    const offer=state.history.purchaseOffer,valid=offer&&offer.turn===state.history.turns&&offer.placeId===state.location.placeId&&(offer.siteId??null)===(state.location.siteId??null);
    if(counter?.keepQuote&&!wish.own&&!wish.pairs&&!wish.said)return null;
    if(valid&&wish.paid&&wish.paid<offer.items.reduce((n,x)=>n+x.qty*x.price,0)-(offer.discount||0)&&!wish.own)return null;
    // Paid a moment ago: "pago" again owes nothing. A few turns later, a price is told anew before any second charge.
    const settledAgo=[...state.history.recent].reverse().slice(0,5).findIndex(x=>/^(?:compras|pagas|compra:|you (?:purchase|buy|pay)|buy:)/u.test(folded(x.summary||'').trim())||String(x.action||'').startsWith('buy:'));
    if(!valid&&!wish.own&&settledAgo===0)return null;
    const go=line=>({type:'free',text:line}),settleUp=go(vendor.name.en+', le pago'),count=offer?.items.reduce((n,x)=>n+x.qty,0);
    if(valid&&wish.kind!=='ask'&&(!wish.said||wish.said===count)&&!wish.own)return settleUp;
    if(!wish.name)return wish.pairs?go('cuánto cuestan las botas'):null;
    const qty=Math.min(20,wish.qty||1),priced=marketRequest(state,offered,'cuánto cuestan '+(qty>1?qty+' ':'')+wish.name),total=priced?.quote?.reduce((n,x)=>n+x.qty*x.price,0);
    if(valid&&priced?.quote&&wish.kind!=='ask'&&JSON.stringify(priced.quote.map(x=>[x.id,x.good,x.qty]))===JSON.stringify(offer.items.map(x=>[x.id,x.good,x.qty])))return settleUp;
    // The keeper has just named this price, for all of them or for each.
    const heardPrices=coinAmounts(folded(reply)),told=Boolean(total)&&(heardPrices.includes(total)||heardPrices.includes(total/qty));
    // A bare "pago" with no price that fits: the keeper's own answer stands.
    if(wish.kind==='pay'&&!told&&!wish.own&&!wish.pairs&&!wish.said&&!note)return null;
    if(wish.kind==='ask'||wish.kind==='pay'&&!total||!wish.own&&(!told||settledAgo>0))return go('cuánto cuestan '+(qty>1?qty+' ':'')+wish.name);
    // Paying what the keeper has just named settles it. Coins on the counter are what the player means to spend.
    const coins=wish.paid||(told&&(wish.kind==='pay'||!wish.own)?total:null);
    return go('compro '+(qty>1?qty+' ':'')+wish.name+(coins?' por '+coins+' olas':''));
  }
  const asAct=action=>action.type==='direction'&&!requestedNpcSpeaker(action.text)&&!signalOf(action.text)&&statesAct(action.text)?{type:'free',text:action.text.replace(/[()]/gu,' ').trim()}:null;
  // Asking another person to take someone shopping is dialogue. Resolve
  // the last address before the request, not the names of the passengers.
  // An invitation stays in dialogue. Only a completed departure can
  // carry a gift. Resolve the whole list before changing the purse.
  function shoppingDeparture(state,action){
    if(action.type!=='free'||state.status!=='active'||state.pendingCheck||privateScene(state)||inFight(state)||lawStop(state)||state.history.intimate||!activeInn(state)||state.table?.items?.length)return null;
    const input=splitPlayerInput(action.text||'');
    if(input.outOfCharacter.length||/[?¿"“”«»]/u.test(input.inCharacter))return null;
    const line=folded(input.inCharacter).replace(/\*/gu,' ').replace(/\s+/gu,' ').trim();
    const trip=line.match(/^(?:(?:le doy a|le entrego a|i give|i hand) ([\p{L}’'-]+) (.{1,65}?) (?:para (?:la ropa|las compras|ropa)|for (?:clothes|shopping))(?:[.,] | y | and ))?([^.!?]{1,100}?) (?:(?:se van|salen) (?:de compras|a la tienda de ropa)|go (?:shopping|to the clothing shop)|leave to go shopping)(?:[.,] (?:me quedo aqui|las espero aqui|los espero aqui|i stay here|i wait here))?[.!]?$/u);
    if(!trip)return null;
    const [,recipient,amount,who]=trip;
    const party=state.party.companions.map(id=>state.npcs[id]);
    const resolve=name=>{
      const matches=party.filter(n=>Object.values(n.name).some(v=>[folded(v),folded(v).split(' ')[0]].includes(name)));
      return matches.length===1?matches[0]:null;
    };
    const count=/^(?:las tres|los tres|all three of them)$/u.test(who)?3:/^(?:las dos|los dos|both of them)$/u.test(who)?2:0;
    const group=count?party:who.split(/, (?:and )?| y | and /u).map(resolve);
    if(!count&&group.length<2)return null;
    const lead=recipient&&resolve(recipient),bits=recipient?exactCoins(amount):0;
    const here=npcsHere(state);
    if((count&&party.length!==count)||group.some(n=>!n?.met||!here.includes(n)||n.offDuty)||new Set(group).size!==group.length||
       (recipient&&(!group.includes(lead)||!bits))||resting(state).length)
      return {error:{es:'No pude confirmar el grupo o la entrega. La bolsa no cambió.',en:'I could not confirm the group or handover. Your purse is unchanged.'}};
    if(bits>state.purse.bits)return {error:{es:'No tienes suficiente para la entrega. El grupo sigue aquí.',en:'You do not have enough for the handover. The group is still here.'}};
    return {group,lead,bits};
  }
  function settleShoppingDeparture(state,{group,lead,bits,error}){
    const next=structuredClone(state),es=state.language==='es';
    let fact=error;
    if(!error){
      if(bits){
        next.purse.bits-=bits;
        settlePurseCoins(state,next);
      }
      const words=partingWords(state,'shopping',group);sendAway(next,group,partingSpot(state,group,words),words);
      // A hired guide comes back with the others, not on a separate shift.
      for(const n of group)next.npcs[n.id].offDuty.stays=true;
      const list=(lang,and)=>group.slice(0,-1).map(n=>n.name[lang]).join(', ')+and+group.at(-1).name[lang];
      fact={
        es:(bits?'Le entregas '+dealMoney(bits,'es')+' a '+lead.name.es+' para las compras. ':'')+list('es',' y ')+' salen de compras. Te quedas en la posada.',
        en:(bits?'You give '+lead.name.en+' '+dealMoney(bits,'en')+' for shopping. ':'')+list('en',' and ')+' go shopping. You stay at the inn.'
      };
    }
    next.history.turns++;
    return localReceipt(state,next,'shopping:depart',{fact,label:es?'Salida de compras':'Shopping trip'},'look','local-shopping');
  }
  // Where they will be found again: indoors, right there; gone off together from the street, at the inn they share.
  const sharedInnSpot=state=>state.lodging?.innId&&state.lodging.placeId===state.location.placeId?[state.location.placeId,state.lodging.siteId||'','at:'+state.lodging.innId].join('|').slice(0,240):null;
  const partingWords=(state,text,group)=>{const last=state.history.lastExchange,previous=last&&sameSpot(state,last)?last.reply||'':'';return group.length>1&&eveningMeeting(text,state.time.elapsedMinutes)===null&&eveningMeeting(previous,state.time.elapsedMinutes)!==null?text+' '+previous:text;};
  const partingSpot=(state,group,text='')=>eveningMeeting(text,state.time.elapsedMinutes)!==null?sharedInnSpot(state)||spotOf(state):/\b(?:compras|shopping|tarde libre|afternoon off|por su cuenta|on their own)\b/u.test(folded(text))?null:spotOf(state);
  // Who can simply turn up: companions away in this town, and people of this save who are about in it and tied to no post.
  const comeBack=state=>Object.values(state.npcs).filter(n=>n.met&&!n.unnamed&&!n.shopKind&&n.status!=='gone'&&n.status!=='away'&&n.placeId===state.location.placeId&&!npcsHere(state).some(x=>x.id===n.id)&&(n.status==='companion'?!n.offDuty||n.offDuty.placeId===state.location.placeId:n.saveLocal&&!hasLocalRoutine(state,n)));
  // One of a companion's family coming out alone has its own act (storyJoin). In a group, they come along the same way.
  const family=(state,n)=>n.status==='present'&&ofTheHouse(state,n)&&(state.history.sceneApart||[]).includes(n.id);
  function joinHere(state,people){
    const kin=people.filter(n=>family(state,n));bringBack(state,people);
    for(const n of people)placeNpc(state,n.id,state.location.placeId,state.location.siteId);
    for(const n of kin)if(state.party.companions.length<LIMITS.companions)applyEffects(state,[{type:'recruit',npc:n.id},{type:'npc_memory',npc:n.id,text:'Went out with the player.'}],state.history.turns,scenarioOf(state),[]);
  }
  const joinedNames=(people,l)=>people.length>1?people.slice(0,-1).map(n=>textOf(n.name,l)).join(', ')+(l==='es'?' y ':' and ')+textOf(people.at(-1).name,l):textOf(people[0].name,l);
  function settleMeeting(state,group){
    const next=structuredClone(state),people=group.map(n=>next.npcs[n.id]),many=people.length>1;joinHere(next,people);next.history.turns++;
    return localReceipt(state,next,'party:meet',{label:textOf({en:'Correct who is here',es:'Corrige quién está aquí'},state.language),fact:{en:joinedNames(people,'en')+(many?' are':' is')+' here with you now.',es:joinedNames(people,'es')+(many?' ya están':' ya está')+' aquí contigo.'}},'look','local-meeting');
  }
  // A plain named group reunion is an engine receipt, not a fresh invitation for the GM to redirect the player.
  function settleNamedMeeting(state,group){
    const next=structuredClone(state),near=new Set(comeBack(state).map(n=>n.id)),present=new Set(npcsHere(state).map(n=>n.id));
    const ready=[],blocked=[];
    for(const n of group){
      if(present.has(n.id))continue;
      const at=n.offDuty?.appointment?n.offDuty:null;
      if(!near.has(n.id)){
        const place=world.entry(n.offDuty?.placeId||n.placeId)?.title;
        blocked.push({en:n.name.en+(place?' is not available here (last known place: '+place.en+').':' is not available here.'),es:n.name.es+(place?' no está disponible aquí (último lugar conocido: '+place.es+').':' no está disponible aquí.')});
      }else if(at?.spot&&at.spot!==spotOf(state)){
        const venue=next.npcs[at.spot.split('|').at(-1).replace(/^at:/u,'')]?.venueName;
        blocked.push({en:n.name.en+' is due to meet you at '+(venue?.en||'the agreed meeting place')+', not here.',es:n.name.es+' tiene la cita en '+(venue?.es||'el lugar acordado')+', no aquí.'});
      }else if(at&&at.until>state.time.elapsedMinutes){
        const c=clockOf({...state,time:{...state.time,elapsedMinutes:at.until}}).time,h=String(c.hour).padStart(2,'0')+':'+String(c.minute).padStart(2,'0');
        blocked.push({en:n.name.en+' is not due until '+h+'. You can wait for the agreed meeting.',es:n.name.es+' no llega hasta la hora acordada, '+h+'. Puedes esperar a la cita.'});
      }else ready.push(next.npcs[n.id]);
    }
    joinHere(next,ready);
    const here=group.filter(n=>present.has(n.id)||ready.some(x=>x.id===n.id));
    const fact={en:[],es:[]};
    if(here.length){const many=here.length>1;fact.en.push(joinedNames(here,'en')+(many?' are':' is')+' here with you now.');fact.es.push(joinedNames(here,'es')+(many?' ya están':' ya está')+' aquí contigo.');}
    for(const line of blocked)for(const l of ['en','es'])fact[l].push(line[l]);
    delete next.history.requestStall;
    next.history.turns++;
    return localReceipt(state,next,'party:meet',{label:state.language==='es'?'Reunirse con el grupo':'Meet the group',fact:{en:fact.en.join(' '),es:fact.es.join(' ')}},'look','local-meeting');
  }
  const keeperNow=state=>activeInn(state)||publicKeeper(state);
  const moved=(state,kind,npc,bits,turn)=>logMove(state,kind,npc,bits,turn,clockOf(state).dayOfStory);
  const wageUntil=(state,row,l)=>row.until==null?'':(l==='es'?', hasta el día ':', until day ')+(clockOf(state).dayOfStory+daysLeft(state,row));
  // "(hoy le pagué a Didi y a Merit un mes de trabajo)": put on record, never charged again.
  function settleWagePaid(state,note,x){
    const next=structuredClone(state),turn=++next.history.turns,t=folded(note),people=Object.values(next.npcs).filter(n=>n.met&&!n.unnamed&&namesIn(t,n)),label={en:'Wages paid',es:'Sueldos pagados'};
    const rows=people.map(n=>setWage(next,n,{...x,bits:x.bits||Number(/^Received ([1-9]\d*) Bits from the player/u.exec((n.memory||[]).findLast(m=>/^Received [1-9]\d* Bits from the player/u.test(m.text))?.text||'')?.[1])||null},turn));
    const each=l=>rows.map(r=>textOf(r.name,l)+(r.bits?' ('+coinMoney(r.bits,l)+')':'')).join(', '),end=l=>wageUntil(next,rows[0],l);
    const fact=rows.length?{en:'On record in your accounts: work paid to '+each('en')+end('en')+'. Nothing was charged now.',es:'Anotado en tus cuentas: trabajo pagado a '+each('es')+end('es')+'. Ahora no se cobró nada.'}
      :{en:'Whom did you pay? Write it with their name: (I paid Name one month of work).',es:'¿A quién le pagaste? Escríbelo con su nombre: (le pagué a Nombre un mes de trabajo).'};
    return localReceipt(state,next,'wages:note',{label:textOf(label,state.language),fact},'pay','local-wages');
  }
  function settleTab(state,note,{set,cover}){
    const next=structuredClone(state),turn=++next.history.turns,here=keeperNow(next),named=Object.values(next.npcs).filter(n=>n.met&&!n.unnamed&&namesIn(folded(note),n)),who=named.find(n=>n.shopKind)||named[0]||here,out={en:[],es:[]},say=(en,es)=>{out.en.push(en);out.es.push(es);};
    const M=(n,l)=>coinMoney(n,l),label={en:'Account with a keeper',es:'Cuenta a tu favor'};
    if(set&&!who)say('With whom is that credit? Write, for example: (I have 70 Bits of credit with the innkeeper’s name).','¿Con quién es ese crédito? Escribe, por ejemplo: (tengo 70 Olas de crédito con el nombre de quien atiende).');
    else if(set&&setTab(next,who,set,turn,LIMITS)){moved(next,'credit',who,set,turn);say('Written down: '+M(set,'en')+' in your favor with '+who.name.en+'. What you order from them comes out of it first.','Queda anotado: '+M(set,'es')+' a tu favor con '+who.name.es+'. Lo que le pidas sale primero de ahí.');}
    if(cover){
      const holder=who&&tabWith(next,who.id)?who:here&&tabWith(next,here.id)?here:null,t=next.table&&holder&&next.table.venue===holder.id?next.table:null;
      if(holder){
        const served=(t?.served||[]).filter(d=>!d.tab),spent=tableTotal(served),before={purse:{...next.purse}},x=payFromTab(next,holder.id,spent,{limits:LIMITS});
        if(x){reconcilePurseCoins(before,next);moved(next,'spent',holder,x.used,turn);for(const d of served)d.tab=true;say('Put right: '+M(x.used,'en')+' back in your purse. '+tabText({...x,rest:0},coinMoney,'en'),'Corregido: vuelven '+M(x.used,'es')+' a tu bolsa. '+tabText({...x,rest:0},coinMoney,'es'));}
        else if(t?.items.length)say('What is on order goes to that account when it reaches the table: nothing leaves your purse.','Lo que está pedido sale de esa cuenta cuando llegue a la mesa: no se toca tu bolsa.');
        else if(!set)say('It will be so: what you order from '+holder.name.en+' comes out of your '+M(tabWith(next,holder.id).bits,'en')+' in credit.','Así será: lo que le pidas a '+holder.name.es+' sale de tus '+M(tabWith(next,holder.id).bits,'es')+' de crédito.');
      }else if(!set)say('The game has no credit of yours on record'+(here?' with '+here.name.en:'')+', so it would charge your purse. Write how much there is and it is kept: (I have 70 Bits of credit with '+(here?here.name.en.split(' ')[0]:'their name')+').','El juego no tiene anotado ningún crédito tuyo'+(here?' con '+here.name.es:'')+', así que cobraría de tu bolsa. Escribe cuánto te queda y lo guarda: (tengo 70 Olas de crédito con '+(here?here.name.es.split(' ')[0]:'su nombre')+').');
    }
    return localReceipt(state,next,'tab:note',{label:textOf(label,state.language),fact:{en:out.en.join(' '),es:out.es.join(' ')}},'pay','local-tab');
  }
  // Something was paid to a keeper who holds money of the player's: it comes out of that first.
  // Only what that person sells: food, a room, a service. A wager, a tip, a gift, a passage or a debt is the purse's.
  function coverByTab(before,next,selected){
    if(!before.tabs?.length&&!next.tabs?.length||!selected||selected.tab||/^(?:buy:goods|travel|voyage|bank|holding|debt|ship):/u.test(selected.id))return null;
    const sold=(selected.outcome?.effects||[]).filter(e=>e.type==='bits'&&e.delta<0&&['purchase','service','lodging','private-room-rental'].includes(e.why)).reduce((n,e)=>n-e.delta,0),spent=Math.min(sold,before.purse.bits-next.purse.bits);
    const host=activeInn(before)||activeInn(next)||publicKeeper(before),seller=selected.npc&&!selected.id.startsWith('meal:')&&next.npcs[selected.npc]?.shopKind?selected.npc:host?.id;
    if(!seller||spent<=0||!tabWith(next,seller))return null;
    const was={purse:{...next.purse}},x=payFromTab(next,seller,spent,{limits:LIMITS});if(x)reconcilePurseCoins(was,next);return x;
  }
  function tabActions(state,add){
    for(const t of state.tabs||[]){const n=state.npcs[t.npc];if(!n||!npcsHere(state).some(x=>x.id===n.id)&&keeperNow(state)?.id!==n.id)continue;
      add({id:'tab:take:'+n.id,kind:'pay',npc:n.id,quiet:true,tab:{take:t.bits},minutes:2,available:true,reason:null,label:{en:'Ask '+n.name.en+' for your credit back ('+checkoutMoney(t.bits,'en')+')',es:'Pide a '+n.name.es+' tu crédito de vuelta ('+checkoutMoney(t.bits,'es')+')'},outcome:{text:{en:n.name.en+' counts out '+checkoutMoney(t.bits,'en')+' and closes your account.',es:n.name.es+' te cuenta '+checkoutMoney(t.bits,'es')+' y cierra tu cuenta.'},effects:[{type:'credit_back',npc:n.id,bits:t.bits}]}});}
  }
  // "Le dejo 1 Ancla a cuenta para las próximas comidas"
  function depositSaid(state,text){
    const bits=readDeposit(text),n=bits&&(npcsHere(state).find(x=>x.met&&x.shopKind&&namesIn(folded(text),x))||keeperNow(state));if(!n||![null,undefined,false,'speech'].includes(notAnAct(text)))return null;
    const ok=bits<=state.purse.bits;return {id:'tab:add:'+n.id+':'+bits,kind:'pay',npc:n.id,minutes:2,price:bits,tab:{add:bits},available:true,reason:null,label:{en:'Leave '+checkoutMoney(bits,'en')+' on account with '+n.name.en,es:'Deja '+checkoutMoney(bits,'es')+' a cuenta con '+n.name.es},
      outcome:ok?{text:{en:'You leave '+checkoutMoney(bits,'en')+' with '+n.name.en+', on account for what is to come.',es:'Le dejas '+checkoutMoney(bits,'es')+' a '+n.name.es+', a cuenta de lo que venga.'},effects:[{type:'bits',delta:-bits,why:'payment'}]}:{text:{en:'Your purse does not hold that much. Nothing changes hands.',es:'Tu bolsa no tiene tanto. No se entrega nada.'},effects:[]}};
  }
  function settleKnownAs(state,about){
    const next=structuredClone(state);next.history.turns++;for(const [id,g] of about)next.npcs[id].knownAs=g;
    const say=l=>[...about].map(([id,g])=>textOf(next.npcs[id].name,l)+(l==='es'?g==='f'?' es mujer':' es hombre':g==='f'?' is a woman':' is a man')).join('; ');
    return localReceipt(state,next,'party:known-as',{label:textOf({en:'Correct somebody’s description',es:'Corrige la descripción de alguien'},state.language),fact:{en:'Noted for this whole save: '+say('en')+'. The GM will be told every time.',es:'Anotado para toda esta partida: '+say('es')+'. La DM lo tendrá delante cada vez.'}},'look','local-known-as');
  }
  function settleParting(state,group,note=''){
    const next=structuredClone(state),people=group.map(n=>next.npcs[n.id]),many=people.length>1,join=(l,and)=>people.length>1?people.slice(0,-1).map(n=>textOf(n.name,l)).join(', ')+and+textOf(people.at(-1).name,l):textOf(people[0].name,l);
    const words=partingWords(state,note,people);sendAway(next,people,partingSpot(state,people,words),words);for(const n of people)if(n.status==='companion')next.npcs[n.id].offDuty.stays=true;
    const with_=npcsHere(next).filter(n=>n.status==='companion'),party=people.some(n=>n.status==='companion');
    const w=l=>with_.map(n=>textOf(n.name,l)).join(', ');
    next.history.turns++;
    return localReceipt(state,next,'party:part',{label:textOf({en:'Correct who is here',es:'Corrige quién está aquí'},state.language),fact:{
      en:'Corrected: '+join('en',' and ')+(many?' are':' is')+' not with you now.'+(party?' '+(many?'They are':join('en',''))+(many?'':' is')+' still in your party and will be back when you call for them or meet them again.':'')+(with_.length?' With you: '+w('en')+'.':' You are on your own.'),
      es:'Corregido: '+join('es',' y ')+' no '+(many?'están':'está')+' contigo ahora.'+(party?' '+(many?'Siguen':'Sigue')+' en tu grupo y '+(many?'vuelven':'vuelve')+' cuando '+(many?'los llames o se reúnan':'lo pidas o se reúnan')+'.':'')+(with_.length?' Contigo: '+w('es')+'.':' Vas por tu cuenta.')}},'look','local-parting');
  }
  function shoppingInvitation(state,action){
    if(action.type!=='free'||state.status!=='active'||state.pendingCheck||inFight(state)||lawStop(state))return null;
    const line=folded(splitPlayerInput(action.text||'').inCharacter);
    // Orders directed at the group can contain the very same destination
    // that would move the player. Keep "take us" and "let's go" as travel.
    const others=/\b(?:vayan(?:se)?|vete|ve|pueden ir|puedes ir|podrian ir|podrias ir|go|head|you can go|could you go|can you go)\b[^.!?;*]{0,64}?\b(?:a la (?:tienda de ropa|sastreria|zapateria)|de compras|to the (?:clothing (?:shop|store)|tailor|shoe shop)|shopping)\b/u.exec(line);
    if(others&&!/\b(?:conmigo|con nosotros|with me|with us|vamos a|voy a|let['’]s|we (?:go|head)|i (?:go|head)|we (?:can |should )?go|(?:can|could|shall) we|i want to|we want to)\b/u.test(line)){
      const before=line.slice(0,others.index);
      const named=npcsHere(state).filter(n=>n.status==='companion'&&namesIn(before,n));
      if(named.length||/^(?:vayan|vayanse|vete|ve|pueden|puedes|podrian|podrias|you|can you|could you)\b/u.test(others[0])||
         /\b(?:you (?:three|two)|the girls|they|i stay here|i wait here)\b/u.test(line)){
        const n=named.length===1?named[0]:null;
        return {to:n?{id:n.id,name:textOf(n.name,state.language),greeting:false}:null};
      }
    }
    const ask=/\b(?:llevarias|llevarian|llevate|llevense|lleva|llevale|llevala[s]?|llevalo[s]?|(?:puedes|podrias|pueden|podrian) llevar(?:te|se|la[s]?|lo[s]?)?|acompanarias|acompana|(?:would|could|will|can) you (?:please )?(?:take|bring|go with|accompany)|take|bring)\b[^.!?;*]{0,80}?\b(?:de compras|a (?:comprar|buscar|elegir|la tienda de)|shopping|to (?:buy|shop for|pick out|the tailor|the clothing (?:shop|store)))\b/u.exec(line);
    if(!ask||!clothingWords.test(line)&&!/\b(?:shopping|de compras|zapatos?|shoes?)\b/u.test(line))return null;
    const before=line.slice(0,ask.index);
    if(/\b(?:i(?:'ll| will)?|we(?:'ll| will)?|let me|no|don't|do not|not|never|nunca|ni|me|nos)\s*$/u.test(before)||
       /\b(?:take|bring) (?:me|us)\b|\blleva(?:te)? a (?:mi|nosotros)\b/u.test(ask[0]))return null;
    const cast=npcsHere(state).filter(n=>n.met||n.status==='companion');
    const last=before.split(/[*"“”«».!?;\n]/u).map(x=>x.trim()).filter(Boolean).at(-1)||'';
    const address=resolveNamedAddress(last,cast,state.language);
    const looked=[...before.matchAll(/\b(?:miro a|me vuelvo hacia|me dirijo a|le digo a|le pido a|i look at|i turn to|i ask|i tell) ([^*"“”«».!?;\n]{1,85})/gu)].at(-1)?.[1];
    const targets=looked?cast.filter(n=>namesIn(looked,n)):cast;
    const love=/\b(?:mi amor|carino|amor mio|my love|darling|sweetheart)\b/u.test(last);
    const partners=love?targets.filter(n=>isCouple(bondOf(state,n))):[];
    const named=targets.filter(n=>!namesIn(line.slice(ask.index),n));
    const person=address?cast.find(n=>n.id===address.id):
      partners.length===1?partners[0]:
      looked&&named.length===1?named[0]:
      !looked&&!love?cast.find(n=>n.id===state.history.focus&&!n.shopKind):null;
    return {to:person?{id:person.id,name:textOf(person.name,state.language),greeting:false}:null};
  }
  function isLocalMarket(state,action,catalog=[]){
    if(shoppingInvitation(state,action))return false;
    if(['free','direction'].includes(action.type)&&state.status==='active'&&!state.pendingCheck){
      state=syncLiving(world,structuredClone(state),clockOf(state));expireRoom(state);
      const off=setOff(state,affordances(state,catalog),action);if(off){if(off.leave)stepOut(state);action=off.action;}else action=asAct(action)||action;
      if(giftRequest(state,affordances(state,catalog),action.text||''))return false;
      action=tillRequest(state,affordances(state,catalog),action)||armsRequest(state,affordances(state,catalog),action)||action;
    }
    if(action.type==='free'){
      const input=splitPlayerInput(action.text||'');
      if(input.outOfCharacter.length||state.status!=='active'||state.pendingCheck)return false;
      const offered=affordances(state,catalog);return Boolean(namedDiscoveryRequest(state,offered,input.inCharacter)||shopCheckoutSequence(state,offered,input.inCharacter)||shopPaymentRequest(state,offered,input.inCharacter)||shopRequest(state,offered,input.inCharacter));
    }
    if(action.type!=='choice'||!(/^(?:buy:|shop:)/u.test(action.choiceId||'')))return false;
    state=syncLiving(world,structuredClone(state),clockOf(state));expireRoom(state);
    return affordances(state,catalog).some(a=>a.id===action.choiceId&&(a.kind==='buy'||a.shopVerb)&&a.available&&a.outcome?.text);
  }
  // A private note that puts the clock back. Local: no narrator call and no cost.
  function clockRequest(state,action){
    if(state.status!=='active'||!['free','direction'].includes(action.type))return null;
    const input=splitPlayerInput(action.text||'');
    if(action.type==='free'&&!input.oocOnly)return null;
    const note=input.oocOnly?input.outOfCharacter.join(' . '):input.inCharacter;
    const read=readClockCorrection(note,state.time.elapsedMinutes);
    return read&&{...read,note};
  }
  const isLocalClock=(state,action)=>Boolean(clockRequest(state,action));
  function settleClock(state,action){
    const {minutes,refused,note}=clockRequest(state,action),next=structuredClone(state),turn=state.history.turns+1,lang=state.language;
    next.history.turns=turn;
    let fact;
    if(refused)fact={en:'The clock can only go back up to twelve hours, and never before your story began. It stays as it was.',es:'El reloj solo puede retroceder hasta doce horas, y nunca antes del comienzo de tu historia. Se queda como estaba.'};
    else{
      rewindClock(next,minutes);
      const home=sentHome(note,physicallyHere(state),null,{note:true});sendHome(next,home.map(n=>n.id),note);
      const t=clockOf(next).time,at=String(t.hour).padStart(2,'0')+':'+String(t.minute).padStart(2,'0');
      const names=home.map(n=>textOf(n.name,lang)).join(', ');
      fact={en:'Clock corrected: it is '+at+'. Any later hour mentioned before was a mistake. Everything that happened still stands.'+(names?' '+names+' went home and will return.':''),
        es:'Reloj corregido: son las '+at+'. Cualquier hora más tardía mencionada antes fue un error. Todo lo que pasó sigue en pie.'+(names?' '+names+' se fue a su casa y volverá.':'')};
      syncLiving(world,next,clockOf(next));
      next.history.outcomes=[...(next.history.outcomes||[]),{turn,placeId:next.location.placeId,siteId:next.location.siteId,text:{en:fact.en.slice(0,LIMITS.outcomeText),es:fact.es.slice(0,LIMITS.outcomeText)}}].slice(-LIMITS.outcomes);
      next.history.recent.push({turn,action:'clock',summary:fact[lang].slice(0,200)});
      if(next.history.recent.length>LIMITS.recentTurns){const old=next.history.recent.shift();if(old.action!=='ooc')next.history.summary=(next.history.summary+' ['+old.turn+'] '+old.summary).slice(-LIMITS.summary);}
    }
    validateState(next,world);
    const choices=suggestedActions(affordances(next).filter(a=>a.available),[],next.history.focus).map(a=>({id:a.id,label:textOf(a.label,lang)}));
    return {state:next,response:{turn,language:lang,narration:fact[lang],speaker:null,speech:[],action:{id:'clock',kind:'clock',label:lang==='es'?'Corregir el reloj':'Correct the clock'},check:null,delta:{...summarizeDelta(state,next),minutes:0},choices,lore:[],clock:clockOf(next),status:next.status,checkpoint:next.checkpoint||null},record:{narrator:'local-clock',affordance:'clock',rejected:[],calls:[],dice:[]},checkpoint:null};
  }
  function isLocalBanking(state,action){return action.type==='choice'&&bankChoice(action.choiceId)}
  const lang0=s=>s.language;
  const COIN_NO={already:{en:'That exchange is already in your purse.',es:'Ese cambio ya está en tu bolsa.'},missing:{en:'I need both sides of the exchange. Write, for example: (change 2 Orsals for 10 Anchors, 50 Tides and 500 Bits). Your purse is as it was.',es:'Me faltan los dos lados del cambio. Escribe, por ejemplo: (cambia 2 Orsales por 10 Anclas, 50 Mareas y 500 Olas). Tu bolsa quedó como estaba.'},uneven:{en:'The two sides are not worth the same. Your purse is as it was.',es:'Los dos lados no valen lo mismo. Tu bolsa quedó como estaba.'},absent:{en:'You do not carry those exact coins. Your purse is as it was.',es:'No llevas esas monedas exactas. Tu bolsa quedó como estaba.'}};
  function settleCoins(state,x,coins,no=null){
    const next=structuredClone(state),turn=state.history.turns+1;next.history.turns=turn;if(coins)next.purse.coins=coins;
    return localReceipt(state,next,'coins:repair',{label:textOf({en:'Put the coins right',es:'Corrige las monedas'},state.language),fact:no||exchangeText(x)},'banking','local-coins');
  }
  // An order, and what follows from it the same day: the ship that leaves to trade says where it is going.
  function orderShip(next,id,turn){
    const done=applyBanking(world,next,id,turn,LIMITS);if(done.error||!/^holding:ship:(?:trade|recall):/u.test(id))return done;
    const news=runMasters(world,next,turn,[],kindOf,{limits:LIMITS,money:coinMoney}),h=next.holdings.list.find(q=>q.id===id.split(':')[3]),leg=h?.ship?.run?.leg;
    const more=news||(leg&&id.includes(':trade:')?{en:'First port: '+world.entry(leg.to).title.en+', in '+leg.days+(leg.days===1?' day.':' days.'),es:'Primer puerto: '+world.entry(leg.to).title.es+', en '+leg.days+(leg.days===1?' día.':' días.')}:null);
    return more?{...done,fact:{en:done.fact.en+' '+more.en,es:done.fact.es+' '+more.es}}:done;
  }
  // On arrival the captain sells whatever has a fair price here.
  function sellHold(next,hid,loaded,turn,turnCosts=0){
    const h=next.holdings.list.find(q=>q.id===hid),before=next.purse.bits;let spent=0;
    for(const c of holdingsView(world,next).list.find(q=>q.id===hid)?.ship?.cargo||[])if(c.saleBits>c.costBits/2&&!applyBanking(world,next,'holding:ship:unload:'+hid+':'+c.id+':'+c.lots,turn,LIMITS).error)spent+=c.costBits;
    // The crew is paid on the quay, out of what the cargo fetched.
    const got=next.purse.bits-before,wages=Math.min(h.ship.wages||0,got),fed=turnCosts;if(wages){const bits=h.ship.wages;if(bits<=got)applyBanking(world,next,'holding:ship:wages:'+hid+':purse',turn,LIMITS);}
    const crew=h.ship.wages?0:wages,net=got-spent-crew-fed,left=h.ship.cargo;
    const say=l=>[loaded.length?(l==='es'?'Se cargó: ':'Loaded: ')+cargoLine(loaded,l)+'.':'',got?(l==='es'?'Vendido al llegar: ':'Sold on arrival: ')+coinMoney(got,l)+(l==='es'?', a tu bolsa. '+(crew?'Sueldos del viaje, ya pagados: '+coinMoney(crew,l)+'. ':'')+(net>=0?'Ganancia limpia: ':'Pérdida: '):', to your purse. '+(crew?'Wages of the voyage, already paid: '+coinMoney(crew,l)+'. ':'')+(net>=0?'Clean profit: ':'Loss: '))+coinMoney(Math.abs(net),l)+'.':'',left.length?(l==='es'?'Queda en la bodega: ':'Still in the hold: ')+cargoLine(left,l)+'.':''].filter(Boolean).join(' ');
    return {en:say('en'),es:say('es')};
  }
  function settleBanking(state,action){
    const next=structuredClone(state),turn=state.history.turns+1,lang=state.language;
    next.history.turns=turn;
    const result=orderShip(next,action.choiceId,turn);
    if(result.error)throw new TurnError(result.error,'Reckoners transaction refused',422);
    return localReceipt(state,next,action.choiceId,result,'banking','local-reckoners');
  }
  // How near somebody is, for what shared life earns. Atlas people keep their own hearts: no affection from time alone.
  const closenessOf=s=>n=>({companion:n.status==='companion',partner:['together','engaged','married'].includes(bondOf(s,n)?.stage),affection:Boolean(n.saveLocal||!npcIdentity(n))});
  // Days let go by. From the panel, or as a private note, the engine tells them at no cost. Written in the story, the GM does.
  function downtimeAsk(state,action){
    if(state.status!=='active')return null;
    if(action.type==='choice'){const ask=downtimeChoice(action.choiceId);return ask&&{...ask,people:daysPeople(state),local:true};}
    if(!['free','direction'].includes(action.type)||state.pendingCheck||inFight(state)||lawStop(state))return null;
    const input=splitPlayerInput(action.text||''),note=action.type==='direction'||input.oocOnly;
    const ask=readDowntime(action.type==='direction'?action.text:input.oocOnly?input.outOfCharacter.join('. '):input.inCharacter,daysPeople(state));
    if(!ask)return null;ask.people=daysPeople(state);
    // Written in the story but impossible here: the engine says why, for free.
    return {...ask,local:note||Boolean(planDowntime(world,state,ask).reason)};
  }
  // Company for those days: whoever travels with the player, and anybody met who is here now.
  const daysPeople=s=>Object.values(s.npcs).filter(n=>n.met&&n.status==='companion'&&!n.companionSeparated).concat(npcsHere(s).filter(n=>n.met&&n.status!=='companion')).slice(0,20);
  const isLocalDowntime=(state,action)=>Boolean(downtimeAsk(state,action)?.local);
  const downtimeStep=(state,ask,chance=[])=>{const plan=drawDays(world,state,planDowntime(world,state,ask),{companions:daysPeople(state).filter(n=>n.status==='companion'),chance});return {id:'downtime:'+(ask.until||ask.days)+':'+ask.what,kind:'downtime',plan,minutes:plan.minutes,label:{en:'Let the days go by',es:'Deja pasar los días'},outcome:{text:null,effects:plan.reason?[]:[{type:'downtime',plan}]}};};
  // The scene of days ago is over: nobody is still waiting for an answer, and no meal, price or shop counter is left open.
  function closeDays(next){
    if(next.history.storyPlace&&!privateScene(next))delete next.history.storyPlace;
    if(!privateInterior(next)||next.lodging?.inside)stepOut(next);
    next.history.sceneApart=storyFolk(next);next.history.focus=null;next.history.lastExchange=null;
    delete next.history.deal;delete next.history.purchaseOffer;delete next.history.sellOffer;delete next.table;
    expireRoom(next);
  }
  const DOWNTIME_NO={busy:{en:'Finish what is going on first. The clock stays as it was.',es:'Primero termina lo que está pasando. El reloj se queda como estaba.'},law:{en:'The law is waiting for your answer. The clock stays as it was.',es:'La ley espera tu respuesta. El reloj se queda como estaba.'},no_bed:{en:'There is nowhere here to stay for days. Go to a town first. The clock stays as it was.',es:'Aquí no hay dónde quedarse varios días. Ve antes a una población. El reloj se queda como estaba.'},purse:{en:'Your purse does not cover a bed for the night. You can let the days go by working: bed and board are included.',es:'Tu bolsa no alcanza para una cama. Puedes dejar pasar los días trabajando: incluye cama y comida.'},debt:{en:'What you owe is due within the hour. The clock stays as it was.',es:'Lo que debes vence en menos de una hora. El reloj se queda como estaba.'},mastered:{en:'Practice has given all it can in that skill.',es:'En esa habilidad, la práctica ya dio todo lo que puede dar.'},nobody:{en:'That person is not here to share those days.',es:'Esa persona no está aquí para pasar esos días contigo.'},no_feast:{en:'No feast is near.',es:'No hay ninguna fiesta cerca.'}};
  function settleDowntime(state,ask,{fate=[],luck=[],chance=[]}={}){
    state=syncLiving(world,structuredClone(state),clockOf(state));expireRoom(state);
    const next=structuredClone(state),turn=state.history.turns+1,lang=state.language,step=downtimeStep(state,ask,chance),plan=step.plan;
    next.history.turns=turn;
    if(plan.reason){if(ask.choice)throw new TurnError('downtime_unavailable',plan.reason,422);return localReceipt(state,next,'downtime:none',{fact:DOWNTIME_NO[plan.reason]||DOWNTIME_NO.busy,label:textOf(step.label,lang)},'downtime','local-downtime');}
    applyResolvedStep(state,next,step,step.outcome.effects,plan.minutes,turn,scenarioOf(state),[],{});
    closeDays(next);
    const accounts=[runShareOuts(next,turn,fate,{limits:LIMITS,money:coinMoney}),runHoldings(next,turn,luck,{limits:LIMITS,money:coinMoney}),runMasters(world,next,turn,luck,kindOf,{limits:LIMITS,money:coinMoney})].filter(Boolean),told=downtimeText(plan,coinMoney);
    syncLiving(world,next,clockOf(next));
    return localReceipt(state,next,step.id,{fact:{en:[told,...accounts].map(x=>x.en).join('\n\n'),es:[told,...accounts].map(x=>x.es).join('\n\n')},label:textOf(step.label,lang)},'downtime','local-downtime');
  }
  function isMealReview(state,action){
    if(state.status!=='active'||state.pendingCheck||!['free','direction'].includes(action.type))return false;
    const input=splitPlayerInput(action.text||'');
    const note=action.type==='direction'?action.text:input.oocOnly?input.outOfCharacter.join(' '):'';
    return /^(?:corrige el cobro duplicado de la comida|reverse the duplicate meal charge)[.!]?$/u.test(folded(note).trim());
  }
  function settleMealCorrection(state,review,here,entries){
    const next=structuredClone(state),es=state.language==='es';
    const bits=entries?entries.reduce((sum,x)=>sum+x.bits,0):review&&here?disputedDebit(state):0;
    let fact;
    if(bits&&state.purse.bits+bits<=LIMITS.bits){
      next.purse.bits+=bits;
      settlePurseCoins(state,next);
      if(here){
        for(const debit of entries||[null]){
          const i=next.table.served.findLastIndex(d=>!debit||d.name===debit.name&&d.qty===1&&d.price===debit.bits);
          if(i>=0)next.table.served.splice(i,1);
        }
        dropMeal(next);
        if(next.table&&!next.table.served.length&&!next.table.items.length&&!next.table.menu)delete next.table;
      }
      fact={en:'Meal charge reversed. '+bits+' Bits returned. The original payment stands.',
        es:'Cobro duplicado de comida corregido. Recuperas '+bits+' Olas. El pago original sigue vigente.'};
    }else if(here&&dropMeal(next)){
      fact={en:'Pending meal removed. No coins changed hands.',es:'Retiré la comida pendiente. La bolsa no cambió.'};
    }else if(review){
      fact={en:'I could not verify two meal charges here. No coins changed hands.',
        es:'No pude comprobar dos cobros de comida aquí. La bolsa no cambió.'};
    }else return null;
    next.history.turns++;
    return localReceipt(state,next,'table:review',{fact,label:es?'Revisar cobro de comida':'Review meal charge'},'table','local-table');
  }
  function localReceipt(state,next,id,result,kind,source){
    const turn=next.history.turns,lang=state.language;
    next.history.outcomes=[...(next.history.outcomes||[]),{turn,placeId:next.location.placeId,siteId:next.location.siteId,text:{en:result.fact.en.slice(0,LIMITS.outcomeText),es:result.fact.es.slice(0,LIMITS.outcomeText)}}].slice(-LIMITS.outcomes);
    next.history.recent.push({turn,action:id,summary:result.fact[lang].slice(0,200)});
    if(next.history.recent.length>LIMITS.recentTurns){const old=next.history.recent.shift();if(old.action!=='ooc')next.history.summary=(next.history.summary+' ['+old.turn+'] '+old.summary).slice(-LIMITS.summary);}
    validateState(next,world);
    const choices=suggestedActions(affordances(next).filter(a=>a.available),[],next.history.focus).map(a=>({id:a.id,label:textOf(a.label,lang)}));
    return {state:next,response:{turn,language:lang,narration:result.fact[lang],speaker:null,speech:[],action:{id,kind,label:result.label},check:null,delta:summarizeDelta(state,next),choices,lore:[],clock:clockOf(next),status:next.status,checkpoint:next.checkpoint||null},record:{narrator:source,affordance:id,rejected:[],calls:[],dice:[]},checkpoint:null};
  }

  // `checkpoint` is the saved snapshot (the service passes it only to a defeated save).
  // Every way a turn can end passes here: whatever the save says about places and people agrees with itself before the
  // turn reads it (an old save is mended the first time it is played) and before the turn is kept.
  const intimateWith=(state,here)=>momentWith(state,here,{inside:privateScene(state),day:clockOf(state).dayOfStory});
  // Adults here who are, or could become, something to the player.
  const romancePartners=(state,here)=>here.filter(n=>romancePossible(state,n)&&bondOf(state,n)?.stage!=='ended'&&(bondOf(state,n)||(n.relationship?.affection||0)>=2));
  async function playTurn(input) {
    let state=input.state;
    if(conflicts(state,npcsHere).length){state=structuredClone(state);settleTruth(state,npcsHere);validateState(state,world);}
    const out=await resolveTurn({...input,state});
    if(out?.state){
      const mended=settleTruth(out.state,npcsHere);
      if(mended.length){validateState(out.state,world);if(out.record)out.record.settled=mended;}
    }
    return out;
  }
  async function resolveTurn({ state, action, narrator, dice, checkpoint = null, deferChecks = false, resume = null, recallJournal = null, recallPerson = null, recallTable = null, catalog = [], fate = [], luck = [], chance = [] }) {
    if (!['active', 'defeated'].includes(state.status)) throw new TurnError('save_ended', 'This story has ended', 409);
    if(!resume&&isLocalClock(state,action))return settleClock(state,action);
    if(!resume&&isLocalBanking(state,action))return settleBanking(state,action);
    const daysAsk=resume?null:downtimeAsk(state,action);
    if(daysAsk?.local)return settleDowntime(state,{...daysAsk,choice:action.type==='choice'},{fate,luck,chance});
    // Coins changed in words. At the Reckoners' it is done before the telling, so the GM and the purse agree; anywhere
    // else, or when it does not add up, the GM is told that nothing changed.
    let coinSwap=null;
    if(!resume&&!daysAsk&&['free','direction'].includes(action.type)&&state.status==='active'&&!state.pendingCheck&&!inFight(state)&&!lawStop(state)){
      const input=splitPlayerInput(action.text||''),note=action.type==='direction'||input.oocOnly;
      // A private note is bookkeeping: an exchange the story told and the purse never saw is put right anywhere, for free.
      if(note){
        const said=action.type==='direction'?action.text:input.outOfCharacter.join('. '),last=state.history.lastExchange,told=[...(state.history.outcomes||[]).filter(o=>state.history.turns-o.turn<8&&/^(?:Coins exchanged|Cambio hecho):/u.test(textOf(o.text,state.language))).slice(-1).map(o=>textOf(o.text,state.language)),last?.reply,last?.player,...[...(state.history.replies||[])].reverse(),...[...(state.history.recent||[])].reverse().map(r=>r.summary)];
        const plain=readExchange(said,state.purse.coins||coinsForBits(state.purse.bits)),x=plain?.get?plain:exchangeRepair(said,told,state.purse),coins=x?.get&&exchangePurse(state.purse,x);
        if(coins)return settleCoins(state,x,coins);
        if(x&&!x.get)return settleCoins(state,null,null,x.already?COIN_NO.already:x.missing?COIN_NO.missing:COIN_NO.uneven);
        if(x)return settleCoins(state,null,null,COIN_NO.absent);
      }
      const x=exchangeAsked(action.type==='direction'?action.text:input.oocOnly?input.outOfCharacter.join('. '):input.inCharacter,state.history.lastExchange,state.purse.coins||coinsForBits(state.purse.bits));
      const coins=x?.get&&exchangePurse(state.purse,x);
      if(x)coinSwap=x.mismatch?{why:'The two sides are not worth the same: '+coinMoney(x.mismatch[0],lang0(state))+' against '+coinMoney(x.mismatch[1],lang0(state))+'.'}:!coins?{why:'Those exact coins are not in the purse.'}:!bankAccess(world,state)?{why:'Coins are exchanged at the Reckoners’ Hall in Goldwind’s Banking Quarter, and the player is not there.'}:{done:x};
      if(coinSwap?.done){
        state={...state,purse:{...state.purse,coins}};
      }
    }
    if(!resume&&state.status==='active'&&!state.pendingCheck&&['free','direction'].includes(action.type)){
      const input=splitPlayerInput(action.text||'');
      const note=action.type==='direction'?action.text:input.oocOnly?input.outOfCharacter.join(' '):'';
      const review=isMealReview(state,action);
      const inn=activeInn(state),here=state.table&&inn?.id===state.table.venue;
      if(review||here&&note&&mealCorrection(note,state.table.items)&&!requestedNpcSpeaker(note)&&!readTabNote(note)){
        const rows=review&&inn&&recallTable?await recallTable():null;
        const correction=settleMealCorrection(state,review,here,rows?mealDebits(state,inn,rows):null);
        if(correction)return correction;
      }
    }
    if(action.type==='direction'&&state.status!=='active')throw new TurnError('save_ended','Story direction requires an active character',409);
    state=syncLiving(world,structuredClone(state),clockOf(state));
    expireRoom(state);
    const departure=!resume&&shoppingDeparture(state,action);
    if(departure)return settleShoppingDeparture(state,departure);
    // A pending plan is owned by the service, never provided by the player.
    if(resume) {action=resume.action;delete state.pendingCheck;}
    // Explicit private casting notes use the existing director turn, not an
    // interpretation of the player's words. No new NPC or travel is implied.
    const casting=action.type==='choice'&&action.choiceId?.startsWith('cast:confirm:')?castOffer(state):null;
    if(action.type==='choice'&&action.choiceId?.startsWith('cast:confirm:')){
      if(!casting||casting.actionId!==action.choiceId||resume)throw new TurnError('choice_unavailable','Scene confirmation is no longer available',422);
      restoreCast(state,casting.candidate);
      action={type:'direction',text:casting.note};
    }
    delete state.history.castOffer;
    // Blunt words between adults reach the DM as suggestion, so the scene goes on instead of stopping. The journal
    // keeps what the player wrote.
    if(!resume&&action.type==='free'&&asksToFade(action.text||'')&&intimateWith(state,npcsHere(state)))action={type:'choice',choiceId:'romance:fade'};
    if(!resume&&action.type==='free'&&action.text)action={...action,text:mendPlaces(action.text)};
    let bold=null;const unwilling=action.type==='free'&&unwillingWords(action.text||'');
    if(action.type==='free'&&state.status==='active'&&!inFight(state)){
      const said=splitPlayerInput(action.text||'');
      const who=said.oocOnly?null:boldWith(state,npcsHere(state).filter(n=>n.met),action.text),soft=who?suggestive(action.text,state.language,state.history.turns):null;
      if(soft&&youngHere(state,npcsHere(state)))action={...action,text:modest(action.text)||(state.language==='es'?'*le tomo la mano a '+who.name.es+'; lo demás puede esperar*':'*I take '+who.name.en+' by the hand; the rest can wait*')};
      else if(soft){if(boldNow(action.text)&&!refusesCloseness(soft))bold=who.id;action={...action,text:soft};state.history.focus=who.id;}
    }
    // "You are repeating yourself", "get me out of here": a tap or a private note. Out of a room means out of the room.
    const shoppingAsk=!resume&&shoppingInvitation(state,action);
    let signal=null,handoff=null;
    if(!shoppingAsk&&!resume&&state.status==='active'&&['free','direction'].includes(action.type)){
      const parts=splitPlayerInput(action.text||''),said=action.type==='direction'?action.text:parts.oocOnly?parts.outOfCharacter.join('. '):'';
      signal=signalOf(said);
      if(signal==='out'&&(inFight(state)||lawStop(state)))signal='repeat';
      // Recover only an unresolved player action from this very scene. Never
      // infer a separation from the narrator's prediction or an old recap.
      const last=state.history.lastExchange;
      const retry=signal==='out'&&sameSpot(state,last)&&state.history.recent.at(-1)?.action==='free';
      const line=retry?last.player:!signal&&action.type==='free'&&!parts.outOfCharacter.length?parts.inCharacter:'';
      const seek=line&&!inFight(state)&&!lawStop(state)&&!privateScene(state)&&!publicKeeper(state)&&!state.history.intimate&&farewellSearch(line);
      if(seek){
        await bringCalled(state,seek.name,recallPerson,true);
        const hits=knownAs(state,seek.name).filter(n=>n.met&&!n.unnamed);
        const target=hits.length===1?hits[0]:null;
        const group=target&&farewellGroup(state,npcsHere(state),target.id,seek.count);
        if(group?.length)handoff={target,group};
      }
      if(!seek&&line&&!signal){
        const target=searchPerson(state,line);
        if(canSeekHere(state,target)&&sameSpot(state,target)&&!npcsHere(state).includes(target)&&target.status==='away'&&!(state.history.sceneApart||[]).includes(target.id))handoff={target,group:[]};
      }
      if(signal){const door=signal==='out'&&!handoff?exitOffer(state,affordances(state,catalog),'salgo a la calle'):null;action=door?{type:'free',text:'*Salgo a la calle.*'}:{type:'direction',text:said};}
    }
    let boundId=null;
    if(!shoppingAsk&&!signal&&!resume&&!daysAsk){const off=setOff(state,affordances(state,catalog),action);if(off){if(off.leave)stepOut(state);action=off.action;boundId=off.offer;}}
    // "(llévame ya con el arrendador)": written to the DM, it is still going.
    if(!shoppingAsk&&!signal&&!resume&&!boundId&&['free','direction'].includes(action.type)){
      const parts=splitPlayerInput(action.text||''),note=action.type==='direction'?action.text:parts.oocOnly?parts.outOfCharacter.join('. '):'';
      const trip=note&&!requestedNpcSpeaker(note)?storyTrip(note,{note:true,replies:lately(state)}):null;
      if(storyAct(state,trip)&&!exitOffer(state,affordances(state,catalog),note))action={type:'free',text:'*'+(state.language==='es'?'vamos donde ':"let's go to ")+trip.label+'*'};
    }
    if(!shoppingAsk&&!signal&&!resume&&!boundId&&storyHere(state)&&['free','direction'].includes(action.type)){
      const parts=splitPlayerInput(action.text||''),note=action.type==='direction'?action.text:parts.oocOnly?parts.outOfCharacter.join('. '):'';
      if(note&&note.length<=480&&!requestedNpcSpeaker(note)&&leavesTrip(note))action={type:'free',text:'*'+note.replace(/[*()]/gu,' ').trim()+'*'};
    }
    // "(we leave the inn for a walk)": a private note that plainly leaves is the act itself. Telling the player to
    // look for a button left them locked in.
    if(!shoppingAsk&&!signal&&!resume&&state.status==='active'&&['free','direction'].includes(action.type)){
      const parts=splitPlayerInput(action.text||''),note=action.type==='direction'?action.text:parts.oocOnly?parts.outOfCharacter.join('. '):'';
      // "(I pay the extra night and the bath)" pays: the note says it is done, and the keeper is here to take it.
      const bill=note&&note.length<=480&&!/[?¿]/u.test(note)?billRequest(state,note)||dealRequest(state,note)||toldRequest(state,affordances(state,catalog),note):null;
      if(note&&note.length<=480&&(bill?.dealStage==='paid'||bill?.billPaid||bill?.id==='lodging:rent'||bill?.id==='look:told-price'||exitOffer(state,affordances(state,catalog),note)))action={type:'free',text:'*'+note.replace(/[*()]/gu,' ').trim()+'*'};
    }
    // "Sugerir al DM: compramos unas botas": what the player says they do is done, whichever box it was written in.
    if(!shoppingAsk&&!signal&&!resume&&state.status==='active'&&asAct(action))action=asAct(action);
    // Who things are for is read from the player's own words, before the counter puts them in its own.
    const spoken=['free','direction'].includes(action.type)?action.text:'';let gift=null;
    if(!shoppingAsk&&!signal&&!resume&&spoken){
      const parts=splitPlayerInput(spoken),note=action.type==='direction'?spoken:parts.oocOnly?parts.outOfCharacter.join('. '):'';
      gift=requestedNpcSpeaker(note)?null:giftRequest(state,affordances(state,catalog),note||parts.inCharacter,Boolean(note));
      if(gift&&note)action={type:'free',text:note.replace(/[()]/gu,' ').trim()};
    }
    if(!shoppingAsk&&!signal&&!resume&&!gift)action=tillRequest(state,affordances(state,catalog),action)||armsRequest(state,affordances(state,catalog),action)||action;
    const privateInput=action.type==='free'?splitPlayerInput(action.text):null;
    const directorNote=action.type==='direction'?action.text:privateInput?.oocOnly?privateInput.outOfCharacter.join(' '):null;
    const requestedSpeaker=!resume&&state.status==='active'&&directorNote?requestedNpcSpeaker(directorNote):null;
    if(requestedSpeaker)await bringCalled(state,requestedSpeaker,recallPerson);
    const speakerHits=requestedSpeaker?npcsHere(state).filter(n=>(n.met||n.status==='companion')&&[n.name.en,n.name.es,n.name.en.split(' ')[0],n.name.es.split(' ')[0]].some(name=>folded(name)===requestedSpeaker)):[];
    const directedNpc=speakerHits.length===1?speakerHits[0]:null;
    const directionUnavailable=Boolean(requestedSpeaker&&!directedNpc);
    const castDraft=directionUnavailable?castCandidate(state,requestedSpeaker):null;
    if(directedNpc)action={type:'direction',text:directorNote};
    else if(directionUnavailable)action={type:'free',text:'GM: '+directorNote};
    if(!resume&&state.status==='active'&&action.type==='free'&&!splitPlayerInput(action.text).oocOnly){
      const line=splitPlayerInput(action.text).inCharacter;
      for(const name of new Set([calledName(line)?.name,hiredName(line)].filter(Boolean)))await bringCalled(state,name,recallPerson);
    }
    if(!resume)recallKnownAs(state);
    // What the player says of somebody, once, stays with that person.
    const about=resume||state.status!=='active'||!['free','direction'].includes(action.type)?null:readKnownAs(action.type==='direction'?action.text:[privateInput?.outOfCharacter.join(' . '),splitPlayerInput(action.text).inCharacter.replace(/"[^"\n]*"|“[^”\n]*”|«[^»\n]*»/gu,' ')].filter(Boolean).join(' . '),Object.values(state.npcs).filter(n=>n.met&&!n.unnamed));
    if(about?.size){
      const only=(action.type==='direction'||privateInput?.oocOnly)&&!state.pendingCheck&&!inFight(state)&&(action.text||'').split(/\s+/u).length<=14&&!/[?¿]/u.test(action.text);
      if(only)return settleKnownAs(state,about);
      for(const [id,g] of about)state.npcs[id].knownAs=g;
    }
    // "(Didi went home a while ago)": the player corrects who is here before anything is decided or told.
    const partNote=resume||state.status!=='active'||directedNpc||directionUnavailable?null:action.type==='direction'?action.text:privateInput?.outOfCharacter.length?privateInput.outOfCharacter.join(' . '):null;
    if(partNote){
      const parted=leavesBehind(partNote,npcsHere(state).filter(n=>n.met&&!n.shopKind),null,{note:true}),alone=action.type==='direction'||privateInput?.oocOnly;
      // Nothing else in the note: put right at once and for free. The GM can only apologise for it.
      if(parted.length&&alone&&partNote.split(/\s+/u).length<=45&&!headedTo(partNote,{note:true})&&!inFight(state)&&!state.pendingCheck)return settleParting(state,parted,partNote);
      if(action.type==='free'){
        sendHome(state,sentHome(partNote,physicallyHere(state),null,{note:true}).map(n=>n.id),partNote);
        // The same for a friend or a partner: "(Nell is not here, she stayed home)".
        const words=partingWords(state,partNote,parted);sendAway(state,parted.filter(n=>!state.npcs[n.id].offDuty),partingSpot(state,parted,words),words);
      }
    }
    let creditAside=null;
    if(partNote&&state.status==='active'&&!inFight(state)&&!lawStop(state)){
      const x=readWagePaid(partNote);
      if(x&&(action.type==='direction'||privateInput?.oocOnly))return settleWagePaid(state,partNote,x);
      if(x&&action.type==='free'){const r=settleWagePaid(state,partNote,x);creditAside=r.state.history.outcomes.at(-1).text;state.accounts=structuredClone(r.state.accounts);if(!state.accounts)delete state.accounts;}
    }
    // "(tengo 70 Olas de crédito con Relvin)", "(la cena ya está paga con mi crédito)": settled by the engine, at once and
    // for free. The GM can only be sorry, and used to promise what the table then charged.
    if(partNote&&state.status==='active'&&!inFight(state)&&!lawStop(state)&&(action.type==='direction'||privateInput?.oocOnly)){
      const x=readTabNote(partNote);if(x)return settleTab(state,partNote,x);
    }else if(partNote&&action.type==='free'&&state.status==='active'){
      // The same said beside what the player does: written down before anything is charged, or answered plainly.
      const x=readTabNote(partNote),r=x&&settleTab(state,partNote,x);if(r){creditAside=r.record.fact||r.state.history.outcomes.at(-1).text;for(const k of ['tabs','purse','table','accounts'])if(r.state[k]===undefined)delete state[k];else state[k]=structuredClone(r.state[k]);}
    }
    // "Nos encontramos con ellos": said as a fact, in the story or in a note, it is one.
    let justJoined=[],cannotJoin=[];
    if(!resume&&['free','direction'].includes(action.type)&&state.status==='active'&&!state.pendingCheck&&!inFight(state)&&!lawStop(state)&&!privateScene(state)){
      const namedGroup=action.type==='free'&&!privateInput?.outOfCharacter.length?standaloneMeeting(action.text,Object.values(state.npcs).filter(n=>n.met&&!n.unnamed&&!n.shopKind)):[];
      if(namedGroup.length)return settleNamedMeeting(state,namedGroup);
      let joining=meets(action.text,comeBack(state),state.time.elapsedMinutes);
      // Asked for a second time in other words that were not understood: whoever is named and can come, comes.
      if(!joining.length&&action.type==='free'&&!/[?¿]/u.test(action.text)&&!privateInput?.outOfCharacter.length){const again=repeatedRequest(state,splitPlayerInput(action.text),action);if(again?.count>=2&&again.ask?.act==='meet'&&notAnAct(action.text)!=='negation')joining=comeBack(state).filter(n=>namesIn(folded(action.text),n));}
      if(joining.length&&!(joining.length===1&&(family(state,joining[0])||action.type==='free'&&storyJoin(state,action.text)?.along.includes(joining[0].id)))){
        if((action.type==='direction'||privateInput?.oocOnly)&&(action.text||'').split(/\s+/u).length<=16)return settleMeeting(state,joining);
        joinHere(state,joining);justJoined=joining.map(n=>n.id);
      }
      // Somebody in another town or at sea cannot walk in: say where they are, instead of waiting for them again and again.
      cannotJoin=meets(action.text,Object.values(state.npcs).filter(n=>n.met&&!n.unnamed&&!n.shopKind&&(n.status==='away'||['present','companion'].includes(n.status)&&(n.offDuty?.placeId||n.placeId)!==state.location.placeId)),state.time.elapsedMinutes).map(n=>n.id);
    }
    // Whoever the player calls, fetches or speaks to is here again.
    if(!resume&&action.type==='free'&&state.status==='active'){
      const gone=Object.values(state.npcs).filter(n=>n.offDuty?.stays&&n.status==='companion'&&n.offDuty.placeId===state.location.placeId||(state.history.sceneApart||[]).includes(n.id)&&physicallyHere(state).some(x=>x.id===n.id));
      if(gone.length){const back=[...callsBack(action.text,gone.filter(n=>n.offDuty)),...callsBack(action.text,gone.filter(n=>!n.offDuty),{spoken:true})];bringBack(state,back);for(const n of back.filter(n=>n.status==='companion'))placeNpc(state,n.id,state.location.placeId,state.location.siteId);}
    }
    if(!resume&&['free','direction'].includes(action.type)&&state.status==='active')await meetStranger(state,action,recallPerson);
    // "Let's go back to Lilibeth's", "I lead her home to Marco's": the same visit, said the way people say it. The
    // names are the ones the save and the last lines hold; a keeper's name is still their shop.
    let visit=null;
    if(!resume&&action.type==='free'&&state.status==='active'&&!privateInput?.oocOnly){
      const people=[...Object.values(state.npcs),...(state.personalContacts||[])],names=people.flatMap(n=>typeof n.name==='string'?[n.name]:[n.name.en,n.name.es]);
      visit=spokenVisit(action.text,state.language,names);
      if(visit&&people.some(n=>n.shopKind&&[n.name.en,n.name.es].some(x=>folded(x).split(' ')[0]===folded(visit.name).split(' ')[0])))visit=null;
    }
    const saidHome=visit?claimedHome(splitPlayerInput(action.text).inCharacter):null;
    const claimed=!resume&&['free','direction'].includes(action.type)?claimLife(state,visit&&!(saidHome?.host&&saidHome.goes)?{...action,text:(saidHome?.host&&saidHome.room?(state.language==='es'?'Voy a mi cuarto en casa de '+visit.name:'I go to my room at '+visit.name+"'s"):visit.plain)+'. '+action.text}:action):null;
    // "We walk to Lilibeth's together", said to a partner, a friend of the player's, or whoever just proposed it: they
    // walk along, and are not left standing on the quay.
    if(visit&&(claimed||storyAct(state,storyTrip(visit.plain)))&&state.party.companions.length<LIMITS.companions){
      const said=folded(action.text),last=state.history.lastExchange,host=folded(visit.name).split(' ')[0];
      const near=npcsHere(state).filter(n=>n.status==='present'&&n.met&&n.saveLocal&&!n.shopKind&&!n.unnamed&&!n.service&&!folded(n.name.en).startsWith(host));
      const mate=near.find(n=>namesIn(said,n))||(goesTogether(action.text)?near.find(n=>n.id===state.history.focus):null);
      if(mate&&(isCouple(bondOf(state,mate))||(state.personalContacts||[]).some(c=>c.id===mate.id)||sameSpot(state,last)&&folded(last.reply||'').includes(host))){
        mate.status='companion';state.party.companions.push(mate.id);
      }
    }
    const rentPay=!shoppingAsk&&!signal&&!resume&&!gift?await rentRequest(state,action,recallPerson):null;
    const wagePay=!shoppingAsk&&!rentPay&&!signal&&!resume&&!gift?await wageRequest(state,action,recallPerson):null;
    const treat=!shoppingAsk&&!rentPay&&!wagePay&&!signal&&!resume&&!gift?treatRequest(state,action):null;
    if(rentPay||wagePay||treat){
      const parts=splitPlayerInput(action.text||'');
      if(action.type==='direction'||parts.oocOnly)action={type:'free',text:'*'+(action.type==='direction'?action.text:parts.outOfCharacter.join('. ')).replace(/[*()]/gu,' ').trim()+'*'};
    }
    const lang = state.language;
    const publicNames=catalog.flatMap(v=>v.kind==='npc'?[v.name]:[v.keeper]);
    const allOffered = affordances(state,catalog);
    const inputParts=splitPlayerInput(action.text||'');
    const directDirector=action.type==='free'&&!inputParts.outOfCharacter.length?matchDirectorAction(allOffered,inputParts.inCharacter):null;
    const offered=action.type==='free'?allOffered.filter(a=>!isBrokerChoice(a.id)&&!a.id.startsWith('cast:confirm:')&&(!a.directorId||a===directDirector)):allOffered;
    const directAppraisal=!resume?localAppraisalAction(state,action,offered):null;
    const directShopPayment=!shoppingAsk&&!resume&&action.type==='free'&&!inputParts.outOfCharacter.length?(shopCheckoutSequence(state,offered,inputParts.inCharacter)||shopPaymentRequest(state,offered,inputParts.inCharacter)):null;
    // "Regresamos con el arrendador y le pago la deuda": there first, and then the coins.
    let payThere=null;
    if(rentPay&&!rentPay.dealStage&&action.type==='free'){
      const trip=storyAct(state,storyTrip(splitPlayerInput(action.text).inCharacter,{replies:lately(state)}));
      if(trip){const join=l=>trip.outcome.text[l]+' '+rentPay.outcome.text[l],paid=rentPay.rentPaid&&rentPay.available;
        payThere={...trip,...(paid?{price:rentPay.price,billPaid:rentPay.billPaid,available:true,label:{en:rentPay.label.en+' · '+trip.label.en,es:rentPay.label.es+' · '+trip.label.es}}:{rentAsk:rentPay.id==='look:rent'}),outcome:{text:{en:join('en'),es:join('es')},effects:paid?rentPay.outcome.effects:[]}};}
    }
    // "Compramos la tarta y vamos a casa de su mamá": both, in the order that makes sense.
    if(treat&&action.type==='free'){
      const trip=storyAct(state,storyTrip(splitPlayerInput(action.text).inCharacter));
      if(trip){
        const shop=/(?:pasteler|panader|puesto|mercado|bakery|pastry|stall|market)/iu.test(textOf(trip.label,lang)),two=shop?[trip,treat]:[treat,trip],join=l=>two.map(x=>x.outcome.text[l]).join(' ');
        payThere={...trip,...(treat.available?{price:treat.price,billPaid:treat.billPaid,available:true}:{}),label:{en:two.map(x=>x.label.en).join(' · '),es:two.map(x=>x.label.es).join(' · ')},outcome:{text:{en:join('en'),es:join('es')},effects:treat.outcome.effects}};
      }
    }
    const spokenDeal=payThere||rentPay||wagePay||treat||(!shoppingAsk&&!resume&&action.type==='free'&&!inputParts.outOfCharacter.length&&!directShopPayment?.checkoutSequence&&directShopPayment?.kind!=='buy'?directDealOf(state,offered,inputParts.inCharacter):null);
    const namedVenue=!resume&&!spokenDeal&&action.type==='free'&&!inputParts.outOfCharacter.length?namedDiscoveryRequest(state,offered,inputParts.inCharacter):null;
    const directNavigation=!shoppingAsk&&!resume&&!spokenDeal&&action.type==='free'&&!inputParts.outOfCharacter.length?(depositSaid(state,inputParts.inCharacter)||masterSaid(state,offered,inputParts.inCharacter)||sailSaid(state,offered,inputParts.inCharacter)||keeperVisit(state,offered,handoff?.target)||counterRequest(state,offered,inputParts.inCharacter)||namedVenue||shopRequest(state,offered,inputParts.inCharacter)||arrival(state,offered,boundId)):null;
    const record = { narrator: narrator.id, rejected: [], interpretation: null, calls: [] };
    const turn = state.history.turns + 1;
    const scenario = scenarioOf(state);

    let selected = null, narratorCheck = null;
    const direction=action.type==='direction';
    const split=splitPlayerInput(action.text||'');
    const goalCommand=state.status==='active'&&action.type==='free'?objectiveCommand(action.text):null;
    const inquiryText=direction||goalCommand?'':split.inCharacter;
    if(state.status==='active'&&action.type==='free'&&!goalCommand&&!split.outOfCharacter.length)autoObjective(state,inquiryText,turn);
    const initialLead=objectiveLead(world,state,offered);
    const pursuing=!goalCommand&&!direction&&!split.oocOnly&&objectiveEngaged(state,inquiryText,action.choiceId,initialLead,turn);
    const krystaTopic=(!(state.objectives||[]).length&&activeKrystaInquiry(state.history,inquiryText))||krystaInquiry(state.history,inquiryText)||pursuing&&activeObjective(state)?.kind==='krysta'||action.choiceId==='look:krysta-appraiser'||action.choiceId==='talk:'+KRYSTA_APPRAISER_ID||/^(?:appraise|review-appraisal):/.test(action.choiceId||'');
    const topicIds=krystaTopic?['krystawrights','guilds-of-the-congress','krysta','price-list','mercantile-congress']:[];
    const lookupText=krystaTopic?inquiryText+' Krystawrights Krysta appraisal':pursuing?inquiryText+' '+activeObjective(state).target:inquiryText;
    const lore0 = await loreFor(state,{ placeId: here(state).placeId, siteId: here(state).siteId, text:lookupText, language: lang, priorityIds: [...topicIds,...sceneLoreIds(world,state,clockOf(state))], entryIds: [] });
    const ctx = contextFor(state, action, offered, lore0);
    const appraisalTopic=!direction&&!goalCommand&&(krystaTopic||ctx.customInventory.some(i=>i.attested.kind==='krysta')||/\bkrysta\b/i.test(action.text||''));
    const appraisalLore=appraisalTopic?await krystaAppraisalLore(world,lang,here(state).placeId):null;
    if(appraisalLore)ctx.krystaAppraisal=appraisalLore;
    if(goalCommand)ctx.input={inCharacter:'',outOfCharacter:[action.text],oocOnly:true};
    const oocOnly = action.type === 'free' && ctx.input.oocOnly && !directAppraisal;
    // Work, company and coins offered to a person are settled by the engine, never by prose alone.
    let unlisted=null;
    const spokenAct=!shoppingAsk&&!resume&&!oocOnly&&!direction&&!goalCommand&&state.status==='active'&&action.type==='free'&&!ctx.input.outOfCharacter.length;
    const known=ctx.conversation.visit?state.npcs[ctx.conversation.visit.id]:null;
    const storyGo=(!resume&&!claimed&&!gift&&!spokenDeal&&!directShopPayment&&!directNavigation&&groupWait(state,action))||(!resume&&!claimed&&!directPersonalPlace(inputParts.inCharacter,state,offered)&&!gift&&!spokenDeal&&!directShopPayment&&!directNavigation&&!directAppraisal&&!directDirector&&action.type==='free'&&!inputParts.outOfCharacter.length&&(!known||isImprovised(state,known))
      ?(visit?storyAct(state,storyTrip(visit.plain)):null)||storyAct(state,storyTrip(inputParts.inCharacter,{replies:state.history.purchaseOffer||openDeal(state)||openBill(state)?[]:lately(state)}))||(storyHere(state)&&leavesTrip(inputParts.inCharacter)?storyOut(state,inputParts.inCharacter):storyJoin(state,inputParts.inCharacter)||(repeatedRequest(state,ctx.input,action)?.count>=2&&!openBill(state)&&!openDeal(state)?storyAct(state,namedAgain(inputParts.inCharacter)):null)):null);
    const groupPayment=spokenAct&&!coinSwap?wagePaymentFor(state,ctx.input.inCharacter)||groupPaymentFor(state,ctx.input.inCharacter):null;
    const agreement=spokenAct&&!groupPayment&&!storyGo&&!gift&&!spokenDeal&&!directShopPayment&&!directNavigation&&!privateScene(state)&&!(state.history.purchaseOffer?.turn===state.history.turns&&/^(?:yes|si|deal|agreed|de acuerdo|trato hecho|i'll pay|i pay|pago|acepto|i'll take it|me lo llevo)[.!]*$/u.test(folded(ctx.input.inCharacter)))?agreementFor(state,ctx):null;
    const payment=groupPayment||(spokenAct&&!gift&&!spokenDeal&&!agreement&&!directShopPayment&&!directNavigation?paymentFor(state,ctx):null);
    const mealRequest=!resume&&!spokenDeal&&!goalCommand&&!direction&&state.status==='active'&&action.type==='free'&&(oocOnly||!ctx.input.outOfCharacter.length)?resolveCompanionMeal(state,offered,oocOnly?ctx.input.outOfCharacter.join(' '):ctx.input.inCharacter):null;
    // Recall is opportunistic and bounded; a journal read failure must never block a turn.
    if(recallJournal&&!oocOnly&&state.status==='active'&&action.type==='free'){
      try{
        const recalled=await recallJournal(ctx);
        const facts=recalled.filter(r=>r.kind==='confirmed-outcome').map(({kind,...r})=>r);
        ctx.archivedOutcomes=facts;
        ctx.confirmedOutcomes=[...(ctx.confirmedOutcomes||[]).slice(0,1),...facts,...(ctx.confirmedOutcomes||[]).slice(1)].slice(0,4);
        ctx.journalRecall=recalled.filter(r=>r.kind!=='confirmed-outcome').map(r=>r.player?{...r,player:suggestive(r.player,lang)||r.player}:r);
      }catch{ctx.journalRecall=[]}
    }

    if(resume) {
      record.interpretation=resume.interpretation || null;
      selected=resume.selected ? offered.find(a=>a.id===resume.selected&&(a.available||a.reason==='impossible_check')) || (['deal:haggle','crime:theft','fight:start'].includes(resume.selected)?directDealOf(state,offered,ctx.input.inCharacter):resume.selected.startsWith('game:')?gameTable(state,resume.selected):null) : null;
      narratorCheck=resume.selected?null:resume.check;
      if(resume.selected&&(!selected?.check||selected.check.skill!==resume.check.skill||selected.check.dc!==resume.check.dc||(selected.check.mode||'normal')!==resume.check.mode))
        throw new TurnError('pending_check_invalid','The pending check is no longer available',409);
    } else if(groupPayment){
      selected=groupPayment;record.interpretation={affordance:selected.id,intent:ctx.input.inCharacter.slice(0,200),check:null,source:'local-group-payment'};
    } else if(action.type==='free'&&!oocOnly&&!direction&&!inFight(state)&&!lawStop(state)&&!spokenDeal&&
        /\b(?:anotame|apuntame|put me down|sign me up|misiones|encargos|assignments|jobs)\b/u.test(folded(ctx.input.inCharacter))&&
        /\b(?:de viaje|de ida y vuelta|incluido el regreso|como maximo|maximo de|of travel|round trip|including the return|at most)\b/u.test(folded(ctx.input.inCharacter))&&
        !/\b(?:pasaje|boleto|ticket|passage|camarote|cabin)\b/u.test(folded(ctx.input.inCharacter))){
      // A listing can mention sailing and a travel limit without booking passage.
      record.interpretation={affordance:null,intent:ctx.input.inCharacter.slice(0,200),check:null,source:'job-terms'};
    } else if(daysAsk&&!oocOnly&&!direction&&action.type==='free'){
      selected=downtimeStep(state,daysAsk,chance);record.interpretation={affordance:selected.id,intent:ctx.input.inCharacter.slice(0,200),check:null,source:'local-downtime'};
    } else if(coinSwap?.done&&!oocOnly&&!direction&&action.type==='free'&&!/(?<!\p{L})(?:voy|vamos|regres\p{L}*|volvemos|vuelvo|salgo|salimos|compr\p{L}*|pag\p{L}*|then|go|leave|buy|pay)(?!\p{L})/iu.test(ctx.input.inCharacter)){
      // Nothing else was asked: no reading needed, and no other rule may take the same coins for a payment.
      selected={id:'coins:change',kind:'coins',minutes:5,label:{en:'Exchange coins at the Reckoners',es:'Cambia monedas en los Tesoreros'},outcome:{text:null,effects:[]}};
      record.interpretation={affordance:selected.id,intent:ctx.input.inCharacter.slice(0,200),check:null,source:'local-coins'};
    } else if(shoppingAsk){
      record.interpretation={affordance:null,intent:ctx.input.inCharacter.slice(0,200),check:null,source:'shopping-invitation'};
    } else if (handoff&&!direction&&!directNavigation?.keeperId) {
      // A local transition cannot accidentally become a dismissal or a trip.
      selected={id:'look:farewell',kind:'look',minutes:TALK_MINUTES,label:{en:'Say goodbye and look for someone',es:'Despedirse y buscar a alguien'},outcome:{text:null,effects:[]}};
    } else if (oocOnly || direction) {
      // Private table-talk and director suggestions never select a player action or roll.
    } else if (action.type === 'choice') {
      selected = offered.find(a => a.id === action.choiceId) || null;
      if (!selected) throw new TurnError('unknown_choice', 'That choice is not available now', 422);
      if(selected.seekId)handoff={target:state.npcs[selected.seekId],group:[]};
      if (!selected.available) throw new TurnError('choice_unavailable', selected.reason || 'unavailable', 422);
      // Tapped in the pack: plain bookkeeping, told by the engine at once.
      if(['change','consume'].includes(selected.kind))selected={...selected,dealStage:'pack',packed:true};
    } else if(gift){
      selected=gift;record.interpretation={affordance:selected.id,intent:ctx.input.inCharacter.slice(0,200),check:null,source:'local-deal'};
    } else if(spokenDeal&&state.status==='active'&&!goalCommand){
      selected=spokenDeal;record.interpretation={affordance:selected.id,intent:ctx.input.inCharacter.slice(0,200),check:null,source:'local-deal'};
    } else if(directShopPayment){
      selected=directShopPayment;record.interpretation={affordance:selected.id,intent:ctx.input.inCharacter.slice(0,200),check:null,source:'local-shop-checkout'};
    } else if(directNavigation){
      selected=directNavigation;record.interpretation={affordance:selected.id,intent:ctx.input.inCharacter.slice(0,200),check:null,source:'local-shop-visit'};
    } else if(storyGo){
      selected=storyGo;record.interpretation={affordance:selected.id,intent:ctx.input.inCharacter.slice(0,200),check:null,source:'local-story-trip'};
    } else if(directAppraisal){
      selected=directAppraisal;record.interpretation={affordance:selected.id,intent:inputParts.inCharacter.slice(0,200),check:null,source:'local-appraisal'};
    } else if(directDirector){
      selected=directDirector;record.interpretation={affordance:selected.id,intent:inputParts.inCharacter,check:null,source:'local-world-director'};
    } else if(mealRequest){
      selected=mealRequest.offer||{id:'look:meal-order',kind:'look',minutes:0,label:{en:'Meal order',es:'Pedido de comida'},marketResult:'unresolved',outcome:{text:mealRequest.message,effects:[]}};
      record.interpretation={affordance:selected.id,intent:ctx.input.inCharacter.slice(0,200),check:null,source:'local-market'};
    } else {
      if (state.status === 'defeated') { selected = offered[0]; }
      else {
        // Conservative fast path for a pure greeting, never for an ambiguous or consequential request.
        const plain=ctx.input.inCharacter.normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().toLowerCase();
        const greeting=/^(?:hello|hi|hey|good morning|good afternoon|good evening|hola|buenas|buenos dias|buenas tardes|buenas noches)[!.?]*$/u.test(plain);
        const candidates=offered.filter(a=>a.available&&a.kind==='talk'&&/^(talk|meet):/.test(a.id));
        const target=candidates.find(a=>a.npc===ctx.conversation.focus?.id)||(!ctx.conversation.addressed&&candidates.length===1?candidates[0]:null);
        const contactSearch=!ctx.input.outOfCharacter.length&&(directContactSearch(ctx.input.inCharacter,offered)||contactLeadRoute(state,offered,ctx.input.inCharacter)||walkBy(state,offered,ctx.input.inCharacter)||await walkToThem(state,offered,ctx.input.inCharacter,recallPerson));
        const roomText=plain.replace(/^\*+|[.!*]+$/gu,'').trim();
        const roomRent=/^(?:(?:i (?:want to|would like to)|i|we|quiero|queremos|quisiera|voy a|vamos a)\s+)?(?:rent|book|alquilo|alquilamos|alquilar|reservo|reservamos|reservar)\s+(?:a |un |una )?(?:private room|room|cuarto(?: privado)?|habitacion(?: privada)?)(?: (?:at|in|en) (?:the |an |a |la |una )?(?:inn|posada))?(?: (?:for (?:two|us|the two of us|both of us)|para (?:dos|nosotros|los dos|las dos|ambos)))?$/u.test(roomText);
        const roomReturn=/^(?:(?:i (?:want to|would like to)|i|quiero|quisiera|voy a)\s+)?(?:return to|go back to|head back to|go to|go up to|head up to|subo a|subir a|me voy a|regreso a|regresar a|vuelvo a|volver a|voy a|subimos a|subamos a|vamos a|regresamos a|volvemos a|nos vamos a|we (?:go(?: back| up)? to|return to|head (?:back|up) to))\s*(?:l )?\s*(?:my room|our room|the room|my rented room|mi cuarto|mi cuarto alquilado|mi habitacion|nuestr[oa] (?:cuarto|habitacion)|la habitacion|el cuarto|cuarto)(?: (?:juntos|juntas|together|de la mano|hand in hand))?$/u.test(roomText);
        const roomLeave=/^(?:i leave (?:my|the) room|leave (?:my|the) room|salgo de (?:mi|el) cuarto|salgo de (?:mi|la) habitacion)$/u.test(roomText);
        const inviteMatch=roomText.match(/^(?:(?:i|quiero) )?(?:invite|ask|invito a|invitar a|le pido a) (.+?) (?:to(?: talk in| come to| go to)?|a(?: conversar en| hablar en| ir a| venir a)?) (?:my room|my rented room|mi cuarto|mi habitacion)$/u);
        const namedGuest=inviteMatch?npcsHere(state).filter(n=>[n.name.en,n.name.es,n.name.en.split(' ')[0],n.name.es.split(' ')[0]].some(x=>folded(x)===inviteMatch[1])): [];
        const inviteId=namedGuest.length===1?'lodging:invite:'+namedGuest[0].id:null;
        const together=/^(?:let'?s go to my room|we go to my room|vamos a mi cuarto|vamos a mi habitacion)$/u.test(roomText);
        const togetherId=together&&activeRoom(state)?.invitedId?'lodging:return:'+activeRoom(state).invitedId:together&&ctx.conversation.focus?'lodging:invite:'+ctx.conversation.focus.id:null;
        const goingUp=activeRoom(state)&&!activeRoom(state).inside&&(goesUp(ctx.input.inCharacter)||goesOnward(ctx.input.inCharacter)&&unqualifiedForward(ctx.input.inCharacter)&&ctx.conversation.lastExchange&&speaksOfRoom((ctx.conversation.lastExchange.player||'')+' '+(ctx.conversation.lastExchange.reply||'').split(/[.!\n]/u).filter(x=>/\?/u.test(x)).join(' ')));
        const directRoom=roomRent?'lodging:rent':roomReturn||goingUp?'lodging:return':roomLeave?'lodging:leave':inviteId||togetherId;
        const mentionOnly=activeRoom(state)&&/^(?:(?:i (?:already )?(?:have|rented|have rented|booked)|i've rented)|(?:ya )?(?:tengo|alquile|he alquilado|reserve)) (?:a |my |un |una |mi )?(?:private room|room|cuarto(?: privado)?|habitacion(?: privada)?)(?: (?:at|in|en) (?:the |an |a |la |una )?(?:inn|posada))?$/u.test(roomText.replace(/^["“«]+|["”»]+$/gu,''));
        // "Merit, come with us to the evening walk": for somebody of the house, where to is only talk. A room is never that.
        const askedOut=roomText.replace(/¿/gu,'').replace(/\?+$/u,'').trim(),kinAsked=npcsHere(state).some(n=>ofTheHouse(state,n)&&namesIn(askedOut,n));
        const invitationText=kinAsked&&!speaksOfRoom(askedOut)?askedOut.replace(/(?<=(?:me|us|conmigo|nosotr[oa]s)) (?:a|al|to|for|para) [\p{L} ]{2,40}$/u,''):askedOut;
        const companionText=invitationText.match(/^(?:(?:i|i want to|quiero|yo)\s+)?(?:ask|tell|invite|le (?:pido|digo) a|invito a|pido a) (.+?) (?:to (?:come with (?:me|us)|accompany (?:me|us)|travel with me|join (?:me|us)|join my party|be(?:come)? my companion|rejoin my party)|que (?:(?:me|nos) acompane|venga (?:conmigo|con nosotr[oa]s)|viaje conmigo|se una a mi grupo|sea mi companer[oa]|vuelva a acompanarme)|a (?:(?:que )?ven(?:ir|ga) (?:conmigo|con nosotr[oa]s)|acompanar(?:me|nos)|unirse a mi grupo|ser mi companer[oa]))(?: again| de nuevo| otra vez)?$/u);
        const spokenInvite=invitationText.match(/^(?:(.+?)[,!:]\s*)?(?:please |por favor,? )?(?:(?:will you|would you like to|would you|can you|could you) )?(?:come with (?:me|us)|accompany (?:me|us)|travel with me|join (?:me|us)|join my party|be(?:come)? my companion|rejoin my party|let's go together|ven(?:te)? (?:conmigo|con nosotr[oa]s)|acompana(?:me|nos)|viaja conmigo|vamos juntos|vamos juntas|quieres (?:venir (?:conmigo|con nosotr[oa]s)|acompanarme|unirte a mi grupo|ser mi companer[oa]|volver a acompanarme|volver a unirte a mi grupo)|te gustaria (?:acompanarme|unirte a mi grupo|ser mi companer[oa])|unete a mi grupo|vuelve a acompanarme)(?: again| de nuevo| otra vez)?(?:,? por favor|,? please)?$/u);
        const soleGuest=privateScene(state)&&npcsHere(state).length===1?npcsHere(state)[0]:null;
        const companionName=companionText?.[1]||spokenInvite?.[1]||(spokenInvite?folded(textOf(state.npcs[ctx.conversation.focus?.id]?.name||soleGuest?.name,lang)):null);
        const companionHits=companionName?physicallyHere(state).filter(n=>[n.name.en,n.name.es,n.name.en.split(' ')[0],n.name.es.split(' ')[0]].some(n=>folded(n)===companionName)):[];
        const companionChoice=companionHits.length===1?offered.find(a=>a.id==='recruit:'+companionHits[0].id&&a.available):null;
        const partId=separationTarget(ctx.input.inCharacter,npcsHere(state).filter(n=>n.met||n.status==='companion'),state.history.focus,lang);
        const partAction=partId?offered.find(a=>a.available&&a.npc===partId&&['part','dismiss'].includes(a.kind)):null;
        const returnId=ctx.conversation.addressed?.id||ctx.conversation.visit?.id;
        const approach=returnId?offered.find(a=>a.available&&a.id==='approach:'+returnId):null;
        // "Didi, compro la ropa" and "(sin más charla) compro la ropa" are purchases too.
        const shopLine=ctx.conversation.addressed?ctx.input.inCharacter.replace(/^([\s*"'“«¡¿]*)[\p{L}'’-]+(?:\s+[\p{L}'’-]+)?\s*[,:!]\s*/u,'$1'):ctx.input.inCharacter;
        const noted=ctx.input.outOfCharacter.length>0;
        const marketAnswer=(!noted||!ctx.input.outOfCharacter.some(n=>HOLDS_BACK.test(folded(n))))?marketRequest(state,offered,shopLine):null;
        // Flowers, a toy, a song: the price list does not know them, so the narrator may price them.
        if(marketAnswer?.nobodySells&&!activeShop(state)&&everyday(ctx.input.inCharacter))unlisted=marketAnswer;
        const directMarket=unlisted?null:marketAnswer;
        const outfitSequence=!ctx.input.outOfCharacter.length&&(!directMarket||directMarket.kind==='change'||directMarket.id==='look:market')?typedOutfitSequence(state,offered,ctx.input.inCharacter):null;
        const sequence=!ctx.input.outOfCharacter.length?routinePlan(state,ctx.input.inCharacter,turn,scenario):null;
        const consumptionText=ctx.input.inCharacter.replace(/^[*]+|[*.!]+$/gu,'').trim();
        const consumptionIntent=!ctx.input.outOfCharacter.length&&!/["“”«»?¿]/u.test(consumptionText)&&routineFamily(consumptionText)==='consume'&&!unsafeRoutine(consumptionText)&&!/\b(?:sorb(?:o|os|ito)|trag(?:o|os|uito)|bocad(?:o|os|ito)|mordis(?:co|cos)|sips?|gulps?|swigs?|bites?|nibbles?|mouthfuls?)\b/u.test(folded(consumptionText));
        const consume=consumptionIntent?(consumeRequest(state,offered,consumptionText)||(atTheTable(consumptionText,servedLately(state))?null:{id:'look:consume',kind:'look',minutes:2,label:{en:'Clarify what to consume',es:'Aclara qué consumir'},marketResult:'unresolved',outcome:{text:{en:'You look for it among your things and it is not there. Name something you carry, or order it where food is served.',es:'Lo buscas entre tus cosas y no está. Nombra algo que lleves encima o pídelo donde sirvan comida.'},effects:[]}})):null;
        const claimedDoor=claimed?offered.find(a=>a.available&&a.personalPlaceId===claimed.id&&a.personalPlaceVerb==='enter'&&a.npc)||offered.find(a=>a.available&&a.personalPlaceId===claimed.id&&a.personalPlaceVerb==='enter'):null;
        const homeAction=claimedDoor||(!ctx.input.outOfCharacter.length?directPersonalPlace(ctx.input.inCharacter,state,offered):null);
        const shiftWait=!homeAction&&!ctx.input.outOfCharacter.length?directRoutineWait(ctx.input.inCharacter,state,offered):null;
        // Asleep on their feet in the common room: with a room paid upstairs, they go up first.
        const upstairs=!ctx.input.outOfCharacter.length&&activeRoom(state)&&!activeRoom(state).inside&&sameSpot(state,activeRoom(state))&&roomRestIntent(ctx.input.inCharacter,state)?offered.find(a=>a.available&&npcsHere(state).some(n=>n.status==='companion'&&a.id==='lodging:return:'+n.id))||offered.find(a=>a.available&&a.id==='lodging:return')||null:null;
        const requestedRest=!ctx.input.outOfCharacter.length&&activeRoom(state)?.inside?roomRestIntent(ctx.input.inCharacter,state):null;
        const appraiserRequest=!ctx.input.outOfCharacter.length&&krystaInquiry(state.history,ctx.input.inCharacter)&&ctx.inquiryLead==='look:krysta-appraiser'?offered.find(a=>a.available&&a.id===ctx.inquiryLead):null;
        if(appraiserRequest){selected=appraiserRequest;record.interpretation={affordance:selected.id,intent:ctx.input.inCharacter.slice(0,200),check:null,source:'local-inquiry'};}
        else if(agreement&&['hire','close'].includes(agreement.form)){
          selected=null;
          record.interpretation={affordance:null,intent:ctx.input.inCharacter.slice(0,200),check:null,source:'local-agreement'};
        }else if(payment&&!directMarket&&!sequence){
          selected=payment;
          record.interpretation={affordance:selected.id,intent:ctx.input.inCharacter.slice(0,200),check:null,source:'local-payment'};
        }else if(goingUp&&!sequence&&!outfitSequence&&!homeAction&&!ctx.input.outOfCharacter.length&&offered.some(a=>a.available&&a.id==='lodging:return')){
          selected=offered.find(a=>a.available&&a.id==='lodging:return');
          record.interpretation={affordance:selected.id,intent:ctx.input.inCharacter.slice(0,200),check:null,source:'local-lodging'};
        }else if(upstairs){
          selected=upstairs;
          record.interpretation={affordance:selected.id,intent:ctx.input.inCharacter.slice(0,200),check:null,source:'local-lodging'};
        }else if(requestedRest){
          selected=offered.find(a=>a.id===requestedRest&&a.available)||{id:'look:room-rest-unavailable',kind:'look',minutes:0,label:{en:'Check your room reservation',es:'Comprueba tu reserva'},outcome:{text:{en:'Your remaining paid room time is too short for that rest. You have not slept, paid, or advanced time.',es:'El tiempo que te queda de cuarto pagado no alcanza para ese descanso. No has dormido, pagado ni avanzado el tiempo.'},effects:[]}};
          record.interpretation={affordance:selected.id,intent:ctx.input.inCharacter.slice(0,200),check:null,source:'local-paid-room-rest'};
        }else if(homeAction){selected=homeAction;record.interpretation={affordance:selected.id,intent:ctx.input.inCharacter.slice(0,200),check:null,source:'local-personal-place'};}else if(shiftWait){selected=shiftWait;record.interpretation={affordance:selected.id,intent:ctx.input.inCharacter.slice(0,200),check:null,source:'local-routine-wait'};}else if(sequence){
          selected=sequence;
          record.interpretation={affordance:selected.id,intent:ctx.input.inCharacter.slice(0,200),check:null,source:'local-sequence'};
        }else if(consume){
          selected=consume;
          record.interpretation={affordance:selected.id,intent:ctx.input.inCharacter.slice(0,200),check:null,source:'local-consume'};
        }else if(outfitSequence){
          selected=outfitSequence;
          record.interpretation={affordance:selected.id,intent:ctx.input.inCharacter.slice(0,200),check:null,source:'local-outfit'};
        }else if(directMarket&&!(directMarket.kind==='change'&&/["“”«»?¿]/u.test(ctx.input.inCharacter))){
          selected=directMarket;
          record.interpretation={affordance:selected.id,intent:ctx.input.inCharacter.slice(0,200),check:null,source:'local-market'};
        }else if((companionText||spokenInvite)&&!ctx.input.outOfCharacter.length){
          selected=companionChoice||null;
          record.interpretation={affordance:selected?.id||null,intent:ctx.input.inCharacter.slice(0,200),check:null,source:'local-companion-invite'};
        }else if(partAction&&!ctx.input.outOfCharacter.length){
          selected=partAction;
          record.interpretation={affordance:selected.id,intent:ctx.input.inCharacter.slice(0,200),check:null,source:'local-separation'};
        }else if(approach&&!ctx.input.outOfCharacter.length){
          selected=approach;
          record.interpretation={affordance:selected.id,intent:ctx.input.inCharacter.slice(0,200),check:null,source:'local-rejoin'};
        }else if(ctx.conversation.roleTarget&&!ctx.input.outOfCharacter.length){
          selected=offered.find(a=>a.available&&a.kind==='talk'&&a.npc===ctx.conversation.roleTarget)||null;
          record.interpretation={affordance:selected?.id||null,intent:ctx.input.inCharacter.slice(0,200),check:null,source:'local-role-address'};
        }else if(directRoom&&!ctx.input.outOfCharacter.length){
          selected=offered.find(a=>a.available&&a.id===directRoom)||null;
          record.interpretation={affordance:selected?.id||null,intent:ctx.input.inCharacter.slice(0,200),check:null,source:'local-lodging'};
        }else if(mentionOnly&&!ctx.input.outOfCharacter.length){
          selected=offered.find(a=>a.available&&a.id==='talk:'+ctx.conversation.focus?.id)||null;
          record.interpretation={affordance:selected?.id||null,intent:ctx.input.inCharacter.slice(0,200),check:null,source:'local-room-mention'};
        }else if(ctx.conversation.visit){
          const v=ctx.conversation.visit;
          selected=v.present?offered.find(a=>a.available&&a.id===(v.handover||`talk:${v.id}`)):!v.lastKnown&&v.placeId===state.location.placeId&&v.siteId?offered.find(a=>a.available&&a.id===`move:${v.siteId}`):null;
          // If the known person is not reachable, give a grounded lead; never substitute a different NPC or buy passage.
          record.interpretation={affordance:selected?.id||null,intent:ctx.input.inCharacter.slice(0,200),check:null,source:'local-npc-visit'};
        }else if(contactSearch){
          selected=contactSearch;
          record.interpretation={affordance:contactSearch.id,intent:ctx.input.inCharacter.slice(0,200),check:null,source:'local-contact-search'};
        }else if((greeting||ctx.conversation.addressed?.greeting)&&target&&!ctx.input.outOfCharacter.length){
          selected=target;
          record.interpretation={affordance:target.id,intent:ctx.input.inCharacter,check:null,source:'local-greeting'};
        }else if(!ctx.input.outOfCharacter.length&&singleRoutine(state,offered,ctx.input.inCharacter)){
          selected=singleRoutine(state,offered,ctx.input.inCharacter);
          record.interpretation={affordance:selected.id,intent:ctx.input.inCharacter.slice(0,200),check:null,source:'local-step'};
        }else{
        // Social presets are deliberate button actions; typed requests retain their actual intent.
        // Purchases, outfit changes and consumption are only ever committed by the engine's own parsers
        // (an interpreted pick of them is refused below), so listing them would spend tokens on nothing.
        const interpretCtx={...ctx,affordances:[...(innHost(state)?[{id:'deal:propose',kind:'deal',label:lang==='es'?'Acordar varias noches; indica deal: días (jornada=10), meals breakfast|lunch|dinner':'Arrange several nights; fill deal: days (Cycle=10), meals breakfast|lunch|dinner'}]:[]),...ctx.affordances.filter(a=>!['social','buy','change','consume','deal'].includes(a.kind))]};
        const res = await narrator.interpret(interpretCtx);
        record.calls.push(res.usage);
        const v = validateInterpretation(res.proposal, interpretCtx);
        record.interpretation = v.value;
        record.rejected.push(...v.errors.map(why => ({ stage: 'interpret', why })));
        if (!v.ok) throw new TurnError('narrator_invalid', 'The narrator returned an unusable interpretation', 502);
        if (v.value.affordance==='deal:propose') {
          // The model only reads the wish. The engine prices it, and only the player's own words can pay.
          const w=v.value.deal;
          selected=w?dealRequest(state,ctx.input.inCharacter,{ai:{days:w.days,meals:{add:w.meals,drop:[]},us:w.companions,lodging:true,asks:false}}):null;
          if(selected)record.interpretation={...v.value,affordance:selected.id,source:'local-deal'};else record.rejected.push({stage:'interpret',why:'the proposed stay could not be priced'});
        } else if (v.value.affordance) {
          selected = offered.find(a => a.id === v.value.affordance && a.available) || null;
          if (!selected) record.rejected.push({ stage: 'interpret', why: 'affordance not available: ' + v.value.affordance });
        }
        if (!selected && v.value.check) narratorCheck = v.value.check;
        }
      }
    }

    if(!resume&&action.type==='free'&&selected?.shopVerb&&record.interpretation?.source!=='local-shop-visit'){selected=null;narratorCheck=null;record.rejected.push({stage:'interpret',why:'shop requires explicit visit or exit'});}
    // Personal interior transitions require the button or a conservative exact typed action.
    if(!resume&&action.type==='free'&&selected?.personalPlaceId&&record.interpretation?.source!=='local-personal-place'){selected=null;narratorCheck=null;record.rejected.push({stage:'interpret',why:'personal place requires explicit entry, exit or invitation'});}
    // A contact invitation is a commitment; ordinary chat may not recruit by model guess.
    if(!resume&&action.type==='free'&&selected?.kind==='recruit'&&(mayJoin(state,state.npcs[selected.npc])||(state.history.sceneApart||[]).includes(selected.npc))&&record.interpretation?.source!=='local-companion-invite'){
      const name=selected.npc;
      record.rejected.push({stage:'interpret',why:'personal or separated companion requires explicit invitation'});
      selected=offered.find(a=>a.available&&a.id==='talk:'+name)||null;
      narratorCheck=null;
    }
    // Never let a generic chat selection contradict an explicit present addressee.
    // Substantive non-dialogue actions and the inquiry safeguards remain authoritative.
    if(!resume&&action.type==='free'&&!oocOnly&&state.status==='active'&&ctx.conversation.addressed&&['talk','social'].includes(selected?.kind)&&selected.npc!==ctx.conversation.addressed.id){
      record.rejected.push({stage:'interpret',why:'talk target differs from explicit addressee'});
      selected=offered.find(a=>a.available&&a.id===`talk:${ctx.conversation.addressed.id}`)||null;
      narratorCheck=null;
      record.interpretation={affordance:selected?.id||null,intent:ctx.input.inCharacter.slice(0,200),check:null,source:'explicit-address'};
    }
    // Asking a different person never falls back to the old interlocutor. A concrete
    // role match can be used; otherwise the DM may describe an anonymous local's answer.
    if(!resume&&!oocOnly&&ctx.conversation.newAddressee&&['talk','social'].includes(selected?.kind)&&selected.npc!==ctx.conversation.roleTarget){
      record.rejected.push({stage:'interpret',why:'talk target differs from new addressee'});
      selected=ctx.conversation.roleTarget?offered.find(a=>a.available&&a.npc===ctx.conversation.roleTarget&&a.kind==='talk')||null:null;
      narratorCheck=null;
    }
    // A known person the player names, or the recipient of a quest item they carry, who is not here
    // is never replaced by someone who is (owner playtest: Oswin's satchel went to Emma). The engine
    // routes toward that person's last known district in this town, or selects nothing.
    if(!resume&&action.type==='free'&&!oocOnly&&state.status==='active'&&selected?.npc&&selected.personalPlaceVerb!=='enter'){
      const absent=absentTarget(state,ctx);
      const focusSpeech=selected.npc===state.history.focus&&(!absent?.moving||/[?¿"“«]/u.test(ctx.input.inCharacter));
      if(absent&&selected.npc!==absent.id&&!focusSpeech){
        record.rejected.push({stage:'interpret',why:'absent named person replaced by '+selected.npc});
        const route=absent.placeId===state.location.placeId&&absent.siteId&&absent.siteId!==state.location.siteId?offered.find(a=>a.available&&a.id==='move:'+absent.siteId):null;
        selected=route||null;narratorCheck=null;
        record.interpretation={affordance:selected?.id||null,intent:ctx.input.inCharacter.slice(0,200),check:null,source:'absent-target'};
      }
    }
    // Going up to the room with someone is never committed as going alone (owner playtest: the player
    // ended up alone inside and the NPC "vanished"). With an accepted invitation the pair goes together;
    // otherwise the invitation is asked, or the person answers here. No move, no charge, no assumed consent.
    if(!resume&&action.type==='free'&&!oocOnly&&state.status==='active'&&selected?.id==='lodging:return'){
      const company=companyIntent(state,ctx),along=!byMyself(ctx.input.inCharacter)&&(!company?.named.length||company.named.includes(roommate(state)?.id))?roommate(state):null;
      const group=offered.find(a=>a.available&&a.id==='lodging:return:group'),both=group&&!byMyself(ctx.input.inCharacter)&&(company?.named.includes(group.npc)&&company.named.includes(group.secondGuest)||/\b(?:with both|with the two of them|the three of us|con amb[oa]s|con l[oa]s dos|l[oa]s tres)\b/u.test(folded(ctx.input.inCharacter)));
      const withThem=both?group:along&&offered.find(a=>a.available&&a.id==='lodging:return:'+along.id);
      if(withThem){selected=withThem;record.interpretation={affordance:selected.id,intent:ctx.input.inCharacter.slice(0,200),check:null,source:'room-company'};}
      else if(company){
        // "We go up" after paying for two means the two, not the keeper who took the coins.
        const r=activeRoom(state),mate=!company.named.length&&!company.pronoun?npcsHere(state).find(n=>r?.guests?.includes(n.id)&&n.status==='companion'):null,t=mate?.id||company.target;
        const pick=t?((r?.invitedId===t||mate)&&offered.find(a=>a.available&&a.id==='lodging:return:'+t))||offered.find(a=>a.available&&a.id==='lodging:invite:'+t)||offered.find(a=>a.available&&a.kind==='talk'&&a.npc===t):null;
        record.rejected.push({stage:'interpret',why:'room return alone while the player asked for company'});
        selected=pick||null;narratorCheck=null;
        record.interpretation={affordance:selected?.id||null,intent:ctx.input.inCharacter.slice(0,200),check:null,source:'room-company'};
      }
    }
    if(!resume&&action.type==='free'&&!oocOnly&&!byMyself(ctx.input.inCharacter)&&selected?.personalPlaceVerb==='enter'&&!selected.npc&&roommate(state))selected=offered.find(a=>a.available&&a.id===selected.id+':'+roommate(state).id)||selected;
    if(selected?.id==='lodging:rent'&&action.type==='free'&&byMyself(ctx.input.inCharacter||''))selected={...selected,alone:true};
    // The person the player names (or hands something to) is the one who answers: an interpreted pick for
    // someone else, the current interlocutor included, is replaced by that person (owner playtest).
    if(!resume&&action.type==='free'&&!oocOnly&&state.status==='active'&&selected?.npc&&!record.interpretation?.source){
      const to=presentRecipient(state,ctx);
      if(to&&to!==selected.npc){
        record.rejected.push({stage:'interpret',why:'recipient '+to+' replaced by '+selected.npc});
        selected=offered.find(a=>a.available&&a.kind==='talk'&&a.npc===to)||null;narratorCheck=null;
        record.interpretation={affordance:selected?.id||null,intent:ctx.input.inCharacter.slice(0,200),check:null,source:'named-recipient'};
      }
    }
    // Walking or sailing somewhere "with" someone who is not a companion is an invitation, not a fact: the
    // person answers here and nobody leaves. Companions move with the player as before.
    if(!resume&&action.type==='free'&&!oocOnly&&state.status==='active'&&['move','travel'].includes(selected?.kind)){
      const company=companyIntent(state,ctx),t=company?.target,companion=t&&state.party.companions.includes(t);
      // With a party, "we" is the party: only a named outsider or "take her" makes it an invitation.
      const partyWalk=state.party.companions.length>0&&!company?.pronoun&&!(company?.named||[]).some(id=>!state.party.companions.includes(id));
      // "Vuelvo a los muelles con Nell", who works there: the way to her, not an invitation to whoever is here.
      const withWhom=/(?:^|\s)(?:con|with) (?:the |el |la )?([\p{L}]{2,})/u.exec(folded(doing(ctx.input.inCharacter)))?.[1];
      const waiting=withWhom&&!npcsHere(state).some(n=>folded(n.name.en).split(/\s+/u)[0]===withWhom)&&Object.values(state.npcs).some(n=>n.met&&folded(n.name.en).split(/\s+/u)[0]===withWhom);
      // Whoever is told goodbye is not asked along.
      const parting=!withWhom&&/(?<!\p{L})(?:me despido|nos vemos|adios|hasta (?:luego|pronto|manana|la vista)|goodbye|good bye|farewell|see you|take my leave)(?!\p{L})/u.test(folded(ctx.input.inCharacter));
      if(t&&!companion&&!partyWalk&&!waiting&&!parting&&!selected.sceneRoute){
        record.rejected.push({stage:'interpret',why:'left with '+t+' without agreement'});
        selected=offered.find(a=>a.available&&a.kind==='talk'&&a.npc===t)||null;narratorCheck=null;
        record.interpretation={affordance:selected?.id||null,intent:ctx.input.inCharacter.slice(0,200),check:null,source:'walk-company'};
      }
    }
    // The DM proposes, the player acts: an interpreted pick never turns a question, a refusal, a maybe or a
    // quoted line into travel, work, sleep, payment, movement, recruitment, parting, dropping or a roll.
    // The person being spoken to answers instead (or the narrator does). Engine-routed phrases are exempt.
    if(!resume&&action.type==='free'&&!oocOnly&&state.status==='active'&&(!record.interpretation?.source||['absent-target','room-company'].includes(record.interpretation.source))&&((selected&&!['talk','look'].includes(selected.kind))||narratorCheck)){
      const why=notAnAct(ctx.input.inCharacter), said=folded(ctx.input.inCharacter);
      // Asking someone here to join you is the request itself; their trust still decides (recruit rules).
      const askToJoin=why==='question'&&selected?.kind==='recruit'&&/\b(?:will you|would you|can you|could you|won'?t you|join me|come with me|travel with me|vienes|vendrias|quieres venir|me acompanas|me acompanarias|te unes|unete|viajas conmigo|viajarias conmigo)\b/u.test(said)&&!/\b(?:someday|some day|one day|later|tomorrow|maybe|perhaps|algun dia|mas tarde|manana|quizas|tal vez)\b/u.test(said);
      // "Vamos al cuarto, Nell" said to whoever shares it is the act: nobody has to narrate it twice.
      const letsGo=why==='speech'&&selected?.id?.startsWith('lodging:return')&&goesUp(ctx.input.inCharacter);
      if(why&&!askToJoin&&!letsGo){
        record.rejected.push({stage:'interpret',why:'not an act ('+why+'): '+(selected?.id||'check')});
        const focus=npcsHere(state).some(n=>n.id===state.history.focus)?offered.find(a=>a.available&&a.id==='talk:'+state.history.focus):null;
        selected=focus||null;narratorCheck=null;
        record.interpretation={affordance:selected?.id||null,intent:ctx.input.inCharacter.slice(0,200),check:null,source:'not-an-act'};
      }
    }
    // A food search is its own free action: no charge or automatic entry, regardless of the model's pick.
    // Other unmistakable inquiries may prompt dialogue or a free look, but cannot accept a paid offer.
    if(!resume && action.type==='free'&&!oocOnly&&state.status==='active'){
      const speech=folded(ctx.input.inCharacter);
      const bookedMention=/\b(?:i (?:already )?(?:have|rented|have rented|booked|paid for)|i've (?:rented|booked)|(?:ya )?(?:tengo|alquile|he alquilado|reserve|pague)) (?:a |my |the |un |una |mi |el |la )?(?:private room|room|cuarto|habitacion)\b/u.test(speech);
      if(bookedMention && record.interpretation?.source!=='local-outfit' && record.interpretation?.source!=='local-deal' && (selected?.price!=null||selected?.kind==='rest'||selected?.kind==='travel'||selected?.kind==='move'||selected?.id==='lodging:return'||selected?.id==='lodging:leave')){
        selected=offered.find(a=>a.available&&a.id==='talk:'+ctx.conversation.focus?.id)||null;narratorCheck=null;
        record.interpretation={affordance:selected?.id||null,intent:ctx.input.inCharacter.slice(0,200),check:null,source:'room-mention'};
      }
      if(selected?.id==='rest:inn'&&/\b(?:rent|book|alquil\w*|reserv\w*)\b/u.test(speech)&&/\b(?:room|cuarto|habitacion)\b/u.test(speech)){
        selected=null;narratorCheck=null;
      }
      const inquiry=['local-sequence','local-shop-visit','local-deal','local-group-payment'].includes(record.interpretation?.source)?null:informationIntent(ctx.input.inCharacter);
      if(selected?.kind==='consume'&&record.interpretation?.source!=='local-consume'){selected=null;narratorCheck=null;record.rejected.push({stage:'interpret',why:'consumption requires explicit owned item and consent'});}
      if(['buy','change'].includes(selected?.kind)&&!['local-market','local-outfit','local-shop-checkout','local-deal'].includes(record.interpretation?.source)){selected=null;narratorCheck=null;record.rejected.push({stage:'interpret',why:'purchase requires an explicit confirmed market request'});}
      if(inquiry==='meal'){
        selected=offered.find(a=>a.id==='look:meal')||offered.find(a=>a.id==='look');
        narratorCheck=null;
        record.interpretation={affordance:selected?.id||null,intent:ctx.input.inCharacter.slice(0,200),check:null,source:'information-seeking'};
      }else if(inquiry&&isCommitment(selected)&&!(/^(?:lodging:(?:leave|return)|home:(?:leave|enter)|shop:leave)/u.test(selected.id)&&!/[?¿]/u.test(ctx.input.inCharacter))){
        // Walking through a door of one's own costs nothing: a word that sounds like a question does not hold it shut.
        record.rejected.push({stage:'interpret',why:'inquiry does not authorize a transaction'});
        selected=null;narratorCheck=null;
        record.interpretation={affordance:null,intent:ctx.input.inCharacter.slice(0,200),check:null,source:'information-seeking'};
      }
    }
    // Walking out in the middle of a scene ("*I take her hand and we leave the inn* lead the way") really leaves.
    if(!resume&&action.type==='free'&&!oocOnly&&!direction&&!goalCommand&&state.status==='active'&&!narratorCheck&&(!agreement||agreement.level==='request'&&!agreement.bits)&&!payment&&(!selected||['talk','look'].includes(selected.kind)&&!selected.dealStage&&!selected.shopVerb&&!selected.price)){
      const door=!shoppingAsk&&exitOffer(state,offered,ctx.input.inCharacter);
      if(door){selected=door;record.interpretation={affordance:door.id,intent:ctx.input.inCharacter.slice(0,200),check:null,source:'local-exit'};}
    }
    // What is far below this character's strength, hands or wits simply works.
    let ease=null;
    if(!resume&&narratorCheck&&!inFight(state)){ease=effortless(state.character,narratorCheck);if(ease){narratorCheck=null;record.rejected.push({stage:'interpret',why:'no roll: easy for their '+ease});}}
    // Never stage or resolve a mathematically impossible check. Do not quietly reduce the DC:
    // the character can try another approach or obtain real preparation, rather than auto-succeed.
    // Pending plans from the old version are also resolved without dice or in-world effects.
    let blockedCheck=null;
    const requestedCheck=selected?.check||narratorCheck;
    if(requestedCheck&&previewCheck(state,requestedCheck).probability===0){
      blockedCheck=requestedCheck;
      selected=null;narratorCheck=null;
      record.rejected.push({stage:'interpret',why:'check beyond character’s maximum total; no dice rolled'});
    }
    // Freeze the approved check and the original action without consuming dice, time, items or story turns.
    // The service persists this plan with its original dice basis and restores it on a player Roll.
    if(deferChecks&&!resume&&(selected?.check||narratorCheck)){
      const c=selected?.check||narratorCheck, skill=c.skill;
      return {pending:{action,selected:selected?.id||null,interpretation:record.interpretation,
        check:{skill,dc:c.dc,mode:c.mode||'normal',stakes:c.stakes||'none',reason:c.reason||''},
        modifier:skillBonus(state.character,skill,practiceBonus(state,skill)).modifier},record};
    }

    // Resolve with server dice.
    let check = null, branch;
    const rollDie = dice.roll;
    if (selected?.check) {
      const r = skillCheck(state.character, selected.check.skill, { dc: selected.check.dc, mode: selected.check.mode || 'normal', practice: practiceBonus(state, selected.check.skill), rollD20: rollDie });
      check = { ...r, source: 'engine', stakes: null };
      branch = r.success ? (selected.critical&&(r.natural==='twenty'||r.total>=r.dc+(selected.margin||5))?selected.critical:selected.success) : selected.failure;
      if(branch.from)selected={...selected,...(branch.from.checkoutSteps?{checkoutSteps:branch.from.checkoutSteps}:{}),dealStage:branch.from.dealStage,...(branch.from.price!=null?{price:branch.from.price}:{}),outcome:branch};
    } else if (selected) {
      if(!oocOnly&&!direction)selected=forOthers(state,selected,resume?'':spoken,offered);
      branch = selected.outcome;
    } else if (narratorCheck) {
      const r = skillCheck(state.character, narratorCheck.skill, { dc: narratorCheck.dc, mode: narratorCheck.mode, practice: practiceBonus(state, narratorCheck.skill), rollD20: rollDie });
      check = { ...r, source: 'narrator', stakes: narratorCheck.stakes, reason: narratorCheck.reason };
      branch = inFight(state)&&improvised(fightHere(state),r.success) || { text: null, effects: [] };
    } else {
      branch = { text: blockedCheck?{en:'This approach is beyond what you can accomplish with the means at hand. A different approach, the right tools or someone’s help may open a way forward.',es:'Con los medios que tienes a mano, este enfoque está fuera de tu alcance. Quizá puedas buscar otra manera, las herramientas adecuadas o la ayuda de alguien.'}:null, effects: [] };
    }

    const effects = [...branch.effects];
    // A line of talk takes as long as the "talk" action. Two minutes a sentence, and whatever the DM added, still ate the day.
    const chatting=action.type==='free'&&!selected&&!narratorCheck&&!direction&&Boolean(ctx.conversation.focus)&&!takesTime(ctx.input.inCharacter);
    // "We dance for an hour" takes an hour.
    // Asleep under any other roof, or none: the night goes by, without the rest of a paid bed. At an inn or a shop
    // counter nobody lies down without a room, and the narrator is told so instead of telling a morning.
    const bed=action.type==='free'&&!selected&&!ctx.input.outOfCharacter.length?bedtime(ctx.input.inCharacter):null;
    const noBed=Boolean(bed&&bed!=='nap'&&!activeRoom(state)?.inside&&(publicKeeper(state)||activeRoom(state)));
    const asleep=bed&&!noBed&&!narratorCheck&&!direction&&!oocOnly&&!inFight(state)&&!lawStop(state)?sleepMinutes(bed,clockOf(state).time.hour*60+clockOf(state).time.minute):null;
    const spent=action.type==='free'&&!selected&&!narratorCheck&&!direction&&!oocOnly&&!inFight(state)&&!lawStop(state)&&!notAnAct(ctx.input.inCharacter)?spentMinutes(ctx.input.inCharacter,clockOf(state).time.hour*60+clockOf(state).time.minute)??asleep:asleep;
    const waited=action.type==='free'&&selected?.kind==='talk'&&!selected.shopVerb&&!selected.check&&!narratorCheck&&!direction&&!oocOnly&&!inFight(state)&&!lawStop(state)&&!notAnAct(ctx.input.inCharacter.replace(/"[^"]*"|“[^”]*”|«[^»]*»/gu,' '))?minutesBeforeTalk(ctx.input.inCharacter,clockOf(state).time.hour*60+clockOf(state).time.minute):null;
    const minutes = oocOnly || blockedCheck ? 0 : waited ? waited+(selected.minutes||0) : direction ? (signal==='out'&&!handoff?10:TALK_MINUTES) : (selected?.minutes ?? (narratorCheck ? TRY_MINUTES : spent ?? (chatting ? TALK_MINUTES : takesTime(ctx.input.inCharacter) ? 5 : ACT_MINUTES)));
    for (const e of effects) {
      if (!TRUSTED_EFFECTS.has(e.type) || !checkEffect(state, e, scenario)) throw new TurnError('effect_rejected', `Engine refused ${e.type}`, 409);
    }
    const restoring = selected?.kind === 'restore';
    let next;
    if (restoring) {
      // The world returns to the snapshot; the story's turn count and journal go on.
      if (!checkpoint || checkpoint.checkpoint?.turn !== state.checkpoint?.turn || checkpoint.checkpoint?.reason !== state.checkpoint?.reason) throw new TurnError('checkpoint_invalid', 'The checkpoint does not match this save', 409);
      next = validateState(migrateState(structuredClone(checkpoint)), world);
      if (next.status !== 'active' || next.health.current < 1 || JSON.stringify(immutableCharacter(next.character)) !== JSON.stringify(immutableCharacter(state.character))) throw new TurnError('checkpoint_invalid', 'The checkpoint is not a playable state', 409);
      const advancedChanged=Boolean(next.character.advanced)||Boolean(state.character.advanced);
      next.character=structuredClone(state.character);
      if(advancedChanged)rebaseProfileHealth(next);
      next.preferences = normalizeNarrative(state.preferences);
      next.language = state.language;
      restoreContacts(next,state);
      restoreTies(next,state);
      restorePersonalPlaces(next,state);followCabins(next,world);
      const checkpointOutcomes=structuredClone(next.history.outcomes||[]);
      next.history = { ...structuredClone(state.history), outcomes:checkpointOutcomes, restores: (state.history.restores || 0) + 1 };
    } else {
      next = selected?.routinePlan?.draft || structuredClone(state);
    }
    const notes = [...(selected?.routinePlan?.notes||[])];
    // Explicit table-talk corrections can redirect the conversation, never move or meet anyone.
    if (oocOnly && !goalCommand) {
      const fold = v => String(v || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
      const correction = fold(ctx.input.outOfCharacter.join(' ')).match(/(?:me referia a|me refiero a|hablaba con|le hablaba a|i meant|i was talking to|i am talking to|i'm talking to)\s+([^.!?,;]+)/);
      if (correction) {
        const words = correction[1].trim().split(/\s+/);
        const candidates = npcsHere(next).filter(n => (n.met || n.status === 'companion') && [fold(textOf(n.name,lang)), fold(textOf(n.name,lang)).split(/\s+/)[0]].some(name => name && (correction[1].trim() === name || words[0] === name)));
        if (candidates.length === 1) next.history.focus = candidates[0].id;
      }
    }
    const loaded=!restoring&&!oocOnly&&selected?.sail?.load?selected.sail.load.filter(c=>!applyBanking(world,next,'holding:ship:load:'+selected.sail.holding+':'+c.good+':'+c.lots+':'+selected.sail.from,turn,LIMITS).error):[];
    if(!selected?.routinePlan)applyResolvedStep(state,next,selected,effects,minutes,turn,scenario,notes,{restoring,oocOnly,direction});
    let tabUsed=null;
    if(!restoring&&!oocOnly&&selected){
      if(selected.tab?.add&&next.purse.bits<state.purse.bits)setTab(next,next.npcs[selected.npc],(tabWith(next,selected.npc)?.bits||0)+selected.tab.add,turn,LIMITS)&&moved(next,'deposit',next.npcs[selected.npc],selected.tab.add,turn);
      else if(selected.tab?.take&&next.purse.bits>state.purse.bits)moved(next,'closed',next.npcs[selected.npc],selected.tab.take,turn);
      else{tabUsed=coverByTab(state,next,selected);if(tabUsed)moved(next,'spent',tabUsed,tabUsed.used,turn);}
    }
    // An order about the ship given in the story is the same order as the button's.
    const shipOrdered=selected?.kind==='ship'&&!restoring&&!oocOnly?orderShip(next,selected.id,turn):null;
    if(shipOrdered?.error)record.rejected.push({stage:'interpret',why:'ship order refused: '+shipOrdered.error});
    // The player's own ship crosses with them: hull, cabin, captain and hold, and whatever the sea did to it.
    const voyage=selected?.sail&&!restoring&&!oocOnly&&next.location.placeId===selected.sail.to?sail(world,next,selected.sail,turn,luck,kindOf,{limits:LIMITS}):null;
    const traded=voyage&&selected.sail.sell?sellHold(next,selected.sail.holding,loaded,turn,selected.price||0):null;
    if(selected?.wed&&!restoring&&!oocOnly){
      const n=next.npcs[selected.npc],day=clockOf(next).dayOfStory;
      if(setBond(next,n,'married',day)){
        applyEffects(next,npcsHere(next).filter(x=>x.met).map(x=>({type:'npc_memory',npc:x.id,text:(x.id===n.id?'Married the player':'Was at the player’s wedding with '+n.name.en)+', day '+day+'.'})),turn,scenario,notes);
        if(!privateScene(next))addName(next,1,{en:'Married '+n.name.en,es:'Se casó con '+n.name.es},turn,day);
      }
    }
    // A present warms a friend, once a day. A stranger's liking is not for sale.
    for(const id of !restoring&&!oocOnly?selected?.handed||(selected?.kind==='give'&&selected.npc?[selected.npc]:[]):[]){
      const n=next.npcs[id],day=clockOf(next).dayOfStory;
      if(n?.saveLocal&&(n.status==='companion'||bondOf(next,n))&&n.softDay!==day)applyEffects(next,[{type:'relationship',npc:n.id,affection:1,soft:true}],turn,scenario,notes);
    }
    let fightEnd=null;
    if(!restoring&&!oocOnly&&branch?.fight){
      const day=clockOf(next).dayOfStory,region=world.regionOf(next.location.placeId),foe=selected?.foe?structuredClone(selected.foe):null;
      if(foe){
        // The watch included: whoever raises a hand to it is no longer being asked politely.
        if(next.law?.stop){delete next.law.stop;next.law.quietUntil=next.time.elapsedMinutes+1440;}
        if(foe.human){const kind=foe.armed?'assault':'brawl',seen=!privateScene(next);foe.crime=commit(next,kind,{seen,turn,day,region,victim:foe.npc}).id;if(seen||foe.npc)witnessed(state,next,kind,foe.npc,turn,scenario,notes);}
      }
      fightEnd=applyFight(next,branch.fight,foe);
      if(fightEnd)endFight(state,next,fightEnd,{turn,day,region,scenario,notes});
    }
    if(!restoring&&!oocOnly&&(branch?.law||branch?.keep)){
      const day=clockOf(next).dayOfStory,region=world.regionOf(next.location.placeId);
      if(branch.keep)keepGoods(next,{name:branch.keep,bits:0,stolen:true},turn,LIMITS);
      applyLaw(next,branch.law,{turn,day,region});
      if(branch.law?.op==='crime'&&branch.law.seen)witnessed(state,next,branch.law.crime,branch.law.victim,turn,scenario,notes);
    }
    // Paid for a stretch of work: who, how much and until when, in the player's accounts.
    const recordPay=(n,bits)=>{const work=readWork([ctx.input.inCharacter,...ctx.input.outOfCharacter].join(' '));if(work){const row=setWage(next,n,{bits,...work,extend:true},turn);wageNews.push(row);}moved(next,work?'wages':'paid',n,bits,turn);};
    const wageNews=[];
    if(selected?.groupPayments?.length&&effects.length&&!restoring){
      for(const p of selected.groupPayments){
        const n=next.npcs[p.npc];if(n)recordPay(n,p.bits);if(n?.service)n.service.paid=true;
        applyEffects(next,[{type:'npc_memory',npc:p.npc,text:'Received '+p.bits+' Bits from the player.'}],turn,scenario,notes);
      }
    }else if(selected?.kind==='pay'&&effects.length&&!restoring){
      const n=next.npcs[selected.npc];
      if(n?.service)n.service.paid=true;
      if(n&&selected.id==='pay:'+n.id)recordPay(n,selected.price);
      if(n&&selected.price>0)applyEffects(next,[{type:'npc_memory',npc:n.id,text:'Received '+selected.price+' Bits from the player.'}],turn,scenario,notes);
    }
    if(selected?.id==='look:krysta-appraiser'&&!oocOnly&&!restoring)meetKrystaAppraiser(next);
    let appraisalMessage=null;
    if(selected?.examineItem&&!oocOnly&&!restoring){
      if(selected.appraiserAccess==='meet')meetKrystaAppraiser(next);
      if(selected.appraiserAccess==='rejoin')next.history.sceneApart=(next.history.sceneApart||[]).filter(id=>id!==KRYSTA_APPRAISER_ID);
      const oldExamination=state.inventory.find(i=>i.id===selected.examineItem)?.examination;
      const oldQuote=oldExamination?.appraisal;
      const already=currentKrystaEstimate(oldQuote);
      const item=recordExamination(next,selected.examineItem,turn,world);
      if(item){
        appraisalMessage=appraisalText(item,lang,already,Boolean(oldQuote&&!already));
        if(item.examination.writtenAppraisal)appraisalMessage+='\n\n'+(oldExamination?.writtenAppraisal&&already?(lang==='es'?'Ya tienes la tasación escrita en tu inventario, adjunta al cristal. No necesitas otra copia.':'You already have the written appraisal in your inventory, attached to the crystal. No second copy is needed.'):(lang==='es'?'El tasador te entrega la tasación por escrito. Guardas el papel en tu inventario, adjunto al cristal. Es una nota de valoración, no un certificado del Registro.':'The Krystawright hands you the written appraisal. You keep the paper in your inventory, attached to the crystal. It is a valuation note, not a Registry certificate.'));
      }
    }else if(selected?.appraisalClarification)appraisalMessage=textOf(branch.text,lang);
    // A save-local food seller is an actual persistent, optional conversation partner, not new Atlas canon.
    if(selected?.id==='look:meal'){
      const loc=next.location, id=('local:food:'+loc.placeId+':'+(loc.siteId||'center')).slice(0,96);
      if(!next.npcs[id]&&Object.keys(next.npcs).length<LIMITS.npcs){
        const style=[...id].reduce((n,c)=>n+c.charCodeAt(0),0)%4;
        const names=['Mara Reed','Tobin Ash','Nessa Vale','Ivo Fen'];
        next.npcs[id]={id,entry:null,saveLocal:true,name:{en:names[style],es:names[style]},role:{en:'a local food seller',es:'alguien que vende comida'},placeId:loc.placeId,siteId:loc.siteId,status:'present',met:false,relationship:{trust:0,respect:0,affection:0,grievances:[]},memory:[]};
      }
    }
    if(selected?.shopVerb==='enter'&&!oocOnly&&!restoring){
      const kind=Object.hasOwn(VENUE_KEY,selected.venueKind)?selected.venueKind:'clothing';
      const named=selected.discoveryVenue;
      let vendor=selected.keeperId?next.npcs[selected.keeperId]:named?Object.values(next.npcs).find(n=>n.shopKind===kind&&n.placeId===named.placeId&&(n.siteId??null)===(named.siteId??null)&&folded(n.name.en)===folded(named.keeper.en)):venueKeeperAt(next,kind);
      if(!vendor){
        vendor=registerPerson(next,{name:named?.keeper.en||npcNameCandidates(world,next,LIMITS.npcs,publicNames)[0]?.name||null,role:kind==='inn'?{en:'Innkeeper',es:'Posadero'}:kind==='arms'?{en:'Armorer',es:'Encargado de la armería'}:{en:'Clothing shopkeeper',es:'Encargado de la tienda de ropa'},placeId:next.location.placeId,siteId:next.location.siteId,turn,limit:LIMITS.npcs});
        if(vendor)vendor.shopKind=kind;
      }
      if(vendor){if(named)vendor.venueName=named.name;vendor.status='present';vendor.seenTurn=turn;next.history[VENUE_KEY[kind]]=vendor.id;selected={...selected,npc:vendor.id};}
    }
    const sceneChanged=selected?.id==='go:story'||selected?.id==='go:story:leave'||JSON.stringify(state.location)!==JSON.stringify(next.location)||privateScene(state)!==privateScene(next)||publicKeeper(state)?.id!==publicKeeper(next)?.id;
    if(!selected?.routinePlan&&(restoring||sceneChanged)){next.history.sceneApart=storyFolk(next);next.history.focus=null;next.history.lastExchange=null;}
    if(selected?.kind==='downtime')closeDays(next);
    if(selected?.id==='go:story:join')next.history.sceneApart=[...new Set([...(next.history.sceneApart||[]),...storyFolk(next)])];
    if(selected?.along?.length){
      next.history.sceneApart=(next.history.sceneApart||[]).filter(id=>!selected.along.includes(id));
      for(const id of selected.along)if(next.npcs[id]?.offDuty){delete next.npcs[id].offDuty;placeNpc(next,id,next.location.placeId,next.location.siteId);}
    }
    if(!restoring&&!oocOnly){
      const old=next.history.storyPlace,trip=selected?.storyTrip,visited=trip?trip.name:storyHere(next)&&!old.folk&&!['go:story:leave'].includes(selected?.id)?old.name:null;
      const host=visited&&hostOf(state,visited[lang]),family=host?await familyTexts(state,host,spoken,recallPerson):null;
      if(old&&(trip||selected?.id==='go:story:leave'||signal==='out'&&!handoff||JSON.stringify(state.location)!==JSON.stringify(next.location)||publicKeeper(next)||privateScene(next))){
        delete next.history.storyPlace;
        if(sameSpot(next,old))next.history.sceneApart=[...new Set([...(next.history.sceneApart||[]),...[old.npc,...(old.folk||[])].filter(id=>next.npcs[id]?.status==='present'&&!selected?.along?.includes(id))])];
        if(selected?.stays&&next.npcs[selected.stays])sendAway(next,[next.npcs[selected.stays]]);
      }
      if(trip){
        clearPublicInterior(next);
        // Passers-by of the street stay in the street.
        const left=npcsHere(next).filter(n=>n.status!=='companion').map(n=>n.id);
        let n=null;
        if(trip.role){
          n=Object.values(next.npcs).find(n=>isImprovised(next,n)&&n.placeId===next.location.placeId&&n.status==='present'&&[n.role?.en,n.role?.es].some(x=>x&&sameRole(x,trip.role)))||registerPerson(next,{role:{en:trip.role,es:trip.role},placeId:next.location.placeId,siteId:next.location.siteId,turn,limit:LIMITS.npcs});
          if(n){
            Object.assign(n,{placeId:next.location.placeId,siteId:next.location.siteId??null});
            const word=folded(trip.role),told=[...lately(state)].reverse().flatMap(x=>x.split(/(?<=[.!?…])\s+/u)).find(x=>folded(x).includes(word));
            if(!n.memory.length)n.memory.push({turn,text:('Who they are in the story: '+trip.label+(told?'. '+told:'')).slice(0,LIMITS.memoryText)});
          }
        }
        next.history.sceneApart=[...new Set([...(next.history.sceneApart||[]),...left])].filter(id=>id!==n?.id);
        next.history.focus=n?.id||null;
        next.history.storyPlace={turn,placeId:next.location.placeId,siteId:next.location.siteId??null,name:trip.name,npc:n?.id||null};
      }
      if(host&&storyHere(next)){
        // Whoever stayed at home is found there.
        if(trip&&next.npcs[host.id].offDuty?.stays){bringBack(next,[next.npcs[host.id]]);placeNpc(next,host.id,next.location.placeId,next.location.siteId);}
        const folk=fillHouse(next,host,family,turn,publicNames);
        if(folk.length)next.history.storyPlace={...next.history.storyPlace,folk,host:host.id};
      }
      for(const id of next.history.storyPlace?.folk||[]){const n=next.npcs[id];if(n)nameHouseholdMember(next,world,n,LIMITS.npcs,publicNames);}
    }
    if(!selected?.routinePlan&&!oocOnly&&!restoring){
      if(['part','dismiss'].includes(selected?.kind)){
        if(personalCompanion(next,next.npcs[selected.npc]))next.npcs[selected.npc].companionSeparated=true;
        next.history.sceneApart=[...new Set([...(next.history.sceneApart||[]),selected.npc])];
        next.history.focus=null;next.history.lastExchange=null;
        clearPrivateGuest(next,selected.npc);
      }else if(['approach','recruit'].includes(selected?.kind)){
        next.history.sceneApart=(next.history.sceneApart||[]).filter(id=>id!==selected.npc);
        next.history.lastExchange=null;
      }else if(ctx.conversation.newAddressee){
        next.history.focus=null;next.history.lastExchange=null;
      }
    }
    let reunited=selected?.routinePlan?null:advanceContact(next,selected);
    // "Voy al Puerto Soberano y busco a Merit", with the lead that they are there: one message, one meeting.
    if(!reunited&&selected?.kind==='move'&&action.type==='free'&&!restoring){
      const c=(next.personalContacts||[]).find(c=>c.stage==='lead'&&c.placeId===next.location.placeId&&c.siteId===next.location.siteId&&!next.npcs[c.id]&&looksFor(ctx.input.inCharacter,c.name));
      if(c)reunited=advanceContact(next,{kind:'contact',contactId:c.id});
    }
    if(!selected?.routinePlan&&!restoring&&!oocOnly){
      preserveRoutineEncounter(state,next,selected,ctx.conversation.addressed?.id);
      if(selected?.kind==='dismiss')holdRoutinePhase(world,next,next.npcs[selected.npc],clockOf(next));
    }
    syncLiving(world,next,clockOf(next));
    const routineNotes=restoring||oocOnly?[]:routineTransitions(state,next,selected,lang);
    if(justJoined.length&&!restoring){const all=justJoined.map(id=>next.npcs[id]).filter(n=>npcsHere(next).some(x=>x.id===n.id)),many=all.length>1;if(all.length)routineNotes.push(joinedNames(all,lang)+(lang==='es'?many?' llegan y se reúnen contigo.':' llega y se reúne contigo.':many?' arrive and join you.':' arrives and joins you.'));}
    // Hired people sent home leave now and keep the job; whoever is due comes back.
    const wentHome=!shoppingAsk&&!restoring&&!oocOnly&&!direction&&action.type==='free'&&!['part','dismiss'].includes(selected?.kind)?sentHome(ctx.input.inCharacter,physicallyHere(state),state.history.focus):[];
    if(selected?.kind==='approach'&&next.npcs[selected.npc]?.offDuty)delete next.npcs[selected.npc].offDuty;
    if(!restoring&&!oocOnly)for(const n of backOnDuty(next)){placeNpc(next,n.id,next.location.placeId,next.location.siteId);if(!privateScene(next))routineNotes.push(lang==='es'?textOf(n.name,lang)+' vuelve a acompañarte.':textOf(n.name,lang)+' joins you again.');}
    // Friends and partners too: left behind in the player's own words, or found again where they stayed.
    const leftBehind=handoff?handoff.group:!shoppingAsk&&!restoring&&!oocOnly&&!direction&&action.type==='free'&&!['part','dismiss','approach','recruit'].includes(selected?.kind)?leavesBehind(ctx.input.inCharacter,npcsHere(state).filter(n=>n.met&&!n.shopKind&&!wentHome.includes(n)),state.history.focus):[];
    const stayedAt=spotOf(state);
    if(leftBehind.length){const words=partingWords(state,ctx.input.inCharacter,leftBehind);sendAway(next,leftBehind,partingSpot(state,leftBehind,words),words);}
    else if(!restoring&&!oocOnly&&spotOf(next)){const spot=spotOf(next);const there=Object.values(next.npcs).filter(n=>n.status==='companion'&&n.offDuty?.stays&&n.offDuty.spot===spot&&(n.offDuty.appointment?next.time.elapsedMinutes>=n.offDuty.until:spot!==stayedAt&&(!Object.values(next.npcs).some(m=>m.id!==n.id&&m.offDuty?.stays&&m.offDuty.spot===spot&&m.offDuty.until===n.offDuty.until)||next.time.elapsedMinutes>=n.offDuty.until)));bringBack(next,there);for(const n of there){placeNpc(next,n.id,next.location.placeId,next.location.siteId);if(!privateScene(next))routineNotes.push(lang==='es'?textOf(n.name,lang)+' vuelve a reunirse contigo.':textOf(n.name,lang)+' rejoins you.');}}
    if(wentHome.length){const words=partingWords(state,ctx.input.inCharacter,wentHome);if(eveningMeeting(words,next.time.elapsedMinutes)!==null)sendAway(next,wentHome,partingSpot(state,wentHome,words),words);else sendHome(next,wentHome.map(n=>n.id),ctx.input.inCharacter);}
    // Food ordered in talk: the engine keeps the order, brings it and charges it at the published price.
    const tableTalk=!selected||['talk','social','wait'].includes(selected.kind)||selected.kind==='look'&&!selected.marketResult&&!selected.dealStage;
    if(restoring)delete next.table;
    const correction=action.type==='free'&&next.table&&activeInn(next)?.id===next.table.venue&&
      mealCorrection([ctx.input.inCharacter,...ctx.input.outOfCharacter].join(' '),next.table.items)&&dropMeal(next);
    const tableChange=correction?{event:'cancelled',items:[]}:restoring||oocOnly||next.status!=='active'?null:tableTurn(next,{raw:action.type==='free'&&!direction&&tableTalk&&!agreement?ctx.input.inCharacter:'',turn,market:world.marketAt(next.location.placeId),venue:activeInn(next)?.id||null,toServer:Boolean(activeInn(next)&&(ctx.conversation.addressed?.id||state.history.focus)===activeInn(next).id),quiet:direction||!tableTalk||Boolean(check),credit:tabWith(next,activeInn(next)?.id)?.bits||0});
    if(tableChange?.event==='ordered'&&(tabWith(next,activeInn(next)?.id)?.bits||0)>=tableTotal(tableChange.items))tableChange.credit=true;
    if(tableChange?.event==='served'){
      const before={purse:{...next.purse}};
      // With an account at this house, the purse is not touched while it lasts.
      const onTab=tabWith(next,activeInn(next)?.id)?payFromTab(next,activeInn(next).id,tableChange.bits,{limits:LIMITS}):null;
      if(onTab){tableChange.tab=onTab;moved(next,'spent',onTab,onTab.used,turn);if(!onTab.rest)for(const d of next.table.served.slice(-tableChange.items.length))d.tab=true;}
      applyEffects(next,[{type:'bits',delta:-tableChange.bits,why:'purchase'}],turn,scenario,notes);
      reconcilePurseCoins(before,next);
    }
    if(selected?.routinePlan){if(selected.routinePlan.finalNpc)next.history.focus=selected.routinePlan.finalNpc;}
    else if(reunited)next.history.focus=reunited;
    // Whoever is spoken to on arrival, and is there, is who the player is with now.
    else if(selected?.kind==='move'&&spokenAfter(ctx.input?.inCharacter,metHere(next)))next.history.focus=spokenAfter(ctx.input.inCharacter,metHere(next));
    else if(sceneChanged&&next.party.companions.includes(state.history.focus)&&npcsHere(next).some(n=>n.id===state.history.focus)&&!selected?.npc&&!ctx.conversation.newAddressee)next.history.focus=state.history.focus;
    else if(selected?.npc&&npcsHere(next).some(n=>n.id===selected.npc&&(n.met||n.status==='companion')))next.history.focus=selected.npc;
    else if(ctx.conversation.visit&&selected&&npcsHere(next).some(n=>n.id===ctx.conversation.visit.id&&(n.met||n.status==='companion')))next.history.focus=ctx.conversation.visit.id;
    else if(ctx.conversation.addressed && !oocOnly && JSON.stringify(state.location)===JSON.stringify(next.location) && npcsHere(next).some(n=>n.id===ctx.conversation.addressed.id&&(n.met||n.status==='companion')))next.history.focus=ctx.conversation.addressed.id;
    let transition=selected?.groupWait?textOf(selected.outcome.text,lang):null;
    if(signal==='out'||handoff){next.history.focus=null;next.history.lastExchange=null;}
    if(handoff){
      const target=next.npcs[handoff.target.id],name=textOf(target.name,lang);
      // A known local who aged out of the active cast may be found again
      // on their own site. Never pull someone across town, past a shift or a dismissal.
      if(canSeekHere(next,target)&&sameSpot(next,target)&&target.status==='away')returnToScene(next,target);
      const found=physicallyHere(next).some(n=>n.id===target.id)&&!target.offDuty;
      if(found){bringBack(next,[target]);next.history.focus=target.id;}
      const lead=!found&&!target.offDuty&&target.status!=='gone'&&!sameSpot(next,target)?knownLocation(next,target):null;
      const where=lead?.site||lead?.place;
      const names=leftBehind.map(n=>textOf(n.name,lang));
      const list=names.length>1?names.slice(0,-1).join(', ')+(lang==='es'?' y ':' and ')+names.at(-1):names[0];
      const farewell=!list?'':lang==='es'?'Te despides de '+list+'. ':'You say goodbye to '+list+'. ';
      transition=selected?.keeperId&&found?farewell+(lang==='es'?'Entras en el salón principal. '+name+' te atiende en el mostrador.':'You enter the common room. '+name+' turns to you at the counter.'):farewell+(lang==='es'
        ? found?'Encuentras a '+name+'. Tienes su atención.':'Buscas a '+name+', pero no está aquí.'+(where?' Su última ubicación conocida es '+where+'.':'')
        : found?'You find '+name+'. You have their attention.':'You look for '+name+', but they are not here.'+(where?' Last known location: '+where+'.':''));
    }
    // Record only decided engine changes, not NPC promises or prose.
    const goalMessage=goalCommand?applyObjectiveCommand(next,goalCommand,turn):null;
    if(!restoring&&!oocOnly&&!direction){
      const relevant=pursuing||objectiveEngaged(state,inquiryText,selected?.id,initialLead,turn);
      recordObjective(world,state,next,{selected,delta:summarizeDelta(state,next),engaged:relevant,turn,check});
      restIdleObjective(next,turn);
    }
    // Narrate the decided result.
    let newOpportunity=null;
    if(!restoring&&!oocOnly&&!direction){
      resolveDirector(next,selected);
      const current=affordances(next);
      newOpportunity=advanceDirector(world,next,{clock:clockOf(next),turn,present:npcsHere(next).map(n=>n.id),offered:current,privateScene:privateScene(next),pursuing:pursuing&&activeObjective(next)?.kind!=='work',advanced:next.time.elapsedMinutes>state.time.elapsedMinutes});
    }
    const after = affordances(next);
    const lore = await loreFor(next,{ placeId: here(next).placeId, siteId: here(next).siteId, text:lookupText, language: lang, priorityIds: [...topicIds,...sceneLoreIds(world,next,clockOf(next),selected)], entryIds: selected?.kind === 'travel' ? [selected.to] : [contactContext(next,direction?{}:action,next.history.focus,world)?.atlasId].filter(Boolean) });
    const narrateBase=contextFor(next, action, after, lore);
    const appraisal=selected?.examineItem?await krystaAppraisalLore(world,lang,here(next).placeId):appraisalLore;
    if(appraisal)narrateBase.krystaAppraisal=appraisal;
    if(selected?.examineItem){
      narrateBase.customInventory=customInventoryContext(next,ctx.input.inCharacter,selected.id,KRYSTA_APPRAISER_ID);
    }
    // A real, optional offer, not a new player objective or an NPC commitment.
    if(newOpportunity)narrateBase.directorOffer=directorView(next,after).find(e=>e.id===newOpportunity.id);
    if(goalCommand)narrateBase.input=ctx.input;
    const billText=action.type==='free'?[ctx.input.inCharacter,...ctx.input.outOfCharacter].join(' . '):'';
    const billTurn=!groupPayment&&!shoppingAsk&&!restoring&&!direction&&!goalCommand&&next.status==='active'&&action.type==='free'&&!blockedCheck&&(!selected||['talk','look','social'].includes(selected.kind)&&!selected.marketResult&&!selected.dealStage||selected.kind==='pay')&&!tableChange&&!agreement;
    if(billTurn&&!activeShop(next)&&(unlisted||mayBill(billText))&&(!privateScene(next)||npcsHere(next).some(n=>n.status!=='companion')))narrateBase.billRule=billRule(dealRates(world,next.location.placeId),lang);
    // Work that was agreed in the story can be paid by whoever agreed to it.
    const heardLately=[...(state.history.replies||[]).slice(-6),state.history.lastExchange?.reply||''].filter(Boolean);
    if(billTurn&&!wagePay&&selected?.kind!=='pay'&&next.purse.bits===state.purse.bits&&(state.history.wages?.at(-1)?.turn??-9)<turn-1&&npcsHere(next).length&&(mayWage(billText)||claimsPay(billText))){
      const f=wageFigures([...heardLately].reverse());narrateBase.wageRule=wageRule(f.earned??f.offer);
    }
    const arrived=restoring||oocOnly?null:arrivalFact(state,next,selected);
    let tableMark=null;
    // A row of the Adventurers tables, as background. Not over anything that already has the scene.
    if(!restoring&&!direction&&!oocOnly&&!goalCommand&&!check&&!agreement&&!payment&&!tableChange&&!newOpportunity&&!pursuing&&!narrateBase.billRule&&!openBill(next)&&!openDeal(next)&&!selected?.dealStage&&!selected?.marketResult&&next.status==='active'&&!privateScene(next)&&!activeShop(next)){
      const reason=rollReason({inn:Boolean(activeInn(next)),text:ctx.input.inCharacter,selected,moved:Boolean(arrived)||JSON.stringify(state.location)!==JSON.stringify(next.location)});
      const rolled=rollTable(world,next,{reason,turn,inn:Boolean(activeInn(next))}),row=rolled?.row;
      if(row){tableMark=rolled.mark;narrateBase.tableRoll=rollNote(row,lang);record.tableRoll={reason,id:row.id};}
    }
    if(openBill(next))narrateBase.openBill={name:next.history.bill.name,price:dealMoney(next.history.bill.bits,lang),paid:false};
    if(directedNpc)narrateBase.conversation.directedSpeaker={id:directedNpc.id,name:textOf(directedNpc.name,lang)};
    if(pursuing&&!oocOnly&&activeObjective(next)){
      const lead=objectiveLead(world,next,after);
      narrateBase.objective=objectiveContext(next,true,lead);
      if(narrateBase.objective.stalled)narrateBase.pacing='possible_stall';
      if(lead){narrateBase.inquiryLead=lead;narrateBase.affordances.sort((a,b)=>Number(b.id===lead)-Number(a.id===lead));}
    }
    if(selected?.id==='look:krysta-appraiser')narrateBase.inquiryLead='talk:'+KRYSTA_APPRAISER_ID;
    // The market list stays in the interface; the narrator sees it in full only when the turn is about
    // buying, otherwise the four most relevant goods (ranked by the player's words) are enough for choices.
    const marketTurn=clothingTopic(ctx.input.inCharacter||ctx.input.outOfCharacter.join(' '))||['buy','change'].includes(selected?.kind)||/^look:(?:market|quote)/.test(selected?.id||'');
    if(shoppingAsk)narrateBase.affordances=narrateBase.affordances.filter(a=>a.kind!=='buy'&&!a.id.startsWith('shop:'));
    if(!marketTurn){let goods=0;narrateBase.affordances=narrateBase.affordances.filter(a=>a.kind!=='buy'||++goods<=4);}
    if(justJoined.length)delete narrateBase.repeatedRequest;else if(ctx.repeatedRequest){const d=summarizeDelta(state,next);if(!confirmedOutcome(state,next,selected,check,turn,restoring)&&!d.discovered.length&&!d.relationships.length)narrateBase.repeatedRequest=ctx.repeatedRequest;else delete narrateBase.repeatedRequest;}
    const shopTalk=!restoring&&!oocOnly&&!direction&&!marketTurn&&action.type==='free'&&SHOPPING.test(folded(ctx.input.inCharacter))?shopNote(next,ctx.input.inCharacter,after,lang):null;
    const advice=!restoring&&!oocOnly&&shipsHere(next).length?shipAdvice(next,affordances(next),{text:action.type==='free'?action.text:'',selected}):null;
    const narrateCtx = {
      ...narrateBase,
      resolution: {
        ...(shoppingAsk?{shoppingInvitation:'Stay here. This is a request for someone else to take others shopping. Respect the change of addressee. Let '+(shoppingAsk.to?.name||'the intended person if clearly present')+' answer the request in character, including who else was invited. Others present may react. Leave any earlier negotiation open. No catalogue, prices, agreement on anyone’s behalf, departure, purchases or payment.'}:{}),
        ...(selected?.groupPayments?{groupPayment:{done:selected.groupPayments.length>0,facts:textOf(selected.outcome.text,lang),rule:'These are the exact resolved payments. Do not leave money in hand, add another charge, infer ownership, or ask for confirmation. Answer the rest of the player’s message. If no coins moved, say why.'}}:{}),
        information: !shoppingAsk&&!groupPayment&&action.type==='free'&&!oocOnly&&!['local-sequence','local-shop-visit','local-deal'].includes(record.interpretation?.source)?informationIntent(ctx.input.inCharacter):null,
        oocOnly, ...(selected?.initiative?{personalInitiative:selected.initiative}:{}), ...(direction?{direction:true}:{}), intent: record.interpretation?.intent || null,
        affordance: selected ? { id: selected.id, kind: selected.kind, label: textOf(selected.label, lang), ...(selected.npc?{npc:selected.npc}:{}) } : null,
        check: check ? { skill: check.skill, dc: check.dc, total: check.total, success: check.success, natural: check.natural, stakes: check.stakes } : null,
        authored: [branch.text?textOf(branch.text,lang).slice(0,routineNotes.length?850:1100):null,...routineNotes].filter(Boolean).join(' ')||null,
        ...(selected?.marketResult?{marketResult:selected.marketResult}:{}),
        ...(selected?.examineItem?{appraisalItem:selected.examineItem}:{}),
        ...(selected?.wearItem?{outfitChange:true}:{}),
        ...(selected?.routinePlan||selected?.checkoutSteps?{steps:(selected.routinePlan?.steps||selected.checkoutSteps).map(s=>({id:s.id,label:textOf(s.label,lang).slice(0,100),bits:s.bits,minutes:s.minutes}))}:{}),
        delta: summarizeDelta(state, next),
        ...(arrived?{arrival:{at:textOf(arrived,lang),rule:"The journey or entrance is complete. Start at the destination after at most one brief transition. Show what is happening there now; do not keep walking, ask whether to go, repeat the fare or put the player back at the origin. Answer any speech meant for the arrival."}}:{}),
        ...(ease?{ease:'No roll: with their '+ease+' this is easy. It works; show how little it costs them.'}:{}),
        ...(shopTalk?{market:shopTalk}:{}),
        ...(tableChange?{table:tableNote(tableChange)}:{}),
        ...(selected?.kind==='downtime'?{downtime:{facts:textOf(downtimeText(selected.plan,coinMoney),lang),days:selected.plan.days,rule:'The player let these days go by. Tell them as a short montage: two or three concrete moments, built on what the player said they would do and with whom, then arrive at the present moment, here, now, with something ordinary to answer or do. The facts are what happened: work the happenings and any rumor into the montage in your own words. The server prints them under your text: do not repeat the figures. Nobody waited on the spot all this time. Decide nothing important for the player: no promises, purchases, romance steps, injuries, deaths, new debts or quests solved off screen.'}}:{}),
        ...(coinSwap?{coinExchange:coinSwap.done?{done:true,facts:textOf(exchangeText(coinSwap.done),lang),rule:'The Reckoners have just made this exchange: tell it as done, briefly, with whoever is here. The new coins are in the purse now. The server prints the figures under your text. Nothing is left to count, sign or confirm.'}:{done:false,why:coinSwap.why,rule:'No coins changed. Say so in character and what is missing; never tell the exchange as done.'}}:{}),
        ...(shipOrdered&&!shipOrdered.error?{shipOrder:{done:textOf(shipOrdered.fact,lang),rule:'Settled now. Whoever is named reacts briefly, in character. Do not repeat the figures: the server prints them.'}}:{}),
        ...(advice?.asked&&advice.options.length?{shipAdvice:{captain:advice.captain?textOf(advice.captain.name,lang)+(advice.here?'':' (not in this scene)'):'nobody yet',options:advice.options.map(a=>textOf(a.label,lang)),rule:'The player asks what to do with the ship. If the captain is here, they give their opinion of these options in their own voice, preferring the first; with no captain here, whoever is here may speak of them plainly. Invent no other port, price or cargo. Nothing is loaded or sailing until the player chooses.'}}:{}),
        ...(voyage?{voyage:{ship:voyage.ship,facts:[textOf(voyageText(voyage,coinMoney),lang),traded?textOf(traded,lang):''].filter(Boolean).join(' '),master:voyage.captain?textOf(voyage.captain,lang):'the player',rule:'The player crossed on their own ship. One or two concrete moments of the crossing, aboard, with whoever sails with them; then the landfall, now. The facts are all that happened to the ship: no other damage, loss, attack or delay. The server prints them under your text.'}}:{}),
        ...(waited?{timePassed:waited+' minutes have gone by first, as the player said; clock is the time now. Show them pass in a sentence, then answer what was said.'}:{}),
        ...(spent?{timePassed:spent+' minutes have gone by doing this, as the player said; clock is the time now. Tell how they went.'}:{}),
        ...(leftBehind.length?{parting:leftBehind.map(n=>textOf(n.name,lang)).join(', ')+' stays behind or takes leave now. At most a goodbye; after it they are not in the scene.'}:{}),
        ...(wentHome.length?{leaving:wentHome.map(n=>textOf(n.name,lang)).join(', ')+' takes leave and goes home now. They are still hired and return later. Do not keep them in the scene.'}:{}),
        ...(agreement?{agreement:agreementNote(agreement,lang)}:{}),
      },
    };
    // Whoever is being hired or paid is who the line is for, with or without a "Pim, …".
    const partner=agreement?.target||(selected?.kind==='pay'?selected.npc:null);
    if(partner&&!narrateCtx.conversation.addressed&&narrateCtx.npcs.some(n=>n.id===partner)){
      const who={id:partner,name:textOf(next.npcs[partner].name,lang)};
      narrateCtx.conversation={...narrateCtx.conversation,addressed:who,focus:who};
    }
    let initiativeOwner=null,opportunity=null,wishCue=null;
    let metNight=null,resumeFor=null,sceneOver=false,tie=null,dialogueRelationship=null,dialogueLeaving=false;
    // Everybody the player knows who is not in this scene. Never sent to the model as a list to use.
    const leavingNow=new Set([...leftBehind,...wentHome].map(n=>n.id).concat(['part','dismiss'].includes(selected?.kind)?[selected.npc]:[]));
    narrateCtx.absent=Object.values(next.npcs).filter(n=>n.met&&!n.unnamed&&n.status!=='gone'&&!leavingNow.has(n.id)&&!narrateCtx.npcs.some(x=>x.id===n.id)&&(n.offDuty||(next.history.sceneApart||[]).includes(n.id)||!isImprovised(next,n))).map(n=>({id:n.id,names:[...new Set([textOf(n.name,lang),n.name.en,n.name.es])]}));
    narrateCtx.cast=castOf(next,npcsHere(next).filter(n=>n.met||n.status==='companion'),{text:ctx.input.inCharacter||'',name:n=>textOf(n.name,lang),where:n=>textOf(world.entry(n.placeId)?.title,lang)||''});
    if(!restoring&&!oocOnly&&(!direction||signal)&&ctx.sceneScope===narrateBase.sceneScope){
      const replies=sceneReplies(state,narrateBase.sceneScope);if(replies.length)narrateCtx.replies=replies;
    }
    if(signal==='stuck'&&!restoring){
      const last=state.history.lastExchange;
      narrateCtx.resolution.signal=signalRule(signal);
      if(sameSpot(state,last)&&state.history.recent.at(-1)?.action==='free'&&last.player)
        narrateCtx.resolution.signal+=' Previous attempt (context only): '+JSON.stringify(last.player.slice(0,220));
      delete next.history.requestStall;
    }else if(signal&&!restoring){narrateCtx.resolution.signal=signalRule(signal,sceneReplies(state,ctx.sceneScope));narrateCtx.conversation={...narrateCtx.conversation,lastExchange:null};delete next.history.requestStall;}
    // Another night is paid downstairs; upstairs the narrator must not take it as paid.
    if(action.type==='free'&&!selected&&!restoring&&!oocOnly&&activeRoom(state)?.inside&&/(?<!\p{L})(?:(?:otra|una) noche(?: mas)?|another night|one more night|an extra night)(?!\p{L})/u.test(folded(ctx.input.inCharacter))&&/(?<!\p{L})(?:pag\p{L}*|alquil\p{L}*|reserv\p{L}*|pay\p{L}*|rent|book|extend|extiend\p{L}*)(?!\p{L})/u.test(folded(ctx.input.inCharacter)))narrateCtx.resolution.room_counter='Another night is paid to the innkeeper at the counter downstairs. Nothing has been charged or added yet: say so in passing.';
    if(noBed&&!restoring&&!oocOnly&&!direction)narrateCtx.resolution.no_bed=activeRoom(state)?'The player wants to sleep, but the room they have paid for is somewhere else: nobody has slept and it is still the same hour. Point them there, kindly.':'The player wants to sleep, but no room is paid for here: nobody has slept and it is still the same hour. Show it kindly, and the room that can be rented at the counter.';
    if(!restoring&&!oocOnly&&!direction&&!selected&&!check&&ctx.conversation.lastExchange?.reply&&ctx.sceneScope===narrateBase.sceneScope&&goesOnward(ctx.input.inCharacter)&&unqualifiedForward(ctx.input.inCharacter))narrateCtx.resolution.onward=ONWARD_DIRECTION;
    if(!restoring&&!oocOnly&&(!direction||signal)){
      const near=(['romance:fade','romance:group'].includes(selected?.id)||selected?.wed?{id:selected.npc}:null)||narrateCtx.conversation.addressed||narrateCtx.conversation.focus,last=narrateCtx.conversation.lastExchange;
      const day=clockOf(next).dayOfStory,here=npcsHere(next),was=Boolean(intimateWith(state,npcsHere(state))),said=action.type==='free'?ctx.input.inCharacter:'',today=here.find(n=>n.id===near?.id&&isCouple(bondOf(next,n))&&bondOf(next,n).lastDay===day),over=signal==='out'&&(was||Boolean(today))||Boolean(today)&&movesOn(said)||was&&(movesOn(said)||['move','travel','rest','work','buy','wait'].includes(selected?.kind)),going=was&&!over,sharedAsk=groupEligible(next,here,{inside:privateScene(next),day})&&(selected?.id==='romance:group'||groupInvitation(said)),special=selected?.id==='romance:fade'||selected?.wed||sharedAsk;
      // Nobody in particular was spoken to: whoever shares the player's life may speak first.
      const loved=here.find(n=>n.id===near?.id)||(near?null:here.find(n=>n.id===state.history.intimate?.npc&&was)||here.find(n=>isCouple(bondOf(next,n))))||null;
      sceneOver=over;
      const nearYoungNow=youngHere(next,here);
      const busy=Boolean(over||special||check||inFight(next)||fightEnd||unwilling||selected?.price!=null||selected?.dealStage||['buy','sell','work','quest','service','pay'].includes(selected?.kind)||lawStop(next));
      const refused=loved&&action.type==='free'&&(saysNotNow(ctx.input.inCharacter)||refusesCloseness(ctx.input.inCharacter,{going:was}))&&(was||bondOf(next,loved));
      if(refused)sceneOver=true;
      const paused=loved?.said?.refusal?.paused;
      if(paused&&!refused&&!busy&&!special&&near?.id===loved.id&&!ctx.input.outOfCharacter.length){
        // Their own words, or a step only they can take; or going on with what they asked for a moment ago.
        if(asksToResume(said,{heard:[last?.player,last?.reply].filter(Boolean).join(' . ')})||bold!=null&&bold===loved.id){resumeFor=loved.id;noteInvite(next.npcs[loved.id],turn);}
        else if(stillAsking(loved,turn)&&speaksOfCloseness(said))resumeFor=loved.id;
      }
      // What the line holds is answered first; a first step of their own waits for another reply.
      const holds=loved&&action.type==='free'&&!nearYoungNow&&(going||bondOf(next,loved)||speaksOfCloseness(said))?lineHolds(said,{going}):[],concrete=holds.some(k=>k!=='question'&&k!=='request')||holds.length>0&&(going||speaksOfCloseness(said));
      // What the line does to them, before they answer: a hurt, an apology heard, a partner who watches.
      const partners=romancePartners(next,here);
      if(!nearYoungNow&&!ctx.input.outOfCharacter.length&&said){
        hearLine(next,{text:said,person:partners.find(n=>n.id===loved?.id)||null,witnesses:near?partners.filter(n=>n.id!==near.id&&isCouple(bondOf(next,n))):[],held:lineHolds(said),day,nature:n=>natureOf(next,n),willing:!unwilling});
        if(loved)takeSpace(loved,day,natureOf(next,loved),speaksOfCloseness(said)&&!lineHolds(said).includes('sorry'));
      }
      const nearYoung=nearYoungNow,act=loved&&!paused&&!special&&!nearYoung&&!concrete&&!speaksOfNight(loved,said)?firstStep(next,loved,{day,alone:privateScene(next)&&here.length===1,going,busy,text:action.type==='free'?ctx.input.inCharacter:''}):null,step=act?.text||null;
      if(refused)noteStep(next,loved,turn,{quiet:12});else if(over&&loved)noteStep(next,loved,turn,{calm:6});else if(step)noteStep(next,loved,turn,{key:act.key});
      const heart=loved&&!special&&!nearYoung?heartOf(next,loved,{day,going,alone:here.length===1}):null;
      // Word from a partner who is somewhere else, when the day has a quiet moment.
      const away=!loved&&!near&&!busy&&!direction&&['rest','wait','look','move','lodging'].includes(selected?.kind)?awayWord(next,here.map(n=>n.id),day):null;
      if(away){
        const w=away.n,where=textOf(world.entry(w.placeId)?.title,lang),h=heartOf(next,w,{day});
        w.wroteDay=day;noteStep(next,w,turn);
        applyEffects(next,[{type:'npc_memory',npc:w.id,text:'Sent word to the player, day '+day+'.'}],turn,scenario,notes);
        narrateCtx.romanceRule='Word arrives from '+textOf(w.name,lang)+', the player’s partner, who is not here'+(where?' but in '+where:'')+': a note, a messenger, or something small left for the player. After what the player did, tell in two or three lines what it says, reported, without quotation marks and without a speaker: something they miss, by who they are ('+h.nature+'), and a concrete wish to see the player. They do not appear, and nothing is agreed for the player. Suggestion only.';
      }
      // After the player has moved on, ordinary talk is ordinary talk until they reach for the other again.
      const settled=!resumeFor&&!step&&!over&&!special&&!refused&&action.type==='free'&&quietNow(state)&&!speaksOfCloseness(said)&&!speaksOfMarriage(said);
      const rule=away||settled?null:nearYoung&&loved&&!special?(romancePossible(next,loved)&&(isCouple(bondOf(next,loved))||speaksOfCloseness(said))?NEAR_YOUNG:null):romanceRule(next,loved,[ctx.input.inCharacter,last?.player,last?.reply].filter(Boolean).join(' . '),day,privateScene(next),{heart,step,over:over&&!refused,refused:Boolean(refused),holds:concrete?holds:[],setting:relationshipSetting(next,here,privateScene(next)),bold:bold!=null&&bold===near?.id||Boolean(resumeFor),fading:selected?.id==='romance:fade',going,wedding:selected?.wed?world.regionOf(next.location.placeId)||'anywhere':null});
      if(rule&&!unwilling)narrateCtx.romanceRule=paused&&!resumeFor&&!refused&&!nearYoung&&!special
        ? 'Respect the earlier pause. Answer warmly in character within the exact scope offered. No escalation, renewed invitation or interlude.' : resumeFor&&!nearYoung ? RESUME_RULE+' '+rule : rule;
      // A group request is answered by all actual participants, not the current focus.
      const sharedRule=!unwilling&&!refused&&!over&&groupEligible(next,here,{inside:privateScene(next),day})&&groupSceneRule(here,{requested:sharedAsk,going:going&&momentIds(state.history.intimate).length>1,fading:selected?.id==='romance:fade'&&momentIds(state.history.intimate).length>1});
      if(sharedRule)narrateCtx.romanceRule=sharedRule;
      // What was said once the scene had closed, and the first time they meet after it.
      if(loved&&!step&&!unwilling&&!nearYoung&&!refused&&!over&&!special&&!going&&!busy&&!signal&&romancePossible(next,loved)&&bondOf(next,loved)&&bondOf(next,loved).stage!=='ended'&&next.preferences.romance==='private'){
        const night=nightRule(next,loved,{day,hour:clockOf(next).time.hour,text:said,alone:here.length===1});
        if(night){narrateCtx.romanceRule=[narrateCtx.romanceRule,night.line].filter(Boolean).join(' ');if(night.morning)metNight=loved.id;}
      }
      // Only the recipient remembers what the player said.
      const activePartner=was&&momentIds(state.history.intimate).includes(loved?.id);
      if(loved&&(near?.id===loved.id||activePartner)&&!nearYoung&&!signal&&romancePossible(next,loved)){
        const bond=bondOf(next,loved);
        // Even a first private moment can end before a formal bond exists.
        if(refused&&(activePartner||bond&&bond.stage!=='ended'))rememberSaid(next.npcs[loved.id],['refusal'],day);
        else if(holds.length&&!unwilling&&!ctx.input.outOfCharacter.length&&bond&&bond.stage!=='ended')rememberSaid(next.npcs[loved.id],holds,day);
      }
      // The current reply has precedence over optional romantic beats. This is a
      // tone hint only; it cannot open romance, assume consent or add an effect.
      dialogueLeaving=Boolean(over||refused||unwilling);
      if(rule&&!dialogueLeaving&&!nearYoung&&!special&&!busy&&next.preferences.romance==='private'&&loved&&romancePossible(next,loved)&&bondOf(next,loved)?.stage!=='ended'){
        dialogueRelationship=loved.id;
      }
      // Everybody else has a life too.
      const talker=near&&here.find(n=>n.id===near.id);
      // One initiative a reply: the first meeting after a night is already theirs.
      const own=!shoppingAsk&&talker&&!metNight&&!lineHolds(said,{going}).length&&!step&&!going&&!over&&!busy&&!signal&&!away&&!refused&&action.type==='free'&&!selected&&!agreement&&!payment&&!narrateCtx.resolution.onward?ownMove(next,talker):null;
      if(own)initiativeOwner=talker.id;
      if(own)narrateCtx.resolution.unasked='Answer the player first. Then '+textOf(talker.name,lang)+', unasked, '+own+'. By their own portrayal and motives; no payment, gift, deal or departure.';
      // Something between two others, when one of them is here. One small thing at a time, never over business or a private scene.
      if(!unwilling){tie=tieRule(next,here,{lang,day,calm:!metNight&&!refused&&!holds.length&&!busy&&!going&&!step&&!own&&!was&&!signal&&!away&&!special&&!direction&&!narrateCtx.resolution.onward,text:said});if(tie)narrateCtx.tieRule=tie.text;}
      const brawl=fightRule(next,{text:action.type==='free'?ctx.input.inCharacter:'',last:last?.reply||'',failed:Boolean(check&&!check.success&&check.stakes==='harm')});
      if(brawl&&!fightEnd)narrateCtx.fightRule=brawl;
      const law=inFight(next)||fightEnd?null:lawRule(next,{text:action.type==='free'?ctx.input.inCharacter:'',priv:privateScene(next),day:clockOf(next).dayOfStory,region:world.regionOf(next.location.placeId)});
      if(law)narrateCtx.lawRule=law;
    }
    // A selected separation is final for this encounter; a new addressee is not the old focus.
    if(!selected?.shopVerb&&(selected?.routinePlan?.finalNpc||ctx.conversation.newAddressee&&!selected?.routinePlan)&&!oocOnly){
      const target=selected?.routinePlan?.finalNpc||ctx.conversation.roleTarget;
      narrateCtx.npcs=narrateCtx.npcs.filter(n=>n.id===target||n.companion);
      narrateCtx.localScene={...narrateCtx.localScene,present:narrateCtx.localScene.present.filter(entry=>next.npcs[target]?.entry===entry)};
      const targetNpc=narrateCtx.npcs.find(n=>n.id===target);
      narrateCtx.conversation.focus=targetNpc?{id:targetNpc.id,name:targetNpc.name}:null;
      narrateCtx.conversation.lastExchange=null;
      delete narrateCtx.conversation.previousWithFocus;
    }
    // Resolve against the final cast, after conversation and travel filters.
    // The directive has no player text of its own and never selects an action.
    if(!restoring&&!oocOnly&&!direction&&!signal&&!check&&!inFight(next)&&!lawStop(next)){
      const direct=dialogueDirection(narrateCtx,{relationship:false,leaving:dialogueLeaving});
      if(direct){
        const relationship=direct.npc===dialogueRelationship;
        narrateCtx.resolution.dialogue_director=relationship?dialogueDirection(narrateCtx,{relationship:true}):direct;
        const person=state.npcs[direct.npc],kinds=lineHolds(ctx.input.inCharacter);
        if(person&&!dialogueLeaving&&!ctx.input.outOfCharacter.length){
          const social=state.socialContinuity?.bonds?.[person.id];
          const prior=state.preferences.romance==='private'&&!youngHere(next,npcsHere(next))&&isCouple(bondOf(state,person))?person.said:null;
          const nature=natureOf(state,person);
          narrateCtx.resolution.dialogue_director.voice=voiceDirection(narrateCtx,person.id,nature,kinds);
          narrateCtx.resolution.dialogue_director.motive=personalDirection({nature,mood:bondMood(person),journeys:social?.journeys,said:prior,kinds,day:clockOf(state).dayOfStory});
          if(kinds.length)delete narrateCtx.resolution.unasked;
        }
        // Existing optional energy and pacing guidance must not displace a direct answer.
        if(relationship&&narrateCtx.romanceRule)narrateCtx.romanceRule='Answer the actual player message first, as the named person (see dialogue_director). Optional beats and initiative only support that response; never replace it. '+narrateCtx.romanceRule;
      }
    }
    if(!restoring&&!oocOnly&&!direction&&!signal&&ctx.sceneScope===narrateBase.sceneScope){
      const progression=sceneProgressDirection(narrateCtx,{echo:ctx.sceneEcho&&Boolean(narrateCtx.replies)});
      if(progression)narrateCtx.resolution.scene_director=progression;
    }
    // The final cast can be smaller than the room. Keep personal asides out of
    // company, and leave private scenes and the partner's initiative untouched.
    if(initiativeOwner&&narrateCtx.resolution.unasked&&!narrateCtx.resolution.scene_director&&
       !ctx.input.outOfCharacter.length&&!dialogueLeaving&&!check&&!direction&&!restoring&&
       !state.history.intimate&&!narrateCtx.lawRule&&!narrateCtx.fightRule&&!/[?¿]/u.test(ctx.input.inCharacter)&&
       !isCouple(bondOf(next,next.npcs[initiativeOwner]))&&Math.floor(turn/3)%2===0){
      const visible=narrateCtx.npcs.map(n=>n.id);
      if(visible.length>1||npcsHere(next).length===1){
        const move=socialBeat(state,initiativeOwner,visible,clockOf(next).dayOfStory,turn,natureOf(state,state.npcs[initiativeOwner]));
        if(move)narrateCtx.resolution.unasked='Answer the player first. Then '+textOf(next.npcs[initiativeOwner].name,lang)+
          ' may '+move+'. One short beat in character. No transaction or change of scene.';
      }
    }
    if(initiativeOwner&&next.npcs[initiativeOwner]?.said&&isCouple(bondOf(next,next.npcs[initiativeOwner]))){
      const r=narrateCtx.resolution, person=next.npcs[initiativeOwner], here=npcsHere(next);
      const line=ctx.input.inCharacter;
      if(r.dialogue_director?.npc!==initiativeOwner||r.scene_director||ctx.input.outOfCharacter.length||
         person?.said?.refusal?.paused||dialogueLeaving||resumeFor||speaksOfCloseness(line)||speaksOfMarriage(line)||
         lineHolds(line,{going:true}).length||/[?¿]/u.test(line))delete r.unasked;
      else if(person&&r.unasked){
        opportunity=personalInitiative(narrateCtx,person,{
          day:clockOf(next).dayOfStory, alone:privateScene(next)&&here.length===1&&here[0].id===person.id,
          partner:!youngHere(next,here), quiet:quietNow(state), mood:bondMood(person)
        });
        if(opportunity)r.unasked=opportunity.rule;
      }
    }
    // A quiet public scene can breathe on its own. Respect active requests,
    // private moments and existing initiatives; never select an action here.
    const pulseFlow=sceneFlowFor(state,ctx.sceneScope);
    if(!restoring&&!oocOnly&&!direction&&!signal&&!goalCommand&&!check&&!blockedCheck&&
       !arrived&&!coinSwap&&!agreement&&!payment&&!tableChange&&!pursuing&&!newOpportunity&&!shoppingAsk&&
       !narrateCtx.billRule&&!narrateCtx.wageRule&&!openBill(state)&&!openBill(next)&&!openDeal(state)&&!openDeal(next)&&
       !state.history.purchaseOffer&&!next.history.purchaseOffer&&!activeShop(next)&&
       !state.history.intimate&&!next.history.intimate&&!privateScene(state)&&!privateScene(next)&&
       !sceneOver&&!unwilling&&!metNight&&!resumeFor&&!tie&&!narrateCtx.romanceRule&&
       !inFight(next)&&!lawStop(next)&&!narrateCtx.fightRule&&!narrateCtx.lawRule&&next.status==='active'&&
       action.type==='free'&&(!selected||selected.kind==='talk')&&!ctx.input.outOfCharacter.length&&
       !lineHolds(ctx.input.inCharacter).some(k=>k!=='question')&&
       !narrateCtx.resolution.scene_director&&!narrateCtx.resolution.onward&&
       ctx.sceneScope===narrateBase.sceneScope&&scenePulseDue(pulseFlow)){
      const pair=!tableMark&&npcPairBeat(next,narrateCtx,{turn,nature:n=>natureOf(next,n)});
      wishCue=!tableMark&&(!pair||Math.floor(turn/5)%2===0)?wishOpportunity(next,narrateCtx,{turn,day:clockOf(next).dayOfStory,nature:n=>natureOf(next,n)}):null;
      narrateCtx.resolution.scene_pulse=wishCue?.rule||pair||SCENE_PULSE;
      if(!wishCue&&!pair&&!tableMark&&!narrateCtx.resolution.unasked){
        const rolled=rollTable(world,next,{reason:'idle',turn,inn:Boolean(activeInn(next))});
        if(rolled?.row){tableMark=rolled.mark;narrateCtx.tableRoll=rollNote(rolled.row,lang);record.tableRoll={reason:'idle',id:rolled.row.id};}
      }
    }
    // Scoped promises are recalled only for the current, actually present addressee,
    // after all cast and addressee changes (never through an absent speaker).
    if(!restoring&&!oocOnly&&!direction&&!signal){
      const here=npcsHere(next), id=narrateCtx.conversation.addressed?.id||narrateCtx.conversation.focus?.id||(here.length===1?here[0].id:null);
      if(id&&!narrateCtx.conversation.absentAddressee&&!narrateCtx.conversation.calledName&&here.some(n=>n.id===id&&n.met)&&narrateCtx.npcs.some(n=>n.id===id)){
        const about=[ctx.input.inCharacter,textOf(next.npcs[id].name,lang)].join(' ');
        narrateCtx.notebook=notesFor(next,about,14,{listener:id,day:clockOf(next).dayOfStory}).map(n=>({...n,text:suggestive(n.text,lang)||n.text}));
      }
    }
    if(!restoring&&!oocOnly){
      if(ctx.archivedOutcomes?.length)narrateCtx.confirmedOutcomes=[...(narrateCtx.confirmedOutcomes||[]).slice(0,1),...ctx.archivedOutcomes,...(narrateCtx.confirmedOutcomes||[]).slice(1)].slice(0,4);
      if(ctx.journalRecall?.length){
        // GM dialogue may concern anybody. Only private NPC recollections are filtered by owner and actual presence.
        narrateCtx.journalRecall=ctx.journalRecall.filter(r=>r.kind!=='npc-memory'||narrateCtx.npcs.some(n=>n.id===r.npc)&&(!narrateCtx.conversation.focus||narrateCtx.conversation.focus.id===r.npc));
      }
    }
    const appraisalSpeaker=selected?.npc&&narrateCtx.npcs.some(n=>n.id===selected.npc)?selected.npc:null;
    const mealMessage=oocOnly&&mealRequest?textOf(mealRequest.message,lang):(selected?.mealFor||selected?.id==='look:meal-order')?textOf(branch.text,lang):null;
    const directedUnavailableText=directionUnavailable?(castDraft?(lang==='es'?'No veo a '+castDraft.name.es+' en esta escena. Si ya estaba contigo, confírmalo abajo y continúo con su respuesta. Tu personaje no ha hablado ni actuado.':'I do not see '+castDraft.name.en+' in this scene. If they were already with you, confirm below and I will continue with their reply. Your character has not spoken or acted.'):(lang==='es'?'No encuentro un PNJ conocido y presente que coincida con «'+requestedSpeaker+'». Tu personaje no ha hablado ni actuado. Comprueba su identidad o ubicación; no puedo restaurar a alguien ausente de otro lugar ni añadir invitados a un cuarto privado.':'No unique known NPC named “'+requestedSpeaker+'” is present. Your character has not spoken or acted. Check their identity or location; an absent NPC elsewhere or an extra private-room guest cannot be restored here.')):null;
    const brokerMessage=selected?.broker?textOf(branch.text,lang):null;
    // Plain business is answered by the engine in the keeper's voice; talk around it goes to the narrator, who gets
    // the same facts and is held to them.
    const dealText=(selected?.dealStage||selected?.mealUse)&&!oocOnly&&!restoring?textOf(branch.say||branch.text,lang):null;
    const dealSpeaker=dealText&&branch.say&&selected.npc&&npcsHere(next).some(n=>n.id===selected.npc)&&/“/u.test(dealText)?selected.npc:null;
    const dealProposal=dealText?{narration:dealText,speaker:dealSpeaker,speech:dealSpeaker?[{index:0,npc:dealSpeaker}]:[],choices:[],proposals:[],summary:textOf(branch.text,lang).slice(0,200)}:null;
    const dealMessage=dealText&&!check&&(action.type==='choice'||selected.packed||onlyBusiness(ctx.input.inCharacter))?dealProposal:null;
    const shop=activeShop(next);
    const inn=activeInn(next);
    const innArrival=selected?.shopVerb==='enter'&&selected.venueKind==='inn'&&inn;
    const armory=activeArmory(next);
    const shoppingSpeaker=armory&&!oocOnly&&!direction&&(selected?.shopVerb==='enter'||['quote','paid'].includes(selected?.marketResult)||selected?.kind==='buy')?armory.id:innArrival?inn.id:!oocOnly&&!direction&&shop&&(selected?.shopVerb==='enter'||['browse','quote','paid'].includes(selected?.marketResult)||selected?.id==='look:market'||selected?.kind==='buy')?shop.id:null;
    const marketMessage=!oocOnly&&!direction&&!selected?.routinePlan&&(selected?.sceneRoute||selected?.shopVerb||selected?.marketResult||selected?.kind==='buy')&&branch.text?textOf(branch.text,lang):null;
    let shopDialogue=null;
    if(shoppingSpeaker){
      const keeper=innArrival?inn:armory||shop,name=textOf(keeper.name,lang);
      const who={id:keeper.id,name};
      narrateCtx.conversation={...narrateCtx.conversation,focus:who,addressed:who};
      delete narrateCtx.conversation.newAddressee;delete narrateCtx.conversation.absentAddressee;delete narrateCtx.conversation.calledName;
      if(armory){
        const priced=x=>textOf(x.item,lang).toLowerCase()+', '+spokenPrice(x.price,lang),stock=armsRows(next).map(r=>({item:r.name,price:r.price})),pick=stock.filter(x=>/dagger|cutlass|soldier|longsword|crossbow|mail/i.test(x.item.en));
        if(selected.shopVerb==='enter')shopDialogue=lang==='es'?'Huele a aceite y a acero recién bruñido. Las hojas cuelgan en hileras a lo largo del muro, y '+name+' deja el paño sobre el mostrador. “Bienvenidos. Lo que más sale: '+pick.map(priced).join('; ')+'. Tomen la que quieran y prueben el peso.”':'It smells of oil and new-burnished steel. Blades hang in rows along the wall, and '+name+' sets the cloth down on the counter. “Welcome. What sells most: '+pick.map(priced).join('; ')+'. Take one down and try the weight.”';
        else if(selected.quote){const names=selected.quote.map(x=>(x.qty>1?x.qty+' × ':'')+textOf(world.good(x.good)?.name||world.item(x.id).item,lang).toLowerCase()).join(', '),total=spokenPrice(selected.quote.reduce((sum,x)=>sum+x.qty*x.price,0),lang);
          shopDialogue=lang==='es'?name+' descuelga la pieza y te la ofrece por la empuñadura. “Aquí tienes: '+names+'. '+total+'. ¿Te la llevas?”':name+' takes the piece down and offers it hilt first. “Here you are: '+names+'. '+total+'. Will you have it?”';}
        else shopDialogue=marketMessage+' '+name+(lang==='es'?' la envuelve en un paño aceitado. “Que te haga falta poco.”':' wraps it in an oiled cloth. “May you seldom need it.”');
      }else if(innArrival){
        const guide=selected.guide&&next.npcs[selected.guide];
        const lead=guide?(lang==='es'?guide.name.es+' va delante y abre la puerta de la posada. ':guide.name.en+' leads you to the inn. '):'';
        shopDialogue=selected.keeperId?(lang==='es'?'Entras en el salón principal. '+name+' levanta la vista del mostrador. “Te escucho.”':'You enter the common room. '+name+' looks up from the counter. “I’m listening.”'):lead+(lang==='es'?'Entras en el salón común. '+name+' saluda desde el mostrador. “Bienvenidos. ¿Buscan una mesa, algo de beber o una habitación?”':'You enter the common room. '+name+' greets you from the counter. “Welcome. Are you looking for a table, a drink, or a room?”');
        if(selected.discoveryVenue)shopDialogue=(lang==='es'?'Llegas a ':'You arrive at ')+textOf(selected.discoveryVenue.name,lang)+'. '+shopDialogue;
      }else if(selected.shopVerb==='enter'){
        const feet=action.type==='free'&&/\b(?:zapat\w*|botas?|calzado|boots?|shoes?|cobbler|shoemaker|bootmaker)\b/u.test(folded(action.text));
        shopDialogue=feet?(lang==='es'?'Huele a cuero y a cera. Entre hormas de madera, botas alineadas y prendas dobladas, '+name+' levanta la vista desde el mostrador. “Bienvenidos. ¿Botas para el camino, algo más fino, o prefieren mirar primero?”':'It smells of leather and wax. Between wooden lasts, rows of boots and folded clothes, '+name+' looks up from the counter. “Welcome. Boots for the road, something finer, or would you rather have a look first?”'):lang==='es'?'Entre estantes de prendas dobladas y rollos de tela, '+name+' levanta la vista desde el mostrador. “Bienvenidos. ¿Buscan algo para viajar, para una ocasión especial, o prefieren mirar primero?”':'Between shelves of folded clothes and bolts of fabric, '+name+' looks up from the counter. “Welcome. Are you looking for something for the road, something for a special occasion, or would you rather have a look first?”';
        if(selected.discoveryVenue)shopDialogue=(lang==='es'?'Llegas a ':'You arrive at ')+textOf(selected.discoveryVenue.name,lang)+'. '+shopDialogue;
      }else if(selected.quote){
        const names=selected.quote.map(x=>(x.qty>1?x.qty+' × ':'')+textOf(world.good(x.good)?.name||world.item(x.id).item,lang)).join(', ');
        const subtotal=selected.quote.reduce((sum,x)=>sum+x.qty*x.price,0),total=spokenPrice(subtotal,lang);
        const fullDue=selected.quoteTip?(lang==='es'?' Más '+checkoutMoney(selected.quoteTip.bits,lang)+' de propina; total '+checkoutMoney(subtotal+selected.quoteTip.bits,lang)+'.':' Plus '+checkoutMoney(selected.quoteTip.bits,lang)+' as a tip; total '+checkoutMoney(subtotal+selected.quoteTip.bits,lang)+'.'):'';
        const comparable=/closest clothing category|categoría más cercana/u.test(marketMessage||'');
        if(selected.recoveredQuote){
          shopDialogue=lang==='es'?name+' reúne los paquetes. “La cuenta de '+names+' asciende a '+total+'.'+fullDue+' ¿Confirmas el pedido completo?”':name+' gathers the parcels. “The bill for '+names+' comes to '+total+'.'+fullDue+' Shall I settle the whole order?”';
        }else shopDialogue=lang==='es'?name+' te muestra las prendas. “'+(comparable?'Tengo algo parecido, aunque no puedo garantizar el corte ni el color exactos. ':'')+names+'. Te costaría '+total+'. ¿Te lo preparo?”':name+' shows you the garments. “'+(comparable?'I have something similar, although I cannot promise the exact cut or color. ':'')+names+'. That would be '+total+'. Shall I wrap it for you?”';
      }else if(selected.shelf){
        shopDialogue=lang==='es'?name+' va sacando prendas de los estantes. “Según la calidad: '+selected.shelf.es+'. ¿Cuál prefieres?”':name+' takes pieces down from the shelves. “It depends on the make: '+selected.shelf.en+'. Which would you like?”';
      }else if(selected.priceIs){
        shopDialogue=lang==='es'?name+' niega con amabilidad. “Por eso no puedo dejártelo. Cuesta '+selected.priceIs.es+'.”':name+' shakes their head kindly. “I cannot let it go for that. It costs '+selected.priceIs.en+'.”';
      }else if(selected.kind==='buy'){
        shopDialogue=marketMessage+' '+name+(selected.checkoutTip?(lang==='es'?' recibe la propina. “Gracias por el detalle.”':' accepts the tip. “Thank you for that.”'):(lang==='es'?' te atiende desde el mostrador. “Gracias por tu compra.”':' attends to you at the counter. “Thank you for your purchase.”'));
      }else if(selected.marketResult==='browse'){
        const items=clothingOffers(after).map(a=>textOf(offerName(a),lang)+' ('+spokenPrice(a.price,lang)+')').join('; ');
        shopDialogue=lang==='es'?name+' señala los estantes. “Tengo '+items+'. ¿Qué te gustaría ver?”':name+' gestures toward the shelves. “I have '+items+'. What would you like to see?”';
      }else if(selected.marketResult==='unresolved'&&selected.shopPayment){
        shopDialogue=lang==='es'?name+' revisa la cuenta. “'+marketMessage+'”':name+' checks the bill. “'+marketMessage+'”';
      }else if(selected.marketResult==='unresolved'){
        shopDialogue=/cannot afford|no puedes pagar/u.test(folded(marketMessage))?(lang==='es'?name+' deja la prenda sobre el mostrador. “Parece que no te alcanza. Si quieres, podemos mirar algo más económico.”':name+' sets the garment on the counter. “It seems you are a little short. We can look at something less expensive if you like.”'):/no room|no tienes espacio/u.test(folded(marketMessage))?(lang==='es'?name+' mira tu equipaje. “No te cabe nada más. Haz sitio y te lo preparo.”':name+' looks at your pack. “You have no room for it. Make some space and I will wrap it for you.”'):(lang==='es'?name+' espera junto al mostrador. “¿Qué prenda buscas exactamente? Puedo mostrarte lo que tengo.”':name+' waits at the counter. “Which garment are you looking for exactly? I can show you what I have.”');
      }
    }
    const oocClothing=oocOnly&&!mealRequest&&!goalCommand&&clothingTopic(ctx.input.outOfCharacter.join(' '))?clothingLead(state,offered,ctx.input.outOfCharacter.join(' ')):null;
    const shoppingMessage=(selected?.checkoutSequence&&branch.text?textOf(branch.text,lang):null)||shopDialogue||marketMessage||(oocClothing?textOf(oocClothing.outcome.text,lang):null);
    if(!restoring&&!oocOnly&&!direction&&!directedNpc&&!privateScene(next)&&next.status==='active'&&!blockedCheck&&!goalMessage&&!appraisalMessage&&!mealMessage&&!directedUnavailableText&&!brokerMessage&&!shoppingMessage&&!dealMessage){
      narrateCtx.nameCandidates=npcNameCandidates(world,next,LIMITS.npcs,publicNames);
      // Everybody spoke of whoever pays the crews and nobody ever saw them: gone to, looked for or waited for, they come.
      const who=action.type==='free'&&!inFight(next)&&!['question','negation','hypothetical'].includes(notAnAct(doing(ctx.input.inCharacter)))?awaitedRole(ctx.input.inCharacter)||(selected?.kind==='move'&&groupOf(ctx.input.inCharacter)?oneOf(groupOf(ctx.input.inCharacter),lang==='es'):null):null;
      if(who&&narrateCtx.nameCandidates.length&&!Object.values(next.npcs).some(n=>n.placeId===next.location.placeId&&n.memory.some(m=>m.text===FOUND+' '+who))){
        narrateCtx.resolution.awaited=awaitedRule(who);delete narrateCtx.resolution.unasked;delete narrateCtx.resolution.dialogue_director;
      }
    }
    if(!restoring&&!oocOnly){
      const spent=next.time.elapsedMinutes-state.time.elapsedMinutes;
      if(spent>=10)narrateCtx.resolution.clockRule='clock is already the time after these '+spent+' minutes; never add them again. Say the hour by its bell, if at all.';
      if(selected?.kind==='move'&&action.type==='free'&&/["“«]/u.test(ctx.input.inCharacter)&&/["”»]\s*\*/u.test(ctx.input.inCharacter)&&next.history.focus)narrateCtx.resolution.sequence='One message, in order: words before the walk belong to where the player was; then they arrive; words after it are said to '+textOf(next.npcs[next.history.focus]?.name||{en:'whoever is here',es:'quien esté aquí'},lang)+', who answers now.';
    }
    // The Coinsday accounts are closed after the telling, on the final clock. The GM hears them first, from a copy, so that
    // nobody says "you have been paid nothing" right above the payment.
    if(!restoring&&!oocOnly&&narrateCtx.resolution){
      const copy=structuredClone(next),paid=[runShareOuts(copy,turn,fate,{limits:LIMITS,money:coinMoney}),runHoldings(copy,turn,luck,{limits:LIMITS,money:coinMoney}),runMasters(world,copy,turn,luck,kindOf,{limits:LIMITS,money:coinMoney})].filter(Boolean).map(x=>textOf(x,lang)).join(' ');
      if(paid)narrateCtx.resolution.accounts={settledNow:paid,rule:'This money has just reached the player\'s savings. The server prints these exact lines under your text: do not repeat the figures, and never say that nothing was paid or that the accounts are still to come. Somebody asked about them may know, or say that the accounts are just in.'};
    }
    const narrated=async()=>{if(tableMark)next.history.tableRolls=tableMark;try{return await narrator.narrate(narrateCtx);}catch(e){if(!dealProposal||!/^narrator_/u.test(e?.code||'')||/^narrator_provider_/u.test(e.code))throw e;record.rejected.push({stage:'narrate',why:'settled deal told by the engine: '+e.code});return {proposal:dealProposal,usage:null};}};
    const told = transition?{proposal:{narration:transition,speaker:null,speech:[],choices:[],proposals:[],summary:transition.slice(0,200)}}:dealMessage?{proposal:dealMessage}:shoppingMessage?{proposal:{narration:shoppingMessage,speaker:shopDialogue?shoppingSpeaker:null,speech:shopDialogue?[{index:0,npc:shoppingSpeaker}]:[],choices:[],proposals:[],summary:shoppingMessage.slice(0,200)}}:brokerMessage?{proposal:{narration:brokerMessage,speaker:null,speech:[],choices:[],proposals:[],summary:brokerMessage.slice(0,200)}}:directedUnavailableText?{proposal:{narration:directedUnavailableText,speaker:null,speech:[],choices:[],proposals:[],summary:directedUnavailableText.slice(0,200)}}:mealMessage?{proposal:{narration:mealMessage,speaker:null,speech:[],choices:[],proposals:[],summary:mealMessage.slice(0,200)}}:appraisalMessage?{proposal:{narration:appraisalMessage,speaker:appraisalSpeaker,speech:appraisalSpeaker&&/^[“«]/u.test(appraisalMessage)?[{index:0,npc:appraisalSpeaker}]:[],choices:[],proposals:[],summary:appraisalMessage.slice(0,200)}}:goalMessage?{proposal:{narration:goalMessage,speaker:null,speech:[],choices:[],proposals:[],summary:goalMessage.slice(0,200)}}:blockedCheck?{proposal:{narration:textOf(branch.text,lang),speaker:null,speech:[],choices:[],proposals:[],summary:textOf(branch.text,lang)}}:await narrated();
    if(!blockedCheck&&!goalMessage&&!appraisalMessage&&!mealMessage&&!directedUnavailableText&&!brokerMessage&&!shoppingMessage&&!dealMessage&&told.usage)record.calls.push(told.usage);
    // A reply the engine has to discard is not a turn of the story when the player only spoke or tried something
    // undecided: it is held (see heldTurn). Whatever the engine had already resolved is committed and told.
    const costless=!restoring&&!oocOnly&&!check&&!blockedCheck&&!narrateCtx.resolution.authored&&(!selected||selected.kind==='talk'&&!effects.length);
    const lastHeld=state.history.held?.turn===state.history.turns?state.history.held:null;
    const again=reason=>lastHeld?.reason===reason&&lastHeld.count%2===1;
    let held=null;
    // The player asked the GM something beside their roleplay. The answer is theirs to read, outside the story:
    // it is kept apart before the scene is cleaned, and a question is never dropped in silence.
    let aside=null;
    if(!oocOnly&&!direction&&ctx.input.outOfCharacter.length){
      const asked=ctx.input.outOfCharacter.some(isQuestion),taken=takeAside(told.proposal);
      told.proposal=taken.proposal;
      aside=taken.aside||(asked?(lang==='es'?'Leí tu pregunta, pero no tengo una respuesta segura en medio de la escena. Envíamela sola, entre paréntesis, y te contesto sin que pase el tiempo.':'I read your question, but I have no sure answer in the middle of the scene. Send it on its own, in parentheses, and I will answer without any time passing.'):null);
    }
    if(!oocOnly){
      const cleaned=cleanReply(told.proposal);
      if(cleaned.removed){
        record.rejected.push({stage:'narrate',why:'bookkeeping talk removed from the scene'});
        if(!cleaned.proposal.narration){
          const to=narrateCtx.conversation.addressed?.name;
          const line=narrateCtx.resolution.authored||(again('bookkeeping')?(to?(lang==='es'?to+' espera lo que quieras decir o hacer.':to+' waits for whatever you say or do.'):(lang==='es'?'El momento es tuyo.':'The moment is yours.')):to?(lang==='es'?to+' te escucha con atención.':to+' listens to you.'):(lang==='es'?'La escena sigue su curso a tu alrededor.':'The scene goes on around you.'));
          Object.assign(cleaned.proposal,{narration:line,speaker:null,speech:[],summary:line.slice(0,200)});
          if(costless)held={reason:'bookkeeping',npc:narrateCtx.conversation.addressed?.id||null,line};
        }
        told.proposal=cleaned.proposal;
      }
    }
    const nv = validateNarration(told.proposal, narrateCtx);
    record.rejected.push(...nv.errors.map(why => ({ stage: 'narrate', why })));
    if (!nv.ok) throw new TurnError('narrator_invalid', 'The narrator returned an unusable narration', 502);

    // Somebody who is not here was heard or seen: their sentences go, the rest of the scene stays.
    const ghost=!oocOnly&&!restoring?absentVoice(nv.value.narration,narrateCtx):null;
    if(ghost){
      record.rejected.push({stage:'narrate',why:'removed lines of somebody who is not in the scene: '+ghost.id});
      const kept=withoutAbsent(nv.value.narration,narrateCtx);
      const text=kept||narrateCtx.resolution.authored||(lang==='es'?ghost.names[0]+' no está aquí. A tu alrededor, todo sigue su curso.':ghost.names[0]+' is not here. Around you, things go on.');
      const voices=quoteNames(text).flatMap(q=>{const hit=knownAs(next,q.name).filter(n=>npcsHere(next).some(x=>x.id===n.id));return hit.length===1?[{index:q.index,npc:hit[0].id}]:[];});
      Object.assign(nv.value,{narration:text,summary:text.slice(0,200),speech:voices,speaker:voices[0]?.npc||null,choices:kept?nv.value.choices:[],proposals:[]});
      if(told.proposal){told.proposal.speaker=nv.value.speaker;told.proposal.speech=voices;}
      delete nv.value.interlude;delete nv.value.aftermath;delete nv.value.newNpc;
      if(!kept&&costless)held={reason:'absent',npc:null,line:text};
    }
    // Dropping a bad speaker label is not enough: that would leave impossible dialogue in prose.
    const absentSpeaker=id=>typeof id==='string'&&!narrateCtx.npcs.some(n=>n.id===id)&&nv.value.newNpc?.id!==id;
    const apartIds=new Set((next.history.sceneApart||[]));
    const wrongScene=id=>absentSpeaker(id)&&(apartIds.has(id)||Boolean(ctx.conversation.newAddressee)||Boolean(state.npcs[id]?.met));
    const absentKeeperQuote=quoteNames(nv.value.narration).some(q=>knownAs(next,q.name).some(n=>n.shopKind&&!npcsHere(next).some(x=>x.id===n.id)));
    if(!oocOnly&&(absentKeeperQuote||wrongScene(told.proposal?.speaker)||(Array.isArray(told.proposal?.speech)&&told.proposal.speech.some(x=>wrongScene(x?.npc))))){
      record.rejected.push({stage:'narrate',why:'discarded prose attributed to an absent or unrelated NPC'});
      const authored=narrateCtx.resolution.authored;
      const fallback=selected&&['part','dismiss'].includes(selected.kind)
        ? (lang==='es'?'Te despides y cada uno sigue su camino.':'You part company and each go your own way.')
        : (again('absent')?(lang==='es'?'No das con esa persona entre la gente que hay aquí.':'You do not find them among the people here.'):(lang==='es'?'Miras alrededor en busca de la persona con quien quieres hablar.':'You look around for the person you want to speak to.'));
      if(costless)held={reason:'absent',npc:null,line:fallback};
      Object.assign(nv.value,{narration:authored||fallback,speaker:null,speech:[],choices:[],proposals:[],summary:authored?.slice(0,200)||fallback});
      delete nv.value.interlude;delete nv.value.aftermath;delete nv.value.newNpc;
    }
    // An active booking is not a location. Stale room staging must not reach the ledger or memory.
    if(!oocOnly&&!restoring&&activeRoom(state)&&!privateScene(state)&&!privateScene(next)){
      const clean=withoutStaleRoom(nv.value.narration,lang);
      if(clean.removed){
        record.rejected.push({stage:'narrate',why:'removed staging in a room the player is not in'});
        const line=clean.text||narrateCtx.resolution.authored||(lang==='es'?'Sigues donde estás.':'You remain where you are.');
        Object.assign(nv.value,{narration:line,summary:line.slice(0,200),proposals:[]});
        if(!clean.text)Object.assign(nv.value,{speaker:null,speech:[],choices:[]});
        delete nv.value.interlude;delete nv.value.aftermath;delete nv.value.newNpc;
      }
    }

    // A bill the narrator wrote for something small. The engine decides if it stands, and if the player has paid it.
    let billNotice=selected?.groupPayments?selected.outcome.text:null,wagePaid=selected?.earned||null;
    const billAsked=nv.value.proposals.filter(p=>p.type==='bill');
    nv.value.proposals=nv.value.proposals.filter(p=>p.type!=='bill');
    if(billAsked.length){
      const read=!narrateBase.billRule||billAsked.length>1?{why:'bill not asked for'}:readBill(billAsked[0],{here:npcsHere(next).map(n=>n.id),sold:f=>world.marketAt(next.location.placeId).some(r=>[r.name.en,r.name.es].some(n=>productName(n)===productName(f)))});
      const b=read.bill,spent=state.purse.bits-next.purse.bits;
      if(!b)record.rejected.push({stage:'narrate',why:read.why});
      else if(spent>0){
        // The coins were handed over in this very line: what they bought is kept.
        if(b.kind==='goods'&&spent===b.bits&&selected?.kind==='pay'&&keepGoods(next,b,turn,LIMITS))billNotice={en:'You keep: '+b.name+'.',es:'Te quedas con: '+b.name+'.'};
      }else{
        const bill={turn,placeId:next.location.placeId,siteId:next.location.siteId??null,...b},pay=payBill(next,bill);
        if(paysNow(billText,notAnAct)&&priceIsClear(b.bits,billText,state.history.lastExchange?.reply)&&pay.available&&(b.kind!=='goods'||keepGoods(next,b,turn,LIMITS))){
          applyEffects(next,pay.outcome.effects,turn,scenario,notes);delete next.history.bill;billNotice=pay.outcome.text;
        }else{next.history.bill=bill;const M=l=>dealMoney(b.bits,l);billNotice={en:b.name+': '+M('en')+'. Nothing has been charged yet.',es:b.name+': '+M('es')+'. Todavía no se ha cobrado nada.'};}
      }
    }
    // Paid for work, by somebody here, once: a small sum as the GM says it now, a larger one only if it was said before.
    const wageAsked=nv.value.proposals.filter(p=>p.type==='wage');
    nv.value.proposals=nv.value.proposals.filter(p=>p.type!=='wage');
    if(wageAsked.length){
      const p=wageAsked[0],n=npcsHere(next).find(x=>x.id===p.npc),effect={type:'earned',bits:p.bits};
      const why=!narrateBase.wageRule||wageAsked.length>1?'wage not asked for':!n||n.status==='companion'&&n.service?'wage from somebody who is not here':next.purse.bits!==state.purse.bits?'coins already moved in this turn':!checkEffect(next,effect,scenario)?'wage outside its limits':p.bits>WAGE.small&&!saidByGm(p.bits,heardLately)?'a sum nobody had agreed':null;
      if(why)record.rejected.push({stage:'narrate',why});
      else{applyEffects(next,[effect],turn,scenario,notes);wagePaid={bits:p.bits,npc:n.id};billNotice??=wageOutcome(n,p.bits,dealMoney);}
    }
    // Nobody priced something ordinary: the engine does, instead of sending the player to the next stall. At once for a
    // purchase the price list does not know; for anything else, the second time it is asked for. A button, never a charge.
    if(!restoring&&action.type==='free'&&!oocOnly&&!direction&&!billNotice&&!agreement&&!payment&&!check&&!openBill(next)&&!openDeal(next)&&(!selected||selected.marketResult&&!selected.quote)&&next.purse.bits===state.purse.bits&&next.status==='active'&&!privateScene(next)&&!activeShop(next)&&!activeArmory(next)){
      const again=repeatedRequest(state,ctx.input,action),want=unlisted||again?.count>=2?wantOf(ctx.input.inCharacter):null;
      if(want&&!world.marketAt(next.location.placeId).some(r=>[r.name.en,r.name.es].some(n=>productName(n)===productName(want.name)))){
        next.history.bill={turn,placeId:next.location.placeId,siteId:next.location.siteId??null,...want,npc:null};
        const M=dealMoney(want.bits,lang),line=lang==='es'?`${want.kind==='service'?'Encuentras quien lo haga cerca de allí':'Un puesto cercano lo tiene'}. ${want.name}: ${M}. Todavía no se ha cobrado nada.`:`${want.kind==='service'?'You find somebody nearby who does it':'A stall nearby has it'}. ${want.name}: ${M}. Nothing has been charged yet.`;
        billNotice={en:'',es:''};unlisted=null;Object.assign(nv.value,{narration:line,speaker:null,speech:[],proposals:[],summary:line.slice(0,200)});
      }
    }
    // Nobody priced it: the plain answer stands, not a sale that did not happen.
    if(unlisted&&!billNotice&&!selected){const line=textOf(unlisted.outcome.text,lang);Object.assign(nv.value,{narration:line,speaker:null,speech:[],proposals:[],summary:line.slice(0,200)});}
    // "Not currently available as a travel destination" is the machine talking, never the story.
    if(!oocOnly&&!restoring){
      const clean=withoutMachineTalk(nv.value.narration);
      if(clean.removed){nv.value.narration=clean.text||(lang==='es'?'Por ahora siguen donde están.':'For now you are still where you were.');record.rejected.push({stage:'narrate',why:'removed talk about the game’s own rules'});}
    }
    // Words follow the ledger. No coin moved: nobody pockets one. A bill was closed: nobody asks for it again.
    if(!oocOnly&&!restoring&&!dealMessage&&!shoppingMessage){
      const moved=state.purse.bits!==next.purse.bits,closed=recentlySettled(next)||selected?.dealStage==='settled',talk=action.type==='free'?readDeal(ctx.input.inCharacter,{judge:notAnAct}):null;
      if(dealProposal&&(moved?!withoutDunning(nv.value.narration).removed:!claimsPayment(nv.value.narration))===false){
        record.rejected.push({stage:'narrate',why:'narration contradicted the committed deal'});
        Object.assign(nv.value,{...dealProposal,choices:nv.value.choices,proposals:nv.value.proposals});
      }else if(!moved&&claimsPayment(nv.value.narration)){
        const clean=withoutDunning(nv.value.narration,claimsPayment);
        if(clean.removed){nv.value.narration=clean.text;record.rejected.push({stage:'narrate',why:'removed a payment that did not happen'});}
      }else if(closed&&!openDeal(next)&&!talk?.asks&&!talk?.days&&!talk?.more){
        const clean=withoutDunning(nv.value.narration);
        if(clean.removed){nv.value.narration=clean.text;record.rejected.push({stage:'narrate',why:'removed a request for money already paid'});}
      }
    }

    // "«…» Se alisa la falda. «…»": a line nobody was given goes on with whoever spoke before it, when the prose names no one.
    if(!oocOnly&&!restoring&&nv.value.speech?.length){
      const text=nv.value.narration,quotes=[...text.matchAll(/"[^"\r\n]+"|“[^”\r\n]+”|«[^»\r\n]+»/gu)],people=npcsHere(next).map(n=>({id:n.id,name:textOf(n.name,lang)}));
      for(let i=1;i<quotes.length;i++){
        const prev=nv.value.speech.find(s=>s.index===i-1);
        if(!prev||nv.value.speech.some(s=>s.index===i)||saidBy(text.slice(quotes[i].index+quotes[i][0].length))||!sameVoice(text.slice(quotes[i-1].index+quotes[i-1][0].length,quotes[i].index),quotes[i][0],prev.npc,people))continue;
        nv.value.speech=[...nv.value.speech,{index:i,npc:prev.npc}].sort((a,b)=>a.index-b.index);
      }
    }
    // A line that only inherited the label of the one before it, after the prose had turned to somebody else.
    if(!oocOnly&&!restoring&&nv.value.speech?.length>1){
      const text=nv.value.narration,quotes=[...text.matchAll(/"[^"\r\n]+"|“[^”\r\n]+”|«[^»\r\n]+»/gu)],people=npcsHere(next).map(n=>({id:n.id,name:textOf(n.name,lang)}));
      for(let i=1;i<quotes.length;i++){
        const mine=nv.value.speech.find(s=>s.index===i),prev=nv.value.speech.find(s=>s.index===i-1);
        if(!mine||!prev||mine.npc!==prev.npc||saidBy(text.slice(quotes[i].index+quotes[i][0].length)))continue;
        const who=turnedVoice(text.slice(quotes[i-1].index+quotes[i-1][0].length,quotes[i].index),quotes[i][0],people);
        if(who&&who!==mine.npc)mine.npc=who;
      }
    }
    if(!oocOnly&&!restoring&&nv.value.speech?.length>1){
      const text=nv.value.narration,quotes=[...text.matchAll(/"[^"\r\n]+"|“[^”\r\n]+”|«[^»\r\n]+»/gu)],people=npcsHere(next).map(n=>({id:n.id,name:textOf(n.name,lang)}));
      const gap=i=>text.slice(i>0?quotes[i-1].index+quotes[i-1][0].length:0,quotes[i]?.index??text.length);
      for(let i=0;i<quotes.length;i++){
        const mine=nv.value.speech.find(s=>s.index===i);
        if(!mine||saidBy(text.slice(quotes[i].index+quotes[i][0].length)))continue;
        const who=openingVoice(gap(i),quotes[i][0],gap(i+1),mine.npc,people,nv.value.speech.find(s=>s.index===i-1)?.npc);if(!who)continue;
        if(i===0&&nv.value.speaker===mine.npc)nv.value.speaker=who;
        mine.npc=who;
      }
    }
    if(!oocOnly&&!restoring&&nv.value.speech?.length){
      const prior=nv.value.speech;
      nv.value.speech=familyQuoteOwners(nv.value,npcsHere(next));
      if(nv.value.speech.some(q=>prior.some(p=>p.index===q.index&&p.npc!==q.npc))){
        record.rejected.push({stage:'narrate',why:'family quote attribution corrected'});
        if(prior[0]?.npc===nv.value.speaker)nv.value.speaker=nv.value.speech[0]?.npc||nv.value.speaker;
      }
    }
    // The person the player spoke to is here: nobody else's answer takes its place.
    // Never twice in a row: if it happens again the scene goes on as told, still facing the person addressed.
    const misvoiced=!oocOnly&&!direction&&!directedNpc&&wrongVoice(nv.value,narrateCtx);
    if(misvoiced&&lastHeld?.reason==='addressee'&&costless)record.rejected.push({stage:'narrate',why:'someone else answered again for '+narrateCtx.conversation.addressed.id+'; the scene goes on'});
    else if(misvoiced){
      record.rejected.push({stage:'narrate',why:'someone else answered for '+narrateCtx.conversation.addressed.id});
      const name=narrateCtx.conversation.addressed.name,authored=narrateCtx.resolution.authored;
      const line=authored||(lang==='es'?name+' se vuelve hacia ti y te presta atención.':name+' turns to you and listens.');
      if(costless)held={reason:'addressee',npc:narrateCtx.conversation.addressed.id,line};
      Object.assign(nv.value,{narration:line,speaker:null,speech:[],choices:[],proposals:[],summary:line.slice(0,200)});
      delete nv.value.interlude;delete nv.value.aftermath;delete nv.value.newNpc;
    }
    // In a directed NPC beat, every dialogue quote must belong to a present
    // NPC, including the requested speaker. Never relabel words guessed by the
    // model as that character's. Reject explicit player-speech narration too.
    let directedReply=false;
    if(directedNpc){
      const quoteCount=[...nv.value.narration.matchAll(/"[^"\r\n]+"|“[^”\r\n]+”|«[^»\r\n]+»/gu)].length;
      const playerSpeech=/\b(?:you (?:say|said|ask|asked|tell|told|reply|replied|answer|answered|explain|explained|recall aloud|announce|confess|respond)|(?:tu )?(?:dices|dijiste|preguntas|preguntaste|respondes|respondiste|contestas|contestaste|explicas|explicaste|confiesas|relatas|le cuentas|les cuentas))\b/u.test(folded(nv.value.narration.replace(/"[^"\r\n]+"|“[^”\r\n]+”|«[^»\r\n]+»/gu,'')));
      directedReply=Boolean(quoteCount&&nv.value.speech?.length===quoteCount&&nv.value.speech.some(q=>q.npc===directedNpc.id)&&!playerSpeech);
      if(directedReply)nv.value.speaker=directedNpc.id;
      else{
        record.rejected.push({stage:'narrate',why:'directed NPC reply lacked safe speaker attribution'});
        const name=textOf(directedNpc.name,lang);
        const message=lang==='es'?'La respuesta de '+name+' no quedó correctamente atribuida. Tu personaje no ha dicho ni hecho nada. Puedes volver a pedir que '+name+' responda.':name+'’s reply was not correctly attributed. Your character has not said or done anything. You can ask '+name+' to answer again.';
        Object.assign(nv.value,{narration:message,speaker:null,speech:[],choices:[],proposals:[],summary:message.slice(0,200)});
        delete nv.value.interlude;delete nv.value.aftermath;
        if(costless)held={reason:'attribution',npc:directedNpc.id,line:message};
      }
    }
    if(selected?.id==='look:krysta-appraiser'||!shopDialogue&&(selected?.marketResult==='unresolved'||selected?.marketResult==='quote')){
      const fact=narrateCtx.resolution.authored;
      Object.assign(nv.value,{narration:fact,speaker:null,speech:[],proposals:[],summary:fact.slice(0,200)});
      delete nv.value.interlude;delete nv.value.aftermath;delete nv.value.newNpc;
    }
    // Naming is an engine-owned identity, never a change to public Atlas lore.
    if(!oocOnly&&!direction){
      // Somebody the story already improvised may walk back in under their own name.
      const back=Object.values(next.npcs).filter(n=>isImprovised(next,n)&&n.status!=='gone').map(n=>({name:textOf(n.name,lang)}));
      const conflict=conflictingIntroduction(nv.value.narration,{...narrateCtx,npcs:[...narrateCtx.npcs,...back]},reservedNpcNames(world,next,publicNames),nv.value.newNpc);
      if(conflict||told.proposal?.newNpc&&!nv.value.newNpc){
        record.rejected.push({stage:'narrate',why:'discarded an unauthorized NPC introduction'});
        const fact=narrateCtx.resolution.authored;
        const fallback=again('name')?(lang==='es'?'La persona sigue atenta a ti, sin decir su nombre.':'They stay attentive to you, still without giving a name.'):lang==='es'?'La persona te mira y todavía no te dice su nombre.':'The person looks at you and has not given a name yet.';
        if(costless)held={reason:'name',npc:null,line:fallback};
        Object.assign(nv.value,{narration:fact||fallback,speaker:null,speech:[],choices:[],proposals:[],summary:(fact||fallback).slice(0,200)});
        delete nv.value.newNpc;delete nv.value.interlude;delete nv.value.aftermath;
      }
    }
    if(held)return heldTurn(state,{...held,line:withAside(held.line,aside,lang),count:lastHeld?.reason===held.reason?Math.min(99,lastHeld.count+1):1,turnedAway:Boolean(ctx.conversation.newAddressee)},{turn,lang,record,dice,direction});
    nv.value.narration=dropWrongHour(nv.value.narration,clockOf(next).time.hour);
    if(!restoring&&Object.values(next.npcs).some(n=>n.knownAs))nv.value.narration=mendPronouns(nv.value.narration,Object.values(next.npcs).filter(n=>n.knownAs),Object.values(next.npcs).filter(n=>n.met||npcsHere(next).includes(n)));
    // A flower put in your hand is yours: kept first, so the gate below knows it is true.
    const memento=!restoring&&!oocOnly&&!misvoiced&&told.usage&&next.status==='active'?receiveMemento(state,next,{narration:nv.value.narration,speaker:nv.value.speaker,said:action.type==='free'?String(action.text||''):'',bought:Boolean(selected?.price||selected?.billPaid),turn}):null;
    // The gate: what the engine did not do is not told, not read for people or promises below, and not remembered.
    let claimedPlace=null;const asWritten=nv.value.narration;let cut=false;
    const corrected=!restoring&&(oocOnly||direction)?readCorrection(directorNote):null;
    if(!restoring&&told.usage&&nv.value.narration!==narrateCtx.resolution.authored){
      const talk=oocOnly,facts=claimFacts(state,next,{selected,talk,nv,said:action.type==='free'||direction?String(action.text||''):selected?textOf(selected.label,lang):'',moneyOpen:Boolean(agreement||nv.value.proposals.some(p=>p.type==='agreement')),wishCast:wishCue?npcsHere(next).filter(n=>n.status==='companion'):null,sums:amountsIn([JSON.stringify(narrateCtx.resolution),action.text||'',selected?textOf(selected.label,lang):''].join(' ')).map(a=>a.bits).concat(selected?.price||[]),
        changed:Boolean(nv.value.inventoryCorrection||corrected?.stands||coinSwap?.done||dictatedNote(ctx.input?.outOfCharacter))});
      const clean=withoutFalseClaims(nv.value.narration,facts),at=textOf(world.siteOf(next.location.placeId,next.location.siteId)?.name||world.place(next.location.placeId).name,lang),t=clockOf(next).time,clock=String(t.hour).padStart(2,'0')+':'+String(t.minute||0).padStart(2,'0');
      if(clean.removed.length){
        record.rejected.push({stage:'narrate',why:'removed what the engine never did: '+[...new Set(clean.removed)].join(', ')});
        claimedPlace=clean.place;cut=true;
        const bare=clean.text.replace(/[\s.…!?*]+/gu,'').length<12,line=talk?(!clean.removed.includes('mended')?'':lang==='es'?'Desde esta charla no puedo cambiar la partida: nada se ha movido en ella. ':'I cannot change the game from this talk: nothing in it has moved. ')+(lang==='es'?`Estás en ${at}, son las ${clock} y tienes ${coinMoney(next.purse.bits,lang)}.`:`You are in ${at}, it is ${clock} and you have ${coinMoney(next.purse.bits,lang)}.`)
          :plainTruth(clean.removed,facts,{place:at,clock,lang,empty:bare&&!narrateCtx.resolution.authored});
        nv.value.narration=[bare&&!talk&&narrateCtx.resolution.authored||clean.text,line].filter(Boolean).join('\n\n').slice(0,2400);
      }
      // The one-line summary is what survives longest, and nobody ever saw it. The same rule, and never a line that was cut.
      const brief=withoutFalseClaims(nv.value.summary||'',facts);
      if(clean.removed.length||brief.removed.length)nv.value.summary=brief.text.length>=20&&!brief.removed.length&&!clean.removed.length?brief.text:conversationExcerpt(nv.value.narration,200);
      nv.value.proposals=nv.value.proposals.filter(p=>{
        const bad=['note','event','npc_memory'].includes(p.type)&&typeof p.text==='string'&&withoutFalseClaims(p.text,facts).removed.length;
        if(bad)record.rejected.push({stage:'narrate',why:'a '+p.type+' that says what the engine never did'});
        return !bad;
      });
    }
    if(nv.value.newNpc){
      const n=nv.value.newNpc, name={en:n.name,es:n.name},role=NAME_ROLES[n.role];
      next.npcs[n.id]={id:n.id,entry:null,saveLocal:true,name,role,placeId:next.location.placeId,siteId:next.location.siteId??null,status:'present',met:true,relationship:{trust:0,respect:0,affection:0,grievances:[]},memory:narrateCtx.resolution.awaited?[{turn,text:FOUND+' '+narrateCtx.resolution.awaited.who}]:[]};
      narrateCtx.npcs.push({id:n.id,name:n.name,role:textOf(role,lang),companion:false,relationship:next.npcs[n.id].relationship,memory:[]});
    }
    // People, lines and agreements the scene just made real are saved with it, whoever they are.
    const terms=nv.value.proposals.filter(p=>p.type==='agreement');
    nv.value.proposals=nv.value.proposals.filter(p=>p.type!=='agreement');
    const kept=!oocOnly&&!restoring&&!directedUnavailableText&&!blockedCheck&&!goalMessage&&next.status==='active'?keepScene(state,next,{nv,narrateCtx,ctx,agreement:misvoiced?null:agreement,terms:misvoiced?[]:terms,turn,scenario,notes,rejected:record.rejected,direction}):null;
    // A fee accepted now and paid later is a promise the engine remembers.
    if(!oocOnly&&!restoring&&!direction&&!misvoiced&&!agreement&&!selected?.price&&action.type==='free'&&!['question','inquiry','negation','hypothetical'].includes(notAnAct(ctx.input.inCharacter))){
      const later=readDeferred(nv.value.narration),who=later&&next.npcs[nv.value.speaker];
      const debt=who&&!who.shopKind&&npcsHere(next).some(n=>n.id===who.id)?addDebt(next,who,later,turn):null;
      if(debt){
        const notice=lang==='es'?'Queda pendiente: '+checkoutMoney(debt.bits,'es')+' para '+textOf(debt.name,'es')+(later.days?', en un plazo de '+later.days+(later.days===1?' día.':' días.'):'.'):'Still to pay: '+checkoutMoney(debt.bits,'en')+' to '+textOf(debt.name,'en')+(later.days?', within '+later.days+(later.days===1?' day.':' days.'):'.');
        nv.value.narration=nv.value.narration.slice(0,Math.max(0,2400-notice.length-2))+'\n\n'+notice;
      }
    }
    if(coinSwap?.done){const x=exchangeText(coinSwap.done);billNotice=billNotice?{en:x.en+' '+billNotice.en,es:x.es+' '+billNotice.es}:x;}
    // Asked twice and nothing in the save has moved: the engine says so itself, once, and gives a way out. Being answered
    // with one more pleasant scene is what makes somebody ask a third time.
    if(!restoring&&!oocOnly&&!direction&&!billNotice&&!cannotJoin.length&&!justJoined.length&&ctx.repeatedRequest?.attempt===2&&narrateBase.repeatedRequest&&!selected?.outcome?.effects?.length&&!selected?.minutes&&!nv.value.proposals.some(p=>['bill','agreement','item','move'].includes(p.type))&&!next.history.bill&&!next.history.purchaseOffer&&!next.history.deal&&!['question','inquiry','negation','hypothetical'].includes(notAnAct(ctx.input.inCharacter)))
      billNotice={en:'You have asked for this twice and the game has not managed to do it here. Use one of the suggested actions, or write it as a private note in parentheses and it will be put right.',es:'Lo has pedido dos veces y el juego no ha sabido hacerlo aquí. Usa una de las acciones sugeridas, o escríbelo como nota privada entre paréntesis y se corrige.'};
    if(cannotJoin.length&&!restoring){const say=l=>cannotJoin.map(id=>next.npcs[id]).map(n=>{const ship=(next.holdings?.list||[]).find(h=>h.ship?.run&&h.ship.captain===n.id),at=textOf(world.entry(n.offDuty?.placeId||n.placeId)?.title,l);return textOf(n.name,l)+(ship?l==='es'?' navega ahora con '+ship.ship.name+' y no puede venir':' is at sea with the '+ship.ship.name+' and cannot come':l==='es'?' está en '+at+' y no puede llegar hasta aquí':' is in '+at+' and cannot get here');}).join('; ')+'.',x={en:say('en'),es:say('es')};billNotice=billNotice?{en:x.en+' '+billNotice.en,es:x.es+' '+billNotice.es}:x;}
    if(creditAside&&!restoring){const x=creditAside;billNotice=billNotice?{en:x.en+' '+billNotice.en,es:x.es+' '+billNotice.es}:x;}
    if(wageNews.length){const say=l=>(l==='es'?'Anotado en tus cuentas: ':'In your accounts: ')+wageNews.map(r=>textOf(r.name,l)+wageUntil(next,r,l)).join('; ')+'.',x={en:say('en'),es:say('es')};billNotice=billNotice?{en:x.en+' '+billNotice.en,es:x.es+' '+billNotice.es}:x;}
    if(tabUsed){const x={en:tabText(tabUsed,coinMoney,'en'),es:tabText(tabUsed,coinMoney,'es')};billNotice=billNotice?{en:x.en+' '+billNotice.en,es:x.es+' '+billNotice.es}:x;}
    if(selected?.id==='ship:wait'){const x=selected.outcome.text;billNotice=billNotice?{en:x.en+' '+billNotice.en,es:x.es+' '+billNotice.es}:x;}
    if(shipOrdered&&!shipOrdered.error){const x=shipOrdered.fact;billNotice=billNotice?{en:x.en+' '+billNotice.en,es:x.es+' '+billNotice.es}:x;}
    if(voyage){const v=voyageText(voyage,coinMoney),x=traded?{en:v.en+' '+traded.en,es:v.es+' '+traded.es}:v;billNotice=billNotice?{en:x.en+' '+billNotice.en,es:x.es+' '+billNotice.es}:x;}
    // Whatever fell due at the Reckoners' Hall while time went by.
    if(selected?.kind==='downtime'){const x=downtimeText(selected.plan,coinMoney);billNotice=billNotice?{en:x.en+' '+billNotice.en,es:x.es+' '+billNotice.es}:x;}
    const share=restoring?null:runShareOuts(next,turn,fate,{limits:LIMITS,money:coinMoney}),rents=restoring?null:runHoldings(next,turn,luck,{limits:LIMITS,money:coinMoney}),masters=restoring?null:runMasters(world,next,turn,luck,kindOf,{limits:LIMITS,money:coinMoney});
    for(const due of [share,rents,masters])if(due){
      billNotice=billNotice?{en:billNotice.en+' '+due.en,es:billNotice.es+' '+due.es}:due;
    }
    if(billNotice){
      const notice=textOf(billNotice,lang);
      nv.value.narration=nv.value.narration.slice(0,Math.max(0,2400-notice.length-2))+'\n\n'+notice;
    }
    const christened=!restoring&&!oocOnly&&!direction&&action.type==='free'?christening(ctx.input.inCharacter):null,mineHere=christened?(next.holdings?.list||[]).filter(h=>h.ship&&h.placeId===next.location.placeId):[];
    if(mineHere.length===1){
      const done=applyBanking(world,next,'holding:ship:name:'+mineHere[0].id+':'+christened,turn,LIMITS);
      if(!done.error)nv.value.narration=nv.value.narration.slice(0,2200)+'\n\n'+textOf(done.fact,lang);
    }
    // The keeper says what stands in the player's favor, and that much was really paid to the house just now: it is an account.
    if(!restoring&&!oocOnly&&!direction&&next.status==='active'){
      const k=keeperNow(next),lines=k&&!tabWith(next,k.id)?[...nv.value.narration.matchAll(/"[^"\n]*"|“[^”\n]*”|«[^»\n]*»/gu)].map(m=>m[0]):[],said=(nv.value.speech||[]).filter(q=>q.npc===k?.id).map(q=>lines[q.index]).filter(Boolean),bits=(said.length?said:nv.value.speaker===k?.id?lines:[]).map(keeperBalance).find(Boolean);
      if(bits&&bits<=paidHere(next)+Math.max(0,state.purse.bits-next.purse.bits)&&setTab(next,k,bits,turn,LIMITS)){moved(next,'credit',k,bits,turn);const x=lang==='es'?'Cuenta a tu favor con '+k.name.es+': '+coinMoney(bits,'es')+'.':'In your favor with '+k.name.en+': '+coinMoney(bits,'en')+'.';nv.value.narration=nv.value.narration.slice(0,2400-x.length-2)+'\n\n'+x;}
    }
    if(memento){
      const notice=lang==='es'?'Entre tus cosas: '+memento.name.es+'.':'Among your things: '+memento.name.en+'.';
      nv.value.narration=nv.value.narration.slice(0,Math.max(0,2400-notice.length-2))+'\n\n'+notice;
    }
    if(tableChange&&tableChange.event!=='none'){
      const notice=tableText(tableChange,lang);
      nv.value.narration=nv.value.narration.slice(0,Math.max(0,2400-notice.length-2))+'\n\n'+notice;
    }
    if(kept&&!direction)for(const id of kept.seen)if(!state.npcs[id]?.met||state.npcs[id].status!==next.npcs[id].status)objectiveMet(next,next.npcs[id],turn);
    const guestRequests=nv.value.proposals.filter(p=>p.type==='room_guest');
    const joinRequests=nv.value.proposals.filter(p=>p.type==='companion_join');
    const tieRequests=nv.value.proposals.filter(p=>p.type==='npc_tie'),noteRequests=nv.value.proposals.filter(p=>p?.type==='note');
    const remaining=nv.value.proposals.filter(p=>p.type!=='room_guest'&&p.type!=='companion_join'&&p.type!=='npc_tie'&&p.type!=='note'&&p.type!=='bond'&&p.type!=='keepsake'&&p.type!=='crime'&&p.type!=='renown'&&p.type!=='fight'&&!(p.type==='time'&&spent)&&!(p.type==='harm'&&(branch?.fight||inFight(state))));
    const invitedContact=selected?.kind==='recruit'&&mayJoin(next,next.npcs[selected.npc]);
    if(!restoring&&!oocOnly&&!direction&&invitedContact&&next.npcs[selected.npc].status==='present'){
      const accepted=joinRequests.length===1&&joinRequests[0].npc===selected.npc&&npcsHere(next).some(n=>n.id===selected.npc)&&checkEffect(next,{type:'recruit',npc:selected.npc},scenario);
      if(accepted)applyEffects(next,[{type:'recruit',npc:selected.npc},{type:'npc_memory',npc:selected.npc,text:'Agreed to accompany the player.'}],turn,scenario,notes);
      const name=textOf(next.npcs[selected.npc].name,lang);
      const notice=accepted?(lang==='es'?name+' ahora te acompaña.':name+' is now accompanying you.'):(lang==='es'?name+' todavía no se ha unido a tu grupo.':name+' has not joined your party.');
      nv.value.narration=nv.value.narration.slice(0,Math.max(0,2400-notice.length-2))+'\n\n'+notice;
    }else if(joinRequests.length)record.rejected.push({stage:'narrate',why:'companion join requires selected invitation and present met personal contact'});
    const r=selected?.personalPlaceVerb==='invite'?(next.personalPlaces||[]).find(p=>p.id===selected.personalPlaceId&&p.guestsAllowed):activeRoom(next);
    if(!restoring&&!oocOnly&&r&&!r.inside&&(selected?.personalPlaceVerb==='invite'||selected?.id==='lodging:invite:'+selected?.npc)&&guestRequests.length===1&&guestRequests[0].npc===selected.npc&&npcsHere(next).some(n=>n.id===selected.npc&&eligibleRoomGuest(next,n))){for(const p of [next.lodging,...(next.personalPlaces||[])].filter(Boolean))p.invitedId=null;r.invitedId=selected.npc;}
    else if(guestRequests.length)record.rejected.push({stage:'narrate',why:'room guest requires explicit invitation and present known local NPC'});
    if(direction&&remaining.some(p=>p.type!=='event'))record.rejected.push({stage:'narrate',why:'director suggestions permit only save-local events'});
    const soft = restoring || oocOnly ? [] : softEffects(next, direction?remaining.filter(p=>p.type==='event'):selected?.routinePlan&&!selected.routinePlan.finalNpc?remaining.filter(p=>['event','discover'].includes(p.type)):remaining, narrateCtx, check, record.rejected);
    if(direction){delete nv.value.interlude;delete nv.value.aftermath;}
    // What two adults are to each other is said by both of them in the scene: the player in their own words,
    // the other person in an attributed line. The save remembers it; it is never inferred or rolled for.
    const bondAsked=nv.value.proposals.filter(p=>p.type==='bond');
    if(bondAsked.length){
      const b=bondAsked[0],n=next.npcs[b.npc],said=action.type==='free'&&ctx.input.inCharacter.trim()&&!restoring&&!oocOnly&&!direction&&!check&&!misvoiced;
      if(!(bondAsked.length===1&&said&&n&&npcsHere(next).some(x=>x.id===n.id)&&(nv.value.speech||[]).some(q=>q.npc===n.id)&&romancePossible(next,n)&&b.stage!=='married'&&(b.stage!=='engaged'||speaksOfMarriage([ctx.input.inCharacter,state.history.lastExchange?.reply,nv.value.narration].join(' . ')))&&setBond(next,n,b.stage,clockOf(next).dayOfStory)))record.rejected.push({stage:'narrate',why:'bond needs both people to say it in the scene'});
    }
    // Something that is only theirs: kept when the person it belongs to is here and answered in this scene.
    for(const [i,k] of nv.value.proposals.filter(p=>p.type==='keepsake').entries()){
      const n=next.npcs[k.npc],heard=narrateCtx.romanceRule&&!restoring&&!oocOnly&&!direction&&!check&&!misvoiced&&!unwilling;
      if(!(i===0&&heard&&n&&npcsHere(next).some(x=>x.id===n.id)&&((nv.value.speech||[]).some(q=>q.npc===n.id)||nv.value.speaker===n.id||selected?.npc===n.id)&&addKeepsake(next,n,k.text,clockOf(next).dayOfStory)))record.rejected.push({stage:'narrate',why:'keepsake needs a present bond and one new, private line'});
    }
    const fading=selected?.id==='romance:fade'&&!restoring;
    // Who had a voice, who was only listening, and who took their leave in what was told.
    if(!restoring&&!oocOnly){
      const heard=new Set([nv.value.speaker,...(nv.value.speech||[]).map(x=>x.npc),ctx.conversation.addressed?.id].filter(Boolean));
      for(const n of npcsHere(next))if(heard.has(n.id)||n.voiceTurn==null)n.voiceTurn=turn;
      if(!sceneChanged)sendAway(next,partsInProse(nv.value.narration,npcsHere(next).filter(n=>n.met&&!n.shopKind)),spotOf(next));
    }
    if(opportunity){
      if(!misvoiced&&(nv.value.speaker===opportunity.id||nv.value.speech?.some(q=>q.npc===opportunity.id)))
        noteOpportunity(next.npcs[opportunity.id],opportunity);
      // A personal callback on an ordinary turn cannot open intimacy.
      delete nv.value.interlude;
      delete nv.value.aftermath;
    }
    if(tie&&!misvoiced)settleTie(next,tie,{day:clockOf(next).dayOfStory,turn,narration:nv.value.narration});
    if(metNight&&!misvoiced&&next.npcs[metNight])metAfter(next.npcs[metNight]);
    // Left without fading: there is still a day after.
    if(sceneOver&&!restoring)for(const id of momentIds(state.history.intimate)){const n=next.npcs[id];if(n&&!n.said?.refusal?.paused)rememberNight(n,clockOf(next).dayOfStory,'');}
    if(sceneOver||signal==='out')delete next.history.intimate;
    if(fading)nv.value.interlude='privacy';
    // Whether a private moment opens, goes on or stops is read from the place, the people and both their words. The model's
    // cue alone opens nothing, and a "not yet" from the other person ends it with or without a cue.
    const seen=npcsHere(next),wasWith=intimateWith(state,npcsHere(state)),inside=privateScene(next),day=clockOf(next).dayOfStory;
    const previousMoment=momentIds(state.history.intimate);
    const groupAsked=selected?.id==='romance:group'||action.type==='free'&&groupInvitation(ctx.input.inCharacter);
    const stepOf=n=>momentStep(next,n,seen,{inside,day,going:!!wasWith&&previousMoment.includes(n.id),text:action.type==='free'?action.text||'':'',reply:nv.value,invited:resumeFor===n.id||bold!=null&&bold===n.id,groupRequested:groupAsked});
    if(next.history.intimate&&(!fading||previousMoment.length>1)&&!restoring&&(!wasWith||stepOf(next.npcs[wasWith.id])==='stop')){
      if(wasWith)for(const id of previousMoment)if(next.npcs[id])noteStep(next,next.npcs[id],turn,{calm:6});
      delete next.history.intimate;delete nv.value.interlude;delete nv.value.aftermath;
    }
    if(nv.value.interlude){
      const with_=[selected?.npc,ctx.conversation.addressed?.id,nv.value.speaker,ctx.conversation.focus?.id].find(Boolean),candidate=seen.find(n=>n.id===with_);
      const partner=restoring||oocOnly||direction||check||misvoiced||unwilling||inFight(next)||!candidate||!(fading?!!wasWith&&previousMoment.includes(candidate.id)&&eligible(next,candidate,seen,{inside,day})&&(previousMoment.length===1||stepOf(candidate)==='go'):['open','go'].includes(stepOf(candidate)))?null:candidate;
      const drifted=action.type==='free'&&!groupAsked&&!speaksOfCloseness(action.text||'')&&(quietNow(state)||next.history.intimate?.idle>=2);
      const members=partner&&seen.length===2&&groupEligible(next,seen,{inside,day})?seen:partner?[partner]:[];
      if(partner&&!fading&&(sceneOver||partner.said?.refusal?.paused&&resumeFor!==partner.id||drifted&&resumeFor!==partner.id)){
        if(!sceneOver&&!quietNow(state))noteStep(next,partner,turn,{calm:6});
        // The player has left the moment, or has talked of other things for a while: it does not start again by itself.
        delete next.history.intimate;delete nv.value.interlude;delete nv.value.aftermath;
      }else if(partner&&!fading){
        const idle=action.type==='free'&&!speaksOfCloseness(action.text||'')?(next.history.intimate?.idle||0)+1:0;
        // Both agreed: the button appears, and the scene goes on.
        if(resumeFor===partner.id&&partner.said?.refusal){delete partner.said.refusal.paused;delete partner.said.refusal.asked;}
        setIntimate(next,partner,turn,clockOf(next).dayOfStory,members);
        if(idle)next.history.intimate.idle=idle;
        delete nv.value.interlude;delete nv.value.aftermath;
      }else if(partner){
        delete next.history.intimate;
        for(const member of members)rememberNight(member,clockOf(next).dayOfStory,nv.value.aftermath);
        nv.value.aftermath=modest(nv.value.aftermath)||(members.length>1?(lang==='es'?'Más tarde, los tres vuelven a conversar con calma.':'Later, the three of you return to quiet conversation.'):(lang==='es'?'Más tarde, el silencio entre los dos es cómodo, y nadie tiene prisa por romperlo.':'Later, the silence between you is easy, and nobody is in a hurry to break it.'));
        for(const member of members)if(members.length===1||bondOf(next,member)?.lastDay!==day)recordPrivate(next,member,day);
        for(let i=soft.length-1;i>=0;i--)if(soft[i].type==='time')soft.splice(i,1);
        soft.push({type:'time',minutes:PRIVATE_MINUTES});
      }else{
        delete nv.value.interlude;delete nv.value.aftermath;
        record.rejected.push({stage:'narrate',why:'no private moment: it needs a real private place and separate agreement from every participant'});
      }
    }
    if (oocOnly && nv.value.proposals.length) record.rejected.push({ stage: 'narrate', why: 'no in-world effects on OOC questions' });
    if (restoring && nv.value.proposals.length) record.rejected.push({ stage: 'narrate', why: 'no proposals on a checkpoint restore' });
    applyEffects(next, soft, turn, scenario, notes);
    // What two people shared in this reply, and what it did to them. Read from the final prose, never from a summary.
    if(!restoring&&!oocOnly&&!direction&&!misvoiced&&!youngHere(next,npcsHere(next))){
      const partners=romancePartners(next,npcsHere(next)),who=[ctx.conversation.addressed?.id,nv.value.speaker,next.history.focus].find(Boolean);
      settleFeelings(state,next,{person:partners.find(n=>n.id===who)||null,partners,text:action.type==='free'?ctx.input.inCharacter:'',narration:nv.value.narration,lang,day:clockOf(next).dayOfStory,turn,quietly:unwilling||sceneOver&&!speaksOfCloseness(action.text||'')});
    }
    // The DM may report what the player did; the engine keeps the record, and only the engine brings the law.
    const lawDay=clockOf(next).dayOfStory,lawRegion=world.regionOf(next.location.placeId),lawNotes=[];
    // What was won, lost or suffered is always on the page, whatever the DM chose to tell.
    if(!restoring&&!oocOnly&&branch?.text&&(branch.fight||branch.law||selected?.law)&&!['spared','killed'].includes(branch.fight?.how)&&!nv.value.narration.includes(textOf(branch.text,lang)))lawNotes.push(branch.text);
    const reported=nv.value.proposals.filter(p=>p.type==='crime'),talked=nv.value.proposals.filter(p=>p.type==='renown');
    const did=!restoring&&!oocOnly&&!direction&&!misvoiced&&narrateCtx.lawRule&&next.status==='active'&&action.type==='free'&&!notAnAct(ctx.input.inCharacter);
    if(reported.length){
      const p=reported[0],known=Object.hasOwn(CRIMES,p.kind)&&!['theft','grand-theft'].includes(p.kind);
      if(did&&known&&!(['brawl','assault','murder'].includes(p.kind)&&(branch?.fight||inFight(next)))&&typeof p.seen==='boolean'&&readsOffence(ctx.input.inCharacter)&&!branch?.law){
        const victim=typeof p.victim==='string'&&npcsHere(next).some(n=>n.id===p.victim)?p.victim:null;
        commit(next,p.kind,{seen:p.seen,turn,day:lawDay,region:lawRegion,victim});
        if(p.seen)witnessed(state,next,p.kind,victim,turn,scenario,notes);
        const name=CRIMES[p.kind][2];
        lawNotes.push(p.seen?{en:'There were witnesses. The law may come asking: '+name.en+'.',es:'Hubo testigos. La ley puede venir a preguntar: '+name.es+'.'}:{en:'Nobody who would tell saw it: '+name.en+'.',es:'Nadie que lo cuente te vio: '+name.es+'.'});
      }else record.rejected.push({stage:'narrate',why:'no offence of the player’s to record'});
    }
    if(talked.length){
      const p=talked[0],last=next.law?.names?.[next.location.placeId];
      if(did&&!reported.length&&[1,-1].includes(p.delta)&&typeof p.text==='string'&&p.text.trim()&&p.text.length<=120&&!(last?.day===lawDay&&Math.abs(last.deeds.at(-1)?.delta)===1))addName(next,p.delta,{en:p.text.trim(),es:p.text.trim()},turn,lawDay);
      else record.rejected.push({stage:'narrate',why:'a name changes once a day, by something the player did'});
    }
    // Somebody attacks the player: the DM says who, the engine takes it from there. No wound comes with it.
    const attacked=nv.value.proposals.filter(p=>p.type==='fight');
    if(attacked.length){
      const p=attacked[0],n=typeof p.npc==='string'?npcsHere(next).find(x=>x.id===p.npc):null,name=n?n.name:typeof p.name==='string'?p.name.trim():'';
      const fair=!restoring&&!oocOnly&&!direction&&!misvoiced&&narrateCtx.fightRule&&!inFight(next)&&!branch?.fight&&next.status==='active'&&!nv.value.interlude&&attacked.length===1&&STRENGTHS.includes(p.strength)&&(name||n)&&(typeof name!=='string'||name.length<=60)&&(p.npc==null||n&&n.saveLocal&&n.status!=='companion')&&canFight(next,n||{role:{en:String(name),es:''}});
      if(fair){
        next.combat=makeFoe({name,npc:n?.id||null,strength:p.strength,human:p.human!==false,armed:p.armed===true},{started:'foe',lethal:(p.armed===true||p.human===false)&&next.preferences?.violence!=='light',turn});
        if(next.law?.stop)delete next.law.stop;
        lawNotes.push({en:'A fight begins: '+textOf(next.combat.name,'en')+' against you.',es:'Empieza una pelea: '+textOf(next.combat.name,'es')+' contra ti.'});
      }else record.rejected.push({stage:'narrate',why:'no fight to begin here'});
    }
    if(!restoring&&!oocOnly&&!direction&&next.status==='active'&&!nv.value.interlude&&!inFight(next)&&!branch?.fight){
      for(const q of Object.values(next.quests))if(q.status==='completed'&&state.quests[q.id]?.status!=='completed')addName(next,2,q.title,turn,lawDay);
      const stopped=lawTick(next,{turn,day:lawDay,region:lawRegion,priv:privateScene(next),moved:JSON.stringify(state.location)!==JSON.stringify(next.location),roll:()=>{try{return dice.roll();}catch{return 20;}}});
      if(stopped)lawNotes.push(stopped);
    }
    if(lawNotes.length){
      const notice=lawNotes.map(n=>textOf(n,lang)).join(' ');
      nv.value.narration=nv.value.narration.slice(0,Math.max(0,2400-notice.length-2))+'\n\n'+notice;
    }
    if(!restoring&&!oocOnly&&!direction)expireDirector(next);
    expireRoom(next);
    syncLiving(world,next,clockOf(next));

    if (next.health.current === 0 && next.status === 'active') {
      next.status = next.character.deathMode === 'permanent' ? 'ended' : 'defeated';
    } else if (next.status === 'defeated' && selected?.kind === 'recover') {
      next.status = 'active';
    }

    // A new checkpoint after arriving by passage, a night at an inn or a finished quest, if all is well.
    const questDone = Object.values(next.quests).some(q => q.status === 'completed' && state.quests[q.id]?.status !== 'completed');
    const reason = selected?.routinePlan?.checkpointReason || (selected?.kind === 'travel' ? 'arrival' : selected?.kind === 'rest' && selected.fullRest!==false ? 'rest' : questDone ? 'quest' : null);
    const takeCheckpoint = Boolean(reason) && !restoring && next.status === 'active' && next.health.current > 0;
    if (takeCheckpoint) next.checkpoint = { turn, reason, placeId: next.location.placeId };

    const present = npcsHere(next).filter(n => n.met || n.status === 'companion');
    const canFocus = id => present.some(n => n.id === id);
    if (restoring) next.history.focus = null;
    else if (!oocOnly) {
      const moved = JSON.stringify(state.location) !== JSON.stringify(next.location);
      const previous = next.history.focus;
      const speakers = [...new Set((nv.value.speech||[]).map(s=>s.npc).filter(canFocus))];
      const spoken = canFocus(nv.value.speaker)?nv.value.speaker:speakers.length===1?speakers[0]:null;
      const addressed = selected?.routinePlan?selected.routinePlan.finalNpc:reunited || selected?.npc || selected?.guide || (selected&&ctx.conversation.visit?ctx.conversation.visit.id:null) || (!moved?ctx.conversation.addressed?.id:selected?.kind==='move'?spokenAfter(ctx.input?.inCharacter,metHere(next)):null);
      next.history.focus = (['part','dismiss'].includes(selected?.kind)||selected?.routinePlan?.steps.at(-1)?.kind==='part') ? null : canFocus(addressed) ? addressed : ctx.conversation.newAddressee ? (canFocus(spoken)?spoken:null) : (!moved||next.party.companions.includes(previous)) && canFocus(previous) ? previous : canFocus(spoken) ? spoken : null;
    }
    if(kept?.focus&&canFocus(kept.focus)&&!['part','dismiss'].includes(selected?.kind))next.history.focus=kept.focus;
    if(handoff)next.history.focus=canFocus(handoff.target.id)?handoff.target.id:null;
    else if(signal==='out')next.history.focus=null;
    settleTruth(next,npcsHere);
    const finalSceneScope=sceneKey(next,next.history.focus??null);
    const replyStored=!restoring&&!oocOnly&&(!direction||signal)&&!selected?.dealStage&&String(nv.value.narration||'').replace(/\s+/gu,' ').trim().length>=40;
    if(restoring){delete next.history.replies;delete next.history.sceneFlow;delete next.history.requestStall;}
    else if(!oocOnly&&(!direction||signal)&&!selected?.dealStage)keepReply(next,nv.value.narration);
    if(restoring)next.history.lastExchange=null;
    else if(direction){
      if(directedReply){
        next.history.lastExchange={placeId:next.location.placeId,siteId:next.location.siteId??null,player:'',reply:conversationExcerpt(nv.value.narration,360)};
        if(canFocus(directedNpc.id))next.npcs[directedNpc.id].lastExchange={player:'',reply:conversationExcerpt(nv.value.narration,280)};
      }else if(!directedNpc)next.history.lastExchange=null;
    }
    else if (!oocOnly&&!direction&&!['part','dismiss'].includes(selected?.kind)) next.history.lastExchange = { placeId: next.location.placeId, siteId: next.location.siteId ?? null, player: conversationExcerpt(action.type==='free'?ctx.input.inCharacter:selected?textOf(selected.label,lang):'',220), reply: conversationExcerpt(nv.value.aftermath&&nv.value.interlude?nv.value.aftermath:nv.value.narration,360) };
    // Keep an individual conversation's last beat through site changes, independent of the global recap.
    // Do not store a GM aside, movement, or unrelated actions as something the NPC heard.
    if(!handoff&&!restoring&&!oocOnly&&!direction&&!ctx.input.outOfCharacter.length&&JSON.stringify(state.location)===JSON.stringify(next.location)){
      const partner=selected?.npc&&(['talk','quest','deal'].includes(selected.kind)||selected.examineItem||(selected.kind==='social'&&selected.check.skill!=='insight'))?selected.npc:!selected?(kept?.focus||ctx.conversation.addressed?.id||nv.value.speaker):null;
      if(canFocus(partner))next.npcs[partner].lastExchange={player:conversationExcerpt(next.history.lastExchange.player,180),reply:conversationExcerpt(next.history.lastExchange.reply,280)};
    }
    const summaryLine = oocOnly ? ('OOC: ' + ctx.input.outOfCharacter.join(' ')).slice(0, 200) : (direction ? conversationExcerpt(nv.value.narration,200) : nv.value.summary || (selected ? textOf(selected.label, lang) : ctx.input.inCharacter.slice(0, 120)));
    next.history.turns = turn;
    if(wagePaid)noteWage(next,wagePaid,turn,clockOf(state).dayOfStory);
    if(!restoring&&next.purse.bits>state.purse.bits&&(wagePaid||['work','quest'].includes(selected?.kind)))next.history.gained=turn;
    // What must outlive the last few turns: the GM's own notes, and whatever the player dictated in an aside.
    if(!restoring){
      // Record actual words, not a proposal from the model. Never capture from
      // asides, thought/actions, the wrong speaker, a private moment or a move.
      if(!oocOnly&&!direction&&!signal&&!check&&!misvoiced&&!nv.value.interlude&&!state.history.intimate&&
         action.type==='free'&&(!selected||selected.kind==='talk')&&!agreement&&!payment&&!ctx.input.outOfCharacter.length&&
         !narrateCtx.conversation.absentAddressee&&!narrateCtx.conversation.calledName&&
         JSON.stringify(state.location)===JSON.stringify(next.location)&&next.status==='active'){
        const here=npcsHere(next), explicit=narrateCtx.conversation.addressed?.id;
        const focus=narrateCtx.conversation.focus?.id;
        const speakers=[...new Set((nv.value.speech||[]).map(q=>q.npc))];
        const listener=explicit||(here.length===1?here[0].id:focus&&speakers.length===1&&speakers[0]===focus?focus:null);
        if(listener&&state.npcs[listener]?.met&&here.some(n=>n.id===listener)&&narrateCtx.npcs.some(n=>n.id===listener)){
          rememberPersonalPromises(next,{listener,alone:here.length===1,playerLine:ctx.input.inCharacter,
            narration:nv.value.narration,speech:nv.value.speech,day:clockOf(next).dayOfStory,language:lang,
            name:textOf(next.npcs[listener].name,lang),soften:x=>suggestive(x,lang)||x});
        }
      }
      if(!oocOnly&&noteRequests.length)record.rejected.push(...takeNotes(next,noteRequests,{day:clockOf(next).dayOfStory,soften:x=>suggestive(x,lang)||x}).map(r=>({stage:'notebook',...r})));
      const dictated=action.type==='free'?dictatedNote(ctx.input.outOfCharacter):null;
      // Whatever they state about their people in an aside is kept, and they see that it is.
      const facts=dictated||corrected?.stands?[]:statedFacts(directorNote,Object.values(next.npcs).filter(n=>n.met&&!n.unnamed));
      for(const text of facts)try{if(addNote(next,{kind:'fact',text,by:'player',day:clockOf(next).dayOfStory})){const say=lang==='es'?'Anotado en tu cuaderno: «'+text+'».':'Kept in your notebook: “'+text+'”.';nv.value.narration=nv.value.narration.slice(0,2400-say.length-2)+'\n\n'+say;}}
        catch(e){const say=e.code==='notebook_full'?lang==='es'?'Tu cuaderno está lleno y esto no quedó anotado. Borra alguna nota en el Diario.':'Your notebook is full and this was not kept. Remove a note in the Journal.':null;if(say)nv.value.narration=nv.value.narration.slice(0,2400-say.length-2)+'\n\n'+say;record.rejected.push({stage:'notebook',why:e.code||'invalid_note'});}
      if(corrected){
        // The turn being corrected stops saying what the player says is wrong: it would come back as fact in a few turns.
        const last=next.history.recent.findLast(r=>!['ooc','direction'].includes(r.action)&&r.turn<turn);
        if(last)last.summary=((lang==='es'?'Corregido por el jugador: ':'Corrected by the player: ')+(corrected.text||(lang==='es'?'eso no ocurrió así':'it did not happen that way'))).slice(0,200);
        if(!corrected.text){delete next.history.replies;next.history.lastExchange=null;}
        if(corrected.stands&&!dictated)try{addNote(next,{kind:'fact',text:corrected.text.slice(0,220),by:'player',day:clockOf(next).dayOfStory})}catch(e){record.rejected.push({stage:'notebook',why:e.code||'invalid_note'})}
      }
      if(dictated)try{addNote(next,{kind:'fact',text:dictated,by:'player',day:clockOf(next).dayOfStory})}catch(e){record.rejected.push({stage:'notebook',why:e.code||'invalid_note'})}
    }
    if(next.history.bill&&(restoring||!openBill(next)))delete next.history.bill;
    next.history.continuity = turn;
    delete next.history.held;
    if(!oocOnly&&!restoring)settleSeen(next,turn,new Set([...(kept?.seen||[]),publicKeeper(next)?.id,next.history.focus,nv.value.speaker,...(nv.value.speech||[]).map(x=>x.npc)].filter(Boolean)));
    if(castDraft&&oocOnly)next.history.castOffer={turn,placeId:state.location.placeId,siteId:state.location.siteId??null,name:requestedSpeaker,note:directorNote.slice(0,500),candidateId:castDraft.id};
    if(!restoring&&!oocOnly&&!direction&&state.status==='active'){
      const speech=nv.value.speech||[],witnesses=narrateCtx.npcs.map(n=>n.id);
      const listener=narrateCtx.conversation.addressed?.id||narrateCtx.conversation.focus?.id;
      if(listener&&witnesses.includes(listener)&&state.npcs[listener]?.met&&action.type==='free'&&
         !selected&&!signal&&!check&&!misvoiced&&!ctx.input.outOfCharacter.length&&!nv.value.interlude&&
         !state.history.intimate&&npcsHere(next).some(n=>n.id===listener)){
        const detail=personalDetail(ctx.input.inCharacter);
        const promise=personalPromise(ctx.input.inCharacter,textOf(next.npcs[listener].name,lang));
        if(detail&&!(promise&&(next.history.notebook||[]).some(n=>n.personal?.npc===listener&&n.personal.from==='player'&&n.text.endsWith(promise.line)))){
          const person=next.npcs[listener];
          person.memory=person.memory.filter(m=>!m.text.startsWith(detail.key));
          applyEffects(next,[{type:'npc_memory',npc:listener,text:detail.text}],turn,scenario,notes);
        }
      }
      recordSocialTurn(state,next,{turn,day:clockOf(next).dayOfStory,selected,spoken:speech,present:witnesses,beforePresent:npcsHere(state).map(n=>n.id),afterPresent:npcsHere(next).map(n=>n.id),addressed:ctx.conversation.addressed?.id||(!selected?nv.value.speaker:null),questDone,proposals:tieRequests,allowTone:!ctx.input.outOfCharacter.length&&!nv.value.interlude&&!state.history.intimate&&!next.history.intimate&&!privateScene(state)&&!privateScene(next)&&!cut&&!misvoiced,narration:nv.value.narration,wishCue,rejected:record.rejected,closeness:closenessOf(next)});
    }else if(tieRequests.length)record.rejected.push({stage:'social',why:'no NPC tie changes during OOC, direction or restore'});
    if(!oocOnly){
      let outcome=confirmedOutcome(state,next,selected,check,turn,restoring);
      // One outcome per turn: the Share-out goes first, in whatever else happened.
      if(share)outcome={turn,placeId:next.location.placeId,siteId:next.location.siteId,...outcome,text:{en:[share.en,outcome?.text.en].filter(Boolean).join(' ').slice(0,LIMITS.outcomeText),es:[share.es,outcome?.text.es].filter(Boolean).join(' ').slice(0,LIMITS.outcomeText)}};
      // "-20 Bits" alone tells nobody what was paid.
      if(outcome&&tableChange?.event==='served')for(const l of ['en','es'])outcome.text[l]=(tableText(tableChange,l)+' '+outcome.text[l]).slice(0,LIMITS.outcomeText);
      if(outcome)next.history.outcomes=[...(next.history.outcomes||[]),outcome].slice(-LIMITS.outcomes);
      const d=summarizeDelta(state,next);
      const seeking=['get','meet','pay'].includes(repeatedRequest(state,ctx.input,action,{scope:ctx.sceneScope})?.ask?.act);
      // Being liked a little more is not getting what was asked for.
      const progress=d.discovered.length>0||d.relationships.length>0&&!seeking||JSON.stringify(state.personalContacts||[])!==JSON.stringify(next.personalContacts||[]);
      updateRequestStall(state,next,ctx.input,action,{resolved:!!outcome||!!goalCommand||direction||justJoined.length>0,progress,scope:ctx.sceneScope,nextScope:finalSceneScope});
      if(!restoring&&(!direction||signal))recordSceneFlow(state,next,{turn,key:finalSceneScope,progress:Boolean(outcome||progress||goalCommand),replyStored});
    }
    next.history.recent.push({ turn, action: oocOnly ? 'ooc' : action.type === 'choice' ? action.choiceId : direction ? 'direction' : ['bill:pay','lodging:rent','look:told-price','look:rent'].includes(selected?.id) ? selected.id : selected?.rentAsk ? 'look:rent' : 'free', summary: summaryLine });
    if (next.history.recent.length > LIMITS.recentTurns) {
      const old = next.history.recent.shift();
      if (old.action !== 'ooc') next.history.summary = (next.history.summary + (next.history.summary ? ' ' : '') + `[${old.turn}] ${old.summary}`).slice(-LIMITS.summary);
    }
    settlePurseCoins(state,next);
    validateState(next, world);

    // Choices: the narrator's, if they point at real actions; the engine fills the rest.
    const open = affordances(next).filter(a => a.available);
    const mealLead=(oocOnly||selected?.id==='look:meal-order')&&mealRequest?(mealRequest.offer?.id||mealRequest.fallback):null;
    const marketChoices=(selected?.shopVerb==='enter'&&activeArmory(next)?[...(selected.marketChoices||[]),'talk:'+activeArmory(next).id,'shop:leave']:selected?.shopVerb==='enter'&&publicKeeper(next)?['talk:'+publicKeeper(next).id,'shop:leave',...(innArrival?['lodging:rent','rest:inn']:[])]:selected?.marketChoices||oocClothing?.marketChoices||[]).map(id=>({id}));
    // Somebody proposed a place in this reply: the way there is the first button.
    const proposed=!shoppingAsk&&next.status==='active'&&!publicKeeper(next)?.shopKind?.startsWith('clothing')?proposedPlace(nv.value.narration,siteNames(next)):null;
    const wanted=proposed?.name||claimedPlace?.name&&textOf(claimedPlace.name,lang),placeLead=wanted?wayTo(next,open,wanted)?.offer?.id||null:claimedPlace?open.find(a=>a.id===claimedPlace.id)?.id||null:null;
    const quoteLead=next.history.bill?.turn===turn?'bill:pay':next.history.purchaseOffer?open.find(a=>a.id==='buy:confirm:'+turn)?.id:next.history.deal?open.find(a=>a.id==='deal:confirm')?.id:null;
    const choices = suggestedActions(open,[...(shipAdvice(next,open,{text:action.type==='free'?action.text:'',selected})?.options||[]),...marketChoices,...nv.value.choices],next.history.focus,quoteLead||marketChoices[0]?.id||castOffer(next)?.actionId||(selected?.broker?.quote?open.find(a=>a.broker?.sale)?.id:null)||mealLead||placeLead||open.find(a=>a.id==='go:story')?.id||objectiveLead(world,next,open)||narrateCtx.inquiryLead).map(a=>({id:a.id,label:textOf(a.label,lang)}));

    // A private note of prose that disagreed with what the engine committed, as the GM wrote it. What the gate already
    // cut is noted too; whatever else is marked here was shown.
    if (!restoring && !oocOnly) {
      const review = reviewNarration(cut?asWritten:nv.value.narration, narrationFacts({ before: state, after: next, ctx: narrateCtx,
        offered: [...offered, ...after], selected, here: npcsHere(next), clockBefore: clockOf(state), clockAfter: clockOf(next) }));
      if (review.length) record.review = review;
    }
    record.dice = dice.used;
    record.affordance = selected?.id || null;
    record.notes = notes;
    const response = {
      turn,
      language: lang,
      narration: withAside(nv.value.narration,aside,lang),
      ...(arrived?{arrival:arrived}:{}),
      ...(oocOnly&&nv.value.inventoryCorrection?{inventoryCorrection:nv.value.inventoryCorrection}:{}),
      ...(nv.value.interlude === 'privacy' && !restoring && !oocOnly && privacyInterlude(next.preferences, turn, lang) ? { interlude: privacyInterlude(next.preferences, turn, lang), aftermath: nv.value.aftermath } : {}),
      speaker: !oocOnly && nv.value.speaker ? { id: nv.value.speaker, name: next.npcs[nv.value.speaker]?.name || null, image:NPC_ART[next.npcs[nv.value.speaker]?.entry]||null } : null,
      ...(!oocOnly && Array.isArray(nv.value.speech) ? { speech: nv.value.speech.map(({index,npc}) => ({index,id:npc,name:next.npcs[npc]?.name||null})) } : {}),
      action: selected ? { id: selected.id, kind: selected.kind, label: selected.label, ...(selected.routinePlan||selected.checkoutSteps?{steps:(selected.routinePlan?.steps||selected.checkoutSteps).map(({id,kind,label,bits,minutes})=>({id,kind,label,bits,minutes}))}:{}) } : { id: null, kind: oocOnly ? 'ooc' : direction ? 'direction' : 'free' },
      check: check ? { skill: check.skill, attribute: check.attribute, dice: check.dice, die: check.die, modifier: check.modifier, attributeModifier:check.attributeModifier, proficiency:check.proficiency, dc: check.dc, total: check.total, success: check.success, natural: check.natural, mode: check.mode } : null,
      delta: summarizeDelta(state, next),
      choices,
      lore: lore.map(l => ({ ref: l.ref, title: l.title, kind: l.kind })),
      clock: clockOf(next),
      status: next.status,
      checkpoint: next.checkpoint || null,
      ...(restoring ? { restored: { turn: state.checkpoint.turn, reason: state.checkpoint.reason, placeId: state.checkpoint.placeId } } : {}),
    };
    return { state: next, response, record, checkpoint: takeCheckpoint ? next.checkpoint : null };
  }

  // What this turn really did, for the gate that reads the prose against it.
  // The small thing somebody gave the player in this reply, or the one held out before that they take now.
  function receiveMemento(before,next,{narration,speaker,said,bought,turn}){
    const lang=next.language,x=before.history.lastExchange,same=x&&x.placeId===next.location.placeId&&(x.siteId??null)===(next.location.siteId??null);
    const people=npcsHere(next).map(n=>({id:n.id,name:textOf(n.name,lang),trader:Boolean(n.shopKind)})),words=paperWords(narration);
    const found=bought||isRefusal(said)?null:readMemento({narration,last:same?x.reply:'',said,people,speaker,lang});
    const item=found&&keepMemento(next,found,{turn,day:clockOf(next).dayOfStory,lang,limits:LIMITS,giver:next.npcs[found.npc]?.name||null});
    if(words)writePaper(next,words,item);
    if(item&&found.npc)applyEffects(next,[{type:'npc_memory',npc:found.npc,text:('Gave the player: '+item.name.en+(item.details.description?' ('+item.details.description+')':'')).slice(0,150)+'.'}],turn,scenarioOf(next),[]);
    return item;
  }
  // Every town and port a ship can reach.
  const ISLANDS=(()=>{const seen=new Set(['goldwind']),q=['goldwind'];while(q.length)for(const r of world.routesFrom(q.shift()))if(!seen.has(r.to)){seen.add(r.to);q.push(r.to);}return [...seen].map(id=>({id,name:world.entry(id).title}));})();
  function claimFacts(before,next,{selected,talk,nv,said,moneyOpen,changed,sums,wishCast}){
    const both=v=>[...new Set([textOf(v,'en'),textOf(v,'es')].filter(Boolean))],at=next.location,place=world.place(at.placeId),site=world.siteOf(at.placeId,at.siteId),story=storyHere(next),keeper=publicKeeper(next);
    const later=nv.value.proposals.reduce((n,p)=>p.type==='time'&&Number.isInteger(p.minutes)?n+Math.max(0,Math.min(DRIFT_MINUTES,p.minutes)):n,0),end={...next,time:{...next.time,elapsedMinutes:next.time.elapsedMinutes+later}},a=clockOf(before),b=clockOf(end);
    return {language:next.language,talk,said,moneyOpen,sums,wishCast,changed:changed||before.purse.bits!==next.purse.bits||JSON.stringify([before.location,before.inventory,before.party,before.time])!==JSON.stringify([next.location,next.inventory,next.party,next.time]),
      here:[site?.name,place?.name,story?.name,keeper?.venueName,keeper?.name].filter(Boolean).flatMap(both),
      elsewhere:selected?.routinePlan?[]:[...(selected?.kind==='travel'?[]:(place?.sites||[]).filter(x=>x.id!==at.siteId).map(x=>({id:x.id,name:x.name,names:both(x.name)}))),
        // Another island is days away: on land you are not there, and a crossing ends where the ship went.
        ...ISLANDS.filter(x=>x.id!==at.placeId&&!(selected?.kind==='travel'&&x.id===before.location.placeId)).map(x=>({id:x.id,name:x.name,proper:true,names:both(x.name)}))],
      outdoors:!privateScene(next)&&!keeper&&!story,placesOpen:Boolean(selected?.routinePlan),
      hours:[a.time.hour,b.time.hour],minutes:end.time.elapsedMinutes-before.time.elapsedMinutes,dayChanged:a.dayOfStory!==b.dayOfStory,
      spent:Math.max(0,before.purse.bits-next.purse.bits),gained:Math.max(0,next.purse.bits-before.purse.bits),
      owned:[...before.inventory,...next.inventory].flatMap(i=>both(i.name))};
  }

  // The model's reply could not be used and nothing had been decided: the moment waits for the player. The turn
  // exists (journal, version, Retcon) but costs the character nothing, no time, coins, items, health, attempts or
  // standing, and leaves no trace in what the narrator reads next, so an unusable reply cannot feed another one.
  function heldTurn(state,held,{turn,lang,record,dice,direction}){
    const next=structuredClone(state),h=next.history,who=held.npc&&npcsHere(next).some(n=>n.id===held.npc)?held.npc:null;
    h.turns=turn;h.continuity=turn;
    h.held={turn,reason:held.reason,count:held.count,...(who?{npc:who}:{})};
    if(who)h.focus=who;
    // The player had already turned to somebody else: the previous conversation does not come back by itself.
    else if(held.turnedAway){h.focus=null;h.lastExchange=null;}
    validateState(next,world);
    const open=affordances(next).filter(a=>a.available);
    record.dice=dice.used;record.affordance=null;record.notes=[];record.held=held.reason;
    return {state:next,response:{turn,language:lang,narration:held.line,speaker:null,speech:[],action:{id:null,kind:direction?'direction':'held'},check:null,delta:summarizeDelta(state,next),
      choices:suggestedActions(open,[],h.focus,castOffer(next)?.actionId||objectiveLead(world,next,open)).map(a=>({id:a.id,label:textOf(a.label,lang)})),lore:[],clock:clockOf(next),status:next.status,checkpoint:next.checkpoint||null},record,checkpoint:null};
  }

  // Same journal/Retcon semantics as an explicit continuity repair. No in-world action,
  // time, AI, quest state, faction state or economic wage/reward effects.
  function repairInventory(state,correction,reason){
    if(state.status!=='active'||state.pendingCheck)throw new TurnError('inventory_unavailable','Inventory correction unavailable',409);
    const next=structuredClone(state),turn=state.history.turns+1,lang=state.language;
    next.history.turns=turn;
    const fixed=applyInventoryCorrection(next,correction,scenarioOf(next),LIMITS,turn);
    if(fixed.error)throw new TurnError(fixed.error,'Inventory correction refused',422);
    reconcilePurseCoins(state,next);
    const fact={en:fixed.fact.en+' Confirmed by the player; no story time passes.',es:fixed.fact.es+' Confirmado por el jugador; no pasa tiempo.'};
    next.history.outcomes=[...(next.history.outcomes||[]),{turn,placeId:next.location.placeId,siteId:next.location.siteId,text:{en:fact.en.slice(0,LIMITS.outcomeText),es:fact.es.slice(0,LIMITS.outcomeText)}}].slice(-LIMITS.outcomes);
    next.history.recent.push({turn,action:'inventory-correction',summary:fact[lang].slice(0,200)});
    if(next.history.recent.length>LIMITS.recentTurns){const old=next.history.recent.shift();if(old.action!=='ooc')next.history.summary=(next.history.summary+' ['+old.turn+'] '+old.summary).slice(-LIMITS.summary);}
    validateState(next,world);
    const choices=suggestedActions(affordances(next).filter(a=>a.available),[],next.history.focus).map(a=>({id:a.id,label:textOf(a.label,lang)}));
    return {state:next,response:{turn,language:lang,narration:fact[lang],speaker:null,speech:[],action:{id:'inventory-correction',kind:'inventory-correction',label:fixed.label},check:null,delta:summarizeDelta(state,next),choices,lore:[],clock:clockOf(next),status:next.status,checkpoint:next.checkpoint||null},record:{narrator:'alpha-inventory-correction',reason,rejected:[],calls:[],dice:[]},checkpoint:null};
  }

  // Temporary alpha repair: the player attests that a known local actor was already
  // accompanying them. No new invitations, relationship changes, travel, or payment.
  function roomRepairCandidates(state) {
    const r=privateInterior(state);
    if(state.status!=='active'||state.pendingCheck||!r?.inside||r.guestsAllowed===false||r.guestId||state.location.placeId!==r.placeId||state.location.siteId!==r.siteId)return [];
    return Object.values(state.npcs).filter(n=>eligibleRoomGuest(state,n)&&!(r===activeRoom(state)&&isYoung(state,n))&&!n.companionSeparated&&!(state.history.sceneApart||[]).includes(n.id)&&
      ((n.status==='present'&&n.placeId===r.placeId&&n.siteId===r.siteId)||
       (n.status==='companion'&&state.party.companions.includes(n.id))))
      .map(({id,name})=>({id,name}));
  }

  function companionRepairCandidates(state){
    const room=privateInterior(state);
    if(state.status!=='active'||state.pendingCheck||state.party.companions.length>=LIMITS.companions||room?.guestsAllowed===false)return [];
    return Object.values(state.npcs).filter(n=>{
      if(n.companionSeparated||n.status!=='present'||n.placeId!==state.location.placeId||(state.history.sceneApart||[]).includes(n.id)||state.party.companions.includes(n.id))return false;
      // A registered guest can already have agreed to travel in the fiction without
      // the party effect being committed. The player's explicit alpha repair attests
      // to that past agreement, not a new invitation. Do not evict another guest,
      // reveal an absent NPC, reset trust, or turn an ordinary room visit into a join.
      if(room?.guestId)return n.id===room.guestId&&eligibleRoomGuest(state,n)&&n.siteId===room.siteId;
      // Preserve the existing missing-person repair for met personal contacts.
      return mayJoin(state,n);
    }).map(({id,name})=>({id,name}));
  }
  function repairRoomGuest(state,npcId,repairKind=null) {
    // Older clients only requested presence in an occupied room. A separate explicit
    // party action is required to register a guest who is already physically there.
    const joining=repairKind!=='presence'&&(!privateInterior(state)?.guestId||repairKind==='party')&&companionRepairCandidates(state).some(n=>n.id===npcId);
    if(!joining&&(repairKind==='party'||!roomRepairCandidates(state).some(n=>n.id===npcId)))throw new TurnError('continuity_unavailable','No eligible companion or room guest',409);
    const next=structuredClone(state), n=next.npcs[npcId],r=privateInterior(next),turn=next.history.turns+1,lang=next.language;
    if(joining){
      n.status='companion';next.party.companions.push(npcId);
      placeNpc(next,npcId,next.location.placeId,next.location.siteId);
    }
    if(privateScene(next)){r.guestId=npcId;r.invitedId=null;if(n.placeId!==r.placeId||n.siteId!==r.siteId)placeNpc(next,npcId,r.placeId,r.siteId);}
    next.history.focus=npcId;
    next.history.lastExchange=null;
    const label=joining?{en:'Fix companion continuity: '+n.name.en,es:'Corrige la continuidad del acompañante: '+n.name.es}:{en:'Fix room continuity: '+n.name.en,es:'Corrige la continuidad del cuarto: '+n.name.es};
    const fact=joining?{en:'Continuity corrected: '+n.name.en+' was already accompanying you and remains in your party. No time passes and no payment is made.',es:'Continuidad corregida: '+n.name.es+' ya te acompañaba y permanece en tu grupo. No pasa tiempo ni se realiza ningún pago.'}:{en:'Continuity corrected: '+n.name.en+' was already accompanying you and is here in your private location. The earlier absence was an error. No time passes and no payment is made.',
      es:'Continuidad corregida: '+n.name.es+' ya te acompañaba y está aquí en tu lugar privado. La ausencia anterior fue un error. No pasa tiempo ni se realiza ningún pago.'};
    next.history.turns=turn;
    next.history.outcomes=[...(next.history.outcomes||[]),{turn,placeId:next.location.placeId,siteId:next.location.siteId,text:fact}].slice(-LIMITS.outcomes);
    next.history.recent.push({turn,action:'continuity',summary:fact[lang].slice(0,200)});
    if(next.history.recent.length>LIMITS.recentTurns){
      const old=next.history.recent.shift();
      if(old.action!=='ooc')next.history.summary=(next.history.summary+(next.history.summary?' ':'')+'['+old.turn+'] '+old.summary).slice(-LIMITS.summary);
    }
    validateState(next,world);
    const choices=suggestedActions(affordances(next).filter(a=>a.available),[],npcId).map(a=>({id:a.id,label:textOf(a.label,lang)}));
    return {state:next,response:{turn,language:lang,narration:fact[lang],speaker:null,speech:[],action:{id:'continuity:'+(joining?'companion:':'room-guest:')+npcId,kind:'continuity',label},check:null,delta:summarizeDelta(state,next),choices,lore:[],clock:clockOf(next),status:next.status,checkpoint:next.checkpoint||null},record:{narrator:'alpha-continuity-repair',rejected:[],calls:[],dice:[]},checkpoint:null};
  }

  // What the player's screen may show: no unmet strangers, the clock worked out, the suggested choices and the
  // full list of actions (markets, passages) the engine accepts right now.
  function playerView(state,catalog=[]) {
    state=syncLiving(world,structuredClone(state),clockOf(state));
    expireRoom(state);
    settleTruth(state,npcsHere);
    const lang = state.language;
    const offered = affordances(state,catalog);
    const {pendingCheck,...publicState}=state;
    return {
      ...publicState,
      banking:bankView(world,state),
      properties:holdingsView(world,state),
      credit:(state.tabs||[]).map(t=>({name:t.name,bits:t.bits,house:state.npcs[t.npc]?.venueName||null,place:world.siteOf(t.placeId,state.npcs[t.npc]?.siteId)?.name||world.siteOf(t.placeId,state.npcs[t.npc]?.siteId)?.label||world.entry(t.placeId)?.title||null})),
      accounts:{wages:(state.accounts?.wages||[]).map(x=>({...x,daysLeft:daysLeft(state,x),untilDay:x.until==null?null:clockOf(state).dayOfStory+daysLeft(state,x)})),log:state.accounts?.log||[],debts:(state.debts||[]).map(d=>({name:d.name,bits:d.bits,daysLeft:d.dueAt==null?null:Math.ceil((d.dueAt-state.time.elapsedMinutes)/1440)}))},
      downtime:downtimeView(world,state,daysPeople(state)),
      wornOutfit:state.inventory.find(i=>itemKey(i)===outfitState(state).worn)?.name||null,
      questGivers:Object.fromEntries(Object.values(state.quests).flatMap(q=>{const giver=state.npcs[scenarioOf(state)?.quests?.[q.id]?.giver];return giver?.met?[[q.id,{id:giver.id,name:giver.name}]]:[]})),
      pendingCheck:pendingCheck?{skill:pendingCheck.check.skill,dc:pendingCheck.check.dc,mode:pendingCheck.check.mode,...skillBonus(state.character,pendingCheck.check.skill,practiceBonus(state,pendingCheck.check.skill)),modifier:pendingCheck.modifier,probability:checkProbability(pendingCheck.modifier,pendingCheck.check.dc,pendingCheck.check.mode,Boolean(state.character.advanced))}:null,
      preferences: normalizeNarrative(state.preferences),
      circling:((replies)=>replies.length>1&&circlesBack(replies.at(-1),replies.slice(0,-1)))(sceneReplies(state,sceneKey(state))),
      pack:packView(state,offered),
      inventoryEditable:state.inventory.filter(i=>editableItem(i,scenarioOf(state))).map(i=>i.id),
      worldOpportunities: directorView(state,offered),
      socialRelationships:{bonds:Object.fromEntries(Object.values(state.npcs).filter(n=>n.met).map(n=>[n.id,{mood:bondMood(n),...(state.socialContinuity?.bonds?.[n.id]||{}),next:(n.relationship?.trust||0)<0?null:nextGrowth(n,state.socialContinuity?.bonds?.[n.id]||{},closenessOf(state)(n))}])),ties:(state.socialContinuity?.ties||[]).filter(t=>state.npcs[t.a]?.met&&state.npcs[t.b]?.met).map(t=>({...t,mood:tieMood(t)}))},
      localScene: roomScene(state),
      lodging: roomView(state),
      services: activeServices(state).map(s=>({...s,label:HIRE_NAMES[s.kind],person:s.npc?state.npcs[s.npc]?.name:null,until:clockAt(state.time.epoch,s.expiresAt),daysLeft:Math.ceil((s.expiresAt-state.time.elapsedMinutes)/DAY)})),
      deal: openDeal(state)?{terms:{en:termsText(openDeal(state),checkoutMoney,state.npcs,'en'),es:termsText(openDeal(state),checkoutMoney,state.npcs,'es')},total:dealTotal(openDeal(state))}:null,
      roomRepairCandidates:roomRepairCandidates(state),
      companionRepairCandidates:companionRepairCandidates(state),
      companionPresence:partyPresence(state),
      personalPlaces:(state.personalPlaces||[]).map(p=>({...p,placeName:world.entry(p.placeId)?.title,siteName:world.siteOf(p.placeId,p.siteId)?.name||world.siteOf(p.placeId,p.siteId)?.label||null})),
      activePersonalPlace:activePersonalPlace(state)?.id||null,
      personalPlaceSites:placeSites(world,state.location.placeId),
      personalConnections:(state.personalContacts||[]).map(c=>({...c,placeName:world.entry(c.placeId)?.title,siteName:c.stage==='unsearched'||!c.siteId?null:(world.siteOf(c.placeId,c.siteId)?.name||world.siteOf(c.placeId,c.siteId)?.label)})),
      fight:inFight(state)?{name:state.combat.name,left:state.combat.left,max:state.combat.max,lethal:state.combat.lethal}:null,
      law:lawView(state,clockOf(state).dayOfStory)&&{...lawView(state,clockOf(state).dayOfStory),places:lawView(state,clockOf(state).dayOfStory).places.map(p=>({...p,name:world.entry(p.id)?.title,here:p.id===state.location.placeId}))},
      conversationFocus: npcsHere(state).filter(n => n.met || n.status === 'companion').find(n => n.id === state.history.focus)?.id || null,
      localPeople:npcsHere(state).filter(n=>!n.saveLocal||(n.met&&(hasLocalRoutine(state,n)||n.id.startsWith('local:scene:')||n.id===KRYSTA_BROKER_ID||personalCompanion(state,n)))).map(n=>({id:n.id,name:n.name,role:n.role,image:NPC_ART[n.entry]||null,entry:n.entry,met:n.met})),
      ties: tiesView(state),
      npcs: Object.fromEntries(Object.entries(state.npcs).filter(([, n]) => n.met).map(([id,n])=>[id,{...n,...(n.saveLocal&&!(state.personalContacts||[]).some(c=>c.id===id)?{canNote:true,playerNotes:noteOf(state,id)}:{}),bond:bondOf(state,n)||undefined,image:NPC_ART[n.entry]||null}])),
      clock: clockOf(state),
      place: { id: state.location.placeId, name: world.entry(state.location.placeId).title, region: world.regionOf(state.location.placeId), interior:interiorName(state), site: state.location.siteId ? world.siteOf(state.location.placeId, state.location.siteId) : null },
      choices: suggestedActions(offered.filter(a => a.available),[],state.history.focus,offered.find(a=>a.available&&a.id==='buy:confirm:'+state.history.turns)?.id||castOffer(state)?.actionId||objectiveLead(world,state,offered)||(!(state.objectives||[]).length&&activeKrystaInquiry(state.history)?krystaLead(world,state)?.route:null)).map(a => ({ id: a.id, label: textOf(a.label, lang) })),
      actions: offered.map(a => ({ id: a.id, kind: a.kind, label: a.label, available: a.available, reason: a.reason, ...(a.kind==='give'?{npc:a.npc}:{}), ...(a.venue?{venue:a.venue}:{}), ...(a.price != null ? { price: a.price } : {}), ...(a.wage != null ? { wage: a.wage, maxWage: a.maxWage ?? a.wage, minutes: a.minutes } : {}), ...(a.days ? { days: a.days } : {}), ...(a.check ? { check: previewCheck(state,a.check) } : {}) })),
    };
  }

  // Brings an older save up to date with its own confirmed journal (see continuity.mjs). Returns the same
  // object when nothing is behind, so callers can tell whether anything changed.
  const inCharacterTurn = t => ({...t,text:splitPlayerInput(t.text||'').inCharacter});
  const continuityBehind = state => state.status==='active'&&!state.pendingCheck&&state.history.turns>0&&(state.history.continuity??0)<state.history.turns;
  function reconcile(state,turns){
    if(!continuityBehind(state))return state;
    const next=structuredClone(state);
    reconcileHistory(next,turns.map(inCharacterTurn),{world,npcLimit:LIMITS.npcs,companionLimit:LIMITS.companions,judge:notAnAct});
    return validateState(next,world);
  }

  const agreementScenes = rows => sceneRanges(rows.map(inCharacterTurn),{judge:notAnAct});

  return { world, dayOf: state => clockOf(state).dayOfStory, startable, reconcile, continuityBehind, agreementScenes, createState, affordances, isLocalAppraisal, isLocalBroker, isMealReview, isLocalClock, isLocalBanking, isLocalDowntime, isLocalMarket, isLocalDeal, playTurn, playerView, repairRoomGuest, repairInventory, contextFor, scenarioOf, truthConflicts: s => conflicts(s, npcsHere), whoIsHere: s => npcsHere(s).map(n => n.id) };
}





