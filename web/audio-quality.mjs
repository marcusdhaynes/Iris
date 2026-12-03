export const MAX_GAIN=600;
export const clampGain=v=>Number.isFinite(+v)?Math.max(0,Math.min(MAX_GAIN,+v)):1;
export function volumeFromSlider(v){v=Math.max(0,Math.min(1000,+v||0));return v<=100?v/100:Math.pow(600,(v-100)/900)}
export function sliderFromVolume(v){v=clampGain(v);return v<=1?Math.round(v*100):Math.round(100+900*Math.log(v)/Math.log(600))}
export function gainLabel(v){v=clampGain(v);return (v<10?Number(v.toFixed(2)):Math.round(v))+'×'}
export function limitSample(x){const magnitude=Math.abs(x);return Math.sign(x)*(magnitude<=.65?magnitude:Math.min(.9,.65+.25*Math.tanh((magnitude-.65)/.25)))}
export function microphoneConstraints({noise=false,echo=true,deviceId=''}={}){return {echoCancellation:echo,noiseSuppression:noise,autoGainControl:false,sampleRate:{ideal:48000},sampleSize:{ideal:16},channelCount:{ideal:1},latency:{ideal:.01},...(deviceId?{deviceId:{exact:deviceId}}:{})}}
export class CallOutput{
 constructor(context){this.context=context;this.gain=context.createGain();this.limiter=context.createWaveShaper();const curve=new Float32Array(8193);for(let i=0;i<curve.length;i++)curve[i]=limitSample(i/(curve.length-1)*2-1);this.limiter.curve=curve;this.limiter.oversample='none';this.gain.gain.value=1;this.gain.connect(this.limiter);this.limiter.connect(context.destination)}
 attach(stream){this.detach();this.source=this.context.createMediaStreamSource(stream);this.source.connect(this.gain)}
 detach(){this.source?.disconnect();this.source=null}
 setGain(value){const t=this.context.currentTime,p=this.gain.gain;p.cancelScheduledValues(t);p.setTargetAtTime(clampGain(value),t,.045)}
 close(){this.detach();this.gain.disconnect();this.limiter.disconnect()}
}
export function preferOpus(sdp){const parts=sdp.split(/(?=^m=)/m);return parts.map(section=>{if(!section.startsWith('m=audio '))return section;const match=section.match(/^a=rtpmap:(\d+) opus\/48000(?:\/2)?\r?$/mi);if(!match)return section;const payload=match[1],pattern=new RegExp('^a=fmtp:'+payload+' ([^\\r\\n]*)','m');const edit=params=>{const map=new Map(params.split(';').map(s=>s.trim().split('=')).filter(p=>p[0]));map.set('maxaveragebitrate','96000');map.set('useinbandfec','1');map.set('usedtx','0');return [...map].map(([k,v])=>v===undefined?k:k+'='+v).join(';')};if(pattern.test(section))return section.replace(pattern,(_m,p)=>'a=fmtp:'+payload+' '+edit(p));return section.replace(match[0],match[0].replace(/\r$/,'')+'\r\n'+'a=fmtp:'+payload+' '+edit('')+(match[0].endsWith('\r')?'\r':''))}).join('')}
export async function tuneVoicePeer(pc){for(const receiver of pc.getReceivers()){if(receiver.track?.kind==='audio'&&'jitterBufferTarget' in receiver)try{receiver.jitterBufferTarget=10}catch{}}for(const sender of pc.getSenders()){if(sender.track?.kind!=='audio')continue;try{const p=sender.getParameters();if(!p.encodings?.length)continue;for(const encoding of p.encodings){encoding.maxBitrate=96000;encoding.priority='high';if('networkPriority'in encoding)encoding.networkPriority='high'}await sender.setParameters(p)}catch{}}}
