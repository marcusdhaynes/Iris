#!/usr/bin/env bash
set -euo pipefail
version=8.13
checksum=20f1b1176237254a6fc204d8434196fa11a4cfb387567519c61556e8710aed78
dir="${RUNNER_TEMP:-/tmp}/iris-gradle"
mkdir -p "$dir"
if [[ ! -x "$dir/gradle-$version/bin/gradle" ]]; then
 curl --fail --location --retry 3 --max-time 180 "https://services.gradle.org/distributions/gradle-$version-bin.zip" -o "$dir/gradle.zip"
 echo "$checksum  $dir/gradle.zip" | sha256sum -c -
 unzip -q "$dir/gradle.zip" -d "$dir"
fi
exec "$dir/gradle-$version/bin/gradle" -p android --no-daemon "$@"
