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
