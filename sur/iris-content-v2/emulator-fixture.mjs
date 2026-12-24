import crypto from 'node:crypto';
import {mkdirSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {canonical,sign} from '../shared/sur.mjs';
import {KEY_ID,ENTRY,FACTORY,plan,tokenBytes} from './contract.mjs';
// Disposable signer only. Private component never persisted or exported.
const dir=process.argv[2];if(!dir)throw Error('fixture destination required');mkdirSync(dir,{recursive:true});
const {privateKey,publicKey}=crypto.generateKeyPairSync('ec',{namedCurve:'prime256v1'});
const pin=publicKey.export({format:'der',type:'spki'}).toString('base64'), sha='a'.repeat(40);
writeFileSync(join(dir,'pin.txt'),pin);
for(const [slot,radius]of [[1,5],[2,8]]){
 const obj=tokenBytes({...FACTORY,brandGlowRadiusPx:radius});
 const createdAt=new Date().toISOString().replace(/\.\d{3}Z$/,'Z');
 const p=plan({qualifiedWeb:new Map([[ENTRY,obj]]),sourceSha:sha,headSha:sha,liveSha:sha,buildNumber:1000000+slot,createdAt,minNativeVersion:'1.0.999',pin,v2Live:{liveStatus:404},legacyLive:{liveStatus:404}});
 const raw=Buffer.from(canonical(sign(p.manifest,privateKey,KEY_ID))+'\n');
 writeFileSync(join(dir,'manifest'+slot+'.b64'),raw.toString('base64'));writeFileSync(join(dir,'object'+slot+'.b64'),obj.toString('base64'));
}
