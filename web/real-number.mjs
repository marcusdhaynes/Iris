export const countries=[['US','United States','1'],['CA','Canada','1'],['GB','United Kingdom','44',true],['AU','Australia','61',true],['NZ','New Zealand','64',true],['DE','Germany','49',true],['FR','France','33',true],['ES','Spain','34'],['IT','Italy','39'],['NL','Netherlands','31',true],['IN','India','91',true],['ID','Indonesia','62',true],['YE','Yemen','967',true],['SA','Saudi Arabia','966',true],['AE','United Arab Emirates','971',true],['EG','Egypt','20',true],['PK','Pakistan','92',true],['BD','Bangladesh','880',true],['JP','Japan','81',true],['KR','South Korea','82',true],['CN','China','86',true],['PH','Philippines','63',true],['MY','Malaysia','60',true],['SG','Singapore','65'],['MX','Mexico','52'],['BR','Brazil','55'],['ZA','South Africa','27',true],['TR','Türkiye','90',true],['NG','Nigeria','234',true],['KE','Kenya','254',true],['Other','Other · enter international + code','']];
export function normalizeNumber(value,country='US') {
 if(typeof value!=='string'||!/^[+0-9().\s-]+$/.test(value))return '';
 let n=value.replace(/[().\s-]/g,'');const c=countries.find(x=>x[0]===country)||countries[0];
 if(n.startsWith('00'))n='+'+n.slice(2);
 if(c[2]==='1'&&n.startsWith('011'))n='+'+n.slice(3);
 if(n.startsWith('+'))return /^\+[1-9]\d{6,14}$/.test(n)?n:'';
 if(!/^\d+$/.test(n)||!c[2])return '';
 if(c[2]==='1'){if(n.length===11&&n.startsWith('1'))n=n.slice(1);if(n.length!==10||!/^[2-9]\d{2}[2-9]\d{6}$/.test(n))return '';}
 else if(c[3]&&n.startsWith('0'))n=n.slice(1);
 const result='+'+c[2]+n;return /^\+[1-9]\d{6,14}$/.test(result)?result:'';
}

export function preferredCountry(storage=globalThis.localStorage){try{const value=storage?.getItem('iris-dial-country');if(countries.some(c=>c[0]===value))return value}catch{}return 'US'}
export function storeCountry(country,storage=globalThis.localStorage){if(!countries.some(c=>c[0]===country))return;try{storage?.setItem('iris-dial-country',country)}catch{}}
export function numberCountry(value,fallback='US'){const number=normalizeNumber(value,'Other');if(!number)return fallback;const matching=countries.filter(c=>c[2]&&number.startsWith('+'+c[2])).sort((a,b)=>b[2].length-a[2].length);return matching.find(c=>c[0]===fallback&&c[2]===matching[0]?.[2])?.[0]||matching[0]?.[0]||'Other'}
export function realNumberMatch(saved,dialed,country='US'){const linked=normalizeNumber(saved,'Other'),entered=normalizeNumber(dialed,country);return {linked,entered,match:!!linked&&!!entered&&linked===entered}}
