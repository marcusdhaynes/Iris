#!/usr/bin/env bash
set -euo pipefail
package=com.somniel.iris
adb install -r android/app/build/outputs/apk/debug/app-debug.apk
# The role manager must accept the actual APK; do not disable role qualification.
adb shell cmd role add-role-holder --user 0 android.app.role.DIALER "$package"
adb shell pm grant "$package" android.permission.POST_NOTIFICATIONS
resolved=0
for attempt in $(seq 1 20); do
  if adb shell cmd package resolve-activity --brief -a android.intent.action.DIAL -d tel:5550100 | grep -q "$package/.CarrierDialerActivity"; then resolved=1; break; fi
  sleep 1
done
test "$resolved" = 1
adb shell am start -W -a android.intent.action.DIAL -d tel:5550100
adb shell uiautomator dump /sdcard/iris-phone-role.xml >/dev/null
adb shell cat /sdcard/iris-phone-role.xml | grep -q '5550100'
echo 'PASS: Android selected Iris and delivered the dialed number'
# This is the emulator's simulated GSM call, not a real number or emergency call.
trap 'adb emu gsm cancel 5550101 >/dev/null 2>&1 || true' EXIT
adb emu gsm call 5550101
bound=0
for attempt in $(seq 1 35); do
  if adb shell dumpsys activity services "$package" | grep -q 'CarrierCallService'; then bound=1; break; fi
  sleep 1
done
test "$bound" = 1
echo 'PASS: Android Telecom bound Iris InCallService during a simulated incoming call'
adb emu gsm cancel 5550101
trap - EXIT
