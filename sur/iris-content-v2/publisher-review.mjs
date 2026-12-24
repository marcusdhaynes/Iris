import {canonical,sha256} from '../shared/sur.mjs';
import {plan,createSigningRequest,REPO,APP,KEY_ID,ENTRY} from './contract.mjs';
// Inert policy review. This module has no network, credential, deployment,
// signing private-key, Git, write or workflow APIs. Synthetic evidence is not
// authenticated production evidence; this code cannot activate the publisher.
const LOCKED={"schemaVersion":1,"status":"review-only","productionEnabled":false,"repository":{"name":"marcusdhaynes/Iris","repositoryId":"1478761676","ownerId":"16930129","branch":"refs/heads/main"},"authority":{"repository":"marcusdhaynes/Somniel-SUR-Signer","stateBranch":"sur-signer-state","keyId":"iris-sur-2026-1","publicPinVariable":"SUR_IRIS_PUBLIC_SPKI_B64","nativePublicPinVariable":"IRIS_SUR_V2_PUBLIC_KEY_B64","readEnvironment":"sur-read-iris","signEnvironment":"sur-sign-iris","approvedWorkflowSha256":null,"genesisApproved":false,"allowedReadRepository":"Iris","readerPermissions":["actions:read","contents:read","pages:read"],"appPrivateKeyAccess":false,"appCentralWriteAccess":false},"workflow":{"path":".github/workflows/pages.yml","existingRequiredJobs":["test","deploy","independent live browser qualification","Android APK build qualification"],"proposedPublisherJob":"Publish qualified Iris cosmetic v2 content","proposedQualifiedArtifactName":"iris-cosmetic-qualified-web-<run_id>-<run_attempt>","existingPagesArtifactName":"github-pages-<run_id>-<run_attempt>","proposedRequestArtifactName":"sur-sign-request-<run_attempt>","proposedRequestStep":"Publish immutable SUR signing request","schedulesEnabled":false},"content":{"appId":"iris","channel":"stable","entrypoint":"iris-content-v2.json","allowedObjectKind":"content","maximumObjectCount":1,"maximumObjectBytes":1024,"maximumManifestBytes":4096,"tokenSchemaVersion":1,"allowedFields":["brandGlowColor","brandGlowRadiusPx","schemaVersion"],"allowedColorPattern":"^#[a-f0-9]{6}$","radiusMinimumPx":0,"radiusMaximumPx":16,"manifestUrl":"https://marcusdhaynes.github.io/Iris/sur-v2/stable.json","objectPrefix":"https://marcusdhaynes.github.io/Iris/sur-v2/objects/","historyBranch":"sur-content-history-v2","minBuild":1000000,"rolloutPercent":100,"bridgeVersion":1,"minSurVersion":"0.1.0","requiredHealthChecks":["cosmetic-schema","factory-boot"],"healthTimeoutMs":8000,"allowExecutableContent":false,"allowRemoteUrls":false,"allowUserData":false},"legacy":{"readOnly":true,"manifestUrl":"https://marcusdhaynes.github.io/Iris/sur/stable.json","objectPrefix":"https://marcusdhaynes.github.io/Iris/sur/objects/","historyBranch":"sur-content-history","keyId":"somniel-sur-2026-1"},"native":{"packageName":"com.somniel.iris","baselineTag":"iris-android-245","baselineVersionCode":245,"baselineApkSha256":"8c58d0d4d457333781c226aa7fca7f8c1ccac2ea3cf4aff837b891402cb91ddf","approvedRetailCandidateVersion":null,"approvedRetailCandidateApkSha256":null,"approvedRetailCertSha256":null,"permanentCertGate":"official-main-only","noRealVoipVerification":false,"allowNativeRemoteUpdate":false},"activation":{"requiresExactLiveWebAndArchive":true,"requiresSeparateProtectedContentKey":true,"requiresNativePermanentCertUpgrade":true,"requiresApiLevels":[34,36],"requiresProductOwnerApproval":true}};
const SHA=/^[a-f0-9]{40}$/,DIGEST=/^sha256:[a-f0-9]{64}$/,INTEGER=/^[1-9][0-9]*$/;
function insist(ok,message){if(!ok)throw Error(message)}
function exact(a,b){return canonical(a)===canonical(b)}
export function verifyReviewConfig(config){
 insist(exact(config,LOCKED),'unreviewed or activated Iris publisher policy');
 return true;
}
export function productionGate(){
 throw Error('Iris publisher review is inert: no approved workflow, permanent signed native candidate, app key or live activation');
}
function treeDigest(map){
 insist(map instanceof Map&&map.size>0,'expected exact synthetic byte map');
 const entries=[...map].map(([p,b])=>{insist(typeof p==='string'&&Buffer.isBuffer(b),'not exact synthetic bytes');return[p,b.length,sha256(b)]}).sort((a,b)=>a[0]<b[0]?-1:1);
 return 'sha256:'+sha256(Buffer.from(canonical(entries)));
}
function sameMap(a,b){
 insist(a instanceof Map&&b instanceof Map&&a.size===b.size,'live file count drift');
 for(const [p,v] of a)insist(Buffer.isBuffer(v)&&Buffer.isBuffer(b.get(p))&&v.equals(b.get(p)),'live file byte drift: '+p);
}
/** Review-only: construct unsigned descriptor from synthetic, exact maps.
 * GitHub artifact ZIP/TAR byte verification, trusted live HTTPS/API metadata,
 * current workflow digest, deployment receipt and immutable ledger/CAS must
 * be implemented by an independently reviewed production adapter.
 */
