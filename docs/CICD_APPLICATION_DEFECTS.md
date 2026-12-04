# Application defects and authorization boundaries

## APP-PWA-001 — duplicate precache entry prevents service-worker installation

Status: unresolved application-source defect; infrastructure-only assignment forbids editing web/sw.js. Last verified live publication remains E5 (a3cf490639fe96a2428e9525b26aa01f975a223f). The public app bytes are unchanged across these rounds.

Source: [unchanged worker at E8](https://github.com/marcusdhaynes/Iris/blob/7e55788a3cdf4efaf4daf0c19d4c9947f35fce10/web/sw.js). Its FILES array contains 40 entries but 39 unique requests. The URL `./account-manager.mjs?v=20261202-shared-view1` occurs twice. The install event passes all 40 mapped Requests directly to one Cache.addAll call and only calls skipWaiting after success. Chromium's [documented Cache.addAll behavior](https://developer.chrome.com/blog/tweeks-to-addAll-importScripts) rejects duplicate requests within a batch; [MDN](https://developer.mozilla.org/en-US/docs/Web/API/Cache/addAll) confirms a batch cannot overwrite its own previous entry. This is a source-level defect independently of the earlier asynchronous Playwright false-readiness defect.

Observed [E8 workflow 47256622467 layout job 144785393978](https://github.com/marcusdhaynes/Iris/actions/runs/47256622467/job/144785393978): correctly awaited 30-second readiness timeout. Old worker active; synthetic old cache and unrelated sentinel retained; new iris-flow-v45 cache exists with zero entries; no new installation/waiting state remains. This is consistent with failed atomic Cache.addAll. Original layout and 20 viewports passed before the new PWA check. [Aggregate job](https://github.com/marcusdhaynes/Iris/actions/runs/47256622467/job/144787498676) rejected browser failure; deploy and live browser skipped.

Reproduction: fresh isolated loopback browser, install synthetic old worker, establish prior cache and state, replace served worker with exact unchanged production bytes, wait for new active controller and all 39 unique precache keys. E8 fails. Candidate adds direct Cache.addAll probe of the exact 40-request list and a 39-request unique control in disposable test caches, then executes unchanged actual-worker installation and all existing assertions. Probe results pending. This isolates duplicate rejection from a missing asset or another network problem; it does not repair or bypass the actual worker. Live cache installation/offline behavior not certified.

Proposed app-owner remediation for separate authorization only: remove the duplicate request or ensure the actual install list is unique, then repeat full upgrade, offline, data preservation and live browser qualification. No source edit, application behavior change, production data operation or gate relaxation performed by this CI/CD round. Do not assume this is the only possible application defect until full checks pass.

## APP-VOICE-UNCLASSIFIED — historical ACK and PCM assertions

See CICD_AUDIT.md and CICD_TEST_COVERAGE.md for historical failed pulse and acknowledgement assertions. E8 strengthened voice RTP/ICE readiness passed all relevant shards; PCM matched 20 pulses. Historical underlying causes remain unclassified; no application changes and no blanket test retry.
