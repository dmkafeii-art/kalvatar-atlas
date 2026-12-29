// One reading of what is true in a save, and the rules that keep it one.
//
// Who is where used to be spread over a dozen fields (status, offDuty, sceneApart, party, location, rooms, shops, story
// places, focus, last exchanges), each written by its own feature. Nothing stopped two of them from disagreeing, and
// the GM was then told both. This file owns the agreement between them:
//
//   conflicts(world, state)    every disagreement, by name. Pure. Tests and the soak use it.
//   settleTruth(world, state)  resolves them by one fixed order of authority. Runs once at the end of every turn and
//                              when an old save is read, so no migration is needed and no feature has to remember to.
//
// Authority, strongest first: the clock and the coins (never touched here), the place, the one interior, who travels in
// the party, who is away and until when, and only then the conversation (focus, last exchange), which is always the one
// to give way.
import { invalidParsedNpcName } from './npc-names.mjs';
const VENUES = { publicInn: 'inn', clothingShop: 'clothing', armory: 'arms' };
const same = (a, b) => Boolean(a && b) && a.placeId === b.placeId && (a.siteId ?? null) === (b.siteId ?? null);
export const roomNow = s => s.lodging && s.time.elapsedMinutes < s.lodging.expiresAt ? s.lodging : null;
const homesIn = s => (s.personalPlaces || []).filter(p => p.inside);
const keeperOf = (s, key) => { const n = s.npcs[s.history[key]]; return n?.shopKind === VENUES[key] && n.status === 'present' && same(n, s.location) ? n : null; };

// The interior the player is in, if any: one, never two.
export function interiorOf(s) {
  const home = homesIn(s)[0]; if (home) return { kind: 'home', id: home.id, ref: home };
  if (roomNow(s)?.inside) return { kind: 'room', id: s.lodging.innId || 'room', ref: s.lodging };
  for (const key of Object.keys(VENUES)) if (keeperOf(s, key)) return { kind: 'venue', id: s.history[key], key };
  if (s.history.storyPlace && same(s.history.storyPlace, s.location)) return { kind: 'story', id: s.history.storyPlace.name?.en || 'story', ref: s.history.storyPlace };
  return null;
}

