// The journal is an append-only archive of committed facts, not a second mutable world state.
// Never synthesise a missing memory from prose. NPC identity is the persistent save-local ID.
export const foldMemory = value => String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
const shown = (v, lang) => typeof v === 'string' ? v : v?.[lang] || v?.en || v?.es || '';
const quotes = text => [...String(text || '').matchAll(/"[^"\r\n]+"|“[^”\r\n]+”|«[^»\r\n]+»/gu)].map(m => m[0]);

// Use only the quotes actually attributed to this NPC. Old single-speaker turns may
// have no quote map; a single unambiguous quote is safe, an entire multi-person scene is not.
export function attributedReply(q, npc) {
  const all = quotes(q.narration);
  if (Array.isArray(q.speech) && q.speech.length) {
    const own = q.speech.filter(s => s.id === npc && Number.isInteger(s.index) && all[s.index]).map(s => all[s.index]);
    return [...new Set(own)].join(' ');
  }
  if (q.speaker?.id !== npc) return '';
  if (all.length === 1) return all[0];
  // Legacy unquoted prose is GM context only; never treat it as the NPC's own words.
  return '';
}

// Archive only newly committed memories, not guesses from the transcript or historical
// reconciliation. Non-story, mixed private notes and restore turns never teach NPCs here.
export function archiveMemory(before, after, q, hasOoc) {
  if (hasOoc || q.restored || q.interlude || after.history.held?.turn === q.turn
      || ['ooc','direction','held','continuity','inventory-correction'].includes(q.action?.kind)) return [];
  const rows = [];
  for (const [npc, person] of Object.entries(after.npcs || {})) {
    if (!person.met) continue;
    const old = new Set((before.npcs?.[npc]?.memory || []).map(m => foldMemory(m.text)));
    for (const m of person.memory || []) {
      const search = foldMemory(m.text);
      if (m.turn !== q.turn || !search || old.has(search)) continue;
      old.add(search);
      rows.push({ npc, name:person.name, text: m.text, search });
    }
  }
  return rows.slice(0, 40);
}

export function archivedOutcome(after, q, start, end) {
  if (after.history.held?.turn === q.turn || ['ooc','direction','held'].includes(q.action?.kind)) return null;
  const f = after.history.outcomes?.findLast(x => x.turn === q.turn);
  const moved=start&&end&&JSON.stringify(start)!==JSON.stringify(end);
  const ties=(q.delta?.relationships||[]).filter(r=>after.npcs?.[r.npc]?.met);
  if(!f&&!moved&&!ties.length)return null;
  const text=Object.fromEntries(['en','es'].map(lang=>{
    const place=moved?[end.place,end.site,end.interior].map(x=>shown(x,lang)).filter(Boolean).join(' / '):'';
    const dimensions=lang==='es'?{trust:'confianza',respect:'respeto',affection:'afecto'}:{trust:'trust',respect:'respect',affection:'affection'};
    const relations=ties.flatMap(r=>Object.entries(dimensions).filter(([key])=>Number.isInteger(r[key])&&r[key]!==0).map(([key,label])=>shown(after.npcs[r.npc].name,lang)+' · '+label+' '+(r[key]>0?'+':'')+r[key]));
    return [lang,[shown(f?.text,lang),place?(lang==='es'?'Destino registrado: ':'Recorded destination: ')+place:'',...relations].filter(Boolean).join('; ').slice(0,660)];
  }));
  return {turn:q.turn,placeId:f?.placeId||after.location?.placeId,siteId:f?.siteId??after.location?.siteId??null,text,search:foldMemory(text.en+' '+text.es)};

}

// Older journals have the authoritative response delta even though no separate archive
// was written. Only project fields that were actually committed; never infer a payee,
// a promise, or a relationship from the prose.
export function legacyOutcome(row) {
  const q=row.turn,d=q?.delta,j=row.journal;
  if(!q||!d||q.restored||['ooc','direction','held'].includes(q.action?.kind))return null;
  const moved=j?.start&&j?.end&&JSON.stringify(j.start)!==JSON.stringify(j.end);
  if(!q.check&&!d.bits&&!d.bank&&!d.items?.length&&!d.quests?.length&&!d.location&&!moved&&!d.met?.length&&d.party==null)return null;
  const sign=n=>n>0?'+'+n:String(n);
  const text=Object.fromEntries(['en','es'].map(lang=>{
    const es=lang==='es',parts=[],label=shown(q.action?.label,lang);
    if(label)parts.push(label);
    if(q.check)parts.push((es?'Prueba: ':'Check: ')+q.check.skill+' · '+(q.check.success?(es?'éxito':'success'):(es?'fallo':'failure')));
    if(d.bits)parts.push((es?'Cambio real de bolsa: ':'Actual purse change: ')+sign(d.bits)+' Bits');
    if(d.bank)parts.push((es?'Ahorros: ':'Savings: ')+d.bank.balanceBits+' Bits');
    for(const i of d.items||[])parts.push(sign(i.qty)+' '+shown(i.name,lang));
    for(const quest of d.quests||[])parts.push(shown(quest.title,lang)+' · '+quest.status+'/'+quest.stage+(quest.rewarded?' · '+(es?'recompensada':'rewarded'):''));
    for(const n of d.met||[])parts.push((es?'Conociste a: ':'Met: ')+shown(n.name,lang));
    if(moved)parts.push((es?'Destino registrado: ':'Recorded destination: ')+[j.end.place,j.end.site,j.end.interior].map(x=>shown(x,lang)).filter(Boolean).join(' / '));
    else if(d.location)parts.push((es?'Destino registrado: ':'Recorded destination: ')+[d.location.placeId,d.location.siteId].filter(Boolean).join(' / '));
    if(d.party!=null)parts.push((es?'Grupo registrado (IDs): ':'Recorded party (IDs): ')+d.party.join(', '));
    return [lang,parts.join('; ').slice(0,460)];
  }));
  if(!text.en&&!text.es)return null;
  return {turn:q.turn,placeId:j?.end?.placeId||d.location?.placeId||null,siteId:j?.end?.siteId??d.location?.siteId??null,text,search:foldMemory(text.en+' '+text.es)};
}
export function recallArchived(rows, {npc, terms, lang, knownMemory=[], knownTurns=[]}) {
  const score = value => terms.filter(t => foldMemory(value).includes(t)).length;
  const known = new Set(knownMemory.map(foldMemory));
  const outcomes = new Set(knownTurns);
  const memories=[], facts=[];
  for (const r of rows) {
    const turn=r.turn?.turn;
    for (const m of r.journal?.memories || []) {
      if (!npc || m.npc !== npc || known.has(foldMemory(m.text)) || !score(m.text)) continue;
      known.add(foldMemory(m.text));
      memories.push({turn,npc,kind:'npc-memory',memory:m.text,score:score(m.text)});
    }
    const f=r.journal?.confirmed||legacyOutcome(r);
    if(f && f.turn===turn && !outcomes.has(turn) && score(f.search)){
      outcomes.add(turn);
      facts.push({turn,placeId:f.placeId,siteId:f.siteId,text:shown(f.text,lang),score:score(f.search)});
    }
  }
  const rank = (a,b) => b.score-a.score||b.turn-a.turn;
  return {memories:memories.sort(rank).slice(0,2).map(({score,...m})=>m),
    facts:facts.sort(rank).slice(0,2).map(({score,...f})=>f)};
}
