// Delivery only. The engine has already selected a present speaker. Never
// identify somebody by display name or extract instructions from notes.
const voices = new Map([
  ['local:nell','Brisk, everyday verbs. Get to the practical snag first. Curiosity comes out in a sharp detail.'],
  ['local:oswin','Measured clauses. Qualify an estimate precisely, then let a dry understatement land.'],
  ['dante','Easy conversational confidence. Turn a word they used into a playful challenge when welcome.'],
  ['emma-lindholm','Bright, inclusive phrasing. Notice a small success and make the next practical step sound possible.'],
  ['albion-tempest','Formal courtesy in few words. Choose one exact verb. Understate even a grave warning.'],
  ['avalan-grant','Expansive welcome, a rising flourish and a quick landing. Make room for the listener.'],
  ['captain-bramgard','Rough, hearty bursts of sailor speech. Keep the meaning clear without phonetic slurring.'],
  ['titania-and-the-iron-swan','Regal, unhurried phrasing. Give an ordinary detail the weight of a grand occasion.'],
  ['hyacinth-alastor','Elegant, selective words. A dry observation can turn on one carefully chosen adjective.'],
  ['hellion-veyr','Complete, literal sentences. Give small obligations full solemnity. Leave the humor unexplained.'],
  ['evelyne-vaelmont','Precise professional courtesy. Separate observation from inference in a measured cadence.'],
  ['johann-faust','Gallant phrasing with a roguish turn. When duty calls, make the decision crisp.'],
  ['radan-sunmere','Relaxed, short clauses. Let an idea take shape aloud and leave room for uncertainty.'],
  ['horace-goldspire','Elaborate courtesies and ample clauses, suddenly exact on a point of business.']
]);
const delivery = {
  bold:'Lead with a clear verb and a definite preference.',
  teasing:'Use a quick reversal, then give a candid answer.',
  shy:'Allow a brief self-correction before a clear, honest finish.',
  tender:'Use soft, concrete language and let the listener set the pace.',
  reserved:'Use spare, precise wording. Let one detail carry the feeling.',
  proud:'Measured, polished phrasing. Concede a point in few words.',
  intense:'Use concentrated, direct phrasing with little ornament.',
  playful:'Use a light, quick rhythm and an unexpected everyday comparison.'
};
const prose = {
  classic:'Keep the surrounding action clear and economical.',
  cinematic:'Frame one visible action if needed.',
  witty:'Keep narrator wit outside the speaker’s lines.',
  grim:'Let the setting carry the weight.',
  poetic:'Keep imagery in the narration.'
};
const serious = {
  'local:nell':'Answer frankly in everyday words. Pick one practical detail that matters to the speaker.',
  'local:oswin':'Speak carefully. Find the exact words for the worry and leave the joke out.',
  'emma-lindholm':'Keep the warmth. Offer a specific reassurance without promising an outcome.',
  'albion-tempest':'Acknowledge the difficult part in one quiet, courteous sentence.',
  'dante':'Drop the banter. Keep the easy cadence and say the difficult thing plainly.'
};
export function voiceDirection(ctx,id,nature,kinds=[]) {
  const speaker=ctx.npcs?.find(n=>n.id===id);
  if(!speaker)return null;
  const identity=speaker.identity||{};
  const key=identity.atlasRef||identity.entry||id;
  const sensitive=kinds.some(k=>['confidence','sorry','love','refusal'].includes(k));
  const cue=sensitive
    ? Object.hasOwn(serious,key)?serious[key]:'Keep their usual register. Answer sincerely without teasing or a punchline.'
    :voices.get(key)||delivery[nature];
  if(!cue)return null;
  const framing=sensitive?'':prose[ctx.preferences?.narrator]||'';
  return [cue,framing,'Follow their portrayal. Vary openings. Avoid stock gestures and catchphrases.'].filter(Boolean).join(' ');
}
