// Read current public Atlas projections, not a second price table. No GM secrets or rumors.
const value=(v,lang)=>v?.[lang]||'';
const line=s=>s.replace(/\s+/g,' ').trim();
const grades=[/^A thumb of raw Krysta\b/i,/^A small refined battery\b/i,/^A worked battery\b/i,/^A refined focus\b/i,/^A masterpiece stone\b/i];
export async function krystaAppraisalLore(world,lang,placeId){
 const crystal=world.entry('krysta'), prices=world.entry('price-list');
 if(!crystal||!prices)return null;
 const [sections,priceSections]=await Promise.all([world.sectionsOf('krysta'),world.sectionsOf('price-list')]);
 const purity=crystal.facts.find(f=>/^Finest unimbued grade$/i.test(f.label.en));
 const focus=sections.find(s=>s.title.en==='Focus and battery');
 const islands=sections.find(s=>s.title.en==='In the islands');
 const tax=priceSections.find(s=>/Registry.s tenth/i.test(s.title.en));
 const regional=placeId==='goldwind'?prices.facts.find(f=>f.label.en==='In Goldwind'):null;
 const rows=grades.map(re=>{
  const row=world.lore.economy.priceList.find(r=>re.test(r.item.en)&&/Magic, Krysta/i.test(r.section.en));
  return row?{ref:row.ref,text:value(row.item,lang)+': '+value(row.price,lang)}:null;
 });
 if(!purity||!focus||!islands||!tax||rows.some(r=>!r))return null;
 // Read complete relevant clauses. The last part of the island section concerns other topics.
 const islandLines=value(islands.text,lang).split('\n').filter(Boolean).slice(0,4);
 const criteria=[
  {ref:'krysta#/summary',text:value(purity.label,lang)+': '+value(purity.value,lang)},
  {ref:focus.ref,text:line(value(focus.text,lang).split('\n').filter(Boolean).at(-1)||'')},
  {ref:islands.ref,text:line(islandLines.join(' '))},
  {ref:tax.ref,text:line(value(tax.text,lang).split('\n').find(Boolean)||'')},
  ...(regional?[{ref:'price-list#/summary',text:value(regional.label,lang)+': '+value(regional.value,lang)}]:[]),
 ];
 if(criteria.some(c=>!c.text)||rows.some(r=>!r.text))return null;
 const result={criteria,comparables:rows};
 // Never cut a rate in half; if the canonical schema changes beyond this contract, fail closed.
 return JSON.stringify(result).length<=2600?result:null;
}

