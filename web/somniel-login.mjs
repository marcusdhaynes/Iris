// Iris Somniel Login loader: always load the canonical hosted Somniel Login
// panel at runtime so Iris auto-adapts to Somniel Login changes with no app
// update. The bundled recovery copy is only an offline/unreachable fallback.
const CANONICAL='https://marcusdhaynes.github.io/Somniel/somniel-login/v1/panel.mjs';
const TIMEOUT_MS=4000;
function validPanel(m){
 const [major,minor,patch]=String(m?.VERSION||'').split('.').map(Number);
 const current=major>1||(major===1&&(minor>10||(minor===10&&patch>=1)));
 return current&&!!m&&typeof m.VERSION==='string'&&Array.isArray(m.PROVIDERS)
  &&typeof m.EMAIL_LOGIN_ENABLED==='boolean'
  &&['mountSomnielLogin','applyProviderAvailability','showSomnielSignIn','showSomnielAccount','refreshSomnielAccount']
   .every(name=>typeof m[name]==='function');
}
async function loadPanel(){
 // The installed native container uses its authenticated local content graph.
 // Its established official external OAuth adapter, including receiver state,
 // stays in app-owned code; do not load unsigned remote modules into it.
 if(typeof window!=='undefined'&&window.IrisNativeAuth)return import('./somniel-login-recovery.mjs');
 try{
  const live=await Promise.race([
   import(CANONICAL+'?load='+Date.now()),
   new Promise((_,reject)=>setTimeout(()=>reject(new Error('Somniel Login load timed out')),TIMEOUT_MS))
  ]);
  if(validPanel(live))return live;
  throw new Error('Canonical Somniel Login panel contract mismatch');
 }catch{
  return import('./somniel-login-recovery.mjs');
 }
}
const panel=await loadPanel();
export const VERSION=panel.VERSION;
export const RECOVERY_SNAPSHOT=panel.RECOVERY_SNAPSHOT===true;
export const PROVIDERS=panel.PROVIDERS;
export const EMAIL_LOGIN_ENABLED=panel.EMAIL_LOGIN_ENABLED??true;
export const mountSomnielLogin=panel.mountSomnielLogin;
export const applyProviderAvailability=panel.applyProviderAvailability;
export const showSomnielSignIn=panel.showSomnielSignIn;
export const showSomnielAccount=panel.showSomnielAccount;
export const refreshSomnielAccount=panel.refreshSomnielAccount;
