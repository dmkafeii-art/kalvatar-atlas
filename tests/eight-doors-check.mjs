import assert from 'node:assert/strict';
import { doorIds, doorRollLabels, resolveDoorRoll, rollDoor } from '../eight-doors-rolls.mjs';
import { dungeonHandout, generateDoorDungeon } from '../eight-doors-dungeon.mjs';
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

for (const door of doorIds) {
 for (const depth of [2,3]) {
  const dungeon = generateDoorDungeon(door,depth,()=>0);
  assert.deepEqual(dungeon,generateDoorDungeon(door,depth,()=>0));
  const {floors,edges,route,shortcut,retreat,quickRetreat} = dungeon;
  const rooms = floors.flatMap(floor => floor.rooms);
  assert.deepEqual(rooms.map(room => room.id),Array.from({length:depth*3},(_,index)=>index+1));
  assert.equal(route[0],1);
  assert.equal(route.at(-1),rooms.at(-1).id);
  assert.equal(quickRetreat[0],route.at(-1));
  assert.equal(quickRetreat.at(-1),1);
  assert.ok(quickRetreat.length<retreat.length);
  assert.ok(rooms.every(room => edges.some(edge => edge.includes(room.id))));
  const wayExists=(a,b,paths)=>paths.some(edge => edge.includes(a)&&edge.includes(b));
  assert.ok(route.slice(1).every((id,i)=>wayExists(id,route[i],edges)));
  assert.ok(quickRetreat.slice(1).every((id,i)=>wayExists(id,quickRetreat[i],[...edges,shortcut])));
  assert.equal(new Set(floors.map(floor=>floor.description[0])).size,depth);
  assert.equal(new Set(floors.map(floor=>floor.rooms[1].text[0])).size,depth);
  for (const [entry,index] of [[byId[door],0],[es[door],1]]) {
   const handout = dungeonHandout(dungeon,entry.title,'https://example.test/#entry/'+door,(...pair)=>pair[index]);
   assert.ok(handout.includes(entry.title));
   assert.ok(handout.includes(dungeon.turn[index]));
   assert.ok(handout.includes(retreat.join(' → ')));
   assert.equal((handout.match(/^### /gm)||[]).length,rooms.length);
  }
 }
}
assert.equal(generateDoorDungeon('invalid-entry'),null);

const {compared,leaks} = secretRuns(ideas);
assert.ok(compared > 0);
assert.deepEqual(leaks, [], 'authored table prompts should contain only public-lore themes');
console.log(ideas.length+' bilingual suggestions, eight Atlas references, stable handout keys and connected whole dungeons passed.');
