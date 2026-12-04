// Historical source blobs are supplied by the read-only rehearsal, never substituted into web/.
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
const [earlyPath,laterPath,currentPath]=process.argv.slice(2);
assert.ok(earlyPath&&laterPath&&currentPath,'Expected three exact historical/current module paths');
async function fixture(path){
  const {PcmLane,encodePcmPacket,PCM_SAMPLES}=await import(pathToFileURL(path));
  let now=100;
  const configs=[],events=[];
  const lane=new PcmLane({now:()=>now,onActive:v=>events.push(v)});
  lane.node={port:{postMessage:m=>{if(m.type==='config')configs.push(m);}}};
  lane.peer=true;lane.setQuality(true);
  const pcm=new Float32Array(PCM_SAMPLES);
  for(let n=1;n<=8;n++){now+=6;lane.receive(encodePcmPacket(n,pcm));}
  assert.equal(lane.active,true,'Fixture must first activate real lane logic');
  assert.equal(configs.at(-1).capture,true);
  lane.noteUnderruns(2,false);
  return {lane,configs,events,advance:()=>{now+=5001;},feed:()=>{for(let n=9;n<=16;n++){now+=6;lane.receive(encodePcmPacket(n,pcm));}}};
}
const early=await fixture(earlyPath);
assert.equal(early.lane.active,false);
assert.equal(early.configs.at(-1).capture,false,'Old receive underrun disables healthy capture');
console.log('CONFIRMED historical coupled capture/receive cooldown after injected underrun');
const later=await fixture(laterPath);
assert.equal(later.lane.active,false);
assert.equal(later.configs.at(-1).capture,true,'Later source preserves capture but disables receive below adaptive capacity');
console.log('CONFIRMED historical receive cooldown ignored capacity after injected underrun');
const current=await fixture(currentPath);
assert.equal(current.lane.active,true,'Current source keeps playback active below capacity');
current.lane.noteUnderruns(4,true);
assert.equal(current.lane.active,false);
assert.equal(current.configs.at(-1).capture,true);
current.advance();current.feed();
assert.equal(current.lane.active,true);
assert.deepEqual(current.events,[true,false,true]);
console.log('PASS current unchanged lane: capacity-aware cooldown, outbound capture and recovery');
console.log('Injected transitions prove source-level mechanisms, not the first event in historic browser logs.');
