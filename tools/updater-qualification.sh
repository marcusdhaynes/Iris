#!/bin/sh
# Iris built-in updater qualification (runs inside android-emulator-runner).
# Phase A is strictly zero-touch: no install/approval taps. Phase B explicitly tests the manual fallback.
# Expects env: PREV_CODE, LATEST_CODE, and rel/previous.apk in the workspace.
# adb is used ONLY to install the old release as the starting point and to
# reset between phases; every update itself is performed by the app.
set -eu
PKG=com.somniel.iris
ACT=$PKG/.MainActivity

ver() { adb shell dumpsys package $PKG | grep versionCode= | head -1 | sed 's/.*versionCode=//;s/ .*//'; }

dump_ui() {
  adb shell uiautomator dump /sdcard/dump.xml >/dev/null 2>&1 || return 1
  adb pull /sdcard/dump.xml ./dump.xml >/dev/null 2>&1 || return 1
}

find_text() {
  python3 - "$1" <<'PYEOF'
import re,sys
want=sys.argv[1]
x=open('dump.xml',encoding='utf-8',errors='ignore').read()
best=None
for m in re.finditer(r'<node\b[^>]*>',x):
    tag=m.group(0)
    b=re.search(r'bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"',tag)
    if not b: continue
    labels=[]
    for attr in ('text','content-desc'):
        a=re.search(attr+r'="([^"]*)"',tag)
        if a: labels.append(a.group(1).replace('&#10;',' '))
    for t in labels:
        if want.lower() in t.lower() and (best is None or len(t)<best[0]):
            best=(len(t),(int(b.group(1))+int(b.group(3)))//2,(int(b.group(2))+int(b.group(4)))//2)
if best: print(best[1],best[2])
PYEOF
}

show_texts() {
  python3 - <<'PYEOF'
import re
x=open('dump.xml',encoding='utf-8',errors='ignore').read()
seen=[]
for m in re.finditer(r'text="([^"]+)"',x):
    if m.group(1) not in seen: seen.append(m.group(1))
print("VISIBLE TEXTS:", " | ".join(seen[:60]))
PYEOF
}

# Poll until the named element appears (WebView content can take a while
# on a cold emulator), then tap it. On timeout, print what IS on screen.
tap_named() {
  want=$1; waited=0
  while [ $waited -lt 90 ]; do
    if dump_ui; then
      coords=$(find_text "$want" || true)
      if [ -n "$coords" ]; then
        # shellcheck disable=SC2086
        set -- $coords
        adb shell input tap "$1" "$2"
        return 0
      fi
    fi
    sleep 5; waited=$((waited+5))
  done
  echo "UI element not found after ${waited}s: $want"
  if [ -f dump.xml ]; then show_texts || true; fi
  return 1
}

INSTALL_TAPPED=0
maybe_tap_install() {
  top=$(adb shell dumpsys activity activities | grep -m1 'topResumedActivity' || true)
  case "$top" in *packageinstaller*|*PackageInstaller*) ;; *) return 0;; esac
  if dump_ui; then
    coords=$(find_text "Install" || true)
    if [ -z "$coords" ]; then coords=$(find_text "Update" || true); fi
    if [ -z "$coords" ] && [ "${INSTALL_DEBUG:-0}" = "0" ]; then INSTALL_DEBUG=1; echo "Installer is on top but no Install/Update button matched; visible texts:"; show_texts || true; fi
    if [ -n "$coords" ]; then
      # shellcheck disable=SC2086
      set -- $coords
      adb shell input tap "$1" "$2"
      INSTALL_TAPPED=1
      echo "Tapped the system Install button (Android asked for confirmation)"
      sleep 5
    fi
  fi
}
panel_status() {
  if [ "${RETAP_OK:-0}" = "1" ] && dump_ui && grep -q "requires confirmation" dump.xml; then
    echo "Panel asks for confirmation; tapping Update Now to present the prompt"
    tap_named "Update Now" >/dev/null 2>&1 || true
  fi
  if dump_ui; then
    python3 - <<'PYEOF'
import re
x=open('dump.xml',encoding='utf-8',errors='ignore').read()
hits=[]
for m in re.finditer(r'text="([^"]+)"',x):
    t=m.group(1)
    if re.search(r'pdate|nstall|ermission|idle|hecking|ownload|etry|onfirm',t) and t not in hits: hits.append(t)
print("PANEL:", " | ".join(hits[:8]))
PYEOF
  fi
  top=$(adb shell dumpsys activity activities | grep -m1 'topResumedActivity' || true)
  echo "TOP: $top"
}
wait_version() {
  want=$1; limit=$2; n=0; k=0
  while [ $n -lt $limit ]; do
    cur=$(ver || true)
    echo "version poll: current=$cur want=$want"
    if [ "$cur" = "$want" ]; then return 0; fi
    if [ -n "$cur" ] && [ "$cur" -gt "$want" ]; then
      echo "Newer build $cur arrived mid-test; refusing to credit the expected release $want."
      return 1
    fi
    if [ "${ALLOW_SYSTEM_TAP:-0}" = 1 ]; then maybe_tap_install || true; fi
    if [ $((k % 3)) -eq 0 ]; then panel_status || true; fi
    k=$((k+1))
    sleep 15; n=$((n+15))
  done
  echo "Timed out waiting for version $want"
  adb logcat -d -s IrisUpdater:I '*:S' || true
  return 1
}

