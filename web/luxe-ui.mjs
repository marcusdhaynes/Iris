// Device-local appearance. Switching does not modify account data.
const key='iris.ui.design.v1',root=document.documentElement;
function read(){try{return JSON.parse(localStorage.getItem(key)||'{}')||{}}catch{return {}}}
export function normalizeDesign(raw={}){return {mode:raw.mode==='luxe'?'luxe':'classic',tone:['dark','light','system'].includes(raw.tone)?raw.tone:'dark',accent:['violet','cyan','pink','blue'].includes(raw.accent)?raw.accent:'violet',glass:raw.glass!==false,dynamic:raw.dynamic!==false,dracula:['cathedral','aurora','velvet'].includes(raw.dracula)?raw.dracula:'original'}}
let design=normalizeDesign(read());const system=globalThis.matchMedia?.('(prefers-color-scheme: light)');
export function getDesign(){return {...design}}
export function setDesign(patch){design=normalizeDesign({...design,...patch});try{localStorage.setItem(key,JSON.stringify(design))}catch{}apply();return getDesign()}
function apply(){root.dataset.irisUi=design.mode;root.dataset.irisDracula=design.dracula;root.dataset.irisTone=design.tone==='system'?(system?.matches?'light':'dark'):design.tone;root.dataset.irisAccent=design.accent;root.dataset.irisGlass=String(design.glass);root.dataset.irisDynamic=String(design.dynamic);document.dispatchEvent(new CustomEvent('iris-design-changed',{detail:getDesign()}))}
system?.addEventListener?.('change',apply);window.addEventListener('storage',e=>{if(e.key===key){design=normalizeDesign(read());apply()}});apply();
