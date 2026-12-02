import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
const origin='https://marcusdhaynes.github.io',home=origin+'/Iris/',api='https://tbrqqjrzknhdnwcpkqro.supabase.co';
const browser=await chromium.launch({headless:true,channel:'chrome',args:['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream','--disable-features=WebRtcHideLocalIpsWithMdns']});
try{
const relay=process.env.IRIS_TEST_TURN_URL;const rounds=relay?3:10;
for(let i=1;i<=rounds;i++){
 const ids=['00000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000002'];
 const profiles=ids.map((user_id,j)=>({user_id,identity:'id-'+j,iris_number:'number-'+j,username:'voice_test_'+j,subscriber_number:2000000000+j,iris_prefix:'0',chosen_digits:String(2000000000+j),real_number:null}));
 const devices=[],calls=[],ice=new Map();let seq=0,iceDelivered=0;const strip=s=>s?.replace(/^a=candidate:.*\r?\n/gm,'').replace(/^a=end-of-candidates\r?\n/gm,'');
 async function contextFor(j){
  const ctx=await browser.newContext({serviceWorkers:'block',permissions:['microphone']});
  await ctx.addInitScript(relayed=>{const P=window.RTCPeerConnection;window.__voiceConnections=[];window.RTCPeerConnection=class extends P{constructor(config={}){super(relayed?config:{...config,iceServers:[]});window.__voiceConnections.push(this)}}},!!relay);
  await ctx.route(origin+'/**',async route=>{const u=new URL(route.request().url()),name=u.pathname.slice(6)||'index.html';try{return route.fulfill({contentType:name.endsWith('.mjs')?'text/javascript':name.endsWith('.css')?'text/css':name.endsWith('.svg')?'image/svg+xml':'text/html',body:await readFile(new URL('../web/'+name,import.meta.url))})}catch{return route.fulfill({status:404})}});
  await ctx.route(api+'/**',async route=>{
   const u=new URL(route.request().url()),m=route.request().method(),headers={'Access-Control-Allow-Origin':origin,'Access-Control-Allow-Headers':'apikey,authorization,content-type,prefer','Access-Control-Allow-Methods':'GET,POST,PATCH,OPTIONS,DELETE'};
   const json=body=>route.fulfill({headers,json:body});if(m==='OPTIONS')return route.fulfill({status:204,headers});
   if(u.pathname==='/auth/v1/settings')return json({external:{}});
   if(u.pathname==='/auth/v1/token')return json({access_token:'test-access-'+j,refresh_token:'test-refresh-'+j,expires_in:3600});
   if(u.pathname==='/auth/v1/user')return json({id:ids[j],email:'voice'+j+'@example.invalid'});
   if(u.pathname.endsWith('/iris_accounts'))return json([profiles[j]]);
   if(u.pathname.endsWith('/iris_devices')){if(m==='POST')devices.push(route.request().postDataJSON());let own=devices.filter(d=>d.user_id===ids[j]);if(u.searchParams.has('id'))own=own.filter(d=>'eq.'+d.id===u.searchParams.get('id'));if(m==='PATCH')for(const d of own)Object.assign(d,route.request().postDataJSON());return json(own)}
   if(u.pathname.endsWith('/iris_burners'))return json([]);
   if(u.pathname.endsWith('/rpc/iris_exchange_ice')){const a=route.request().postDataJSON(),r=calls.find(c=>c.id===a.p_id);if(!r||a.p_revision!==r.revision||![r.from,r.to].includes(a.p_device))return json(null);const key=r.id+':'+r.revision+':';ice.set(key+a.p_device,a.p_candidates);const other=ice.get(key+(a.p_device===r.from?r.to:r.from))||[];iceDelivered+=other.length;return json(other)}
   if(u.pathname.endsWith('/rpc/iris_voice')){
    const a=route.request().postDataJSON(),device=a.p_device,action=a.p_action;
    const project=r=>r?{id:r.id,side:r.from===device?'out':'in',peer:r.from===device?r.callee_label:r.caller_label,state:r.state,offer:strip(r.offer),answer:strip(r.answer),revision:r.revision,expires_at:new Date(Date.now()+90000).toISOString()}:null;
    if(action==='start'){const target=profiles.find(p=>'@'+p.username===a.p_target||'+'+p.iris_prefix+p.chosen_digits===a.p_target);const to=devices.find(d=>d.user_id===target?.user_id&&d.id!==device);if(!to)return json({error:'Recipient is offline.'});const r={id:String(++seq),from:device,to:to.id,caller_label:'@'+profiles[j].username,callee_label:a.p_target,state:'ringing',offer:a.p_sdp,answer:null,revision:1};calls.push(r);return json(project(r))}
    const r=a.p_id?calls.find(c=>c.id===a.p_id&&(c.from===device||c.to===device)):calls.find(c=>c.to===device&&c.state==='ringing');if(!r)return json(null);
    if(action==='answer'){r.answer=a.p_sdp;r.state='answered'}if(action==='end'||action==='decline')r.state=action==='end'?'ended':'declined';if(action==='restart'){r.offer=a.p_sdp;r.answer=null;r.revision++}return json(project(r));
   }
   return route.fulfill({status:404,headers});
  });return ctx;
 }
 const ca=await contextFor(0),cb=await contextFor(1);try{
  const a=await ca.newPage(),b=await cb.newPage();
  for(const [page,j] of [[a,0],[b,1]]){await page.goto(home);await page.getByRole('button',{name:'Your profile'}).click();await page.locator('#accountEmail').fill('voice'+j+'@example.invalid');await page.locator('#accountPassword').fill('synthetic-password');await page.locator('#accountLogin').click();await page.getByText('voice'+j+'@example.invalid',{exact:true}).waitFor({timeout:10000});await page.getByRole('button',{name:'Close account'}).click();}
  if(relay){for(const page of [a,b]){await page.locator('nav').getByRole('button',{name:'Connect',exact:true}).click();await page.getByRole('button',{name:'Iris internet call',exact:true}).click();await page.getByRole('button',{name:'Network · Direct Only',exact:true}).click();await page.getByRole('textbox',{name:'TURN Server Address'}).fill(relay);await page.getByRole('textbox',{name:'TURN Username'}).fill(process.env.IRIS_TEST_TURN_USER);await page.getByLabel('TURN Password',{exact:true}).fill(process.env.IRIS_TEST_TURN_PASSWORD);await page.getByRole('checkbox',{name:'Relay Only'}).check();await page.getByRole('button',{name:'Save',exact:true}).click();await page.getByRole('button',{name:'Cancel',exact:true}).click()}}
  await a.locator('nav').getByRole('button',{name:'Connect',exact:true}).click();if(i%2)await a.getByRole('button',{name:'Iris internet call',exact:true}).click();else await a.locator('.detail-head').getByRole('button',{name:'Voice call',exact:true}).click();
  await a.getByRole('textbox',{name:'Iris Username Or Number'}).fill(i%2?'@voice_test_1':'+02000000001');await a.getByRole('dialog',{name:'Iris Call'}).getByRole('button',{name:'Call',exact:true}).click();
  const da=a.getByRole('dialog',{name:'Iris Call'}),db=b.getByRole('dialog',{name:'Iris Call'});await db.getByRole('button',{name:'Answer',exact:true}).waitFor({timeout:15000});await db.getByRole('button',{name:'Answer',exact:true}).click();
  await Promise.all([da.getByText('Connected · Private Internet Call',{exact:true}).waitFor({timeout:15000}),db.getByText('Connected · Private Internet Call',{exact:true}).waitFor({timeout:15000})]);
  for(const page of [a,b])await page.waitForFunction(async()=>{const pc=window.__voiceConnections.at(-1);if(!pc)return false;return [...(await pc.getStats()).values()].some(r=>r.type==='inbound-rtp'&&r.kind==='audio'&&r.packetsReceived>0)},{},{timeout:10000});
  if(relay){for(const page of [a,b])await page.waitForFunction(async()=>{const pc=window.__voiceConnections.at(-1),s=await pc.getStats();return [...s.values()].some(r=>r.type==='transport'&&s.get(s.get(r.selectedCandidatePairId)?.localCandidateId)?.candidateType==='relay')},{},{timeout:15000})}
  await da.getByRole('button',{name:'Mute',exact:true}).click();assert.equal(await a.evaluate(()=>window.__voiceConnections.at(-1).getSenders().find(s=>s.track?.kind==='audio').track.enabled),false);
  await da.getByRole('button',{name:'Unmute',exact:true}).click();assert.equal(await a.evaluate(()=>window.__voiceConnections.at(-1).getSenders().find(s=>s.track?.kind==='audio').track.enabled),true);
  const before=await Promise.all([a,b].map(page=>page.evaluate(async()=>{const p=window.__voiceConnections.at(-1);return {ufrag:p.localDescription.sdp.match(/^a=ice-ufrag:(.+)$/m)[1],packets:[...(await p.getStats()).values()].filter(r=>r.type==='inbound-rtp'&&r.kind==='audio').reduce((n,r)=>n+r.packetsReceived,0)}})));await da.getByRole('button',{name:'Reconnect',exact:true}).click();await da.getByRole('button',{name:'Reconnect',exact:true}).waitFor();await a.waitForFunction(()=>!Array.from(document.querySelectorAll('button')).find(b=>b.textContent==='Reconnect')?.disabled,{},{timeout:20000});assert.equal(calls.at(-1).revision,2);for(const [j,page] of [a,b].entries()){await page.waitForFunction(async old=>{const p=window.__voiceConnections.at(-1);return p.signalingState==='stable'&&p.connectionState==='connected'&&p.localDescription.sdp.match(/^a=ice-ufrag:(.+)$/m)[1]!==old.ufrag&&[...(await p.getStats()).values()].some(r=>r.type==='inbound-rtp'&&r.kind==='audio'&&r.packetsReceived>old.packets)},before[j],{timeout:20000})}await da.getByRole('button',{name:'End Call',exact:true}).click();await db.waitFor({state:'hidden',timeout:10000});assert.equal(calls.at(-1).state,'ended');assert.ok(iceDelivered>0,'Trickle candidates must be delivered independently of SDP');
  assert.ok(await a.evaluate(()=>window.__voiceConnections.at(-1).connectionState==='closed'));assert.ok(await b.evaluate(()=>window.__voiceConnections.at(-1).connectionState==='closed'));
  console.log((relay?'PASS Relay Voice ':'PASS Online Voice ')+i+'/'+rounds+' · independent browser sessions, online dial, ring/answer, candidate-only ICE exchange, bidirectional RTP, mute, ICE restart and resumed audio, remote hangup and cleanup');
 }finally{await ca.close();await cb.close()}
}
}finally{await browser.close()}