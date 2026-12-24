
import crypto from 'node:crypto';
import {buildManifest,canonical,payload,sha256,validate,verify,PINNED_B64} from '../shared/sur.mjs';
export const APP='iris', REPO='marcusdhaynes/Iris', KEY_ID='iris-sur-2026-1', PIN_VAR='IRIS_SUR_V2_PUBLIC_KEY_B64';
export const NAMESPACE='sur-v2', HISTORY='sur-content-history-v2', LEGACY='sur';
export const ROOT='https://marcusdhaynes.github.io/Iris/';
export const BASE=ROOT+NAMESPACE+'/objects/', ENTRY='iris-content-v2.json';
const SHA=/^[a-f0-9]{40}$/, HEX=/^[a-f0-9]{64}$/, VERSION=/^\d+\.\d+\.\d+$/, DATE=/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/;
const CAP=1024, MANIFEST_CAP=4096, LEGACY_MANIFEST_CAP=256*1024, MIN_BUILD=1000000;
const FIXTURE_G=Buffer.from('3059301306072a8648ce3d020106082a8648ce3d030107034200046b17d1f2e12c4247f8bce6e563a440f277037d812deb33a0f4a13945d898c2964fe342e2fe1a7f9b8ee7eb4a7c0f9e162bce33576b315ececbb6406837bf51f5','hex').toString('base64');
const exact=(v,keys)=>v!==null&&typeof v==='object'&&!Array.isArray(v)&&JSON.stringify(Object.keys(v).sort())===JSON.stringify([...keys].sort());
function insist(ok,msg){if(!ok)throw Error(msg)}
function bytes(x){insist(Buffer.isBuffer(x),'expected exact bytes');return x}
const same=(a,b)=>Buffer.isBuffer(a)&&Buffer.isBuffer(b)&&a.equals(b);
const pathOk=p=>typeof p==='string'&&p.length<=512&&!p.includes('\\')&&!p.includes(':')&&!p.startsWith('/')&&p.split('/').every(x=>x&&x!=='.'&&x!=='..'&&!x.includes('\0'));
const reserved=p=>p===LEGACY||p===NAMESPACE||p.startsWith(LEGACY+'/')||p.startsWith(NAMESPACE+'/');
export function configuredPin(){return process.env[PIN_VAR]||null}
export function validateAppPin(pin,{testOnly=false}={}){
 insist(typeof pin==='string'&&pin!==PINNED_B64&& (pin!==FIXTURE_G||testOnly===true),'missing, legacy or fixture app-specific content pin');
 const raw=Buffer.from(pin,'base64');insist(raw.length===91&&raw.toString('base64')===pin,'invalid P-256 SPKI representation');
 const k=crypto.createPublicKey({key:raw,format:'der',type:'spki'});
 insist(k.asymmetricKeyType==='ec'&&k.asymmetricKeyDetails?.namedCurve==='prime256v1','invalid P-256 content pin');return pin;
}
// Only non-executable decoration values, never user theme settings,
// messages/calls, arbitrary CSS, selectors, URLs, HTML, JS or bridge data.
export const FACTORY=Object.freeze({brandGlowColor:'#bd93f9',brandGlowRadiusPx:12,schemaVersion:1});
export function tokenBytes(value){
 insist(exact(value,['brandGlowColor','brandGlowRadiusPx','schemaVersion']),'unknown or missing cosmetic token');
 insist(value.schemaVersion===1,'unsupported cosmetic schema');
 insist(typeof value.brandGlowColor==='string'&&/^#[a-f0-9]{6}$/.test(value.brandGlowColor),'invalid opaque color');
 insist(Number.isSafeInteger(value.brandGlowRadiusPx)&&value.brandGlowRadiusPx>=0&&value.brandGlowRadiusPx<=16,'invalid decorative radius');
 return Buffer.from(canonical(value)+'\n','utf8');
}
export function parseTokens(raw){
 bytes(raw);insist(raw.length<=CAP,'cosmetic bytes cap');
 const value=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(raw));
 insist(same(raw,tokenBytes(value)),'noncanonical tokens, duplicate keys or unsupported bytes');
 return Object.freeze({...value});
}
function mapCheck(m){insist(m instanceof Map,'exact verified map required');for(const [p,b] of m){insist(pathOk(p),'unsafe path');bytes(b)}}
function assertObjectDescriptor(m){insist(m.appId===APP&&m.channel==='stable'&&m.blobBaseUrl===BASE&&m.entrypoint===ENTRY,'wrong Iris v2 identity/host/entrypoint');
 insist(m.files.length===1&&m.files[0].path===ENTRY&&m.files[0].kind==='content'&&m.files[0].sizeBytes<=CAP&&m.totalSizeBytes===m.files[0].sizeBytes,'only one declarative cosmetic content object');
 insist(m.bridge.min===1&&m.bridge.max===1&&m.minSurVersion==='0.1.0'&&m.version==='1.0.0'&&m.rollout.percent===100&&/^1\.0\.(?:0|[1-9][0-9]{0,8})$/.test(m.minNativeVersion)&&m.health.timeoutMs===8000&&JSON.stringify(m.health.requiredChecks)==='["cosmetic-schema","factory-boot"]','wrong cosmetic protocol');insist(m.buildNumber>=MIN_BUILD,'content floor');}