// Each rule finds a disagreement and knows how it is resolved. Order matters: later rules read what earlier ones settled.
const RULES = [
  // ---- Place: one interior, and it is here.
  ['two private interiors', s => homesIn(s).length + (roomNow(s)?.inside ? 1 : 0) > 1, s => { const keep = homesIn(s).find(p => same(p, s.location)) || homesIn(s)[0]; for (const p of homesIn(s)) if (p !== keep) shut(p); if (s.lodging) shut(s.lodging); }],
  ['inside a home that is elsewhere', s => homesIn(s).some(p => !same(p, s.location)), s => homesIn(s).filter(p => !same(p, s.location)).forEach(shut)],
  ['inside a room that is elsewhere', s => Boolean(s.lodging?.inside) && !same(s.lodging, s.location), s => shut(s.lodging)],
  ['inside a room no longer paid', s => Boolean(s.lodging?.inside) && !roomNow(s), s => shut(s.lodging)],
  ['at a counter and in private at once', s => privateNow(s) && Object.keys(VENUES).some(k => s.history[k] != null && k !== 'publicInn'), s => { delete s.history.clothingShop; delete s.history.armory; }],
  ['at two counters', s => Object.keys(VENUES).filter(k => keeperOf(s, k)).length > 1, s => { const last = Object.keys(VENUES).filter(k => keeperOf(s, k)).sort((a, b) => (s.npcs[s.history[b]].seenTurn || 0) - (s.npcs[s.history[a]].seenTurn || 0))[0]; for (const k of Object.keys(VENUES)) if (k !== last) delete s.history[k]; }],
  ['at a counter that is elsewhere', s => Object.keys(VENUES).some(k => s.history[k] != null && !same(s.npcs[s.history[k]], s.location)), s => { for (const k of Object.keys(VENUES)) if (s.history[k] != null && !same(s.npcs[s.history[k]], s.location)) delete s.history[k]; }],
  ['in a story place that is elsewhere', s => Boolean(s.history.storyPlace) && !same(s.history.storyPlace, s.location), s => { delete s.history.storyPlace; }],
  // Lexical accidents are not people. Preserve the actor record (including its ID
  // and history) but quarantine unestablished ghosts from live cast and social UI.
  ['an improvised person named by a stray word',s=>ghosts(s).length>0,s=>{
    const ids=new Set(ghosts(s).map(n=>n.id));
    for(const id of ids){const n=s.npcs[id];n.met=false;n.status='gone';delete n.offDuty;}
    if(s.socialContinuity){for(const id of ids)delete s.socialContinuity.bonds[id];s.socialContinuity.ties=s.socialContinuity.ties.filter(t=>!ids.has(t.a)&&!ids.has(t.b));}
    if(ids.has(s.history.focus)){s.history.focus=null;s.history.lastExchange=null;}
  }],
  // ---- People: the party, and who is away from it.
  ['in the party without travelling along', s => s.party.companions.some(id => s.npcs[id]?.status !== 'companion'), s => { s.party.companions = s.party.companions.filter(id => s.npcs[id]?.status === 'companion'); }],
  ['travels along without being in the party', s => stray(s).length > 0, s => { for (const n of stray(s)) n.status = 'present'; }],
  ['away without being in the party', s => people(s).some(n => n.offDuty && n.status !== 'companion'), s => { for (const n of people(s)) if (n.offDuty && n.status !== 'companion') delete n.offDuty; }],
  // A companion who is away is away by `offDuty` alone; "set apart" is for people who do not travel along.
  ['a companion set apart and present at once', s => apart(s).some(id => s.npcs[id].status === 'companion'), s => { for (const id of apart(s)) { const n = s.npcs[id]; if (n.status === 'companion' && !n.offDuty) n.offDuty = { until: Math.min(s.time.elapsedMinutes + 720, 1e9), placeId: s.location.placeId, stays: true }; } keepApart(s, id => s.npcs[id].status !== 'companion'); }],
  ['a companion here but placed elsewhere', s => withMe(s).some(n => !same(n, s.location)), s => { for (const n of withMe(s)) { n.placeId = s.location.placeId; n.siteId = s.location.siteId ?? null; const c = (s.personalContacts || []).find(x => x.id === n.id); if (c) { c.placeId = n.placeId; c.siteId = n.siteId; } } }],
  ['sharing a room with somebody who is away', s => rooms(s).some(p => p.guestId && gone(s, p.guestId)||p.secondGuestId && gone(s, p.secondGuestId)), s => { for (const p of rooms(s)) { if(p.secondGuestId && gone(s,p.secondGuestId))delete p.secondGuestId; if(p.guestId && gone(s,p.guestId)){p.guestId=p.secondGuestId||null;delete p.secondGuestId;} } }],
  // ---- The conversation gives way to all of the above.
  ['talking to somebody who is not here', (s, h) => s.history.focus != null && !h.has(s.history.focus), s => { s.history.focus = null; }],
  ['a last exchange from another place', s => Boolean(s.history.lastExchange) && !same(s.history.lastExchange, s.location), s => { s.history.lastExchange = null; }],
  ['a private moment with somebody who is not here', (s, h) => Boolean(s.history.intimate) && ((s.history.intimate.participants||[s.history.intimate.npc]).some(id=>!h.has(id))||h.size!==(s.history.intimate.participants||[s.history.intimate.npc]).length), s => { delete s.history.intimate; }],
  ['a private moment outside a private place', s => Boolean(s.history.intimate) && !privateNow(s), s => { delete s.history.intimate; }],
  ['a deal with somebody who is not here', (s, h) => Boolean(s.history.deal?.npc) && (!same(s.history.deal, s.location) || gone(s, s.history.deal.npc)), s => { delete s.history.deal; }],
];
const people = s => Object.values(s.npcs), rooms = s => [s.lodging, ...(s.personalPlaces || [])].filter(Boolean), apart = s => s.history.sceneApart || [];
// A real unnamed stranger (e.g. the man who approached the party), a relative,
// or someone with explicit commitments is not an accidental record.
const ghosts=s=>people(s).filter(n=>n.met&&n.saveLocal&&!n.entry&&n.id.startsWith('local:scene:')&&!n.unnamed
  &&invalidParsedNpcName(n.name.en)&&invalidParsedNpcName(n.name.es)
  &&['Someone you met','Someone you know','Local resident'].includes(n.role?.en)
  &&!n.service&&!n.shopKind&&!n.bond&&!n.belongings?.length&&!s.npcNotes?.[n.id]&&!s.party.companions.includes(n.id)
  &&!(s.personalContacts||[]).some(c=>c.id===n.id)&&!(s.debts||[]).some(d=>d.npc===n.id)
  &&!(s.secretTies||[]).some(t=>t.a===n.id||t.b===n.id)
  &&!rooms(s).some(p=>[p.guestId,p.secondGuestId,p.invitedId,p.hostId].includes(n.id))
  &&![s.history.storyPlace?.host,s.history.storyPlace?.npc,...(s.history.storyPlace?.folk||[]),s.combat?.npc].includes(n.id)
  &&!n.memory?.some(m=>/^Who they are in the story:|^Lives with |^From the player’s own history:|^Agreed to /u.test(m.text)));
const privateNow = s => homesIn(s).length > 0 || Boolean(roomNow(s)?.inside);
const withMe = s => s.party.companions.map(id => s.npcs[id]).filter(n => n && !n.offDuty);
const stray = s => people(s).filter(n => n.status === 'companion' && !s.party.companions.includes(n.id));
const gone = (s, id) => { const n = s.npcs[id]; return !n || n.status === 'gone' || Boolean(n.offDuty); };
function shut(p) { p.inside = false; if ('guestId' in p) p.guestId = null; delete p.secondGuestId; if ('invitedId' in p) p.invitedId = null; }
function keepApart(s, keep) { const left = apart(s).filter(keep); if (left.length) s.history.sceneApart = left; else delete s.history.sceneApart; }

// `here(state)` is the engine's own answer to "who is in the scene": there is only one.
export const conflicts = (state, here) => RULES.filter(([, broken]) => broken(state, new Set(here(state).map(n => n.id)))).map(([name]) => name);
export function settleTruth(state, here) {
  const fixed = [];
  // Twice at most: a repair in one rule can only uncover something in a later one, or, rarely, in the first pass.
  for (let pass = 0; pass < 2; pass++) for (const [name, broken, mend] of RULES) if (broken(state, new Set(here(state).map(n => n.id)))) { mend(state); fixed.push(name); }
  return fixed;
}
