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
# Retry dependency transport failures only. Compiler, lint and test failures remain fatal.
log=$(mktemp "${RUNNER_TEMP:-/tmp}/iris-gradle.XXXXXX")
trap 'rm -f "$log"' EXIT
for attempt in 1 2 3 4; do
  # Both endpoints are Maven Central. Use the alternative official hostname
  # only after a transient failure; never use an arbitrary third-party mirror.
  export IRIS_MAVEN_CENTRAL_ALTERNATE=$(( (attempt-1) % 2 ))
  set +e
  "$dir/gradle-$version/bin/gradle" -p android --no-daemon "$@" 2>&1 | tee "$log"
  status=${PIPESTATUS[0]}
  set -e
  if [[ "$status" -eq 0 ]]; then exit 0; fi
  if [[ "$attempt" -eq 4 ]] || ! grep -Eiq 'Received status code (408|429|500|502|503|504)([^0-9]|$)|HTTP (408|429|500|502|503|504)([^0-9]|$)|Too Many Requests|Read timed out|Connect timed out|Connection reset|Connection refused|Temporary failure in name resolution|UnknownHostException' "$log"; then
    exit "$status"
  fi
  # Never retry over an actual compilation or lint failure in the same run.
  if grep -Eiq 'Compilation failed|Lint found fatal errors|There were failing tests|Execution failed for task .*compile.*JavaWithJavac' "$log"; then
    exit "$status"
  fi
  delay=$((attempt * 15))
  echo "::warning::Gradle dependency transport failed (attempt $attempt/4); retrying in ${delay}s with alternate Maven Central endpoint"
  sleep "$delay"
done
exit 1
