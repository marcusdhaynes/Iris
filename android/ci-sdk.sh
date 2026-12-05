#!/usr/bin/env bash
# Source this script: configure a deterministic SDK even on minimal runner images.
if [[ -n "${JAVA_HOME_17_X64:-}" ]]; then
 export JAVA_HOME="$JAVA_HOME_17_X64"
 export PATH="$JAVA_HOME/bin:$PATH"
fi
export ANDROID_HOME="${ANDROID_HOME:-${ANDROID_SDK_ROOT:-${RUNNER_TEMP:-/tmp}/iris-android-sdk}}"
export ANDROID_SDK_ROOT="$ANDROID_HOME"
mkdir -p "$ANDROID_HOME/cmdline-tools"
sdk=""
for candidate in "$ANDROID_HOME"/cmdline-tools/*/bin/sdkmanager; do
 if [[ -x "$candidate" ]]; then sdk="$candidate"; break; fi
done
if [[ -z "$sdk" ]]; then
 tmp=$(mktemp -d)
 curl --fail --location --retry 3 --max-time 240 'https://dl.google.com/android/repository/commandlinetools-linux-15859902_latest.zip' -o "$tmp/tools.zip"
 echo "4e4c464f145a7512b57d088ac6c278c03c9eea610886b35a5e0804e74eedf583  $tmp/tools.zip" | sha256sum -c -
 unzip -q "$tmp/tools.zip" -d "$tmp"
 mv "$tmp/cmdline-tools" "$ANDROID_HOME/cmdline-tools/15859902"
 rm -rf "$tmp"
 sdk="$ANDROID_HOME/cmdline-tools/15859902/bin/sdkmanager"
fi
"$sdk" --sdk_root="$ANDROID_HOME" --licenses < <(yes) >/dev/null
"$sdk" --sdk_root="$ANDROID_HOME" 'platforms;android-36' 'build-tools;36.0.0'
java -version
