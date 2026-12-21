import assert from 'node:assert/strict';
import { planLocalRoute } from '../server/lib/local-route-plan.mjs';
const graph = new Map([
  ['bank', ['square']], ['square', ['bank', 'market']],
  ['market', ['square', 'tailor']], ['tailor', []], ['isolated', []]
]);
const neighbors = id => graph.get(id);
assert.deepEqual(planLocalRoute('bank', 'tailor', neighbors), ['square','market','tailor']);
assert.deepEqual(planLocalRoute('bank', 'bank', neighbors), []);
assert.equal(planLocalRoute('bank', 'isolated', neighbors), null);
assert.equal(planLocalRoute('tailor', 'bank', neighbors), null);
assert.deepEqual(planLocalRoute('bank', 'square', neighbors), ['square']);
assert.throws(() => planLocalRoute(null, 'bank', neighbors), TypeError);
console.log('Local route planner: six assertions passed');
