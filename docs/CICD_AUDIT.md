# Iris CI/CD infrastructure audit — round 7

Scope: immutable application tree; evidence at commit 2cdc8e4060a7fe5e56385fc55e8ad31b3d23f0fb and workflows E0–E6 in [completion register](CICD_COMPLETION.md). No deployment, repository setting or app modification is authorized by this document. Current workflow: [pages.yml](../.github/workflows/pages.yml). Static web/PWA, no compiler/native binary build, no release assets. Historical known-good production is E5, a3cf490639fe96a2428e9525b26aa01f975a223f.

## Execution and dependency inventory (A03)

| Job | Dependencies | Timeout | Environment / output |
|---|---|---:|---|
| unit | none | 8 min | Ubuntu 24.04, Node 22.23.5; npm lockfile audit, 8 artifact tests, deterministic archive comparison, 14 guard tests, exact historical recovery, module syntax, 305 tests, 4 benchmarks |
| browser (seven suites) | none | 15 min/job | Ubuntu 24.04, Node 22.23.5, Chrome from hosted image; locked Playwright; bounded HTTP server and each subprocess; all seven suites mandatory |
| experimental-pcm | none | 8 min | same test runtime/cache; separate 20-pulse benchmark for disabled experimental path; no deployment dependency |
| test | unit + entire browser matrix | 3 min | always runs; 25 truth-table combinations and actual aggregate must both succeed |
| deploy | test | 10 min | Ubuntu 24.04; checked-out revision, single web/ Pages archive, metadata/availability and downloaded archive check, stale-head guard, deployment, full public byte verification |
| live-browser | deploy | 5 min | independent read-only job; pinned Node and cached Playwright, anonymous published-site smoke; not a predeployment gate |

All runs for main pushes and workflow_dispatch share concurrency group iris-pages, cancel-in-progress false. No parallel publication; pending runs can be coalesced by GitHub. No path filtering: shared/security changes receive full qualification. Non-main dispatch cannot publish (guard). No test skips in required matrix. Failure does not interrupt sibling checks (fail-fast false). A real negative example: E6 layout failed, gate rejected failure, deploy and live-browser skipped.

### Browser suite commands

| Suite | Coverage / subprocess bounds |
|---|---|
| layout | adaptive-layout 180s, browser 300s, PWA local 120s |
| fallback | HTTPS and push variants of online-voice, 240s each |
| device-1, device-2 | global cases 1–10 and 11–20, 600s each |
| online-1, online-2 | global cases 1–20 and 21–40, 600s each |
| account | oauth-popup and direct-call, 240s each |

All browser jobs start loopback HTTP server, verify readiness with bounded curl polling, cleanup via EXIT trap. Matrix step timeout 12 min. PWA local starts its own ephemeral server. PCM server readiness checks benchmark HTML; 180s test. Live smoke 100s subprocess, 2min step. All ordinary checkout credentials are not persisted.

### Runtime and dependency inventory

- Ubuntu 24.04 hosted runner (image version changes; observed Chrome 158.0.8127.88, Node 22.23.5, npm 10.9.9). Node exact pinned, package engines declare both versions. Runner and browser version drift remains D04; no claim that host image/Chrome is immutable.
- CI-only tests/package-lock.json v3 pins Playwright and playwright-core 1.56.1, optional macOS-only fsevents 2.3.2; SHA-512 integrity fields; no application dependency change. npm ci --ignore-scripts --prefer-offline --no-fund --no-audit, two fetch retries with explicit request/step timeouts; single npm audit in unit job. Zero CI dependency vulnerabilities in E3–E6. Hosted npm download cache only, not node_modules.
- Exact cache key observed: node-cache-Linux-x64-npm-a4186fbe3dae90541f8ee57bdb0aa1abfb543f1fdc76451f714b502ce97ef6b2. Linux/x64 + package-lock hash (lock contains exact toolchain metadata). setup-node cache on seven matrix jobs + PCM + new live smoke. E3 eight cold misses and one successful save, seven reservation losses; E4–E6 eight hits per observed production/experimental run, no repeat warm saves. No extra cache writer job; cache corruption test still open.
- Immutable direct actions: checkout fbc6f3992d24b796d5a048ff273f7fcc4a7b6c09; setup-node a0853c24544627f65ddf259abe73b1d18a591444; configure-pages 45bfe0192ca1faeb007ade9deae92b16b8254a0d; upload-pages-artifact fc324d3547104276b827a68afc52ff2a11cc49c9; deploy-pages 368f82528645a54fb793d4d04e342629a3f51346. Observed transitive upload-artifact bbbca2ddaa5d8feaa63e36b76fdaad77386f024f. Upstream runtime warnings remain D04.

