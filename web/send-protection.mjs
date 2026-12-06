export const TYPES=[['message','Texts'],['picture','Pictures'],['video','Videos'],['recording','Voice messages']];
export const MAX_MEDIA=4194304;
const MIME=new Set(['image/jpeg','image/png','image/webp','image/gif','image/avif','video/mp4','video/webm','video/quicktime','audio/mpeg','audio/mp4','audio/webm','audio/ogg','audio/wav','audio/aac','audio/x-m4a']);
export function protectionSettings(raw={}){return Object.fromEntries(TYPES.map(([k])=>[k,{enabled:raw[k]?.enabled===true,seconds:Math.min(3600,Math.max(1,Math.round(Number(raw[k]?.seconds)||10)))}]))}
export function delayFor(settings,type){return settings[type]?.enabled?protectionSettings(settings)[type].seconds:0}
export function mediaType(mime){return MIME.has(mime)?({image:'picture',video:'video',audio:'recording'})[mime.split('/')[0]]:null}
export function mediaAllowed(file){return !!mediaType(file?.type)&&file.size>0&&file.size<=MAX_MEDIA}
export function remaining(e,now=Date.now()){return e.protected?Math.max(0,Math.ceil((Date.parse(e.release_at)-now)/1000)||0):0}
export function encodeMedia(file){return new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(String(r.result).split(',')[1]);r.onerror=()=>reject(Error('File could not be read'));r.readAsDataURL(file)})}
export function decodeMedia(data){if(!mediaType(data?.mime_type)||typeof data.media!=='string'||data.media.length>5700000)throw Error('Invalid attachment');const bytes=Uint8Array.from(atob(data.media),c=>c.charCodeAt(0));if(!bytes.length||bytes.length>MAX_MEDIA)throw Error('Invalid attachment size');return new Blob([bytes],{type:data.mime_type})}
