// Open Relay publishes this static-auth secret for interoperable TURN clients.
// This public service is best-effort; it is not a private Iris credential or SLA.
export const STUN=[{urls:['stun:stun.l.google.com:19302','stun:stun1.l.google.com:19302']},{urls:'stun:stun.cloudflare.com:3478'}];
export const RELAY_HOST='staticauth.openrelay.metered.ca';
export async function voiceIceServers({now=Date.now(),id=globalThis.crypto.randomUUID(),subtle=globalThis.crypto.subtle}={}){
 const username=Math.floor(now/1000+3600)+':iris-'+id;
 const key=await subtle.importKey('raw',new TextEncoder().encode('openrelayprojectsecret'),{name:'HMAC',hash:'SHA-1'},false,['sign']);
 const bytes=new Uint8Array(await subtle.sign('HMAC',key,new TextEncoder().encode(username)));
 const credential=btoa(String.fromCharCode(...bytes));
 return [...STUN,{urls:['turn:'+RELAY_HOST+':80?transport=udp','turn:'+RELAY_HOST+':80?transport=tcp','turn:'+RELAY_HOST+':443?transport=tcp','turns:'+RELAY_HOST+':443?transport=tcp'],username,credential}];
}
export function transportState(pc){
 const state=pc.connectionState;if(state&&state!=='new')return state;
 const ice=pc.iceConnectionState;
 return ice==='completed'||ice==='connected'?'connected':ice==='checking'?'connecting':ice||state||'new';
}
export function candidateCounts(values=[]){const counts={host:0,srflx:0,prflx:0,relay:0};for(const v of values){const type=v?.candidate?.match(/ typ (host|srflx|prflx|relay)(?: |$)/)?.[1];if(type)counts[type]++}return counts}
export function routeType(stats){for(const r of stats.values()){if(r.type!=='transport'||!r.selectedCandidatePairId)continue;const p=stats.get(r.selectedCandidatePairId);if(!p)continue;return stats.get(p.localCandidateId)?.candidateType==='relay'||stats.get(p.remoteCandidateId)?.candidateType==='relay'?'Relay':'Direct'}return ''}