### Artifacts, permissions, and network

Default contents:read. Deploy only adds pages:write, id-token:write and actions:read; github-pages environment. Live-browser explicitly contents:read. No secret values committed; GH_TOKEN supplied only for artifact/API checks and publication guard, no token persisted. Actual admin environment protections/branch rules not accessible; A04 and SEC03 remain blocked.

One github-pages artifact generated from web/ after qualification, default one-day retention, upload action excludes hidden files. Check API for exactly one matching nonexpired artifact with digest metadata (8 bounded polls); download via gh run download with 3 bounded attempts; verify tar contents and record SHA-256; reject unsafe or mismatched files. Guard rechecks main before publication. Actual Pages deploy is followed by exact-byte comparison of every tracked public file and versioned URL (31 files/56 URLs at E5) with bounded retries. E4/E5 detached recovery uses exact Git revision rather than depending on short-lived artifact. No actual rollback. Production https://marcusdhaynes.github.io/Iris/; external Supabase and Somniel login/relay dependencies, synthetic voice fixtures are not real integration proof. GitHub API, Pages, npm registry, hosted runner and browser are infrastructure dependencies. Live anonymous browser job skipped E6 due failure.

## Historical failure inventory

| Run / job | Observed result | Classification / unresolved issue |
|---|---|---|
| 47133182114 / 144348159941; 47115302690 / 144284571857; 47107977147 / 144258745839; 47104842959 / 144247786952; 47095485718 / 144215203673 | PCM assertion: Both paths must detect each of the 20 pulses | experimental measurement failed; underlying pulse-loss mechanism unproven, not classified as harmless flake |
| 47041934939 / 144032271938 | online-voice.mjs:55:480 assert.ok(entry.ack>0), after several HTTPS fallback passes | fallback acknowledgement absent; application versus fixture/scheduling cause unproven |
| 47040366734 / 144026890709 | cancelled after Account 9/20; logs show operation cancelled | external cancellation, not demonstrated hang; newer runs exist |
| 47037489810 / 144017243182 | cancelled after Device First 19/20 | external cancellation, not demonstrated hang |
| 47237079996 / 144718827271 | cancelled during serial browser suite | prior serial execution bottleneck; exact cancel trigger unproven |
| 47253332573 / 144774344800 | PWA TypeError reading text of undefined cache match at line 84; original browser layout passed | new test missing cache entry; readiness predicate only checked cache namespace, not active-controller identity or precache entries. Possible synchronization/lookup defect; application failure not ruled out. Candidate adds stronger bounded readiness and diagnostics, without changing application or dropping offline assertions. |
| 47253332573 / 144775475975 | Unit success, browser failure, 25 truth-table combinations verified, aggregate rejected | desired fail-closed behavior; deploy and live-browser skipped |

