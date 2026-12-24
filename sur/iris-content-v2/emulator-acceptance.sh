#!/usr/bin/env bash
set -euo pipefail
fixture="$RUNNER_TEMP/iris-cosmetic-emulator"
adb shell cmd connectivity airplane-mode enable
adb shell svc wifi disable
adb shell svc data disable
for attempt in $(seq 1 20); do
 if grep -qi 'Active default network: none' <<< "$(adb shell dumpsys connectivity)"; then break; fi
 sleep 1
done
grep -qi 'Active default network: none' <<< "$(adb shell dumpsys connectivity)" || { echo "emulator not offline; stop"; exit 1; }
adb install -t "$fixture/old.apk"
adb install -t "$fixture/test.apk"
first=$(adb shell dumpsys package com.somniel.iris | tr -d '\r' | grep firstInstallTime=)
phase(){
 local name=$1 log="$fixture/$1.log"
 adb shell am force-stop com.somniel.iris
 adb shell am force-stop com.somniel.iris.test
 adb shell am instrument -w -r -e phase "$name" -e manifest1 "$(cat "$fixture/manifest1.b64")" -e object1 "$(cat "$fixture/object1.b64")" -e manifest2 "$(cat "$fixture/manifest2.b64")" -e object2 "$(cat "$fixture/object2.b64")" com.somniel.iris.test/com.somniel.iris.CosmeticAcceptance | tee "$log"
 grep -q "PASS iris cosmetic emulator: $name" "$log"
 grep -q 'INSTRUMENTATION_CODE: -1' "$log"
}
phase seed
phase seed-confirm
adb install -r -t "$fixture/new.apk"
next=$(adb shell dumpsys package com.somniel.iris | tr -d '\r' | grep firstInstallTime=)
test "$first" = "$next"
phase activate1
adb shell am force-stop com.somniel.iris
adb shell am force-stop com.somniel.iris.test
adb shell run-as com.somniel.iris cat shared_prefs/iris-sur-v2-cosmetic.xml > "$fixture/closed-before.xml"
# Longer than the existing foreground native update timer, but force-stopped.
sleep 35
adb shell run-as com.somniel.iris cat shared_prefs/iris-sur-v2-cosmetic.xml > "$fixture/closed-after.xml"
cmp "$fixture/closed-before.xml" "$fixture/closed-after.xml"
phase activate2
phase rollback
adb shell am force-stop com.somniel.iris
echo "PASS actual Android package upgrade same firstInstallTime and signers, real WebView data/activation/rollback, offline call-state gates, closed state unchanged"
