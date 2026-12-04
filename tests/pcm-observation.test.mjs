import test from 'node:test';
import assert from 'node:assert/strict';
import {MessageChannel} from 'node:worker_threads';
import {waitForAudioClock,requestPcmStats} from './pcm-observation.mjs';

test('observation follows actual audio clock, not elapsed wall time',async()=>{
  const context={currentTime:0};
  const timer=setTimeout(()=>{context.currentTime=5.7;},15);
  try{await waitForAudioClock(context,5.7,{timeoutMs:200,intervalMs:2});assert.equal(context.currentTime,5.7);}finally{clearTimeout(timer);}
});
test('stalled observation clock fails within its bound',async()=>{
  await assert.rejects(waitForAudioClock({currentTime:0},1,{timeoutMs:25,intervalMs:2}),/scheduled deadline/);
});
test('actual message port ignores unrelated messages and observes stats',async()=>{
  const {port1,port2}=new MessageChannel();
  try{port1.onmessage=()=>{};port2.onmessage=e=>{assert.equal(e.data.type,'stats');port2.postMessage({type:'other'});port2.postMessage({type:'stats',underruns:2});};assert.deepEqual(await requestPcmStats(port1,500),{type:'stats',underruns:2});}finally{port1.close();port2.close();}
});
test('missing stats response rejects instead of accepting stale data',async()=>{
  const {port1,port2}=new MessageChannel();
  try{port1.onmessage=()=>{};await assert.rejects(requestPcmStats(port1,25),/timed out/);}finally{port1.close();port2.close();}
});
test('stats listener is removed after response, timeout, and send failure',async()=>{
  for(const mode of ['response','timeout','error']){
    let handler;
    const port={addEventListener:(name,fn)=>{assert.equal(name,'message');handler=fn;},removeEventListener:(name,fn)=>{assert.equal(name,'message');assert.equal(fn,handler);handler=null;},postMessage:()=>{if(mode==='response')handler({data:{type:'stats'}});if(mode==='error')throw Error('closed');}};
    if(mode==='response')await requestPcmStats(port,100);
    else await assert.rejects(requestPcmStats(port,25),mode==='error'?/closed/:/timed out/);
    assert.equal(handler,null);
  }
});
