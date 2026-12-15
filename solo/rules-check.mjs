import * as api from './rules.mjs';
function tests(api){
 const {validateAttributes,resolveCheck}=api; let count=0;
 function assert(x,m){if(!x)throw Error(m);count++}
 function rejects(f){let ok=false;try{f()}catch{ok=true}assert(ok,"expected rejection")}
 const scores={might:3,finesse:2,endurance:1,intellect:1,insight:0,presence:-1};
 assert(validateAttributes(scores).might===3,"allocation");
 rejects(()=>validateAttributes({...scores,presence:3}));
 rejects(()=>validateAttributes({...scores,other:0}));
 rejects(()=>resolveCheck({attribute:3,dc:12,rollD20:()=>20}));
 rejects(()=>resolveCheck({attribute:3,dc:13,rollD20:()=>21}));
 for(let n=1;n<=20;n++){const r=resolveCheck({attribute:1,trained:true,dc:13,rollD20:()=>n});assert(r.total===n+3&&r.success===(n>=10),"normal "+n)}
 for(let a=1;a<=20;a++)for(let b=1;b<=20;b++)for(const mode of ["advantage","disadvantage"]){let i=0;const r=resolveCheck({attribute:0,dc:13,mode,rollD20:()=>[a,b][i++]});assert(r.die===(mode==="advantage"?Math.max(a,b):Math.min(a,b)),"dice mode")}
 assert(!resolveCheck({attribute:-1,dc:22,rollD20:()=>20}).success,"natural 20 cannot break rules");
 assert(resolveCheck({attribute:3,trained:true,dc:10,rollD20:()=>1}).natural==="one","natural flag");
 return count;
}
console.log(tests(api)+' assertions passed');
