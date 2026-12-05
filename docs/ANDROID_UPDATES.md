# Iris direct Android distribution

Application ID: com.somniel.iris (first native Android build). Android 12+; target 36. The app bundles the qualified Iris web assets using an HTTPS WebView asset loader, with a main-frame, origin-restricted native update bridge. Existing +0 routing is unchanged.

Open: checks every 30 seconds, and immediately on resume or Update Now (You > Updates). Android schedules a network-constrained 15-minute background check, which may run later due to battery/Doze/force-stop. No Play dependency. If Android requires unknown-source permission, the first manual Update Now opens the system permission screen. Android can still require a package confirmation; Iris does not bypass it. No download/install confirmation is required when the OS allows self-updates. Updates are held until active calls, recordings, pending sends, drafts and open dialogs are safe. The app is restarted by Android's package update lifecycle; no data wipe.

The updater only downloads the latest published release manifest and the exact versioned asset from this repo via HTTPS. It checks package identity, increasing version, SHA-256, size, and same signing certificate as the installed app before requesting a PackageInstaller session. Never sign release APKs with an ephemeral CI debug key.

## One-time release setup
Create and securely back up a permanent Android release keystore offline (or use the existing Iris key if one exists). Configure these repository Actions secrets: IRIS_ANDROID_KEYSTORE_BASE64, IRIS_ANDROID_STORE_PASSWORD, IRIS_ANDROID_KEY_ALIAS, IRIS_ANDROID_KEY_PASSWORD. Set repository variable IRIS_ANDROID_CERT_SHA256 to the SHA-256 of the release signing certificate. Do not expose the key in Git or chat. Workflow builds a debug APK for compile/lint qualification, and publishes a stable signed APK only after all web qualification and Android build jobs succeed, with the manifest and APK in a draft before marking the release latest. Missing credentials prevent publication without breaking Pages.

Initial APK: https://github.com/marcusdhaynes/Iris/releases/latest/download/Iris.apk (available only after successful signed publication).
Known qualification gaps: Google/social OAuth needs an external-browser PKCE return flow for Android; do not treat the embedded WebView as a verified OAuth client. Device-level installation, Android audio/recording permissions, background execution and OS confirmation behavior require emulator/device tests. The initial native app is not yet a verified replacement for the browser.
