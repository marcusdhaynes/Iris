#!/usr/bin/env bash
# One explicit shell invocation: emulator runner executes script lines separately.
set -euo pipefail
test -z "$(adb shell pm list packages com.somniel.iris | tr -d '\r')"
adb install android/app/build/outputs/apk/debug/app-debug.apk
adb shell dumpsys package com.somniel.iris | grep -q 'versionCode=250'
adb shell pm grant com.somniel.iris android.permission.POST_NOTIFICATIONS || true
export IRIS_QUAL_OUTPUT="$RUNNER_TEMP/iris-debug-native-panel"
"$RUNNER_TEMP/iris-panel-venv/bin/python" tests/native-somniel-current-panel.py
