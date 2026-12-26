import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const app=read('app.js'),html=read('index.html'),all=JSON.parse(read('entries.json')),es=JSON.parse(read('entries_es.json')),w={};
new Function('window',read('sacred-identity.js'))(w);
new Function('window',read('divinity-data.js'))(w);
const si=w.AtlasSacredIdentity,dd=w.AtlasDivinityData;
const src=app.slice(app.indexOf('const divineData='),app.indexOf('let directoryGallery=false;'));
const run=(lang,hidden=[])=>{
 const entries=all.map(e=>lang==='es'?{...e,...es[e.id],id:e.id,category:e.category}:e);
 const byId=Object.fromEntries(entries.map(e=>[e.id,e]));
 const Pack2={text:(a,b)=>lang==='es'?(b||a):a,canRead:id=>!hidden.includes(id)};
 const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 return new Function('window','entries','byId','Pack2','esc','fold','godWorshipLabel','godWorshipRegions',src+';return {sacredMark,sacredGuide,divineGroupCard,divineCatalogue,divineProfile,byId};')(w,entries,byId,Pack2,esc,s=>s.toLowerCase(),()=>lang==='es'?'Región':'Region',()=>[]);
};
const en=run('en'),sp=run('es'),limited=run('en',['okram']),glyphs=new Set();
for(const g of dd.groups.filter(g=>g.kind==='pantheon')){
 const v=si.pantheons[g.id];assert.equal(v?.status,'proposed');
 assert.ok(v.palette.length===3&&v.palette.every(x=>/^#[0-9A-F]{6}$/i.test(x)));
 for(const field of ['colors','symbol','vestments','materials','architecture','recognition'])assert.ok(v[field].en&&v[field].es,g.id+field);
 assert.ok(!glyphs.has(v.glyph));glyphs.add(v.glyph);
 assert.ok(!/<(?:script|image|foreignObject)|\bon\w+\s*=|href\s*=/i.test(v.glyph));
 assert.ok(en.divineGroupCard(g).includes('role="img"'));
 assert.ok(en.divineGroupCard(g).includes('Sacred architecture'));
 assert.ok(sp.divineGroupCard(g).includes('Arquitectura sagrada'));
 assert.ok(sp.divineGroupCard(g).includes('Identidad visual sagrada'));
 assert.ok(en.divineGroupCard(g).includes('sacred-palette'));
}
for(const g of dd.groups.filter(g=>g.kind==='alliance')){
 assert.ok(si.triads[g.id]?.symbol.en&&si.triads[g.id]?.symbol.es);
 assert.ok(en.divineGroupCard(g).includes('Sacred visual identity'));
 assert.ok(sp.divineGroupCard(g).includes('Identidad visual sagrada'));
}
assert.equal(Object.keys(si.pantheons).length,8);
assert.equal(Object.keys(si.triads).length,13);
assert.ok(en.divineProfile(en.byId.eo).includes('Individual sacred symbol'));
assert.ok(sp.divineProfile(sp.byId.eo).includes('Símbolo sagrado individual'));
assert.ok(!limited.divineCatalogue().includes('A rising sun over three waves'));
assert.ok(html.indexOf('sacred-identity.js?v=1')<html.indexOf('app.js?v='));
assert.ok(Number(html.match(/divinity\.css\?v=(\d+)/)?.[1])>=2, 'divinity stylesheet includes sacred identity styles or a newer revision');
new Function(app);
console.log('Sacred identity: bilingual data, unique vector emblems, profile rendering, discovery gating, script order and syntax passed.');
