export const STUN_SERVERS=Object.freeze([{urls:['stun:stun.l.google.com:19302','stun:stun1.l.google.com:19302']},{urls:'stun:stun.cloudflare.com:3478'}]);
export function makeRelay(urls,username,credential,force=false){
 const list=String(urls||'').trim().split(/[\s,]+/).filter(Boolean);
 if(!list.length||list.length>4||list.some(u=>!/^turns?:(?:[a-z0-9.-]+|\[[a-f0-9:]+\])(?::[0-9]{1,5})?(?:\?transport=(?:udp|tcp))?$/i.test(u)||/:(0|[0-9]{6,})(?:\?|$)/.test(u)))throw Error('Enter A Valid TURN Or TURNS Server Address.');
 for(const url of list){const port=url.match(/:(\d+)(?:\?|$)/);if(port&&(+port[1]<1||+port[1]>65535))throw Error('Invalid TURN Port.')}
 if(!String(username||'').trim()||!String(credential||'')||String(username).length>512||String(credential).length>1024)throw Error('Enter Your Relay Username And Password.');
 return {server:{urls:[...new Set(list)],username:String(username),credential:String(credential)},force:!!force}
}
export function voiceIceConfig(relay){return {iceServers:relay?[...STUN_SERVERS,relay.server]:[...STUN_SERVERS],iceTransportPolicy:relay?.force?'relay':'all'}}
export function connectionRoute(reports){let pair;for(const r of reports.values()){if(r.type==='transport'&&r.selectedCandidatePairId)pair=reports.get(r.selectedCandidatePairId)}if(!pair)pair=[...reports.values()].find(r=>r.type==='candidate-pair'&&r.nominated&&r.state==='succeeded');if(!pair)return null;const local=reports.get(pair.localCandidateId),remote=reports.get(pair.remoteCandidateId);if(!local||!remote)return null;return {kind:local.candidateType==='relay'||remote.candidateType==='relay'?'Relay':'Direct',rtt:pair.currentRoundTripTime}}
export async function probeRelay(config,{timeout=10000,Peer=globalThis.RTCPeerConnection}={}){
 if(!config)throw Error('Configure A Relay First.');
 const pc=new Peer({...voiceIceConfig(config),iceTransportPolicy:'relay'});
 try{return await new Promise((resolve,reject)=>{let done=false;const finish=(ok)=>{if(done)return;done=true;clearTimeout(timer);resolve(ok)};const timer=setTimeout(()=>finish(false),timeout);pc.onicecandidate=e=>{if(e.candidate?.type==='relay'||/ typ relay(?: |$)/.test(e.candidate?.candidate||''))finish(true);else if(!e.candidate)finish(false)};pc.createDataChannel('iris-relay-test');pc.createOffer().then(s=>pc.setLocalDescription(s)).catch(e=>{if(!done){done=true;clearTimeout(timer);reject(e)}})})}finally{pc.close()}
}