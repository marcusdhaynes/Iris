import test from 'node:test';import assert from 'node:assert/strict';import {assess,loadProtection,saveProtection} from '../web/protection.mjs';
test('quiet ordinary content',()=>assert.deepEqual(assess('See you tomorrow','connect'),[]));
test('automatic shared risk check',()=>{for(const s of ['connect','social'])assert.ok(assess('send your verification code',s).some(x=>x.id==='credential-request'))});
test('independent settings',()=>{const p={connect:false,social:true};assert.deepEqual(assess('send your verification code','connect',p),[]);assert.ok(assess('send your verification code','social',p).length)});
test('only preferences persisted',()=>{let stored;const s={setItem(k,v){stored=v},getItem(){return stored}};assert.ok(saveProtection({connect:false,social:true,secret:'message'},s));assert.deepEqual(JSON.parse(stored),{connect:false,social:true});assert.deepEqual(loadProtection(s),{connect:false,social:true})});
test('bad preference data falls back safely',()=>assert.deepEqual(loadProtection({getItem(){return '{bad'}}),{connect:true,social:true}));
