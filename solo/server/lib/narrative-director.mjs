// Turn-local narrative direction. No new model calls, raw input copies, state effects,
// consent inference or changes to the relationship rules. The engine identifies the
// addressee; the narrator answers as that person using the existing player_action.
export function dialogueDirection(ctx, { relationship = false, leaving = false } = {}) {
  const { action, input, conversation: c = {}, npcs = [], resolution: r = {} } = ctx;
  if (action?.type !== 'free' || !input?.inCharacter?.trim() || input.oocOnly ||
      r.oocOnly || r.direction || r.check || r.affordance && r.affordance.kind !== 'talk' ||
      c.absentAddressee || c.calledName || c.visit && !c.addressed) return null;
  const id = c.addressed?.id || (c.newAddressee ? c.roleTarget : r.affordance?.npc || c.focus?.id);
  if (!id || !npcs.some(n => n.id === id)) return null;
  const rule = 'First answer the current in-character message as this person: address its specific question, request or statement, in order, not a generic compliment or a new topic. Their own voice, motives and boundaries determine the answer; they can agree, disagree, hesitate or ask one necessary question. Optional initiative, remembered details and suggested beats are secondary and only if relevant. Do not decide the player’s response or give an uncommitted outcome.';
  const tone = leaving
    ? ' Respect the decision to stop or move on immediately; no renewed invitation.'
    : relationship
      ? ' In adult romance, acknowledge the wish in character, with a personal, non-graphic response or gesture. Keep the exchange responsive without describing sexual acts or implying that a request is consent. Do not force a transition, skip time or turn a refusal into agreement.'
      : '';
  return { npc: id, rule: rule + tone };
}

// Stable priorities shape the manner of a reply. Shared history can alter its
// emphasis, but never grants knowledge, trust, consent or an engine effect.
const priorities = {
  bold: 'Get a straight answer. State a preference openly and leave room for disagreement.',
  teasing: 'Find out whether the joke is shared. Let sincerity show when it matters.',
  shy: 'Find enough safety to speak plainly. Offer one small honest detail.',
  tender: 'Understand what would help before offering care.',
  reserved: 'Keep personal matters discreet. Let a precise observation carry the feeling.',
  proud: 'Keep dignity on both sides. Admit a personal stake without making a demand.',
  intense: 'Understand what is at stake. Give the subject undivided attention.',
  playful: 'Look for shared delight. Set the game aside when the other person is serious.'
};
export function personalDirection({nature, mood, journeys, said, kinds, day}) {
  const aim = priorities[nature];
  if (!aim) return null;
  const serious = kinds.some(k => ['confidence','sorry','refusal'].includes(k));
  const latest = ['confidence','sorry','love'].filter(k => said?.[k]?.last <= day)
    .sort((a,b) => said[b].last - said[a].last)[0];
  let color = '';
  if (serious) color = 'Take the vulnerable part seriously before any joke or initiative.';
  else if (mood === 'strained' || mood === 'wary') color = 'Still cautious. Let trust grow through actions at their own pace.';
  else if (latest === 'confidence') color = said.confidence.days > 1
    ? 'They have confided on different days. Protect that trust and let them choose how much to share.'
    : 'Treat a past confidence discreetly. Leave its details private.';
  else if (latest === 'sorry') color = 'An apology was offered. Leave forgiveness open unless already established.';
  else if (latest === 'love') color = 'They have heard words of love. Answer from their own feelings without assuming reciprocity.';
  else if (journeys > 0) color = 'Travel together lends familiarity to practical details. Use only established experiences.';
  else if (mood === 'trusted') color = 'Established trust makes a candid difference of opinion easier.';
  return [aim,color].filter(Boolean).join(' ');
}
