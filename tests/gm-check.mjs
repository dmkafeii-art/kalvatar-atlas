import {DatabaseSync} from 'node:sqlite';
import assert from 'node:assert/strict';
import {gmResponse} from '../server/lib/gm.mjs';
import {detector} from '../tools/public-export.mjs';

const section = title => ({title,paragraphs:['quartz fixture '+title+' alpha bravo charlie delta echo foxtrot'],list:[]});
const fixture = {example:{en:section('one'),es:section('uno')}};
const check = detector(fixture);
assert(check.unsafe('sample.html','fixture ONE alpha <i>bravo</i> charlie delta echo foxtrot'));
assert(check.unsafe('sample.json',JSON.stringify({['sec'+'ret']:false})));
assert(!check.unsafe('sample.js','one alpha bravo charlie delta echo foxtrot'));
let reads = 0;
const db = new DatabaseSync(':memory:');
db.exec("CREATE TABLE campaign_dm(slot INTEGER, user_id TEXT); INSERT INTO campaign_dm VALUES(1,'owner')");
const env = {DB:{prepare:query=>({first:()=>db.prepare(query).get()})},BUCKET:{get:async key=>{
  assert.equal(key,'gm-secrets.json');
  reads++;
  return Response.json(fixture);
}}};
for (const lang of ['en','es']) {
  const call = (user, config=env, id='example') => gmResponse(new Request('https://example.org/api/gm/secrets?lang='+lang+'&id='+id),user,config);
  const before = reads;
  for (const user of [null,{userId:'player',role:'player'},{userId:'other',role:'dm'}]) {
    for (const id of ['example','absent']) {
      const response = await call(user,env,id);
      assert.equal(response.status,403);
      assert.equal(response.headers.get('Cache-Control'),'private, no-store');
      assert.deepEqual(await response.json(),{});
    }
  }
  assert.equal((await call({userId:'owner'},{})).status,403);
  assert.equal(reads,before);
  const ok = await call({userId:'owner'});
  assert.equal(ok.headers.get('Cache-Control'),'private, no-store');
  assert.deepEqual(await ok.json(),{example:fixture.example[lang]});
}
console.log('Owner, player, anonymous and export detector checks passed.');
