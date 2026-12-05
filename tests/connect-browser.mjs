import {chromium} from 'playwright';import assert from 'node:assert/strict';
const browser=await chromium.launch({headless:true,channel:'chrome'});
try{
 const page=await browser.newPage({viewport:{width:1280,height:800}});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 // Isolate the UI's transport contract from the actual account overlay. All fixture data lives in this test only.
 await page.route('**/account-overlay.mjs?*',r=>r.fulfill({contentType:'application/javascript',body:''}));
 await page.goto('http://127.0.0.1:8000/web/');
 await page.locator('.connect-quick').waitFor();
 assert.equal(await page.locator('.inbox .rows .row').count(),0);
 await page.evaluate(()=>{
 const p={id:'00000000-0000-4000-8000-000000000002',username:'actual_caller',number:'+02000000001',friend:'none',saved:false};
 const data={peers:[p],calls:[{id:'c1',peer:p.id,direction:'incoming',state:'ended',created_at:'2026-12-05T01:00:00Z',ended_at:'2026-12-05T01:00:20Z'}],messages:[]};
 window.addEventListener('iris-connect-rpc',e=>{e.preventDefault();e.stopImmediatePropagation();const d=e.detail;if(d.action==='sync')d.complete(null,structuredClone(data));else{if(d.action==='send')data.messages.push({id:d.opts.p_id,peer:p.id,direction:'outgoing',body:d.opts.p_body,created_at:new Date().toISOString()});if(d.action==='save')Object.assign(p,d.opts.p_data,{saved:true});if(d.action==='friend')p.friend='outgoing';if(d.action==='read')p.read_at=new Date().toISOString();d.complete(null,{ok:true})}},true);
 window.dispatchEvent(new CustomEvent('iris-device-state',{detail:{signedIn:true,userId:'00000000-0000-4000-8000-000000000001',localId:'test',devices:[],messages:[]}}));
 });
 await page.locator('.inbox .rows .row').first().click();
 await page.locator('.activity-card').getByText(/Missed ·/).waitFor();
 await page.getByRole('button',{name:'Save contact',exact:true}).click();
 await page.getByRole('textbox',{name:'Nickname',exact:true}).fill('My friend');
 await page.getByRole('textbox',{name:'Notes',exact:true}).fill('Private note');
 await page.getByRole('dialog').getByRole('button',{name:'Save contact',exact:true}).click();
 await page.locator('.detail-head').getByText('My friend',{exact:true}).waitFor();
 await page.getByRole('button',{name:'Add friend',exact:true}).click();
 await page.getByText('Request sent',{exact:true}).waitFor();
 await page.getByRole('textbox',{name:'Message My friend',exact:true}).fill('Hello from Iris');
 await page.getByRole('button',{name:'Send message',exact:true}).click();
 await page.locator('.msg.out').getByText('Hello from Iris',{exact:true}).waitFor();
 await page.locator('.detail .tabs').getByRole('button',{name:'Calls',exact:true}).click();
 assert.equal(await page.locator('.msg').count(),0);
 await page.locator('.detail .tabs').getByRole('button',{name:'All',exact:true}).click();
 await page.setViewportSize({width:390,height:844});
 assert.ok(await page.locator('.detail').isVisible());
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
 await page.evaluate(()=>window.dispatchEvent(new CustomEvent('iris-device-state',{detail:{signedIn:false,localId:'',devices:[],messages:[]}})));
 assert.equal(await page.locator('.msg').count(),0);assert.equal(await page.locator('.inbox .rows .row').count(),0);assert.equal(await page.getByText('My friend',{exact:true}).count(),0);
 assert.deepEqual(errors,[]);
 console.log('PASS Connect empty state, missed call, private contact, friendship, messages, filters and mobile bounds');
}finally{await browser.close()}
