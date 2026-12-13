import {oauthURL,SOCIAL_PROVIDERS} from './somniel-identity.mjs?v=109';
import {NATIVE_MARKER,RECEIVER,CALLBACK,validNonce,validVerifier,b64} from './mobile-oauth.mjs?v=55';
const msg=document.getElementById('status'),link=document.getElementById('continue');
try{
 const p=new URLSearchParams(location.hash.slice(1)),nonce=p.get('nonce'),challenge=p.get('challenge'),provider=p.get('provider');
 if(!validNonce(nonce)||!validVerifier(challenge)||!SOCIAL_PROVIDERS.includes(provider))throw Error('Invalid sign-in request. Return to Iris and try again.');
 const started=Date.now();
 // The browser only receives the challenge. This unrelated placeholder is for the existing shared callback relay; the true verifier never leaves the APK.
 sessionStorage.setItem(NATIVE_MARKER,JSON.stringify({nonce,started}));
 sessionStorage.setItem(RECEIVER,JSON.stringify({mode:'receiver',verifier:b64(crypto.getRandomValues(new Uint8Array(32))),started}));
 const dest=oauthURL(provider,CALLBACK,challenge);
 history.replaceState(null,'',location.pathname);
 link.href=dest;link.hidden=false;msg.textContent='Opening secure sign-in…';location.replace(dest);
}catch(e){msg.textContent=e.message||'Sign-in unavailable. Return to Iris and try again.'}
