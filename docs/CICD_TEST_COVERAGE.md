# Iris test coverage inventory — round 8

Audited the complete tests/ tree at 4f5ad3bbd1c1db5928c7b137a282d1c6f2692ec0: 36 tracked files, including 17 unit test modules, 17 other executable/fixture files, two dependency manifests. Repeated cases are grouped by their source test family (305 Node unit cases in E7, all passed). Source inspection and run logs establish mapping, not live physical-device or external-service qualification. New helper and eight tests below expand the inventory to 38 files. Existing case counts and production gate retained.

| Unit module (tests/) | Intended behavior / family |
|---|---|
| account-numbers.test.mjs | Account number validation, type and normalization cases |
| audio-quality.test.mjs | Audio quality and peak protection |
| https-voice.test.mjs | HTTPS voice crypto and codec |
| latency-scheduling.test.mjs | Deadline-aware scheduling and stale-frame bound |
| latency.test.mjs | Fast transport frame and bounded queue |
| network-adaptation.test.mjs | Weak-network queue, stale audio and bitrate control |
| pcm-adaptive.test.mjs | Adaptive PCM queue under burst |
| pcm-recovery.test.mjs | Receive cooldown does not disable healthy outbound capture |
| pcm-voice.test.mjs | Aligned PCM codec, startup reserve, bounded queue and underrun fallback |
| protection.test.mjs | Ordinary content quiet, automatic risk check, independent preferences, only preferences persisted, malformed preferences fail safely |
| real-number.test.mjs | Linked real number rounds |
| receiver-relay.test.mjs | Receiving OAuth relay fixture |
| shield.test.mjs | Credential requests, urgency, payment methods, impersonation and suspicious URLs; ordinary text and HTTPS negative examples |
| voice-capture.test.mjs | Audio render-thread framing and adaptive latency |
| voice-network.test.mjs | Mobile voice network |
| voice-push.test.mjs | Private push, authenticated frames, replay and congestion |
| voice-tab.test.mjs | Voice tab ownership |
| wait-for-ready.test.mjs (new) | False promise, ready first check, nonboolean, no overlap, timeout, hung predicate, error propagation, invalid timing |

| Other file (tests/) | Purpose / acceptance and execution path |
|---|---|
| adaptive-layout.mjs | Responsive resizing and all three modules, accessible side panels, bounded regions, active-call header; layout job |
| browser.mjs | 20 viewports, dial/SMS URI, local identity, account overlay, transport guard, social feed/comments and protection; layout job |
| direct-call.mjs | 20 direct-call iterations, fake microphone and local browser signaling; account job |
| oauth-popup.mjs | Account login, OAuth callback, username, number options/edit, device naming and self-call; routed synthetic OAuth/Supabase; account job |
| online-voice.mjs | 40 online cases, 20 device cases, 3 HTTPS and 3 push fallback cases; independent sessions, device routing, messaging receipts, ICE candidate exchange, RTP, mute/restart/hangup, forced recovery; synthetic routing and audio |
| iris-oauth-relay.fixture.mjs | Test-only same-origin OAuth return relay, used by receiver-relay and routed browser fixtures; not an independent live authorization check |
| latency-compare.mjs | 20 matched scheduling simulation pairs; unit benchmark |
| latency-pipeline-compare.mjs | 20 capture/playout timer pairs, simulated 2x20ms links, excludes actual device/codec/network; unit benchmark |
| latency-push-compare.mjs | 20 encrypted push scheduling comparison pairs; unit benchmark |
| pcm-compare.mjs | 20 PCM codec/playout sample-clock trials; unit benchmark |
| pcm-benchmark.html | Experimental benchmark HTML entry point |
| pcm-benchmark-page.mjs | WebAudio pulse generator, local audio graph and lane comparison |
| pcm-detector.mjs | AudioWorklet pulse detector; fixture, not production code |
| pcm-benchmark.mjs | 20 matched pulses required; independent experimental job |
| pwa-qualification.mjs | Synthetic prior worker, exact actual service worker, 39 precache entries, offline and reconnect state; local required layout job and independent anonymous live job |
| check_publication.py | 14 current/stale/ref/retry/permission guard cases, unit self-test and actual deploy guard |
| verify_pages.py | 8 archive negative/positive cases; deterministic recovery and actual archive check |
| wait-for-ready.mjs (new) | Bounded explicitly awaited readiness helper; used by PWA and online voice tests |
| package.json / package-lock.json | CI-only exact dependency graph and integrity; not test cases |

