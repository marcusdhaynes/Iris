import crypto from 'node:crypto';
import {mkdtempSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {spawnSync} from 'node:child_process';
import assert from 'node:assert/strict';
import {hostRuntime} from './runtime-fixture.mjs';
import {canonical,sign,sha256} from '../shared/sur.mjs';
import {ENTRY,FACTORY,KEY_ID,REPO,plan,tokenBytes,createSigningRequest,stageOverlay} from './contract.mjs';
// Disposable fixture key only; private component never written or exported.
const {privateKey,publicKey}=crypto.generateKeyPairSync('ec',{namedCurve:'prime256v1'});
const pin=publicKey.export({format:'der',type:'spki'}).toString('base64'), sha='a'.repeat(40);
const object=tokenBytes({...FACTORY,brandGlowRadiusPx:5});
const qualifiedWeb=new Map([[ENTRY,object],['app.mjs',Buffer.from('existing native JavaScript')],['native-update.mjs',Buffer.from('existing updater JavaScript')]]);
const candidate=plan({qualifiedWeb,sourceSha:sha,headSha:sha,liveSha:sha,buildNumber:1000001,createdAt:'2026-12-24T00:00:00Z',minNativeVersion:'1.0.999',pin,v2Live:{liveStatus:404},legacyLive:{liveStatus:404}});
const raw=Buffer.from(canonical(sign(candidate.manifest,privateKey,KEY_ID))+'\n');
const request=createSigningRequest(candidate.manifest,{repository:REPO,sourceSha:sha,runId:'1',runAttempt:'1',artifactId:'1',artifactDigest:'sha256:'+'a'.repeat(64)});
const stage=stageOverlay(candidate,request,raw);
assert.equal(stage.manifest.buildNumber,1000001);assert.deepEqual(stage.staged.get('app.mjs'),qualifiedWeb.get('app.mjs'));assert.deepEqual(stage.staged.get('native-update.mjs'),qualifiedWeb.get('native-update.mjs'));
const temp=mkdtempSync(join(tmpdir(),'iris-cosmetic-'));
try {
 writeFileSync(join(temp,'manifest.json'),raw);writeFileSync(join(temp,'object.json'),object);writeFileSync(join(temp,'pin.txt'),pin);
 const android='android/app/src/main/java/com/somniel/iris/IrisCosmeticV2.java';
 const java='sur/iris-content-v2/IrisCosmeticV2Test.java';
 for(const [cmd,args] of [['javac',['-d',temp,android,java]],['java',['-cp',temp,'com.somniel.iris.IrisCosmeticV2Test',temp]]]){
  const p=spawnSync(cmd,args,{stdio:'inherit'});assert.equal(p.status,0,cmd+' must pass');
 }
 hostRuntime(temp);
}finally{rmSync(temp,{recursive:true,force:true})}
