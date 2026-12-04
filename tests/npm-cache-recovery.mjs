import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {mkdtemp, mkdir, writeFile, readFile, rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createServer} from 'node:http';
import {spawn, execFileSync} from 'node:child_process';

// Exercise only disposable test data and a loopback registry, never the shared CI cache.
const root=await mkdtemp(join(tmpdir(),'iris-cache-recovery-'));
let server;
try {
  const source=join(root,'package');
  await mkdir(source);
  const pkg={name:'iris-ci-cache-fixture',version:'1.0.0'};
  const expected='module.exports = 42;\n';
  await writeFile(join(source,'package.json'),JSON.stringify(pkg));
  await writeFile(join(source,'index.js'),expected);
  const archive=join(root,'fixture.tgz');
  execFileSync('tar',['-czf',archive,'-C',root,'package']);
  const bytes=await readFile(archive);
  const hash=createHash('sha512').update(bytes).digest();
  const integrity='sha512-'+hash.toString('base64');
  const hex=hash.toString('hex');
  const cache=join(root,'cache');
  const blob=join(cache,'_cacache','content-v2','sha512',hex.slice(0,2),hex.slice(2,4),hex.slice(4));
  let requests=0;
  server=createServer((req,res)=>{
    if(req.method!=='GET'||req.url!=='/fixture.tgz'){res.writeHead(404).end();return;}
    requests++;
    res.writeHead(200,{'Content-Type':'application/octet-stream'});res.end(bytes);
  });
  await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',resolve);});
  const url='http://127.0.0.1:'+server.address().port+'/fixture.tgz';
  const dependencies={[pkg.name]:pkg.version};
  await writeFile(join(root,'package.json'),JSON.stringify({name:'ci-cache-root',version:'1.0.0',dependencies}));
  await writeFile(join(root,'package-lock.json'),JSON.stringify({name:'ci-cache-root',version:'1.0.0',lockfileVersion:3,requires:true,packages:{'':{name:'ci-cache-root',version:'1.0.0',dependencies},['node_modules/'+pkg.name]:{version:pkg.version,resolved:url,integrity}}}));
  async function install(){
    const result=await new Promise((resolve,reject)=>{
      const child=spawn('npm',['ci','--ignore-scripts','--prefer-offline','--no-fund','--no-audit','--fetch-retries=2','--fetch-retry-mintimeout=1000','--fetch-retry-maxtimeout=10000','--fetch-timeout=30000','--cache',cache],{cwd:root,env:{...process.env,npm_config_registry:new URL(url).origin,npm_config_update_notifier:'false'},stdio:['ignore','pipe','pipe']});
      let output='';child.stdout.on('data',x=>output+=x);child.stderr.on('data',x=>output+=x);
      const timer=setTimeout(()=>child.kill('SIGKILL'),30000);
      child.once('error',error=>{clearTimeout(timer);reject(error);});
      child.once('close',(code,signal)=>{clearTimeout(timer);resolve({code,signal,output});});
    });
    assert.equal(result.signal,null,'npm exceeded test timeout');
    assert.equal(result.code,0,result.output);
    assert.equal(await readFile(join(root,'node_modules',pkg.name,'index.js'),'utf8'),expected);
    assert.deepEqual(await readFile(blob),bytes,'cache bytes must equal original integrity-pinned archive');
  }
  await install();
  assert.equal(requests,1,'cold install fetches fixture once');
  await install();
  assert.equal(requests,1,'warm install reuses cached archive');
  console.log('PASS isolated cold and warm npm ci; 1 registry request total');
  await writeFile(blob,Buffer.from('deliberately corrupted cache entry'));
  assert.notDeepEqual(await readFile(blob),bytes);
  await install();
  assert.equal(requests,2,'corrupted cache must trigger exactly one fresh fetch');
  console.log('PASS npm ci recovered corrupt cache and restored exact integrity-pinned bytes');
} finally {
  if(server)await new Promise(resolve=>{server.close(resolve);server.closeAllConnections();});
  await rm(root,{recursive:true,force:true});
}
