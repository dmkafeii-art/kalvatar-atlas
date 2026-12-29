// Whoever lives in the house the player visits. The story said "mi hermana Merit" or "mamá está preocupada", and at the
// door nobody could answer, because the save had never heard of them. This only reads who was told of; the engine
// brings them into the scene.
import { fold, properName } from './continuity.mjs';
import { invalidParsedNpcName, npcNameCandidates } from './npc-names.mjs';

const B = '(?<![\\p{L}])', E = '(?![\\p{L}])';
const KIN = [
  ['mother', 'Madre', 'mama|madre|mami|mother|mom|mum|mama'], ['father', 'Padre', 'papa|padre|papi|father|dad'],
  ['little sister', 'Hermana pequeña', 'hermanita|hermana (?:pequena|menor)|little sister|younger sister'], ['little brother', 'Hermano pequeño', 'hermanito|hermano (?:pequeno|menor)|little brother|younger brother'],
  ['sister', 'Hermana', 'hermana|(?:older |elder )?sister'], ['brother', 'Hermano', 'hermano|(?:older |elder )?brother'],
  ['grandmother', 'Abuela', 'abuel(?:a|ita)|grandmother|grandma'], ['grandfather', 'Abuelo', 'abuel(?:o|ito)|grandfather|grandpa'],
  ['aunt', 'Tía', 'tia|aunt'], ['uncle', 'Tío', 'tio|uncle'],
];
const ABSENT = new RegExp(`${B}(?:muri\\p{L}*|muert[oa]|fallec\\p{L}*|difunt[oa]|perdi(?:o|mos)? a|lejos|en otra (?:isla|ciudad)|nunca conoc\\p{L}*|no tengo|died|dead|passed away|late|lost|far away|another (?:island|city)|never (?:met|knew))${E}`, 'u');
const NAME = "([A-Z][\\p{L}'’-]{2,20})";
const bare = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/gu, '');
export const isHouse = name => /(?<!\p{L})(?:casas?|casita|hogar|apartamento|house|home|cottage|apartment)(?!\p{L})/iu.test(name || '');

// [{ kin: {en, es}, name }], at most four. `others` are the first names of everybody else who may speak of a family.
export function kinTold(texts, host, others = []) {
  const found = new Map(), gone = new Set(), h = fold(host).split(' ')[0];
  for (const raw of texts) {
    const text = String(raw || '');
    for (const part of text.split(/(?<=[.!?…])\s+|\n+/u)) {
      const f = fold(part);
      for (const [en, es, words] of KIN) {
        const m = f.match(new RegExp(`${B}(?:${words})${E}`, 'u')); if (!m) continue;
        // "La madre de Nell", "Nell's mother" is another family.
        const near = f.slice(Math.max(0, m.index - 24), m.index + m[0].length + 24);
        if (others.some(o => o !== h && new RegExp(`(?:de|of) ${o}${E}|${B}${o}'s `, 'u').test(near))) continue;
        if (en === 'sister' && /hermana (?:pequena|menor)|(?:little|younger) sister/u.test(f) || en === 'brother' && /hermano (?:pequeno|menor)|(?:little|younger) brother/u.test(f)) continue;
        if (ABSENT.test(near)) { gone.add(en); continue; }
        const called = bare(part).match(new RegExp(`${B}(?:${words})(?:,? (?:se llama|is called|is named) | de ${h},? |,? )${NAME}`, 'iu'))?.[1];
        const name = called && properName(called) && /^\p{Lu}/u.test(called) && fold(called) !== h && !others.includes(fold(called)) ? part.normalize('NFC').match(/[\p{L}'’-]+/gu).find(w => bare(w) === called) || called : null;
        const old = found.get(en); if (!old || !old.name && name) found.set(en, { kin: { en, es }, name });
      }
    }
  }
  return [...found].filter(([k]) => !gone.has(k)).map(x => x[1]).slice(0, 4);
}

// A family title is a stable alias, independent of the actual generated name.
export function householdRole(n) {
  const m=String(n.role?.en||'').match(/^(.+)'s (mother|father|sister|brother|little sister|little brother|grandmother|grandfather|aunt|uncle)$/u);
  return m?{of:fold(m[1]),kin:m[2]}:null;
}
// Resolve only an explicit family speech attribution or the narrow case where
// the preceding parent continues, speaks of their child, and the child reacts
// immediately afterwards. A smile before the quote alone proves nothing.
export function familyQuoteOwners(proposal, present) {
  const text=String(proposal.narration||''),quotes=[...text.matchAll(/"[^"\r\n]+"|“[^”\r\n]+”|«[^»\r\n]+»/gu)];
  const people=present.map(n=>({...n,kin:householdRole(n)})),owners=new Map((proposal.speech||[]).map(q=>[q.index,q.npc]));
  const escape=s=>s.replace(/[.*+?^\${}()|[\]\\]/gu,'\\$&');
  const say='(?:dice|dijo|pregunta|responde|contesta|anade|comenta|says|said|asks|replies|answers|adds)';
  for(let i=0;i<quotes.length;i++){
    const q=quotes[i],before=fold(text.slice(i?quotes[i-1].index+quotes[i-1][0].length:0,q.index)),after=fold(text.slice(q.index+q[0].length,quotes[i+1]?.index??text.length));
    const explicit=people.filter(p=>p.kin&&[p.role.en,p.role.es].some(alias=>{
      const a='(?:(?:la|el|the) )?'+escape(fold(alias));
      return new RegExp('^\\s*[,—–-]?\\s*(?:'+say+' '+a+'|'+a+' '+say+')(?=\\W|$)','u').test(after)||new RegExp('(?:^|[.!?]\\s*)'+a+' '+say+'(?:[^.!?]{0,35})[:;,]\\s*$','u').test(before);
    }));
    if(explicit.length===1){owners.set(i,explicit[0].id);continue;}
    const child=people.find(p=>p.id===owners.get(i)),parent=people.find(p=>p.id===owners.get(i-1));
    if(!child||!parent?.kin||!['mother','father'].includes(parent.kin.kin)||fold(child.name.en).split(' ')[0]!==parent.kin.of)continue;
    if(!/\b(?:mi hij[oa]|my (?:daughter|son))\b/u.test(fold(q[0])))continue;
    const reaction=new RegExp('(?:^|[.!?]\\s+)'+escape(parent.kin.of)+' (?:abre la boca|se queda|mira|asiente|sonrie|aprieta|opens (?:her|his) mouth|looks|nods|smiles|squeezes)\\b','u');
    if(reaction.test(after))owners.set(i,parent.id);
  }
  return [...owners].map(([index,npc])=>({index,npc})).sort((a,b)=>a.index-b.index);
}

// The name is save-local and stable. Keep the role as an alias and respect any
// name the story already established; never rewrite a canonical person.
export function nameHouseholdMember(state,world,n,limit,publicNames=[]){
  if(!householdRole(n)||!n.saveLocal||n.entry||!n.unnamed&&!invalidParsedNpcName(n.name.en)&&!invalidParsedNpcName(n.name.es))return;
  const candidate=npcNameCandidates(world,state,limit+1,publicNames)[0];
  if(candidate){n.name={en:candidate.name,es:candidate.name};delete n.unnamed;}
}
