# Scoped CI/CD security audit — round 11

## Scope and reproducible evidence

Audited the full contents of all 16 cumulatively changed infrastructure files at [E10 d6720e8ea3365226576b7a70094d9edfc067a6f6](https://github.com/marcusdhaynes/Iris/commit/d6720e8ea3365226576b7a70094d9edfc067a6f6), as enumerated by the [baseline-to-E10 comparison](https://github.com/marcusdhaynes/Iris/compare/a93a6a944795c03d4f64f4699e7db1e863864475...d6720e8ea3365226576b7a70094d9edfc067a6f6), and all 31 tracked files under web/. Git tree web SHA 0452829b1abaa8ccce914e6aad73c8f0cc3eb590 remains identical to the original baseline. E5 artifact verification and live comparison independently established the same 31 public file bytes; no newer artifact has been published. The last-known-good workflow was [47251371480](https://github.com/marcusdhaynes/Iris/actions/runs/47251371480). No downloaded archive is claimed to have been rescanned during this round; inspection is of its byte-verified equivalent source tree.

| Audit scope | Result |
|---|---|
| All 31 public files | No matches for PEM private-key headers, common GitHub token prefixes, AWS access-key IDs, Supabase secret-key prefix, or complete literal JWTs |
| All 16 cumulative infrastructure file contents | No matches for the same five high-confidence credential signatures |
| Six authentication/account/application files | Targeted credential-field literal review; one password-related match was a weak-password UI message, not a credential. One existing client publishable-key prefix in somniel-identity.mjs; no service-role/secret key prefix in these files. Public key is not evidence of safe database policies. No credential value printed. |
| Workflow privilege review | Default contents:read; deploy only contents:read, pages:write, id-token:write, actions:read; live-browser contents:read. All checkouts persist-credentials:false. GH_TOKEN scoped to three deploy checks; no literal workflow secret or pull_request_target trigger. Five direct actions pinned to immutable SHAs. |
| Artifact scope | Only web/ uploaded; actual E5 archive entries byte-verified against tracked public files; tests, CI docs, caches and runner credentials not intentionally included |
| CI dependencies | E10 npm audit reports zero vulnerabilities in exact CI lockfile; unit tests and registry failure regression passed |

The candidate adds only a synthetic npm-cache recovery fixture, one mandatory unit step and CI documentation. New fixture uses a temporary test directory/cache and loopback server, no credentials or production data; no permission additions.

## Limitations and next security work

This is a scoped current-tree and changed-file review, not a comprehensive security clearance. Signature scanning can miss arbitrary credentials, encoded secrets or historical leaks; no full Git-history secret scan, external database authorization/RLS test, full application vulnerability scan or actual administrative protections inspection was performed. SEC04 and SEC03 remain unresolved; SEC02 is credited only for completed scoped diff/artifact-content and privilege audit, not a guarantee of zero security defects. No application source, authentication implementation, database policy, permissions configuration or secret was changed.

## Round 20 history audit extension

Added bounded read-only Git history credential signature scanner and dedicated isolated workflow, contents:read only, full fetched history, no publication action. Five local self-tests passed (including real temporary Git repository with deleted credential fixture and duplicate blob), Python compile passed; exact Git blob 7741dccbb92d23293305774e5027a0bdfd3f3029. Scans unique reachable blobs from fetched refs, not unreachable/reflog/remote hidden objects. Five signature families; outputs counts, blob IDs and rule names only, never matched bytes. Rejects shallow/incomplete inventory, object and byte budget excess (100000 objects, 16 MiB individual, 256 MiB cumulative) and candidate matches; candidates require private review, not presumed active credentials. Mandatory unit only tests helper; separate branch audit actual history pending. No authentication, RLS, production permissions, data or application code modified. No claim of comprehensive vulnerability clearance.

Existing npm audit remains zero findings in E19. Administrative settings/RLS and broader security verification remain unavailable. Historical match status is pending; do not print credential values or automatically rewrite history, revoke keys or modify checkpoints.
