// Synthetic behavioral checks using exact canonical adapter snapshot blobs
// 3d140f27c554b4013fe9f4ed43520fe660cdf308 and 35a1b9c59416fa57c60b90cfca402c3ae6ae934a.
// These snapshots are test-only and no live account, provider, or credentials are used.
import {createRequire} from 'node:module';import {fileURLToPath} from 'node:url';
const require=createRequire(import.meta.url),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const web=p=>fs.readFileSync(path.join(root,'web',p),'utf8');
const fixture=p=>fs.readFileSync(path.join(root,'tests','fixtures','somniel-owner-consent',p),'utf8');
const overlay=web('account-overlay.mjs'),authWindow=web('auth-window.mjs'),indexHtml=web('index.html'),launchHtml=web('owner-approval-launch.html');
const data=s=>'data:text/javascript;base64,'+Buffer.from(s).toString('base64');
const adapterSource=fixture('direct-owner-consent-client.mjs').replace("'./shellagram-consent-intent.mjs'",JSON.stringify(data(fixture('shellagram-consent-intent.mjs'))));
const actualAdapter=await import(data(adapterSource)),helper=await import('../web/iris-owner-consent.mjs');

const {webcrypto}=require('node:crypto'),vm=require('node:vm'),assert=require('node:assert/strict'),{test}=require('node:test');
const storage=()=>{const m=new Map;return {getItem:k=>m.get(k)||null,setItem:(k,v)=>m.set(k,String(v)),removeItem:k=>m.delete(k)}};
const makeWin=(initial,{frame=false}={})=>{let url=initial;const nav=[],win={location:{get href(){return url},get origin(){return new URL(url).origin},get pathname(){return new URL(url).pathname},get search(){return new URL(url).search},get hash(){return new URL(url).hash},assign:x=>nav.push(x)},history:{replaceState(_a,_b,x){url=new URL(x,url).href}}};win.top=frame?{}:win;return {win,nav}};
const applicant='synthetic-owner',token='test-identity-bearer',opaque='L'.repeat(43),code='R'.repeat(43);
function identity(events,bad=false){let signed=false;return {get signedIn(){return signed},async exchangeCode(c,v){events.push(['exchange',v]);assert.equal(c,'synthetic-code');if(bad)throw Error('Invalid PKCE');signed=true},async restore(){signed=true;return true},async getUser(){return signed?{id:applicant}:null},async authenticatedToken(opts){assert.equal(signed,true);events.push(['token',opts]);return token},async request(path,body,bearer){assert.match(path,/somniel-shellagram-owner-intent$/);assert.equal(bearer,token);assert.equal(body.callback,helper.CALLBACK);assert.equal(body.appId,helper.APP);events.push(['authority',body]);return body.op==='begin'?{kind:'approval-required',launch:opaque}:{kind:'connected'}}}}
function loadFor(registered=true){return async url=>url.includes('direct-owner-consent-client')?actualAdapter:{qualifiedShellagramOwnerConsent:(app,cb)=>{assert.equal(app,helper.APP);assert.equal(cb,helper.CALLBACK);return registered?{callback:helper.CALLBACK,approvalURL:helper.APPROVAL,officialOwnerApprovalReady:true}:null}}}
async function create({url=helper.CALLBACK,native=false,mobile=false,receiver=false,frame=false,registered=true,bad=false}={}){
 const {win,nav}=makeWin(url,{frame});const session=storage(),local=storage(),events=[],popups=[],locals=[],say=[];let task,listener;
 const account=identity(events,bad),ownerAdapter=await helper.loadIrisOwnerConsent({identity:account,nativeAuth:native,mobile,receiverMode:receiver,storage:session,win,load:loadFor(registered)});
 const popup={closed:false,location:{href:'about:blank'},close(){this.closed=true}};
 Object.assign(win,{open(url){popups.push(url);return popup},addEventListener(k,l){if(k==='message')listener=l},removeEventListener(){},IrisNativeAuth:{postMessage:s=>locals.push(JSON.parse(s))}});
 const ctx={window:win,location:win.location,sessionStorage:session,localStorage:local,URL,URLSearchParams,TextEncoder,btoa,crypto:webcrypto,account,ownerAdapter,nativeAuth:native,mobileWeb:()=>mobile,receiverMode:receiver,busy:false,NATIVE_PENDING:'native-pending',MOBILE_MARKER:'mobile-marker',RECEIVER:'receiver',run:f=>{task=f().catch(e=>events.push(['error',e.message]));return task},say:x=>say.push(x),enter:async()=>events.push(['enter']),open:()=>events.push(['open']),setTimeout:()=>1,clearTimeout(){},setInterval:()=>1,clearInterval(){},oauthURL:(p,c,ch)=>c+'?p='+p+'&ch='+ch};
 const start=overlay.indexOf("const POPUP_KEY="),end=overlay.indexOf("for(const b of mount.querySelectorAll('[data-provider-id]'))b.onclick=event=>");assert.ok(start>=0&&end>start);
 vm.runInNewContext(overlay.slice(start,end).replace('void prepareOAuth().catch(()=>{});','globalThis.initial=prepareOAuth();')+'\nglobalThis.start=providerPopup;',ctx);
 await ctx.initial;
 return {ownerAdapter,events,nav,session,win,popup,popups,locals,say,start:(provider,checked)=>ctx.start(provider,checked),message:async({origin=win.location.origin,source=popup,nonce,error=false}={})=>{listener({origin,source,data:{type:'iris-oauth-result',nonce,code:'synthetic-code',error}});await task},packet:()=>new URLSearchParams(new URL(popups[0]).hash.slice(1))};
}
const makeFormDoc=forms=>({createElement:tag=>tag==='form'?{children:[],append(x){this.children.push(x)},submit(){forms.push(this)}}:{},body:{append(){}}});
test('checked real Iris popup PKCE completes first, same-tab opaque launch is posted once, owner return consumed',async()=>{
 const s=await create();assert.ok(s.ownerAdapter);s.start('custom:telegram',true);const params=s.packet();assert.equal(params.get('owner_consent'),'1');assert.equal(s.nav.length,0);
 await s.message({nonce:params.get('nonce')});assert.deepEqual(s.nav,[helper.RELAY]);assert.equal(s.popup.closed,true);
 const ex=s.events.findIndex(e=>e[0]==='exchange'),auth=s.events.findIndex(e=>e[0]==='authority');assert.ok(ex>=0&&auth>ex);
 assert.equal(params.get('challenge'),Buffer.from(await webcrypto.subtle.digest('SHA-256',Buffer.from(s.events[ex][1]))).toString('base64url'));
 assert.ok(!s.events.some(e=>e[0]==='enter'));
 const f=[],relay=makeWin(helper.RELAY).win;assert.equal(helper.submitOwnerApprovalLaunch({win:relay,storage:s.session,doc:makeFormDoc(f)}),true);assert.equal(f[0].action,helper.APPROVAL);assert.equal(f[0].method,'POST');assert.deepEqual(f[0].children,[{type:'hidden',name:'launch',value:opaque}]);
 assert.equal(helper.submitOwnerApprovalLaunch({win:relay,storage:s.session,doc:makeFormDoc(f)}),false);
 const begin=s.events[auth][1],rebound=makeWin(helper.CALLBACK+'?shellagram_result='+code+'&shellagram_state='+begin.state).win,events=[],account=identity(events);
 await account.restore();const restored=await helper.loadIrisOwnerConsent({identity:account,nativeAuth:false,mobile:false,receiverMode:false,storage:s.session,win:rebound,load:loadFor()});
 const incoming=helper.ownerReturnUrl(rebound);assert.equal(rebound.location.href,helper.CALLBACK);assert.equal((await restored.completeOwnerReturn(incoming)).kind,'connected');assert.equal((await restored.completeOwnerReturn(incoming)).kind,'unavailable');assert.equal(events.filter(e=>e[0]==='authority').length,1);
});
for(const [provider,checked] of [['custom:telegram',false],['google',true],['google',false]])test('ordinary popup has no owner grant '+provider+'/'+checked,async()=>{
 const s=await create();s.start(provider,checked);const params=s.packet();assert.equal(params.has('owner_consent'),false);await s.message({nonce:params.get('nonce')});assert.equal(s.nav.length,0);assert.ok(s.events.some(e=>e[0]==='enter'));assert.ok(!s.events.some(e=>e[0]==='authority'));
});
test('invalid identity exchange cannot start owner launch',async()=>{const s=await create({bad:true});s.start('custom:telegram',true);await s.message({nonce:s.packet().get('nonce')});assert.equal(s.nav.length,0);assert.ok(!s.events.some(e=>e[0]==='authority'))});
test('qualified scope only on exact hosted auth-window and Telegram, never login evidence',()=>{for(const [path,provider,flag,expected] of [['/Iris/auth-window.html','custom:telegram','1',true],['/Iris/auth-window.html','google','1',false],['/Iris/auth-window.html','custom:telegram','0',false],['/other/auth-window.html','custom:telegram','1',false]]){const p=new URLSearchParams({nonce:'a'.repeat(32),challenge:'g'.repeat(43),provider,owner_consent:flag});const {win}=makeWin('https://marcusdhaynes.github.io'+path+'#'+p);const called=[];vm.runInNewContext(authWindow.replace(/^import[^\n]+\n/,''),{location:win.location,history:win.history,URLSearchParams,sessionStorage:storage(),document:{getElementById:()=>({})},window:{},setTimeout(){},oauthURL:(...args)=>{called.push(args);return 'https://example.invalid/login'}});assert.equal(called[0][3].ownerConsent,expected)}});
test('native, mobile, framed, receiver and unregistered paths cannot get an owner adapter',async()=>{
 for(const options of [{native:true,url:'https://appassets.androidplatform.net/Iris/'},{mobile:true},{frame:true},{receiver:true},{registered:false},{url:'https://marcusdhaynes.github.io/Other/'}]){const s=await create(options);assert.equal(s.ownerAdapter,null);if(options.native){s.start('custom:telegram',true);await new Promise(r=>setTimeout(r,20));assert.equal(s.locals.length,1);assert.equal(s.locals[0].action,'launch');assert.equal(new URLSearchParams(new URL(s.locals[0].url).hash.slice(1)).has('owner_consent'),false)}}
});
test('launch relay exact host, top-level, no query and TTL; stale/replayed launch cannot post',()=>{
 const session=storage(),forms=[],doc=makeFormDoc(forms);const key='iris.shellagram.owner-launch.v1';
 const now=100000;
 for(const [url,frame,created] of [[helper.RELAY+'?extra=1',false,now],['https://marcusdhaynes.github.io/Other/owner-approval-launch.html',false,now],[helper.RELAY,true,now],[helper.RELAY,false,now-60000],[helper.RELAY,false,now+1]]){session.setItem(key,JSON.stringify({launch:opaque,createdAt:created}));assert.equal(helper.submitOwnerApprovalLaunch({win:makeWin(url,{frame}).win,doc,storage:session,now:()=>now}),false)}assert.equal(forms.length,0);
});
test('existing Iris CSP and only real checked provider event gate are preserved',()=>{
 assert.match(indexHtml,/form-action 'none'/);assert.match(launchHtml,/form-action https:\/\/shellagram\.somniel\.com\/sso\/owner-from-app\/start/);assert.match(overlay,/takeIntent\(provider,event\)===true/);assert.match(overlay,/if\(await account.restore\(\)\)\{await ownerAdapter\?\.completeOwnerReturn\(rebound\)/);
});

