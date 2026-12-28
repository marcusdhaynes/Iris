import {submitOwnerApprovalLaunch,CALLBACK} from './iris-owner-consent.mjs';
if(!submitOwnerApprovalLaunch({win:window,doc:document,storage:sessionStorage}))location.replace(CALLBACK);
