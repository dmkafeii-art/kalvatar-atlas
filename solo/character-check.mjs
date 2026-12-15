import { createCharacter, skillCheck, DEFAULT_ATTRIBUTES, PROFESSIONS, SKILLS, DEATH_MODES } from './character.mjs';
import { ATTRIBUTES } from './rules.mjs';
function runCharacterChecks(){
 let count=0;const assert=(ok,label)=>{if(!ok)throw Error(label);count++};const reject=(fn,label)=>{let failed=false;try{fn()}catch{failed=true}assert(failed,label)};
 const base={name:'  Test  ',ancestry:'Human',pronouns:'',appearance:'',profession:'scholar',customProfession:'',background:'commoner',customBackground:'',bio:'Test story',goal:'Explore',deathMode:'consequences',attributes:DEFAULT_ATTRIBUTES};
 const c=createCharacter(base);
 assert(c.name==='Test','trim name');
 assert(c.sex==='unspecified'&&c.orientation==='unspecified','legacy identity defaults');
 assert(createCharacter({...base,sex:'female',orientation:'bi'}).orientation==='bi','optional identity retained');
 reject(()=>createCharacter({...base,sex:'invalid'}),'invalid sex');
 reject(()=>createCharacter({...base,orientation:'invalid'}),'invalid orientation');
 assert(c.trained.includes('investigation'),'training');
 assert(skillCheck(c,'investigation',{rollD20:()=>9}).success,'trained success');
 assert(!skillCheck(c,'persuasion',{rollD20:()=>13}).success,'presence failure');
 assert(skillCheck(c,'investigation',{rollD20:()=>1}).total===5,'natural one no extra bonus');
 assert(createCharacter({...base,trained:['persuasion']}).trained.join(',')===c.trained.join(','),'reject forged training');
 assert(createCharacter({...base,profession:'custom',customProfession:'Cartographer'}).trained.length===0,'custom training');
 assert(createCharacter({...base,background:'custom',customBackground:'Island exile'}).customBackground==='Island exile','custom background');
 assert(Object.keys(c.attributes).length===ATTRIBUTES.length,'all attributes');
 assert(createCharacter({...base,appearance:'<script>test</script>'}).appearance==='<script>test</script>','preserve text, UI must render as text');
 for(const profession of Object.keys(PROFESSIONS))for(const deathMode of Object.keys(DEATH_MODES)){
  const p=createCharacter({...base,profession,deathMode,customProfession:'Custom trade'});
  assert(p.deathMode===deathMode,'death preference');
  for(const skill of Object.keys(SKILLS)){
    const result=skillCheck(p,skill,{rollD20:()=>10});
    assert(result.modifier===p.attributes[SKILLS[skill].attribute]+(p.trained.includes(skill)?2:0),'skill modifier');
  }
 }
 for(const bad of [{name:''},{ancestry:''},{name:'x'.repeat(61)},{profession:'__proto__'},{deathMode:'unknown'},{background:'unknown'},{profession:'custom',customProfession:''},{background:'custom',customBackground:''},{attributes:{...DEFAULT_ATTRIBUTES,might:3}},{bio:'x'.repeat(1601)}])reject(()=>createCharacter({...base,...bad}),'invalid '+Object.keys(bad)[0]);
 reject(()=>skillCheck(c,'__proto__'),'invalid skill');
 assert(JSON.stringify(createCharacter(JSON.parse(JSON.stringify(c))))===JSON.stringify(c),'roundtrip');
 return count;
}
console.log(runCharacterChecks()+' character assertions passed');
