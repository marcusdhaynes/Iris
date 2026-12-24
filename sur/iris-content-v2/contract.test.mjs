
import test from 'node:test';import assert from 'node:assert/strict';
import {APP,REPO,KEY_ID,BASE,ENTRY,FACTORY,tokenBytes,parseTokens,plan,createSigningRequest,resultPath,validateAppPin,verifyManifest,checkLegacyHistory,checkV2History,stageOverlay} from './contract.mjs';
import {PINNED_B64,sha256,payload} from '../shared/sur.mjs';
// Public standard P-256 generator point only, not a secret/private key.
// No generated key, signing or real central request. Never production pin.
const TEST_PIN=Buffer.from('3059301306072a8648ce3d020106082a8648ce3d030107034200046b17d1f2e12c4247f8bce6e563a440f277037d812deb33a0f4a13945d898c2964fe342e2fe1a7f9b8ee7eb4a7c0f9e162bce33576b315ececbb6406837bf51f5','hex').toString('base64');
const a='a'.repeat(40),empty={liveStatus:404};
const args={qualifiedWeb:new Map([['index.html',Buffer.from('<html>native factory remains in APK</html>')],['app.mjs',Buffer.from('throw "never published executable"')],[ENTRY,tokenBytes(FACTORY)]]),sourceSha:a,headSha:a,liveSha:a,buildNumber:1000001,createdAt:'2026-12-23T00:00:00Z',minNativeVersion:'1.0.999',pin:TEST_PIN,history:new Map(),legacy:new Map(),v2Live:empty,legacyLive:empty,testOnly:true};
const provenance={repository:REPO,sourceSha:a,runId:'42',runAttempt:'3',artifactId:'123',artifactDigest:'sha256:'+'b'.repeat(64)};
test('public test P256 pin accepted, old shared root and missing pin rejected',()=>{assert.equal(validateAppPin(TEST_PIN,{testOnly:true}),TEST_PIN);assert.throws(()=>validateAppPin(TEST_PIN));assert.throws(()=>validateAppPin(PINNED_B64));assert.throws(()=>validateAppPin(null));});
test('only canonical opaque color/radius decorative settings; no CSS HTML executable or private data',()=>{assert.deepEqual(parseTokens(tokenBytes(FACTORY)),FACTORY);
 for(const v of [{...FACTORY,brandGlowColor:'url(https://evil.invalid)'},{...FACTORY,brandGlowRadiusPx:999},{...FACTORY,html:'<script>'},{...FACTORY,schemaVersion:2}])assert.throws(()=>tokenBytes(v));
 assert.throws(()=>parseTokens(Buffer.from('{"brandGlowColor":"#ffffff","brandGlowColor":"#bd93f9","brandGlowRadiusPx":12,"schemaVersion":1}\n')));
 assert.throws(()=>parseTokens(Buffer.from(' '.repeat(1025))));});
test('qualified web exact source builds only one content blob and scopes pull request',()=>{const p=plan(args);assert.equal(p.changed,true);assert.equal(p.manifest.appId,APP);assert.equal(p.manifest.blobBaseUrl,BASE);assert.equal(p.manifest.entrypoint,ENTRY);assert.equal(p.manifest.files.length,1);assert.equal(p.manifest.files[0].kind,'content');assert.equal(p.manifest.files[0].sha256,sha256(tokenBytes(FACTORY)));assert.equal(p.objects.size,1);
 const r=createSigningRequest(p.manifest,provenance);assert.equal(r.descriptor_sha256,sha256(payload(p.manifest)));assert.equal(resultPath(r),'https://raw.githubusercontent.com/marcusdhaynes/Somniel-SUR-Signer/sur-signer-state/results/iris/'+a+'-42-3-'+r.descriptor_sha256+'.json');
 assert.throws(()=>createSigningRequest(p.manifest,{...provenance,repository:'marcusdhaynes/Other'}));});
test('publication holds on stale main, uncertain live legacy/v2, reserved path, downgrade or missing pin',()=>{for(const patch of [{headSha:'b'.repeat(40)},{liveSha:'b'.repeat(40)},{legacyLive:{liveStatus:200,liveBytes:Buffer.from('unverified')}},{v2Live:{liveStatus:503}},{qualifiedWeb:new Map([...args.qualifiedWeb,['sur-v2/stable.json',Buffer.from('bad')]])},{buildNumber:10},{pin:null}])assert.throws(()=>plan({...args,...patch}));
 assert.throws(()=>checkLegacyHistory(new Map([['objects/'+'0'.repeat(64),Buffer.from('bad')]]),empty));
 assert.throws(()=>checkV2History(new Map([['stable.json',Buffer.from('{}')]]),TEST_PIN,empty));});
test('forged or unsigned central result cannot write a feed; exact request mutation rejected',()=>{const p=plan(args),r=createSigningRequest(p.manifest,provenance),original=p.qualifiedWeb.get('app.mjs');
 assert.throws(()=>stageOverlay(p,r,Buffer.from(JSON.stringify(p.manifest))));const forged={...p.manifest,signature:{algorithm:'ecdsa-p256-sha256',keyId:KEY_ID,value:'MAYCAQECAQE='}};assert.throws(()=>verifyManifest(Buffer.from(JSON.stringify(forged)),TEST_PIN,{testOnly:true}));
 assert.throws(()=>stageOverlay(p,{...r,descriptor_sha256:'c'.repeat(64)},Buffer.from(JSON.stringify(forged))));assert.equal(p.history.size,0);assert.equal(p.legacy.size,0);assert.ok(original.equals(p.qualifiedWeb.get('app.mjs')));});
