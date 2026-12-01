import {inspect} from './shield.mjs';
export const protectionDefaults=Object.freeze({connect:true,social:true});
const key='iris.protection.preferences.v1';
export function loadProtection(storage=globalThis.localStorage){try{const raw=JSON.parse(storage?.getItem(key)||'{}');return {connect:typeof raw.connect==='boolean'?raw.connect:true,social:typeof raw.social==='boolean'?raw.social:true}}catch{return {...protectionDefaults}}}
export function saveProtection(p,storage=globalThis.localStorage){try{storage?.setItem(key,JSON.stringify({connect:p.connect===true,social:p.social===true}));return true}catch{return false}}
export function assess(value,surface,p=protectionDefaults){if(!['connect','social'].includes(surface)||p[surface]!==true||typeof value!=='string'||!value.trim())return [];const text=value.slice(0,20000);/* Do not retain private text or results beyond this call. */return inspect(text)}
