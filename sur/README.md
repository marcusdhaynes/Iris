# Iris SUR uniform container (additive sur/** ONLY — existing shell/updater untouched)

Live-read 2026-12-21: marcusdhaynes/Iris main eb212b7, no sur/ on main.
Identity preserved: Android applicationId + desktop identifier + iOS bundle id
all `com.somniel.iris`. CI artifacts UNSIGNED — cannot install over Marcus's
signed install, cannot disturb the pending 1.0.177 single-click test.
Signing with the permanent cert, versionCode > installed (1.0.245 line), and
any release are separate approved gates. NOTHING here publishes a release.
`web/native-update.mjs` (existing updater hook) and `web/sw.js` are excluded
from the bundle and asserted absent in every artifact verify.

Bundle = web/ as-is (prepare.sh), schema-2, pin somniel-sur-2026-1, unsigned
in CI. Manifest PROPOSED https://marcusdhaynes.github.io/Iris/sur/stable.json
(not live; hosting/ETag parent gate). Icon placeholder — replace before release.

## Bridges done (code; device-unverified)
Android (WebView/Chromium): getUserMedia permission mapping to runtime
RECORD_AUDIO/CAMERA (deny if ungranted, origin-locked), WebRTC in secure
https://iris.sur context, tel/sms/mailto intent handoff (ACTION_DIAL/SENDTO,
never auto-dial), notifications + full-screen incoming-call notification,
ringtone/vibrate, foreground CallService (mic|camera) + MODE_IN_COMMUNICATION
+ keep-screen-on during calls, audio routing speaker/earpiece/bluetooth/wired
(API31+ communication-device, older SCO/speakerphone), deep links
iris:// + com.somniel.iris://, file chooser. Bridge removed off-origin (OAuth).
Desktop Tauri: tel/sms/mailto OS-handler handoff commands; audio route
honestly OS-owned. WebRTC: WebView2/WKWebView expected, Linux WebKitGTK
getUserMedia commonly unavailable — verify, don't claim.
iOS Swift/WKWebView: media-capture delegate gated on AV authorization,
tel/sms handoff, local notifications, deep-link scheme, CallKit provider +
PushKit VoIP registration/reporting skeleton, AVAudioSession voiceChat +
speaker override, mic/camera usage strings, voip/audio background modes.

## Impossible / not claimed here
- Carrier dialer / default-phone role / InCallService / ConnectionService:
  existing Android shell keeps those; this container does NOT replace it
  until Marcus's 1.0.177 test + parity decision. Widgets/RingService of the
  existing shell likewise not in the thin container.
- iOS VoIP push delivery: needs Apple $99/yr, APNs key + push server, review.
  Token registration only; incoming rings only while app alive until then.
- iOS downloaded code: 2.5.2 content-only (SurUpdater), no silent native code.
- Background WebRTC survival, echo cancellation, Bluetooth SCO quality:
  device tests required on Marcus's phone. blob: download bridge absent
  (inherited gap). Desktop health/rollback TODO inherited from Pheme.
- E2EE/private network: gated off upstream, not claimed. No call recording
  bridge added. Messages/keys never bundled; secret scan in bundle builder.

## Ship gates
1. Marcus 1.0.177 single-click test completes; existing updater untouched.
2. CI green on sur-containers (bundle/Android/desktop x3/iOS-unsigned).
3. Device test: call audio both ways, background, Bluetooth, incoming ring.
4. Signing/versionCode/hosting decisions before any installable artifact.
