// Device-local navigation only; no message bodies, drafts, credentials or search terms.
const KEY='iris.navigation.v1';
const allowed=(value,choices,fallback)=>choices.includes(value)?value:fallback;
const safeId=v=>typeof v==='string'&&/^[A-Za-z0-9_-]{1,100}$/.test(v)?v:'';
const scroll=v=>Number.isFinite(v)?Math.max(0,Math.min(10000000,v)):0;
export function normalizeWorkspace(raw={}){
 return {view:allowed(raw.view,['Connect','Social'],'Connect'),social:allowed(raw.social,['Following','Discover','Moments','Watch','Communities','Collections','Events','Journal','Marketplace'],'Following'),format:allowed(raw.format,['Everything','Visual','Video','Text','Community'],'Everything'),topic:allowed(raw.topic,['All','Art','Life','Learning'],'All'),layout:allowed(raw.layout,['Stream','Mosaic'],'Stream'),socialScroll:scroll(raw.socialScroll),settings:typeof raw.settings==='string'&&raw.settings.length<=80?raw.settings:'Appearance',settingsOpen:raw.settingsOpen===true};
}
export function normalizeConnect(raw={}){
 return {peer:safeId(raw.peer),devicePeer:safeId(raw.devicePeer),deviceMode:raw.deviceMode===true,opened:raw.opened===true,filter:allowed(raw.filter,['All','Unread','Calls','Contacts','Friends','Missed','Voicemail'],'All'),tab:allowed(raw.tab,['All','Calls','Messages','Media','Recordings'],'All'),scroll:scroll(raw.scroll),atBottom:raw.atBottom!==false};
}
const read=(key)=>{try{const v=JSON.parse(localStorage.getItem(key)||'{}');return v&&typeof v==='object'?v:{}}catch{return {}}};
const write=(key,value)=>{try{localStorage.setItem(key,JSON.stringify(value))}catch{}};
export const workspaceMemory=()=>normalizeWorkspace(read(KEY));
export function rememberWorkspace(patch){write(KEY,normalizeWorkspace({...workspaceMemory(),...patch}))}
const ownerKey=owner=>safeId(owner)?KEY+':account:'+owner:null;
export function connectMemory(owner){const key=ownerKey(owner);return normalizeConnect(key?read(key):{})}
export function rememberConnect(owner,patch){const key=ownerKey(owner);if(key)write(key,normalizeConnect({...connectMemory(owner),...patch}))}
export function settingsScroll(section){return scroll(read(KEY+':settings-scroll')[section])}
export function rememberSettingsScroll(section,top){if(typeof section==='string'&&section.length<=80){const old=read(KEY+':settings-scroll');write(KEY+':settings-scroll',{...old,[section]:scroll(top)})}}
