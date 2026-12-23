#!/usr/bin/env bash
# Iris native-preserving SUR migration phase 1. Qualification only: no publication,
# permanent signing material, SUR network activation, or production device access.
# Run from any directory. Android SDK + JDK provisioned with existing Iris scripts.
# Build only: bash sur/android/native-parity-qualification.sh --build-only
# Full: SUR_PARITY_DISPOSABLE_EMULATOR=1 bash sur/android/native-parity-qualification.sh
set -euo pipefail
mode="${1:---full}"
[[ "$mode" == --full || "$mode" == --build-only ]]
repo="$(cd "$(dirname "$0")/../.." && pwd)"
stage="$(mktemp -d "${RUNNER_TEMP:-/tmp}/iris-native-parity.XXXXXX")"
trap 'rm -rf "$stage"' EXIT
# Stage the actual existing full shell and its unmodified factory bundle,
# rather than copying features into the thinner replacement shell.
mkdir -p "$stage/android" "$stage/web" "$stage/tests"
cp -R "$repo/android/." "$stage/android/"
cp -R "$repo/web/." "$stage/web/"
cp "$repo/tests/android-default-phone.sh" "$stage/tests/"
# Exclude stale build output, local SDK paths, and local Gradle state.
rm -rf "$stage/android/.gradle" "$stage/android/app/build" "$stage/android/build"
rm -f "$stage/android/local.properties"
test -f "$stage/web/native-update.mjs"
test -f "$stage/web/sw.js"
cmp "$repo/android/app/src/main/AndroidManifest.xml" "$stage/android/app/src/main/AndroidManifest.xml"
cmp "$repo/android/app/src/main/java/com/somniel/iris/MainActivity.java" "$stage/android/app/src/main/java/com/somniel/iris/MainActivity.java"
grep -q 'ORIGIN="https://marcusdhaynes.github.io"' "$stage/android/app/src/main/java/com/somniel/iris/MainActivity.java"
grep -q 'addPathHandler("/Iris/"' "$stage/android/app/src/main/java/com/somniel/iris/MainActivity.java"
# Debug fixture key only, and never a version larger than a released native APK.
# The current legacy updater stays in the baseline to preserve the fallback.
# Network and install permission are never enabled for this fixture.
unset IRIS_KEYSTORE IRIS_STORE_PASSWORD IRIS_KEY_ALIAS IRIS_KEY_PASSWORD
export IRIS_VERSION_CODE=1
cd "$stage"
source android/ci-sdk.sh
bash android/ci-gradle.sh :app:assembleDebug
APK=android/app/build/outputs/apk/debug/app-debug.apk
test -s "$APK"
TOOLS="$ANDROID_HOME/build-tools/36.0.0"
"$TOOLS/zipalign" -c 4 "$APK"
"$TOOLS/apksigner" verify --verbose "$APK"
BADGING="$("$TOOLS/aapt" dump badging "$APK")"
grep -q "^package: name='com.somniel.iris' versionCode='1'" <<<"$BADGING"
# Verify exact package assets against staged web source, and close relative
# literal module imports as shipped, including query-string imports.
python3 - "$APK" <<'PY'
import pathlib, posixpath, re, sys, zipfile
from urllib.parse import urlsplit
root=pathlib.Path('web')
with zipfile.ZipFile(sys.argv[1]) as z:
    assets={n.removeprefix('assets/') for n in z.namelist() if n.startswith('assets/') and not n.endswith('/')}
    for f in root.rglob('*'):
        if not f.is_file(): continue
        p=f.relative_to(root).as_posix()
        assert p in assets and z.read('assets/'+p)==f.read_bytes(), ('missing/changed factory asset',p)
    for required in ('index.html','app.mjs','native-update.mjs','sw.js','call.html'):
        assert required in assets, required
    pending=[]
    for page in ('index.html','call.html'):
        html=z.read('assets/'+page).decode()
        pending.extend((page, m) for m in re.findall(r'<script\b[^>]*\bsrc=["\']([^"\']+)["\']',html,re.I))
    seen=set()
    while pending:
        parent, ref=pending.pop()
        u=urlsplit(ref)
        assert not u.scheme and not u.netloc, ('external module',parent,ref)
        if u.path.startswith('/Iris/'): path=u.path.removeprefix('/Iris/')
        else: path=posixpath.normpath(posixpath.join(posixpath.dirname(parent),u.path))
        assert path in assets, ('unresolved import',parent,ref)
        if path in seen or not path.endswith(('.js','.mjs')): continue
        seen.add(path)
        src=z.read('assets/'+path).decode()
        for m in re.findall(r"""(?:\bfrom\s*|\bimport\s*(?:\(\s*)?)['"]((?:\./|\.\./|/Iris/)[^'"]+)['"]""",src):
            pending.append((path,m))
    assert 'app.mjs' in seen and 'native-update.mjs' in seen, seen
    print('PASS exact factory asset bytes and literal module dependency closure:',len(assets),'assets;',len(seen),'modules')
PY
if [[ "$mode" == --build-only ]]; then
  echo 'PASS build-only fixture (not runtime-qualified or publishable)'
  exit 0
fi
# Never accept a physical device, presigned release, or used user profile.
[[ "${SUR_PARITY_DISPOSABLE_EMULATOR:-}" == 1 ]]
[[ "$(adb shell getprop ro.kernel.qemu | tr -d '\r')" == 1 ]]
if adb shell pm path com.somniel.iris | grep -q '^package:'; then
  echo 'Refusing occupied emulator profile' >&2; exit 1
fi
adb shell svc wifi disable
adb shell svc data disable
adb install "$APK"
# Android's normal notification prompt may be pre-authorized ONLY in this
# disposable emulator. No unknown-app installation grant. Network stays off.
adb shell pm grant com.somniel.iris android.permission.POST_NOTIFICATIONS
adb shell am start -W -n com.somniel.iris/.MainActivity
ok=0
for attempt in $(seq 1 30); do
  # API36 may return exit 0 without creating a dump while UI is settling.
  # Remove any previous dump, then require a fresh nonempty XML document.
  adb shell rm -f /data/local/tmp/iris-native-parity.xml >/dev/null 2>&1 || true
  if timeout 25s adb shell uiautomator dump /data/local/tmp/iris-native-parity.xml >/dev/null 2>&1 &&
     ui="$(adb shell cat /data/local/tmp/iris-native-parity.xml 2>/dev/null)" &&
     [[ "$ui" == *"<hierarchy"* ]]; then
    # Both labels are generated only by app.mjs; static Iris header is inadequate.
    if { grep -Eq '(text|content-desc)="Connect"' <<<"$ui" && grep -Eq '(text|content-desc)="Social"' <<<"$ui"; } ||
       { grep -Eq '(text|content-desc)="Chats"' <<<"$ui" && grep -Eq '(text|content-desc)="Home"' <<<"$ui"; }; then
      ok=1; break
    fi
  fi
  sleep 2
done
test "$ok" = 1
echo 'PASS exact offline Iris shell launch and dynamic module UI'
# Existing native default-phone gate: dial role resolution and simulated
# incoming call to emulator (no live PSTN call or user information).
bash tests/android-default-phone.sh
echo 'PASS full native baseline qualification; SUR signed-slot activation remains unimplemented.'
