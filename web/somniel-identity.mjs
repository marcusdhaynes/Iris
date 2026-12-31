// Iris Somniel Identity loader: always load the canonical hosted Somniel
// Identity module at runtime so Iris auto-adapts to Somniel Login changes
// with no app update. The bundled recovery copy is only an
// offline/unreachable fallback.
const CANONICAL='https://marcusdhaynes.github.io/Somniel/somniel-login/v1/identity.mjs';
const TIMEOUT_MS=4000;
function validIdentity(m){
 return !!m&&typeof m.PROJECT==='string'&&typeof m.PUBLIC_KEY==='string'
  &&Array.isArray(m.SOCIAL_PROVIDERS)&&Array.isArray(m.CUSTOM_PROVIDERS_ENABLED)
  &&typeof m.SHARED_SESSION_KEY==='string'
  &&typeof m.oauthURL==='function'&&typeof m.SomnielIdentity==='function';
}
async function loadIdentity(){
 // The installed native container uses its authenticated local content graph.
 // Its established official external OAuth adapter, including receiver state,
 // stays in app-owned code; do not load unsigned remote modules into it.
 if(typeof window!=='undefined'&&window.IrisNativeAuth)return import('./somniel-identity-recovery.mjs');
 try{
  const live=await Promise.race([
   import(CANONICAL+'?load='+Date.now()),
   new Promise((_,reject)=>setTimeout(()=>reject(new Error('Somniel Identity load timed out')),TIMEOUT_MS))
  ]);
  if(validIdentity(live))return live;
  throw new Error('Canonical Somniel Identity contract mismatch');
 }catch{
  return import('./somniel-identity-recovery.mjs');
 }
}
const identity=await loadIdentity();
export const PROJECT=identity.PROJECT;
export const PUBLIC_KEY=identity.PUBLIC_KEY;
export const SOCIAL_PROVIDERS=identity.SOCIAL_PROVIDERS;
export const CUSTOM_PROVIDERS_ENABLED=identity.CUSTOM_PROVIDERS_ENABLED??Object.freeze([]);
export const SHARED_SESSION_KEY=identity.SHARED_SESSION_KEY??'somniel.identity.shared.v1';
export const oauthURL=identity.oauthURL;
export const SomnielIdentity=identity.SomnielIdentity;