echo "Installing previous release (code $PREV_CODE) as the starting point (setup only)"
adb install -r rel/previous.apk
test "$(ver)" = "$PREV_CODE"
adb shell appops set --uid $PKG REQUEST_INSTALL_PACKAGES allow || adb shell cmd appops set --uid $PKG REQUEST_INSTALL_PACKAGES allow
adb shell "mkdir -p /sdcard/Android/data/$PKG/files && printf 'iris-data-marker' > /sdcard/Android/data/$PKG/files/marker.txt"
FIRST_INSTALL=$(adb shell dumpsys package $PKG | grep firstInstallTime | head -1)
echo "firstInstallTime before: $FIRST_INSTALL"
adb shell pm list packages -i "$PKG"
adb shell dumpsys package "$PKG" | grep -E 'targetSdk=|installerPackageName=|updateOwnerPackageName=|android.permission.UPDATE_PACKAGES_WITHOUT_USER_ACTION: granted=' || true
adb shell cmd appops get --uid "$PKG" REQUEST_INSTALL_PACKAGES || true

echo "Platform SDK: $(adb shell getprop ro.build.version.sdk)"
echo "=== Phase A: zero-click auto update (fresh install, no prior update session) ==="
RETAP_OK=0
ALLOW_SYSTEM_TAP=0
INSTALL_TAPPED=0
adb logcat -c || true
adb shell am start -W -n $ACT
PHASE_A_FAILED=""
wait_version "$LATEST_CODE" 420 || { PHASE_A_FAILED=1; echo "Phase A diagnostics:"; adb logcat -d > /tmp/logcat.txt 2>/dev/null || true; echo "app process:"; adb shell pidof $PKG || echo "app process NOT running"; echo "--- crash lines:"; grep -m3 -A25 "FATAL EXCEPTION" /tmp/logcat.txt || true; echo "--- app lifecycle lines:"; grep "com.somniel.iris" /tmp/logcat.txt | grep -viE "uiautomator|Renamed" | head -60 || true; echo "--- installer lines:"; grep -iE "IrisUpdater|PackageInstaller|PackageVerification|VerifyingSession|VerificationUtils|INSTALL_FAILED|verifier|abandon" /tmp/logcat.txt | tail -160 || true; echo "Phase A FAILED: automatic update did not complete; continuing to Phase B"; }
if [ -z "$PHASE_A_FAILED" ]; then
test "$INSTALL_TAPPED" = 0
echo "Phase A passed: ZERO-TOUCH automatic update on launch; no system taps"
sleep 5
MARKER=$(adb shell "cat /sdcard/Android/data/$PKG/files/marker.txt" || true)
test "$MARKER" = "iris-data-marker"
FIRST_INSTALL_AFTER=$(adb shell dumpsys package $PKG | grep firstInstallTime | head -1)
echo "firstInstallTime after Phase A: $FIRST_INSTALL_AFTER"
test "$FIRST_INSTALL" = "$FIRST_INSTALL_AFTER"
echo "Data preservation verified across the automatic update"
adb logcat -d -s IrisUpdater:I '*:S' || true
fi

echo "=== Reset for Phase B: fresh install of the previous release ==="
adb shell am force-stop $PKG || true
adb uninstall $PKG || true
adb install rel/previous.apk
test "$(ver)" = "$PREV_CODE"
adb shell appops set --uid $PKG REQUEST_INSTALL_PACKAGES allow || adb shell cmd appops set --uid $PKG REQUEST_INSTALL_PACKAGES allow
adb shell "mkdir -p /sdcard/Android/data/$PKG/files && printf 'iris-data-marker' > /sdcard/Android/data/$PKG/files/marker.txt"
FIRST_INSTALL=$(adb shell dumpsys package $PKG | grep firstInstallTime | head -1)
echo "firstInstallTime before Phase B: $FIRST_INSTALL"

