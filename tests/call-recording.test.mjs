import test from 'node:test';import assert from 'node:assert/strict';import {recordingAction} from '../web/call-recording.mjs';
test('recording consent is explicit and requester cannot approve their own request',()=>{assert.equal(recordingAction(null),'request');assert.equal(recordingAction({status:'requested',requester:'out',side:'out'}),'cancel');assert.equal(recordingAction({status:'requested',requester:'out',side:'in'}),'approve');assert.equal(recordingAction({status:'approved'}),'stop');assert.equal(recordingAction({status:'declined'}),'request');assert.equal(recordingAction({status:'stopped'}),'request')});

import {canLoadInline} from '../web/inline-media.mjs';
test('inline media never loads protected or unsupported attachments',()=>{assert.equal(canLoadInline({mime_type:'audio/webm',protected:false}),true);assert.equal(canLoadInline({mime_type:'image/png',protected:true}),false);assert.equal(canLoadInline({mime_type:'image/svg+xml'}),false)});
