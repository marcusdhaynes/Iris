export function callStatus(c){
 if(c.state==='ringing')return 'Ringing';
 if(c.state==='answered')return 'Answered · in progress';
 if(c.answered_at)return 'Answered';
 if(c.state==='declined')return 'Declined';
 return c.direction==='incoming'?'Missed':'Unanswered';
}
export function duration(c){
 if(!c.answered_at||!c.ended_at)return '';
 const seconds=Math.max(0,Math.floor((Date.parse(c.ended_at)-Date.parse(c.answered_at))/1000));
 return Math.floor(seconds/60)+'m '+String(seconds%60).padStart(2,'0')+'s';
}
export function timeline(data,peer){
 return [...data.calls.filter(c=>c.peer===peer).map(c=>({...c,kind:'call'})),...data.messages.filter(m=>m.peer===peer).map(m=>({...m,kind:'message'}))].sort((a,b)=>Date.parse(a.created_at)-Date.parse(b.created_at)||a.id.localeCompare(b.id));
}
export function peerName(p){return p.nickname?.trim()||('@'+p.username)}
export function unreadCount(p,events){return events.filter(e=>e.direction==='incoming'&&(e.kind==='message'?(!e.read_at&&!e.protected):e.state!=='ringing'&&Date.parse(e.ended_at||e.created_at)>Date.parse(p.read_at||'1970-01-01'))).length}
export function preview(e){return !e?'Start a conversation':e.kind==='message'?(e.direction==='outgoing'?'You: ':'')+(e.protected?'Protected message':e.body||'Message'):callStatus(e)+' · '+(e.direction==='incoming'?'Incoming':'Outgoing')+' call'}
