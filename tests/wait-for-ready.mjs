import {setTimeout as delay} from 'node:timers/promises';

// Unlike Playwright 1.56.1 waitForFunction, await the predicate before testing its value.
export async function waitForReady(check, {timeoutMs=30000, intervalMs=100, label='readiness'}={}) {
  if (!Number.isFinite(timeoutMs)||timeoutMs<=0||!Number.isFinite(intervalMs)||intervalMs<0) throw new RangeError('Invalid readiness timing');
  let stopped=false, timer;
  const expiry=new Promise((_,reject)=>{timer=setTimeout(()=>{stopped=true;reject(new Error(label+' timed out after '+timeoutMs+'ms'));},timeoutMs);});
  async function poll() {
    while(!stopped) {
      const ready=await check();
      if(stopped) return;
      if(ready===true) return true;
      await delay(intervalMs);
    }
  }
  try { return await Promise.race([poll(),expiry]); }
  finally { stopped=true;clearTimeout(timer); }
}

// The fallback fixture must observe actual acknowledgements and negotiated fast frames on both lanes.
export function httpsFramesReady(entries) {
  return entries.size===2 && [...entries.values()].every(entry=>entry.ack>0 && entry.frames.some(frame=>frame.rate===48000));
}
