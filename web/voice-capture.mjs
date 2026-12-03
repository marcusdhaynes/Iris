// Audio-thread packet assembly: one message per complete frame, not per render quantum.
export const FRAME_SAMPLES=2400;
export const encodeSample=x=>{x=Math.max(-1,Math.min(1,x));return Math.round(127.5*(1+Math.sign(x)*Math.log1p(255*Math.abs(x))/Math.log(256)))};
export const quantumTailMs=(sample,quantum)=>((quantum-sample%quantum)%quantum)/48;
export const lowLeadMs=jitter=>Math.max(4,Math.min(16,4+Math.max(0,jitter)*1.5));
export function scheduledStart(now,next,lead){return next>=now+.002?next:now+lead/1000}
export class CaptureFramer{
 constructor(emit){this.emit=emit;this.configure({rate:12000,enabled:false,muted:false,version:0})}
 configure({rate,enabled,muted,version}){this.rate=rate===48000?48000:12000;this.enabled=!!enabled;this.muted=!!muted;this.version=version;this.phase=0;this.offset=0;this.previous=0;this.frame=new Uint8Array(FRAME_SAMPLES)}
 capture(samples,sourceRate){if(!this.enabled||!samples||!Number.isFinite(sourceRate)||sourceRate<8000||sourceRate>192000)return;for(const value of samples){this.phase+=this.rate;while(this.phase>=sourceRate){this.phase-=sourceRate;const fraction=1-this.phase/this.rate;this.frame[this.offset++]=encodeSample(this.muted?0:this.previous+fraction*(value-this.previous));if(this.offset===FRAME_SAMPLES){const frame=this.frame;this.frame=new Uint8Array(FRAME_SAMPLES);this.offset=0;this.emit(frame,this.rate,this.version)}}this.previous=value}}
}
const modules=new WeakMap();
export function warmVoiceCapture(context){if(!context?.audioWorklet)return Promise.resolve(false);let ready=modules.get(context);if(!ready){ready=context.audioWorklet.addModule(new URL('./voice-capture.mjs?v=40',import.meta.url).href).then(()=>true).catch(()=>{modules.delete(context);return false});modules.set(context,ready)}return ready}
if(typeof AudioWorkletProcessor!=='undefined'&&typeof registerProcessor==='function'){
 class IrisVoiceCapture extends AudioWorkletProcessor{
  constructor(){super();this.framer=new CaptureFramer((frame,rate,version)=>this.port.postMessage({frame,rate,version},[frame.buffer]));this.port.onmessage=e=>this.framer.configure(e.data)}
  process(inputs){const samples=inputs[0]?.[0];if(samples)this.framer.capture(samples,sampleRate);return true}
 }
 registerProcessor('iris-voice-capture',IrisVoiceCapture)
}
