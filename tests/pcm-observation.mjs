// Test-only observation helpers. Preserve the scheduled audio observation window.
export async function waitForAudioClock(context,target,{timeoutMs=8000,intervalMs=20}={}) {
  if(!Number.isFinite(target)||!Number.isFinite(timeoutMs)||timeoutMs<=0||!Number.isFinite(intervalMs)||intervalMs<=0)throw new RangeError('Invalid audio observation timing');
  const end=performance.now()+timeoutMs;
  while(context.currentTime<target){
    const remaining=end-performance.now();
    if(remaining<=0)throw new Error('Audio observation clock did not reach its scheduled deadline');
    await new Promise(resolve=>setTimeout(resolve,Math.min(intervalMs,remaining)));
  }
}
export function requestPcmStats(port,timeoutMs=1000) {
  if(!Number.isFinite(timeoutMs)||timeoutMs<=0)throw new RangeError('Invalid stats timeout');
  return new Promise((resolve,reject)=>{
    let timer;
    const clean=()=>{clearTimeout(timer);port.removeEventListener('message',onMessage);};
    const onMessage=event=>{if(event.data?.type==='stats'){clean();resolve(event.data);}};
    port.addEventListener('message',onMessage);
    timer=setTimeout(()=>{clean();reject(new Error('PCM stats response timed out'));},timeoutMs);
    try{port.postMessage({type:'stats'});}catch(error){clean();reject(error);}
  });
}
