# Iris CI/CD persistent completion register

Round 2 — first formal scoring baseline; original Universal GitHub CI/CD Master Directive §§1–17 plus Continuous Development & Completion Directive. Infrastructure-only scope. All acceptance criteria remain open until evidenced. Do not delete tasks or lower criteria to raise progress. Split newly discovered requirements into additional IDs and recalculate prior and current on the same denominator.

## Evidence and scoring

- V = verified; U = unverified/open (including implemented but not fully verified); P = candidate pending runtime verification; B = specific external blocker; N = justified non-applicable, excluded from denominator. Only V earns credit. Within each weighted category applicable tasks are equally weighted; category percentage = V/applicable × 100; overall = sum(weight × V/applicable). No rounding before total. Prior column reconstructs the E0 baseline conservatively from the same criteria; not a previously published score.
- E0: [commit a93a6a9](https://github.com/marcusdhaynes/Iris/commit/a93a6a944795c03d4f64f4699e7db1e863864475), [run 47237938416](https://github.com/marcusdhaynes/Iris/actions/runs/47237938416), 305 unit tests, all nine jobs pass, existing partial live verification; artifact 15789731533.
- E1: [commit d244055](https://github.com/marcusdhaynes/Iris/commit/d244055030ce991cd8976dcf7117b366a3b9a246), [run 47245260789](https://github.com/marcusdhaynes/Iris/actions/runs/47245260789), 305/305 unit tests, all nine jobs pass; [deploy logs](https://github.com/marcusdhaynes/Iris/actions/runs/47245260789/job/144749284243) show 31 files / 56 URLs verified and deployment SHA; [artifact 15792487711](https://github.com/marcusdhaynes/Iris/actions/runs/47245260789/artifacts/15792487711), digest sha256:7a21a14f3a9df616f442e0d4a54fb8c0be8b4612b108a9b43a8837a4ed13232a (metadata; not independently downloaded). Last known good E1; one-day artifact retention; preserve commit and existing rollback points. Historical failure runs 47133182114 and 47115302690: PCM missing pulse assertion. Run 47237079996 cancelled during serial test. 12 recent run records inspected; older logs incomplete.
- NEW: commit introducing this register and sharding (self-reference by git log -- docs/CICD_COMPLETION.md; SHA/run to be recorded after qualification, cannot embed own SHA). Parent E1. Static check exact 1–20 device and 1–40 online partition, no assertions removed, unchanged fallback/default behavior, aggregate gate preserved. Candidate run not verified at time of writing.

## Weighted score

| Category | Weight | Prior V | Current V | Applicable | Current category % |
|---|---:|---:|---:|---:|---:|
| Comprehensive Infrastructure Audit | 5% | 1 | 1 | 5 | 20.00% |
| Root-Cause Failure Resolution | 15% | 1 | 2 | 6 | 33.33% |
| Build Speed Optimization | 15% | 2 | 2 | 8 | 25.00% |
| Independent Platform Qualification | 10% | 2 | 3 | 4 | 75.00% |
| Test Reliability and Coverage | 10% | 2 | 2 | 7 | 28.57% |
| Infrastructure Resilience and Recovery | 10% | 1 | 3 | 7 | 42.86% |
| Dependency and Toolchain Stability | 5% | 0 | 2 | 5 | 40.00% |
| Queue and Concurrency Management | 5% | 0 | 1 | 5 | 20.00% |
| Artifact and Release Management | 5% | 1 | 2 | 4 | 50.00% |
| Live Deployment and Cache Verification | 5% | 0 | 2 | 5 | 40.00% |
| Security and Permission Integrity | 5% | 1 | 2 | 5 | 40.00% |
| Application Preservation Verification | 5% | 2 | 2 | 5 | 40.00% |
| Rollback and Regression Prevention | 5% | 1 | 2 | 5 | 40.00% |

Previous reconstructed verified score **21.79%**; current verified score **37.89%**; delta **+16.11 percentage points**. V 26, U 41, P 2, B 2, N 3.

## Requirements

Each row includes its priority, measurable acceptance, prior/current status, implementation, verification reference (commit and run via evidence key above), and remaining blocker. P0 critical, P1 high, P2 normal. E0/E1 passing evidence does not establish negative-path behavior or physical connectivity.

### Comprehensive Infrastructure Audit (5%)

| ID | Requirement | Priority | Acceptance criteria | Prior | Current | Implementation evidence | Verification / SHA / run | Remaining issue |
|---|---|---|---|---|---|---|---|---|
| A01 | Inventory workflows, repository tree, build and deployment configurations | P1 | Complete tracked inventory and active workflow identified | V | V | Tree and active Pages workflow inspected; static web/ has no build manifest | E0/E1 | No unknown native packaging in tree |
| A02 | Inspect successful, failed, cancelled, stalled and incomplete runs | P1 | Recent run inventory and representative job logs across states; outstanding anomalies investigated | U | U | 12-run inventory; failed PCM and cancelled serial jobs inspected | E0/E1 | Older failure logs and exact stall cause remain |
| A03 | Audit job ordering, dependencies, caches, artifact paths, tool versions and execution policies | P1 | Document all dependency edges, caches, runtime versions and artifact lifecycle | U | U | Pages workflow and runtime logs inspected | E0/E1 | Formal complete dependency/cache inventory outstanding |
| A04 | Audit Pages configuration, release permissions, runner requirements, external integrations and protections | P0 | Read actual settings, permissions and external requirements; identify scope and restrictions | U | B | Pages output, public domain, workflow permissions and repo tree inspected | E1 | Administrative Pages/branch/Actions settings not exposed by available connector; external service configuration unverified |
| A05 | Audit automated test inventory and acceptance criteria | P1 | Map each test to intended behavior and identify coverage gaps | U | U | Test tree and major browser suite reviewed | E1 | Full coverage mapping outstanding |

### Root-Cause Failure Resolution (15%)

| ID | Requirement | Priority | Acceptance criteria | Prior | Current | Implementation evidence | Verification / SHA / run | Remaining issue |
|---|---|---|---|---|---|---|---|---|
| F01 | Classify confirmed historical PCM failures without hiding real defects | P0 | Identify exact failed assertion and classify as application or test/infra; do not edit application | U | U | Two historical jobs report missing 20-pulse assertion; latest PCM passes | E0/E1 | Causal mechanism for earlier missed pulses not conclusively isolated |
| F02 | Replace unbounded serial workflow with bounded parallel production suites | P0 | All original production cases execute under aggregate gate with explicit timeouts | V | V | Parallel matrix and mandatory gate | E0/E1 | None for this criterion |
| F03 | Diagnose cancelled/stalled runs and runner bottlenecks | P1 | Separate cancellation cause, actual hang, queue and slow suites using job logs | U | U | Prior cancellation during serial suite; device/online critical paths measured | E0/E1 | Exact prior stall not proven |
| F04 | Remove brittle fixed-version deployment acceptance | P0 | Deployment compares published content with qualified source instead of static marker | U | V | Full public-file and versioned-URL byte verification | E1 | 31 files / 56 URLs passed |
| F05 | Resolve reproducible infrastructure defects without changing application or weakening checks | P0 | All identified infrastructure defects resolved or tracked with precise cause and regression | U | U | Workflow hardening; no source changes | E1 | Remaining lockfile, cache, diagnostics and historical failure work |
| F06 | Document actual application-code defects separately | P0 | Distinguish application defects from infra and test issues with reproduction; leave application untouched | U | U | PCM assertion historical evidence retained | E0/E1 | Physical/experimental failure diagnosis incomplete |

### Build Speed Optimization (15%)

| ID | Requirement | Priority | Acceptance criteria | Prior | Current | Implementation evidence | Verification / SHA / run | Remaining issue |
|---|---|---|---|---|---|---|---|---|
| S01 | Parallelize independent unit and browser suites | P1 | Independent jobs run concurrently with same coverage and gate | V | V | Matrix and unit jobs; timestamps overlap | E0/E1 | None |
| S02 | Shard longest independent repeated voice cases | P1 | All 40 online and 20 device cases run exactly once across shards; compare elapsed and consumption | U | P | This round: original indices, assertion body and aggregate gate preserved; static range coverage verified | NEW | CI execution and paired measurement pending |
| S03 | Use lockfile-based dependency caching and content-addressed cache keys | P1 | Verified cold and warm installs; keys reflect lock, OS and toolchain | U | U | Current exact Playwright install, no npm cache/lockfile | E1 | Not implemented |
| S04 | Avoid redundant compilation, builds, and artifact generation | P1 | No duplicate compilation or packaging; reuse qualified single output | V | V | Static web/; single Pages upload in run | E0/E1 | None for static publication |
| S05 | Avoid redundant installs, checkouts, downloads and requests | P1 | Quantify and eliminate avoidable duplication while preserving isolated verification | U | U | Each browser runner installs two packages independently | E1 | Cache/reuse cost study needed |
| S06 | Use dependency-aware changed-file and platform-aware scheduling | P1 | Skip only proven irrelevant work; shared/security changes trigger full gate | U | U | Full workflow on main pushes | E1 | No safe change classifier yet |
| S07 | Use incremental/compiler cache where supported | P2 | Compiler/build exists or static tree proves no compilation to cache | N | N | Static JS/CSS/HTML; no compilation command or manifest | E1 | Not applicable to current static app |
| S08 | Optimize artifact compression, runner choice and deterministic early failure detection | P1 | Benchmark feasible runner/transfer choices; validate syntax before expensive tests | U | U | Node syntax check concurrent with browser; artifact ~100KB | E1 | Runner/compression and fail-early analysis open |
| S09 | Measure comparable queue, cold/warm, test, package, deploy, total and consumption | P1 | Repeated comparable measurements including cache states and runner consumption | U | U | Two observed runs, timing table below | E0/E1 | Cold/warm not controlled; further runs required |

### Independent Platform Qualification (10%)

| ID | Requirement | Priority | Acceptance criteria | Prior | Current | Implementation evidence | Verification / SHA / run | Remaining issue |
|---|---|---|---|---|---|---|---|---|
| P01 | Inventory actual supported distribution targets | P0 | Tracked build/distribution inventory and release evidence establish target scope | U | V | Repo tree only static web, manifest/service worker; Pages only; no native build configuration or GitHub releases | E1 | Web/PWA target; other targets re-open if repository changes |
| P02 | Qualify supported web deployment independently | P0 | All production tests and required aggregate gate pass before Pages publication | V | V | Unit/browser aggregate and deploy success | E0/E1 | None |
| P03 | Separate truly isolated experimental benchmark without bypassing relevant gates | P0 | Disabled feature remains isolated, benchmark reported; shipping path gated | V | V | Existing disabled PCM diagnostic job plus production gate; benchmark successful | E0/E1 | No change to existing isolation; revisit if enabled |
| P04 | Native desktop/mobile binaries, extensions and independent release gates | P1 | Native/extension packaging present or explicitly absent from current repository | N | N | No native packaging, build manifests, or release assets in tracked tree | E1 | No native distribution pipeline to qualify |
| P05 | Qualify browser compatibility and PWA/offline behavior | P1 | Supported browser/viewport matrix and offline persistence verified | U | U | Chromium layout and browser tests pass; service worker inspected | E1 | Other browser engines, offline behavior and real devices not independently verified |

### Test Reliability and Coverage (10%)

| ID | Requirement | Priority | Acceptance criteria | Prior | Current | Implementation evidence | Verification / SHA / run | Remaining issue |
|---|---|---|---|---|---|---|---|---|
| T01 | Maintain original unit/benchmark coverage and production acceptance gate | P0 | Original assertions retained and 305 unit tests + four benchmarks pass | V | V | Unit job and gate logs | E0/E1 | New sharded run must repeat |
| T02 | Verify original browser tests across layout, fallback, device, online, account | P0 | All existing production suites pass without weakened assertions | V | V | All five original matrix jobs passed twice | E0/E1 | Sharded candidate pending |
| T03 | Audit obsolete selectors, assumptions and superseded behavior | P1 | Each test mapped to current behavior; stale assertions corrected only with evidence | U | U | Current suites pass | E1 | Complete audit still required |
| T04 | Replace fragile sleeps and timing assumptions with readiness conditions | P1 | Audit timing dependencies; eliminate unjustified sleeps and verify replacements | U | U | Bounded readiness in workflow; voice fixture uses bounded polling | E1 | Full test timing audit outstanding |
| T05 | Use deterministic fixtures, isolate external services and retain real integration coverage | P1 | Mock-only tests distinguished from real integration; fixture and external dependency audit | U | U | Voice routes simulate OAuth/Supabase; synthetic audio | E1 | Real external integrations and other fixtures not fully qualified |
| T06 | Confirm sharded test coverage and failure propagation | P0 | Every global case index appears once; missing/failed shard blocks publication; default full run intact | U | P | Static partitions checked; original assertion body unchanged | NEW | Runtime gate proof and case logs pending |
| T07 | Repeated reliability and coverage evaluation | P1 | Repeated qualifying runs and meaningful coverage gaps documented | U | U | Two passing revisions; PCM 20 pulses each | E0/E1 | Not yet sufficient final qualification |

### Infrastructure Resilience and Recovery (10%)

| ID | Requirement | Priority | Acceptance criteria | Prior | Current | Implementation evidence | Verification / SHA / run | Remaining issue |
|---|---|---|---|---|---|---|---|---|
| R01 | Bound all jobs and browser processes; cleanup test servers | P0 | Explicit job/test timeouts, readiness and cleanup verified in CI | U | V | Production + experimental server cleanup and bounded jobs | E1 | Successful-path qualification; failure injection separate |
| R02 | Bound artifact propagation and API availability checks | P0 | Timeout and finite attempts; available digest required before publish | U | V | Artifact API validation passed before deployment | E1 | Failure-path testing separate |
| R03 | Retry transient HTTP/DNS/rate/service failures with backoff, jitter and diagnostics | P1 | Classified transient retries on relevant network steps, fail-fast for permanent errors; injected failure checks | U | U | Live verifier bounded retry/backoff/jitter; head and artifact checks finite | E1 | npm, API 429, DNS and explicit fault injection pending |
| R04 | Handle package download and registry outages | P1 | Bounded package install retry policy, diagnostics and lock integrity | U | U | Existing npm install under job timeout | E1 | No lockfile or explicit recovery |
| R05 | Handle runner, emulator and cache corruption where applicable | P1 | Runner recovery and cache validation demonstrated; no native emulator if absent | U | U | Hosted runners and no native emulator | E1 | Runner/cache recovery unverified; emulator portion non-applicable |
| R06 | Avoid retrying deterministic failures and publishing incomplete artifacts | P0 | Mandatory test failures fail closed; no blanket retry or continue-on-error | V | V | Aggregate gate requires success; deployment needs gate | E0/E1 | Negative-path simulation still separate |
| R07 | Test recovery paths for transient deployment and verification failure | P1 | Fault injection proves predictable timeout, retry and diagnostics | U | U | Successful live check; no intentional production fault | E1 | Add isolated failure tests |

### Dependency and Toolchain Stability (5%)

| ID | Requirement | Priority | Acceptance criteria | Prior | Current | Implementation evidence | Verification / SHA / run | Remaining issue |
|---|---|---|---|---|---|---|---|---|
| D01 | Pin direct GitHub Actions to verified immutable versions | P0 | All five direct action refs use exact verified SHA; successful execution | U | V | Action log SHA matches workflow pins | E1 | None |
| D02 | Pin compatible Node runtime | P1 | Exact version used successfully in every applicable job | U | V | Node 22.23.5 recorded in logs | E1 | Chrome/runner image pinning separate |
| D03 | Pin dependency graph and enforce reproducible lockfile installs | P1 | Committed CI-only lockfile and clean npm ci with integrity checks | U | U | Playwright direct version 1.56.1 | E1 | Transitives unpinned by repository |
| D04 | Audit deprecated components, SDK/runner/browser and local/CI compatibility | P1 | Document versions and resolve safe compatibility/deprecation issues | U | U | Node 24 Pages actions pinned; upstream punycode warning observed | E1 | Chrome runner drift and dependency/toolchain audit open |
| D05 | Audit vulnerabilities and unnecessary dependencies without forced upgrades | P0 | Verified audit findings; safe remediation or explicit blocker, no suppression | U | U | No forced updates | E1 | Audit and vulnerability evidence absent |

### Queue and Concurrency Management (5%)

| ID | Requirement | Priority | Acceptance criteria | Prior | Current | Implementation evidence | Verification / SHA / run | Remaining issue |
|---|---|---|---|---|---|---|---|---|
| Q01 | Serialize active production publication without auto-cancellation | P0 | Configuration prevents cancelling active workflow; normal deployment passes | U | V | cancel-in-progress false; successful production workflow | E1 | Adversarial concurrency test separate |
| Q02 | Prevent stale or non-main publication and incorrect revision | P0 | Prepublication current-main check rejects wrong SHA; valid SHA succeeds | U | U | Guard in workflow; valid SHA deployment passed | E1 | Negative case not yet tested |
| Q03 | Minimize redundant development runs and cancellation churn | P1 | Coalesce superseded work safely; measure queue impact; avoid unnecessary commits | U | U | Serialized workflows; atomic candidate commit | NEW | Potential queue penalty; smarter scheduling pending |
| Q04 | Verify overlapping and manually rerun publication scenarios | P0 | Controlled concurrency test demonstrates old deployment cannot overwrite newer | U | U | Single production group and current-head check | E1 | No overlapping test yet |
| Q05 | Avoid release metadata races and competing platform jobs | P1 | Scope existing release path; release collision tests if applicable | U | U | Single Pages pipeline; no binary release metadata | E1 | Concurrency regression proof pending |

### Artifact and Release Management (5%)

| ID | Requirement | Priority | Acceptance criteria | Prior | Current | Implementation evidence | Verification / SHA / run | Remaining issue |
|---|---|---|---|---|---|---|---|---|
| M01 | Generate complete, named artifact from qualified source once | P0 | Expected public files packaged and artifact associated with exact SHA | V | V | github-pages artifact and run head SHA; successful deployment | E0/E1 | None for current web package |
| M02 | Require unexpired unique artifact with digest before deployment | P0 | API returns exactly one valid artifact with digest; deployment succeeds | U | V | Artifact 15792487711 SHA-256 and visibility check | E1 | Negative path separate |
| M03 | Verify artifact contents and reproducibility independent of deployment | P1 | Download and independently hash/compare archive entries; repeated packaging study | U | U | Artifact metadata digest and published byte verification | E1 | Archive download/hash not independently performed |
| M04 | Preserve distribution, retention and rollback artifact availability | P0 | Verified retention/recovery sufficient for last-known-good revision | U | U | Pages artifact retention one day | E1 | Durable rollback artifact plan pending |
| M05 | Binary download/update/release metadata and signing | P1 | Existing native release mechanism verified or conclusively absent | N | N | No GitHub releases or native distribution files; PWA update tracked under L05 | E1 | No native download/update mechanism in current tree |

### Live Deployment and Cache Verification (5%)

| ID | Requirement | Priority | Acceptance criteria | Prior | Current | Implementation evidence | Verification / SHA / run | Remaining issue |
|---|---|---|---|---|---|---|---|---|
| L01 | Correct Pages source, output, routing, domain, assets and publication permission | P0 | Existing URL serves qualified web/ files, deploy logs confirm correct source | U | V | 31 published files and 56 URLs byte-equal; Pages deployment success | E1 | Admin configuration audit A04 separate |
| L02 | Verify revision, canonical index and all public assets by exact bytes | P0 | Full source file verification and versioned URLs pass with SHA evidence | U | V | Full verifier completed; deployment revision matched | E1 | Independent external check separate |
| L03 | Independently load published application and verify real functionality | P0 | External browser smoke checks at live URL, not just deployment status | U | U | CI live HTTP comparisons and mocked browser tests | E1 | No external live browser session performed |
| L04 | Validate cache invalidation and avoid stale cached versions | P0 | Browser-level update test with prior cache populated, fresh assets and active state retained | U | U | Canonical/versioned URL checks and existing SW inspected | E1 | Service-worker/browser cache transition not tested |
| L05 | Preserve offline behavior, local settings and production user data | P0 | Offline/online update test preserves state and no data reset; production data verification non-destructive | U | U | No source/data changes | E1 | Offline and real-data preservation verification incomplete |

### Security and Permission Integrity (5%)

| ID | Requirement | Priority | Acceptance criteria | Prior | Current | Implementation evidence | Verification / SHA / run | Remaining issue |
|---|---|---|---|---|---|---|---|---|
| SEC01 | Use scoped workflow permissions and no persisted checkout credentials | P0 | Inspect permissions and checkout setup; qualified run confirms operation | U | V | contents read by default; deploy only elevated Pages/OIDC/actions read; checkout persist-credentials false | E1 | Repository-level controls separate |
| SEC02 | No exposed secrets, excessive access, or sensitive artifacts | P0 | Audit complete changed diff and artifact contents for secrets and privileges | U | U | No secret values added; existing Pages output | E1 | Comprehensive secret/artifact audit pending |
| SEC03 | Preserve scanning, branch protections, environment safeguards and signing | P0 | Inspect actual repository settings, verify not weakened; report inaccessible controls | U | B | Rulesets API empty; no protections changed by this work | E1 | Branch protection and environment admin visibility unavailable |
| SEC04 | Dependency vulnerability and security configuration verification | P0 | Execute relevant security scanning and document remediation/blockers | U | U | Unit security-related tests pass | E1 | Full scanning not performed |
| SEC05 | No new paid services, billing commitments or production writes | P0 | Review infrastructure diff; no new paid provider or DB changes | V | V | Only workflow changed; existing GitHub-hosted jobs, no paid integration | E0/E1 | Runner consumption must still be measured; account billing not accessible |

### Application Preservation Verification (5%)

| ID | Requirement | Priority | Acceptance criteria | Prior | Current | Implementation evidence | Verification / SHA / run | Remaining issue |
|---|---|---|---|---|---|---|---|---|
| AP01 | Compare entire infrastructure round diff against prior revision | P0 | Only workflow, test infrastructure and CI docs differ; no web source/assets changed | V | V | Previous commit diff only pages.yml; new candidate checked before publication | E1/NEW | Post-commit compare required for current candidate |
| AP02 | Preserve interface, behavior, performance, security, account and API architecture | P0 | No application changes; relevant original regression checks all pass | V | V | Web tree unchanged between E0/E1; full original production gate success | E1 | Candidate verification pending |
| AP03 | Preserve database, settings, data and URLs | P0 | No migration or destructive operations; actual data/state preservation verified where feasible | U | U | No production data operations or URL changes | E1 | Real-state independent verification pending |
| AP04 | Precommit verification including syntax, dependency, security, artifact and compatibility | P0 | Execute maximum local checks and inspect full diff; CI supplements unavailable local execution | U | U | Static range and exact assertion-body preservation checked in connector; no local clone | NEW | Local syntax/build execution unavailable; CI pending |
| AP05 | Verify final comprehensive preservation against original baseline | P0 | Full cumulative diff, repeated functional and appearance verification; rollback untouched | U | U | Current round excludes web and existing checkpoints | NEW | Final cumulative qualification pending |

### Rollback and Regression Prevention (5%)

| ID | Requirement | Priority | Acceptance criteria | Prior | Current | Implementation evidence | Verification / SHA / run | Remaining issue |
|---|---|---|---|---|---|---|---|---|
| RR01 | Identify and retain last-known-good revision | P0 | Known qualified revision recorded with evidence; no rollback ref overwritten | U | V | E1 known-good SHA, run, and artifact identified; no ref deletion | E1 | Durable artifact and rehearsal separate |
| RR02 | Maintain verified rollback artifacts and recovery procedures | P0 | Reproducible known-good restore and retention procedure, non-destructive rehearsal | U | U | Existing artifact expires after one day | E1 | Durable recovery procedure and exercise pending |
| RR03 | Prevent failed tests from replacing working production | P0 | Mandatory gate before publication; failed checks cannot publish | V | V | Existing aggregate gate; historical skipped deploy for failed qualification | E0/E1 | Fault injection of new safeguards separate |
| RR04 | Add regression tests for workflow, cache, permissions and artifact integrity | P1 | Automated negative-path checks and environment diagnostics pass | U | U | New live integrity checks and static shard ranges | NEW | Dedicated infrastructure regression suite pending |
| RR05 | Repeated final qualification and release integrity audit | P0 | All applicable tasks verified; repeated qualification, recovery and final report | U | U | Two successful revisions only | E0/E1 | Remaining tasks and external verification outstanding |

## Performance qualification

Comparable static web payload (same web tree), Ubuntu 24.04, Node 22.23.5, Chrome 158.0.8127.88 observed for online job. E0 and E1 are single observed samples, not controlled cold/warm repetitions. Runner-log start to last cleanup is approximate execution, not billable minutes. Commit timestamp to live verification includes dispatch delay. 

| Metric | E0 | E1 |
|---|---:|---:|
| Commit to workflow creation | 189 s | 3 s |
| Workflow creation to first runner log | 70.3 s | 3.7 s |
| First runner to aggregate completion | 342.1 s | 302.0 s |
| Unit job | 21.6 s | 22.4 s |
| Online job | 288.5 s | 268.4 s |
| Device job | 279.8 s | 295.1 s |
| Fallback job | 95.5 s | 89.3 s |
| Layout job | 91.5 s | 84.5 s |
| Account job | 89.3 s | 105.2 s |
| PCM diagnostic | 18.0 s | 29.5 s |
| Packaging and upload (action start to artifact finalized) | 1.26 s | 1.24 s |
| Pages creation to reported success | 4.89 s | 4.74 s |
| Deploy job total | 15.74 s | 15.00 s |
| First runner to live byte verification | 364.8 s | 324.2 s |
| Commit to live verification | 624.1 s | 330.9 s |
| Approximate runner consumption (sum of nine job log spans) | 900.2 s | 909.7 s |
| Controlled cold cache / warm cache | Not measured | Not measured |

Observed execution-to-live improvement about 11.1%; commit-to-live 47.0% lower, largely confounded by dispatch/queue delay; runner consumption slightly increased. No causal speed claim; shard candidate needs equivalent repeated tests and runner consumption comparison. Static app has no separate compilation phase; distinguish browser dependency install (2–4 s observed) from controlled cache qualification.

## Current round changes / verification boundary

- .github/workflows/pages.yml: two device shards and two online shards; fallback/layout/account retained; mandatory matrix aggregate preserved; no workflow cancellation during active publication.
- tests/online-voice.mjs: validated optional global case range, original default 3/20/40 cases and every existing assertion unchanged. Original index parity and country selection preserved. Independent fresh browser per shard replaces one longer browser lifetime; sequential default remains available; repeated qualification required to assess any loss of long-lived browser stress coverage.
- docs/CICD_COMPLETION.md: persistent register, historical evidence, baseline and candidate status.
- No web files, database, deployment domain, production settings, checkpoint or dependency changes. No new paid services; additional hosted-runner job overhead must be measured. Local repository execution unavailable; static inspection only before commit, CI pending. Next: verify all 7 browser shards, unit, PCM, aggregate and deployment (11 jobs), update evidence, then lockfile and cache / critical-path runner tradeoff. Keep failure and blocked items open until verified.

**INCOMPLETE — 37.89%**
