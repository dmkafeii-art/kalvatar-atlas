// Draft solo RPG mechanics; not official Atlas canon. No model/network/storage access.
export const RULES_VERSION = 1;
const ATTRIBUTES = Object.freeze(["might","finesse","endurance","intellect","insight","presence"]);
const MODIFIERS = Object.freeze([-1,0,1,1,2,3]);
const DIFFICULTIES = Object.freeze([10,13,16,19,22]);
export { ATTRIBUTES, MODIFIERS, DIFFICULTIES };
export function validateAttributes(scores){
  if(!scores||typeof scores!=="object"||Array.isArray(scores)||Object.keys(scores).length!==ATTRIBUTES.length||!ATTRIBUTES.every(k=>Object.hasOwn(scores,k)&&Number.isInteger(scores[k])))throw new TypeError("Invalid attributes");
  const values=ATTRIBUTES.map(k=>scores[k]).sort((a,b)=>a-b);
  if(values.some((v,i)=>v!==MODIFIERS[i]))throw new RangeError("Invalid modifier allocation");
  return Object.freeze(Object.fromEntries(ATTRIBUTES.map(k=>[k,scores[k]])));
}
export function resolveCheck({attribute,trained=false,proficiency,practice=0,dc,mode="normal",rollD20}){
  const advanced=proficiency!==undefined;
  if((advanced?(!Number.isInteger(attribute)||attribute< -5||attribute>10||!Number.isInteger(proficiency)||proficiency<0||proficiency>6):!MODIFIERS.includes(attribute))||typeof trained!=="boolean"||!DIFFICULTIES.includes(dc)||!["normal","advantage","disadvantage"].includes(mode)||typeof rollD20!=="function"||![0,1,2].includes(practice))throw new TypeError("Invalid check");
  const dice=Array.from({length:mode==="normal"?1:2},()=>{const n=rollD20();if(!Number.isInteger(n)||n<1||n>20)throw new RangeError("Invalid d20");return n});
  const die=mode==="advantage"?Math.max(...dice):Math.min(...dice);
  const modifier=attribute+(advanced?proficiency:(trained?2:0))+practice,total=die+modifier;
  return Object.freeze({dice:Object.freeze(dice),die,modifier,dc,mode,total,success:total>=dc,natural:die===1?"one":die===20?"twenty":null});
}
// Exact check probability from the server-owned total modifier. Nat 20 is not an automatic success.
export function checkProbability(modifier, dc, mode = "normal", advanced=false) {
  if (!Number.isInteger(modifier) || modifier < (advanced?-5:-1) || modifier > (advanced?18:7) || !DIFFICULTIES.includes(dc) || !["normal","advantage","disadvantage"].includes(mode)) throw new TypeError("Invalid check");
  const wins=Math.max(0,Math.min(20,21+modifier-dc));
  if(mode==="advantage")return (400-(20-wins)**2)/400;
  if(mode==="disadvantage")return wins**2/400;
  return wins/20;
}
export function secureD20(){
  const buffer=new Uint32Array(1);
  do{crypto.getRandomValues(buffer)}while(buffer[0]>=4294967280);
  return 1+(buffer[0]%20);
}
