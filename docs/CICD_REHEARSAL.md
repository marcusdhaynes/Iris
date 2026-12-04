# Read-only infrastructure rehearsal

This workflow is strictly independent of production Pages qualification. It runs only on two reserved test branches, ci/rehearsal-a and ci/rehearsal-b, or manual dispatch. It has contents:read and actions:read only, no deploy action, no OIDC or Pages write permission, and a separate serialization group iris-ci-rehearsal. Do not use its result to bypass the actual PWA gate or claim a successful publication.

## Experiment

Push the same immutable infrastructure candidate to both rehearsal branches while no other rehearsal runs are active. Compare workflow and job start/end timestamps to determine whether overlapping runs actually serialized; record any queue delay. A performs actual current-main/stale/non-main guard checks, read-only metadata and download of last-known-good run 47251371480 artifact 15803286010, exact tracked-byte verification, and a read-only public-byte comparison using the unchanged web tree 0452829b1abaa8ccce914e6aad73c8f0cc3eb590. The historical artifact expires 2026-12-05 02:31:02 UTC; after expiry this scenario must fail closed, not silently substitute another artifact. A holds a bounded 25-second window to help observe overlap.

B performs the same actual head guard checks and creates a local tar in runner temporary storage. Attempt 1 intentionally exits 75, simulating an interrupted job. This is not a real runner host outage. Rerun the failed rehearsal job only; attempt 2 must start without the previous temp directory, recreate and verify the archive, and report success. Record actual run/attempt/job IDs and timestamps. No production deployment, release, database or account action is permitted. Preserve original mandatory main workflow unchanged.

## Evidence boundary

Local YAML parse and all four shell syntax checks passed; workflow file Git blob 71e9cd4bc0f1bfd2ab825c9d073d944db4aaf171. Actual rehearsal results remain pending at implementation. Controlled branch-level run overlap tests scheduling mechanics, not the actual production publication lock. The current main guard is executed read-only against actual GitHub head; no artificial deployment or mutation occurs. A fresh retry proves clean job-attempt recovery, not automatic recovery of an actual hosted-runner outage. Score only according to original criteria after evidence is reviewed.
