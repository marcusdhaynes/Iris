// Capture only in response to a call/answer or an explicit microphone test.
// No permission is bypassed; all recovery attempts use the standard media API.
export const nativeMicrophone=()=>!!globalThis.IrisNativeMicrophone;
let nativeState='unknown',inFlight=false;
export const microphoneState=()=>nativeState;
export const microphoneBusy=()=>inFlight;
if(typeof window!=='undefined')window.addEventListener('iris-microphone-state',e=>{nativeState=e.detail?.state||'unknown'});
export function openMicrophoneSettings(){if(!nativeMicrophone())return false;globalThis.IrisNativeMicrophone.postMessage('settings');return true}
export function refreshMicrophoneState(){if(nativeMicrophone())globalThis.IrisNativeMicrophone.postMessage('status')}
export const permissionFailure=e=>['NotAllowedError','PermissionDeniedError','SecurityError'].includes(e?.name);
const transient=e=>['NotReadableError','TrackStartError','AbortError'].includes(e?.name);
const constraintFailure=e=>['OverconstrainedError','ConstraintNotSatisfiedError','NotFoundError'].includes(e?.name);
export const captureFailure=e=>permissionFailure(e)||transient(e)||constraintFailure(e)||e?.name==='MicrophoneBusyError';
const named=(name,message)=>Object.assign(new Error(message),{name});
export function microphoneError(e,native=nativeMicrophone(),state=nativeState){
 if(native&&state==='muted'&&captureFailure(e))return 'Android microphone is muted. Enable Microphone access in Quick Settings, then retry.';
 if(permissionFailure(e)){
  if(native)return state==='blocked'?'Microphone access is blocked in Android. Open Microphone Settings and allow access while using Iris.':'Iris needs microphone access. Allow access when Android asks, or open Microphone Settings.';
  return 'Microphone access is blocked. Allow microphone access in this site’s browser permissions, then retry.';
 }
 return ({NotFoundError:'No microphone found. Connect a microphone and try again.',NotReadableError:'The microphone could not start after automatic recovery. Check the microphone access switch and close other apps using the microphone, then retry.',TrackStartError:'The microphone could not start. Check microphone access and retry.',MicrophoneBusyError:'Another Iris microphone operation is finishing. Please retry.',OverconstrainedError:'The selected microphone is unavailable. Try the default microphone.',AbortError:'Microphone access was interrupted. Try again.'})[e?.name]||e?.message||'Call failed.';
}
export async function captureMicrophone(constraints=true,{devices=globalThis.navigator?.mediaDevices,onFallback=()=>{},isCurrent=()=>true,delay=ms=>new Promise(resolve=>setTimeout(resolve,ms))}={}){
 if(!devices?.getUserMedia)throw named('SecurityError','Microphone access requires a secure supported browser.');
 if(inFlight)throw named('MicrophoneBusyError','Another microphone request is still active.');
 const check=()=>{if(!isCurrent())throw named('CallCancelledError','Call cancelled.')};
 const stop=stream=>stream?.getTracks?.().forEach(t=>t.stop());
 const attempt=async audio=>{check();const stream=await devices.getUserMedia({audio,video:false});if(!isCurrent()){stop(stream);check()}if(!stream?.getAudioTracks?.().some(t=>t.readyState==='live')){stop(stream);throw named('NotReadableError','No live microphone track was returned.')}return stream};
 inFlight=true;
 try{
  let audio=constraints,attempts=0;
  for(;;){
   try{return await attempt(audio)}catch(e){
    check();
    if(permissionFailure(e)||(!constraintFailure(e)&&!transient(e)))throw e;
    if(audio!==true){audio=true;onFallback();if(transient(e))await delay(120);continue}
    if(!transient(e)||attempts>=2)throw e;
    await delay([180,400][attempts++]);check();
   }
  }
 }finally{inFlight=false}
}
