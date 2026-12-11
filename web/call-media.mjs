// Device-local call screening and outgoing audio; no audio uploads or extraction.
const uuid=/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;
const key=owner=>'iris.callScreen.v1:'+owner;
export function screening(owner,storage=globalThis.localStorage){try{if(!uuid.test(owner))return {friendsOnly:false,blocked:{}};const p=JSON.parse(storage.getItem(key(owner))||'{}');return {friendsOnly:p.friendsOnly===true,blocked:Object.fromEntries(Object.entries(p.blocked||{}).filter(([id,label])=>uuid.test(id)&&typeof label==='string'))}}catch{return {friendsOnly:false,blocked:{}}}}
export function saveScreening(owner,p,storage=globalThis.localStorage){if(!uuid.test(owner))return false;try{storage.setItem(key(owner),JSON.stringify(p));return true}catch{return false}}
export function setBlocked(owner,id,label,blocked,storage=globalThis.localStorage){if(!uuid.test(id))return false;const p=screening(owner,storage);if(blocked)p.blocked[id]=String(label||id).slice(0,120);else delete p.blocked[id];return saveScreening(owner,p,storage)}
export function callerFromHistory(history,ring){const matches=history?.calls?.filter(c=>c.id===ring.id&&c.direction==='incoming');if(matches?.length!==1||!uuid.test(matches[0].peer))return null;const id=matches[0].peer;return {id,friend:history.peers?.find(p=>p.id===id)?.friend==='accepted'}}
export function shouldBlockCaller(p,caller){return !!caller&&(Object.hasOwn(p.blocked,caller.id)||(p.friendsOnly&&!caller.friend))}
export function youtubeUrl(value){try{const u=new URL(value);if(u.protocol!=='https:'||u.username||u.password||!['youtube.com','www.youtube.com','m.youtube.com','youtu.be'].includes(u.hostname))return '';return u.href}catch{return ''}}
const queued=new Map();
export function queueCallFile(owner,file){if(!uuid.test(owner))return false;if(file)queued.set(owner,file);else queued.delete(owner);return true}
export function queuedCallFile(owner){return queued.get(owner)}
export function takeCallFile(owner){const f=queued.get(owner);queued.delete(owner);return f}
export class CallMediaMixer{
 constructor(context,mic){this.context=context;this.destination=context.createMediaStreamDestination();this.micGain=context.createGain();this.mediaGain=context.createGain();this.micGain.gain.value=0.7;this.mediaGain.gain.value=0.7;this.limiter=context.createDynamicsCompressor();this.limiter.threshold.value=-3;this.limiter.knee.value=0;this.limiter.ratio.value=20;this.micGain.connect(this.limiter);this.mediaGain.connect(this.limiter);this.limiter.connect(this.destination);this.stream=this.destination.stream;this.attachMic(mic);this.epoch=0;this.closed=false}
 attachMic(stream){this.mic?.disconnect();this.mic=this.context.createMediaStreamSource(stream);this.mic.connect(this.micGain)}
 volume(value){this.mediaGain.gain.value=Math.max(0,Math.min(1,Number(value)||0))}
 micEnabled(enabled){this.micGain.gain.value=enabled?0.7:0}
 stop(){this.epoch++;if(this.source){try{this.source.stop?.()}catch{}try{this.source.disconnect()}catch{}this.source=null}this.shared?.getTracks().forEach(t=>t.stop());this.shared=null}
 async playFile(file,onEnd=()=>{}){if(!file||file.size>50*1024*1024)throw Error('Choose an audio file under 50 MB.');this.stop();const epoch=this.epoch;const data=await file.arrayBuffer();const buffer=await this.context.decodeAudioData(data);if(this.closed||epoch!==this.epoch)return false;await this.context.resume();if(this.closed||epoch!==this.epoch)return false;const source=this.context.createBufferSource();source.buffer=buffer;source.connect(this.mediaGain);this.source=source;source.onended=()=>{if(this.source===source){this.stop();onEnd()}};source.start();return true}
 share(stream,onEnd=()=>{}){this.stop();if(this.closed||!stream.getAudioTracks().length||stream.getVideoTracks()[0]?.getSettings().displaySurface!=='browser'){stream.getTracks().forEach(t=>t.stop());throw Error('Select a browser tab and enable Share tab audio.')}this.shared=stream;this.source=this.context.createMediaStreamSource(stream);this.source.connect(this.mediaGain);for(const track of stream.getTracks())track.addEventListener('ended',()=>{if(this.shared===stream){this.stop();onEnd()}},{once:true})}
 close(){if(this.closed)return;this.closed=true;this.stop();this.mic?.disconnect();this.micGain.disconnect();this.mediaGain.disconnect();this.limiter.disconnect();this.stream.getTracks().forEach(t=>t.stop())}
}
