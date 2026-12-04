# Sustained voice qualification and historical PCM failure audit

## Historical failures, exact source versions

| Workflow | Commit | PCM source blob | Observed result |
|---|---|---|---|
| 47107977147 | 4cbbe339750df651274f6c55f09e01b8f2bcb85b | 2fb31ae28985637823894786a6eda9bf6fb37140 | 20 reference pulses, one matched, both receive lanes inactive at end, received 33/87, zero drops/underruns at end |
| 47104842959 | fe09ae53afc976553bb9b4f9d54ad51d7280b6f8 | 2fb31ae28985637823894786a6eda9bf6fb37140 | 20 reference pulses, one matched, both receive lanes inactive at end, received 39/87, zero drops/underruns at end |
| 47095485718 | 7b15f36afc9cbbb3a6c3c26e57afa0ea2b260a0a | 72b026a8ce79abc7deea37af293329a4274ad91f | zero matched; raw data not available |
| 47133182114 | 790381e43fe6af3d423b2d9d4b0874162607296e | 2a32cf2e13aec8d60f8341213c4da2d3ea73dafb | historical 20-pulse assertion failure |
| 47115302690 | 435d1572c2e4473eff9676b7c05646408aa34acd | 2a32cf2e13aec8d60f8341213c4da2d3ea73dafb | historical 20-pulse assertion failure |

Evidence: [first raw log](https://github.com/marcusdhaynes/Iris/actions/runs/47107977147/job/144258745839), [second raw log](https://github.com/marcusdhaynes/Iris/actions/runs/47104842959/job/144247786952), [zero-match log](https://github.com/marcusdhaynes/Iris/actions/runs/47095485718/job/144215203673). Exact source blobs fetched at each revision. Current unchanged production PCM blob 1e5323ff32e88dd20e072acf3dc6d526ea5944bf differs from all three older blobs. Earlier 2fb31a implementation uses the same good flag for capture/playback and disables quality after >=2 underruns; later 2a32cf2 separates networkGood and receive cooldown; current source adds adaptive queue and atCapacity condition. First two failures show transport channels open but inactive receive lanes and very low received counts, not simply a missing reference pulse or a timing calculation error. End-state counters cannot establish which transition first caused inactivity. Historical source changes predate CI baseline; exact causal mechanism remains unproven. Do not count F01 complete or attribute historical app fixes to this overhaul.

## Independent sustained qualification

New read-only workflow on ci/stress or manual dispatch uses same locked Node/npm dependencies and hosted Chrome, exact unchanged web tree and original tests. The online suite runs all 40 cases in one browser lifetime; device suite runs all 20 in one browser lifetime. These restore the sustained browser lifetime not covered by sharded mandatory production jobs. Experimental PCM runs three independent trials; all must pass and a failure cannot be erased by a later success. This is additional coverage, not a change to application behavior or the mandatory production gate. Three jobs independent, no publish/write permissions, no new service or paid runner. All timeouts bounded and local server cleaned. Local YAML and three shell commands syntax-checked; exact candidate blob 0035a555002cc0a2a2011dfc297c09cb9925affd. Hosted results pending. Existing original full application suites passed #88; actual physical devices, cross-network calls, historic causality and repeated successful production publication still unverified.

## Hosted sustained qualification results

E16 [production #89](https://github.com/marcusdhaynes/Iris/actions/runs/47272494139) original browser suites, 313 Node tests, all mandatory helper tests, zero CI dependency vulnerabilities, 8 warm hits, PCM 20; PWA duplicate reproduced and production blocked. [Sustained #1](https://github.com/marcusdhaynes/Iris/actions/runs/47272531242) all three jobs passed: [40 online](https://github.com/marcusdhaynes/Iris/actions/runs/47272531242/job/144838336485), [20 device](https://github.com/marcusdhaynes/Iris/actions/runs/47272531242/job/144838336145), [3 PCM trials, 60 matched pulses](https://github.com/marcusdhaynes/Iris/actions/runs/47272531242/job/144838336556). Same candidate, Chrome 158.0.8127.88, exact lock, warm caches. Online unsharded 281.804s vs max sharded 156.814s (44.35% less), combined sharded 294.410s (4.47% more runner time); device unsharded 281.094s vs max sharded 166.241s (40.86% less), combined sharded 324.203s (15.34% more runner time). Concurrent hosted observations, not controlled repeated benchmark.

Total sustained job spans 599.548s, accounted separately from production. Historic causal classification remains open, and complete production/PWA qualification is not established by this run.

## Controlled documentation-only scheduling probe

This branch-only commit intentionally changes just this existing CI Markdown file to exercise the optional classifier. It has no effect on application source, dependencies, mandatory qualification or publication. Its outcome must be independently inspected before awarding credit.