// Alpha table ruling, not new Atlas canon: the Atlas quotes a thumb-sized raw portion.
// A fist is treated as six such portions for this provisional material estimate. The
// actual stone is not weighed, certified, imbued or sold. The basis is saved and shown.
const SIZE_UNITS=Object.freeze({twoFists:12,fist:6,large:6,palm:3,thumb:1,unknown:1});
const fold=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const safe=n=>Number.isSafeInteger(n)&&n>0&&n<=1_000_000_000;
const sizeOf=s=>/\b(?:two|2|dos)\s+(?:closed\s+)?(?:fists?|punos?)(?:\s+cerrados?)?\b/u.test(s)?'twoFists':/\b(?:fist(?:-sized)?|puno)\b/u.test(s)?'fist':/\b(?:palm(?:-sized)?|palma)\b/u.test(s)?'palm':/\b(?:thumb(?:-sized)?|pulgar)\b/u.test(s)?'thumb':/\b(?:large|big|huge|grande|enorme)\b/u.test(s)?'large':'unknown';
const clearOf=s=>/\b(?:transparent(?:e)?|flawless|utterly clear|completely clear|crystal clear|sin defectos|incolor[oa])\b/u.test(s)&&!/\b(?:cloudy|opaque|clouded|opac[oa]|turbia|turbio)\b/u.test(s);
const estimateRate=(min,max,quality)=>min+Math.round((max-min)*(quality==='clear'?0.75:0.5));
const total=(unit,units,n,d)=>Math.round(unit*units*n/d);
export function estimateKrysta(world,item,placeId,turn){
 const row=world.lore.economy.priceList.find(r=>grades[0].test(r.item.en)&&/Magic, Krysta/i.test(r.section.en));
 const raw=row?.bits;
 if(!Array.isArray(raw)||raw.length!==1||!Array.isArray(raw[0])||raw[0].length!==2)return null;
 const [minBits,maxBits]=raw[0];
 if(!safe(minBits)||!safe(maxBits)||minBits>maxBits)return null;
 const regional=world.entry('price-list')?.facts?.find(f=>f.label.en==='In Goldwind');
 // Use the actual canonical regional adjustment, or fail closed if its meaning changed.
 if(placeId==='goldwind'&&!/^a third higher$/i.test(regional?.value?.en||''))return null;
 const n=placeId==='goldwind'?4:1,d=placeId==='goldwind'?3:1;
 const description=fold([item.details.description,item.name.en,item.name.es].join(' '));
 const size=sizeOf(description),units=SIZE_UNITS[size],quality=clearOf(description)?'clear':'ordinary',rateBits=estimateRate(minBits,maxBits,quality);
 const q={turn,ref:row.ref,size,units,quality,minBits,maxBits,rateBits,n,d,lowBits:total(minBits,units,n,d),highBits:total(maxBits,units,n,d),valueBits:total(rateBits,units,n,d)};
 return validKrystaEstimate(q)?q:null;
}
export function validKrystaEstimate(q){
 if(!q||typeof q!=='object'||Array.isArray(q)||Object.keys(q).some(k=>!['turn','ref','size','units','quality','minBits','maxBits','rateBits','n','d','lowBits','highBits','valueBits'].includes(k)))return false;
 return Number.isSafeInteger(q.turn)&&q.turn>0&&typeof q.ref==='string'&&/^price-list#\/sections\/\d+\/table\/rows\/\d+$/u.test(q.ref)&&Object.hasOwn(SIZE_UNITS,q.size)&&q.units===SIZE_UNITS[q.size]&&['clear','ordinary'].includes(q.quality)&&[q.minBits,q.maxBits,q.rateBits,q.lowBits,q.highBits,q.valueBits].every(safe)&&q.minBits<=q.maxBits&&((q.n===4&&q.d===3)||(q.n===1&&q.d===1))&&q.rateBits===estimateRate(q.minBits,q.maxBits,q.quality)&&q.lowBits===total(q.minBits,q.units,q.n,q.d)&&q.highBits===total(q.maxBits,q.units,q.n,q.d)&&q.valueBits===total(q.rateBits,q.units,q.n,q.d);
}
const number=(n,lang)=>n.toLocaleString(lang==='es'?'es-PA':'en-US',{maximumFractionDigits:3});
export function appraisalMoney(bits,lang){
 return number(bits/100,lang)+(lang==='es'?' anclas':' Anchors')+' ('+number(bits/1000,lang)+(lang==='es'?' orsales':' Orsals')+')';
}
export function appraisalText(item,lang,already=false){
 const q=item.examination?.appraisal;
 const name=item.name[lang]||item.name.en;
 if(!q)return lang==='es'?'El tasador no dispone de una referencia válida de precios del Atlas. No se ha cobrado ni vendido nada; no repitas el examen.':'The appraiser cannot access a valid Atlas price reference. Nothing was charged or sold; there is no need to repeat the examination.';
 const size=({twoFists:['two fists','dos puños'],fist:['one fist','un puño'],large:['large stone','piedra grande'],palm:['palm-sized','tamaño de la palma'],thumb:['thumb-sized','tamaño de un pulgar'],unknown:['unmeasured stone','piedra sin medida']})[q.size][lang==='es'?1:0];
 const rate=appraisalMoney(q.rateBits,lang),amount=appraisalMoney(q.valueBits,lang),range=appraisalMoney(q.lowBits,lang)+' – '+appraisalMoney(q.highBits,lang);
 if(lang==='es')return (already?'«La tasación que te di sigue siendo la misma. ':'«He terminado el examen. ')+name+': mi estimación es de '+amount+' por pieza.»\n\nReferencia del Atlas: '+number(q.minBits/100,lang)+'–'+number(q.maxBits/100,lang)+' anclas por pulgar de Krysta en bruto. Se estiman '+q.units+' porciones ('+size+'; equivalencia aproximada de juego, no medida certificada), a '+rate+' por porción'+(q.n===4?', con un tercio adicional por Goldwind':'')+'. '+(q.quality==='clear'?'La transparencia favorece la valoración, sin certificar pureza. ':'')+'Rango de referencia: '+range+'. Es una tasación de material, no una oferta de compra. No se ha cobrado ni vendido nada.';
 return (already?'“The appraisal I gave you still stands. ':'“I have finished the examination. ')+name+': my estimate is '+amount+' per piece.”\n\nAtlas reference: '+number(q.minBits/100,lang)+'–'+number(q.maxBits/100,lang)+' Anchors per thumb of raw Krysta. Estimated '+q.units+' portions ('+size+'; approximate game equivalence, not a certified measurement), at '+rate+' per portion'+(q.n===4?', with Goldwind’s one-third markup':'')+'. '+(q.quality==='clear'?'Clarity favors the valuation, without certifying purity. ':'')+'Reference range: '+range+'. This is a material appraisal, not a purchase offer. Nothing was charged or sold.';
}
