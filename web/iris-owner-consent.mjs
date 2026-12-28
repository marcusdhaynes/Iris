// Iris laptop-hosted owner opt-in. The normal OAuth popup, native bridge and
// tablet receiver are untouched. Only the qualified exact Pages route can opt in.
export const APP='iris-pages',CALLBACK='https://marcusdhaynes.github.io/Iris/';
export const RELAY=CALLBACK+'owner-approval-launch.html';
export const APPROVAL='https://shellagram.somniel.com/sso/owner-from-app/start';
const BASE='https://marcusdhaynes.github.io/Somniel/somniel-login/v1/';
const KEY='iris.shellagram.owner-launch.v1';
const OPAQUE=/^[A-Za-z0-9_-]{43}$/;
const exact=(loc,target)=>loc.origin+loc.pathname===target;
export async function loadIrisOwnerConsent({identity,nativeAuth,mobile,receiverMode,storage,win,load=url=>import(url)}){
 if(nativeAuth||mobile||receiverMode||win.top!==win||!exact(win.location,CALLBACK))return null;
 try{
 const stamp='?load='+Date.now();
 const [configMod,adapterMod]=await Promise.race([Promise.all([load(BASE+'shellagram-owner-consent-config.mjs'+stamp),load(BASE+'direct-owner-consent-client.mjs'+stamp)]),new Promise((_,reject)=>setTimeout(()=>reject(Error('Owner consent unavailable')),2500))]);
 const config=configMod.qualifiedShellagramOwnerConsent(APP,CALLBACK);if(!config||config.callback!==CALLBACK||config.approvalURL!==APPROVAL)return null;
 return adapterMod.createDirectOwnerConsentAdapter({...config,identity,storage,appId:APP,postLaunch:({action,launch})=>{
  if(!exact(win.location,CALLBACK)||win.top!==win||action!==APPROVAL||!OPAQUE.test(launch))throw Error('Unregistered owner launch');
  // One-use opaque launch, no account/session credentials and no URL token.
  storage.setItem(KEY,JSON.stringify({launch,createdAt:Date.now()}));
  win.location.assign(RELAY);
 }});
 }catch{return null}
}
export function ownerReturnUrl(win){
 if(win.top!==win||!exact(win.location,CALLBACK))return null;
 const u=new URL(win.location.href),incoming=u.href;
 if(!u.searchParams.has('shellagram_result')&&!u.searchParams.has('shellagram_state'))return null;
 u.searchParams.delete('shellagram_result');u.searchParams.delete('shellagram_state');win.history.replaceState(null,'',u.pathname+u.search+u.hash);
 return incoming;
}
export function submitOwnerApprovalLaunch({win,storage,doc,now=Date.now}){
 if(win.top!==win||!exact(win.location,RELAY)||win.location.search||win.location.hash)return false;
 let stored=null;try{stored=JSON.parse(storage.getItem(KEY)||'null');storage.removeItem(KEY)}catch{return false}
 if(!stored||Object.keys(stored).sort().join(',')!=='createdAt,launch'||!OPAQUE.test(stored.launch)||!Number.isSafeInteger(stored.createdAt)||now()<stored.createdAt||now()-stored.createdAt>=60000)return false;
 const form=doc.createElement('form');form.method='POST';form.action=APPROVAL;form.hidden=true;
 const input=doc.createElement('input');input.type='hidden';input.name='launch';input.value=stored.launch;form.append(input);doc.body.append(form);form.submit();return true;
}