See [E6 failed layout log](https://github.com/marcusdhaynes/Iris/actions/runs/47253332573/job/144774344800) and [aggregate log](https://github.com/marcusdhaynes/Iris/actions/runs/47253332573/job/144775475975). No causal claim for unresolved PCM, fallback acknowledgement, or PWA defect. Local Chromium launch available but loopback navigation returned ERR_BLOCKED_BY_ADMINISTRATOR; full Git checkout unavailable due DNS. Do not bypass environment policy. Candidate browser verification remains CI-only.

## Remaining audit

A03 dependency/order/cache/runtime/artifact inventory is complete for this revision. A02 historical review substantially expanded, but unresolved anomalies remain. A05 full test-to-requirement coverage matrix, D04 browser/runtime compatibility, security administrative settings, real device coverage, actual registry fault injection and repeated performance qualification remain open. No assumption that all past application failures were infrastructure issues.

## Round 8 follow-up

E7 [run 47254276271](https://github.com/marcusdhaynes/Iris/actions/runs/47254276271), layout job 144777502204, failed exact cache HTML assertion (actual null); aggregate rejected and publication skipped. The pinned Playwright asynchronous predicate polling issue is confirmed by upstream source; application cache failure not yet ruled out until real browser rerun. All four asynchronous predicate sites in test inventory replaced without altering predicates/timeouts. See [test inventory](CICD_TEST_COVERAGE.md). E7 unit tests 305/305, 8 archive and 14 guard tests, zero npm vulnerabilities, PCM 20 pulses, all 8 cache hits. No new deployment. Last verified production E5.

## Round 9 follow-up

E8 [run 47256622467](https://github.com/marcusdhaynes/Iris/actions/runs/47256622467): 313/313 unit tests including 8 readiness regressions; both online voice shards passed with awaited actual RTP and ICE recovery predicates, device/account/fallback/PCM pass. PWA now correctly waits 30 seconds and fails with old worker active, new cache empty. Actual unchanged worker has 40 declared entries/39 unique, duplicate account-manager versioned URL in one Cache.addAll batch. Chromium documents rejection of duplicates; see [application defect register](CICD_APPLICATION_DEFECTS.md). Candidate direct browser diagnostic uses isolated temporary caches and does not alter gate or app. Registry outage test locally passed actual npm ci recovery and exhaustion using matching production flags (Node 22.16.0/npm 10.9.2 vs CI Node 22.23.5); exact CI fixture still pending. Corrupt-package experiment did not complete in local command budget; R05 remains open. No production publication.

## Round 10 follow-up

E9 [workflow 47258548905](https://github.com/marcusdhaynes/Iris/actions/runs/47258548905): direct Chromium Cache.addAll reproduction confirmed the actual 40-request batch fails InvalidStateError: duplicate requests, whereas 39 unique requests successfully cache all 39 assets; actual unchanged worker still fails. Gate prevented publication. Hosted registry outage tests passed (2 requests recover, 3 requests exhaust), 313/313 unit tests and original browser suites passed, PCM 20 pulses, eight warm hits, zero audit vulnerabilities. Candidate extracts actual live verifier into tests/verify_live.py and runs nine local-passing fault tests before deployment. Exact targets, byte equality, concurrency and time bounds retained; certificate failures now fail without retry. Hosted runtime and actual post-deploy invocation pending; APP-PWA-001 still blocks publication.

## Round 11 follow-up

E10 [workflow 47259596582](https://github.com/marcusdhaynes/Iris/actions/runs/47259596582): nine actual live-verifier self-tests passed in hosted unit job, 313/313 Node tests, both registry scenarios, zero npm audit vulnerabilities, eight warm cache hits, PCM matched 20. Original browser suites passed; layout failed only new PWA qualification, repeated direct duplicate/unique probe confirms APP-PWA-001; aggregate rejected, no publication. Candidate adds isolated actual npm cache corruption recovery regression; locally verified under Node 22.16.0/npm 10.9.2. Scoped 31-public-file and 16-infrastructure-file credential signature and privilege audit documented in CICD_SECURITY_AUDIT.md. R05 remains pending hosted cache test and runner recovery. No application changes.

## Round 12 follow-up

E11 [workflow 47260636819](https://github.com/marcusdhaynes/Iris/actions/runs/47260636819): hosted actual npm cold/warm/corruption test passed, restoring exact integrity-pinned bytes with one fresh request; all 313 Node tests, 9 verifier tests, registry 2/2, zero audit vulnerabilities, PCM 20, eight warm cache hits. Original browser suites pass; existing duplicate PWA entry still blocks publication. Candidate replaces artifact metadata polling with a fail-closed Python guard: validates unique run-scoped artifact, nonexpired status, positive ID/size, exact SHA-256 digest format, listing consistency and run association when returned. Bounded classified retry (8 attempts, 15s request, capped jittered backoff; 3min step), permanent or malformed responses fail immediately. No raw CLI error printed. 17 local tests and compile passed; actual historical E5 API metadata retrieved read-only and accepted by local selector. Actual candidate hosted self-tests and production invocation pending. Download/archive/guard/production gates unchanged. Runner recovery and artifact download retry classification remain open.

## Round 13 follow-up

E12 [workflow 47261532880](https://github.com/marcusdhaynes/Iris/actions/runs/47261532880): hosted artifact metadata tests 17/17, existing 8 archive/9 live/14 publication guard tests, 313 Node tests, both registry scenarios and cache corruption recovery, zero dependency audit vulnerabilities, PCM 20, eight warm hits. Original browser suites passed; repeat duplicate precache failure and actual aggregate rejection prevented publication. Candidate replaces broad shell download retry with tests/download_artifact.py: classifies temporary CLI/network failure, rejects permanent/unclassified failure and missing/nonregular archive without retry, independent temporary directory per attempt, bounded 3x35s and jitter, exact existing tracked-file tar verifier and archive SHA-256. Local 10 mocked tests and syntax pass with Python 3.13.5, using locally reconstructed exact imported helper definitions from repository source; separate local synthetic tar integration passed with existing actual verification function, valid archive accepted, mismatched archive rejected once and temporary directories cleaned. Complete checkout and actual GitHub archive download not available locally; hosted and production integration pending. No application edits or weakened gate.

## Round 14 follow-up

E13 [workflow 47268212710](https://github.com/marcusdhaynes/Iris/actions/runs/47268212710): 10 downloader, 17 metadata, 8 archive, 9 live and 14 publication guard tests passed hosted; 313/313 Node, registry/cache recovery, zero audit vulnerabilities, 8 warm hits, PCM 20. Original browser suites passed; existing APP-PWA-001 reproduced; aggregate rejected and deployment skipped. Candidate adds independent read-only rehearsal workflow with scoped contents/actions read, separate concurrency group, actual historical artifact and live-byte checks, actual stale/current-main guard, two branch overlap experiment and deliberate failure/rerun recovery. YAML and all four shell syntax checks passed locally. Hosted rehearsal pending; no actual production deployment, host outage or production lock behavior claimed. See CICD_REHEARSAL.md.

## Round 15 follow-up

E14 [production run 47270029189](https://github.com/marcusdhaynes/Iris/actions/runs/47270029189): all 313 Node and prior Python tests pass, cache/registry recovery, zero npm vulnerabilities, PCM 20; original browser suites passed, duplicate PWA defect repeated and publication skipped. Independent A actual metadata/download and live byte checks passed, B actual serialization and failed-job-only rerun succeeded, 31-file exact archive reconstructed. See CICD_REHEARSAL.md for actual run IDs/times/digests and limits. R05 verified for controlled runner-attempt recovery plus actual hosted cache recovery; no actual host outage simulated or claimed. R03/R07 remain pending broader deployment action/service fault integration; Q04/Q05 remain pending actual production lock proof. Candidate adds read-only timing report with six local tests and Python compile, API second resolution distinct from log spans; no billing or cold/warm inference from timing. No app changes.

## Round 16 follow-up

E15 [workflow 47270987816](https://github.com/marcusdhaynes/Iris/actions/runs/47270987816): six timing-accounting self-tests hosted passed; 313 Node, 8 archive, 9 live, 17 metadata, 10 download, 14 head guard, zero audit vulnerabilities, 8 warm hits, PCM 20. Original browser suites pass; APP-PWA-001 repeated and gate rejects, deploy/live skipped. Previous interrupted round actually committed E15 and recorded successful E14 rehearsal A/B and R05 credit; no duplicate recovery initiated. Historical PCM raw logs compared to exact source blobs (all older than preserved current PCM source); two failures show all 20 reference pulses but only one received match and both lanes inactive; cannot identify causal transition from final counters. Added independent read-only unsharded 40/20 browser and three-trial PCM stress workflow, see CICD_STRESS.md. No application changes or production gate changes. Local syntax checks passed; hosted stress evidence pending.

## Round 17 follow-up

E16 [production #89](https://github.com/marcusdhaynes/Iris/actions/runs/47272494139) original browser suites, 313 Node tests, all mandatory helper tests, zero CI dependency vulnerabilities, 8 warm hits, PCM 20; PWA duplicate reproduced and production blocked. [Sustained #1](https://github.com/marcusdhaynes/Iris/actions/runs/47272531242) all three jobs passed: [40 online](https://github.com/marcusdhaynes/Iris/actions/runs/47272531242/job/144838336485), [20 device](https://github.com/marcusdhaynes/Iris/actions/runs/47272531242/job/144838336145), [3 PCM trials, 60 matched pulses](https://github.com/marcusdhaynes/Iris/actions/runs/47272531242/job/144838336556). Same candidate, Chrome 158.0.8127.88, exact lock, warm caches. Online unsharded 281.804s vs max sharded 156.814s (44.35% less), combined sharded 294.410s (4.47% more runner time); device unsharded 281.094s vs max sharded 166.241s (40.86% less), combined sharded 324.203s (15.34% more runner time). Concurrent hosted observations, not controlled repeated benchmark.

Source inspection establishes online-voice.mjs uses Playwright routed origin/API fixtures and no loopback navigation; layout and direct-call require /web/, PCM requires /tests/pcm-benchmark.html. Shared shell helper starts only relevant HTTP fixture, binds loopback, checks actual endpoint and process liveness, cleans up with caller trap, rejects unknown suites. Main five routed browser jobs and stress two routed jobs omit redundant startup; all original test commands unchanged. Local real HTTP fixture test passed seven no-server suite names, three actual endpoint readiness/cleanup cases and unknown-suite rejection; both scripts bash -n passed. Exact blobs 50d2bcc8918109cf548ac6d40d63c0090349fc94 and 16cd3bcc7ccfae73c04202ea78cf3bf85e530d96. Hosted candidate pending. No changed-file skip or production gate bypass.

## Round 18 follow-up

E17 [workflow #90](https://github.com/marcusdhaynes/Iris/actions/runs/47284334771): all five routed suites passed without shared HTTP server, layout/account/PCM required endpoint readiness passed, [unit fixture regression](https://github.com/marcusdhaynes/Iris/actions/runs/47284334771/job/144877275795) passed seven no-server and three real HTTP cases plus unknown rejection; 313 Node, all prior helper tests, eight warm hits, zero audit vulnerabilities, PCM 20. PWA duplicate repeated, aggregate rejects, deploy/live skipped. E16 previous logs show every routed suite hit initial curl failure then mandatory one-second sleep; E17 removed five such waits (~5 runner-seconds of configured wait, not isolated net elapsed savings). Independent checkout/install per runner remains necessary to isolate cases; transferring ~small npm dependencies adds extra packaging and runner overhead without demonstrated benefit (warm install 0.864–1.713s). No broader S05 credit until tradeoff fully qualified.

Added conservative exact-Git-diff classifier for optional stress only. Only modified regular 100644 blobs in eight explicit CI documentation paths qualify as docs-only; changes to app, dependencies, workflows, tests, unknown paths, additions/deletions/renames/type changes, forced/manual pushes, empty or missing history all run full stress. Uses complete local tree diff not truncated webhook file list. Bounded exact prior SHA fetch; plan failure defaults full unless cancelled. Main mandatory production jobs unchanged except added unit self-test; no publication authorization or required test bypass. Seven actual temporary Git repository tests and Python compilation passed locally; exact blob 7b06f8510897eb28d3eb47f12fc61dda357062ef. Hosted integration and actual optional docs-only skip pending; added plan job overhead must be measured.
