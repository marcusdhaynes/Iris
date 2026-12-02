// Shared same-origin Somniel OAuth return relay. Never handles access or refresh tokens.
export function relayIrisOAuth({win=window,storage=sessionStorage,clock=Date.now}={}){
 // Same-tab receiving-device authentication is isolated from the desktop popup flow.
 let receiver;
 try{receiver=JSON.parse(storage.getItem('iris.oauth.receiver.v1')||'null')}catch{}
 if(receiver?.mode==='receiver'&&typeof receiver.verifier==='string'&&/^[A-Za-z0-9_-]{43}$/.test(receiver.verifier)&&Number.isFinite(receiver.started)&&clock()-receiver.started>=0&&clock()-receiver.started<300000){
  const url=new URL(win.location.href);
  if(url.origin==='https://marcusdhaynes.github.io'&&url.pathname==='/Somniel/somniel-login/account/'){
   const code=url.searchParams.get('code'),error=url.searchParams.has('error')||new URLSearchParams(url.hash.slice(1)).has('error');
   if(error||(code&&code.length<=2048)){
    storage.removeItem('iris.oauth.receiver.v1');
    storage.setItem('iris.oauth.receiver.result.v1',JSON.stringify({code:error?null:code,verifier:receiver.verifier,started:receiver.started,error}));
    win.history.replaceState(null,'',url.pathname);
    win.location.replace('https://marcusdhaynes.github.io/Iris/?receive=1');
    return true
   }
  }
 }
 const key='iris.oauth.popup.v1';let marker;
 try{marker=JSON.parse(storage.getItem(key)||'null')}catch{return false}
 if(!marker||typeof marker.nonce!=='string'||!/^[A-Za-z0-9_-]{32}$/.test(marker.nonce)||!Number.isFinite(marker.started)||clock()-marker.started>300000||clock()<marker.started)return false;
 const url=new URL(win.location.href);
 if(url.origin!=='https://marcusdhaynes.github.io'||url.pathname!=='/Somniel/somniel-login/account/')return false;
 const code=url.searchParams.get('code'),fragment=new URLSearchParams(url.hash.slice(1)),error=url.searchParams.has('error')||fragment.has('error');
 if(!code&&!error)return false;
 if(code&&code.length>2048&&!error)return false;
 storage.removeItem(key);
 url.searchParams.delete('code');url.searchParams.delete('error');url.searchParams.delete('error_description');url.hash='';
 win.history.replaceState(null,'',url.pathname+url.search);
 const packet={type:'iris-oauth-result',nonce:marker.nonce,code:error?null:code,error};
 try{win.opener?.postMessage(packet,url.origin)}catch{}
 if(typeof win.BroadcastChannel==='function'){const c=new win.BroadcastChannel('iris.oauth.'+marker.nonce);c.postMessage(packet);win.setTimeout(()=>c.close(),1200)}
 win.document.body.textContent='Returning to Iris…';win.setTimeout(()=>win.close(),1500);
 return true
}