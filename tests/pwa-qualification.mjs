process.on('uncaughtException',e=>{const m=String(e&&e.message||e).replace(/%/g,'%25').replace(/\r/g,'%0D').replace(/\n/g,'%0A');console.log('::error::LAYOUT-FAIL pwa-qualification '+m.slice(0,600));console.log('::error::LAYOUT-STACK pwa-qualification '+String(e&&e.stack||'').split('\n').slice(1,5).join(' | ').replace(/%/g,'%25').slice(0,800));process.exit(1)});
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createServer} from 'node:http';
import {chromium,firefox,webkit} from 'playwright';
import {waitForReady} from './wait-for-ready.mjs';

const web = new URL('../web/', import.meta.url);
const index = await readFile(new URL('index.html', web));
const worker = await readFile(new URL('sw.js', web));
const cacheName = worker.toString().match(/const CACHE='([^']+)'/)?.[1];
assert.ok(cacheName, 'Expected actual service-worker cache declaration');
const precache = worker.toString().match(/\bFILES=\[([^\]]+)\]/)?.[1];
assert.ok(precache, 'Expected actual service-worker precache list');
const declaredPrecachePaths = [...precache.matchAll(/'([^']+)'/g)].map(match=>match[1]);
const precachePaths = [...new Set(declaredPrecachePaths)];
const duplicatePaths = [...new Set(declaredPrecachePaths.filter((path,i)=>declaredPrecachePaths.indexOf(path)!==i))];
assert.ok(precachePaths.includes('./index.html')&&precachePaths.includes('./'), 'Missing precache entry points');
const mode = process.argv[2];
assert.ok(['local', 'live', 'live-ui'].includes(mode), 'Use local, live or explicit read-only live-ui diagnostic');
const publicURL = 'https://marcusdhaynes.github.io/Iris/';
const priorCache = 'iris-ci-synthetic-prior';
const unrelated = 'ci-unrelated-preserve';
let current = false;
let server;
const engine=process.argv[3]||'chromium';
assert.ok(['chromium','firefox','webkit'].includes(engine),'Unsupported diagnostic engine');
assert.ok(mode==='live-ui'||engine==='chromium','Mandatory worker checks retain their existing Chromium configuration');
const browser=await ({chromium,firefox,webkit})[engine].launch(engine==='chromium'?{headless:true,channel:'chrome'}:{headless:true});
console.log('Qualification engine:',engine,browser.version());
const context = await browser.newContext({serviceWorkers:'allow', viewport:{width:1280,height:800}});
const page = await context.newPage();
const errors = [];
page.on('pageerror', error => errors.push(error.message));
const mime = {html:'text/html',js:'text/javascript',mjs:'text/javascript',css:'text/css',svg:'image/svg+xml',webmanifest:'application/manifest+json'};
async function navigation() {
  const nav = page.locator('nav');
  for (const label of ['Connect','Social','Connect']) {
    await nav.getByRole('button',{name:label,exact:true}).click();
    const active=nav.locator('[aria-current=page]');
    assert.equal(await active.count(),1,'Exactly one active module');
    assert.ok(await active.isVisible(),'Active module must be visible');
    assert.equal((await active.innerText()).trim(),label,'Exact visible module label, excluding edge whitespace');
    assert.equal(await active.getAttribute('data-module'),label,'Exact active module identity');
  }
}
async function cacheSnapshot() {
  return page.evaluate(async () => {
    const registration = await navigator.serviceWorker.getRegistration();
    return {page:location.href,scope:registration?.scope,controller:navigator.serviceWorker.controller?.state,
      installing:registration?.installing?.state,waiting:registration?.waiting?.state,active:registration?.active?.state,
      caches:await Promise.all((await caches.keys()).map(async name=>({name,entries:(await (await caches.open(name)).keys()).map(r=>r.url)})))};
  });
}
async function checkWorker(upgrade=false) {
  try {
    await waitForReady(()=>page.evaluate(async ({cacheName,priorCache,paths,upgrade})=>{
      const registration=await navigator.serviceWorker.getRegistration();
      const controller=navigator.serviceWorker.controller;
      if(upgrade&&window.__irisUpdateCandidate?.state==='redundant')throw new Error('Actual service-worker update became redundant before activation');
      if(!registration||!controller||controller.state!=='activated'||controller!==registration.active)return false;
      if(upgrade&&(controller===window.__irisPriorController||await caches.has(priorCache)))return false;
      if(!(await caches.has(cacheName)))return false;
      const cache=await caches.open(cacheName);
      for(const path of paths)if(!(await cache.match(new URL(path,registration.scope).href)))return false;
      return true;
    },{cacheName,priorCache,paths:precachePaths,upgrade}),{timeoutMs:30000,label:'current worker and all precache entries'});
  } catch(error) {
    console.error('Service-worker readiness failure:',JSON.stringify(await cacheSnapshot()));
    throw error;
  }
  const content=await page.evaluate(async name=>{
    const registration=await navigator.serviceWorker.getRegistration();
    const cache=await caches.open(name);
    const response=await cache.match(new URL('index.html',registration.scope).href);
    return response?await response.text():null;
  },cacheName);
  if(content!==index.toString()) console.error('Current cache content failure:',JSON.stringify(await cacheSnapshot()));
  assert.equal(content,index.toString(),'Current cache must contain exact current HTML');
}
try {
  if (mode === 'live' || mode === 'live-ui') {
    // Fresh anonymous browser; no login, calls, messages, or server-side writes.
    const response = await page.goto(publicURL,{waitUntil:'domcontentloaded',timeout:30000});
    assert.ok(response?.ok(), 'Published root must load');
    assert.equal(page.url(),publicURL);
    assert.deepEqual(await response.body(),index,'Published root does not match the checked-out revision');
    await navigation();
    await page.getByRole('button',{name:'Your Profile',exact:true}).click();
    await page.getByRole('dialog',{name:'Somniel Account'}).waitFor();
    // Fresh live auth UI must reflect the current public provider policy,
    // without authorizing a real user or assuming future providers stay enabled.
    const expected=await page.evaluate(async()=>{
      const settingsURL='https://tbrqqjrzknhdnwcpkqro.supabase.co/auth/v1/settings';
      const policyURL='https://marcusdhaynes.github.io/Somniel/somniel-login/provider-availability.json';
      const [s,p]=await Promise.all([fetch(settingsURL,{headers:{apikey:'sb_publishable_BlALANbrrBPf_0IHiuL7HQ_55P6XiTS'},cache:'no-store'}),fetch(policyURL+'?v='+Date.now(),{cache:'no-store'})]);
      if(!s.ok||!p.ok)throw Error('Cannot verify public live provider policy');
      const settings=await s.json(),policy=await p.json();
      return {google:settings.external.google===true&&!policy.disabled.includes('google'),telegram:policy.enabledCustom.includes('custom:telegram')&&!policy.disabled.includes('custom:telegram')};
    });
    await page.waitForFunction(expected=>['google','telegram'].every(id=>document.querySelector('#oauth-'+id)?.disabled===!expected[id]),expected,{timeout:20000});
    console.log('PASS current public Google and Telegram availability matches rendered anonymous UI');

    await page.keyboard.press('Escape');
    await page.getByRole('dialog',{name:'Somniel Account'}).waitFor({state:'hidden'});
    if(mode==='live-ui') {
      assert.deepEqual(errors,[]);
      console.log('PASS read-only live UI diagnostic: exact HTML, modules, navigation and account overlay; not service-worker qualification or publication');
    } else {
      await checkWorker();
      assert.deepEqual(errors,[]);
      console.log('PASS live anonymous browser: exact HTML, modules, navigation, account overlay and real service worker');
    }
  } else {
    // Synthetic old worker ONLY on loopback; actual current web files never modified.
    const old = 'self.addEventListener("install",e=>e.waitUntil(caches.open('+JSON.stringify(priorCache)+').then(c=>c.put(new URL("index.html",self.registration.scope),new Response("synthetic stale content"))).then(()=>self.skipWaiting())));self.addEventListener("activate",e=>e.waitUntil(self.clients.claim()));';
    server = createServer(async (req,res) => {
      try {
        const pathname = new URL(req.url,'http://127.0.0.1').pathname;
        if (!pathname.startsWith('/Iris/')) {res.writeHead(404).end();return;}
        const name=pathname.slice(6)||'index.html';
        if (!/^[a-zA-Z0-9._-]+$/.test(name)) {res.writeHead(404).end();return;}
        const body=name==='sw.js'&&!current?old:await readFile(new URL(name,web));
        res.writeHead(200,{'Content-Type':mime[name.split('.').at(-1)]||'application/octet-stream','Cache-Control':'no-store'});
        res.end(body);
      } catch {res.writeHead(404).end();}
    });
    await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',resolve);});
    const root='http://127.0.0.1:'+server.address().port+'/Iris/';
    await context.route('**/*', route => new URL(route.request().url()).origin===new URL(root).origin?route.continue():route.abort());
    await page.goto(root,{waitUntil:'domcontentloaded'});
    await waitForReady(()=>page.evaluate(async name=>{
      const registration=await navigator.serviceWorker.getRegistration();
      return Boolean(registration&&navigator.serviceWorker.controller?.state==='activated'&&
        await caches.has(name)&&await (await caches.open(name)).match(new URL('index.html',registration.scope).href));
    },priorCache),{timeoutMs:30000,label:'synthetic prior worker and stale cache'});
    const oldContent=await page.evaluate(async name=>{
      const r=await navigator.serviceWorker.getRegistration();
      return (await (await (await caches.open(name)).match(new URL('index.html',r.scope).href)).text());
    },priorCache);
    assert.equal(oldContent,'synthetic stale content','Prior cache must actually contain the synthetic old response');
    await navigation();
    await page.getByRole('button',{name:'Your Profile',exact:true}).click();
    const account=page.getByRole('dialog',{name:'Somniel Account'});
    await account.getByRole('button',{name:'Settings',exact:true}).click();
    await account.getByRole('button',{name:'Protection',exact:true}).click();
    await account.getByRole('checkbox',{name:/Social/}).uncheck();
    await page.keyboard.press('Escape');
    await account.waitFor({state:'hidden'});
    const before=await page.evaluate(async unrelated=>{
      await (await caches.open(unrelated)).put(new URL('sentinel',location.href),new Response('preserve'));
      return {identity:localStorage.getItem('iris-identities-v1'),protection:localStorage.getItem('iris.protection.preferences.v1')};
    },unrelated);
    assert.ok(before.identity);
    assert.equal(JSON.parse(before.protection).social,false);
    // Independent feasible state preservation before the actual-worker lifecycle, not a substitute for offline qualification.
    await page.reload({waitUntil:'domcontentloaded',timeout:30000});
    await navigation();
    assert.deepEqual(await page.evaluate(()=>({identity:localStorage.getItem('iris-identities-v1'),protection:localStorage.getItem('iris.protection.preferences.v1')})),before,'Online reload must preserve local identity and protection preferences');
    console.log('PASS isolated online reload preserved local identity and protection preferences');
    // Diagnostic only: exercise the exact production batch and a unique-list control
    // in disposable loopback caches. Never change the worker or prepopulate its cache.
    if(duplicatePaths.length) {
      const result=await page.evaluate(async ({declared,unique})=>{
        const registration=await navigator.serviceWorker.getRegistration();
        async function probe(name,paths){
          try{
            const cache=await caches.open(name);
            await cache.addAll(paths.map(path=>new Request(new URL(path,registration.scope),{cache:'reload'})));
            return {ok:true,count:(await cache.keys()).length};
          }catch(error){return {ok:false,name:error.name,message:error.message};}
          finally{await caches.delete(name);}
        }
        return {exact:await probe('ci-precache-duplicate-probe',declared),
          unique:await probe('ci-precache-unique-control',unique)};
      },{declared:declaredPrecachePaths,unique:precachePaths});
      console.error('Production precache diagnostic:',JSON.stringify({duplicates:duplicatePaths,declared:declaredPrecachePaths.length,unique:precachePaths.length,...result}));
      // The mandatory actual-worker upgrade below must still succeed; no exemption.
    }
    await page.evaluate(()=>{window.__irisPriorController=navigator.serviceWorker.controller;});
    current=true;
    // Real update lifecycle: active old worker -> actual repository worker.
    await page.evaluate(async()=>{const registration=await navigator.serviceWorker.ready;const track=()=>{if(registration.installing)window.__irisUpdateCandidate=registration.installing;};registration.addEventListener('updatefound',track);await registration.update();track();});
    await checkWorker(true);
    const sentinel=await page.evaluate(async name=>{
      const response=await (await caches.open(name)).match(new URL('sentinel',location.href).href);
      return response?await response.text():null;
    },unrelated);
    assert.equal(sentinel,'preserve');
    await context.setOffline(true);
    await page.reload({waitUntil:'domcontentloaded',timeout:30000});
    await navigation();
    const after=await page.evaluate(()=>({identity:localStorage.getItem('iris-identities-v1'),protection:localStorage.getItem('iris.protection.preferences.v1')}));
    assert.deepEqual(after,before,'Offline reload must preserve local identity and protection preferences');
    await context.setOffline(false);
    await page.reload({waitUntil:'domcontentloaded',timeout:30000});
    await navigation();
    assert.deepEqual(await page.evaluate(()=>({identity:localStorage.getItem('iris-identities-v1'),protection:localStorage.getItem('iris.protection.preferences.v1')})),before);
    assert.deepEqual(errors,[]);
    console.log('PASS real service-worker upgrade from synthetic prior cache, offline navigation, local state preservation and reconnect');
  }
} finally {
  await context.close();
  await browser.close();
  if(server) await new Promise(resolve=>server.close(resolve));
}
