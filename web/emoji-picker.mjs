// Unicode 17.0 emoji-test.txt, copyright Unicode Inc. See emoji-license.txt.
let catalogPromise;
export function emojiCatalog(){return catalogPromise??=(fetch(new URL('./emoji-17.json',import.meta.url)).then(r=>{if(!r.ok)throw Error('Emoji catalog unavailable');return r.json()}).then(rows=>{if(rows.length!==3944)throw Error('Emoji catalog incomplete');return rows}).catch(e=>{catalogPromise=null;throw e}))}
export function filterEmoji(rows,query,category='All'){const words=query.toLocaleLowerCase().trim().split(/\s+/).filter(Boolean);return rows.filter(([glyph,name,group])=>(category==='All'||group===category)&&words.every(w=>(glyph+' '+name).toLocaleLowerCase().includes(w)))}
export function insertEmoji(text,glyph,start,end,max=4000){const left=Number.isInteger(start)?start:text.length,right=Number.isInteger(end)?end:left;const value=text.slice(0,left)+glyph+text.slice(right);return value.length>max?{text,caret:left}:{text:value,caret:left+glyph.length}}