export function verifyManifest(raw,pin,options={}){
 bytes(raw);insist(raw.length<=MANIFEST_CAP,'manifest exceeds cap');validateAppPin(pin,options);
 const m=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(raw));
 insist(same(raw,Buffer.from(canonical(m)))||same(raw,Buffer.from(canonical(m)+'\n')),'noncanonical or duplicate manifest fields');
 insist(validate(m,{rawBytes:raw.length}).ok,'invalid SUR manifest schema');assertObjectDescriptor(m);
 insist(m.signature?.keyId===KEY_ID&&verify(m,{[KEY_ID]:pin}),'wrong or missing Iris signature');return m;
}
function assertLegacyManifest(raw){
 bytes(raw);insist(raw.length<=LEGACY_MANIFEST_CAP,'legacy manifest too large');const m=JSON.parse(raw);
 insist(validate(m,{rawBytes:raw.length}).ok&&m.appId===APP&&m.channel==='stable'&&m.blobBaseUrl===ROOT+'sur/objects/'&&m.entrypoint==='index.html','legacy manifest invalid');
 insist(m.signature?.keyId==='somniel-sur-2026-1'&&verify(m,{'somniel-sur-2026-1':PINNED_B64}),'legacy signature invalid');return m;
}
function assertHistory(map,parse,{liveStatus,liveBytes}){
 mapCheck(map);const objects=new Map(),releases=new Map();let stable=null;
 for(const[p,b]of map){
  if(p==='stable.json')continue;
  if(/^objects\/[a-f0-9]{64}$/.test(p)){insist(sha256(b)===p.slice(8),'historical digest invalid');objects.set(p.slice(8),b);continue;}
  insist(/^releases\/[A-Za-z0-9][A-Za-z0-9._-]{0,127}\.json$/.test(p),'unknown history path');
  const m=parse(b);insist(p==='releases/'+m.releaseId+'.json','archive ID mismatch');releases.set(m.releaseId,{m,b});
 }
 for(const{m}of releases.values())for(const f of m.files){const b=objects.get(f.sha256);insist(b&&b.length===f.sizeBytes&&sha256(b)===f.sha256,'missing or corrupt historical object');if(m.entrypoint===ENTRY)parseTokens(b);}
 if(map.has('stable.json')){const raw=map.get('stable.json');stable=parse(raw);insist(same(raw,releases.get(stable.releaseId)?.b),'stable pointer differs from archive');
  insist(liveStatus===200&&same(liveBytes,raw),'live pointer differs from protected history');}
 else insist(map.size===0&&liveStatus===404,'absent or uncertain prior live/history; stop');
 return stable;
}
export function checkV2History(map,pin,live,options={}){return assertHistory(map,b=>verifyManifest(b,pin,options),live)}
export function checkLegacyHistory(map,live){return assertHistory(map,assertLegacyManifest,live)}
export function plan({qualifiedWeb,sourceSha,headSha,liveSha,buildNumber,createdAt,minNativeVersion,pin,history=new Map(),legacy=new Map(),v2Live,legacyLive,testOnly=false}){
 mapCheck(qualifiedWeb);insist([...qualifiedWeb.keys()].every(p=>!reserved(p)),'reserved namespace in qualified web');
 insist(SHA.test(sourceSha)&&sourceSha===headSha&&sourceSha===liveSha,'stale or unqualified exact main web');
 insist(/^1\.0\.(?:0|[1-9][0-9]{0,8})$/.test(minNativeVersion),'explicit future compatible signed native version required');
 insist(DATE.test(createdAt)&&!Number.isNaN(Date.parse(createdAt)),'invalid content timestamp');
 validateAppPin(pin,{testOnly});const prior=checkV2History(history,pin,v2Live,{testOnly});checkLegacyHistory(legacy,legacyLive);
 const source=qualifiedWeb.get(ENTRY);parseTokens(source);
 // Only the known content file is hashed; no executable web bundle is sent.
 const built=buildManifest({appId:APP,files:[{path:ENTRY,kind:'content',data:source}],version:'1.0.0',buildNumber,createdAt,blobBaseUrl:BASE,entrypoint:ENTRY,minNativeVersion,bridge:{min:1,max:1},health:{timeoutMs:8000,requiredChecks:['cosmetic-schema','factory-boot']}});
 if(prior&&JSON.stringify(prior.files)===JSON.stringify(built.manifest.files)&&prior.minNativeVersion===minNativeVersion)return{changed:false,manifest:prior};
 insist(Number.isSafeInteger(buildNumber)&&buildNumber>=MIN_BUILD&&(!prior||buildNumber>prior.buildNumber),'nonmonotonic app-specific build floor');
 built.manifest.releaseId+='-'+buildNumber;
 insist(validate(built.manifest).ok,'candidate manifest invalid');assertObjectDescriptor(built.manifest);
 return{changed:true,manifest:built.manifest,objects:built.objects,pin,qualifiedWeb,history,legacy,v2Live,legacyLive,sourceSha,testOnly};
}
const requestKeys=['request_id','repository','app_id','source_sha','run_id','run_attempt','artifact_id','artifact_digest','created_at','descriptor_sha256'];
function requestValid(r){
 insist(exact(r,requestKeys)&&r.repository===REPO&&r.app_id===APP&&SHA.test(r.source_sha)&&/^\d+$/.test(r.run_id)&&/^\d+$/.test(r.run_attempt)&&/^\d+$/.test(r.artifact_id)&&/^sha256:[a-f0-9]{64}$/.test(r.artifact_digest)&&HEX.test(r.descriptor_sha256)&&/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(r.request_id)&&DATE.test(r.created_at),'invalid exact qualified pull request');
}
export function createSigningRequest(manifest,provenance){
 assertObjectDescriptor(manifest);
 const r={request_id:crypto.randomUUID(),repository:provenance.repository,app_id:APP,source_sha:provenance.sourceSha,run_id:provenance.runId,run_attempt:provenance.runAttempt,artifact_id:provenance.artifactId,artifact_digest:provenance.artifactDigest,created_at:manifest.createdAt,descriptor_sha256:sha256(payload(manifest))};requestValid(r);return r;
}
export function resultPath(r){requestValid(r);return 'https://raw.githubusercontent.com/marcusdhaynes/Somniel-SUR-Signer/sur-signer-state/results/iris/'+r.source_sha+'-'+r.run_id+'-'+r.run_attempt+'-'+r.descriptor_sha256+'.json';}
export function acceptResult(p,r,raw){
 insist(p.changed,'unchanged candidate needs no signer');requestValid(r);
 insist(r.source_sha===p.sourceSha&&r.created_at===p.manifest.createdAt&&r.descriptor_sha256===sha256(payload(p.manifest)),'request/descriptor mismatch');
 const signed=verifyManifest(raw,p.pin,{testOnly:p.testOnly});insist(payload(signed).equals(payload(p.manifest)),'central result different descriptor');return signed;
}
function equalMaps(a,b){insist(a.size===b.size,'byte paths differ');for(const[p,v] of a)insist(same(v,b.get(p)),'byte mismatch '+p);}
function cloneMap(m){return new Map([...m].map(([p,b])=>[p,Buffer.from(b)]))}
export function stageOverlay(p,r,raw){
 const signed=acceptResult(p,r,raw);
 // Recheck protected prior bytes immediately before staging. No destructive writes.
 checkV2History(p.history,p.pin,p.v2Live,{testOnly:p.testOnly});checkLegacyHistory(p.legacy,p.legacyLive);
 const v2=cloneMap(p.history),web=cloneMap(p.qualifiedWeb),legacy=cloneMap(p.legacy);
 const immutable=(path,b)=>{if(v2.has(path))insist(same(v2.get(path),b),'immutable collision');else v2.set(path,Buffer.from(b));};
 for(const [h,b] of p.objects){insist(sha256(b)===h,'candidate object hash mismatch');parseTokens(b);immutable('objects/'+h,b);}
 immutable('releases/'+signed.releaseId+'.json',raw);
 v2.set('stable.json',Buffer.from(raw));checkV2History(v2,p.pin,{liveStatus:200,liveBytes:raw},{testOnly:p.testOnly});
 const staged=cloneMap(web);for(const[path,b]of legacy)staged.set(LEGACY+'/'+path,b);for(const[path,b]of v2)staged.set(NAMESPACE+'/'+path,b);
 equalMaps(web,new Map([...staged].filter(([p])=>!reserved(p))));
 equalMaps(legacy,new Map([...staged].filter(([p])=>p.startsWith(LEGACY+'/')).map(([p,b])=>[p.slice(LEGACY.length+1),b])));
 return{staged,v2,manifest:signed};
}
// Pure native consumer reference: compiled UI can accept only these values.
// It never accepts remote executable assets or writes user account settings.
export function consumerTokens(rawManifest,rawObject,pin,{floorBuild,nativeVersion}){
 const m=verifyManifest(rawManifest,pin), f=m.files[0];
 const cmp=(a,b)=>{const x=a.split('.').map(Number),y=b.split('.').map(Number);return x[0]-y[0]||x[1]-y[1]||x[2]-y[2]};
 insist(Number.isSafeInteger(floorBuild)&&m.buildNumber>floorBuild&&VERSION.test(nativeVersion)&&cmp(nativeVersion,m.minNativeVersion)>=0,'old build or incompatible native client');
 insist(m.expiresAt===null||Date.parse(m.expiresAt)>Date.now(),'expired content');
 insist(rawObject.length===f.sizeBytes&&sha256(rawObject)===f.sha256,'bad content digest');return parseTokens(rawObject);
}
