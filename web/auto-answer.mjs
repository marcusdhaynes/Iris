// Explicit, device-local opt-in keyed by the signed-in owner and verified peer UUID.
// Never trust a caller's display name or number to authorize microphone access.
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const valid=id=>typeof id==='string'&&UUID.test(id);
const key=(owner,peer)=>'iris.autoAnswer.v1:'+owner.toLowerCase()+':'+peer.toLowerCase();
export function autoAnswerEnabled(owner,peer,storage=globalThis.localStorage){
 if(!valid(owner)||!valid(peer)||owner.toLowerCase()===peer.toLowerCase())return false;
 try{return storage.getItem(key(owner,peer))==='1'}catch{return false}
}
export function setAutoAnswer(owner,peer,enabled,storage=globalThis.localStorage){
 if(!valid(owner)||!valid(peer)||owner.toLowerCase()===peer.toLowerCase())return false;
 try{if(enabled===true)storage.setItem(key(owner,peer),'1');else storage.removeItem(key(owner,peer));return autoAnswerEnabled(owner,peer,storage)===!!enabled}catch{return false}
}
export function hasAutoAnswer(owner,storage=globalThis.localStorage){
 if(!valid(owner))return false;const prefix='iris.autoAnswer.v1:'+owner.toLowerCase()+':';
 try{for(let j=0;j<storage.length;j++){const k=storage.key(j);if(k?.startsWith(prefix)&&autoAnswerEnabled(owner,k.slice(prefix.length),storage))return true}}catch{}
 return false;
}
export async function shouldAutoAnswer({owner,ring,lookup,isCurrent=()=>true,isVisible=()=>globalThis.document?.visibilityState==='visible',storage=globalThis.localStorage}){
 if(!valid(owner)||ring?.side!=='in'||ring.state!=='ringing'||!valid(ring.id)||!isCurrent()||!isVisible()||!hasAutoAnswer(owner,storage))return false;
 try{const history=await lookup();const matches=history?.calls?.filter(c=>c.id===ring.id&&c.direction==='incoming'&&c.state==='ringing');return matches?.length===1&&isCurrent()&&isVisible()&&autoAnswerEnabled(owner,matches[0].peer,storage)===true}catch{return false}
}
