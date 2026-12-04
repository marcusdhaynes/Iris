// Historical diagnostic only: distinguish Opus transport from synthetic observation.
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||'/usr/bin/google-chrome',headless:true,args:['--no-sandbox','--autoplay-policy=no-user-gesture-required']});
async function observe(attachSink){
  const page=await browser.newPage();
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  try{
    await page.addInitScript(attachSink=>{
      const peers=[],reports=[],sinks=[];
      window.__comparator={reports,sinks};
      const Native=window.RTCPeerConnection;
      window.RTCPeerConnection=class extends Native{
        constructor(...args){
          super(...args);peers.push(this);
          this.addEventListener('track',event=>{
            if(!attachSink||event.track.kind!=='audio')return;
            const audio=document.createElement('audio');audio.autoplay=true;audio.volume=.01;
            audio.srcObject=event.streams[0]||new MediaStream([event.track]);document.body.append(audio);
            const sink={played:false,error:null};sinks.push(sink);
            audio.play().then(()=>{sink.played=true;},error=>{sink.error=error.name;});
          });
        }
      };
      let busy=false;
      setInterval(async()=>{
        if(busy||reports.length>=40)return;busy=true;
        try{for(const pc of peers){if(pc.connectionState==='closed')continue;
          for(const row of (await pc.getStats()).values()){
            if(row.type==='inbound-rtp'&&(row.kind==='audio'||row.mediaType==='audio'))reports.push({packets:row.packetsReceived||0,samples:row.totalSamplesReceived||0,energy:row.totalAudioEnergy||0});
          }
        }}finally{busy=false;}
      },350);
    },attachSink);
    await page.goto('http://127.0.0.1:8000/tests/pcm-benchmark.html');
    await page.waitForFunction('!!window.run');
    const result=await page.evaluate(async()=>({hits:await window.run(),...window.__comparator}));
    const matches=key=>result.hits.reference.filter(t=>result.hits[key].some(x=>x>=t&&x<t+.30)).length;
    const summary={attachSink,reference:result.hits.reference.length,opus:matches('opus'),pcm:matches('pcm'),packets:Math.max(0,...result.reports.map(r=>r.packets)),samples:Math.max(0,...result.reports.map(r=>r.samples)),energy:Math.max(0,...result.reports.map(r=>r.energy)),sinks:result.sinks,errors};
    console.log('Historical comparator observation',JSON.stringify(summary));
    assert.equal(summary.reference,20);assert.equal(summary.pcm,20);assert.deepEqual(errors,[]);
    return summary;
  }finally{await page.close();}
}
try{
  const baseline=await observe(false),control=await observe(true);
  assert.ok(baseline.packets>0,'Baseline must demonstrate actual inbound RTP packets');
  assert.equal(baseline.samples,0,'Absent sink must reproduce zero rendered samples');
  assert.ok(control.packets>0&&control.samples>0,'Control must receive RTP and render audio samples');
  assert.ok(control.sinks.some(s=>s.played),'Control audio sink must actually play');
  assert.equal(baseline.opus,0,'Original zero Opus matches must reproduce');
  assert.equal(control.opus,20,'Audio sink control must restore all original Opus matches');
  console.log('CONFIRMED historical benchmark observation defect: RTP arrived but absent audio sink prevented Opus detector; actual PCM 20/20 in both');
}finally{await browser.close();}
