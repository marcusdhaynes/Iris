import test from 'node:test';import assert from 'node:assert/strict';import {normalizeNumber,numberCountry,realNumberMatch,dialCountries,normalizeIrisNumber,normalizeDialTarget,dialPhoneTarget,preferredDialCountry,storeDialCountry,preferredCountry} from '../web/real-number.mjs';
const cases=[['US','201 555 0123','+12015550123'],['US','1 (201) 555-0123','+12015550123'],['US','011442079460958','+442079460958'],['GB','02079460958','+442079460958'],['GB','00442079460958','+442079460958'],['ID','081234567890','+6281234567890'],['FR','06 12 34 56 78','+33612345678'],['AU','0412345678','+61412345678'],['IN','9876543210','+919876543210'],['Other','+967712345678','+967712345678']];
for(let i=0;i<20;i++)test('Linked real number round '+(i+1),()=>{const [country,input,expected]=cases[i%cases.length];assert.equal(normalizeNumber(input,country),expected);assert.ok(realNumberMatch(expected,input,country).match);assert.ok(realNumberMatch(expected,expected,country).match);assert.equal(realNumberMatch(null,input,country).match,false);assert.equal(realNumberMatch('+19995550123',input,country).match,false);assert.equal(normalizeNumber('',country),'');assert.equal(normalizeNumber('911',country),'');assert.equal(normalizeNumber('+01234567890',country),'');assert.ok(numberCountry(expected));});
test('Iris +0 is an independent private dial code, not a public country',()=>{
 assert.deepEqual(dialCountries[0],['IRIS','Iris · Private network','0']);
 assert.equal(normalizeDialTarget('200 000 0001','IRIS'),'+02000000001');
 assert.equal(normalizeDialTarget('0200 000 0001','IRIS'),'+02000000001');
 assert.equal(normalizeDialTarget('+0 (200) 000-0001','US'),'+02000000001');
 assert.equal(normalizeDialTarget('@VOICE_TEST_1','IRIS'),'@voice_test_1');
 assert.equal(normalizeIrisNumber('2000000001','US'),'');
 for(const n of ['+00000000000','+0200000000','+020000000011','+12015550123','abc','2000000001x','911'])assert.equal(normalizeDialTarget(n,'IRIS'),'');
 for(const kind of ['tel','sms']){
  assert.equal(dialPhoneTarget(kind,'2000000001','IRIS'),'');
  assert.equal(dialPhoneTarget(kind,'+02000000001','US'),'');
  assert.equal(dialPhoneTarget(kind,'+12015550123','IRIS'),'');
 }
 assert.equal(normalizeNumber('2000000001','IRIS'),'');
 assert.equal(dialPhoneTarget('tel','911','US'),'tel:911');
 assert.equal(dialPhoneTarget('sms','2015550123','US'),'sms:+12015550123');
 assert.equal(realNumberMatch(null,'+02000000001').match,false);
});
test('Iris dial preference does not overwrite public telephone country',()=>{
 const values=new Map([['iris-dial-country','GB']]);const storage={getItem:k=>values.get(k),setItem:(k,v)=>values.set(k,v)};
 assert.equal(preferredDialCountry(storage),'GB');storeDialCountry('IRIS',storage);assert.equal(preferredDialCountry(storage),'IRIS');assert.equal(preferredCountry(storage),'GB');
 storeDialCountry('US',storage);assert.equal(preferredDialCountry(storage),'US');assert.equal(preferredCountry(storage),'US');
});