RETAP_OK=0
ALLOW_SYSTEM_TAP=1
INSTALL_TAPPED=0
echo "=== Phase B: single-click update via Your profile -> Settings -> Updates -> Update Now ==="
# Airplane mode alone can leave Wi-Fi active (especially on API 34).
# Isolate the network before launch, then find the button BEFORE restoring it.
# Restore connectivity even if a UI assertion fails.
restore_network() {
  adb shell cmd connectivity airplane-mode disable >/dev/null 2>&1 || adb shell settings put global airplane_mode_on 0
  adb shell svc wifi enable
  adb shell svc data enable
}
trap 'restore_network || true' 0
adb shell cmd connectivity airplane-mode enable || adb shell settings put global airplane_mode_on 1
adb shell svc wifi disable
adb shell svc data disable
adb logcat -c || true
adb shell am start -W -n $ACT
tap_named "Your profile" || { echo "Could not find Your profile button"; exit 1; }
sleep 3
tap_named "Settings" || { echo "Could not find Settings tab"; exit 1; }
sleep 3
tap_named "Updates" || { echo "Could not find Updates section"; exit 1; }
coords=""
for attempt in 1 2 3 4 5 6 7 8 9 10 11 12; do
  if dump_ui; then coords=$(find_text "Update Now" || true); fi
  [ -z "$coords" ] || break
  sleep 2
done
if [ -z "$coords" ]; then show_texts || true; echo "Could not find Update Now while offline"; exit 1; fi
test "$(ver)" = "$PREV_CODE"
# Wait for a fresh offline automatic check, maximizing the interval before
# the next automatic poll. This also supports older signed source APKs
# which did not retain a manual request after a DNS failure.
adb logcat -c || true
offline_seen=0
for attempt in $(seq 1 40); do
  if adb logcat -d -s IrisUpdater:W '*:S' | grep -q 'Update preparation failed:'; then offline_seen=1; break; fi
  sleep 1
done
test "$offline_seen" = 1
restore_network
# A network toggle is not a connectivity barrier: Android DNS can lag.
# Wait until the actual update host resolves before tapping exactly once.
network_ready=0
for attempt in $(seq 1 18); do
  if adb shell 'ping -c 1 -W 1 github.com 2>&1' | grep -Eq '^PING github.com \([0-9a-fA-F:.]+\)'; then network_ready=1; break; fi
  sleep 1
done
test "$network_ready" = 1
test "$(ver)" = "$PREV_CODE"
# shellcheck disable=SC2086
set -- $coords
adb shell input tap "$1" "$2"
wait_version "$LATEST_CODE" 360
# An automatic update racing the tap must never be credited as manual success.
adb logcat -d -s IrisUpdater:I '*:S' > /tmp/iris-phase-b-updater.log
cat /tmp/iris-phase-b-updater.log
grep -E "Committing signed self-update ${PREV_CODE} -> ${LATEST_CODE};.*manual=true" /tmp/iris-phase-b-updater.log || {
  echo "FAIL: latest APK installed but a manual commit was not observed"; exit 1;
}
trap - 0
echo "Phase B passed: built-in updater installed latest after one tap on Update Now (system Install tap needed: $INSTALL_TAPPED)"
sleep 5
adb shell am start -W -n $ACT || true
sleep 5
test "$(ver)" = "$LATEST_CODE"
MARKER=$(adb shell "cat /sdcard/Android/data/$PKG/files/marker.txt" || true)
test "$MARKER" = "iris-data-marker"
FIRST_INSTALL_AFTER=$(adb shell dumpsys package $PKG | grep firstInstallTime | head -1)
echo "firstInstallTime after: $FIRST_INSTALL_AFTER"
test "$FIRST_INSTALL" = "$FIRST_INSTALL_AFTER"
echo "Data preservation verified across both updates"

echo "=== Native auth handoff probes ==="
tap_named "Your profile" || { echo "Profile button not found"; exit 1; }
sleep 3
tap_named "Continue with Google" || { echo "Google button not found"; exit 1; }
sleep 6
TOP=$(adb shell dumpsys activity activities | grep -m1 'topResumedActivity' || true)
echo "Foreground after Google tap: $TOP"
case "$TOP" in
  *$PKG*) echo "FAIL: app stayed in foreground; system browser did not open"; exit 1;;
  *) echo "System browser opened for Google sign-in: OK";;
esac
adb shell am start -a android.intent.action.VIEW -d "com.somniel.iris://auth/return?nonce=AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA&error=cancelled" || true
sleep 4
adb shell am start -W -n $ACT || true
sleep 3
if [ -n "$PHASE_A_FAILED" ]; then echo "FAIL: zero-touch install was not verified; manual path result is separate"; exit 1; fi
echo "UPDATER AND AUTH-HANDOFF QUALIFICATION PASSED"
