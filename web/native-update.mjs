let status={version:'',status:'Checking for updates…',permission:true,confirmation:false};
const send=command=>{try{window.IrisNativeUpdate?.postMessage(command)}catch{}};
export const isNative=()=>!!window.IrisNativeUpdate;
export const nativeUpdateStatus=()=>({...status});
export function updateNow(){send('check')}
window.addEventListener('iris-native-update-status',e=>{status={...status,...e.detail};window.dispatchEvent(new CustomEvent('iris-update-status-changed'))});
export function nativeReady(){if(isNative())send('ready')}
