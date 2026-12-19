// Bounded, backward-compatible conversation metadata. It is advisory, never an engine effect.
export const NPC_MEMORY_KINDS = Object.freeze(['personal','plan']);
export const memoryKey = text => String(text||'').trim().toLowerCase().replace(/\s+/gu,' ');
const anchored = m => NPC_MEMORY_KINDS.includes(m.kind);

// Learned facts, not arbitrary instructions. The caller must already have validated the NPC,
// source, size and turn. Keep at most eight durable anchors (and at least 12 rotating slots
// when full at the current 20-entry cap). An explicit duplicate can acquire an anchor tag.
export function rememberNpcFact(memories, fact, limit=20) {
  const kind=NPC_MEMORY_KINDS.includes(fact.kind)?fact.kind:undefined;
  const key=memoryKey(fact.text);
  if(!key)return false;
  const existing=memories.find(m=>memoryKey(m.text)===key);
  if(existing){
    if(!anchored(existing)&&kind)existing.kind=kind;
    else return false;
  } else memories.push({turn:fact.turn,text:fact.text,...(kind?{kind}:{})});
  const maxAnchors=Math.min(8,Math.max(0,limit-2));
  while(memories.filter(anchored).length>maxAnchors){
    const old=memories.find(m=>anchored(m)&&m!==existing);
    if(!old)break;
    delete old.kind;
  }
  while(memories.length>limit){
    const i=memories.findIndex(m=>!anchored(m));
    memories.splice(i>=0?i:0,1);
  }
  return true;
}

// The literal ending, not punctuation inside a question quoted earlier in prose.
export const responseEndsQuestion = narration => /[?？][\s"'”’»)*_\]]*$/u.test(String(narration||'').trim());

// Track only consecutive committed dialogue turns with the same present NPC. Private OOC
// notes don't participate, while movement, a new speaker, quest progress and director beats
// reset the sequence. Legacy entries have no marker and cleanly stop the count.
export function dialogueMomentum(recent,npcId) {
  if(!npcId)return null;
  let turns=0,questionRun=0,stillQuestions=true;
  for(const t of [...(recent||[])].reverse()){
    if(t.action==='ooc')continue;
    if(t.dialogue?.npc!==npcId)break;
    turns++;
    if(stillQuestions&&t.dialogue.question)questionRun++;
    else stillQuestions=false;
  }
  return turns?{turns,questionRun}:null;
}
