#!/bin/sh
set -eu
pkg=com.somniel.iris
version() { adb shell dumpsys package "$pkg" | sed -n 's/.*versionCode=\([0-9]*\).*/\1/p' | head -1; }
install_time() { adb shell dumpsys package "$pkg" | grep firstInstallTime | head -1; }
marker="/sdcard/Android/data/$pkg/files/background-qualification"
top() { adb shell dumpsys activity activities | grep -m1 -E 'topResumedActivity|mResumedActivity' || true; }
network_off() { adb shell cmd connectivity airplane-mode enable; adb shell svc wifi disable; adb shell svc data disable; }
network_on() { adb shell cmd connectivity airplane-mode disable; adb shell svc wifi enable; adb shell svc data enable; }
diagnose() { adb shell dumpsys jobscheduler "$pkg" || true; adb logcat -d -s IrisUpdater:I '*:S' || true; }
trap diagnose EXIT
adb install "rel/${SOURCE}.apk"
test "$(version)" = "$SOURCE"
adb shell appops set --uid "$pkg" REQUEST_INSTALL_PACKAGES allow
adb shell "mkdir -p /sdcard/Android/data/$pkg/files && printf iris-data-marker > $marker"
first=$(install_time)
test -n "$first"
adb logcat -c
network_off
adb shell am start -W -n "$pkg/.MainActivity"
sleep 15
adb shell input keyevent KEYCODE_HOME
waited=0
while :; do
  idle=$(top)
  case "$idle" in *launcher*) break;; esac
  if [ "$waited" -eq 5 ]; then
    adb shell am start -W -a android.intent.action.MAIN -c android.intent.category.HOME
  fi
  if [ "$waited" -ge 25 ]; then
    echo "Could not confirm launcher while offline: $idle"; exit 1
  fi
  sleep 1
  waited=$((waited+1))
done
echo "Before enabling network: $idle"
test "$(version)" = "$SOURCE"
adb shell cmd jobscheduler get-job-state "$pkg" 2701
network_on
# Job ID 2701 is periodic (15 minutes). Let Android run it naturally.
polls=106
i=0
while [ "$i" -lt "$polls" ]; do
  current=$(version)
  focus=$(top)
  echo "Poll $i: baseline=$SOURCE target=220 current=$current foreground=$focus"
  case "$focus" in *launcher*) ;; *) echo 'Could not confirm launcher remained in foreground'; exit 1;; esac
  if [ "$current" = 220 ]; then
    test "$(install_time)" = "$first"
    test "$(adb shell cat "$marker")" = iris-data-marker
    wait_result=0
    until adb logcat -d -s IrisUpdater:I '*:S' | grep -E 'Install result: version=220 session=[0-9]+ status=0([[:space:]]|$)' ; do
      case "$(top)" in *launcher*) ;; *) echo 'Could not confirm launcher remained in foreground'; exit 1;; esac
      if [ "$wait_result" -ge 40 ]; then echo 'The installed version advanced but Android status 0 was not recorded'; exit 1; fi
      sleep 1
      wait_result=$((wait_result+1))
    done
    echo 'PASS: signed 217 to 220 upgrade while Iris stayed in the background; data and first install time unchanged'
    exit 0
  fi
  test "$current" = "$SOURCE"
  i=$((i+1))
  sleep 15
done
echo 'Timed out without a verified upgrade; the exact OS and updater logs follow.'
exit 1
