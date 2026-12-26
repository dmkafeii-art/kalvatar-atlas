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
