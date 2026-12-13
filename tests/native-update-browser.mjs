process.on('uncaughtException',e=>{const m=String(e&&e.message||e).replace(/%/g,'%25').replace(/\r/g,'%0D').replace(/\n/g,'%0A');console.log('::error::LAYOUT-FAIL native-update-browser '+m.slice(0,600));console.log('::error::LAYOUT-STACK native-update-browser '+String(e&&e.stack||'').split('\n').slice(1,5).join(' | ').replace(/%/g,'%25').slice(0,800));process.exit(1)});
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
const browser=await chromium.launch({headless:true,channel:'chrome'});
try{
 const page=await browser.newPage({viewport:{width:1280,height:800}});
 await page.addInitScript(()=>{window.nativeMessages=[];window.IrisNativeUpdate={postMessage:s=>window.nativeMessages.push(s)}});
 await page.goto('http://127.0.0.1:8000/web/');
 await page.waitForFunction(()=>window.nativeMessages.includes('ready'));
 await page.evaluate(()=>window.__irisVoiceBusy=()=>false);
 await page.getByRole('button',{name:'Your Profile',exact:true}).click();
 const account=page.getByRole('dialog',{name:'Somniel Account'});
 await account.getByRole('button',{name:'Settings',exact:true}).click();
 await account.getByRole('button',{name:'Updates',exact:true}).click();
 await page.evaluate(()=>window.dispatchEvent(new CustomEvent('iris-native-update-status',{detail:{version:'1.0.42',status:'Ready',permission:true,confirmation:false}})));
 await page.getByText('Iris 1.0.42',{exact:true}).waitFor();
 await page.getByRole('button',{name:'Update Now',exact:true}).click();
 assert.ok(await page.evaluate(()=>window.nativeMessages.includes('check')));
 assert.equal(await page.evaluate(()=>window.__irisReserveUpdate()),true);
 assert.equal(await page.evaluate(()=>window.__irisReserveUpdate()),false);
 await page.evaluate(()=>window.__irisReleaseUpdate());
 assert.equal(await page.evaluate(()=>{window.__irisVoiceBusy=()=>true;return window.__irisReserveUpdate()}),false);
 assert.equal(await page.evaluate(()=>{window.__irisVoiceBusy=()=>false;window.__irisRecordingWrites=1;return window.__irisReserveUpdate()}),false);
 assert.equal(await page.evaluate(()=>{window.__irisRecordingWrites=0;const d=document.createElement('dialog');document.body.append(d);d.showModal();const result=window.__irisReserveUpdate();d.close();d.remove();return result}),false);
 assert.equal(await page.evaluate(()=>window.__irisReserveUpdate()),true);
 await page.evaluate(()=>window.__irisReleaseUpdate());
 console.log('PASS native bridge, single-click Update Now, call/recording/dialog deferral and reservation');
}finally{await browser.close()}
