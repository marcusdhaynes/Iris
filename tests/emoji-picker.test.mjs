import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import {filterEmoji,insertEmoji} from '../web/emoji-picker.mjs';
const rows=JSON.parse(fs.readFileSync(new URL('../web/emoji-17.json',import.meta.url)));
test('Unicode 17 catalog contains all 3944 qualified unique sequences',()=>{assert.equal(rows.length,3944);assert.equal(new Set(rows.map(r=>r[0])).size,3944);assert.ok(filterEmoji(rows,'grinning face').some(r=>r[0]==='😀'));assert.ok(filterEmoji(rows,'flag','Flags').length>200)});
test('emoji inserted at selection without splitting or replacing other text',()=>{assert.deepEqual(insertEmoji('hello world','😀',6,11),{text:'hello 😀',caret:8});assert.equal(insertEmoji('abcd','😀',4,4,5).text,'abcd')});
