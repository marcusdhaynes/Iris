# Read-only infrastructure rehearsal

This workflow is strictly independent of production Pages qualification. It runs only on two reserved test branches, ci/rehearsal-a and ci/rehearsal-b, or manual dispatch. It has contents:read and actions:read only, no deploy action, no OIDC or Pages write permission, and a separate serialization group iris-ci-rehearsal. Do not use its result to bypass the actual PWA gate or claim a successful publication.

## Experiment

Push the same immutable infrastructure candidate to both rehearsal branches while no other rehearsal runs are active. Compare workflow and job start/end timestamps to determine whether overlapping runs actually serialized; record any queue delay. A performs actual current-main/stale/non-main guard checks, read-only metadata and download of last-known-good run 47251371480 artifact 15803286010, exact tracked-byte verification, and a read-only public-byte comparison using the unchanged web tree 0452829b1abaa8ccce914e6aad73c8f0cc3eb590. The historical artifact expires 2026-12-05 02:31:02 UTC; after expiry this scenario must fail closed, not silently substitute another artifact. A holds a bounded 25-second window to help observe overlap.

B performs the same actual head guard checks and creates a local tar in runner temporary storage. Attempt 1 intentionally exits 75, simulating an interrupted job. This is not a real runner host outage. Rerun the failed rehearsal job only; attempt 2 must start without the previous temp directory, recreate and verify the archive, and report success. Record actual run/attempt/job IDs and timestamps. No production deployment, release, database or account action is permitted. Preserve original mandatory main workflow unchanged.

## Evidence boundary

Local YAML parse and all four shell syntax checks passed; workflow file Git blob 71e9cd4bc0f1bfd2ab825c9d073d944db4aaf171. Actual rehearsal results remain pending at implementation. Controlled branch-level run overlap tests scheduling mechanics, not the actual production publication lock. The current main guard is executed read-only against actual GitHub head; no artificial deployment or mutation occurs. A fresh retry proves clean job-attempt recovery, not automatic recovery of an actual hosted-runner outage. Score only according to original criteria after evidence is reviewed.

## Verified round 15 results (E14)

- [A, run 47270055273, job 144830177662](https://github.com/marcusdhaynes/Iris/actions/runs/47270055273/job/144830177662): success, real current main accepted, actual stale E5 and non-main rejected. Artifact 15803286010 metadata accepted, 100948 bytes, ZIP metadata SHA-256 f6d0d9df0ef99d2407a140244a2ca39cf08da6704027dbc15af6f140952b4989; downloaded inner tar SHA-256 174522077a1f8de9cfbccc26e869857589222d93061270bae99be3042fab4a6a; 31 archive files, manifest 5c02906511fb86d97ab3e1f656e2346fb29ab4fc5d879c028dc747b65ddd0df4. Live verified 31 public files and 56 URLs for E5; no deployment. Outer ZIP digest was metadata, not independently rehashed.
- A submitted 04:55:20 UTC, B submitted 04:55:23 UTC. A job log span 04:55:36.936–04:56:06.297 (29.361s); B starts 04:56:10.996 (4.699s after A finishes). [B attempt 1](https://github.com/marcusdhaynes/Iris/actions/runs/47270061351/job/144830480576) intentional exit 75 at 04:56:20.709, log end 04:56:20.858. No job overlap; isolated group serialized. B queue-to-runner 47.996s. Not actual production lock test.
- [B attempt 2 job 144831194476](https://github.com/marcusdhaynes/Iris/actions/runs/47270061351/job/144831194476): failed-job-only rerun requested and passed. Log span 04:58:05.553–04:58:16.749, clean temporary path, actual current/stale/non-main guard checks, reconstructed exact 31-file archive and same manifest. Actual clean job-attempt recovery from deliberate failure, not a real runner host outage or automatic recovery. No production deployment or write.
- Total rehearsal runner log spans approximately 50.42s (A and B attempts 1 and 2). No publication or application modification. Historical artifact retention remains time-limited; do not claim indefinite download availability.

## Sprint A coalescing probe

Branch-only documentation marker for the latest pending rehearsal; no production change.
