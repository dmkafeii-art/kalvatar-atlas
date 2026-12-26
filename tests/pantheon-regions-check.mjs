import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const app=readFileSync(new URL('../app.js',import.meta.url),'utf8');
const entries=JSON.parse(readFileSync(new URL('../entries.json',import.meta.url),'utf8'));
const gods=entries.filter(e=>e.category==='gods');
const source=app.slice(app.indexOf('const pantheonWorshipRegions='),app.indexOf('const creatureKinds='));
const make=new Function('Pack2',source+';return {pantheonWorshipRegions,godWorshipRegions,directoryRegionMatches,godWorshipLabel};');
const en=make({text:(en)=>en});
const es=make({text:(en,es)=>es||({'Northern Frontier':'Frontera Norte','Central Heartland':'Corazón Central','Southern Wilds':'Tierras Salvajes del Sur','Icy Expanse':'Extensión Helada','The Sea':'El Mar','Below':'Abajo'}[en]||en)});
const find=id=>gods.find(e=>e.id===id);
const regions=['Northern Frontier','Central Heartland','Southern Wilds','Icy Expanse','The Sea','Below'];
for(const [id,rs] of Object.entries(en.pantheonWorshipRegions)){
 assert.ok(find(id),id);
 assert.ok(rs.length&&rs.every(r=>regions.includes(r)),id);
 assert.equal(new Set(rs).size,rs.length,id);
}
for(const r of regions){
 assert.ok(gods.some(e=>en.directoryRegionMatches(e,r,'gods')),r);
 assert.ok(gods.some(e=>!en.directoryRegionMatches(e,r,'gods')),r);
}
for(const e of gods){
 assert.ok(en.directoryRegionMatches(e,'','gods'));
 assert.equal(en.directoryRegionMatches(e,'@undocumented','gods'),!en.godWorshipRegions(e).length);
}
assert.ok(en.directoryRegionMatches(find('oorah'),'Icy Expanse','gods'));
assert.ok(!en.directoryRegionMatches(find('oorah'),'Northern Frontier','gods'));
assert.ok(en.directoryRegionMatches(find('quiet-door'),'Below','gods'));
assert.ok(!en.directoryRegionMatches(find('mhavros'),'Below','gods'));
assert.ok(en.directoryRegionMatches(find('mhavros'),'The Sea','gods'));
assert.ok(en.directoryRegionMatches(find('okram'),'Southern Wilds','gods'));
assert.ok(en.directoryRegionMatches(find('okram'),'The Sea','gods'));
assert.ok(en.directoryRegionMatches(find('chaos'),'@undocumented','gods'));
assert.match(es.godWorshipLabel(find('oorah')),/Documentado: Extensión Helada/);
assert.match(en.godWorshipLabel(find('chaos')),/not recorded/);
assert.ok(en.directoryRegionMatches({region:'All regions'},'Below','creature'));
assert.ok(en.directoryRegionMatches({region:'The Sea',regions:['Below']},'Below','creature'));
assert.ok(!en.directoryRegionMatches({region:'The Sea'},'Below','creature'));
assert.ok(app.includes('directoryRegionMatches(e,directoryRegion,currentCategory)'));
assert.ok(app.includes('value="@undocumented"'));
new Function(app);
console.log('Pantheon region filters passed: canonical IDs, region coverage, multilingual labels, unknowns, legacy filters and JS syntax.');
