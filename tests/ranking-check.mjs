import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read = file => JSON.parse(readFileSync(new URL('../'+file, import.meta.url),'utf8'));
const en=read('entries.json').find(e=>e.id==='the-ranking'), es=read('entries_es.json')['the-ranking'];
const section=(e,title)=>e.sections.find(s=>s.title===title);
const a=section(en,"This season's Thirty").table.rows, b=section(es,"Los Treinta de esta temporada").table.rows;
const score=r=>Number(r[3].replaceAll(',',''));
const expectedNames=["Titania","Thyberias","Khaz'Aimar Maa'iq","Emri, the Helping Tide","Johann Faust","Godfrey Galant","Reinhardt Holst","Balain of Godea","Bramgard Saltanvil","Solthys","Albion Tempest","The Hangman","Uhmatu the Fearless","Uther Banestorm","Gunther Banestorm","Gorman","Avalan Grant","Cassius Valgrand","Kirith","Emma Lindholm"];
const published=[13872,13396,13002,12488,11984,11448,10678,9704,8948,8194,7746,6680,6114,5536,4724,4005,3316,2778,2362,2016];
assert.equal(a.length,30); assert.equal(b.length,30);
for(let i=0;i<30;i++) { assert.equal(a[i][0],String(i+1)); assert.equal(b[i][0],String(i+1)); }
for(let i=0;i<9;i++){ assert.equal(a[i][1],'Sealed: a silhouette and a number'); assert.equal(b[i][1],'Sellado: una silueta y un número'); assert.equal(a[i][2],''); assert.equal(b[i][2],''); assert.equal(a[i][3],'not reckoned'); assert.equal(b[i][3],'sin cómputo');}
assert.equal(a[9][1],'Lactinius Windcaller'); assert.equal(b[9][1],'Lactinius Llamavientos');
assert.equal(a[9][3],'not reckoned'); assert.equal(b[9][3],'sin cómputo');
assert.deepEqual(a.slice(10).map(r=>r[1]),expectedNames);
assert.deepEqual(a.slice(10).map(score),published); assert.deepEqual(b.slice(10).map(score),published);
assert.ok(published.every((v,i)=>i===0||v<published[i-1]));
assert.ok(published.slice(0,10).every(v=>v%2===0),'The first ten nonsealed Hunters are on the Line');
const pay=840, contracts=21, weightedMarks=4.8;
assert.equal(pay/contracts,40);
assert.ok(pay/contracts>=20 && pay/contracts<=60);
const work=Math.round(pay/4*weightedMarks);
const requests=690+5*21;
const stories=420+300/10, prints=9000/10, patches=480;
const publicRecognition=requests+stories+prints+patches;
const tally=work+Math.min(work,publicRecognition);
assert.equal(work,1008); assert.equal(requests,795);
assert.equal(publicRecognition,2625); assert.equal(tally,2016);
assert.equal(tally,published.at(-1));
const formula=section(en,'The Tally').table.rows;
assert.match(formula[0][2],/One quarter.*Anchors/);
assert.match(formula[1][2],/1 per request, and 5 more.*completes/);
assert.match(section(en,'The Line').paragraphs[0],/Requests, stories, prints and patches together can never be worth more than finished work/);
assert.match(section(es,'La Raya').paragraphs[0],/Pedidos, historias, impresiones y parches juntos jamás pueden valer más que el trabajo terminado/);
for(const [entry,title] of [[en,'One Tally, reckoned'],[es,'Una Cuenta, paso a paso']]){
 const example=section(entry,title).list.join(' '); for (const n of ['840','84','1,008','795','2,625','2,016']) assert.ok(example.includes(n),title+': '+n);
}
console.log('Ranking check passed: published order and scores, bilingual formulas, sealed positions and Emma arithmetic.');
