process.on('unhandledRejection',e=>{const m=String(e&&e.message||e).replace(/%/g,'%25').replace(/\r/g,'%0D').replace(/\n/g,'%0A');console.log('::error::LAYOUT-FAIL luxe-design '+m.slice(0,600));console.log('::error::LAYOUT-STACK luxe-design '+String(e&&e.stack||'').split('\n').slice(1,5).join(' | ').replace(/%/g,'%25').slice(0,800));process.exit(1)});
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {mkdir,readFile} from 'node:fs/promises';
const directory='tests/design-qualification';
await mkdir(directory,{recursive:true});
const stages=(await readFile('web/luxe-refinement.css','utf8')).split(/(?=\/\* Pass \d+)/).filter(s=>s.trim());
assert.equal(stages.length,10);
await mkdir('tests/design-refinement',{recursive:true});
await mkdir('tests/dracula-qualification',{recursive:true});
const finishes=['cathedral','aurora','velvet'];
const setFinish=(page,dracula)=>page.evaluate(async dracula=>{const {setDesign}=await import('./luxe-ui.mjs?v=100');setDesign({dracula})},dracula);
const geometry=page=>page.locator('.chat-detail').evaluate(root=>{const origin=root.getBoundingClientRect(),props=['borderTopLeftRadius','borderTopRightRadius','borderBottomLeftRadius','borderBottomRightRadius','borderTopWidth','borderRightWidth','borderBottomWidth','borderLeftWidth','fontSize','fontFamily','fontWeight','lineHeight','paddingTop','paddingRight','paddingBottom','paddingLeft','marginTop','marginRight','marginBottom','marginLeft'];return [root,...root.querySelectorAll('*')].filter(n=>{const r=n.getBoundingClientRect();return r.width>0&&r.height>0}).map(n=>{const r=n.getBoundingClientRect(),s=getComputedStyle(n);return [n.tagName,n.getAttribute('class'),...[r.x-origin.x,r.y-origin.y,r.width,r.height].map(v=>Math.round(v*64)/64),...props.map(p=>s[p])]})});
let geometryPasses=0;
const browser=await chromium.launch({headless:true,channel:'chrome'});
const sizes=[[360,780],[390,844],[414,896],[768,1024],[1440,900]];
let passes=0;
try{
for(const [width,height] of sizes){
 const page=await browser.newPage({viewport:{width,height},reducedMotion:'reduce',serviceWorkers:'block'});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.route('https://tbrqqjrzknhdnwcpkqro.supabase.co/**',r=>r.fulfill({contentType:'application/json',body:'{"external":{}}'}));
 await page.goto('http://127.0.0.1:8000/web/');
 await page.locator('#nav button').nth(1).waitFor();
 assert.equal(await page.locator('#iris-ui-toggle,#command kbd').count(),0);
 assert.equal(await page.locator('#nav button').count(),2);
 const chooseLayout=async label=>{await page.locator('#profile').click();const d=page.locator('.iris-account-overlay');await d.getByRole('button',{name:'Settings',exact:true}).click();await d.getByRole('button',{name:'Appearance',exact:true}).click();await d.getByRole('button',{name:label,exact:true}).click();await page.keyboard.press('Escape');await d.waitFor({state:'hidden'})};
 await chooseLayout('Alternate Interface');assert.equal(await page.locator('html').getAttribute('data-iris-ui'),'luxe');
 assert.equal(await page.locator('#nav button').count(),5);
 const check=async(name,locator)=>{
  await locator.waitFor({state:'visible'});
  assert.equal(await page.locator('html').getAttribute('data-iris-ui'),'luxe');
  assert.equal(await page.locator('html').evaluate(n=>getComputedStyle(n).scrollbarWidth),'none');
  assert.ok(await locator.evaluate(n=>{const r=n.getBoundingClientRect();return r.width>0&&r.height>0&&r.left>=-2&&r.top>=-2&&r.right<=innerWidth+2&&r.bottom<=innerHeight+2}),name+' exceeds viewport '+width+'×'+height);
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),name+' horizontal overflow');
  await page.screenshot({path:directory+'/'+String(++passes).padStart(2,'0')+'-'+name+'-'+width+'x'+height+'.png',animations:'disabled'});
  console.log('PASS design '+passes+'/20 '+name+' '+width+'×'+height);
  if(width===390&&height===844&&name!=='chat'){for(const finish of finishes){await setFinish(page,finish);await page.screenshot({path:'tests/dracula-qualification/luxe-'+finish+'-'+name+'.png',animations:'disabled'});}await setFinish(page,'original');}
  if(width===390&&height===844){
   // Snapshot each cumulative CSS stage on the same fixture and same viewport.
   // The actual loaded stylesheet is restored before qualification continues.
   const stylesheet=page.locator('link[href*="luxe-refinement.css"]');
   await stylesheet.evaluate(n=>n.disabled=true);
   try{
    for(let n=0;n<=stages.length;n++){
     const style=await page.addStyleTag({content:stages.slice(0,n).join('\n')||'/* unrefined stylesheet baseline */'});
     try{await page.screenshot({path:'tests/design-refinement/'+String(n).padStart(2,'0')+'-'+name+'.png',animations:'disabled'})}
     finally{await style.evaluate(n=>n.remove())}
    }
   }finally{await stylesheet.evaluate(n=>n.disabled=false)}
  }
 };
 // Exercise actual social renderer, navigation, cards and design tokens.
 await page.getByRole('button',{name:'Home',exact:true}).click();
 await page.locator('.luxe-discover-hero').waitFor();assert.equal(await page.locator('.luxe-highlight-card').count(),2);
 assert.ok(await page.locator('.luxe-discover-hero').evaluate(n=>getComputedStyle(n).borderRadius==='16px'));
 await check('social',page.locator('.flow-main'));
 // Isolate conversation transport exactly as the existing Connect browser suite does.
 // The signed-out account overlay must not handle the fixture's RPC or publish a competing account state.
 const overlayPattern='**/account-overlay.mjs?*';
 await page.route(overlayPattern,r=>r.fulfill({contentType:'application/javascript',body:''}));
 await page.reload();await page.getByRole('button',{name:'Chats',exact:true}).click();
 await page.locator('.connect-quick').waitFor();
 await page.evaluate(()=>{
  const peer={id:'00000000-0000-4000-8000-000000000002',username:'elara',nickname:'Elara',number:'+02000000001',friend:'accepted',saved:true};
  const at=new Date(Date.now()-900000).toISOString();
  const state={peers:[peer],calls:[{id:'call-design',peer:peer.id,direction:'incoming',state:'ended',created_at:at,ended_at:new Date(Date.parse(at)+14000).toISOString()}],messages:[{id:'design-1',peer:peer.id,direction:'outgoing',body:'Are you free for a quick call later?',created_at:at,protected:false},{id:'design-2',peer:peer.id,direction:'incoming',body:'I have something to show you!',created_at:new Date(Date.parse(at)+20000).toISOString(),protected:false}]};
  window.addEventListener('iris-connect-rpc',e=>{e.preventDefault();e.stopImmediatePropagation();const d=e.detail;d.complete(null,d.action==='sync'?structuredClone(state):d.action==='preferences_get'?{prefs:{},revision:0}:{ok:true})},true);
  window.dispatchEvent(new CustomEvent('iris-device-state',{detail:{signedIn:true,userId:'00000000-0000-4000-8000-000000000001',localId:'design-fixture',devices:[],messages:[]}}));
 });
 await page.locator('.inbox .rows .row').first().click();
 await page.locator('.chat-msg-group .bubble').first().waitFor();
 assert.equal(await page.locator('.chat-stream').evaluate(n=>getComputedStyle(n).scrollbarWidth),'none');
 assert.ok(await page.locator('.chat-msg-group .bubble').first().evaluate(n=>getComputedStyle(n).backgroundImage!=='none'));
 await check('chat',page.locator('.chat-detail'));
 if(width===360){await page.evaluate(()=>{localStorage.setItem('iris.speedDial:00000000-0000-4000-8000-000000000001',JSON.stringify(['00000000-0000-4000-8000-000000000002','','']));window.__irisQuickAction('video-slot1')});const d=page.getByRole('dialog',{name:'Video Call'});await d.waitFor();assert.ok((await d.innerText()).includes('Elara'));await d.getByRole('button',{name:'Close',exact:true}).click();assert.equal(await page.evaluate(()=>window.__irisQuickAction('video-slot4')),false);console.log('PASS widget speed dial resolves current account contact and rejects invalid slot');}
 for(const mode of ['luxe','classic']){
  await page.evaluate(async mode=>{const {setDesign}=await import('./luxe-ui.mjs?v=100');setDesign({mode,dracula:'original'})},mode);
  await page.locator('.chat-detail').waitFor();const baseline=await geometry(page);
  assert.ok(baseline.length>20,'geometry fixture must contain real chat elements');
  for(const finish of finishes){await setFinish(page,finish);assert.deepEqual(await geometry(page),baseline,mode+' '+finish+' changed chat geometry '+width+'x'+height);assert.equal(await page.locator('html').getAttribute('data-iris-dracula'),finish);geometryPasses++;console.log('PASS Dracula paint-only geometry '+mode+' '+finish+' '+width+'x'+height);if(width===390&&height===844)await page.screenshot({path:'tests/dracula-qualification/'+mode+'-'+finish+'-chat.png',animations:'disabled'});}
 }
 await page.evaluate(async()=>{const {setDesign}=await import('./luxe-ui.mjs?v=100');setDesign({mode:'luxe',dracula:'original'})});
 // Restore the actual account module before exercising its call and settings DOM.
 await page.unroute(overlayPattern);await page.reload();await page.locator('.iris-voice').waitFor({state:'attached'});
 assert.equal(await page.locator('html').getAttribute('data-iris-ui'),'luxe');
 // Inspect the real active-call dialog's design layer with a controlled presentation state.
 await page.evaluate(()=>{const d=document.querySelector('.iris-voice');d.classList.add('luxe-connected');d.querySelector('h2').textContent='Elara';d.querySelector('.luxe-call-face').textContent='E';d.querySelector('.voice-clock').textContent='14:27';d.querySelector('.voice-quality').textContent='Connection quality';d.showModal()});
 assert.equal(await page.locator('.luxe-call-wave i').count(),64);await page.locator('.luxe-call-avatar').waitFor();
 await check('call',page.locator('.iris-voice'));await page.evaluate(()=>document.querySelector('.iris-voice').close());
 await page.getByRole('button',{name:'Your Profile',exact:true}).click();
 const account=page.getByRole('dialog',{name:'Somniel Account'});
 await account.getByRole('button',{name:'Settings',exact:true}).click();
 await account.getByRole('button',{name:'Appearance',exact:true}).click();
 await page.locator('.luxe-tone-selector:not(.iris-interface-layout)').waitFor();assert.equal(await page.locator('.luxe-theme-swatch').count(),4);
 await check('settings',account);
 // Exercise real variant state, not screenshot placeholders.
 await page.getByRole('button',{name:'Midnight Cathedral',exact:true}).click();assert.equal(await page.locator('html').getAttribute('data-iris-dracula'),'cathedral');await page.getByRole('button',{name:'Original',exact:true}).click();assert.equal(await page.locator('html').getAttribute('data-iris-dracula'),'original');
 await page.getByRole('button',{name:'Cyan Accent'}).click();assert.equal(await page.locator('html').getAttribute('data-iris-accent'),'cyan');
 await page.getByRole('button',{name:'Light',exact:true}).click();assert.equal(await page.locator('html').getAttribute('data-iris-tone'),'light');
 await page.getByRole('button',{name:'Dark',exact:true}).click();await page.getByRole('button',{name:'Violet Accent'}).click();
 await page.keyboard.press('Escape');await account.waitFor({state:'hidden'});
 await page.reload();await page.locator('#nav button').nth(4).waitFor();assert.equal(await page.locator('html').getAttribute('data-iris-ui'),'luxe');
 await chooseLayout('Classic Interface');assert.equal(await page.locator('html').getAttribute('data-iris-ui'),'classic');assert.equal(await page.locator('#nav button').count(),2);
 if(width===390&&height===844){
  await page.locator('#nav [data-module="Social"]').click();await page.locator('.flow-lens').filter({hasText:'Collections'}).click();
  await page.locator('#profile').click();const d=page.locator('.iris-account-overlay');
  await d.getByRole('button',{name:'Settings',exact:true}).click();await d.getByRole('button',{name:'Notifications',exact:true}).click();
  await page.reload();await d.waitFor({state:'visible'});await d.getByRole('button',{name:'Notifications',exact:true}).waitFor();
  assert.equal(await d.getByRole('button',{name:'Notifications',exact:true}).getAttribute('aria-pressed'),'true');
  assert.equal(await page.locator('#nav [data-module="Social"]').getAttribute('aria-current'),'page');
  assert.equal(await page.locator('.flow-lens').filter({hasText:'Collections'}).getAttribute('aria-pressed'),'true');
  await page.keyboard.press('Escape');await d.waitFor({state:'hidden'});
  console.log('PASS navigation restoration across reload: Settings section and Social lens');
 }
 assert.deepEqual(errors,[]);await page.close();
}
assert.equal(passes,20);assert.equal(geometryPasses,30);
}finally{await browser.close()}
