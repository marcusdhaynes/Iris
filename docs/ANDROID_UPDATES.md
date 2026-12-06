# Iris direct Android distribution

Application ID: com.somniel.iris (first native Android build). Android 12+; target 36. The app bundles the qualified Iris web assets using an HTTPS WebView asset loader, with a main-frame, origin-restricted native update bridge. Existing +0 routing is unchanged.

Open: checks every 30 seconds, and immediately on resume or Update Now (You > Updates). Android schedules a network-constrained 15-minute background check, which may run later due to battery/Doze/force-stop. No Play dependency. If Android requires unknown-source permission, the first manual Update Now opens the system permission screen. Android can still require a package confirmation; Iris does not bypass it. No download/install confirmation is required when the OS allows self-updates. Updates are held until active calls, recordings, pending sends, drafts and open dialogs are safe. The app is restarted by Android's package update lifecycle; no data wipe.

The updater only downloads the latest published release manifest and the exact versioned asset from this repo via HTTPS. It checks package identity, increasing version, SHA-256, size, and same signing certificate as the installed app before requesting a PackageInstaller session. Never sign release APKs with an ephemeral CI debug key.

## One-time release setup — DONE Dec 5, 2026
A permanent Android release keystore was generated Dec 5, 2026 (RSA 4096, alias `iris`, 100-year certificate, CN=Iris, O=Somniel Holdings LLC; certificate SHA-256 a0dc6e8206a0087664cac61d7bd665f799d944621c020c77e4d1f95cdd365508) and backed up to Marcus in an encrypted archive. Repository Actions secrets configured: IRIS_ANDROID_KEYSTORE_BASE64, IRIS_ANDROID_STORE_PASSWORD, IRIS_ANDROID_KEY_ALIAS, IRIS_ANDROID_KEY_PASSWORD; repository variable IRIS_ANDROID_CERT_SHA256 set. Note: IRIS_ANDROID_KEYSTORE_BASE64 currently holds the keystore as a hex string; the release workflow decodes hex or base64, so either encoding works if the secret is ever replaced. Do not expose the key in Git or chat. Workflow builds a debug APK for compile/lint qualification, and publishes a stable signed APK only after all web qualification and Android build jobs succeed, with the manifest and APK in a draft before marking the release latest. Missing credentials prevent publication without breaking Pages. First signed publication: Iris Android 1.0.110 (Dec 5, 2026).

Initial APK: https://github.com/marcusdhaynes/Iris/releases/latest/download/Iris.apk (available only after successful signed publication).
Known qualification gaps: Google/social OAuth needs an external-browser PKCE return flow for Android; do not treat the embedded WebView as a verified OAuth client. Device-level installation, Android audio/recording permissions, background execution and OS confirmation behavior require emulator/device tests. The initial native app is not yet a verified replacement for the browser.

## Silent update policy (v64)
A new signed version is installed automatically through PackageInstaller where Android permits. No automatic launching of security/confirmation dialogs; an OS-required approval is persisted and surfaced through Update Now. No fallback installation via a cached APK file; every new install session re-verifies package, signature, version and hash. Calls and transcript edits block installation. Cancelled or blocked installs do not repeatedly prompt. Other failures back off for two minutes. Google Play Protect remains enabled and may ask to analyze new APKs. The updater qualification harness reports zero-touch success only when no install tap occurs; ADB is setup only. An emulator without Google Play Protect cannot establish behavior on physical devices with Play Protect.

Automatic post-release qualification runs after the successful CI workflow only when its commit matches the latest signed release. It chooses the highest lower released Android version and tests an actual updater-driven upgrade, without touching the installation prompt in the zero-touch phase. This is a post-release check, not a prepublication gate; the source updater for the first upgrade is the previous release. Physical devices with Play Protect still require separate verification.

## Session safety (December 2026)

Update checks share one serialized path: the launch, resume, periodic, and scheduled-job checks all funnel through a single in-flight guard, so two checks can never create or abandon installer sessions at the same time. Before a new installer session is created, every stale session the app still owns is abandoned. A stored install confirmation is only ever presented while its installer session is still alive; if the session died (for example it failed verification), the confirmation and the stored session state are discarded and the next check starts clean instead of presenting a dead session to Android's installer.
The session-safety behavior above shipped in release 171 and is re-verified by the post-release updater qualification on each subsequent release.

## Qualification note (December 6, 2026)

Updater qualification run #35 (build 175 updating to 176) confirmed the crash chain is closed: no fatal exception, and the app stayed alive and kept checking. The zero-touch phase did not upgrade the APK. Framework logs showed failed verification sessions; the manual phase showed an Android confirmation requirement. The absence of Iris as installer of record is not sufficient to explain this: Android also recognizes an app updating itself. See [PackageInstaller eligibility](https://developer.android.com/reference/android/content/pm/PackageInstaller.SessionParams#setRequireUserAction(int)). Do not disable a verifier or relabel a manual install as zero-touch. A pass requires an actual version increase, preserved app data, and no installer input. A store- or browser-installed physical device with its normal verifier enabled is a separate qualification target.


## Comparing real unattended installers

[F-Droid Basic](https://f-droid.org/packages/org.fdroid.basic/) demonstrates unattended updates without root. [Obtainium's stock installer](https://github.com/ImranR98/Obtainium/blob/main/lib/installers/stock_installer.dart) uses Android's regular PackageInstaller session for eligible packages it manages. Iris requests the same supported no-user-action mode for a verified self-update, identifies the APK as a download, and leaves install ownership and verifier decisions to Android. The first installation and any Android-required approval are separate from a successful unattended update.

Qualification runs the same signed-release test on Android 14 AOSP and Android 16 Google APIs images, without disabling verification, changing install-source ownership, or simulating installer consent in the unattended phase. A version newer than the workflow's pinned test target cannot count as a pass for that target. Android's verification status and message are collected for failures. Neither emulator is proof for a physical phone's Play Protect, firmware or enterprise policy.


## Installer stream lifecycle (December 6, 2026)

The Android 14 and 16 runs from 182 to 184 repeatedly reached commit and then hit an immediate app-side IOException. The updater was closing the same Android FileBridge stream twice: first explicitly, then implicitly after commit, and its error handler abandoned the live session. APK staging now closes all file resources exactly once before commit. Post-commit cleanup cannot abandon an accepted session. The first upgrade that demonstrates the fix must start from an APK with this change, then install a later signed release without touching an installer screen.

Build 185 is the first signed source APK with the fix. The post-publication emulator run against 185 began on 184, so it tested the older updater and did not verify the repair. The next signed release provides the target for the 185-to-successor Android 14 and 16 test. Require both jobs to record the new installed version, unchanged first-install identity, preserved data, and no interaction with the Android installer.
