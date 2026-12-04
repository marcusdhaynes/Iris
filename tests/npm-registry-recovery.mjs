import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {mkdtemp, mkdir, writeFile, readFile, rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createServer} from 'node:http';
import {spawn, execFileSync} from 'node:child_process';

// Synthetic package, temporary cache and loopback registry only. No external registry writes.
const root=await mkdtemp(join(tmpdir(),'iris-npm-recovery-'));
let server;
try {
  const source=join(root,'package');
  await mkdir(source);
  const pkg={name:'iris-ci-fixture',version:'1.0.0'};
  await writeFile(join(source,'package.json'),JSON.stringify(pkg));
  await writeFile(join(source,'index.js'),'module.exports = 42;\n');
  const archive=join(root,'fixture.tgz');
  execFileSync('tar',['-czf',archive,'-C',root,'package']);
  const bytes=await readFile(archive);
  const integrity='sha512-'+createHash('sha512').update(bytes).digest('base64');
  let mode='recover', requests=0;
  server=createServer((req,res)=>{
    if(req.method!=='GET'||req.url!=='/fixture.tgz'){res.writeHead(404).end();return;}
    requests++;
    if(mode==='exhaust'||(mode==='recover'&&requests===1)){res.writeHead(503).end('temporary unavailable');return;}
    res.writeHead(200,{'Content-Type':'application/octet-stream'});
    res.end(bytes);
  });
  await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',resolve);});
  const url='http://127.0.0.1:'+server.address().port+'/fixture.tgz';
  async function install(name){
    mode=name;requests=0;
    const dir=join(root,name);await mkdir(dir);
    const dependencies={[pkg.name]:pkg.version};
    await writeFile(join(dir,'package.json'),JSON.stringify({name:'ci-fixture-root',version:'1.0.0',dependencies}));
    await writeFile(join(dir,'package-lock.json'),JSON.stringify({name:'ci-fixture-root',version:'1.0.0',lockfileVersion:3,requires:true,packages:{'':{name:'ci-fixture-root',version:'1.0.0',dependencies},['node_modules/'+pkg.name]:{version:pkg.version,resolved:url,integrity}}}));
    const result=await new Promise((resolve,reject)=>{
      const child=spawn('npm',['ci','--ignore-scripts','--prefer-offline','--no-fund','--no-audit','--fetch-retries=2','--fetch-retry-mintimeout=1000','--fetch-retry-maxtimeout=10000','--fetch-timeout=30000','--cache',join(dir,'cache')],{cwd:dir,env:{...process.env,npm_config_registry:new URL(url).origin,npm_config_update_notifier:'false'},stdio:['ignore','pipe','pipe']});
      let output='';child.stdout.on('data',x=>output+=x);child.stderr.on('data',x=>output+=x);
      const timer=setTimeout(()=>child.kill('SIGKILL'),45000);
      child.once('error',error=>{clearTimeout(timer);reject(error);});
      child.once('close',(code,signal)=>{clearTimeout(timer);resolve({code,signal,output});});
    });
    assert.equal(result.signal,null,'npm exceeded fixture process timeout');
    return {...result,requests,dir};
  }
  const recovered=await install('recover');
  assert.equal(recovered.code,0,recovered.output);
  assert.equal(recovered.requests,2,'one transient failure followed by successful retry');
  assert.equal(await readFile(join(recovered.dir,'node_modules',pkg.name,'index.js'),'utf8'),'module.exports = 42;\n');
  console.log('PASS npm ci transient 503 recovered with 2 requests and integrity-verified package');
  const exhausted=await install('exhaust');
  assert.notEqual(exhausted.code,0);
  assert.equal(exhausted.requests,3,'initial attempt plus exactly two fetch retries');
  assert.match(exhausted.output,/503|E503/i);
  console.log('PASS npm ci persistent 503 fails closed after 3 requests');

} finally {
  if(server)await new Promise(resolve=>{server.close(resolve);server.closeAllConnections();});
  await rm(root,{recursive:true,force:true});
}
