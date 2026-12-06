// Bounded adaptive playout for the encrypted PCM fallback. Never synthesize words.
export class SpeechPlayout {
 constructor(){this.reset()}
 reset(){this.rate=0;this.seq=0;this.at=0;this.jitter=0;this.good=0;this.lead=0}
 observe(seq,rate,now){
  const duration=2400000/rate,changed=this.rate!==rate,delta=seq-this.seq,elapsed=now-this.at;
  if(changed||!this.seq||elapsed>2000||delta<=0){this.rate=rate;this.seq=seq;this.at=now;this.jitter=0;this.lead=rate===48000?25:55;this.good=0;return this.lead}
  const deviation=Math.min(350,Math.abs(elapsed-delta*duration));this.jitter=.82*this.jitter+.18*deviation;
  const wanted=Math.min(rate===48000?180:260,Math.max(rate===48000?25:55,15+3*this.jitter+(delta>1?25:0)));
  if(wanted>this.lead){this.lead=wanted;this.good=0}else if(++this.good>=8){this.lead=Math.max(wanted,this.lead-10);this.good=0}
  this.seq=seq;this.at=now;return this.lead;
 }
 budget(rate){return (rate===48000?Math.max(160,this.lead+110):Math.max(480,this.lead+400))/1000}
}
export function playbackSpeed(queued,lead,rate){const target=lead/1000;return queued>target+(rate===48000?.10:.25)?1.035:1}
export function fadeEdges(samples,rate,previous=null){const length=Math.min(samples.length,Math.max(1,Math.round(rate*.004)));for(let i=0;i<length;i++){const mix=(i+1)/length;samples[i]=(previous??0)*(1-mix)+samples[i]*mix}return samples}
export function usableFallbackBatch(frames,after,limit=5){if(!Array.isArray(frames))return [];const unique=new Map();for(const f of frames)if(Number.isSafeInteger(f?.seq)&&f.seq>after&&!unique.has(f.seq))unique.set(f.seq,f);return [...unique.values()].sort((a,b)=>a.seq-b.seq).slice(-limit)}
export function handoffNeeded({state,age,loss=0,jitter=0}){return state==='failed'||state==='disconnected'||age>1800||loss>=15||jitter>=.09}

// Defer nonessential background requests during a weak call, never user sends or realtime events.
export function backgroundSyncDelay(active,weak,normal){return active&&weak?Math.max(normal,8000):normal}