Coverage gaps: no independent physical-device/audio hardware qualification, cross-network real calling, real OAuth/Supabase production integration, non-Chromium engines, full live user data preservation, or long-lived unsharded stress repetitions. PWA local failure E6/E7 prevented actual post-deploy browser test. Experimental pulse failures and historical fallback ACK failure remain unclassified. The 305 application unit cases are not all real integration tests. No claim of verified full selector/behavior parity (T03) or elimination of all timing gaps (T04).

## Confirmed asynchronous polling defect

The exact pinned Playwright v1.56.1 implementation in [frames.ts](https://github.com/microsoft/playwright/blob/v1.56.1/packages/playwright-core/src/server/frames.ts) tests the truthiness of the result of calling the predicate before awaiting a promise. An async predicate returning false is therefore not reliably polled until true. In E7 the readiness wait returned but the subsequent actual cache lookup returned null; this is consistent with the upstream implementation. All four async waitForFunction call sites in the audited tests tree are replaced with explicitly awaited page.evaluate polling (two PWA, two voice). The same original predicates and 10/20/30 second bounds remain, and the current HTML equality assertion remains mandatory. Eight local helper tests passed (Node v22.16.0, local runtime differs from CI 22.23.5); exact tested blob IDs e6b8ac8e323ffc1019da68a0b9f0ccaa9230a5f9 and 73b0ac5a68bb9f92bf2216bd9f60091de6a18dfe. Full PWA and voice behavior still requires candidate CI. No evidence yet that this alone resolves offline behavior. No application code changes.

Timing inventory: no waitForTimeout occurrences in audited test files; synchronous waitForFunction checks in browser, OAuth, PCM and voice are retained; direct-call, OAuth relay, online voice and PCM page include timer logic; four timer benchmarks intentionally model scheduling. Timing semantics and historical PCM failure still require separate analysis. All 36 prior files were inspected by source inventory; no tests discarded.

## Round 9 additions

- npm-registry-recovery.mjs: isolated real npm ci, synthetic integrity-pinned package and loopback 503 registry; recovery on second request and exhausted retry limit after exactly three requests. Runs in mandatory unit job. Local two-scenario run passed; hosted CI qualification pending. Corrupt-package experiment not qualified and not included; R05 remains open.
- pwa-qualification.mjs: exact duplicate-request Cache.addAll diagnostic and unique-list positive control on loopback only; actual worker gate retained. E8 confirmed awaited readiness properly fails; unchanged application duplicate listed in CICD_APPLICATION_DEFECTS.md.

## Round 10 additions

- tests/verify_live.py: actual production public-byte verifier, with nine regression cases for exact success, propagation/old bytes, rate limit/service failure, timeout/DNS, permanent HTTP, certificate failure, exhausted transient responses, exhausted stale bytes, and canonical/versioned URL selection. All nine local mocked fault-injection tests pass; Python bytecode compilation passes. Mandatory unit job executes self-tests; actual live integration awaits successful production gate.

## Round 11 additions

- npm-cache-recovery.mjs: actual npm ci, isolated integrity-pinned synthetic tarball and loopback registry; cold install one request, warm install no further request, deliberate corruption of exact cached content blob followed by one fresh download restoring original bytes and installed content. All three local installations and assertions pass. Mandatory hosted unit step, no shared cache mutation; hosted runner recovery remains unverified.

## Round 12 additions

- tests/check_artifact.py: actual Pages run-scoped artifact metadata qualification, 17 local regression tests for valid metadata, visibility/digest propagation, exhausted retries, ambiguous/expired/invalid digest/wrong run/size/name, inconsistent/malformed listing, CLI success/transient/permanent/timeout/malformed responses and transient-to-permanent failure. Actual E5 API response fields checked against local selection logic. Mandatory unit self-test and actual deploy use same script; new hosted invocation pending. Existing archive verification and stale-head guard retained.

## Round 13 additions

- tests/download_artifact.py: production archive download and qualification helper; 10 locally passing regression tests for success, isolated partial-download cleanup, retry exhaustion, permanent failure, corruption rejection without retry, CLI success/missing archive/transient/permanent/timeout. Separate synthetic tar integration with existing verifier passed. Local Python 3.13.5, imported relevant helper definitions reconstructed verbatim from repository; full checkout not executed. Mandatory hosted self-tests and actual deployment step use the same code. Hosted and live integration pending.

## Round 14 additions

- .github/workflows/ci-rehearsal.yml: separate non-publishing workflow to exercise actual current-head guard, historical run metadata/download and exact live bytes, controlled overlapping workflow runs, and clean job-attempt recovery after an intentional exit 75. Local YAML and all four shell blocks pass syntax checks. Hosted evidence pending; not a substitute for mandatory production or PWA qualification.

## Round 15 additions

- tests/measure_ci.py: read-only API snapshot timing accounting, six local regression tests for parallel job accounting, skipped jobs/no publication, incomplete listings, duplicate IDs, incomplete run, negative duration and successful publication timestamp. Mandatory unit self-test added; exact blob locally tested and verified. API whole-second resolution; cache state requires separate logs; no claim of billed minutes or successful speedup from failed runs.

## Round 16 additions

- .github/workflows/ci-stress.yml: read-only sustained 40 online/20 device cases in original single browser lifetime, three independent PCM trials with failure retention, same locked dependencies and browser as production; bounded jobs and loopback server. Hosted pending. Production sharding and PWA gate unchanged. Historical source-version/raw-log audit in CICD_STRESS.md. F01 causal classification remains unresolved; T07 pending actual sustained results. Six timing tool tests passed hosted E15.

## Round 17 additions

E16 [production #89](https://github.com/marcusdhaynes/Iris/actions/runs/47272494139) original browser suites, 313 Node tests, all mandatory helper tests, zero CI dependency vulnerabilities, 8 warm hits, PCM 20; PWA duplicate reproduced and production blocked. [Sustained #1](https://github.com/marcusdhaynes/Iris/actions/runs/47272531242) all three jobs passed: [40 online](https://github.com/marcusdhaynes/Iris/actions/runs/47272531242/job/144838336485), [20 device](https://github.com/marcusdhaynes/Iris/actions/runs/47272531242/job/144838336145), [3 PCM trials, 60 matched pulses](https://github.com/marcusdhaynes/Iris/actions/runs/47272531242/job/144838336556). Same candidate, Chrome 158.0.8127.88, exact lock, warm caches. Online unsharded 281.804s vs max sharded 156.814s (44.35% less), combined sharded 294.410s (4.47% more runner time); device unsharded 281.094s vs max sharded 166.241s (40.86% less), combined sharded 324.203s (15.34% more runner time). Concurrent hosted observations, not controlled repeated benchmark.

Source inspection establishes online-voice.mjs uses Playwright routed origin/API fixtures and no loopback navigation; layout and direct-call require /web/, PCM requires /tests/pcm-benchmark.html. Shared shell helper starts only relevant HTTP fixture, binds loopback, checks actual endpoint and process liveness, cleans up with caller trap, rejects unknown suites. Main five routed browser jobs and stress two routed jobs omit redundant startup; all original test commands unchanged. Local real HTTP fixture test passed seven no-server suite names, three actual endpoint readiness/cleanup cases and unknown-suite rejection; both scripts bash -n passed. Exact blobs 50d2bcc8918109cf548ac6d40d63c0090349fc94 and 16cd3bcc7ccfae73c04202ea78cf3bf85e530d96. Hosted candidate pending. No changed-file skip or production gate bypass.

## Round 18 additions

E17 [workflow #90](https://github.com/marcusdhaynes/Iris/actions/runs/47284334771): all five routed suites passed without shared HTTP server, layout/account/PCM required endpoint readiness passed, [unit fixture regression](https://github.com/marcusdhaynes/Iris/actions/runs/47284334771/job/144877275795) passed seven no-server and three real HTTP cases plus unknown rejection; 313 Node, all prior helper tests, eight warm hits, zero audit vulnerabilities, PCM 20. PWA duplicate repeated, aggregate rejects, deploy/live skipped. E16 previous logs show every routed suite hit initial curl failure then mandatory one-second sleep; E17 removed five such waits (~5 runner-seconds of configured wait, not isolated net elapsed savings). Independent checkout/install per runner remains necessary to isolate cases; transferring ~small npm dependencies adds extra packaging and runner overhead without demonstrated benefit (warm install 0.864–1.713s). No broader S05 credit until tradeoff fully qualified.

Added conservative exact-Git-diff classifier for optional stress only. Only modified regular 100644 blobs in eight explicit CI documentation paths qualify as docs-only; changes to app, dependencies, workflows, tests, unknown paths, additions/deletions/renames/type changes, forced/manual pushes, empty or missing history all run full stress. Uses complete local tree diff not truncated webhook file list. Bounded exact prior SHA fetch; plan failure defaults full unless cancelled. Main mandatory production jobs unchanged except added unit self-test; no publication authorization or required test bypass. Seven actual temporary Git repository tests and Python compilation passed locally; exact blob 7b06f8510897eb28d3eb47f12fc61dda357062ef. Hosted integration and actual optional docs-only skip pending; added plan job overhead must be measured.

## Round 19 additions

E18 [workflow #91](https://github.com/marcusdhaynes/Iris/actions/runs/47285241698): [unit](https://github.com/marcusdhaynes/Iris/actions/runs/47285241698/job/144880223817) seven classifier tests, 313 Node, prior regressions, zero npm vulnerabilities, eight warm hits, PCM 20; original browser suites passed. APP-PWA-001 reproduced; aggregate failed and deployment/live skipped. Advanced ci/stress to E18, [full-path run 47286166773](https://github.com/marcusdhaynes/Iris/actions/runs/47286166773) plan job 144883245073 fetched exact before SHA and logged full; three sustained jobs scheduled, PCM passed, online/device in progress at inspection. Branch-only child ba9b4ea18f125a73fe9be2813eae2efd95076f42 modifies only existing docs/CICD_STRESS.md; [docs-only probe 47286274092](https://github.com/marcusdhaynes/Iris/actions/runs/47286274092) pending behind full run. No main revision changed by experiment; no production credentials or deploy actions.

New exact runtime guard reads CI-only manifest and lock root engines, rejects non-exact metadata, mismatched lock and installed Node/npm drift; each command timeout 10s, step timeout 1 minute. Six local self-tests and Python compile passed; exact Git blob ea23904a5d1bc5a097cf49460f605f627ba6381e. Local Node 22.16.0/npm10.9.2 differ from pinned Node22.23.5/npm10.9.9, so full local qualification unavailable. Actual E18 unit log confirms pinned Node and npm, GitHub runner 2.338.2, Ubuntu24.04.5 image 20261129.29.1, Chrome158.0.8127.88 in browser jobs. Exact action.yml inspected for five direct actions plus nested pinned upload-artifact bbbca2ddaa5d8feaa63e36b76fdaad77386f024f: checkout, setup-node, configure-pages, deploy-pages and nested upload-artifact use node24; upload-pages-artifact is composite. DEP0040 punycode warning from setup-node execution remains upstream, not a Node20 deprecation; no unverified action upgrade. Guard runs before audit/tests/installs in every Node job, including stress/live, no changes to production assertions, dependencies or permissions. Hosted runtime guard pending.

## Round 20 additions

E19 [production #92](https://github.com/marcusdhaynes/Iris/actions/runs/47286698148): exact Node22.23.5/npm10.9.9 preflight passed in all nine executed Node jobs; six toolchain and seven classifier tests, 313 Node tests, zero npm audit vulnerabilities, eight warm hits, PCM20. Original browser suites pass; APP-PWA-001 again rejects production. [Full optional stress #2](https://github.com/marcusdhaynes/Iris/actions/runs/47286166773) plan full 1.585s; online 271.342s, device 271.121s, PCM 31.782s (40/20 cases, three 20-pulse trials all passed); sum 575.830s. [Documentation-only #3](https://github.com/marcusdhaynes/Iris/actions/runs/47286274092) [plan job](https://github.com/marcusdhaynes/Iris/actions/runs/47286274092/job/144885316852) docs-only, matrix skipped; 8.137s consumption, reduction 567.693s (98.59%) versus full, separate from main. Docs-only run created 07:04:28, started 07:08:27.972, full last job ended 07:08:20.531, confirming serialized scheduling without cancellation. Different workload by design, not faster full execution. S06 verified for sole static-web platform optional scheduling; no main gate skipped. D04 verified exact runtime enforcement, immutable action runtime audit and documented upstream warning; no safe upgrade demonstrated needed for DEP0040; live job still skipped and upstream warning remains documented. Q03 remains pending coalescing test.

Added bounded read-only Git history credential signature scanner and dedicated isolated workflow, contents:read only, full fetched history, no publication action. Five local self-tests passed (including real temporary Git repository with deleted credential fixture and duplicate blob), Python compile passed; exact Git blob 7741dccbb92d23293305774e5027a0bdfd3f3029. Scans unique reachable blobs from fetched refs, not unreachable/reflog/remote hidden objects. Five signature families; outputs counts, blob IDs and rule names only, never matched bytes. Rejects shallow/incomplete inventory, object and byte budget excess (100000 objects, 16 MiB individual, 256 MiB cumulative) and candidate matches; candidates require private review, not presumed active credentials. Mandatory unit only tests helper; separate branch audit actual history pending. No authentication, RLS, production permissions, data or application code modified. No claim of comprehensive vulnerability clearance.

## Sprint A / Round 21 test assumption and timer audit

Reconciled complete original test-family inventory above with exact E20 tests tree and actual repeated hosted results. All original browser suites and 313 Node tests pass; genuine PWA worker defect retained, not stale selector. E8 async polling issue corrected and verified. Historical fallback missing readiness before ack assertion identified; current bounded polling replaced with common explicitly awaited predicate and count-only diagnostics; local 11/11 readiness tests. Timer inventory checked in adaptive-layout, browser, direct-call, oauth-popup, online-voice, PCM page/runner, PWA, relay fixture, four latency/PCM benchmarks and common helper. Synchronous locator predicates and direct-call 25/50ms bounded condition polls are legitimate; relay 1200/1500ms close timers and intentional latency benchmark timers simulate behavior. PCM 20ms readiness polls, scheduled 20 pulses and fixed 5700ms observation plus 50ms stats wait are measurement semantics; stats readiness and full hosted qualification remain T04. All original test families mapped; real physical devices/cross-network calls/OAuth remain separate T05/P05. Batch: existing fallback test now uses explicitly awaited strict two-lane readiness predicate (3000ms/50ms, preserves all existing acknowledgement, encrypted frame-length and fast rate assertions); failure logs counts only. Exact local helper and test syntax passed; 11/11 readiness tests (3 new) on Node22.16.0, hashes bb36881df5e17ab87c019bba4dc9cc9bc7e6d352 and d84ebf14c6cc8dbb3740f29ffa0ff5245c6fc8ab. PWA actual update candidate tracked via updatefound, redundant state fails immediately instead of waiting full timeout, existing actual worker, upgrade/offline/reconnect and exact byte assertions unchanged. Added explicitly read-only live-ui mode only to isolated existing rehearsal workflow on ci/rehearsal-live, not mandatory live mode; exact HTML, navigation, profile dialog and no page errors, no login/call/data write; cannot certify PWA or publication. Pinned deploy-pages source at 368f825 shows 600000ms internal timeout, jittered polling, terminal failure/cancel and status backoff, no safe blind create-POST retry. Whole deployment job previously 10m conflicts with action's own 10m plus prior/following steps; set job 30m, step 12m, explicit unchanged internal timeout 600000ms. No retries of creation, no successful duration penalty asserted. Existing verified tar reused for 3 compression proxy trials at 0/1/6/9; byte equality asserted, measure median and bytes; not actual upload ZIP benchmark and no upload option changed. Local changed JS fragments pass syntax, deploy YAML fragment parses; full checkout unavailable, hosted integration pending.
