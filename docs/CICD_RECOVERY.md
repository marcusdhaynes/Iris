# Iris Pages recovery runbook

Infrastructure-only procedure. The current known-good revision is `065ba86e5ee0411d6d55af27f248be8de72f5825`, qualified by [run 47250322739](https://github.com/marcusdhaynes/Iris/actions/runs/47250322739); artifact 15800480877 (one-day Pages artifact retention; uploaded ZIP metadata SHA-256 fee871bf57dffb6789a60736b9786663025678fe908872e5b6454c32b14704ff; downloaded tar SHA-256 788101fa9061d5c74c4a87897d9358ca9685409945d6c42000ab6346dfd6a491). Consult CICD_COMPLETION.md for newer qualified revisions. Do not reset main, force-push, modify existing rollback checkpoints, clear browser storage, change deployment domains, or change production databases.

## Non-publishing recovery rehearsal

Use a fresh temporary clone or detached worktree of the known-good commit; verify the SHA and inspect its complete web tree. The commit itself is the durable source of the static publication; an expired Pages artifact is not a reason to guess or download arbitrary assets. From a trusted checkout containing the verifier, run the following on Linux (GNU tar), substituting the verified revision and using a fresh temporary directory. The verifier must run from the recovery checkout so git ls-files resolves the correct tree.

```sh
git fetch origin 065ba86e5ee0411d6d55af27f248be8de72f5825
git worktree add --detach /tmp/iris-recovery 065ba86e5ee0411d6d55af27f248be8de72f5825
# Copy tests/verify_pages.py from the trusted infrastructure revision to a separate temporary path.
cd /tmp/iris-recovery
git rev-parse HEAD
tar --sort=name --mtime=@0 --owner=0 --group=0 --numeric-owner --format=gnu --exclude='.[^/]*' -cf /tmp/iris-recovery.tar -C web .
python /tmp/verify_pages.py /tmp/iris-recovery.tar web
sha256sum /tmp/iris-recovery.tar
```

The workflow rehearses two deterministic tar creations of its checked-out web tree, compares them, and verifies all tracked public files. It also downloads the actual Pages artifact and compares every regular file before deploying. The deterministic recovery tar is not required to equal the GitHub-generated ZIP or tar metadata; the public content must match. No archive is extracted by the verifier. The existing published artifact is retained under its existing policy; a separate long-term artifact store has not been provisioned.

## Actual incident recovery

Record failing workflow/job, qualified SHA, live URL and current live checks. Preserve the working deployment if qualification fails. If production is broken, choose a known-good commit with successful mandatory test and live byte evidence. Review a new forward-only recovery commit with the approved application restoration (do not restore application files as part of routine infrastructure work without incident authorization), retain the hardened CI, and run the full mandatory qualification. The existing stale-head guard rejects publication of historical runs; do not bypass it. Confirm the resulting deployment SHA and all public bytes, and independently exercise browser update/offline and application behavior where possible. Record the recovery and remaining issues in the register. Never destructively modify existing checkpoints or production data.

Workflow #77 verified the full 31-file recovery archive and independently downloaded the actual uploaded archive; both content manifests matched sha256:5c02906511fb86d97ab3e1f656e2346fb29ab4fc5d879c028dc747b65ddd0df4. The next mandatory unit job additionally fetches this exact historical revision and verifies a detached worktree reconstruction without publishing. That exact-revision rehearsal remains pending; no intentional production rollback has been performed.
