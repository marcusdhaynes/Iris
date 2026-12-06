// Use outbound feedback, not incoming loss, to avoid overloading asymmetric links.
export class VoiceBudget {
 constructor(){this.bps=96000;this.floor=Infinity;this.good=0}
 update({rtt,loss,available}){
  if(Number.isFinite(rtt)&&rtt>0)this.floor=Math.min(this.floor,rtt);
  const inflation=Number.isFinite(rtt)&&Number.isFinite(this.floor)?rtt-this.floor:0;
  const severe=inflation>.22||Number.isFinite(loss)&&loss>.12;
  const congested=severe||inflation>.06||Number.isFinite(loss)&&loss>.03;
  const cap=Number.isFinite(available)&&available>0?Math.max(12000,Math.floor((available*.65-24000)/4000)*4000):96000;
  let next=Math.min(this.bps,cap,96000);
  if(congested){next=Math.min(next,Math.max(12000,Math.floor(this.bps*(severe?.45:.70)/4000)*4000));this.good=0}
  else if(++this.good>=10){next=Math.min(96000,cap,this.bps+4000);this.good=0}
  this.bps=Math.max(12000,next);return this.bps;
 }
}
export function freshBatch(frames,{roundTrip=0,baselineRtt=0,lastSeq=0,maxAge=150}={}){
 if(!Array.isArray(frames)||roundTrip>Math.min(1500,Math.max(maxAge,baselineRtt+maxAge)))return [];
 const valid=frames.filter(f=>Number.isSafeInteger(f?.seq)&&f.seq>lastSeq);
 // A long response can contain a burst; only the newest packet is worth playing.
 return valid.sort((a,b)=>a.seq-b.seq).slice(-1);
}
export class LiveClock {
 constructor(){this.floor=Infinity;this.last=-1;this.lastAt=0}
 accept(seq,now,duration=50){if(!Number.isSafeInteger(seq)||seq<=this.last||!Number.isFinite(now))return false;
  // Relative clock: network delay inflation, not absolute one-way delay.
  if(this.lastAt&&now-this.lastAt>3000)this.floor=Infinity;
  const offset=now-seq*duration;this.floor=Math.min(this.floor+.002*Math.max(0,now-this.lastAt),offset);
  this.last=seq;this.lastAt=now;return offset-this.floor<=150;
 }
 reset(){this.floor=Infinity;this.last=-1;this.lastAt=0}
}
const budgets=new WeakMap();
export async function adaptSender(pc,reports){let state=budgets.get(pc);if(!state){state={budget:new VoiceBudget(),busy:false,applied:96000,pair:''};budgets.set(pc,state)}if(state.busy)return state.applied;
 let pair,remote;for(const r of reports.values()){if(r.type==='transport'&&r.selectedCandidatePairId)pair=reports.get(r.selectedCandidatePairId);if(r.type==='remote-inbound-rtp'&&(r.kind==='audio'||r.mediaType==='audio'))remote=r}
 if(!pair)return state.applied;if(state.pair!==pair.id){state.pair=pair.id;state.budget.floor=Infinity;state.budget.good=0;state.applied=null}
 const target=state.budget.update({rtt:pair.currentRoundTripTime,loss:remote?.fractionLost,available:pair.availableOutgoingBitrate});if(target===state.applied)return state.applied;
 state.busy=true;try{for(const sender of pc.getSenders()){if(sender.track?.kind!=='audio')continue;const p=sender.getParameters();if(!p.encodings?.length)continue;for(const e of p.encodings){e.maxBitrate=target;e.priority='high';if('networkPriority'in e)e.networkPriority='high'}await sender.setParameters(p);state.applied=target}}catch{}finally{state.busy=false}return state.applied;
}

// Fast PCM fallback is expensive. Use the existing wire-compatible 12 kHz profile when
// the link is unstable; only upgrade after sustained healthy exchanges.
export class FallbackQuality {
 constructor(){this.fast=false;this.good=0;this.bad=0;this.floor=Infinity}
 update({rtt,peerFast=false,failed=false,available=Infinity}={}){
  if(Number.isFinite(rtt)&&rtt>=0)this.floor=Math.min(this.floor,rtt);
  const bad=failed||!peerFast||(Number.isFinite(available)&&available<550000)||rtt>Math.max(350,this.floor+150);
  if(bad){this.good=0;if(++this.bad>=2||failed||!peerFast)this.fast=false}
  else {this.bad=0;if(++this.good>=4)this.fast=true}
  return this.fast?48000:12000
 }
}
export function fallbackFrames(frames,lastSeq,limit=5){return Array.isArray(frames)?frames.filter(f=>Number.isSafeInteger(f?.seq)&&f.seq>lastSeq).sort((a,b)=>a.seq-b.seq).slice(-limit):[]}
