# Iris v2 decorative content channel — held design/reference, not active
Preserve exact native Iris package com.somniel.iris, permanent Android cert and
existing APK Updater, RingService, ActiveCallService, CarrierCallService,
widgets, native mic/auth/defaults/video/update listeners and existing
https://marcusdhaynes.github.io/Iris/ origin/storage. Do not use thin SUR shell:
it removed native capabilities and removed web/native-update.mjs still imported
by app.mjs. Historical exact native 1.0.245 signed update is the fallback.
No native shell, web behavior, workflow, existing feed, release or keys changed.

## Deliberately narrow content scope
The only v2 object is canonical JSON iris-content-v2.json, exact public web
asset and a content-only manifest entrypoint. Two decorative brand glow values
(opaque hex, radius 0–16) can be consumed by a future *compiled* fixed native/
web paint adapter for logo decoration on main index ONLY; never call.html,
permission dialogs, call status/colors, sender messages, account, user theme,
authentication or settings. No remote HTML/JS/CSS/selectors/URLs or bridge
functions; no native APK, service worker, manifest or data migration in feed.
More cosmetic fields require reviewed compiled allowlist. Functional web JS,
call, message, permission, text or native logic changes remain official full
same-signer APK lane; an app-specific signing key alone is not permission to
run arbitrary privileged JS in Iris. No actual consuming client is built here.

## Future protected publication/owner gate
Legacy /Iris/sur/ and existing shared pin remain read-only; validate history
and actual pointer or absent 404, preserve exact bytes even when v2 off.
New /Iris/sur-v2/stable.json, /Iris/sur-v2/objects/, separate history
sur-content-history-v2. Key iris-sur-2026-1; app-specific SPKI
IRIS_SUR_V2_PUBLIC_KEY_B64 must be provisioned and pinned by owner and in the
actual new full native APK. No private key here, no real request/signature,
no production client version selected. Positive signature round trip remains
blocked until approved signer fixture or actual protected authority.
Do not install a replacement thin APK or use the legacy shared root.

Existing main .github/workflows/pages.yml tests and verifies exact uploaded
web artifact and all published bytes, current-main gate, live-browser smoke,
and separate signed native release. Future additive adapter uses verified
same-run web artifact including the one canonical cosmetic object; central
independently discovers approved workflow, exact source SHA, deploy and
live-browser success and immutable qualified artifact ID/digest. Compare
actual public web bytes, not just the current main ref or iris-build label.
Only then emit artifact sur-sign-request-<attempt> with sole request.json,
same transport fields as MeTABolic v2. Central signer policy must explicitly
admit this Iris *content-only* schema (entrypoint JSON, exactly one content
path, no JS); rebuild canonical descriptor from qualified artifact, reject
wrong app/legacy key, enforce monotonic per-app high-water and exact current
main. Raw result results/iris/<source>-<run>-<attempt>-<descriptorSha256>.json
read-only public polling, no cross-repo secret. Verify exact manifest against
own pin and immutable object hashes; stale/missing authority/ambiguous prior
live/history -> fail closed. Compose complete exact ordinary Pages snapshot
plus unchanged legacy history and v2 immutable object/release/pointer; do not
deploy sur/ as a site and do not alter normal website bytes or Android release
workflow. Keep old objects and rollback slots; future atomic client activates
only on next cold launch with no calls/recordings/settings touched, use factory
fallback for any invalid signature/digest/expiry/cap/compatibility. One active
slot per boot, never mixed request fallback; restore previous verified
cosmetics while retaining build floor. New client requires same signed APK
channel and real install/upgrade/module/bridge/call/ring/widget permissions and
data parity verification before feed enable. No real device qualification here.

## Tests
node --test sur/iris-content-v2/contract.test.mjs
Public RFC generator-point P256 pin only; no key generation/private key or real
signing. Pure validation/descriptor/transport/negative signature/history tests,
not online publication, actual production signer or device update evidence.

## Native candidate scope
Only a cold-launch Android cosmetic overlay is staged. The official Iris native shell, call/message bridges, existing permanent APK signer, Android updater, permissions, native JavaScript assets and legacy feed are unchanged. Blank app-specific public pin disables the lane; no signer or publication is activated. No polling when closed; only a six-hour persisted foreground-idle check and stop on call/video or lifecycle transition; a bounded in-flight HTTPS transfer may finish its current read (2-second timeout). No hot reload. Full native behavior cannot be remotely updated. Passing fixture is not official APK/device acceptance. Requalify current main, permanent signer, exact upgrade, data, auth, active/incoming call/video, carrier, notification and widget before any activation.
