// Ephemeral typing state; never transmit the draft.
export class TypingState {
 constructor(send,changed=()=>{},clock=Date.now){Object.assign(this,{send,changed,clock});this.incoming=new Map();this.active='';this.last=0;this.timer=0;this.expiry=0;this.queue=Promise.resolve();this.generation=0}
 publish(peer,typing){const generation=this.generation;this.queue=this.queue.catch(()=>{}).then(()=>{if(generation===this.generation)return this.send(peer,typing)}).catch(()=>{})}
 input(peer,text){if(!text.trim()){this.stop();return}if(this.active&&this.active!==peer)this.stop();const now=this.clock();if(this.active!==peer||now-this.last>=1800){this.active=peer;this.last=now;this.publish(peer,true)}clearTimeout(this.timer);this.timer=setTimeout(()=>this.stop(),3000)}
 stop(){clearTimeout(this.timer);if(this.active)this.publish(this.active,false);this.active='';this.last=0}
 receive(row){if(!row||typeof row.sender!=='string'||typeof row.device_id!=='string')return;const key=row.sender+':'+row.device_id;if(row.typing&&Date.parse(row.expires_at)>this.clock())this.incoming.set(key,{peer:row.sender,until:Math.min(Date.parse(row.expires_at),this.clock()+5500)});else this.incoming.delete(key);this.prune()}
 prune(){clearTimeout(this.expiry);const now=this.clock();for(const [key,row] of this.incoming)if(row.until<=now)this.incoming.delete(key);this.changed();if(this.incoming.size)this.expiry=setTimeout(()=>this.prune(),Math.max(1,Math.min(...[...this.incoming.values()].map(r=>r.until))-now))}
 has(peer){return [...this.incoming.values()].some(r=>r.peer===peer&&r.until>this.clock())}
 clear(){this.generation++;clearTimeout(this.timer);this.active='';this.last=0;clearTimeout(this.expiry);this.incoming.clear();this.changed()}
}
