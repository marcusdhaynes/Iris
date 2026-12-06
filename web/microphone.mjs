// Capture only in response to a call/answer or an explicit microphone test.
export const nativeMicrophone=()=>!!globalThis.IrisNativeMicrophone;
let nativeState='unknown';
export const microphoneState=()=>nativeState;
if(typeof window!=='undefined')window.addEventListener('iris-microphone-state',e=>{nativeState=e.detail?.state||'unknown'});
export function openMicrophoneSettings(){if(!nativeMicrophone())return false;globalThis.IrisNativeMicrophone.postMessage('settings');return true}
export function refreshMicrophoneState(){if(nativeMicrophone())globalThis.IrisNativeMicrophone.postMessage('status')}
export const permissionFailure=e=>['NotAllowedError','PermissionDeniedError','SecurityError'].includes(e?.name);
export function microphoneError(e,native=nativeMicrophone(),state=nativeState){
 if(permissionFailure(e)){
  if(native)return state==='blocked'?'Microphone access is blocked in Android. Open Microphone Settings and allow access while using Iris.':state==='privacy'?'Android microphone access is turned off. Enable Microphone access in Quick Settings, then retry.':'Iris needs microphone access. Allow access when Android asks, or open Microphone Settings.';
  return 'Microphone access is blocked. Allow microphone access in this site’s browser permissions, then retry.';
 }
 return ({NotFoundError:'No microphone found. Connect a microphone and try again.',NotReadableError:'Microphone unavailable. Check Android microphone access, your input device or other apps.',OverconstrainedError:'The selected microphone is unavailable. Try the default microphone.',AbortError:'Microphone access was interrupted. Try again.'})[e?.name]||e?.message||'Call failed.';
}
export async function captureMicrophone(constraints=true,{devices=globalThis.navigator?.mediaDevices,onFallback=()=>{}}={}){
 if(!devices?.getUserMedia)throw Object.assign(new Error('Microphone access requires a secure supported browser.'),{name:'SecurityError'});
 const attempt=audio=>devices.getUserMedia({audio,video:false});
 let stream;
 try{stream=await attempt(constraints)}catch(e){
  // Only retry unsupported/stale hardware constraints. Never repeatedly prompt after denial.
  if(!['OverconstrainedError','ConstraintNotSatisfiedError'].includes(e?.name)||constraints===true)throw e;
  onFallback();stream=await attempt(true);
 }
 if(!stream?.getAudioTracks?.().some(t=>t.readyState==='live')){stream?.getTracks?.().forEach(t=>t.stop());throw Object.assign(new Error('No live microphone track was returned.'),{name:'NotReadableError'})}
 return stream;
}
