# Iris CI/CD persistent completion register

Round 23 / Final execution convergence — continuing the formal scoring baseline; original Universal GitHub CI/CD Master Directive §§1–17 plus Continuous Development & Completion Directive. Infrastructure-only scope. All acceptance criteria remain open until evidenced. Do not delete tasks or lower criteria to raise progress. Split newly discovered requirements into additional IDs and recalculate prior and current on the same denominator.

## Evidence and scoring

- V = verified; U = unverified/open (including implemented but not fully verified); P = candidate pending runtime verification; B = specific external blocker; N = justified non-applicable, excluded from denominator. Only V earns credit. Within each weighted category applicable tasks are equally weighted; category percentage = V/applicable × 100; overall = sum(weight × V/applicable). No rounding before total. Prior column is the previous round's Current status on exactly the same denominator. Round 2 reconstructed E0 at 21.79%, then reached 37.89%; historical evidence retained.
- E0: [commit a93a6a9](https://github.com/marcusdhaynes/Iris/commit/a93a6a944795c03d4f64f4699e7db1e863864475), [run 47237938416](https://github.com/marcusdhaynes/Iris/actions/runs/47237938416), 305 unit tests, all nine jobs pass, existing partial live verification; artifact 15789731533.
- E1: [commit d244055](https://github.com/marcusdhaynes/Iris/commit/d244055030ce991cd8976dcf7117b366a3b9a246), [run 47245260789](https://github.com/marcusdhaynes/Iris/actions/runs/47245260789), 305/305 unit tests, all nine jobs pass; [deploy logs](https://github.com/marcusdhaynes/Iris/actions/runs/47245260789/job/144749284243) show 31 files / 56 URLs verified and deployment SHA; [artifact 15792487711](https://github.com/marcusdhaynes/Iris/actions/runs/47245260789/artifacts/15792487711), digest sha256:7a21a14f3a9df616f442e0d4a54fb8c0be8b4612b108a9b43a8837a4ed13232a (metadata; not independently downloaded). Last known good E1; one-day artifact retention; preserve commit and existing rollback points. Historical failure runs 47133182114 and 47115302690: PCM missing pulse assertion. Run 47237079996 cancelled during serial test. 12 recent run records inspected; older logs incomplete.
- E2: [commit c00b1ae7](https://github.com/marcusdhaynes/Iris/commit/c00b1ae78d6ac30276c9e4667afc1ab252379c4f), [run 47247261338](https://github.com/marcusdhaynes/Iris/actions/runs/47247261338) — all 11 jobs passed; 305 unit tests, 40 online and 20 device cases (indices each exactly once), six fallback cases, 20 PCM matched pulses; [deploy log](https://github.com/marcusdhaynes/Iris/actions/runs/47247261338/job/144754933338) confirms 31 files / 56 URLs, correct deployment SHA; artifact 15794333516 digest sha256:a0c1d205dc40c0eb3d8dbc08fe1abf0da250e618e5e69ff15d7dc60df266702b (metadata only). Last known good E2; one-day artifact retention. Shard jobs 144753585176, 144753585233, 144753585272, 144753585397.
- E3: [commit 8e01c70](https://github.com/marcusdhaynes/Iris/commit/8e01c70de227b2ceb0edbb9f92f3d69c93aa7916), [run 47249078661](https://github.com/marcusdhaynes/Iris/actions/runs/47249078661) — 11/11 jobs, 305/305 unit tests, eight locked npm ci jobs, npm audit found 0 vulnerabilities ([unit log](https://github.com/marcusdhaynes/Iris/actions/runs/47249078661/job/144759817970)), 25 qualification combinations ([gate log](https://github.com/marcusdhaynes/Iris/actions/runs/47249078661/job/144761300585)), PCM 20 matched, 31 files and 56 URLs ([deploy log](https://github.com/marcusdhaynes/Iris/actions/runs/47249078661/job/144761348093)). Artifact 15798715659, SHA-256 metadata 7fba6e6fff73f34a5ffbb2522cbd0fbfe39360db3a249cdbb426cda49bf10899. Last known good E3. All eight cache lookups missed; one save succeeded and seven save reservations lost, no job failure. No warm-cache evidence yet.
- E4: [commit 065ba86](https://github.com/marcusdhaynes/Iris/commit/065ba86e5ee0411d6d55af27f248be8de72f5825), [run 47250322739](https://github.com/marcusdhaynes/Iris/actions/runs/47250322739) — 11/11 jobs, 305/305 unit tests, 8/8 artifact verifier tests, 8/8 warm cache hits and clean installs, 25 gate combinations, zero CI dependency vulnerabilities and 20 PCM pulses. [Unit log](https://github.com/marcusdhaynes/Iris/actions/runs/47250322739/job/144764096095) verifies deterministic full current-tree archives; [deploy log](https://github.com/marcusdhaynes/Iris/actions/runs/47250322739/job/144765453090) confirms actual downloaded artifact 15800480877, 31 archive files, matching recovery/content manifest sha256:5c02906511fb86d97ab3e1f656e2346fb29ab4fc5d879c028dc747b65ddd0df4, downloaded tar SHA-256 788101fa9061d5c74c4a87897d9358ca9685409945d6c42000ab6346dfd6a491, and 31 live files / 56 URLs. Latest known good E4.
- E5: [commit a3cf490](https://github.com/marcusdhaynes/Iris/commit/a3cf490639fe96a2428e9525b26aa01f975a223f), [run 47251371480](https://github.com/marcusdhaynes/Iris/actions/runs/47251371480): 11/11 jobs, 305 unit tests, zero npm audit vulnerabilities, 8/8 cache hits, 20 PCM matched pulses, 8 archive and 14 publication guard tests; [unit logs](https://github.com/marcusdhaynes/Iris/actions/runs/47251371480/job/144767652114) verify exact historical E4 recovery, 31 files; [deploy logs](https://github.com/marcusdhaynes/Iris/actions/runs/47251371480/job/144770320702) show actual archive verified, current main accepted, 31 published files and 56 URLs. Artifact 15803286010. Latest known good E5.
- E6: [commit 2cdc8e4](https://github.com/marcusdhaynes/Iris/commit/2cdc8e4060a7fe5e56385fc55e8ad31b3d23f0fb), [run 47253332573](https://github.com/marcusdhaynes/Iris/actions/runs/47253332573): unit and six of seven browser suites plus PCM succeeded (8 jobs); layout failed on new PWA test at line 84, TypeError reading undefined cached index; aggregate failed; deploy and independent live-browser skipped. Unit 305/305, 8 archive and 14 guard tests, exact E4 recovery, zero npm vulnerabilities; all 8 warm cache hits; PCM matched 20. Original layout/browser tests passed. Last verified live remains E5. No successful publication claimed.
- E7: [commit 4f5ad3b](https://github.com/marcusdhaynes/Iris/commit/4f5ad3bbd1c1db5928c7b137a282d1c6f2692ec0), [run 47254276271](https://github.com/marcusdhaynes/Iris/actions/runs/47254276271): 8 successful jobs, layout and aggregate failed, deploy/live skipped; [layout log](https://github.com/marcusdhaynes/Iris/actions/runs/47254276271/job/144777502204) exact cached index assertion actual null; 305/305 unit tests, 8 archive, 14 guard, 20 PCM pulses, zero npm vulnerabilities, eight warm cache hits. Last verified production E5. No publication duration.
- E8: [commit 7e55788](https://github.com/marcusdhaynes/Iris/commit/7e55788a3cdf4efaf4daf0c19d4c9947f35fce10), [run 47256622467](https://github.com/marcusdhaynes/Iris/actions/runs/47256622467): 313/313 unit tests (8 readiness regressions), zero CI dependency vulnerabilities, 8 archive/14 guard tests, 8 warm hits, PCM matched 20; both online voice shards and other original suites pass. [Layout](https://github.com/marcusdhaynes/Iris/actions/runs/47256622467/job/144785393978) fails actual PWA readiness after 30s, old worker active and new cache empty. Gate rejects; deploy/live skipped. Source duplicate 40/39 and documented Chromium batch rejection; APP-PWA-001, no app changes. Last verified production E5.
- E9: [commit f8eb13b](https://github.com/marcusdhaynes/Iris/commit/f8eb13bf611c74131844e1ca723668e69c58d731), [run 47258548905](https://github.com/marcusdhaynes/Iris/actions/runs/47258548905): 313 unit tests, zero CI vulnerabilities, eight warm hits, PCM matched 20, actual hosted registry tests passed 2/2. [Layout](https://github.com/marcusdhaynes/Iris/actions/runs/47258548905/job/144791958552): exact 40-request Cache.addAll failed duplicate InvalidStateError; 39 unique control succeeded; unchanged worker cache empty; aggregate rejects, deploy/live skipped. Last verified production E5.
- E10: [commit d6720e8](https://github.com/marcusdhaynes/Iris/commit/d6720e8ea3365226576b7a70094d9edfc067a6f6), [run 47259596582](https://github.com/marcusdhaynes/Iris/actions/runs/47259596582): [unit](https://github.com/marcusdhaynes/Iris/actions/runs/47259596582/job/144795484453) nine live-verifier self-tests, 313/313 Node tests, both registry outage cases, zero npm vulnerabilities; eight warm hits, PCM 20 pulses. [Layout](https://github.com/marcusdhaynes/Iris/actions/runs/47259596582/job/144795484728) repeated exact duplicate-batch rejection and 39-entry control success; PWA failed; aggregate rejected, deploy/live skipped. E5 last verified publication.
- E11: [commit 0e5b560](https://github.com/marcusdhaynes/Iris/commit/0e5b560544a3d3c50a783cf6d8835e73a6f7bc38), [run 47260636819](https://github.com/marcusdhaynes/Iris/actions/runs/47260636819): [unit](https://github.com/marcusdhaynes/Iris/actions/runs/47260636819/job/144798929918) actual cache cold/warm/corruption recovery, 313/313 Node tests, 9 verifier tests, 2 registry scenarios, zero npm vulnerabilities; PCM matched 20; eight warm hits. [Layout](https://github.com/marcusdhaynes/Iris/actions/runs/47260636819/job/144798929945) repeated duplicate PWA rejection; original suites passed, aggregate rejected, deploy/live skipped. E5 last verified production.
- E12: [commit 9a6d922](https://github.com/marcusdhaynes/Iris/commit/9a6d9229787e1dbf3feb374259935b5f2689fee9), [run 47261532880](https://github.com/marcusdhaynes/Iris/actions/runs/47261532880): [unit](https://github.com/marcusdhaynes/Iris/actions/runs/47261532880/job/144801891911) 17 metadata, 8 archive, 9 live-verifier and 14 head guard tests; 313/313 Node, registry/cache regressions, zero vulnerabilities, 8 warm hits, PCM 20. [Layout](https://github.com/marcusdhaynes/Iris/actions/runs/47261532880/job/144801892245) repeat duplicate rejection, aggregate rejected, deploy/live skipped. E5 last verified production.
- E13: [commit 67554c0](https://github.com/marcusdhaynes/Iris/commit/67554c0b47f1e91b05898add3614b6fb769b7aad), [run 47268212710](https://github.com/marcusdhaynes/Iris/actions/runs/47268212710): [unit](https://github.com/marcusdhaynes/Iris/actions/runs/47268212710/job/144824055740) 10 downloader, 17 metadata, 8 archive, 9 live and 14 head guard tests, 313 Node tests, cache/registry recovery, zero audit vulnerabilities; 8 warm hits, PCM 20. [Layout](https://github.com/marcusdhaynes/Iris/actions/runs/47268212710/job/144824056229) repeated actual duplicate rejection, aggregate rejected; deploy/live skipped. E5 last verified production.
- E14: [commit e29a595](https://github.com/marcusdhaynes/Iris/commit/e29a595cc5acb6264513198bbce4c6f056287293), [production run 47270029189](https://github.com/marcusdhaynes/Iris/actions/runs/47270029189): 313/313 Node tests, prior Python regressions, cache/registry recovery, zero npm vulnerabilities, PCM 20, eight warm hits, original browser suites pass; PWA duplicate defect repeats, aggregate rejects, deploy/live skipped. [Rehearsal A](https://github.com/marcusdhaynes/Iris/actions/runs/47270055273/job/144830177662) actual metadata and archive, 31 files/56 live URLs, guard pass; [B first attempt](https://github.com/marcusdhaynes/Iris/actions/runs/47270061351/job/144830480576) intentional exit 75 after A finished; [B retry](https://github.com/marcusdhaynes/Iris/actions/runs/47270061351/job/144831194476) fresh workspace and exact 31-file archive verified. No deployment. E5 remains last verified production.
- E15: [commit f414c95](https://github.com/marcusdhaynes/Iris/commit/f414c9556ed13919ddbe6cffef10f5686bb24d66), [run 47270987816](https://github.com/marcusdhaynes/Iris/actions/runs/47270987816): [unit](https://github.com/marcusdhaynes/Iris/actions/runs/47270987816/job/144833247631) six timing self-tests, 313 Node, 8 archive, 9 live, 17 metadata, 10 download, 14 guard, zero vulnerabilities; PCM 20, 8 warm hits. [Layout](https://github.com/marcusdhaynes/Iris/actions/runs/47270987816/job/144833247821) repeat duplicate rejection; aggregate rejected and deploy/live skipped. Previous round had actually committed and verified R05 controlled recovery.
- E16: [commit ef362cd](https://github.com/marcusdhaynes/Iris/commit/ef362cd440659d9073d03427874b848379c4632f); E16 [production #89](https://github.com/marcusdhaynes/Iris/actions/runs/47272494139) original browser suites, 313 Node tests, all mandatory helper tests, zero CI dependency vulnerabilities, 8 warm hits, PCM 20; PWA duplicate reproduced and production blocked. [Sustained #1](https://github.com/marcusdhaynes/Iris/actions/runs/47272531242) all three jobs passed: [40 online](https://github.com/marcusdhaynes/Iris/actions/runs/47272531242/job/144838336485), [20 device](https://github.com/marcusdhaynes/Iris/actions/runs/47272531242/job/144838336145), [3 PCM trials, 60 matched pulses](https://github.com/marcusdhaynes/Iris/actions/runs/47272531242/job/144838336556). Same candidate, Chrome 158.0.8127.88, exact lock, warm caches. Online unsharded 281.804s vs max sharded 156.814s (44.35% less), combined sharded 294.410s (4.47% more runner time); device unsharded 281.094s vs max sharded 166.241s (40.86% less), combined sharded 324.203s (15.34% more runner time). Concurrent hosted observations, not controlled repeated benchmark.
- E17: [commit 09744f6](https://github.com/marcusdhaynes/Iris/commit/09744f6c5391a7f8dcc106f24b3b8edf78b410c9); E17 [workflow #90](https://github.com/marcusdhaynes/Iris/actions/runs/47284334771): all five routed suites passed without shared HTTP server, layout/account/PCM required endpoint readiness passed, [unit fixture regression](https://github.com/marcusdhaynes/Iris/actions/runs/47284334771/job/144877275795) passed seven no-server and three real HTTP cases plus unknown rejection; 313 Node, all prior helper tests, eight warm hits, zero audit vulnerabilities, PCM 20. PWA duplicate repeated, aggregate rejects, deploy/live skipped. E16 previous logs show every routed suite hit initial curl failure then mandatory one-second sleep; E17 removed five such waits (~5 runner-seconds of configured wait, not isolated net elapsed savings). Independent checkout/install per runner remains necessary to isolate cases; transferring ~small npm dependencies adds extra packaging and runner overhead without demonstrated benefit (warm install 0.864–1.713s). No broader S05 credit until tradeoff fully qualified.
- E18: [commit 26069d3](https://github.com/marcusdhaynes/Iris/commit/26069d396ed727987de8f6e9c4af340d77099b70); E18 [workflow #91](https://github.com/marcusdhaynes/Iris/actions/runs/47285241698): [unit](https://github.com/marcusdhaynes/Iris/actions/runs/47285241698/job/144880223817) seven classifier tests, 313 Node, prior regressions, zero npm vulnerabilities, eight warm hits, PCM 20; original browser suites passed. APP-PWA-001 reproduced; aggregate failed and deployment/live skipped. Advanced ci/stress to E18, [full-path run 47286166773](https://github.com/marcusdhaynes/Iris/actions/runs/47286166773) plan job 144883245073 fetched exact before SHA and logged full; three sustained jobs scheduled, PCM passed, online/device in progress at inspection. Branch-only child ba9b4ea18f125a73fe9be2813eae2efd95076f42 modifies only existing docs/CICD_STRESS.md; [docs-only probe 47286274092](https://github.com/marcusdhaynes/Iris/actions/runs/47286274092) pending behind full run. No main revision changed by experiment; no production credentials or deploy actions.
- E19: [commit 202e42a](https://github.com/marcusdhaynes/Iris/commit/202e42a1cdb75f12dddae4338187af7155793de4); E19 [production #92](https://github.com/marcusdhaynes/Iris/actions/runs/47286698148): exact Node22.23.5/npm10.9.9 preflight passed in all nine executed Node jobs; six toolchain and seven classifier tests, 313 Node tests, zero npm audit vulnerabilities, eight warm hits, PCM20. Original browser suites pass; APP-PWA-001 again rejects production. [Full optional stress #2](https://github.com/marcusdhaynes/Iris/actions/runs/47286166773) plan full 1.585s; online 271.342s, device 271.121s, PCM 31.782s (40/20 cases, three 20-pulse trials all passed); sum 575.830s. [Documentation-only #3](https://github.com/marcusdhaynes/Iris/actions/runs/47286274092) [plan job](https://github.com/marcusdhaynes/Iris/actions/runs/47286274092/job/144885316852) docs-only, matrix skipped; 8.137s consumption, reduction 567.693s (98.59%) versus full, separate from main. Docs-only run created 07:04:28, started 07:08:27.972, full last job ended 07:08:20.531, confirming serialized scheduling without cancellation. Different workload by design, not faster full execution. S06 verified for sole static-web platform optional scheduling; no main gate skipped. D04 verified exact runtime enforcement, immutable action runtime audit and documented upstream warning; no safe upgrade demonstrated needed for DEP0040; live job still skipped and upstream warning remains documented. Q03 remains pending coalescing test.
- E20: [commit 6aa5edf](https://github.com/marcusdhaynes/Iris/commit/6aa5edf4081acead1e7cf000f957ca89f9d5d29e); E20 [production #93](https://github.com/marcusdhaynes/Iris/actions/runs/47292757133): 313 Node, five scanner, six toolchain, seven classifier, previous archive/metadata/download/live/head tests pass; zero npm audit vulnerabilities, eight warm hits, all original browser suites and PCM20 pass. [Layout](https://github.com/marcusdhaynes/Iris/actions/runs/47292757133/job/144904866904) actual 40-request duplicate InvalidStateError and 39-request control repeated, gate fails and deploy/live skipped. [History audit](https://github.com/marcusdhaynes/Iris/actions/runs/47292764853/job/144904891450) actual 556 unique fetched reachable blobs, 7,776,132 bytes, zero credential signatures, 5/5 self-tests. Coalescing: [active A](https://github.com/marcusdhaynes/Iris/actions/runs/47295246582/job/144913078022) submitted 08:10:33, runner 08:10:38.456–08:11:09.471; [superseded B](https://github.com/marcusdhaynes/Iris/actions/runs/47295251731) submitted 08:10:35, cancelled 08:10:39, zero allocated jobs; [latest A](https://github.com/marcusdhaynes/Iris/actions/runs/47295257289/job/144913381226) submitted 08:10:38, runner 08:11:15.683–08:11:54.112. Both A jobs succeeded including actual stale/non-main rejection, archive 31 exact files, inner tar SHA-256 174522077a1f8de9cfbccc26e869857589222d93061270bae99be3042fab4a6a, and public 56 URL checks for E5. No production write. Isolated group matches production serialization policy but is not a production collision test.
- E21: [commit f1f6956](https://github.com/marcusdhaynes/Iris/commit/f1f6956b5c440caeae64f7d191c30a9253c67b4e); E21 [mandatory #94](https://github.com/marcusdhaynes/Iris/actions/runs/47297536305) all original browser tests and PCM 20 passed; [unit](https://github.com/marcusdhaynes/Iris/actions/runs/47297536305/job/144920675871) 316/316 Node, previous Python tests, registry/cache recovery, zero npm audit vulnerabilities, archive compression proxy verified 368640 byte tar, levels 0/1/6/9: 368693/120811/101108/100728 bytes and medians 0.298/3.078/8.090/10.299ms, all decompression byte-equal. [Fallback](https://github.com/marcusdhaynes/Iris/actions/runs/47297536305/job/144920676290) both 3/3 pass. [Layout](https://github.com/marcusdhaynes/Iris/actions/runs/47297536305/job/144920676455) prior duplicate exact 40 rejected/39 unique passes; actual update redundant 2.546s after diagnostic instead of full 30s wait; original layout passes, aggregate fails, deploy/live skipped. [Independent live UI](https://github.com/marcusdhaynes/Iris/actions/runs/47297545679/job/144920707768) actual public exact HTML, navigation, account overlay, no page errors passed; not worker or new publication qualification.
- E22: [commit 9276b4b](https://github.com/marcusdhaynes/Iris/commit/9276b4b8e8699856e8b5fbd8db6fdd0debb775b5); E22 [main #95](https://github.com/marcusdhaynes/Iris/actions/runs/47300566326): 321/321 Node tests, prior Python and cache/registry fault tests, zero audit vulnerabilities, original browser suites and PCM20 pass. [PCM](https://github.com/marcusdhaynes/Iris/actions/runs/47300566326/job/144930771733) actual observation change preserves all 20 pulse matches; [unit](https://github.com/marcusdhaynes/Iris/actions/runs/47300566326/job/144930772049) 321/321. [Layout](https://github.com/marcusdhaynes/Iris/actions/runs/47300566326/job/144930772079) 40 exact duplicate requests rejected; 39 unique control succeeds; actual worker redundant; original layout passed, aggregate failed and deploy/live skipped. [History/performance](https://github.com/marcusdhaynes/Iris/actions/runs/47300578782/job/144930810808) exact historical 2fb31a/2a32cf2 blobs injected underrun confirms coupled capture shutdown and receive cooldown ignoring capacity respectively; unchanged current 1e5323f keeps capture and capacity-aware receive, then recovers; classify historical 20-pulse assertion failures as application mechanism, not CI instability (first historic triggering event not claimed). Observation helper 5/5. Paired exact locked npm ci on same runner (cold/warm): 1.179/0.553s and 0.638/0.545s; empty isolated caches; mean 0.9085/0.549s, 39.57% reduction. Verified tar 368640 bytes; actual artifact level 0 ID 15823848784 368778 bytes digest 5d913243678b872b9902aa829ee874c76d6669caa8e7772496705684127fd3d5, level 6 ID 15823863791 101583 bytes digest 326489f557e95b85a82b20d16f1f227431b03270161d16e02c6299084ade3769, level 9 ID 15823368922 101263 bytes digest ab0512dc04d37983cb778f24c668a59123312bfc526c8f733880e42a639552a0. All downloaded and byte-equal, each 31 files manifest 5c02906511fb86d97ab3e1f656e2346fb29ab4fc5d879c028dc747b65ddd0df4; download 0.733/0.715/0.661s. Default level 6 saves 72.45% vs 0; level 9 only 320 bytes smaller; retain pinned official uploader defaults. No rebuild/re-download of already verified artifacts. Sole static web target, Ubuntu hosted runner compatible with existing pipeline and all tests; no compiler/native SDK or justified paid/different runner. Actual [Firefox](https://github.com/marcusdhaynes/Iris/actions/runs/47300578782/job/144930811250) 142.0.1 passes live UI. [WebKit](https://github.com/marcusdhaynes/Iris/actions/runs/47300578782/job/144930811363) 26.0 installs/launches, exact live HTML/root passes, fails navigation assertion because actual innerText 'Connect\n' vs expected 'Connect'; application app.mjs sets exact data-module and aria-current. Whitespace is test normalization difference, not proven product defect. Existing real PWA failure remains APP-PWA-001.
- E23: E23 [candidate 98872ad](https://github.com/marcusdhaynes/Iris/commit/98872ad7b1e923aca63ade90447861b28f23f3ec), [targeted run 47310329159](https://github.com/marcusdhaynes/Iris/actions/runs/47310329159): [deployment recovery job 144963733434](https://github.com/marcusdhaynes/Iris/actions/runs/47310329159/job/144963733434) exact pinned upstream source fetch and blob verification, Node22.23.5/npm10.9.9, all six fault scenarios passed (503/status recovery with one create, permanent content reject, timeout cancel, error budget cancel, 403/500 create fail without repeated POST). [WebKit job 144963733866](https://github.com/marcusdhaynes/Iris/actions/runs/47310329159/job/144963733866) WebKit26.0 exact public HTML, navigation and account overlay passed after edge whitespace correction with stronger active identity/visibility/uniqueness assertions. Both targeted jobs success, unrelated jobs skipped intentionally. Same production action pin and no Pages/OIDC write; controlled isolated tests meet original R03/R07 without real outage. Actual new production invocation remains blocked separately. F05 closes for identified reproducible infra faults, protected app defects retained.
- E24: E24 [integrated commit 9a3b1ca](https://github.com/marcusdhaynes/Iris/commit/9a3b1ca5397efd7cac68a2a5539852f86fc218e1), [mandatory #96](https://github.com/marcusdhaynes/Iris/actions/runs/47311708181): [layout 144968467113](https://github.com/marcusdhaynes/Iris/actions/runs/47311708181/job/144968467113) PASS isolated online reload preserved exact local identity and protection preferences, then actual duplicate worker failure unchanged; [unit 144968467137](https://github.com/marcusdhaynes/Iris/actions/runs/47311708181/job/144968467137) 321/321, zero vulnerabilities; PCM 20/20; all original other browser suites passed. Aggregate rejects; deploy/live skipped. Exact main source/tree unchanged. AP03 verified feasible state preservation without production mutations, offline remains separately L05. AP04 verified max local checks, exact candidate hashes, both targeted hosted checks, integrated tests and full diff; app defect remains separately blocked. API job timings (second precision): first 09:59:53, aggregate ends 10:02:47, elapsed 174s; approx runner consumption 40+86+45+112+144+73+157+149+164+5=975s; packaging/deploy skipped. [Historical replay](https://github.com/marcusdhaynes/Iris/actions/runs/47311743894/job/144968585256) exact old source, Chrome158.0.8127.88, 20 reference and 20 PCM detections, zero Opus detections, zero paired; both PCM lanes activated, open, received792, zero drops, deactivated on final cleanup; no page errors. Original assertion failed as expected, diagnostic result NOT a passing historical benchmark. Earliest signature now reproduced and isolated to Opus comparator path, not PCM. One new discriminating experiment tests actual inbound RTP and a test-only audio sink control; no historical or current application code modified. If it does not establish cause, record remaining archival limitation, no further equivalent retries. Local comparator helper node --check passed blob 0ef34c69c225c32f41bbbfe0465cfcefd90220fe.
- NEW: continuation on existing ci/rehearsal-history; targeted historical Opus comparator control only, not integrated yet. 

## Weighted score

| Category | Weight | Prior V | Current V | Applicable | Current category % |
|---|---:|---:|---:|---:|---:|
| Comprehensive Infrastructure Audit | 5% | 4 | 4 | 5 | 80.00% |
| Root-Cause Failure Resolution | 15% | 4 | 5 | 6 | 83.33% |
| Build Speed Optimization | 15% | 6 | 8 | 8 | 100.00% |
| Independent Platform Qualification | 10% | 3 | 3 | 4 | 75.00% |
| Test Reliability and Coverage | 10% | 5 | 6 | 7 | 85.71% |
| Infrastructure Resilience and Recovery | 10% | 5 | 7 | 7 | 100.00% |
| Dependency and Toolchain Stability | 5% | 5 | 5 | 5 | 100.00% |
| Queue and Concurrency Management | 5% | 3 | 5 | 5 | 100.00% |
| Artifact and Release Management | 5% | 4 | 4 | 4 | 100.00% |
| Live Deployment and Cache Verification | 5% | 3 | 3 | 5 | 60.00% |
| Security and Permission Integrity | 5% | 4 | 4 | 5 | 80.00% |
| Application Preservation Verification | 5% | 2 | 4 | 5 | 80.00% |
| Rollback and Regression Prevention | 5% | 4 | 4 | 5 | 80.00% |

Previous verified score **73.04%**; current verified score **87.57%**; delta **+14.54 percentage points**. V 62, U 0, P 1, B 8, N 3.

## Requirements

Each row includes its priority, measurable acceptance, prior/current status, implementation, verification reference (commit and run via evidence key above), and remaining blocker. P0 critical, P1 high, P2 normal. E0/E1 passing evidence does not establish negative-path behavior or physical connectivity.

### Comprehensive Infrastructure Audit (5%)

| ID | Requirement | Priority | Acceptance criteria | Prior | Current | Implementation evidence | Verification / SHA / run | Remaining issue |
|---|---|---|---|---|---|---|---|---|
| A01 | Inventory workflows, repository tree, build and deployment configurations | P1 | Complete tracked inventory and active workflow identified | V | V | Tree and active Pages workflow inspected; static web/ has no build manifest | E0/E1 | No unknown native packaging in tree |
| A02 | Inspect successful, failed, cancelled, stalled and incomplete runs | P1 | Recent run inventory and representative job logs across states; outstanding anomalies investigated | V | V | Historical exact cancellation configurations, successor run times and progressing job logs audited; PCM/ACK historical raw and assertion evidence, recent successful/failed/cancelled/pending runs and three-run coalescing documented | E20/E21 | Underlying historical PCM transition remains F01; exact historical cancellation initiator not exposed |
| A03 | Audit job ordering, dependencies, caches, artifact paths, tool versions and execution policies | P1 | Document all dependency edges, caches, runtime versions and artifact lifecycle | V | V | Complete job DAG, timeouts, matrix commands, dependency graph, action/runtime versions, cache key/lifecycle, artifact lifecycle and permissions documented in docs/CICD_AUDIT.md; cross-checked with workflow and logs | E5/E6/E7 | Re-audit when workflow changes; D04 and administrative controls separate |
| A04 | Audit Pages configuration, release permissions, runner requirements, external integrations and protections | P0 | Read actual settings, permissions and external requirements; identify scope and restrictions | B | B | Actual branch-protection request 403; Pages/Actions settings/environment endpoints disallowed; rulesets empty | E18/E19 | Administrative visibility and external service requirements unavailable |
| A05 | Audit automated test inventory and acceptance criteria | P1 | Map each test to intended behavior and identify coverage gaps | V | V | Audited all 36 previous tests/ files, mapped 17 unit families and 17 executable/fixture files plus dependency manifests to intended behavior; new helper and tests mapped; coverage gaps documented in CICD_TEST_COVERAGE.md | E7/E8 | Real integration/other engines/stress qualification tracked separately; T03/T04 deeper behavioral audit remains |

### Root-Cause Failure Resolution (15%)

| ID | Requirement | Priority | Acceptance criteria | Prior | Current | Implementation evidence | Verification / SHA / run | Remaining issue |
|---|---|---|---|---|---|---|---|---|
| F01 | Classify confirmed historical PCM failures without hiding real defects | P0 | Identify exact failed assertion and classify as application or test/infra; do not edit application | P | P | Two historic application mechanisms proven; earliest exact replay reproduced zero paired, PCM20/20, Opus0/20 and zero PCM drops; discriminator tests actual inbound RTP and test-only sink | E22/E23/E24; 47311743894 job 144968585256/NEW | Targeted comparator control pending; if inconclusive archival limitation, no blind retries |
| F02 | Replace unbounded serial workflow with bounded parallel production suites | P0 | All original production cases execute under aggregate gate with explicit timeouts | V | V | Parallel matrix and mandatory gate | E0/E1 | None for this criterion |
| F03 | Diagnose cancelled/stalled runs and runner bottlenecks | P1 | Separate cancellation cause, actual hang, queue and slow suites using job logs | V | V | Three historical cancellations explicitly logged during progress under cancel-in-progress:true with newer runs already submitted; classified likely supersession rather than hang; repeated runner allocation and suite spans measured; actual three-run isolated coalescing verifies replacement policy | E20; 47295246582/47295251731/47295257289 | Historical cancellation actor not exposed; not a claim of proven manual/automatic initiator |
| F04 | Remove brittle fixed-version deployment acceptance | P0 | Deployment compares published content with qualified source instead of static marker | V | V | Full public-file and versioned-URL byte verification | E1 | 31 files / 56 URLs passed |
| F05 | Resolve reproducible infrastructure defects without changing application or weakening checks | P0 | All identified infrastructure defects resolved or tracked with precise cause and regression | P | V | Prior infra regressions pass hosted E22; actual E23 WebKit exact visible/identity check passed; pinned recovery six fault cases passed; APP-PWA-001 tracked separately | E22/E23; 47310329159 jobs 144963733434/144963733866 | Integrated exact verified subset, main gate still fails known application defect |
| F06 | Document actual application-code defects separately | P0 | Distinguish application defects from infra and test issues with reproduction; leave application untouched | V | V | APP-PWA-001 confirmed by direct hosted browser exact batch failure and unique positive control; separate application defect register documents reproduction and authorization boundary; historical ACK/PCM explicitly unresolved, not assumed application defects | E9 | No application repair authorized; historical classifications tracked F01/F05 |

### Build Speed Optimization (15%)

| ID | Requirement | Priority | Acceptance criteria | Prior | Current | Implementation evidence | Verification / SHA / run | Remaining issue |
|---|---|---|---|---|---|---|---|---|
| S01 | Parallelize independent unit and browser suites | P1 | Independent jobs run concurrently with same coverage and gate | V | V | Matrix and unit jobs; timestamps overlap | E0/E1 | None |
| S02 | Shard longest independent repeated voice cases | P1 | All 40 online and 20 device cases run exactly once across shards; compare elapsed and consumption | V | V | All 40 online and 20 device cases passed exactly once across four shards; original default preserved | E2 | Elapsed and runner consumption measured; long-lived stress coverage and repeated performance qualification tracked under T07/S09 |
| S03 | Use lockfile-based dependency caching and content-addressed cache keys | P1 | Verified cold and warm installs; keys reflect lock, OS and toolchain | V | V | All eight cold installs (E3) and eight exact-key warm restores/clean installs (E4) passed; lockfile hash includes toolchain metadata | E3/E4 | Warm install median 1.450s versus cold 1.958s; no repeat cache saves on warm run |
| S04 | Avoid redundant compilation, builds, and artifact generation | P1 | No duplicate compilation or packaging; reuse qualified single output | V | V | Static web/; single Pages upload in run | E0/E1 | None for static publication |
| S05 | Avoid redundant installs, checkouts, downloads and requests | P1 | Quantify and eliminate avoidable duplication while preserving isolated verification | V | V | Actual E17 five eliminated startup waits, E19 docs-only avoided 567.693 runner-seconds and three installs/checkouts; E20 measured eight isolated checkout/setup and warm npm spans; no duplicate build or transfer; retain isolated locked installs instead of unproven shared artifact | E17/E19/E20 | No global optimality claimed; optional scheduling separately S06 |
| S06 | Use dependency-aware changed-file and platform-aware scheduling | P1 | Skip only proven irrelevant work; shared/security changes trigger full gate | V | V | E18 seven hosted classifier tests and E19 actual full path plus docs-only path demonstrated; all main tests mandatory; sole static web platform | E18/E19; 47286166773/47286274092 | No native platform; broader queue coalescing Q03 separate |
| S07 | Use incremental/compiler cache where supported | P2 | Compiler/build exists or static tree proves no compilation to cache | N | N | Static JS/CSS/HTML; no compilation command or manifest | E1 | Not applicable to current static app |
| S08 | Optimize artifact compression, runner choice and deterministic early failure detection | P1 | Benchmark feasible runner/transfer choices; validate syntax before expensive tests | P | V | Four gzip proxy levels E21; actual three artifact transfers and exact downloads E22; default level 6 retained, Ubuntu appropriate sole static web target; deterministic worker early failure verified, preflight syntax checks | E21/E22; 47300578782 job 144930810808 | No new paid or irrelevant platform runner |
| S09 | Measure comparable queue, cold/warm, test, package, deploy, total and consumption | P1 | Repeated comparable measurements including cache states and runner consumption | P | V | E0/E1/E2/E3/E4/E5 successful timings for all dimensions; E3 cold/E4 warm same-shard comparison; E22 two paired cold/warm and three transfer measurements; failed-run scheduling separate | E0–E5/E22; 47300578782 job 144930810808 | Current successful publication separately blocked; no new latest end-to-end gain asserted |

### Independent Platform Qualification (10%)

| ID | Requirement | Priority | Acceptance criteria | Prior | Current | Implementation evidence | Verification / SHA / run | Remaining issue |
|---|---|---|---|---|---|---|---|---|
| P01 | Inventory actual supported distribution targets | P0 | Tracked build/distribution inventory and release evidence establish target scope | V | V | Repo tree only static web, manifest/service worker; Pages only; no native build configuration or GitHub releases | E1 | Web/PWA target; other targets re-open if repository changes |
| P02 | Qualify supported web deployment independently | P0 | All production tests and required aggregate gate pass before Pages publication | V | V | Unit/browser aggregate and deploy success | E0/E1 | None |
| P03 | Separate truly isolated experimental benchmark without bypassing relevant gates | P0 | Disabled feature remains isolated, benchmark reported; shipping path gated | V | V | Existing disabled PCM diagnostic job plus production gate; benchmark successful | E0/E1 | No change to existing isolation; revisit if enabled |
| P04 | Native desktop/mobile binaries, extensions and independent release gates | P1 | Native/extension packaging present or explicitly absent from current repository | N | N | No native packaging, build manifests, or release assets in tracked tree | E1 | No native distribution pipeline to qualify |
| P05 | Qualify browser compatibility and PWA/offline behavior | P1 | Supported browser/viewport matrix and offline persistence verified | P | B | Chromium 20 viewports/live, Firefox142.0.1 and WebKit26.0 exact live UI passed; offline lifecycle exact worker rejected | E21/E22/E23; 47310329159 job 144963733866 | APPLICATION CHANGE REQUIRED: APP-PWA-001; real physical devices and offline not qualified |

### Test Reliability and Coverage (10%)

| ID | Requirement | Priority | Acceptance criteria | Prior | Current | Implementation evidence | Verification / SHA / run | Remaining issue |
|---|---|---|---|---|---|---|---|---|
| T01 | Maintain original unit/benchmark coverage and production acceptance gate | P0 | Original assertions retained and 305 unit tests + four benchmarks pass | V | V | Unit job and gate logs | E0/E1 | New sharded run must repeat |
| T02 | Verify original browser tests across layout, fallback, device, online, account | P0 | All existing production suites pass without weakened assertions | V | V | All five original matrix jobs passed twice | E0/E1 | Sharded candidate pending |
| T03 | Audit obsolete selectors, assumptions and superseded behavior | P1 | Each test mapped to current behavior; stale assertions corrected only with evidence | V | V | All original test families mapped in coverage inventory, exact E20 timer/selector assumptions re-inspected, repeated original tests pass; E8 stale async wait corrected; genuine PWA defect preserved | E8/E20/E21 | Historical failure cause and real integration separate T04/T05/F01 |
| T04 | Replace fragile sleeps and timing assumptions with readiness conditions | P1 | Audit timing dependencies; eliminate unjustified sleeps and verify replacements | P | V | Complete timer inventory; actual hosted fallback readiness and worker early failure E21; E22 actual audio-clock and stats acknowledgment 5/5 plus 20/20 real pulse pairs | E8/E20/E21/E22; 47300566326 jobs 144930771733/144930772049 | Remaining intentional benchmark timing is measurement semantics |
| T05 | Use deterministic fixtures, isolate external services and retain real integration coverage | P1 | Mock-only tests distinguished from real integration; fixture and external dependency audit | V | V | E21 exact fixture source reviewed: browser.mjs 5ea85b8 and adaptive-layout.mjs 93f3de2 exercise loopback UI/viewport; direct-call.mjs b619bde uses fake media and actual local RTCPeerConnection, not physical audio; oauth-popup.mjs 5f86805 routes public origin and configured API including number options/device/message/presence/voice, synthetic OAuth return via iris-oauth-relay.fixture.mjs; online-voice.mjs 7965e5c routes public origin and API including synthetic HTTPS audio, device, messages, ICE exchange, account and OAuth; actual local RTP/ICE and fake media, configured relay assertion not public relay connectivity. PCM benchmark uses actual Chromium local data channels plus generated pulse clock. PWA local test uses synthetic prior worker, exact current worker, loopback only. npm recovery fixtures exercise actual local HTTP/cache; Pages byte/download rehearsals and E21 live UI are real external read-only checks. E20 read-only Supabase metadata/advisors are real configuration evidence, not real two-user authentication/calls. This completes T05 fixture/external-dependency inventory and separation; actual physical devices/real external user authorization, calls and offline update remain P05/AP03/L04/L05, no fabricated integration coverage. | E20/E21; 47297545679 | Real physical device/auth/call and offline verification tracked separately; no claim of live call integration |
| T06 | Confirm sharded test coverage and failure propagation | P0 | Every global case index appears once; missing/failed shard blocks publication; default full run intact | V | V | E8 all voice shards passed with corrected awaited RTP/ICE conditions; earlier full-index and actual failure propagation evidence retained | E2/E3/E6/E7/E8 | No assertion weakened |
| T07 | Repeated reliability and coverage evaluation | P1 | Repeated qualifying runs and meaningful coverage gaps documented | P | B | Repeated full original, sustained and helper qualification, 321 Node, current PCM20, all three browser-engine UI smoke passes | E16/E19/E22/E23 | APPLICATION CHANGE REQUIRED: repeated comprehensive mandatory full qualification blocked by APP-PWA-001 |

### Infrastructure Resilience and Recovery (10%)

| ID | Requirement | Priority | Acceptance criteria | Prior | Current | Implementation evidence | Verification / SHA / run | Remaining issue |
|---|---|---|---|---|---|---|---|---|
| R01 | Bound all jobs and browser processes; cleanup test servers | P0 | Explicit job/test timeouts, readiness and cleanup verified in CI | V | V | Production + experimental server cleanup and bounded jobs | E1 | Successful-path qualification; failure injection separate |
| R02 | Bound artifact propagation and API availability checks | P0 | Timeout and finite attempts; available digest required before publish | V | V | Previous actual artifact visibility verified; candidate strengthens metadata validation and bounded classified retries with 17 locally passing tests and historical actual API fixture | E1/E5/E12 | New actual metadata guard hosted execution pending; original download/content checks retained |
| R03 | Retry transient HTTP/DNS/rate/service failures with backoff, jitter and diagnostics | P1 | Classified transient retries on relevant network steps, fail-fast for permanent errors; injected failure checks | P | V | Hosted actual registry/cache, guard, artifact/live classified fault checks and exact pinned action six state-machine injections: retry, permanent reject, bounded cancel, no duplicate POST | E3/E5/E9/E11/E14/E22/E23; 47310329159 job 144963733434 | Faithful isolated same-action recovery; real new production invocation blocked separately |
| R04 | Handle package download and registry outages | P1 | Bounded package install retry policy, diagnostics and lock integrity | V | V | E9 exact hosted Node/npm executed both isolated real npm ci fault tests: 2 requests recover, 3 requests exhaust; locked installs and audit passed | E3/E8/E9 | Cache corruption R05 separate |
| R05 | Handle runner, emulator and cache corruption where applicable | P1 | Runner recovery and cache validation demonstrated; no native emulator if absent | V | V | E11–E14 hosted npm cache corruption recovery passed; real failed-job-only retry of rehearsal B attempt 2 starts clean and reconstructs exact 31-file archive after intentional exit 75 | E11/E14; 47270061351 attempt 2 job 144831194476 | Controlled job recovery verified, not a real host outage or automatic failover; native emulator absent |
| R06 | Avoid retrying deterministic failures and publishing incomplete artifacts | P0 | Mandatory test failures fail closed; no blanket retry or continue-on-error | V | V | Aggregate gate requires success; deployment needs gate | E0/E1 | Negative-path simulation still separate |
| R07 | Test recovery paths for transient deployment and verification failure | P1 | Fault injection proves predictable timeout, retry and diagnostics | P | V | Actual historical artifact/live readback; existing verifier fault injections and exact pinned deployment state machine 503 recovery, timeout and error-budget cancellation verified | E14/E20/E22/E23; 47310329159 job 144963733434 | No real Pages outage induced; current publication blocked by application |

### Dependency and Toolchain Stability (5%)

| ID | Requirement | Priority | Acceptance criteria | Prior | Current | Implementation evidence | Verification / SHA / run | Remaining issue |
|---|---|---|---|---|---|---|---|---|
| D01 | Pin direct GitHub Actions to verified immutable versions | P0 | All five direct action refs use exact verified SHA; successful execution | V | V | Action log SHA matches workflow pins | E1 | None |
| D02 | Pin compatible Node runtime | P1 | Exact version used successfully in every applicable job | V | V | Node 22.23.5 recorded in logs | E1 | Chrome/runner image pinning separate |
| D03 | Pin dependency graph and enforce reproducible lockfile installs | P1 | Committed CI-only lockfile and clean npm ci with integrity checks | V | V | Eight npm ci jobs successfully validated locked Playwright and transitive integrity; exact Node runtime used | E3 | No dependency upgrade |
| D04 | Audit deprecated components, SDK/runner/browser and local/CI compatibility | P1 | Document versions and resolve safe compatibility/deprecation issues | V | V | Actual immutable direct/nested action Node24/composite manifests reviewed; Node/npm enforced in nine hosted jobs, six regressions pass; runner/Chrome/local compatibility documented | E18/E19; 47286698148 | Upstream DEP0040 warning remains documented, no safe upgrade required; live job blocked separately |
| D05 | Audit vulnerabilities and unnecessary dependencies without forced upgrades | P0 | Verified audit findings; safe remediation or explicit blocker, no suppression | V | V | Mandatory npm audit found zero vulnerabilities in the CI lockfile; exact existing Playwright plus required core and optional platform dependency retained | E3 | Re-audit on dependency changes; broader application security audit SEC04 remains |

### Queue and Concurrency Management (5%)

| ID | Requirement | Priority | Acceptance criteria | Prior | Current | Implementation evidence | Verification / SHA / run | Remaining issue |
|---|---|---|---|---|---|---|---|---|
| Q01 | Serialize active production publication without auto-cancellation | P0 | Configuration prevents cancelling active workflow; normal deployment passes | V | V | cancel-in-progress false; successful production workflow | E1 | Adversarial concurrency test separate |
| Q02 | Prevent stale or non-main publication and incorrect revision | P0 | Prepublication current-main check rejects wrong SHA; valid SHA succeeds | V | V | E5 guard self-tests 14/14 and actual current main SHA accepted immediately before publication | E5 | Overlapping real workflow exercise remains Q04 |
| Q03 | Minimize redundant development runs and cancellation churn | P1 | Coalesce superseded work safely; measure queue impact; avoid unnecessary commits | V | V | Actual full/skip optional scheduling and three-run isolated coalescing: active and latest pass, obsolete pending cancelled before allocation, measured queue and zero runner jobs | E19/E20; 47295246582/47295251731/47295257289 | Actual production overlap remains Q04 |
| Q04 | Verify overlapping and manually rerun publication scenarios | P0 | Controlled concurrency test demonstrates old deployment cannot overwrite newer | P | V | Actual E20 three-run isolated coalescing same production policy, old and non-main rejected by exact guard, actual E14 manual failed-job rerun; actual prior public bytes and archive unchanged | E14/E20; 47270061351 attempt 2; 47295246582/47295251731/47295257289 | Faithful safe control; no destructive production race test required |
| Q05 | Avoid release metadata races and competing platform jobs | P1 | Scope existing release path; release collision tests if applicable | P | V | Single Pages writer, run-specific artifact, exact main guard and serial workflow; actual isolated coalescing/stale rejection and archive/live unchanged | E1/E5/E14/E20 | No competing platform/release writers; no actual live collision induced |

### Artifact and Release Management (5%)

| ID | Requirement | Priority | Acceptance criteria | Prior | Current | Implementation evidence | Verification / SHA / run | Remaining issue |
|---|---|---|---|---|---|---|---|---|
| M01 | Generate complete, named artifact from qualified source once | P0 | Expected public files packaged and artifact associated with exact SHA | V | V | github-pages artifact and run head SHA; successful deployment | E0/E1 | None for current web package |
| M02 | Require unexpired unique artifact with digest before deployment | P0 | API returns exactly one valid artifact with digest; deployment succeeds | V | V | Artifact 15792487711 SHA-256 and visibility check | E1 | Negative path separate |
| M03 | Verify artifact contents and reproducibility independent of deployment | P1 | Download and independently hash/compare archive entries; repeated packaging study | V | V | E4 actual Pages archive downloaded before deployment; 31 files verified; two deterministic current-tree archives byte-identical and same content manifest as uploaded archive | E4 | Archive metadata may vary, public bytes verified; continue repeated final qualification |
| M04 | Preserve distribution, retention and rollback artifact availability | P0 | Verified retention/recovery sufficient for last-known-good revision | V | V | E5 detached worktree at exact E4 known-good commit reconstructed and verified all 31 files; actual artifact download passed | E4/E5 | One-day Pages retention unchanged; durable Git recovery tested, no new artifact store |
| M05 | Binary download/update/release metadata and signing | P1 | Existing native release mechanism verified or conclusively absent | N | N | No GitHub releases or native distribution files; PWA update tracked under L05 | E1 | No native download/update mechanism in current tree |

### Live Deployment and Cache Verification (5%)

| ID | Requirement | Priority | Acceptance criteria | Prior | Current | Implementation evidence | Verification / SHA / run | Remaining issue |
|---|---|---|---|---|---|---|---|---|
| L01 | Correct Pages source, output, routing, domain, assets and publication permission | P0 | Existing URL serves qualified web/ files, deploy logs confirm correct source | V | V | 31 published files and 56 URLs byte-equal; Pages deployment success | E1 | Admin configuration audit A04 separate |
| L02 | Verify revision, canonical index and all public assets by exact bytes | P0 | Full source file verification and versioned URLs pass with SHA evidence | V | V | Full verifier completed; deployment revision matched | E1 | Independent external check separate |
| L03 | Independently load published application and verify real functionality | P0 | External browser smoke checks at live URL, not just deployment status | V | V | E20 twice verified 31/56 public bytes and E21 real anonymous external browser exact HTML/navigation/profile/no errors smoke pass | E20/E21; 47297545679 job 144920707768 | Existing release E5 verified; new publication and worker/offline separately blocked |
| L04 | Validate cache invalidation and avoid stale cached versions | P0 | Browser-level update test with prior cache populated, fresh assets and active state retained | B | B | E9 direct exact 40-request batch fails duplicate InvalidStateError; 39 unique control succeeds; actual worker cache empty | E9 | Requires explicit authorization to fix web/sw.js; no bypass |
| L05 | Preserve offline behavior, local settings and production user data | P0 | Offline/online update test preserves state and no data reset; production data verification non-destructive | B | B | E9 confirmed worker install failure prevents offline/reconnect checks; all original assertions retained | E9 | APP-PWA-001 and real production state qualification outstanding |

### Security and Permission Integrity (5%)

| ID | Requirement | Priority | Acceptance criteria | Prior | Current | Implementation evidence | Verification / SHA / run | Remaining issue |
|---|---|---|---|---|---|---|---|---|
| SEC01 | Use scoped workflow permissions and no persisted checkout credentials | P0 | Inspect permissions and checkout setup; qualified run confirms operation | V | V | contents read by default; deploy only elevated Pages/OIDC/actions read; checkout persist-credentials false | E1 | Repository-level controls separate |
| SEC02 | No exposed secrets, excessive access, or sensitive artifacts | P0 | Audit complete changed diff and artifact contents for secrets and privileges | V | V | All 31 exact public-source files and all 16 cumulative changed infrastructure file contents reviewed with five common credential signatures; targeted auth literal review and explicit workflow privilege/artifact scope inspection documented in CICD_SECURITY_AUDIT.md; no high-confidence secret matches | E5/E10/E11 | Scoped audit only; arbitrary/historical secrets and comprehensive application/security policy scanning remain SEC04; administrative controls SEC03 |
| SEC03 | Preserve scanning, branch protections, environment safeguards and signing | P0 | Inspect actual repository settings, verify not weakened; report inaccessible controls | B | B | Rechecked actual branch protection 403, rulesets empty, environment and Actions permission endpoints disallowed; no mutation | E18/E19 | Administrative permissions and scanning/signing visibility remain unavailable |
| SEC04 | Dependency vulnerability and security configuration verification | P0 | Execute relevant security scanning and document remediation/blockers | V | V | Actual 556 reachable historical blobs zero signature candidates, repeated zero npm audit, scoped current source/archive/permissions review, actual matching Supabase security advisors and catalog metadata 18/18 RLS, zero anonymous direct read/mutation; informational findings and scope recorded | E11/E20; 47292764853; read-only Supabase advisor/catalog audit 2026-12-04 UTC | Real-user auth and administrative controls separate; no comprehensive vulnerability guarantee |
| SEC05 | No new paid services, billing commitments or production writes | P0 | Review infrastructure diff; no new paid provider or DB changes | V | V | Only workflow changed; existing GitHub-hosted jobs, no paid integration | E0/E1 | Runner consumption must still be measured; account billing not accessible |

### Application Preservation Verification (5%)

| ID | Requirement | Priority | Acceptance criteria | Prior | Current | Implementation evidence | Verification / SHA / run | Remaining issue |
|---|---|---|---|---|---|---|---|---|
| AP01 | Compare entire infrastructure round diff against prior revision | P0 | Only workflow, test infrastructure and CI docs differ; no web source/assets changed | V | V | Exact cumulative infra/test/docs-only diff and unchanged web tree checked; targeted qualification harvested before integrating | E22/E23/E24 | New integrated run pending |
| AP02 | Preserve interface, behavior, performance, security, account and API architecture | P0 | No application changes; relevant original regression checks all pass | V | V | E8 all original application suites and stronger voice checks passed; web tree unchanged | E5/E8 | PWA independent application defect remains open; no app modifications |
| AP03 | Preserve database, settings, data and URLs | P0 | No migration or destructive operations; actual data/state preservation verified where feasible | U | V | Actual isolated online reload preserves exact local identity and protection preferences; unchanged app tree, URLs, RLS metadata; no destructive DB/data operations | E20/E24; 47311708181 job 144968467113 | Offline lifecycle separately L05; no real production account writes |
| AP04 | Precommit verification including syntax, dependency, security, artifact and compatibility | P0 | Execute maximum local checks and inspect full diff; CI supplements unavailable local execution | P | V | Exact local helper syntax and regression tests, cumulative diff, candidate targeted WebKit and deployment recovery hosted pass, E24 integrated original/online state/PCM/unit tests pass, actual known application failure retained | E21–E24; 47310329159/47311708181 | Full local checkout unavailable, CI supplements; latest optional historical experiment pending separately F01 |
| AP05 | Verify final comprehensive preservation against original baseline | P0 | Full cumulative diff, repeated functional and appearance verification; rollback untouched | U | B | Exact cumulative unchanged app tree and repeated original functional/appearance suites, no checkpoints altered | E0–E23 | APPLICATION CHANGE REQUIRED: final comprehensive functional/appearance and offline qualification blocked |

### Rollback and Regression Prevention (5%)

| ID | Requirement | Priority | Acceptance criteria | Prior | Current | Implementation evidence | Verification / SHA / run | Remaining issue |
|---|---|---|---|---|---|---|---|---|
| RR01 | Identify and retain last-known-good revision | P0 | Known qualified revision recorded with evidence; no rollback ref overwritten | V | V | E5 qualified commit and run recorded as latest known good | E5 | Retain all previous known-good revisions |
| RR02 | Maintain verified rollback artifacts and recovery procedures | P0 | Reproducible known-good restore and retention procedure, non-destructive rehearsal | V | V | E5 non-publishing historical worktree and git archive recovery verified 31 files against exact E4 commit; recovery runbook exists | E4/E5 | No real production rollback performed or authorized |
| RR03 | Prevent failed tests from replacing working production | P0 | Mandatory gate before publication; failed checks cannot publish | V | V | E6–E20 actual failed mandatory PWA gate prevents deployment; E20 repeated real historical archive and live exact bytes unchanged | E6–E20 | Actual production collision remains Q04 |
| RR04 | Add regression tests for workflow, cache, permissions and artifact integrity | P1 | Automated negative-path checks and environment diagnostics pass | V | V | Hosted negative-path workflow qualification 25 combinations; 14 publication guard tests including permission rejection/rate-limit, 17 metadata, 10 downloader, 8 archive, 9 live verifier, registry/cache recovery, toolchain and scanner tests; actual stale/non-main reject, clean failed-job recovery and coalescing; actual environment logged | E3/E5/E9/E11/E14/E19/E20 | New candidate regression tests pending; admin controls SEC03 |
| RR05 | Repeated final qualification and release integrity audit | P0 | All applicable tasks verified; repeated qualification, recovery and final report | U | B | Historical successful publications and actual recovery evidence, current known-good retained; final gate still fails real worker | E0–E23 | Final gate depends on APP-PWA-001, admin evidence and remaining qualification |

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

### Round 3 measured sharding results (E2)

| Metric | E1 | E2 |
|---|---:|---:|
| Commit to workflow creation | 3 s | 5 s |
| Workflow creation to first runner log | 3.7 s | 3.6 s |
| First runner to aggregate completion | 302.0 s | 168.3 s |
| Online critical job | 268.4 s | 155.9 s |
| Device critical job | 295.1 s | 155.4 s |
| Unit job | 22.4 s | 22.8 s |
| Fallback job | 89.3 s | 80.5 s |
| Layout job | 84.5 s | 85.4 s |
| Account job | 105.2 s | 125.0 s |
| PCM diagnostic | 29.5 s | 16.8 s |
| Packaging/upload | 1.24 s | 1.18 s |
| Pages creation to reported success | 4.74 s | 4.45 s |
| Deploy job | 15.0 s | 13.8 s |
| First runner to verified publication | 324.2 s | 192.8 s |
| Commit to verified publication | 330.9 s | 201.4 s |
| Approximate sum of job log spans | 909.7 s | 945.7 s |
| Controlled cold / warm cache | Not measured | Not measured |

E2 elapsed-to-live decreased 40.5% vs E1 (47.2% vs E0); runner consumption rose 4.0% vs E1. Same web tree and runtime/browser versions; one observed sample per configuration, not a repeatability guarantee. No separate application compilation phase. No billing claim.

## Round 2 changes / verification boundary (historical)

- .github/workflows/pages.yml: two device shards and two online shards; fallback/layout/account retained; mandatory matrix aggregate preserved; no workflow cancellation during active publication.
- tests/online-voice.mjs: validated optional global case range, original default 3/20/40 cases and every existing assertion unchanged. Original index parity and country selection preserved. Independent fresh browser per shard replaces one longer browser lifetime; sequential default remains available; repeated qualification required to assess any loss of long-lived browser stress coverage.
- docs/CICD_COMPLETION.md: persistent register, historical evidence, baseline and candidate status.
- No web files, database, deployment domain, production settings, checkpoint or dependency changes. No new paid services; additional hosted-runner job overhead must be measured. Local repository execution unavailable; static inspection only before commit, CI pending. Next: verify all 7 browser shards, unit, PCM, aggregate and deployment (11 jobs), update evidence, then lockfile and cache / critical-path runner tradeoff. Keep failure and blocked items open until verified.

## Round 3 changes / verification boundary (historical)

- `.github/workflows/pages.yml`: exact locked clean installs with shared npm download cache, bounded npm network retries, one explicit mandatory lockfile audit (high/critical findings fail; lower findings remain visible), and 25-combination truth-table check executed before the real aggregate qualification decision. All browser matrix suites, assertions and deploy dependencies retained.
- `tests/package.json`, `tests/package-lock.json`: exact existing Playwright 1.56.1 test-only dependency, core and platform-optional fsevents integrity entries; no production dependency or build output change. Cache hash includes exact Node/npm engine metadata; caches contain npm download data, not installed modules. No paid service. Cache restore overhead and cold/warm results still unmeasured.
- `docs/CICD_COMPLETION.md`: preserve all 74 requirement IDs and criteria, advance only evidenced S02; update E2 and new pending requirements. Static check before commit; local registry DNS fails, so actual npm install and audit await GitHub. Next objective: verify candidate audit, gate truth table, install integrity and cache behavior, then controlled warm repeat and rollback/negative-path exercises.

## Round 4 measured cold-cache results (E3)

| Metric | E2 | E3 |
|---|---:|---:|
| Commit to workflow creation | 5 s | 5 s |
| Workflow creation to first runner | 3.6 s | 3.7 s |
| First runner to aggregate completion | 168.3 s | 201.4 s |
| Online critical job | 155.9 s | 169.4 s |
| Device critical job | 155.4 s | 170.2 s |
| Unit job (now includes npm audit) | 22.8 s | 35.4 s |
| Packaging and upload | 1.18 s | 1.27 s |
| Pages creation to reported success | 4.45 s | 5.47 s |
| First runner to verified publication | 192.8 s | 225.5 s |
| Commit to verified publication | 201.4 s | 234.1 s |
| Approximate runner consumption (sum of job log spans) | 945.7 s | 963.6 s |
| Cold npm cache | Not controlled | All 8 misses, installs 1.063–2.852 s |
| Warm npm cache | Not measured | Not measured |

E3 elapsed-to-live increased 17.0% vs E2, but remains 38.2% below E0. Audit step 2.62 s; cold cache setup and runner scheduling vary. No causal attribution to cache or audit alone. One observed cold run, warm repeat outstanding. Existing one-day artifact retention unchanged.

## Round 4 changes / verification boundary (historical)

- `.github/workflows/pages.yml`: verify deterministic recovery archives and run eight verifier tests in the mandatory unit job; download and compare actual uploaded Pages artifact before the existing stale-head and deployment steps. Bounded three download attempts; no retry of deterministic archive mismatch. Existing tests, gate, deployment destination, cache key and retention unchanged.
- `tests/verify_pages.py`: standard library only; exact tracked public file bytes, reject unexpected/missing/duplicate/corrupt files, traversal, absolute paths and links; no archive extraction. Local tests 8/8 and two-file deterministic fixture passed; full CI qualification pending.
- `docs/CICD_RECOVERY.md`: non-publishing recovery runbook and last-known-good reference, no destructive operations, forward-only incident recovery subject to authorization. No production rollback attempted.
- All 74 requirements retained; no credit for unverified candidate changes. No application, data, domain or existing rollback modifications. No paid service provisioned. Next: warm cache evidence and full archive verification, then stale-head negative paths, browser/offline qualification and administrative audit.

## Round 5 measured warm-cache results (E4)

| Metric | E3 (cold) | E4 (warm) |
|---|---:|---:|
| Commit to workflow creation | 5 s | 4 s |
| Workflow creation to first runner | 3.7 s | 4.6 s |
| First runner to aggregate completion | 201.4 s | 180.7 s |
| Online critical job | 169.4 s | 156.0 s |
| Device critical job | 170.2 s | 154.4 s |
| Unit job (now includes artifact rehearsal) | 35.4 s | 27.2 s |
| Packaging/upload | 1.27 s | 0.85 s |
| Pages creation to reported success | 5.47 s | 5.23 s |
| First runner to verified publication | 225.5 s | 200.3 s |
| Commit to verified publication | 234.1 s | 208.9 s |
| Approximate runner consumption (sum of job log spans) | 963.6 s | 938.0 s |
| Cache lookups | 8 misses | 8 hits |
| Clean npm ci range | 1.063–2.852 s | 0.667–1.815 s |
| Clean npm ci median | 1.958 s | 1.450 s |

E4 installation-only median declined 25.9%, excluding restore overhead. Execution-to-live declined 11.2% vs E3 (45.1% vs E0), runner consumption declined 2.7% vs E3. Different configuration and scheduling mean no causal claim. Cache restoration itself took additional time; cold reservation contention still possible. Static app no separate compilation phase. No extra cache writer job added because the measured clean dependency install is small and the warm primary-key hit already suppresses saves.

## Round 5 changes / verification boundary (historical)

- `tests/check_publication.py`: actual deployed guard uses exact current main SHA validation, classified transient retry (maximum three 15-second CLI calls), exponential backoff/jitter and safe failure diagnostics. Reject invalid refs, malformed/stale heads and permanent or unclassified errors without retry; no deployment operations in helper. Local 14 tests and bytecode compile passed, exact blob checked. Actual CI runtime still pending.
- `.github/workflows/pages.yml`: mandatory unit guard self-tests; exact last-known-good E4 commit recovery using detached temporary worktree, git archive and actual archive verifier, no production publication in rehearsal. Replace inline guard with tested helper immediately before deploy. Existing mandatory unit/browser gate, artifact checks, live verification and production concurrency retained.
- `docs/CICD_RECOVERY.md`: updated known-good evidence and exact revision recovery procedure.
- All 74 criteria preserved. No web, production settings, data, distribution or checkpoint modifications. No new paid service. Next: verify candidate guard and actual historical recovery; then browser cache/offline and live-browser verification, security audit and repeated performance qualification.

## Round 6 measured results (E5)

| Metric | E4 | E5 |
|---|---:|---:|
| Commit to workflow creation | 4 s | 5 s |
| Workflow creation to first runner | 4.6 s | 89.1 s |
| First runner to aggregate completion | 180.7 s | 271.0 s |
| Online critical job | 156.0 s | 166.1 s |
| Device critical job | 154.4 s | 166.5 s |
| Unit job | 27.2 s | 32.2 s |
| Packaging/upload | 0.85 s | 2.36 s |
| Pages creation to reported success | 5.23 s | 4.64 s |
| First runner to verified publication | 200.3 s | 302.2 s |
| Commit to verified publication | 208.9 s | 396.3 s |
| Approximate runner consumption | 938.0 s | 981.8 s |
| Warm npm cache hits | 8/8 | 8/8 |
| Warm clean npm ci range | 0.667–1.815 s | 0.617–1.833 s |

E5 has substantially staggered runner starts (first 02:26:15 UTC; online-2 02:28:06 UTC; account 02:28:10 UTC). The queue and runner scheduling dominate the wall-clock regression; no claim of causal speedup. Runner consumption and elapsed times are different measurements. No separate static application compilation phase.

## Round 6 changes / verification boundary (historical)

- `.github/workflows/pages.yml`: add mandatory loopback PWA qualification to layout shard; add independent post-deploy live-browser job using contents-read only, pinned actions and existing locked npm cache. Existing production gates and archive/live byte verification unchanged. New job adds overhead; measure it.
- `tests/pwa-qualification.mjs`: fresh anonymous browser at actual public URL (exact HTML, local navigation, account overlay, worker activation); local synthetic prior worker followed by actual unchanged service worker, stale cache removal, unrelated cache preservation, exact current HTML, offline navigation and local identity/protection preferences across offline and reconnect reloads. No real account login, production writes, or application source edits. Synthetic update is not proof of every historical production transition; physical devices and production data remain unverified. Static review only; no local browser runtime available.
- All 74 criteria remain. E5 confirms previous guard and historical recovery; no new completion credit for candidate tests. Next: qualify live and offline browser checks, diagnose any actual application defects without changing application code, then further test coverage and workflow scheduling/runner consumption.

## Round 7 measured failure-path results (E6)

| Metric | E5 passing | E6 failed |
|---|---:|---:|
| Commit to workflow creation | 5 s | 4 s |
| Workflow creation to first runner | 89.1 s | 4.6 s |
| First runner to aggregate finish | 271.0 s | 158.1 s (failed) |
| Online critical job | 166.1 s | 144.7 s |
| Device critical job | 166.5 s | 149.0 s |
| Unit job | 32.2 s | 22.3 s |
| Packaging / deployment | 2.36 / 4.64 s | Skipped |
| Commit to verified publication | 396.3 s | Not published |
| Approximate runner consumption | 981.8 s | 938.0 s (no deploy/live jobs) |
| Warm npm cache | 8/8 | 8/8; clean npm ci 0.683–1.572 s |

E6 qualification elapsed is not comparable to successful production publication. No claimed build-speed improvement from failed run. Cold cache E3 1.063–2.852 s, median 1.958; E4 warm median 1.450; further controlled full runs needed.

## Round 7 changes / verification boundary (historical)

- `tests/pwa-qualification.mjs`: previous namespace-only predicate replaced with bounded wait for an activated current controller (different from prior during upgrade), prior cache removal, registration-scope-resolved entries for all 39 unique declared precache paths; exact current HTML and original offline, state, unrelated cache and navigation assertions preserved. Verify synthetic prior cache response; diagnostic snapshot on failure includes cache keys, scope and worker states. No retry of the entire test, no assertion weakening. Failure cause not yet proven; real app defect remains possible. Local Chromium loopback access blocked by administrator; full repository clone DNS failure. CI pending.
- `docs/CICD_AUDIT.md`: formal complete workflow/order/dependency/cache/runtime/artifact inventory (A03 verified against immutable workflow/logs), historical job failure evidence and unresolved classifications. 
- `docs/CICD_COMPLETION.md`: 74 criteria retained; credit only A03. E6 actual aggregate rejection confirms negative path without modifying prior production. No new workflow configuration change, application source, security behavior, data, domain, rollback checkpoint or paid provider changes. Next: qualify corrected readiness test and investigate actual service worker if still missing entries; verify live browser and offline state, then test inventory and runner efficiency.

## Round 8 measured failure-path results (E7)

| Metric | E6 failed | E7 failed |
|---|---:|---:|
| Commit to workflow creation | 4 s | 5 s |
| Workflow creation to first runner | 4.6 s | 3.9 s |
| First runner to aggregate finish | 158.1 s | 172.1 s |
| Online critical job | 144.7 s | 157.6 s |
| Device critical job | 149.0 s | 164.5 s |
| Unit job | 22.3 s | 25.4 s |
| Packaging / deployment | Skipped | Skipped |
| Commit to verified publication | Not published | Not published |
| Approximate runner consumption | 938.0 s | 942.8 s |
| Warm cache hits | 8/8 | 8/8; clean install 0.628–3.047 s |

No speedup claim for failed runs. E3 cold install 1.063–2.852 s; E4 warm 0.667–1.815 s; full comparable repetitions remain required.

## Round 8 changes / verification boundary (historical)

- `tests/wait-for-ready.mjs`, `tests/wait-for-ready.test.mjs`: explicitly awaited strict-boolean polling with bounded wall-clock timeout, no overlapping checks or retry of thrown errors. 8/8 local tests passed (Node 22.16.0), exact blob hashes verified before main update; new tests automatically included in existing mandatory unit glob.
- `tests/pwa-qualification.mjs`, `tests/online-voice.mjs`: replace all four async waitForFunction predicates with awaited page.evaluate polling, preserve original predicates, timeout bounds, all voice assertions and mandatory offline/state checks. Diagnostic snapshot on HTML mismatch. Actual browser results still pending.
- `docs/CICD_TEST_COVERAGE.md`: full 36-file prior test inventory, all unit families and executable/fixture roles, dependency files, new helper/tests, timing and coverage gaps. Verified A05, no credit for broader test reliability until CI and outstanding gaps resolved.
- `docs/CICD_AUDIT.md`, `docs/CICD_COMPLETION.md`: record E7 failure, upstream polling defect, local evidence and unchanged 74 criteria. No production source, security behavior, data, checkpoint, distribution or paid service changes. Next: verify full PWA and stricter voice RTP checks, classify any remaining application defects and complete live verification.

## Round 9 measured failure-path results (E8)

| Metric | E7 failed | E8 failed |
|---|---:|---:|
| Commit to workflow creation | 5 s | 5 s |
| Workflow creation to first runner | 3.9 s | 36.8 s |
| First runner to aggregate finish | 172.1 s | 258.6 s |
| Online critical job | 157.6 s | 166.8 s |
| Device critical job | 164.5 s | 169.2 s |
| Unit job | 25.4 s | 31.8 s |
| Packaging / deployment | Skipped | Skipped |
| Commit to verified publication | Not published | Not published |
| Approximate runner consumption | 942.8 s | 988.4 s |
| Warm cache hits | 8/8 | 8/8; clean install 0.703–3.585 s |

No speedup claimed from failed runs. E8 staggered runner starts and full 30-second PWA timeout; cold install E3 1.063–2.852 s; no controlled repeated publication measurement.

## Round 9 changes / verification boundary (historical)

- `tests/npm-registry-recovery.mjs`: actual npm ci with isolated synthetic integrity-pinned package and temporary loopback server/cache, same production retry options. Local syntax and both scenarios pass, 2 requests recover and 3 requests exhaust. Local Node 22.16.0/npm 10.9.2; hosted exact runtime fixture pending. Earlier corrupted archive experiment exceeded local command budget and is not claimed or included. Existing lock/audit and hosted clean installs verified previously; R04 credit based on local actual fault-injection and prior CI integrity checks, R05 remains open.
- `.github/workflows/pages.yml`: adds mandatory bounded registry outage regression step; existing production gate and other qualification unchanged.
- `tests/pwa-qualification.mjs`: diagnostic exact 40-request cache batch vs unique 39-request control in disposable test-only loopback caches; actual unchanged worker upgrade, all original offline and state assertions remain mandatory. No new app content or cache writes to production.
- `docs/CICD_APPLICATION_DEFECTS.md`, audit, test coverage, register: APP-PWA-001 exact duplicate source and E8 evidence, two requirements now blocked by prohibited app changes, unresolved historical ACK/PCM retained. No app edits, data operations, security changes, domain changes, rollback edits, or paid services. All 74 requirements retained.
- Next: verify candidate registry fixture and browser duplicate/control result; retain fail-closed production gate. Further independent security, fault injection and scheduling work remains possible. Application source defect requires separate explicit authorization before repair. No final completion claim.

## Round 10 measured failure-path results (E9)

| Metric | E8 failed | E9 failed |
|---|---:|---:|
| Commit to workflow creation | 5 s | 4 s |
| Workflow creation to first runner | 36.8 s | 4.5 s |
| First runner to aggregate finish | 258.6 s | 177.6 s |
| Online critical job | 166.8 s | 168.3 s |
| Device critical job | 169.2 s | 165.7 s |
| Unit job | 31.8 s | 41.3 s |
| Packaging / deployment | Skipped | Skipped |
| Commit to verified publication | Not published | Not published |
| Approximate runner consumption | 988.4 s | 1030.5 s |
| Warm cache hits | 8/8 | 8/8; clean install 1.157–2.310 s |

Cold cache reference E3 1.063–2.852 s. No successful end-to-end speedup inferred from failed runs. Registry fault test adds intentional bounded retry delay; E9 first runner scheduling improved.

## Round 10 changes / verification boundary (historical)

- `tests/verify_live.py`: extracted actual post-deploy verifier; preserves all tracked canonical/versioned URLs, exact public byte equality, six workers, four attempts, 10s request limit, exponential backoff/jitter and aggregate failure. Permanent certificate errors now fail without retry. Nine mocked fault/coverage tests pass locally; Python compile passes; exact blob verified before update. Production execution not yet verified.
- `.github/workflows/pages.yml`: uses same tested verifier for post-deploy check, adds mandatory self-test to unit job; existing mandatory PWA gate, original tests, artifact and publication guard, deployment target and concurrency unchanged.
- Application defects, audit and coverage documentation updated: E9 direct browser reproduction proves APP-PWA-001; F06 verified for documented confirmed application defect and boundary. Historical PCM/ACK causality remains open. L03 now blocked for new production qualification; no application permission granted. All 74 criteria preserved. No source, behavior, security, data, domain or checkpoint edits; no paid services introduced.
- Next: hosted verifier self-tests, cache corruption and security audit, independent performance and concurrency work. Actual production verification and PWA remain blocked until separately authorized application repair.

## Round 11 measured failure-path results (E10)

| Metric | E9 failed | E10 failed |
|---|---:|---:|
| Commit to workflow creation | 4 s | 4 s (run created 03:29:44 UTC) |
| Workflow creation to first runner | 4.5 s | 4.5 s |
| First runner to aggregate finish | 177.6 s | 167.1 s |
| Online critical job | 168.3 s | 159.3 s |
| Device critical job | 165.7 s | 152.0 s |
| Unit job | 41.3 s | 44.6 s |
| Packaging / deployment | Skipped | Skipped |
| Commit to verified publication | Not published | Not published |
| Approximate runner consumption | 1030.5 s | 974.5 s |
| Warm cache hits | 8/8 | 8/8; clean install 0.677–2.075 s |

No successful end-to-end speedup inferred. Original E3 cold install 1.063–2.852s. E10 failure gate elapsed and approximate job consumption fell, but hosted variability and failed publication prevent equivalent full-workflow comparison.

## Round 11 changes / verification boundary (historical)

- `tests/npm-cache-recovery.mjs`: actual npm ci three installations with same production retry options, isolated integrity-pinned synthetic tarball, cold fetch once, warm reuse, deliberate content-addressed cache blob corruption, one refetch restoring exact archive and installed content. Local Node 22.16.0/npm 10.9.2, syntax and execution passed; exact blob verified. Mandatory hosted unit step with bounded duration. R05 remains pending hosted and runner recovery.
- `docs/CICD_SECURITY_AUDIT.md`: complete scoped current changed-file (16) and published-source (31) credential signature and workflow privilege audit; E5 actual artifact content previously verified against identical source. SEC02 credit for scoped audit; SEC04 broader security and SEC03 admin controls remain unresolved. No claim of comprehensive security clearance.
- E10 nine live-verifier fault regressions passed hosted; actual post-deployment verification pending due APP-PWA-001, no additional credit for R07. All 74 criteria preserved. No changes to application, data, security architecture, URLs, rollback checkpoints or paid services. Next: hosted cache test, classify artifact API failure paths, independent runner/concurrency qualification. No application repair without authorization.

## Round 12 measured failure-path results (E11)

| Metric | E10 failed | E11 failed |
|---|---:|---:|
| Commit to workflow creation | 4 s | 5 s |
| Workflow creation to first runner | 4.5 s | 8.3 s |
| First runner to aggregate finish | 167.1 s | 255.5 s |
| Online critical job | 159.3 s | 138.7 s |
| Device critical job | 152.0 s | 147.2 s |
| Unit job | 44.6 s | 48.7 s |
| Packaging / deployment | Skipped | Skipped |
| Commit to verified publication | Not published | Not published |
| Approximate runner consumption | 974.5 s | 923.2 s |
| Warm cache hits | 8/8 | 8/8; clean install 0.623–2.147 s |

E11 first runner PCM at 03:38:10.286 UTC; online-1 starts 03:40:00.785 UTC. Staggered scheduling dominates elapsed time variation; no successful end-to-end speedup inferred. Original E3 cold install 1.063–2.852s.

## Round 12 changes / verification boundary (historical)

- `tests/check_artifact.py`: actual artifact metadata guard rejects duplicate, expired, malformed, wrong-run, invalid size/ID/digest and inconsistent listings; bounded retry for propagation, transient API and timeout, fail-fast for permanent permission and unknown errors. 17 local mocked regression tests and Python compile passed. Read-only actual E5 metadata accepted by same selector; candidate hosted invocation still pending. Original archive download/byte verification and stale-head guard unchanged.
- `.github/workflows/pages.yml`: mandatory self-test and deployment metadata check use same script; no permissions or publication gate changes. Three-minute step bound, eight attempts, 15-second CLI timeout, capped jittered backoff. Actual archive download retry classification remains future independent work.
- E11 hosted cache recovery passed; R05 remains pending runner recovery. R03 moves to pending, not verified; R07 still pending actual new integration. No additional complete acceptance criteria this round, so score unchanged. All 74 criteria retained. No application source, behavior, interface, security architecture, data, URL, checkpoint or paid service edits. Next: verify new hosted self-tests; classify archive-download failures and address runner recovery/concurrency, while retaining APP-PWA-001 block.

## Round 13 measured failure-path results (E12)

| Metric | E11 failed | E12 failed |
|---|---:|---:|
| Commit to workflow creation | 5 s | 5 s |
| Workflow creation to first runner | 8.3 s | 3.8 s |
| First runner to aggregate finish | 255.5 s | 162.7 s |
| Online critical job | 138.7 s | 158.8 s |
| Device critical job | 147.2 s | 168.5 s |
| Unit job | 48.7 s | 37.3 s |
| Packaging / deployment | Skipped | Skipped |
| Commit to verified publication | Not published | Not published |
| Approximate runner consumption | 923.2 s | 991.4 s |
| Warm cache hits | 8/8 | 8/8; clean install 0.745–2.836 s |

E12 first runner 03:45:25.823 UTC; last initial job start 03:45:46.516 UTC (20.7s spread vs E11 110.5s); scheduler variability explains much of elapsed change. Original E3 cold install 1.063–2.852s. No controlled successful full-workflow speedup or consumption improvement claimed.

## Round 13 changes / verification boundary (historical)

- `tests/download_artifact.py`: replace blanket download retry with classified transient recovery, three attempts of at most 35 seconds, exponential jittered backoff, isolated temp directories, exact unchanged archive content verification and SHA-256. Permanent/unknown failure, missing/nonregular archive, byte mismatch rejected without retry. Ten local mocked tests and syntax pass; separate synthetic tar integration passes with actual existing verifier function. Local Python 3.13.5; imported relevant definitions copied verbatim from retrieved source, not full repository checkout. Exact candidate blob verified before update. Hosted and actual download pending.
- `.github/workflows/pages.yml`: mandatory downloader self-test and actual deploy step use same helper. Existing three-minute step, metadata guard, content verification, stale-head check, PWA gate, permissions and publication target unchanged.
- E12 metadata fault tests 17/17 hosted, cache and registry regression repeated. R03/R07/RR04 remain pending until remaining acceptance criteria verified; no new credit. All 74 criteria intact. No application, security architecture, data, URL, checkpoint or paid provider changes.
- Next: hosted downloader tests, non-publishing runner recovery and controlled concurrency qualification; avoid repeated production reruns while APP-PWA-001 is unresolved. Application repair remains separately authorized work.

## Round 14 measured failure-path results (E13)

| Metric | E12 failed | E13 failed |
|---|---:|---:|
| Commit to workflow creation | 5 s | 6 s |
| Workflow creation to first runner | 3.8 s | 34.7 s |
| First runner to aggregate finish | 162.7 s | 421.5 s |
| Online critical job | 158.8 s | 152.0 s |
| Device critical job | 168.5 s | 170.0 s |
| Unit job | 37.3 s | 47.5 s |
| Packaging / deployment | Skipped | Skipped |
| Commit to verified publication | Not published | Not published |
| Approximate runner consumption | 991.4 s | 1007.1 s |
| Warm cache hits | 8/8 | 8/8; clean install 0.659–1.921 s |

E13 first runner 04:40:24.702 UTC; last initial job start 04:44:47.866 UTC (263.2s spread). Original E3 cold install 1.063–2.852s. Staggered scheduling dominates elapsed variability; no controlled successful publication speedup claimed.

## Round 14 changes / verification boundary (historical)

- `.github/workflows/ci-rehearsal.yml`: isolated read-only workflow; contents/actions read only, no deploy action, separate concurrency group, actual historical metadata/download and public bytes, actual current/stale/non-main guard, two-branch overlap and intentionally failed attempt followed by failed-job rerun. Local YAML and all four shell blocks syntax validated; exact blob checked. No hosted outcome yet.
- `docs/CICD_REHEARSAL.md`: exact scenario, historical artifact expiry, controlled failure and retry procedure, measurement requirements, and limitations. Neither a simulated runner interruption nor isolated scheduling proves actual hosted outage or production lock recovery.
- E13 hosted downloader tests passed 10/10, all original suites passed, existing PWA defect repeated and publication blocked. Q04/Q05 now pending rather than verified; other partial criteria remain pending. Score unchanged. All 74 criteria retained. Existing production workflow untouched; no application, interface, security architecture, data, URL, checkpoint or paid provider changes.
- Next: inspect actual rehearsal runs and retry deliberate B failure only. Verify real archive/live byte results and overlap timestamps; do not rerun production merely to test an already confirmed application defect.

## Round 15 measured failure-path results (E14)

| Metric | E13 failed | E14 failed |
|---|---:|---:|
| Commit to workflow creation | 6 s | 5 s |
| Workflow creation to first runner | 34.7 s | 6.2 s |
| First runner to aggregate finish | 421.5 s | 205.4 s |
| Online critical job | 152.0 s | 160.4 s |
| Device critical job | 170.0 s | 145.8 s |
| Unit job | 47.5 s | 37.6 s |
| Packaging / deployment | Skipped | Skipped |
| Commit to verified publication | Not published | Not published |
| Approximate runner consumption | 1007.1 s | 976.9 s |
| Warm cache hits | 8/8 | 8/8; clean install 0.689–1.573 s |

Initial job start spread 41.9s vs 263.2s E13. Actual independent A/B log spans total 50.42s, accounted separately from main. Cold install reference E3 1.063–2.852s. No successful full-workflow speedup inferred from failed gate.

## Round 15 changes / verification boundary (historical)

- Actual isolated A artifact metadata, downloaded tar content and 56 live URLs verified. A/B serialization observed, actual head guard accepted current and rejected stale/non-main. B deliberate failed job rerun passed with fresh workspace and exact archive. R05 verified controlled job-attempt recovery and cache integrity; not an actual host outage or automatic failover. R03/R07/Q04/Q05 remain pending wider production integration.
- `tests/measure_ci.py`: read-only performance accounting from GitHub API snapshots, separate queue, initial allocation spread, elapsed gate, executed job seconds, skipped jobs, installation/test/packaging/deploy steps, successful publication time. Six local regression tests and Python compile passed; actual API field names checked. Cache state not inferred; incomplete listings rejected; per-attempt data only. Hosted self-test added to existing unit job. No new paid service, no new runner job. New main run required for the new mandatory test; no repeated production rerun initiated.
- All 74 acceptance criteria preserved. Application, behavior, data, security architecture, URL and rollback refs unchanged. Next: hosted timing self-test, scope conservative change classifier, address historical failure classification and production-specific blockers. No app repair authorized.

## Round 16 measured failure-path results (E15)

| Metric | E14 failed | E15 failed |
|---|---:|---:|
| Commit to workflow creation | 5 s | 5 s |
| Workflow creation to first runner | 6.2 s | 3.4 s |
| First runner to aggregate finish | 205.4 s | 168.1 s |
| Online critical job | 160.4 s | 158.5 s |
| Device critical job | 145.8 s | 162.1 s |
| Unit job | 37.6 s | 45.3 s |
| Packaging / deployment | Skipped | Skipped |
| Commit to verified publication | Not published | Not published |
| Approximate runner consumption | 976.9 s | 1007.6 s |
| Warm cache hits | 8/8 | 8/8; clean install 0.901–1.769 s |

Initial start spread 1.44s vs E14 41.9s. E3 cold install 1.063–2.852s. No controlled successful publication speedup claimed; stress runner consumption tracked separately.

## Round 16 changes / verification boundary (historical)

- E15 actual six timing self-tests hosted passed. Previous interrupted round commit and R05 credit verified; no repeated recovery run.
- `.github/workflows/ci-stress.yml`: read-only independent 40 online/20 device original unsharded browser lifetimes and three independent PCM trials with every failure retained. Same pinned dependencies, bounded timeouts and existing assertions; no change to mandatory production workflow. Local YAML and all shell blocks passed; hosted qualification pending.
- `docs/CICD_STRESS.md`: exact historical PCM source-version and raw-log evidence. Older source differs from current, reference pulses present but receive paths inactive. Root causal mechanism remains unresolved, no credit F01; T07 moves to pending. All 74 requirements retained, score unchanged. No app code, behavior, data, security architecture, URL, checkpoint or paid provider changes.
- Next: inspect actual sustained runs; quantify long-lived performance and repeated experimental reliability, investigate any failure without altering application. Continue safe scheduling classifier and broader security work.

## Round 17 measured failure-path results (E16)

| Metric | E15 failed | E16 failed |
|---|---:|---:|
| Commit to workflow creation | 5 s | 5 s |
| Workflow creation to first runner | 3.4 s | 4.4 s |
| First runner to aggregate finish | 168.1 s | 174.5 s |
| Online critical job | 158.5 s | 156.8 s |
| Device critical job | 162.1 s | 166.2 s |
| Unit job | 45.3 s | 44.9 s |
| Packaging / deployment | Skipped | Skipped |
| Commit to verified publication | Not published | Not published |
| Approximate runner consumption | 1007.6 s | 1017.9 s |
| Warm cache hits | 8/8 | 8/8; clean install 0.663–1.879 s |

Initial start spread 1.52s; E3 cold install 1.063–2.852s. Independent sustained run consumed 599.548s, separately accounted. No controlled successful publication speedup claimed. See CICD_STRESS.md for same-revision measured parallel comparison.

## Round 17 changes / verification boundary (historical)

- E16 [production #89](https://github.com/marcusdhaynes/Iris/actions/runs/47272494139) original browser suites, 313 Node tests, all mandatory helper tests, zero CI dependency vulnerabilities, 8 warm hits, PCM 20; PWA duplicate reproduced and production blocked. [Sustained #1](https://github.com/marcusdhaynes/Iris/actions/runs/47272531242) all three jobs passed: [40 online](https://github.com/marcusdhaynes/Iris/actions/runs/47272531242/job/144838336485), [20 device](https://github.com/marcusdhaynes/Iris/actions/runs/47272531242/job/144838336145), [3 PCM trials, 60 matched pulses](https://github.com/marcusdhaynes/Iris/actions/runs/47272531242/job/144838336556). Same candidate, Chrome 158.0.8127.88, exact lock, warm caches. Online unsharded 281.804s vs max sharded 156.814s (44.35% less), combined sharded 294.410s (4.47% more runner time); device unsharded 281.094s vs max sharded 166.241s (40.86% less), combined sharded 324.203s (15.34% more runner time). Concurrent hosted observations, not controlled repeated benchmark.
- Source inspection establishes online-voice.mjs uses Playwright routed origin/API fixtures and no loopback navigation; layout and direct-call require /web/, PCM requires /tests/pcm-benchmark.html. Shared shell helper starts only relevant HTTP fixture, binds loopback, checks actual endpoint and process liveness, cleans up with caller trap, rejects unknown suites. Main five routed browser jobs and stress two routed jobs omit redundant startup; all original test commands unchanged. Local real HTTP fixture test passed seven no-server suite names, three actual endpoint readiness/cleanup cases and unknown-suite rejection; both scripts bash -n passed. Exact blobs 50d2bcc8918109cf548ac6d40d63c0090349fc94 and 16cd3bcc7ccfae73c04202ea78cf3bf85e530d96. Hosted candidate pending. No changed-file skip or production gate bypass.
- S05 moves to pending; T07 remains pending repeated comprehensive production qualification. All 74 criteria retained. No application source, behavior, security architecture, interface, data, URL or checkpoint changes. No paid service introduced. No new independent stress run started to avoid unnecessary extra runners; main candidate verifies routed shards. Next: hosted routing regression and measured startup savings, then conservative change classifier and historical failure classification. 

## Round 18 measured failure-path results (E17)

| Metric | E16 failed | E17 failed |
|---|---:|---:|
| Commit to workflow creation | 5 s | 6 s |
| Workflow creation to first runner | 4.4 s | 4.0 s |
| First runner to aggregate finish | 174.5 s | 197.1 s |
| Online critical job | 156.8 s | 151.4 s |
| Device critical job | 166.2 s | 160.6 s |
| Unit job | 44.9 s | 53.7 s |
| Packaging / deployment | Skipped | Skipped |
| Commit to verified publication | Not published | Not published |
| Approximate runner consumption | 1017.9 s | 964.8 s |
| Warm cache hits | 8/8 | 8/8; clean install 0.864–1.713 s |

Initial runner spread 1.10s. E3 cold install 1.063–2.852s. Five redundant startup waits removed; aggregate elapsed increased despite reduced runner time. No causal net speed or successful publication improvement claimed.

## Round 18 changes / verification boundary

- E17 [workflow #90](https://github.com/marcusdhaynes/Iris/actions/runs/47284334771): all five routed suites passed without shared HTTP server, layout/account/PCM required endpoint readiness passed, [unit fixture regression](https://github.com/marcusdhaynes/Iris/actions/runs/47284334771/job/144877275795) passed seven no-server and three real HTTP cases plus unknown rejection; 313 Node, all prior helper tests, eight warm hits, zero audit vulnerabilities, PCM 20. PWA duplicate repeated, aggregate rejects, deploy/live skipped. E16 previous logs show every routed suite hit initial curl failure then mandatory one-second sleep; E17 removed five such waits (~5 runner-seconds of configured wait, not isolated net elapsed savings). Independent checkout/install per runner remains necessary to isolate cases; transferring ~small npm dependencies adds extra packaging and runner overhead without demonstrated benefit (warm install 0.864–1.713s). No broader S05 credit until tradeoff fully qualified.
- Added conservative exact-Git-diff classifier for optional stress only. Only modified regular 100644 blobs in eight explicit CI documentation paths qualify as docs-only; changes to app, dependencies, workflows, tests, unknown paths, additions/deletions/renames/type changes, forced/manual pushes, empty or missing history all run full stress. Uses complete local tree diff not truncated webhook file list. Bounded exact prior SHA fetch; plan failure defaults full unless cancelled. Main mandatory production jobs unchanged except added unit self-test; no publication authorization or required test bypass. Seven actual temporary Git repository tests and Python compilation passed locally; exact blob 7b06f8510897eb28d3eb47f12fc61dda357062ef. Hosted integration and actual optional docs-only skip pending; added plan job overhead must be measured.
- S06/Q03 move to pending; no completed criterion added. All 74 requirements preserved. Main gate remains unconditional for all main pushes and manual runs. No application, interface, security architecture, data, URL, checkpoint or paid service edits. Next: hosted classifier and optional scheduling verification; actual production still blocked by APP-PWA-001.

## Round 19 measured failure-path results (E18)

| Metric | E17 failed | E18 failed |
|---|---:|---:|
| Commit to workflow creation | 6 s | 5 s |
| Workflow creation to first runner | 4.0 s | 4.0 s |
| First runner to aggregate finish | 197.1 s | 174.1 s |
| Online critical job | 151.4 s | 135.3 s |
| Device critical job | 160.6 s | 164.3 s |
| Unit job | 53.7 s | 40.0 s |
| Packaging / deployment | Skipped | Skipped |
| Commit to verified publication | Not published | Not published |
| Approximate runner consumption | 964.8 s | 929.5 s |
| Warm cache hits | 8/8 | 8/8; clean install 0.559–1.672 s |

Initial start spread 10.1s. E3 cold install 1.063–2.852s. No controlled successful publication speedup claimed. Optional stress overhead and skip savings pending actual completion.

## Round 19 changes / verification boundary

- E18 [workflow #91](https://github.com/marcusdhaynes/Iris/actions/runs/47285241698): [unit](https://github.com/marcusdhaynes/Iris/actions/runs/47285241698/job/144880223817) seven classifier tests, 313 Node, prior regressions, zero npm vulnerabilities, eight warm hits, PCM 20; original browser suites passed. APP-PWA-001 reproduced; aggregate failed and deployment/live skipped. Advanced ci/stress to E18, [full-path run 47286166773](https://github.com/marcusdhaynes/Iris/actions/runs/47286166773) plan job 144883245073 fetched exact before SHA and logged full; three sustained jobs scheduled, PCM passed, online/device in progress at inspection. Branch-only child ba9b4ea18f125a73fe9be2813eae2efd95076f42 modifies only existing docs/CICD_STRESS.md; [docs-only probe 47286274092](https://github.com/marcusdhaynes/Iris/actions/runs/47286274092) pending behind full run. No main revision changed by experiment; no production credentials or deploy actions.
- New exact runtime guard reads CI-only manifest and lock root engines, rejects non-exact metadata, mismatched lock and installed Node/npm drift; each command timeout 10s, step timeout 1 minute. Six local self-tests and Python compile passed; exact Git blob ea23904a5d1bc5a097cf49460f605f627ba6381e. Local Node 22.16.0/npm10.9.2 differ from pinned Node22.23.5/npm10.9.9, so full local qualification unavailable. Actual E18 unit log confirms pinned Node and npm, GitHub runner 2.338.2, Ubuntu24.04.5 image 20261129.29.1, Chrome158.0.8127.88 in browser jobs. Exact action.yml inspected for five direct actions plus nested pinned upload-artifact bbbca2ddaa5d8feaa63e36b76fdaad77386f024f: checkout, setup-node, configure-pages, deploy-pages and nested upload-artifact use node24; upload-pages-artifact is composite. DEP0040 punycode warning from setup-node execution remains upstream, not a Node20 deprecation; no unverified action upgrade. Guard runs before audit/tests/installs in every Node job, including stress/live, no changes to production assertions, dependencies or permissions. Hosted runtime guard pending.
- Read-only administrative recheck: branch protection endpoint HTTP403 Resource not accessible by integration; Pages, Actions permissions, workflow defaults and github-pages environment endpoints disallowed by connector; rulesets endpoint returns empty list, which does not prove no other protections. A04/SEC03 remain blocked. No settings mutated.
- D04 moves to pending. All 74 criteria retained. No application source, behavior, data, security architecture, URLs or checkpoint changes. No paid service. Next: inspect completed isolated full and docs-only runs; verify actual hosted runtime guard; credit only satisfied criteria. Production qualification blocked by APP-PWA-001.

## Round 20 measured failure-path results (E19)

| Metric | E18 failed | E19 failed |
|---|---:|---:|
| Commit to workflow creation | 5 s | 6 s |
| Workflow creation to first runner | 4.0 s | 3.9 s |
| First runner to aggregate finish | 174.1 s | 160.3 s |
| Online critical job | 135.3 s | 134.3 s |
| Device critical job | 164.3 s | 152.4 s |
| Unit job | 40.0 s | 51.4 s |
| Packaging / deployment | Skipped | Skipped |
| Commit to verified publication | Not published | Not published |
| Approximate runner consumption | 929.5 s | 937.0 s |
| Warm cache hits | 8/8 | 8/8; clean install 0.683–1.780 s |

Initial start spread 1.5s. E3 cold install 1.063–2.852s. Optional full/skip experiment separately accounted: 575.830s vs 8.137s, saving 567.693s. No controlled successful publication improvement claimed.

## Round 20 changes / verification boundary

- E19 [production #92](https://github.com/marcusdhaynes/Iris/actions/runs/47286698148): exact Node22.23.5/npm10.9.9 preflight passed in all nine executed Node jobs; six toolchain and seven classifier tests, 313 Node tests, zero npm audit vulnerabilities, eight warm hits, PCM20. Original browser suites pass; APP-PWA-001 again rejects production. [Full optional stress #2](https://github.com/marcusdhaynes/Iris/actions/runs/47286166773) plan full 1.585s; online 271.342s, device 271.121s, PCM 31.782s (40/20 cases, three 20-pulse trials all passed); sum 575.830s. [Documentation-only #3](https://github.com/marcusdhaynes/Iris/actions/runs/47286274092) [plan job](https://github.com/marcusdhaynes/Iris/actions/runs/47286274092/job/144885316852) docs-only, matrix skipped; 8.137s consumption, reduction 567.693s (98.59%) versus full, separate from main. Docs-only run created 07:04:28, started 07:08:27.972, full last job ended 07:08:20.531, confirming serialized scheduling without cancellation. Different workload by design, not faster full execution. S06 verified for sole static-web platform optional scheduling; no main gate skipped. D04 verified exact runtime enforcement, immutable action runtime audit and documented upstream warning; no safe upgrade demonstrated needed for DEP0040; live job still skipped and upstream warning remains documented. Q03 remains pending coalescing test.
- Added bounded read-only Git history credential signature scanner and dedicated isolated workflow, contents:read only, full fetched history, no publication action. Five local self-tests passed (including real temporary Git repository with deleted credential fixture and duplicate blob), Python compile passed; exact Git blob 7741dccbb92d23293305774e5027a0bdfd3f3029. Scans unique reachable blobs from fetched refs, not unreachable/reflog/remote hidden objects. Five signature families; outputs counts, blob IDs and rule names only, never matched bytes. Rejects shallow/incomplete inventory, object and byte budget excess (100000 objects, 16 MiB individual, 256 MiB cumulative) and candidate matches; candidates require private review, not presumed active credentials. Mandatory unit only tests helper; separate branch audit actual history pending. No authentication, RLS, production permissions, data or application code modified. No claim of comprehensive vulnerability clearance.
- S06 and D04 verified; SEC04 moves to pending. All 74 criteria retained. No application code, behavior, interface, data, security architecture, URLs or checkpoints changed. No new paid service. Next: inspect actual history scan, classify candidates privately and evaluate permission/integrity regression and remaining production blockers.

## Round 21 measured failure-path results (E20)

| Metric | E19 failed | E20 failed |
|---|---:|---:|
| Commit to workflow creation | 6 s | 4 s |
| Workflow creation to first runner | 3.9 s | 4.7 s |
| First runner to aggregate finish | 160.3 s | 163.7 s |
| Online critical job | 134.3 s | 140.4 s |
| Device critical job | 152.4 s | 155.9 s |
| Unit job | 51.4 s | 43.4 s |
| Packaging / deployment | Skipped | Skipped |
| Commit to verified publication | Not published | Not published |
| Approximate runner consumption | 937.0 s | 964.3 s |
| Warm cache hits | 8/8 | 8/8; clean install 0.737–2.590 s |

E20 first runner 07:52:43.660, aggregate finish 07:55:27.358 UTC. Historical E3 cold install 1.063–2.852s; no comparable new successful publication. Actual independent history audit job 2.578s, coalescing A spans 31.015 and 38.429s, B zero jobs. E5 historical artifact 100948 ZIP bytes (metadata digest) and live 56 URLs reverified twice. No new publication.

## Sprint A register reconciliation and implementation

E20 [production #93](https://github.com/marcusdhaynes/Iris/actions/runs/47292757133): 313 Node, five scanner, six toolchain, seven classifier, previous archive/metadata/download/live/head tests pass; zero npm audit vulnerabilities, eight warm hits, all original browser suites and PCM20 pass. [Layout](https://github.com/marcusdhaynes/Iris/actions/runs/47292757133/job/144904866904) actual 40-request duplicate InvalidStateError and 39-request control repeated, gate fails and deploy/live skipped. [History audit](https://github.com/marcusdhaynes/Iris/actions/runs/47292764853/job/144904891450) actual 556 unique fetched reachable blobs, 7,776,132 bytes, zero credential signatures, 5/5 self-tests. Coalescing: [active A](https://github.com/marcusdhaynes/Iris/actions/runs/47295246582/job/144913078022) submitted 08:10:33, runner 08:10:38.456–08:11:09.471; [superseded B](https://github.com/marcusdhaynes/Iris/actions/runs/47295251731) submitted 08:10:35, cancelled 08:10:39, zero allocated jobs; [latest A](https://github.com/marcusdhaynes/Iris/actions/runs/47295257289/job/144913381226) submitted 08:10:38, runner 08:11:15.683–08:11:54.112. Both A jobs succeeded including actual stale/non-main rejection, archive 31 exact files, inner tar SHA-256 174522077a1f8de9cfbccc26e869857589222d93061270bae99be3042fab4a6a, and public 56 URL checks for E5. No production write. Isolated group matches production serialization policy but is not a production collision test.

Historical cancelled workflows 47037489810 (Device First 19/20, 04:50:51.759; explicit cancellation 04:50:56.126, successor 47038214230 created 04:50:42), 47040366734 (Account 9/20, 05:21:15.948; explicit cancellation 05:21:17.697, successor 47041934939 created 05:21:04), 47237079996 (cancelled serial browser, successor E0 created 00:40:51 before run updated 00:41:57) all exact historical workflows cancel-in-progress:true, group iris-pages; evidence supports supersession rather than demonstrated hang; exact actor/initiator not exposed. Repeated hosted runner allocation spreads 1.10–263.2s and independent suite spans documented. Historical fallback 47041934939 job 144032271938 exact test blob 87d4b4efb53aceeac227415f57c64de5e88b41ef asserted ack>0 immediately after UI readiness; later baseline had bounded readiness polling before same assertion. The historical two PCM lanes inactive with reference 20 and one match against older source; exact initiating transition unavailable; F01 remains open.

E20 eight browser/PCM checkout-to-setup observed 0.772–3.926s, npm ci 0.737–2.590s (8 warm hits); total checkout-to-setup 14.682s and install 10.449s. Independent runner checkout/install supplies each exact revision and isolated dependencies; no duplicate compilation or artifact upload. Avoided five unused server startups and actual 567.693 runner seconds for optional docs-only (E19); introducing another shared install/package/transfer stage would add prerequisite/transfer overhead with no demonstrated net benefit for these small warm installs. Keep isolated cached installs; no claim global optimality.

Read-only connected Supabase project matched application shared backend host in web/somniel-identity.mjs. Actual advisor and pg_catalog metadata queried 2026-12-04 08:12–08:13 UTC; 18 relevant tables across app_iris and public Iris/Somniel scope, all 18 RLS enabled, zero anonymous SELECT or INSERT/UPDATE/DELETE grants. Five public Iris tables authenticated ownership policies; shared username policies distinguish anonymous auth. 12 informational no-policy findings (eight app_iris and four shared public tables); no other matching advisor findings returned. Reviewed catalog metadata only, no row data, auth mutations, schema or permission changes. This is scoped security scanning and configuration review, not live two-user authorization, proof of real call backend reachability, or guarantee of all vulnerabilities. Advisor information: https://supabase.com/docs/guides/database/database-linter?lint=0008_rls_enabled_no_policy. GitHub administrative branch/Pages/environment protections remain inaccessible (previous 403); separate SEC03/A04.

Batch: existing fallback test now uses explicitly awaited strict two-lane readiness predicate (3000ms/50ms, preserves all existing acknowledgement, encrypted frame-length and fast rate assertions); failure logs counts only. Exact local helper and test syntax passed; 11/11 readiness tests (3 new) on Node22.16.0, hashes bb36881df5e17ab87c019bba4dc9cc9bc7e6d352 and d84ebf14c6cc8dbb3740f29ffa0ff5245c6fc8ab. PWA actual update candidate tracked via updatefound, redundant state fails immediately instead of waiting full timeout, existing actual worker, upgrade/offline/reconnect and exact byte assertions unchanged. Added explicitly read-only live-ui mode only to isolated existing rehearsal workflow on ci/rehearsal-live, not mandatory live mode; exact HTML, navigation, profile dialog and no page errors, no login/call/data write; cannot certify PWA or publication. Pinned deploy-pages source at 368f825 shows 600000ms internal timeout, jittered polling, terminal failure/cancel and status backoff, no safe blind create-POST retry. Whole deployment job previously 10m conflicts with action's own 10m plus prior/following steps; set job 30m, step 12m, explicit unchanged internal timeout 600000ms. No retries of creation, no successful duration penalty asserted. Existing verified tar reused for 3 compression proxy trials at 0/1/6/9; byte equality asserted, measure median and bytes; not actual upload ZIP benchmark and no upload option changed. Local changed JS fragments pass syntax, deploy YAML fragment parses; full checkout unavailable, hosted integration pending.

Verified closures A02, F03, S05, T03, Q03, SEC04, RR04. No criteria removed or weakened; all 74 retained. Progress +9.80pp, below 15pp target because actual new qualification and application/administrative blockers remain. No reopened verified requirements based on current evidence.

### Remaining critical dependency matrix

All applicable checks target the sole static web/PWA and existing GitHub Pages distribution; no native release/update mechanism. Browser/physical platform gaps remain. Exact criterion text above is unchanged.

| IDs | Missing evidence / cause | Safest next action |
|---|---|---|
| A04, SEC03 | Admin Pages/Actions/branch/environment/signing visibility; branch protection 403 and unsupported settings endpoints, rulesets empty not proof | Owner provide read-only settings evidence or authorized admin access; no permission weakening |
| F01 | Historical PCM lanes inactive, older source and raw end counters cannot establish first transition | Controlled historical reproduction if safe; keep current app untouched |
| F05, T04 | New exact bounded fallback/worker instrumentation and timeout coordination not yet hosted; PCM measurement stats wait remains | Harvest actual mandatory #94, inspect failures, audit PCM observation semantics |
| S08, S09 | New compression proxy, early failure and comparable full publication measurements not yet complete | Harvest exact proxy and timing evidence; controlled cold/warm and successful production only after gate resolves |
| P05, L04, L05 | APP-PWA-001 duplicate precache causes actual worker install failure; other browsers/physical offline and real state unverified | Explicit separate authorization for minimal application fix, then full unmodified acceptance tests; additional supported engines/devices |
| T05, AP03 | Fixture tests not real external call/OAuth/account authorization; state and offline preservation | Authorized isolated test identities and devices, no real user-data writes; repeat offline/reconnect after defect repair |
| T07, AP05, RR05 | Repeated comprehensive current production, preservation and final gate not passed | Complete remaining requirements, repeat full publication and live verification, compare cumulative diff/checkpoints |
| R03, R07 | Upstream actual deployment service outage/recovery not exercised; action POST unsafe to retry blindly; internal poll timeout budget fixed | Inspect pinned action tests and hosted new path; use non-mutating fault rehearsal and valid new publication only after PWA gate |
| Q04, Q05 | Actual production stale/collision scenario not exercised; isolated coalescing proves policy only | Controlled production-safe test after gate resolves; never overwrite known-good |
| L03 | Independent live UI smoke on existing byte-equivalent release pending | Read-only isolated rehearsal-live; does not qualify current worker/publication |
| AP04 | Full local checkout unavailable, candidate local fragments and exact helper passed; hosted qualification needed | Harvest #94 and independent smoke, verify all diff and runtime evidence |

Preserve exact web tree 0452829b1abaa8ccce914e6aad73c8f0cc3eb590 and all original checkpoints; no application, behavior, interface, production data, permissions, distribution or paid provider edits. New isolated branch only for read-only smoke. Final 15pp target not a scoring quota.

## Sprint B / Round 22 measured failure-path evidence (E21)

| Metric | E20 | E21 |
|---|---:|---:|
| Commit to workflow creation | 4s | 15s |
| Workflow creation to first runner | 4.7s | 26.0s |
| First runner to aggregate finish | 163.7s | 390.0s |
| Online critical job | 140.4s | 147.2s |
| Device critical job | 155.9s | 149.7s |
| Unit job | 43.4s | 49.9s |
| Layout job | 115.5s | 86.9s |
| Packaging / deployment | Skipped | Skipped |
| Commit to verified publication | Not published | Not published |
| Approximate runner consumption | 964.3s | 931.9s |
| Warm browser/PCM installs | 0.737–2.590s | 0.747–1.837s |

E21 runner allocation spread ~235s; scheduling variation dominates elapsed time. Independent live UI 43.655s separately. Compression proxy verified; actual transfer/paired cache experiment pending. No new publication claimed.

E21 [mandatory #94](https://github.com/marcusdhaynes/Iris/actions/runs/47297536305) all original browser tests and PCM 20 passed; [unit](https://github.com/marcusdhaynes/Iris/actions/runs/47297536305/job/144920675871) 316/316 Node, previous Python tests, registry/cache recovery, zero npm audit vulnerabilities, archive compression proxy verified 368640 byte tar, levels 0/1/6/9: 368693/120811/101108/100728 bytes and medians 0.298/3.078/8.090/10.299ms, all decompression byte-equal. [Fallback](https://github.com/marcusdhaynes/Iris/actions/runs/47297536305/job/144920676290) both 3/3 pass. [Layout](https://github.com/marcusdhaynes/Iris/actions/runs/47297536305/job/144920676455) prior duplicate exact 40 rejected/39 unique passes; actual update redundant 2.546s after diagnostic instead of full 30s wait; original layout passes, aggregate fails, deploy/live skipped. [Independent live UI](https://github.com/marcusdhaynes/Iris/actions/runs/47297545679/job/144920707768) actual public exact HTML, navigation, account overlay, no page errors passed; not worker or new publication qualification.

E21 exact fixture source reviewed: browser.mjs 5ea85b8 and adaptive-layout.mjs 93f3de2 exercise loopback UI/viewport; direct-call.mjs b619bde uses fake media and actual local RTCPeerConnection, not physical audio; oauth-popup.mjs 5f86805 routes public origin and configured API including number options/device/message/presence/voice, synthetic OAuth return via iris-oauth-relay.fixture.mjs; online-voice.mjs 7965e5c routes public origin and API including synthetic HTTPS audio, device, messages, ICE exchange, account and OAuth; actual local RTP/ICE and fake media, configured relay assertion not public relay connectivity. PCM benchmark uses actual Chromium local data channels plus generated pulse clock. PWA local test uses synthetic prior worker, exact current worker, loopback only. npm recovery fixtures exercise actual local HTTP/cache; Pages byte/download rehearsals and E21 live UI are real external read-only checks. E20 read-only Supabase metadata/advisors are real configuration evidence, not real two-user authentication/calls. This completes T05 fixture/external-dependency inventory and separation; actual physical devices/real external user authorization, calls and offline update remain P05/AP03/L04/L05, no fabricated integration coverage.

Sprint B batched changes: test-only PCM observation now follows actual audio clock t+5.4 (same scheduled observation window) and awaits stats MessagePort event with 1s bound, rather than fixed 50ms stats wait. Existing reference/pair 20 assertions and output fields unchanged. Exact local helper/test hashes 525d21eb3fa87544614c6ac1fc5d8b201f61f8cd and eda662044b61aa73b4e35ecc2081d1c6882f5a27, 5/5 local Node22.16 tests (actual MessageChannel, stalled clock, missing response, listener cleanup), both node --check pass. Historical comparison script c7eab881a0ba80efab5c1bdae079d5a509202e6b node --check passes; actual old/current blob execution pending. Added existing read-only rehearsal branch ci/rehearsal-sprint, no Pages/OIDC write access, exact old historical modules extracted only to temp storage and hash-checked, deterministic injected underrun/capture/capacity comparison, no historic first-transition claim. Two paired actual cold/warm installs using isolated caches on same runner; exact verified tar uploaded under three diagnostic names with immutable official nested upload action levels 0/6/9 and 1-day retention, downloaded and byte-compared; never used for deployment. Independent Firefox/WebKit read-only live UI diagnostics via locked Playwright, separate fail-fast:false matrix, only live-ui can choose engine, mandatory Chromium checks remain. Full local checkout DNS unavailable, new hosted experiments pending. No application, security, database, distribution, checkpoint or mandatory production gate edits.

Closed L03 and T05; no reopened criteria, all 74 retained. Remaining 19 applicable tasks: A04/SEC03 blocked admin visibility; L04/L05 blocked exact worker defect; F01 historical mechanism comparison pending; F05/T04 new hosted observation pending; S08/S09 actual transfer and paired cold/warm measurements pending, successful publication still unavailable; P05 browser diagnostics pending and offline/physical devices blocked; T07/AP05/RR05 final comprehensive repeated qualification; R03/R07 real upstream deployment recovery; Q04/Q05 production-specific overlap/collision qualification; AP03 actual user-state preservation; AP04 new hosted integration. 15pp target not met: no credit for unexecuted qualification, explicit zero-application-edit boundary, no administrative permission escalation. Prior detailed dependency matrix retained.

## Round 23 actual harvest and finite execution ledger

E22 [main #95](https://github.com/marcusdhaynes/Iris/actions/runs/47300566326): 321/321 Node tests, prior Python and cache/registry fault tests, zero audit vulnerabilities, original browser suites and PCM20 pass. [PCM](https://github.com/marcusdhaynes/Iris/actions/runs/47300566326/job/144930771733) actual observation change preserves all 20 pulse matches; [unit](https://github.com/marcusdhaynes/Iris/actions/runs/47300566326/job/144930772049) 321/321. [Layout](https://github.com/marcusdhaynes/Iris/actions/runs/47300566326/job/144930772079) 40 exact duplicate requests rejected; 39 unique control succeeds; actual worker redundant; original layout passed, aggregate failed and deploy/live skipped. [History/performance](https://github.com/marcusdhaynes/Iris/actions/runs/47300578782/job/144930810808) exact historical 2fb31a/2a32cf2 blobs injected underrun confirms coupled capture shutdown and receive cooldown ignoring capacity respectively; unchanged current 1e5323f keeps capture and capacity-aware receive, then recovers; classify historical 20-pulse assertion failures as application mechanism, not CI instability (first historic triggering event not claimed). Observation helper 5/5. Paired exact locked npm ci on same runner (cold/warm): 1.179/0.553s and 0.638/0.545s; empty isolated caches; mean 0.9085/0.549s, 39.57% reduction. Verified tar 368640 bytes; actual artifact level 0 ID 15823848784 368778 bytes digest 5d913243678b872b9902aa829ee874c76d6669caa8e7772496705684127fd3d5, level 6 ID 15823863791 101583 bytes digest 326489f557e95b85a82b20d16f1f227431b03270161d16e02c6299084ade3769, level 9 ID 15823368922 101263 bytes digest ab0512dc04d37983cb778f24c668a59123312bfc526c8f733880e42a639552a0. All downloaded and byte-equal, each 31 files manifest 5c02906511fb86d97ab3e1f656e2346fb29ab4fc5d879c028dc747b65ddd0df4; download 0.733/0.715/0.661s. Default level 6 saves 72.45% vs 0; level 9 only 320 bytes smaller; retain pinned official uploader defaults. No rebuild/re-download of already verified artifacts. Sole static web target, Ubuntu hosted runner compatible with existing pipeline and all tests; no compiler/native SDK or justified paid/different runner. Actual [Firefox](https://github.com/marcusdhaynes/Iris/actions/runs/47300578782/job/144930811250) 142.0.1 passes live UI. [WebKit](https://github.com/marcusdhaynes/Iris/actions/runs/47300578782/job/144930811363) 26.0 installs/launches, exact live HTML/root passes, fails navigation assertion because actual innerText 'Connect\n' vs expected 'Connect'; application app.mjs sets exact data-module and aria-current. Whitespace is test normalization difference, not proven product defect. Existing real PWA failure remains APP-PWA-001.

Reconcile Q04/Q05 on original controlled, non-destructive acceptance clause (no real production collision demanded). Actual E20 three-run isolated group with identical cancel-in-progress:false semantics protected running and latest job, cancelled obsolete pending before runner allocation; E14 manual failed-job rerun uses same check_publication guard; actual old/non-main rejected and current accepted, real prior 31-file artifact/56 URL bytes unchanged twice. Production exact same serialization policy, single deploy writer needs mandatory aggregate, predeploy exact head guard and run-scoped immutable artifact, no competing release platform. This combination proves stale manual/overlap rejection under actual configuration without intentionally disrupting production. No actual overlapping production publish claimed. Prior register imposed unnecessarily stronger actual production collision condition; original criterion unchanged.

S09 existing successful comparable E2/E3/E4 exact application tree, same sharded case scope, actual E3 cold and E4 warm installs, queue (3.7/4.6s E3/E4), runner-to-gate (201.4/180.7s), package/upload (1.27/0.85s), Pages (5.47/5.23s), commit-to-live (234.1/208.9s), runner consumption (963.6/938.0s); E0 baseline commit-to-live 624.1s, runner-to-live 364.8s; E2 201.4/192.8s; conditions differ dispatch and added validation. E22 paired cache measurement and actual artifact transfer complete all original measurement dimensions. Latest publication remains blocked separately, no new successful comparison claimed.

E22 main commit to creation 70s, initial queue 3.9s, first runner to aggregate 170.7s, online critical 145.4s, device 160.1s, unit 51.8s, layout 90.2s, approximate runner consumption 961.5s, eight warm installs 0.940–1.847s. Packaging/deployment skipped, not published. E21 aggregate 390.0s, consumption 931.949s. Separate diagnostic jobs 12.282s history/perf, 27.276s Firefox, 48.619s WebKit. These are observed timings, not controlled full-workflow gains.

Candidate-only targeted correction: test nav exact label ignores only outer whitespace, adds unique active count, visible active button and exact data-module identity; prior click and exact HTML/dialog assertions retained. Local six label normalization checks passed (three valid, three wrong/internal whitespace rejected); full local browser unavailable. Existing rehearsal workflow adds ci/rehearsal-final targeted WebKit and pinned deploy action isolated recovery checks, not re-running already passed Firefox/history/performance. Exact upstream source blob b3eea6818a915b3daf27582cd55740d913adc859 at immutable 368f825; test VM injects only context/API/clock, no network mutation or credentials, six cases: transient status+503 recovery, permanent content rejection, timeout cancellation, error budget cancellation, creation 403 and 500 no unsafe duplicate POST. Local node --check passed exact fixture blob d27d32ce43d871a538ab36628efb7ffa628ac2c9. Hosted verification pending. No change to production workflow, app, database, distribution, checkpoints or permission semantics. Candidate not integrated until WebKit/recovery results harvested.

### Ranked outstanding execution queue (original criteria, no scoring changes)

| Priority | ID | Completed sub-check | Remaining acceptance clauses / next action | Weight pp | Dependency |
|---|---|---|---|---:|---|
| 1 | F05 | Prior deterministic infra fixes and hosted PCM readiness pass | Verify WebKit test correction and recovery fault rehearsal; protected app defect separately recorded | 2.50 | Candidate targeted jobs |
| 1 | R03 | Network/registry/guard/artifact/live classified faults verified | Exercise exact pinned deployment state machine with transient/permanent faults and no duplicate create | 1.428571 | Candidate targeted recovery |
| 1 | R07 | Actual artifact/live readback and verifier fault tests | Same deployment state machine timeout and error recovery | 1.428571 | Candidate targeted recovery |
| 1 | AP04 | Exact prior changes hosted and local helper checks, full cumulative diff | Verify targeted corrected tests, inspect candidate diff and promote then qualify integration | 1.00 | Candidate jobs |
| 2 | P05 | Chromium viewport and live, Firefox live, WebKit launch | Corrected WebKit navigation; actual offline lifecycle; supported physical-device smoke where feasible | 2.50 | Candidate WebKit then APP-PWA-001 |
| 2 | AP03 | No DB mutation, actual RLS metadata, unchanged source/URL, local initial preferences | Actual online/offline local state preservation where feasible; no production user-data access without consent | 1.00 | APP-PWA-001; state verification |
| 3 | A04 | Repo source and workflow settings reviewed, Supabase metadata | Actual Pages, Actions, environment and branch admin evidence | 1.00 | Owner read-only access |
| 3 | SEC03 | Workflow least privilege, immutable actions, scans | Actual branch/environment/signing/scanning settings evidence | 1.00 | Owner read-only access |
| 3 | L04 | Actual duplicate failure isolated; prior cache preserved | Real new service worker activates, all assets current, old cache removed | 1.00 | APPLICATION CHANGE REQUIRED |
| 3 | L05 | Initial local state and unrelated cache established | Offline/reconnect preserves local identity and preferences; no production data reset | 1.00 | APPLICATION CHANGE REQUIRED |
| 4 | T07 | Repeated original, sustained and helper checks pass | Repeated comprehensive mandatory qualifying runs after worker fix | 1.428571 | APP-PWA-001 |
| 4 | AP05 | Exact cumulative diff and original regression coverage | Final comprehensive runtime/appearance preservation and checkpoint audit | 1.00 | Mandatory full pass |
| 4 | RR05 | Historical successful deployment/recovery evidence | All applicable criteria, repeated final gate, actual new live output | 1.00 | All remaining tasks |

Direct external blockers: A04/SEC03 administrative 403 and unsupported settings endpoints, prior Supabase alternative resolved only database visibility; request owner read-only evidence for GitHub Settings > Pages, Actions > General, Branches/Rulesets, Environments > github-pages, Code security/signing; never request tokens. L04/L05 APP-PWA-001 duplicate ./account-manager.mjs?v=20261202-shared-view1 in web/sw.js, exact Cache.addAll InvalidStateError and actual worker redundant; request separate minimal deduplication authorization, do not do it under this directive. Direct blocked weight 4.00pp, conditional ceiling 96.00%; additional tasks depend on those blockers. Current headline verified only.

Failure ledger: APP-PWA-001 repeated with identical 40/39 diagnostic, no further workaround or retry. WEBKIT-NAV-001 outer newline only in rendered innerText at navigation assertion, new discriminating test requires one visible active exact label + exact data-module; if still fails inspect actual new assertion, no blind reruns. Historic PCM failures classified. GitHub administrative restrictions already attempted; do not re-query absent access change. New candidate tests are read-only, no actual deploy.

Candidate ledger on ci/rehearsal-final only until qualification; authoritative main E22 (9276b4b) remains unchanged. Candidate parent E22 and exact candidate SHA are identifiable by branch HEAD; no competing register. 19 open parent tasks -> 13; two failed qualification signatures (PWA and WebKit), 2 candidate jobs targeted; no unintegrated qualified code at commit time. Prior rounds did not enumerate clauses independently, so historical open-clause count unavailable; current remaining clauses listed here, parent weights fixed. Next: harvest targeted WebKit/recovery jobs, integrate qualified subset atomically, confirm applicable main qualification without repeating already qualified benchmarks. User superseded fixed three-round/15pp target; no target or ETA.

## Round 23 second harvest and integrated execution ledger (supersedes prior candidate queue)

E23 [candidate 98872ad](https://github.com/marcusdhaynes/Iris/commit/98872ad7b1e923aca63ade90447861b28f23f3ec), [targeted run 47310329159](https://github.com/marcusdhaynes/Iris/actions/runs/47310329159): [deployment recovery job 144963733434](https://github.com/marcusdhaynes/Iris/actions/runs/47310329159/job/144963733434) exact pinned upstream source fetch and blob verification, Node22.23.5/npm10.9.9, all six fault scenarios passed (503/status recovery with one create, permanent content reject, timeout cancel, error budget cancel, 403/500 create fail without repeated POST). [WebKit job 144963733866](https://github.com/marcusdhaynes/Iris/actions/runs/47310329159/job/144963733866) WebKit26.0 exact public HTML, navigation and account overlay passed after edge whitespace correction with stronger active identity/visibility/uniqueness assertions. Both targeted jobs success, unrelated jobs skipped intentionally. Same production action pin and no Pages/OIDC write; controlled isolated tests meet original R03/R07 without real outage. Actual new production invocation remains blocked separately. F05 closes for identified reproducible infra faults, protected app defects retained.

Correction before integration: F01 provisional candidate credit is withdrawn because earlier 47095485718 (7b15f36) exact historical benchmark compares Opus versus 10ms PCM, unlike later 480/256 comparison, and only reports paired=0 without raw lane hits. The two subsequent mechanisms remain proven, but cannot classify this earliest failure from aggregate count. Original F01 remains pending one distinct discriminating read-only replay with exact old source/page/test hashes, actual separate synthetic Opus/PCM hits and observed setActive transitions; no application file modified, no old failure waived. Current historical replay helper locally node --check passed blob 2ed373c56332707e42d320f0b372ac1de7dc636c. If old signature cannot be reproduced or raw evidence remains inconclusive, record archival evidence limitation instead of repeated speculative retries. Existing actual current PCM tests pass.

Integrate exact qualified candidate; only additional PWA test change is an independent online reload state preservation check before actual-worker update. Assert exact captured local identity/preferences after reload, in existing isolated network-blocked loopback context, no real production data or auth; same mandatory worker, offline/reconnect assertions retained. No changes to main production workflow. New targeted historical diagnostic in existing rehearsal workflow only, read-only, one historical branch, no duplicate full stress/transfer/browser checks. Precommit local exact state equality check and helper syntax passed; full local checkout/browser remains unavailable. Main integrated mandatory check still needed for new online state and regression.

| ID | Verified clauses | Missing clauses / next action | Weight pp | Status |
|---|---|---|---:|---|
| F01 | Two historic mechanisms reproduced; exact old failed assertion | One earliest historical diagnostic: separate raw lane hits and active transitions; if inconclusive record evidence limitation | 2.50 | P |
| AP03 | No destructive operations, same URLs, RLS metadata and initial local state | Exact online reload preservation where feasible | 1.00 | P |
| AP04 | Local maximum checks, exact candidate hashes, both targeted jobs passed | Integrated online state and mandatory test execution, historical helper qualification | 1.00 | P |
| A04 | Config/source/runner/external audit | Actual read-only GitHub Pages, Actions, branch/environment admin settings | 1.00 | B |
| SEC03 | Immutable action/least privilege/scan evidence | Actual branch/environment/signing/scanning protections evidence | 1.00 | B |
| P05 | Chromium viewport+live, Firefox and WebKit live UI | Actual offline lifecycle and relevant real-device checks | 2.50 | B |
| L04 | Actual duplicate and redundant worker diagnosed | Actual worker activates/current assets/old cache removed | 1.00 | B |
| L05 | Initial local state and sentinel preserved before upgrade | Offline and reconnect state preservation | 1.00 | B |
| T07 | Repeated original/sustained cases, 321 Node, three engines | Repeated comprehensive mandatory qualification | 1.428571 | B |
| AP05 | Unchanged app tree, repeated original functional/layout | Final comprehensive behavior/appearance preservation | 1.00 | B |
| RR05 | Historical publication/rollback, recovery and artifact evidence | All applicable tasks complete, final gate and actual new live output | 1.00 | B |

All 74 unchanged criteria; original prior E22 score 73.04%, verified 85.57%, delta +12.54pp. Direct blocked weight 4.00pp, including dependent blocked tasks total 9.93pp, conditional ceiling 90.07% (not achieved), pending weight 4.50pp. Pending F01/AP03/AP04 only. Candidate temporary F01 V rescinded before main promotion, no earlier main-verified criterion reopened. WebKit failure signature resolved. Application PWA and administrative blockers unchanged. Earliest PCM failure signature outstanding. 19 open original parent tasks -> 11; earlier rounds lacked comparable acceptance-clause counts, so report parent backlog and explicit remaining clauses without invented history. Candidate 98872ad verified subset integrated into main descendant; exact source and workflow changes verified except new independent online reload/historical diagnostic. Next action harvest actual integrated mandatory and isolated historical job, no repeated unchanged APP-PWA-001 workaround. Main publication gate unchanged; no deployment to a different target.

## Round 23 latest continuation ledger (supersedes earlier queues)

E24 [integrated commit 9a3b1ca](https://github.com/marcusdhaynes/Iris/commit/9a3b1ca5397efd7cac68a2a5539852f86fc218e1), [mandatory #96](https://github.com/marcusdhaynes/Iris/actions/runs/47311708181): [layout 144968467113](https://github.com/marcusdhaynes/Iris/actions/runs/47311708181/job/144968467113) PASS isolated online reload preserved exact local identity and protection preferences, then actual duplicate worker failure unchanged; [unit 144968467137](https://github.com/marcusdhaynes/Iris/actions/runs/47311708181/job/144968467137) 321/321, zero vulnerabilities; PCM 20/20; all original other browser suites passed. Aggregate rejects; deploy/live skipped. Exact main source/tree unchanged. AP03 verified feasible state preservation without production mutations, offline remains separately L05. AP04 verified max local checks, exact candidate hashes, both targeted hosted checks, integrated tests and full diff; app defect remains separately blocked. API job timings (second precision): first 09:59:53, aggregate ends 10:02:47, elapsed 174s; approx runner consumption 40+86+45+112+144+73+157+149+164+5=975s; packaging/deploy skipped. [Historical replay](https://github.com/marcusdhaynes/Iris/actions/runs/47311743894/job/144968585256) exact old source, Chrome158.0.8127.88, 20 reference and 20 PCM detections, zero Opus detections, zero paired; both PCM lanes activated, open, received792, zero drops, deactivated on final cleanup; no page errors. Original assertion failed as expected, diagnostic result NOT a passing historical benchmark. Earliest signature now reproduced and isolated to Opus comparator path, not PCM. One new discriminating experiment tests actual inbound RTP and a test-only audio sink control; no historical or current application code modified. If it does not establish cause, record remaining archival limitation, no further equivalent retries. Local comparator helper node --check passed blob 0ef34c69c225c32f41bbbfe0465cfcefd90220fe.

Closed AP03/AP04 on integrated E24. Only F01 pending (2.50pp). A04/SEC03 direct admin blockers 2pp; APP-PWA-001 direct L04/L05 2pp; dependent P05/T07/AP05/RR05 5.928571pp; total external/dependent blocked 9.93pp, conditional ceiling 90.07%. Main E24 at 85.57% recorded before actual completed integrated results; this branch ledger is authoritative continuation for 87.57% verified, no new main push solely for docs/diagnostic while existing app defect guarantees mandatory failure. Current branch candidate exact relevant inputs same as E24; only historical diagnostic and CI documentation differ. No competing record; reconcile into main at next necessary integration, with exact results. Remaining backlog nine original tasks, 8 blocked, 1 pending. Next harvest targeted ci/rehearsal-history run for F01. If control confirms comparator, classify source versus test failure and close; if not, report exact evidence and no speculative retries. No actual app or data changes.

## Final comparator correction

[Controlled comparator run 47312995949](https://github.com/marcusdhaynes/Iris/actions/runs/47312995949/job/144972821248) reproduced original comparator signature and restored Opus with the audio sink: baseline 20 reference, PCM20, Opus0, 419 inbound RTP packets, 0 samples, 0 energy; control 20 reference, PCM20, Opus20, 421 packets, 370080 samples, sink played, zero page errors in both. Actual diagnostic failed only because the added assertion incorrectly required baseline samples>0 along with packets>0, conflating packet arrival with rendered samples. Corrected diagnostic now independently asserts inbound packets, baseline zero rendered samples, control positive rendered samples, real played sink, exact baseline Opus0 and control Opus20, PCM20 in both. This is a proven diagnostic assertion correction, not a speculative remedy; no protected app files modified. F01 stays pending until corrected verifier passes.

The existing ci/rehearsal-history branch continues the authoritative ledger. Main 9a3b1ca stays unchanged; no production rerun for historical-only diagnostics. No previously verified criterion reopened. Next: harvest the corrected comparator run; if successful, close F01, then all remaining original requirements depend on application/administrative blockers. Do not repeat the old application failure.

**INCOMPLETE — 87.57%**
