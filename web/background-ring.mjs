// Android receiver gets only a device-scoped, revocable ring token, never a refresh token.
export const nativeRing=()=>!!globalThis.IrisNativeRing;
export function ringMessage(action,fields={}){if(!nativeRing())return false;globalThis.IrisNativeRing.postMessage(JSON.stringify({action,...fields}));return true}
export function ringToken(){return Array.from(crypto.getRandomValues(new Uint8Array(32)),v=>v.toString(16).padStart(2,'0')).join('')}
export async function registerRing(db,device,isCurrent=()=>true){if(!nativeRing())return false;const token=ringToken();if(!await db('rpc/iris_background_register','','POST',{p_device:device,p_token:token})||!isCurrent())return false;ringMessage('configure',{token});ringMessage('ready');return true}
export function takeAnswer(id,call){return typeof id==='string'&&call?.id===id&&call?.side==='in'&&call?.state==='ringing'}
