import assert from 'node:assert/strict';
import { doorIds, doorRollLabels, resolveDoorRoll, rollDoor } from '../eight-doors-rolls.mjs';
import { byId, es } from '../tools/world-data/common.mjs';
import { secretRuns } from '../tools/world-data/check-helpers.mjs';

const overview = byId['eight-doors'];
assert.equal(doorIds.length, 8);
assert.deepEqual(doorIds, overview.related.slice(0, 8));
const fields = Object.keys(doorRollLabels);
assert.deepEqual(fields, ['floor', 'room', 'find', 'turn']);

const ideas = [];
for (const door of doorIds) {
 assert.equal(byId[door]?.category, 'place');
 assert.ok(byId[door].summary && es[door]?.summary, door+' needs a public summary in both languages');
 for (const field of fields) {
  const results = [];
  for (let number = 1; number <= 4; number++) {
   const key = door+'/'+field+'/'+number;
   const roll = resolveDoorRoll(key);
   assert.equal(roll?.door, door);
   assert.deepEqual(roll.label, doorRollLabels[field]);
   assert.equal(roll.text.length, 2);
   assert.ok(roll.text.every(text => typeof text === 'string' && text.trim()));
   assert.notEqual(roll.text[0], roll.text[1], key+' needs its Spanish translation');
   results.push(roll.text);
   const rerolled = rollDoor(door,field,key);
   assert.notEqual(rerolled, key);
   assert.equal(resolveDoorRoll(rerolled)?.door, door);
   assert.deepEqual(resolveDoorRoll(rerolled)?.label, roll.label);
  }
  for (const locale of [0, 1]) {
   assert.equal(new Set(results.map(text => text[locale])).size, 4, door+'/'+field+' has duplicate prompts');
  }
  ideas.push(...results);
 }
}

for (const key of ['unmapped-door/floor/1','last-hall/room/0','last-hall/room/5','last-hall/room/length','last-hall/room/1/','last-hall/constructor/1']) {
 assert.equal(resolveDoorRoll(key), null, key);
}

const {compared,leaks} = secretRuns(ideas);
assert.ok(compared > 0);
assert.deepEqual(leaks, [], 'authored table prompts should contain only public-lore themes');
console.log(ideas.length+' bilingual suggestions, eight Atlas references, and stable handout keys passed.');