export function previewFixture(config,e){
 verifyReviewConfig(config);
 insist(e.fixtureOnly===true,'never consume production evidence here');
 const w=config.workflow,r=config.repository;
 insist(e.repository===r.name&&e.repositoryId===r.repositoryId&&e.ownerId===r.ownerId&&e.ref===r.branch,'wrong app/repository/branch identity');
 insist(e.workflowPath===w.path&&Buffer.isBuffer(e.workflowBytes)&&DIGEST.test(e.approvedFixtureWorkflowSha256)&&e.approvedFixtureWorkflowSha256==='sha256:'+sha256(e.workflowBytes),'fixture workflow digest mismatch');
 insist(SHA.test(e.sourceSha)&&e.sourceSha===e.headSha&&e.sourceSha===e.liveSha,'stale main/live revision');
 insist(INTEGER.test(e.runId)&&INTEGER.test(e.runAttempt)&&e.event==='push'&&e.runStatus==='in_progress'&&e.publisherJob===w.proposedPublisherJob&&e.publisherStatus==='in_progress','inactive or wrong fixture run');
 const names=Object.keys(e.jobs||{}).sort();insist(exact(names,[...w.existingRequiredJobs].sort())&&names.every(n=>e.jobs[n]==='success'),'missing current exact qualification');
 insist(e.requestStep===w.proposedRequestStep&&e.requestStepStatus==='success','request step not qualified');
 const timestamp=Date.parse(e.createdAt),start=Date.parse(e.runStartedAt),now=Date.parse(e.fixtureNow);
 insist(Number.isFinite(timestamp)&&Number.isFinite(start)&&Number.isFinite(now)&&start<=timestamp&&timestamp<=now&&now-timestamp<=30*60*1000,'stale fixture request timestamp');
 sameMap(e.qualifiedWeb,e.liveWeb);
 const artifact=e.artifact;
 insist(artifact&&INTEGER.test(artifact.id)&&artifact.name==='iris-cosmetic-qualified-web-'+e.runId+'-'+e.runAttempt&&artifact.sourceSha===e.sourceSha&&artifact.runId===e.runId&&artifact.runAttempt===e.runAttempt&&artifact.expired===false,'wrong artifact provenance');
 // Tree digest is deliberately a fixture proof, not GitHub artifact ZIP digest.
 insist(artifact.fixtureTreeDigest===treeDigest(e.qualifiedWeb),'fixture qualified object digest mismatch');
 insist(e.pagesArtifactName==='github-pages-'+e.runId+'-'+e.runAttempt&&e.qualifiedPages===true,'missing exact Pages qualification');
 const candidate=plan({qualifiedWeb:e.qualifiedWeb,sourceSha:e.sourceSha,headSha:e.headSha,liveSha:e.liveSha,buildNumber:e.buildNumber,createdAt:e.createdAt,minNativeVersion:e.fixtureMinNativeVersion,pin:e.fixturePublicPin,history:e.history,legacy:e.legacy,v2Live:e.v2Live,legacyLive:e.legacyLive,testOnly:true});
 if(!candidate.changed)return{status:'fixture-no-change',productionAllowed:false};
 // Never expose arbitrary payload or raw signing authority. Descriptor is one bounded token.
 insist(candidate.manifest.appId===APP&&candidate.manifest.entrypoint===ENTRY&&candidate.manifest.files.length===1&&candidate.manifest.files[0].kind==='content'&&candidate.manifest.totalSizeBytes<=1024,'noncosmetic descriptor');
 const request=createSigningRequest(candidate.manifest,{repository:REPO,sourceSha:e.sourceSha,runId:e.runId,runAttempt:e.runAttempt,artifactId:artifact.id,artifactDigest:artifact.fixtureTreeDigest});
 return{status:'fixture-only-no-publish',productionAllowed:false,keyId:KEY_ID,candidate,request};
}
export const fixtureTreeDigest=treeDigest;
