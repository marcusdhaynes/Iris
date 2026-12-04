import assert from 'node:assert/strict';
import test from 'node:test';
import {setTimeout as delay} from 'node:timers/promises';
import {waitForReady,httpsFramesReady} from './wait-for-ready.mjs';

test('async false is not mistaken for a truthy promise', async()=>{
  let calls=0;
  assert.equal(await waitForReady(async()=>++calls===3,{intervalMs:1}),true);
  assert.equal(calls,3);
});
test('already ready requires exactly one evaluation',async()=>{
  let calls=0;
  await waitForReady(async()=>{calls++;return true;});
  assert.equal(calls,1);
});
test('truthy non-boolean values do not qualify',async()=>{
  let calls=0;
  await waitForReady(async()=>++calls===3?true:'not ready',{intervalMs:1});
  assert.equal(calls,3);
});
test('slow checks never overlap',async()=>{
  let active=0,calls=0;
  await waitForReady(async()=>{assert.equal(++active,1);await delay(5);active--;return ++calls===3;},{intervalMs:1});
  assert.equal(calls,3);
});
test('persistent false times out',async()=>{
  await assert.rejects(waitForReady(async()=>false,{timeoutMs:30,intervalMs:2,label:'cache'}),/cache timed out/);
});
test('hung predicate times out without starting another check',async()=>{
  let calls=0;
  await assert.rejects(waitForReady(()=>{calls++;return new Promise(()=>{});},{timeoutMs:30,intervalMs:2}),/timed out/);
  assert.equal(calls,1);
});
test('permanent predicate errors fail without retry',async()=>{
  let calls=0;
  await assert.rejects(waitForReady(async()=>{calls++;throw new Error('invalid content');}),/invalid content/);
  assert.equal(calls,1);
});
test('invalid timings are rejected',async()=>{
  await assert.rejects(waitForReady(()=>true,{timeoutMs:0}),RangeError);
  await assert.rejects(waitForReady(()=>true,{intervalMs:-1}),RangeError);
});

test('fallback readiness requires both positive acknowledgements and fast frames',()=>{
  const a={ack:0,frames:[{rate:48000}]}, b={ack:1,frames:[{rate:24000}]};
  const lanes=new Map([['a',a]]);
  assert.equal(httpsFramesReady(lanes),false);
  lanes.set('b',b);
  assert.equal(httpsFramesReady(lanes),false);
  a.ack=1;
  assert.equal(httpsFramesReady(lanes),false);
  b.frames.push({rate:48000});
  assert.equal(httpsFramesReady(lanes),true);
  lanes.set('unexpected',b);
  assert.equal(httpsFramesReady(lanes),false);
});
test('fallback readiness awaits actual delayed acknowledgement',async()=>{
  const a={ack:0,frames:[]}, b={ack:1,frames:[{rate:48000}]};
  const lanes=new Map([['a',a],['b',b]]);
  let calls=0;
  await waitForReady(()=>{if(++calls===3){a.ack=2;a.frames.push({rate:48000});}return httpsFramesReady(lanes);},{timeoutMs:100,intervalMs:1});
  assert.equal(calls,3);
});
test('fallback readiness rejects absent acknowledgements after the bound',async()=>{
  const lanes=new Map([['a',{ack:0,frames:[{rate:48000}]}],['b',{ack:1,frames:[{rate:48000}]}]]);
  await assert.rejects(waitForReady(()=>httpsFramesReady(lanes),{timeoutMs:30,intervalMs:2,label:'fallback acknowledgements'}),/fallback acknowledgements timed out/);
});
