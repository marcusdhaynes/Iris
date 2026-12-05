// Mobile OAuth uses the system browser, PKCE and a one-use return nonce.
export const NATIVE_MARKER='iris.oauth.native.browser.v1',NATIVE_PENDING='iris.oauth.native.pending.v1',MOBILE_MARKER='iris.oauth.mobile.v1',RECEIVER='iris.oauth.receiver.v1',RESULT='iris.oauth.receiver.result.v1';
export const CALLBACK='https://marcusdhaynes.github.io/Somniel/somniel-login/account/';
export const validNonce=v=>typeof v==='string'&&/^[A-Za-z0-9_-]{32}$/.test(v);
export const validVerifier=v=>typeof v==='string'&&/^[A-Za-z0-9_-]{43}$/.test(v);
export const validCode=v=>typeof v==='string'&&v.length>0&&v.length<=2048;
export const fresh=(v,now=Date.now())=>Number.isFinite(v)&&now>=v&&now-v<300000;
export const read=(storage,key)=>{try{return JSON.parse(storage.getItem(key)||'null')}catch{return null}};
export const b64=v=>btoa(String.fromCharCode(...v)).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'');
export function nativeReturn(storage,now=Date.now()){
 const m=read(storage,NATIVE_MARKER),r=read(storage,RESULT);
 if(!m||!r)return null;
 storage.removeItem(NATIVE_MARKER);storage.removeItem(RESULT);storage.removeItem(RECEIVER);
 if(!validNonce(m.nonce)||!fresh(m.started,now)||!fresh(r.started,now)||r.started!==m.started)return {error:true};
 const u=new URL('com.somniel.iris://auth/return');u.searchParams.set('nonce',m.nonce);
 if(r.error||!validCode(r.code))u.searchParams.set('error','cancelled');else u.searchParams.set('code',r.code);
 return {url:u.href,error:!!r.error}
}
export function takeNativeResult(storage,packet,now=Date.now()){
 const p=read(storage,NATIVE_PENDING);
 if(!p||!validNonce(packet?.nonce)||packet.nonce!==p.nonce||!fresh(p.started,now)||!validVerifier(p.verifier))return null;
 storage.removeItem(NATIVE_PENDING);
 return packet.error||!validCode(packet.code)?{error:true}:{code:packet.code,verifier:p.verifier};
}
export function takeMobileResult(storage,now=Date.now()){
 const m=read(storage,MOBILE_MARKER),r=read(storage,RESULT);
 if(!m||!r)return null;
 storage.removeItem(MOBILE_MARKER);storage.removeItem(RESULT);storage.removeItem(RECEIVER);
 if(!fresh(m.started,now)||r.started!==m.started||!validVerifier(r.verifier)||r.error||!validCode(r.code))return {error:true};
 return {code:r.code,verifier:r.verifier}
}
