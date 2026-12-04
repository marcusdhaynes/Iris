import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createServer} from 'node:http';
import {chromium} from 'playwright';

const web = new URL('../web/', import.meta.url);
const index = await readFile(new URL('index.html', web));
const worker = await readFile(new URL('sw.js', web));
const cacheName = worker.toString().match(/const CACHE='([^']+)'/)?.[1];
assert.ok(cacheName, 'Expected actual service-worker cache declaration');
const mode = process.argv[2];
assert.ok(['local', 'live'].includes(mode), 'Use local or live');
const publicURL = 'https://marcusdhaynes.github.io/Iris/';
const priorCache = 'iris-ci-synthetic-prior';
const unrelated = 'ci-unrelated-preserve';
let current = false;
let server;
const browser = await chromium.launch({headless:true, channel:'chrome'});
const context = await browser.newContext({serviceWorkers:'allow', viewport:{width:1280,height:800}});
const page = await context.newPage();
const errors = [];
page.on('pageerror', error => errors.push(error.message));
const mime = {html:'text/html',js:'text/javascript',mjs:'text/javascript',css:'text/css',svg:'image/svg+xml',webmanifest:'application/manifest+json'};
async function navigation() {
  const nav = page.locator('nav');
  for (const label of ['Connect','Social','You','Connect']) {
    await nav.getByRole('button',{name:label,exact:true}).click();
    assert.equal(await nav.locator('[aria-current=page]').innerText(),label);
  }
}
async function checkWorker() {
  await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller), null, {timeout:30000});
  await page.waitForFunction(name => caches.has(name), cacheName, {timeout:30000});
}
try {
  if (mode === 'live') {
    // Fresh anonymous browser; no login, calls, messages, or server-side writes.
    const response = await page.goto(publicURL,{waitUntil:'domcontentloaded',timeout:30000});
    assert.ok(response?.ok(), 'Published root must load');
    assert.equal(page.url(),publicURL);
    assert.deepEqual(await response.body(),index,'Published root does not match the checked-out revision');
    await navigation();
    await page.getByRole('button',{name:'Your profile',exact:true}).click();
    await page.getByRole('dialog',{name:'Somniel account'}).waitFor();
    await page.keyboard.press('Escape');
    await page.getByRole('dialog',{name:'Somniel account'}).waitFor({state:'hidden'});
    await checkWorker();
    assert.deepEqual(errors,[]);
    console.log('PASS live anonymous browser: exact HTML, modules, navigation, account overlay and real service worker');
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
    await page.waitForFunction(name=>Boolean(navigator.serviceWorker.controller)&&caches.has(name),priorCache,{timeout:30000});
    await navigation();
    await page.locator('nav').getByRole('button',{name:'You',exact:true}).click();
    await page.locator('.inbox').getByRole('button',{name:/Protection/}).click();
    await page.getByRole('checkbox',{name:/Social/}).uncheck();
    const before=await page.evaluate(async unrelated=>{
      await (await caches.open(unrelated)).put(new URL('sentinel',location.href),new Response('preserve'));
      return {identity:localStorage.getItem('iris-identities-v1'),protection:localStorage.getItem('iris.protection.preferences.v1')};
    },unrelated);
    assert.ok(before.identity);
    assert.equal(JSON.parse(before.protection).social,false);
    current=true;
    // Real update lifecycle: active old worker -> actual repository worker.
    await page.evaluate(async()=>{const registration=await navigator.serviceWorker.ready;await registration.update();});
    await page.waitForFunction(async ({priorCache,cacheName})=>!(await caches.has(priorCache))&&await caches.has(cacheName),{priorCache,cacheName},{timeout:30000});
    await page.waitForFunction(()=>Boolean(navigator.serviceWorker.controller),null,{timeout:30000});
    const cached=await page.evaluate(async name=>await (await (await caches.open(name)).match(new URL('index.html',location.href))).text(),cacheName);
    assert.equal(cached,index.toString(),'Current cache must contain exact current HTML');
    const sentinel=await page.evaluate(async name=>await (await (await caches.open(name)).match(new URL('sentinel',location.href))).text(),unrelated);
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
