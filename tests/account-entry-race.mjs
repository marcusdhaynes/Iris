import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
const origin='https://marcusdhaynes.github.io',home=origin+'/Iris/',api='https://tbrqqjrzknhdnwcpkqro.supabase.co';
const browser=await chromium.launch({headless:true,channel:'chrome'});
const context=await browser.newContext({serviceWorkers:'block',viewport:{width:1280,height:800}});
let unblock;const gate=new Promise(r=>{unblock=r;});let unauthorizedMutation=0;
try{
 await context.route(origin+'/**',async route=>{
  const u=new URL(route.request().url());
  if(u.pathname==='/Somniel/somniel-login/provider-availability.json')return route.fulfill({json:{schemaVersion:1,disabled:[],enabledCustom:['custom:telegram']}});
  if(u.pathname.startsWith('/Iris/')){
   const name=u.pathname.slice(6)||'index.html';
   if(name==='account-overlay.mjs')await gate;
   const mime=name.endsWith('.mjs')?'text/javascript':name.endsWith('.css')?'text/css':name.endsWith('.svg')?'image/svg+xml':name.endsWith('.json')?'application/json':'text/html';
   try{return route.fulfill({contentType:mime,body:await readFile(new URL('../web/'+name,import.meta.url))});}catch{}
  }
  return route.fulfill({status:404,body:'No data'});
 });
 await context.route(api+'/**',async route=>{
  const req=route.request(),u=new URL(req.url()),headers={'access-control-allow-origin':origin,'access-control-allow-headers':'apikey,authorization,content-type','access-control-allow-methods':'GET,POST,OPTIONS'};
  if(req.method()==='OPTIONS')return route.fulfill({status:204,headers});
  if(u.pathname==='/auth/v1/settings')return route.fulfill({headers,json:{external:{google:true}}});
  if(req.method()!=='GET')unauthorizedMutation++;
  return route.fulfill({status:401,headers,json:{error:'Anonymous fixture'}});
 });
 const page=await context.newPage();
 await page.goto(home,{waitUntil:'commit'});
 const button=page.getByRole('button',{name:'Your Profile',exact:true});
 await button.waitFor({state:'visible'});
 await page.waitForFunction(()=>!document.querySelector('#profile').disabled);
 assert.equal(await button.getAttribute('aria-haspopup'),null,'precondition: account module is still held');
 await button.click();
 assert.equal(await button.getAttribute('data-iris-account-requested'),'1','one click queued while imports delayed');
 unblock();
 const dialog=page.getByRole('dialog',{name:'Somniel Account'});
 await dialog.waitFor({state:'visible',timeout:20000});
 assert.equal(await button.getAttribute('aria-expanded'),'true');
 assert.equal(await button.getAttribute('data-iris-account-requested'),null);
 assert.equal(await button.getAttribute('aria-busy'),null);
 await page.waitForFunction(()=>!document.querySelector('#oauth-google').disabled&&!document.querySelector('#oauth-telegram').disabled);
 await page.keyboard.press('Escape');await dialog.waitFor({state:'hidden'});
 await button.click();await dialog.waitFor({state:'visible'});
 assert.equal(unauthorizedMutation,0);
 console.log('PASS one early click opens Iris account once on delayed module arrival; both providers enabled, no personal login or writes');
}finally{unblock();await context.close();await browser.close();}
