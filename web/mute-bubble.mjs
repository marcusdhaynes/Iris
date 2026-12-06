import {clampBubble} from './chat-presentation.mjs?v=65';
// In-app floating controls; no SYSTEM_ALERT_WINDOW permission, no screen interception.
export function mountMuteBubble({icon,onToggle,onDismiss,enabled=()=>false}){
 const b=document.createElement('button');b.className='iris-mute-bubble';b.type='button';b.hidden=true;const orb=document.createElement('span');orb.className='iris-bubble-orb';b.append(orb);document.body.append(b);
 const drop=document.createElement('div');drop.className='iris-bubble-drop';drop.textContent='Remove bubble';drop.hidden=true;document.body.append(drop);
 let active=false,muted=false,drag=null,pos=null;try{pos=JSON.parse(localStorage.getItem('iris.mute.position')||'null')}catch{}if(!pos||!Number.isFinite(pos.x)||!Number.isFinite(pos.y))pos=null;
 const place=()=>{const p=clampBubble(pos?.x??innerWidth-66,pos?.y??innerHeight-148,innerWidth,innerHeight);b.style.left=p.x+'px';b.style.top=p.y+'px';return p};
 const update=(state={})=>{active=!!state.active;muted=!!state.muted;b.hidden=!active||!enabled();b.setAttribute('aria-label',muted?'Unmute call bubble':'Mute call bubble');b.setAttribute('aria-pressed',String(muted));b.title=muted?'Unmute call':'Mute call';b.classList.toggle('muted',muted);orb.replaceChildren(icon(muted?'micOff':'mic'));if(!b.hidden)place()};
 b.addEventListener('pointerdown',e=>{if(e.button!==0)return;const p=place();drag={id:e.pointerId,x:e.clientX,y:e.clientY,left:p.x,top:p.y,moved:false};b.setPointerCapture(e.pointerId)});
 b.addEventListener('pointermove',e=>{if(!drag||e.pointerId!==drag.id)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(Math.hypot(dx,dy)>5)drag.moved=true;if(!drag.moved)return;drop.hidden=false;b.classList.add('dragging');pos=clampBubble(drag.left+dx,drag.top+dy,innerWidth,innerHeight);place();drop.classList.toggle('armed',e.clientY>=innerHeight-85)});
 function finish(e,cancel=false){if(!drag||e.pointerId!==drag.id)return;const moved=drag.moved;drag=null;drop.hidden=true;drop.classList.remove('armed');b.classList.remove('dragging');if(cancel)return;if(moved){if(e.clientY>=innerHeight-85){onDismiss();update({active,muted});return}try{localStorage.setItem('iris.mute.position',JSON.stringify(pos))}catch{}}else onToggle()}
 b.addEventListener('pointerup',e=>finish(e));b.addEventListener('pointercancel',e=>finish(e,true));b.addEventListener('click',e=>{if(e.detail===0)onToggle()});window.addEventListener('resize',place);window.addEventListener('iris-bubble-state',e=>update(e.detail));return {refresh:()=>update({active,muted})};
}
