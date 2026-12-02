export class VoiceTabLease {
 constructor(locks=globalThis.navigator?.locks){this.locks=locks;this.release=null;this.held=false;this.waiting=false;this.epoch=0}
 async acquire(key){
  if(this.held||this.waiting)return false;
  const epoch=++this.epoch;this.waiting=true;
  if(!this.locks?.request){this.waiting=false;this.held=true;return true}
  return new Promise(resolve=>{
   let settled=false;const finish=v=>{if(!settled){settled=true;resolve(v)}};
   try{Promise.resolve(this.locks.request('iris-voice:'+key,{mode:'exclusive',ifAvailable:true},lock=>{
    if(epoch!==this.epoch){finish(false);return}this.waiting=false;
    if(!lock){finish(false);return}
    this.held=true;return new Promise(release=>{this.release=release;finish(true)});
   })).catch(()=>{if(epoch===this.epoch)this.waiting=false;finish(false)})}catch{this.waiting=false;finish(false)}
  })
 }
 close(){this.epoch++;this.waiting=false;this.held=false;const release=this.release;this.release=null;release?.()}
}