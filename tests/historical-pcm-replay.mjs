// Read-only diagnostic of the exact historical synthetic benchmark, not a current release gate.
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||'/usr/bin/google-chrome',headless:true,args:['--no-sandbox','--autoplay-policy=no-user-gesture-required']});
try{
  const page=await browser.newPage();
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.goto('http://127.0.0.1:8000/tests/pcm-benchmark.html');
  await page.waitForFunction('!!window.run');
  const result=await page.evaluate(async()=>{
    const {PcmLane}=await import(new URL('../web/pcm-voice.mjs',location.href).href);
    const events=[],lanes=new Map();
    const original=PcmLane.prototype.setActive;
    PcmLane.prototype.setActive=function(value){
      if(!lanes.has(this))lanes.set(this,lanes.size+1);
      if(this.active!==value)events.push({lane:lanes.get(this),active:value,good:this.good,peer:this.peer,received:this.received,drops:this.drops,streak:this.streak,channel:this.channel?.readyState});
      return Reflect.apply(original,this,[value]);
    };
    try{return {hits:await window.run(),events};}finally{PcmLane.prototype.setActive=original;}
  });
  const {hits}=result;
  assert.equal(hits.reference.length,20,'Original reference pulse assertion');
  const matches=key=>hits.reference.filter(t=>hits[key].some(x=>x>=t&&x<t+.30)).length;
  const paired=hits.reference.filter(t=>['opus','pcm'].every(key=>hits[key].some(x=>x>=t&&x<t+.30))).length;
  console.log('Historical diagnostic',JSON.stringify({browser:browser.version(),...result,errors,opusMatches:matches('opus'),pcmMatches:matches('pcm'),paired}));
  assert.deepEqual(errors,[]);
  assert.equal(paired,20,'Original both-path assertion; no historical failure waived');
}finally{await browser.close();}
