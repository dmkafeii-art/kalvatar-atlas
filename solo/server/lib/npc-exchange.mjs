// Evidence for a save-local NPC relationship: the final, attributed dialogue,
// not the GM summary nor two consecutive answers to the player.
const fold=v=>String(v||'').normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().trim();
const esc=v=>v.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
const names=n=>typeof n?.name==='string'?[n.name]:[n?.name?.en,n?.name?.es].filter(Boolean);
const aliases=n=>[...new Set(names(n).flatMap(name=>[fold(name),fold(name).split(/\s+/u)[0]]).filter(x=>x.length>=2))];
const quotes=text=>[...String(text||'').matchAll(/"[^"\r\n]+"|“[^”\r\n]+”|«[^»\r\n]+»/gu)];
export function witnessedExchanges(s,spoken,present,narration){
 const visible=new Set(present),people=[...visible].filter(id=>s.npcs?.[id]?.met),q=quotes(narration),labels=new Map(),duplicates=new Set();
 const counts=new Map();
 for(const id of people)for(const a of aliases(s.npcs[id]))counts.set(a,(counts.get(a)||0)+1);
 for(const a of aliases(s.character))counts.set(a,(counts.get(a)||0)+1);
 const unique=id=>aliases(s.npcs[id]).filter(a=>counts.get(a)===1).sort((a,b)=>b.length-a.length).map(esc).join('|');
 for(const line of spoken||[]){
  if(!Number.isInteger(line.index)||!q[line.index]||!visible.has(line.npc)||!s.npcs[line.npc]?.met)continue;
  if(labels.has(line.index))duplicates.add(line.index);
  labels.set(line.index,line.npc);
 }
 const gap=i=>fold(String(narration).slice(i>0?q[i-1].index+q[i-1][0].length:0,q[i]?.index??String(narration).length));
 const text=i=>fold(q[i][0].slice(1,-1));
 const directed=(i,from,to)=>{
  const a=unique(from),b=unique(to);if(!a||!b)return false;
  // A name mentioned in a story or a question about somebody is not a vocative.
  const vocative=new RegExp('^(?:[¡¿]\\s*)?(?:'+b+')\\s*[,!:]|,\\s*(?:'+b+')\\s*[.!?¡¿…]*$','u');
  if(vocative.test(text(i)))return true;
  // Named, explicit address in the neighbouring attribution; no pronoun guesses.
  const tag=new RegExp('(?:^|[^\\p{L}\\p{N}])(?:'+a+')\\s+(?:says to|asks|replies to|answers|turns to|se dirige a|le dice a|le pregunta a|le responde a|se vuelve hacia)\\s+(?:'+b+')(?:$|[^\\p{L}\\p{N}])','u');
  return tag.test(gap(i))||tag.test(gap(i+1));
 };
 const content=(i,to)=>{
  const b=unique(to);if(!b)return '';
  return text(i).replace(new RegExp('^(?:[¡¿]\\s*)?(?:'+b+')\\s*[,!:]\\s*','u'),'').replace(new RegExp(',\\s*(?:'+b+')\\s*[.!?…]*$','u'),'').replace(/[.!…]+$/u,'').trim();
 };
 const apology=/^(?:i am sorry|i'm sorry|i apologize|i apologise|lo siento|perdoname|te pido perdon|me disculpo)$/u;
 const acceptance=/^(?:i forgive you|apology accepted|thank you for apologizing|thank you for apologising|te perdono|disculpa aceptada|acepto tus disculpas|gracias por disculparte)$/u;
 const out=new Map();
 for(let i=1;i<q.length;i++){
  const a=labels.get(i-1),b=labels.get(i);
  if(!a||!b||a===b||duplicates.has(i)||duplicates.has(i-1)||!directed(i-1,a,b)||!directed(i,b,a))continue;
  const key=[a,b].sort().join('|'),repair=apology.test(content(i-1,b))&&acceptance.test(content(i,a));
  out.set(key,{repair:repair||out.get(key)?.repair===true});
 }
 return out;
}
