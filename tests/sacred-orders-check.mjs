import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const app=read('app.js'),html=read('index.html'),all=JSON.parse(read('entries.json')),es=JSON.parse(read('entries_es.json')),w={};
new Function('window',read('sacred-orders.js'))(w);
new Function('window',read('divinity-data.js'))(w);
const records=w.AtlasSacredOrders.records;
const src=app.slice(app.indexOf('const divineData='),app.indexOf('let directoryGallery=false;'));
const run=(lang,hidden=[])=>{
 const entries=all.map(e=>lang==='es'?{...e,...es[e.id],id:e.id,category:e.category}:e);
 const byId=Object.fromEntries(entries.map(e=>[e.id,e]));
 const Pack2={text:(a,b)=>lang==='es'?(b||a):a,canRead:id=>!hidden.includes(id)};
 const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 return new Function('window','entries','byId','Pack2','esc','fold','godWorshipLabel','godWorshipRegions',src+';return {sacredRecords,sacredOrdersCatalogue,sacredRecordCard,divineCatalogue,divineProfile,byId};')(w,entries,byId,Pack2,esc,s=>s.toLowerCase(),()=>lang==='es'?'Región':'Region',()=>[]);
};
const en=run('en'),sp=run('es'),hidden=['eo','concord','skaia'],limited=run('en',hidden),ids=new Set();
for(const r of records){
 assert.ok(!ids.has(r.id));ids.add(r.id);
 assert.ok(['order','rite','journey','object','dispute'].includes(r.kind));
 assert.ok(['documented','proposed'].includes(r.status));
 assert.ok(r.name.en&&r.name.es&&r.description.en&&r.description.es);
 assert.ok(r.sources.length>0&&r.sources.every(id=>en.byId[id]));
 assert.ok(r.patrons.every(id=>en.byId[id]?.category==='gods'));
 assert.ok(r.fields.every(f=>['ranks','initiation','duties'].includes(f.key)&&f.value.en&&f.value.es));
 assert.ok(en.sacredRecordCard(r).includes(r.status==='documented'?'Documented basis':'Proposed lore'));
 assert.ok(sp.sacredRecordCard(r).includes(r.status==='documented'?'Base documentada':'Lore propuesto'));
 assert.ok(r.patrons.every(id=>en.sacredRecords(id).some(x=>x.id===r.id)));
 assert.equal(limited.sacredRecords().some(x=>x.id===r.id),![...r.patrons,...r.sources].some(id=>hidden.includes(id)));
}
for(const [k,count] of Object.entries({order:13,rite:14,journey:5,object:8,dispute:9}))assert.equal(records.filter(r=>r.kind===k).length,count);
assert.ok(en.divineCatalogue().includes('The Sacred Orders'));
assert.ok(sp.divineCatalogue().includes('Las Órdenes Sagradas'));
assert.ok(en.divineProfile(en.byId.eo).includes('The Hearthkeepers'));
assert.ok(!limited.divineCatalogue().includes('Sunward Alesse Brightwater'));
assert.ok(!limited.divineCatalogue().includes('The Hearthkeepers'));
assert.ok(html.indexOf('sacred-orders.js?v=1')<html.indexOf('app.js?v='));
assert.ok(html.includes('divinity.css?v=3'));
new Function(app);
console.log('Sacred Orders: references, EN/ES rendering, source status, patron matching, discovery gating and syntax passed.');
