import test from 'node:test';
import assert from 'node:assert/strict';
import {SomnielIdentity} from '../web/somniel-identity.mjs';
const memory=()=>{const m=new Map();return {getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)}};
const response=(status,data)=>({ok:status<400,status,json:async()=>data});
const tokens=(n)=>({access_token:'access-'+n,refresh_token:'refresh-'+n,expires_in:3600});
test('persist session across browser restart and weeks of inactivity',async()=>{
 const storage=memory();let now=100000,n=0;
 const fetcher=async()=>response(200,tokens(++n));
 const first=new SomnielIdentity(fetcher,()=>now,storage);
 await first.signIn('user@example.test','password');now+=42*86400000;
 const reopened=new SomnielIdentity(fetcher,()=>now,storage);
 assert.equal(await reopened.restore(),true);
 assert.equal(await reopened.authenticatedToken(),'access-2');
});
test('network failure preserves refresh credential and recovers without login',async()=>{
 const storage=memory();let now=100000,fail=false,n=0;
 const fetcher=async()=>{if(fail)throw Error('offline');return response(200,tokens(++n));};
 const a=new SomnielIdentity(fetcher,()=>now,storage);
 await a.signIn('user@example.test','password');const saved=storage.getItem(a.sessionKey);
 now+=3600001;fail=true;await assert.rejects(a.authenticatedToken());
 assert.equal(storage.getItem(a.sessionKey),saved);assert.equal(a.signedIn,true);
 now+=6000;fail=false;assert.equal(await a.authenticatedToken(),'access-2');
});
test('restore failure retains legacy refresh token, then migrates on success',async()=>{
 const storage=memory();storage.setItem('somniel.identity.v1','legacy-refresh');let now=0,fail=true;
 const a=new SomnielIdentity(async()=>{if(fail)return response(503,{});return response(200,tokens(1));},()=>now,storage);
 await assert.rejects(a.restore());assert.equal(storage.getItem(a.sessionKey),'legacy-refresh');
 now=6000;fail=false;assert.equal(await a.restore(),true);
 assert.equal(JSON.parse(storage.getItem(a.sessionKey)).refresh,'refresh-1');
});
test('confirmed server revocation clears saved session; sign out clears it too',async()=>{
 const storage=memory();let now=0,revoked=false;
 const a=new SomnielIdentity(async()=>revoked?response(400,{error_code:'session_not_found'}):response(200,tokens(1)),()=>now,storage);
 await a.signIn('user@example.test','password');now=3600001;revoked=true;
 await assert.rejects(a.authenticatedToken());assert.equal(a.hasSavedSession,false);assert.equal(a.signedIn,false);
 revoked=false;await a.signIn('user@example.test','password');await a.signOut();assert.equal(a.hasSavedSession,false);
});
test('tabs reuse latest rotated credential and detect explicit sign-out',async()=>{
 const storage=memory();let now=0,n=0,active='';
 let tail=Promise.resolve();const locks={request:(_name,fn)=>{const next=tail.then(fn);tail=next.catch(()=>{});return next;}};
 const fetcher=async(url,opts)=>{if(url.includes('logout'))return response(200,{});if(url.includes('refresh_token')&&JSON.parse(opts.body).refresh_token!==active)return response(400,{error_code:'refresh_token_already_used'});const t=tokens(++n);active=t.refresh_token;return response(200,t);};
 const a=new SomnielIdentity(fetcher,()=>now,storage,{locks}),b=new SomnielIdentity(fetcher,()=>now,storage,{locks});
 await a.signIn('user@example.test','password');await b.restore();now=3600001;
 await Promise.all([a.authenticatedToken(),b.authenticatedToken()]);assert.equal(n,4);
 await a.signOut();assert.equal(b.sessionChanged(),true);await assert.rejects(b.authenticatedToken());
});
