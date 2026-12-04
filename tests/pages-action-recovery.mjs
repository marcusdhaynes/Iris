import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import vm from 'node:vm';
const source=readFileSync(process.argv[2]);
assert.equal(createHash('sha1').update(`blob ${source.length}\0`).update(source).digest('hex'),'b3eea6818a915b3daf27582cd55740d913adc859');
function fixture(sequence,{timeout=600000,errorCount=10,createError}={}) {
  let clock=0,creates=0,cancels=0,polls=0;
  const waits=[],failures=[],outputs=[],warnings=[];
  const core={getInput:key=>String({timeout,error_count:errorCount,reporting_interval:50}[key]??''),debug(){},info(){},error(){},warning:x=>warnings.push(x),setFailed:x=>failures.push(String(x)),setOutput:(k,v)=>outputs.push([k,v])};
  const context=()=>({repositoryNwo:'fixture/repo',buildVersion:'a'.repeat(40),githubToken:'synthetic',githubServerUrl:'https://github.invalid',artifactName:'github-pages'});
  const api={getArtifactMetadata:async()=>({id:1,size:100}),createPagesDeployment:async()=>{creates++;if(createError)throw createError;return {id:'fixture'};},getPagesDeploymentStatus:async()=>{const result=sequence[Math.min(polls++,sequence.length-1)];if(result instanceof Error)throw result;return {status:result};},cancelPagesDeployment:async()=>{cancels++;}};
  const mod={exports:{}};
  const math=Object.create(Math);math.random=()=>.5;
  vm.runInNewContext(source.toString(),{module:mod,require:id=>{if(id==='@actions/core')return core;if(id==='./context')return context;if(id==='./api-client')return api;throw Error('Unexpected dependency');},Date:{now:()=>clock},Math:math,setTimeout:(fn,ms)=>{waits.push(ms);clock+=ms;fn();}},{timeout:1000});
  const deployment=new mod.exports.Deployment();
  return {deployment,waits,failures,outputs,warnings,counts:()=>({creates,cancels,polls})};
}
const http=status=>Object.assign(new Error(`synthetic HTTP ${status}`),{status,response:{status,headers:{}}});
{
  const f=fixture(['deployment_attempt_error',http(503),'succeed']);await f.deployment.create('synthetic');await f.deployment.check();assert.deepEqual(f.counts(),{creates:1,cancels:0,polls:3});assert.deepEqual(f.outputs,[['status','succeed']]);assert.deepEqual(f.failures,[]);assert.ok(f.warnings.length);assert.deepEqual(f.waits,[50,75,76]);console.log('PASS actual pinned action: transient status and HTTP 503 recover without duplicate creation');
}
{
  const f=fixture(['deployment_content_failed']);await f.deployment.create('synthetic');await f.deployment.check();assert.deepEqual(f.counts(),{creates:1,cancels:0,polls:1});assert.match(f.failures[0],/Artifact could not be deployed/);console.log('PASS actual pinned action: deterministic content failure terminates');
}
{
  const f=fixture(['queued'],{timeout:100});await f.deployment.create('synthetic');await f.deployment.check();assert.deepEqual(f.counts(),{creates:1,cancels:1,polls:2});assert.match(f.failures[0],/Timeout reached/);console.log('PASS actual pinned action: bounded timeout explicitly cancels');
}
{
  const f=fixture([http(503)],{errorCount:2});await f.deployment.create('synthetic');await f.deployment.check();assert.deepEqual(f.counts(),{creates:1,cancels:1,polls:2});assert.match(f.failures[0],/503/);console.log('PASS actual pinned action: repeated status error budget cancels');
}
for(const code of [403,500]){
  const f=fixture(['succeed'],{createError:http(code)});await assert.rejects(f.deployment.create('synthetic'),new RegExp(`status: ${code}`));assert.deepEqual(f.counts(),{creates:1,cancels:0,polls:0});console.log(`PASS actual pinned action: creation HTTP ${code} fails without unsafe duplicate POST`);
}
