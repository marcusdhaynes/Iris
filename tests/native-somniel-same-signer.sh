#!/usr/bin/env bash
set -euo pipefail
export IRIS_QUAL_OUTPUT="$RUNNER_TEMP/iris-signed-native-panel"
export IRIS_PREVIOUS_APK="$RUNNER_TEMP/iris-public-249.apk"
export IRIS_CANDIDATE_APK="$RUNNER_TEMP/iris-held-release.apk"
export IRIS_FIXTURE_APK="$RUNNER_TEMP/iris-external-browser-fixture/fixture.apk"
adb shell input keyevent 82
python3 tests/native-somniel-same-signer.py
