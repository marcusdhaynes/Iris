import assert from 'node:assert/strict';
import test from 'node:test';
import {setTimeout as delay} from 'node:timers/promises';
import {waitForReady} from './wait-for-ready.mjs';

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
