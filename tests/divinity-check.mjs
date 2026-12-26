import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
const app=read('app.js'),html=read('index.html'),all=JSON.parse(read('entries.json')),es=JSON.parse(read('entries_es.json'));
const w={};new Function('window',read('divinity-data.js'))(w);
const data=w.AtlasDivinityData,gods=all.filter(e=>e.category==='gods'),ids=new Set(gods.map(e=>e.id));
const src=app.slice(app.indexOf('const divineData='),app.indexOf('let directoryGallery=false;'));
const run=(lang,hidden=[])=>{
 const entries=all.map(e=>lang==='es'?{...e,...es[e.id],id:e.id,category:e.category}:e);
 const byId=Object.fromEntries(entries.map(e=>[e.id,e]));
 const Pack2={text:(a,b)=>lang==='es'?(b||a):a,canRead:id=>!hidden.includes(id)};
 const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const fold=s=>String(s).normalize('NFD').replace(/\p{M}/gu,'').toLowerCase();
 return new Function('window','entries','byId','Pack2','esc','fold','godWorshipLabel','godWorshipRegions',src+';return {divineControls,divineFilterMatches,divineCatalogue,divineProfile,byId};')({AtlasDivinityData:data},entries,byId,Pack2,esc,fold,()=>lang==='es'?'Región':'Region',()=>[]);
};
const en=run('en'),sp=run('es'),limited=run('en',['oorah','okram']);
for(const g of data.groups){
 assert.ok(g.members.every(id=>ids.has(id)),g.id);
 assert.equal(new Set(g.members).size,g.members.length,g.id);
 assert.ok(g.kind!=='pantheon'||g.members.length>=6,g.id);
 assert.ok(g.kind!=='alliance'||g.members.length===3,g.id);
 assert.ok(g.name.en&&g.name.es&&g.description.en&&g.description.es);
 assert.ok(!g.source||all.some(e=>e.id===g.source));
}
const seen=new Set();
for(const r of data.rivals){
 assert.ok(ids.has(r.a)&&ids.has(r.b)&&r.a!==r.b);
 const key=[r.a,r.b].sort().join('|');assert.ok(!seen.has(key),key);seen.add(key);
 assert.ok(r.reason.en&&r.reason.es);
}
for(const g of gods){
 assert.ok(data.types.overview.includes(g.id)||data.rivals.some(r=>r.a===g.id||r.b===g.id),g.id);
 assert.ok(en.divineProfile(en.byId[g.id]).includes('Faith &amp; divine ties'));
 assert.ok(sp.divineProfile(sp.byId[g.id]).includes('Fe y vínculos divinos'));
}
assert.ok(en.divineFilterMatches(en.byId.eo,{group:'lanterns-of-the-living',alignment:'Neutral Good',domain:'healing'}));
assert.ok(!en.divineFilterMatches(en.byId.oorah,{group:'lanterns-of-the-living'}));
assert.ok(sp.divineFilterMatches(sp.byId.eo,{domain:'curación',people:'medianos'}));
assert.ok(en.divineFilterMatches(en.byId['hask-the-red-hand'],{worship:'none'}));
assert.ok(en.divineFilterMatches(en.byId['sevrin-the-chainbreaker'],{worship:'regional'}));
assert.ok(en.divineFilterMatches(en.byId['wyrm-in-the-fold'],{type:'dragon'}));
assert.ok(en.divineFilterMatches(en.byId['wyrm-in-the-fold'],{type:'archfey'}));
assert.ok(!limited.divineCatalogue().includes('href="#entry/okram"'));
assert.ok(!limited.divineProfile(limited.byId.volvieg).includes('href="#entry/oorah"'));
assert.ok(!limited.divineControls().includes('value="sun-tide-concord"'));
assert.ok(html.indexOf('divinity-data.js?v=1')<html.indexOf('app.js?v='));
new Function(app);
console.log('Divinity catalogue: data integrity, coverage, localized rendering, filters, discovery gating and JS syntax passed.');
