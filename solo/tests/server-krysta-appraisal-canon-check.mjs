import assert from 'node:assert/strict';
import { buildProjection } from '../data/build.mjs';
import { createWorld } from '../server/lib/world.mjs';
import { krystaAppraisalLore, estimateKrysta, validKrystaEstimate } from '../server/lib/krysta-appraisal.mjs';

// Check the *current* public Atlas at build time, in both Worker projection modes.
const {lore}=buildProjection();
const full=createWorld(lore);
const index={...lore,schema:'kalvatar-solo-lore-index/1',entries:lore.entries.map(e=>({...e,sections:e.sections.map(({ref,title})=>({ref,title}))}))};
const light=createWorld(index,{passages:async id=>({sections:full.entry(id)?.sections||[]})});
for(const lang of ['en','es']){
 const item={name:{en:'Large crystal',es:'Cristal grande'},details:{description:lang==='en'?'Completely transparent, two closed fists':'Completamente transparente, dos puños cerrados'}};
 const quote=estimateKrysta(full,item,'goldwind',1);
 assert(validKrystaEstimate(quote));assert.equal(quote.valueBits,80000);assert.equal(quote.lowBits,60000);assert.equal(quote.highBits,100000);assert.equal(quote.units,75);assert.deepEqual(estimateKrysta(light,item,'goldwind',1),quote);
 const a=await krystaAppraisalLore(full,lang,'goldwind');
 assert(a,'Current Atlas must have Krysta appraisal rules');
 assert.deepEqual(await krystaAppraisalLore(light,lang,'goldwind'),a);
 assert.equal(a.comparables.length,5);
 assert(a.comparables.every(r=>r.ref.startsWith('price-list#/sections/')));
 assert(a.comparables[0].text.includes(lang==='en'?'2 to 10 Anchors':'2 a 10 Anclas'));
 assert(a.criteria.some(c=>c.text.includes(lang==='en'?'a third higher':'un tercio más')));
 assert(a.criteria.some(c=>c.text.includes(lang==='en'?'Dark glass':'vidrio oscuro')));
 assert(a.criteria.some(c=>c.text.includes(lang==='en'?'one Tide in every Anchor':'una Marea por cada Ancla')));
 assert(!JSON.stringify(a).includes('Rumors'));
 const noPassages=createWorld(index,{passages:async()=>{throw new Error('unavailable')}});
 assert.equal(await krystaAppraisalLore(noPassages,lang,'goldwind'),null);
}
console.log('Public canonical Krysta passages and price rows, bilingual full/light projection and missing data passed.');
