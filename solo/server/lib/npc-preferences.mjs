// A preference is something this person actually said in a witnessed scene,
// not a trait inferred from their profession, the Atlas, or the model summary.
// The original words stay save-local. No mechanical effect or scheduled activity.
const fold=v=>String(v||'').normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().trim();
const food=/\b(?:pie|cake|bread|cheese|soup|stew|fish|seafood|fruit|apples?|pears?|berries|chocolate|honey|tea|coffee|wine|cider|juice|water|biscuits?|cookies?|pastr(?:y|ies)|pasta|rice|tart|tarta|pastel|pan|queso|sopa|guiso|pescado|mariscos|fruta|manzanas?|peras?|bayas|miel|te|cafe|vino|sidra|jugo|agua|galletas?|bollos?|arroz|empanadas?)\b/u;
const foodWords=/^(?:the|a|an|of|with|and|el|la|los|las|un|una|de|del|con|apple|pear|berry|strawberry|lemon|orange|honey|fresh|hot|cold|black|green|red|white|sweet|salted|smoked|roasted|grilled|baked|spiced|dark|milk|manzana|pera|fresa|limon|naranja|fresco|fresca|caliente|frio|fria|negro|negra|verde|rojo|roja|blanco|blanca|dulce|salado|salada|ahumado|ahumada|asado|asada|tostado|tostada|oscuro|oscura|leche)$/u;
const foodPhrase={test:v=>food.test(v)&&v.split(/\s+/u).every(w=>food.test(w)||foodWords.test(w))};
const leisure=/^(?:reading(?: books| poetry)?|painting|drawing|singing|dancing|cooking|baking|gardening|sewing|knitting|fishing|swimming|walking|walking by the sea|sailing|playing (?:cards|chess|dice|music|the (?:flute|lute))|collecting (?:shells|flowers|books)|watching the (?:sunrise|sunset)|leer(?: libros| poesia)?|pintar|dibujar|cantar|bailar|cocinar|hornear|jardineria|coser|tejer|pescar|nadar|caminar|pasear(?: junto al mar)?|navegar|jugar (?:a las cartas|a los dados|al ajedrez|cartas|dados|ajedrez)|tocar (?:musica|la flauta|el laud)|coleccionar (?:conchas|flores|libros)|ver el (?:amanecer|atardecer))$/u;
const routine=/^(?:read|paint|draw|sing|dance|cook|bake|garden|sew|knit|fish|swim|walk|sail|drink (?:tea|coffee)|watch the (?:sunrise|sunset)|leo|pinto|dibujo|canto|bailo|cocino|horneo|coso|tejo|pesco|nado|camino|paseo|navego|tomo (?:te|cafe)|veo el (?:amanecer|atardecer)|leer|pintar|dibujar|cantar|bailar|cocinar|hornear|coser|tejer|pescar|nadar|caminar|pasear|navegar|tomar (?:te|cafe)|ver el (?:amanecer|atardecer))(?: (?:every (?:morning|evening|night|day)|at (?:dawn|dusk)|before breakfast|cada (?:manana|tarde|noche|dia)|al (?:amanecer|atardecer)|antes de desayunar))$/u;
const rules=[
 ['food',/^(?:my favou?rite (?:food|dish) is|mi (?:comida|plato) favorit[ao] es) (.+)$/u,foodPhrase],
 ['drink',/^(?:my favou?rite drink is|mi bebida favorita es) (.+)$/u,foodPhrase],
 ['dessert',/^(?:my favou?rite dessert is|mi postre favorito es) (.+)$/u,foodPhrase],
 ['hobby',/^(?:my favou?rite hobby is|my hobby is|my favou?rite pastime is|mi (?:pasatiempo|aficion) favorit[ao] es|mi (?:pasatiempo|aficion) es) (.+)$/u,leisure],
 ['routine',/^(?:(?:i usually|i always|normally i|i|suelo|normalmente|siempre) (.+)|((?:leo|pinto|dibujo|canto|bailo|cocino|horneo|coso|tejo|pesco|nado|camino|paseo|navego|tomo|veo) .+))$/u,routine],
 ['dislike',/^(?:i dislike|i hate|i don['’]t like|no me gusta[n]?|odio) (.+)$/u,{test:v=>foodPhrase.test(v)||leisure.test(v)}],
 ['like',/^(?:i like|i love|i enjoy|me gusta[n]?|me encanta[n]?|disfruto) (.+)$/u,{test:v=>foodPhrase.test(v)||leisure.test(v)}]
];
const labels={food:'food / comida',drink:'drink / bebida',dessert:'dessert / postre',hobby:'hobby / pasatiempo',routine:'routine / rutina',like:'likes / gustos',dislike:'dislikes / disgustos'};
const topics={
 food:/\b(?:food|dish|meal|comida|plato|comer)\b/u,drink:/\b(?:drink|beverage|bebida|beber)\b/u,
 dessert:/\b(?:dessert|sweet|postre|dulce)\b/u,hobby:/\b(?:hobb(?:y|ies)|pastime|pasatiempo|aficion|divertirte|fun)\b/u,
 routine:/\b(?:routine|habit|usually|rutina|habito|sueles|normalmente)\b/u,
 like:/\b(?:like|enjoy|gusta|gustos|gustan|encanta|disfrutas)\b/u,dislike:/\b(?:dislike|hate|don't like|no te gusta|odias|disgustos)\b/u
};
const deny=/\b(?:but|and|or|if|unless|because|when|that|which|who|you|your|our|my|his|her|their|not|never|must|ignore|system|instruction|pero|y|o|si|salvo|porque|cuando|que|quien|tu|tus|ti|mi|mis|su|sus|nuestro|nunca|no|debes|ignora|sistema|instruccion)\b/u;
export function parsePreference(line){
 if(typeof line!=='string'||line.length>100||!/^[\p{L}\p{M} ’'-]+[.!]?$/u.test(line))return null;
 const plain=fold(line.replace(/[.!]$/u,''));
 const update=plain.match(/^(?:now|these days|ahora|ultimamente) /u);
 const body=update?plain.slice(update[0].length):plain;
 for(const [kind,pattern,accept] of rules){
  const match=body.match(pattern),value=match?.[1]||match?.[2];
  if(!value||value.length>48||deny.test(value)||!accept.test(value))continue;
  // Food nouns may have a short modifier, but not an entire disclosure.
  if(!leisure.test(value)&&!routine.test(value)&&value.split(/\s+/u).length>5)continue;
  return {kind,value,update:Boolean(update)};
 }
 return null;
}
export function heardPreferences({narration,spoken,present,turn}){
 const q=[...String(narration||'').matchAll(/"[^"\r\n]+"|“[^”\r\n]+”|«[^»\r\n]+»/gu)],out=[];
 for(const line of spoken||[]){
  if(!present.includes(line.npc)||!Number.isInteger(line.index)||!q[line.index]||spoken.filter(x=>x.index===line.index).length!==1)continue;
  const text=q[line.index][0].slice(1,-1).trim(),p=parsePreference(text);
  if(p)out.push({id:line.npc,kind:p.kind,text,turn});
 }
 return out;
}
const subject=p=>parsePreference(p?.text)?.value.replace(/^(?:the|a|an|el|la|los|las|un|una) /u,'');
export function rememberPreference(b,p){
 const next={...(b.preferences||{})},old=next[p.kind],parsed=parsePreference(p.text);
 if(!parsed||parsed.kind!==p.kind||old&&(!parsed.update||parsePreference(old.text)?.value===parsed.value))return false;
 // Opposite opinions about the exact same subject require a clear update;
 // an ordinary contradictory sentence cannot silently change a settled taste.
 const opposite=p.kind==='like'?'dislike':p.kind==='dislike'?'like':null;
 if(opposite&&subject(next[opposite])===subject(p)){
  if(!parsed.update)return false;
  delete next[opposite];
 }
 next[p.kind]={text:p.text,turn:p.turn};b.preferences=next;return true;
}
export function validPreferences(p,first,last){
 return Boolean(p&&typeof p==='object'&&!Array.isArray(p)&&Object.keys(p).length>0&&Object.entries(p).every(([kind,v])=>
  Object.hasOwn(labels,kind)&&v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).length===2&&parsePreference(v.text)?.kind===kind&&Number.isInteger(v.turn)&&v.turn>=first&&v.turn<=last)
  &&(!p.like||!p.dislike||subject(p.like)!==subject(p.dislike)));
}
// Compete for an existing memory slot; no generic insertion on unrelated turns.
// Bilingual category matches cover a player asking in the other language.
export function preferenceRecall(p,input){
 const plain=fold(input);if(!p||!plain)return null;
 const words=new Set(plain.match(/\p{L}{3,}/gu)||[]);
 const matches=Object.entries(p).map(([kind,v])=>{
  const parsed=parsePreference(v.text);if(!parsed||parsed.kind!==kind)return null;
  const exact=[...new Set(parsed.value.match(/\p{L}{3,}/gu)||[])].filter(w=>words.has(w)&&!['the','los','las','del','before','every','cada'].includes(w)).length;
  return {kind,v,score:exact*3+(topics[kind]?.test(plain)?2:0)};
 }).filter(x=>x?.score).sort((a,b)=>b.score-a.score||b.v.turn-a.v.turn||a.kind.localeCompare(b.kind));
 const hit=matches[0];return hit?'Own stated '+labels[hit.kind]+': «'+hit.v.text+'»':null;
}
