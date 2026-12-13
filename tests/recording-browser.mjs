process.on('unhandledRejection',e=>{const m=String(e&&e.message||e).replace(/%/g,'%25').replace(/\r/g,'%0D').replace(/\n/g,'%0A');console.log('::error::LAYOUT-FAIL recording-browser '+m.slice(0,600));console.log('::error::LAYOUT-STACK recording-browser '+String(e&&e.stack||'').split('\n').slice(1,5).join(' | ').replace(/%/g,'%25').slice(0,800));process.exit(1)});
console.log('::notice::LAYOUT-START recording-browser');
import {chromium} from 'playwright';import assert from 'node:assert/strict';
const browser=await chromium.launch({headless:true,channel:'chrome',args:['--autoplay-policy=no-user-gesture-required']});
try{
 const page=await browser.newPage();
 await page.goto('http://127.0.0.1:8000/web/');
 const result=await page.evaluate(async()=>{
  const {LocalCallRecorder,listRecordings,loadRecording,deleteRecording}=await import('./call-recording.mjs?v=51');
  const {CallOutput}=await import('./audio-quality.mjs?v=51');
  const context=new AudioContext();await context.resume();
  const local=context.createMediaStreamDestination(),remote=context.createMediaStreamDestination();
  const a=context.createOscillator(),b=context.createOscillator();a.frequency.value=440;b.frequency.value=880;
  const ga=context.createGain(),gb=context.createGain();ga.gain.value=.3;gb.gain.value=.3;a.connect(ga).connect(local);b.connect(gb).connect(remote);a.start();b.start();
  const output=new CallOutput(context);output.attach(remote.stream);output.setGain(0);
  let saved=false;const owner='record-test-account';const recorder=new LocalCallRecorder({context,stream:local.stream,remote:output.input,owner,callId:'test-call',revision:'test-consent',onSaved:()=>saved=true});
  await new Promise(r=>setTimeout(r,1500));await recorder.stop();
  const items=await listRecordings(owner),item=await loadRecording(owner,items[0]?.key),foreign=await loadRecording('different-account',items[0]?.key);
  const decoded=await context.decodeAudioData(await item.blob.arrayBuffer());
  function power(data,f,rate){let x=0,y=0;const start=Math.floor(data.length*.15),end=Math.floor(data.length*.8);for(let i=start;i<end;i++){const t=2*Math.PI*f*i/rate;x+=data[i]*Math.cos(t);y+=data[i]*Math.sin(t)}return Math.hypot(x,y)/(end-start)}
  const left=decoded.getChannelData(0),right=decoded.getChannelData(decoded.numberOfChannels-1);
  const answer={saved,channels:decoded.numberOfChannels,local:power(left,440,decoded.sampleRate),remote:power(right,880,decoded.sampleRate),foreign:!!foreign,bytes:item.blob.size};
  await deleteRecording(owner,item.key);answer.remaining=(await listRecordings(owner)).length;
  a.stop();b.stop();output.close();await context.close();return answer;
 });
 assert.equal(result.saved,true);assert.equal(result.foreign,false);assert.equal(result.remaining,0);assert.ok(result.bytes>1000);
 assert.ok(result.local>.015&&result.remote>.015,JSON.stringify(result));
 console.log('PASS local recording: both audio sources, independent of speaker volume, IndexedDB, owner isolation and deletion',result);
}finally{await browser.close()}
console.log('::notice::LAYOUT-PASS recording-browser');
