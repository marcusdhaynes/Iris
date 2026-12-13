import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const browser=await chromium.launch({headless:true,channel:'chrome',args:['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream','--disable-features=WebRtcHideLocalIpsWithMdns']});
try{
 const ctx=await browser.newContext({permissions:['camera','microphone'],serviceWorkers:'block'});
 const a=await ctx.newPage(),b=await ctx.newPage();
 await Promise.all([a,b].map(p=>p.goto('http://127.0.0.1:8000/web/call.html?video=1')));
 assert.equal(await a.locator('#video-mode').isChecked(),true);
 assert.equal(await b.locator('#video-mode').isChecked(),true);
 await a.locator('#offer').click();
 await a.waitForFunction(()=>document.querySelector('#outgoing').value.length>0);
 const offer=await a.locator('#outgoing').inputValue();assert.match(JSON.parse(offer).sdp,/m=video /);
 await b.locator('#incoming').fill(offer);await b.locator('#answer').click();
 await b.waitForFunction(()=>document.querySelector('#outgoing').value.length>0);
 const answer=await b.locator('#outgoing').inputValue();assert.match(JSON.parse(answer).sdp,/m=video /);
 await a.locator('#incoming').fill(answer);await a.locator('#connect').click();
 await Promise.all([a,b].map(p=>p.waitForFunction(()=>{const v=document.querySelector('#remote-video');return !v.hidden&&v.videoWidth>0&&v.srcObject?.getVideoTracks().length>0},{},{timeout:25000})));
 await a.evaluate(()=>window.dispatchEvent(new CustomEvent('iris-video-pip',{detail:true})));assert.ok(await a.locator('#remote-video').isVisible());assert.ok(await a.locator('#offer').isHidden());assert.ok(await a.locator('#local-video').isHidden());await a.evaluate(()=>window.dispatchEvent(new CustomEvent('iris-video-pip',{detail:false})));assert.ok(await a.locator('#offer').isVisible());
 for(const p of [a,b]){assert.equal(await p.evaluate(()=>window.__irisDirectBusy),true);await p.locator('#end').click();assert.equal(await p.evaluate(()=>window.__irisDirectBusy),false);assert.equal(await p.locator('#remote-video').isHidden(),true)}
 await a.goto('http://127.0.0.1:8000/web/?quick=call');await a.locator('.iris-dialer').waitFor({state:'visible'});
 assert.equal(await a.evaluate(()=>window.__irisQuickAction('not-an-action')),false);
 assert.equal(await a.evaluate(()=>new URL(location.href).searchParams.has('quick')),false);
 console.log('PASS direct video invitation, bidirectional video render, cleanup and PWA route validation');
 await ctx.close();
}finally{await browser.close()}
