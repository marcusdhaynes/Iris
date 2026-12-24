import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {sha256} from '../shared/sur.mjs';
import {ENTRY,FACTORY,tokenBytes} from './contract.mjs';
import {verifyReviewConfig,productionGate,previewFixture,fixtureTreeDigest} from './publisher-review.mjs';
const cfg=JSON.parse(fs.readFileSync(new URL('./publisher-review.json',import.meta.url)));
const TEST_PIN=Buffer.from('3059301306072a8648ce3d020106082a8648ce3d030107034200046b17d1f2e12c4247f8bce6e563a440f277037d812deb33a0f4a13945d898c2964fe342e2fe1a7f9b8ee7eb4a7c0f9e162bce33576b315ececbb6406837bf51f5','hex').toString('base64');
const source='a'.repeat(40),workflow=Buffer.from('synthetic reviewed workflow'),web=new Map([[ENTRY,tokenBytes(FACTORY)],['index.html',Buffer.from('factory')],['app.mjs',Buffer.from('must stay native, never delivered')]]);
const fixture={fixtureOnly:true,repository:cfg.repository.name,repositoryId:cfg.repository.repositoryId,ownerId:cfg.repository.ownerId,ref:cfg.repository.branch,workflowPath:cfg.workflow.path,workflowBytes:workflow,approvedFixtureWorkflowSha256:'sha256:'+sha256(workflow),sourceSha:source,headSha:source,liveSha:source,runId:'42',runAttempt:'3',event:'push',runStatus:'in_progress',publisherJob:cfg.workflow.proposedPublisherJob,publisherStatus:'in_progress',requestStep:cfg.workflow.proposedRequestStep,requestStepStatus:'success',jobs:Object.fromEntries(cfg.workflow.existingRequiredJobs.map(n=>[n,'success'])),createdAt:'2026-12-24T00:01:00Z',runStartedAt:'2026-12-24T00:00:00Z',fixtureNow:'2026-12-24T00:02:00Z',qualifiedWeb:web,liveWeb:new Map(web),artifact:{id:'7',name:'iris-cosmetic-qualified-web-42-3',sourceSha:source,runId:'42',runAttempt:'3',expired:false,fixtureTreeDigest:fixtureTreeDigest(web)},pagesArtifactName:'github-pages-42-3',qualifiedPages:true,buildNumber:1000001,fixtureMinNativeVersion:'1.0.999',fixturePublicPin:TEST_PIN,history:new Map(),legacy:new Map(),v2Live:{liveStatus:404},legacyLive:{liveStatus:404}};
test('production is irreversibly disabled in this review module; exact policy rejects mutations',()=>{
 assert.equal(verifyReviewConfig(cfg),true);assert.throws(()=>productionGate(cfg));
 for(const mutate of [v=>v.productionEnabled=true,v=>v.authority.approvedWorkflowSha256='sha256:'+'a'.repeat(64),v=>v.content.maximumObjectCount=2,v=>v.native.allowNativeRemoteUpdate=true,v=>v.repository.name='marcusdhaynes/MeTABolic',v=>v.authority.allowedReadRepository='*',v=>v.legacy.readOnly=false,v=>v.native.approvedRetailCandidateVersion='1.0.999']){const clone=structuredClone(cfg);mutate(clone);assert.throws(()=>verifyReviewConfig(clone));}
});
test('synthetic current exact app provenance only yields one cosmetic descriptor, no production output',()=>{
 const r=previewFixture(cfg,fixture);
 assert.equal(r.productionAllowed,false);assert.equal(r.status,'fixture-only-no-publish');assert.equal(r.keyId,'iris-sur-2026-1');
 assert.equal(r.request.repository,'marcusdhaynes/Iris');assert.equal(r.request.app_id,'iris');assert.equal(r.candidate.manifest.files.length,1);assert.equal(r.candidate.manifest.entrypoint,ENTRY);assert.equal(r.candidate.manifest.files[0].kind,'content');assert.equal(r.candidate.objects.size,1);assert.deepEqual([...r.candidate.objects.values()][0],web.get(ENTRY));
});
test('stale main, current live drift, wrong repo, incomplete job or artifact mismatch all fail',()=>{
 for(const patch of [{fixtureOnly:false},{repository:'marcusdhaynes/Other'},{ownerId:'123'},{repositoryId:'123'},{ref:'refs/heads/other'},{sourceSha:'b'.repeat(40)},{headSha:'b'.repeat(40)},{liveSha:'b'.repeat(40)},{event:'pull_request'},{runStatus:'completed'},{publisherStatus:'completed'},{requestStepStatus:'failure'},{jobs:{test:'success'}},{workflowBytes:Buffer.from('changed')},{fixtureNow:'2026-12-24T01:00:00Z'},{pagesArtifactName:'github-pages-42-2'},{qualifiedPages:false},{artifact:{...fixture.artifact,id:'0'}},{artifact:{...fixture.artifact,runAttempt:'2'}},{artifact:{...fixture.artifact,expired:true}},{artifact:{...fixture.artifact,fixtureTreeDigest:'sha256:'+'b'.repeat(64)}},{liveWeb:new Map([...web,['evil.js',Buffer.from('extra')]])},{liveWeb:new Map([...web,['index.html',Buffer.from('changed')]])},{legacyLive:{liveStatus:503}},{v2Live:{liveStatus:503}}])assert.throws(()=>previewFixture(cfg,{...fixture,...patch}));
});
test('qualifying raw native scripts cannot expand the declarative object policy',()=>{
 const evil=new Map(web);evil.set(ENTRY,Buffer.from('{"brandGlowColor":"url(https://bad.invalid)","brandGlowRadiusPx":12,"schemaVersion":1}\n'));
 assert.throws(()=>previewFixture(cfg,{...fixture,qualifiedWeb:evil,liveWeb:new Map(evil),artifact:{...fixture.artifact,fixtureTreeDigest:fixtureTreeDigest(evil)}}));
 const reserved=new Map(web);reserved.set('sur/stable.json',Buffer.from('replace legacy'));
 assert.throws(()=>previewFixture(cfg,{...fixture,qualifiedWeb:reserved,liveWeb:new Map(reserved),artifact:{...fixture.artifact,fixtureTreeDigest:fixtureTreeDigest(reserved)}}));
});
