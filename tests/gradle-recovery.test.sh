#!/usr/bin/env bash
set -euo pipefail
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
export RUNNER_TEMP="$tmp"
export TEST_TRACE="$tmp/trace"
mkdir -p "$tmp/iris-gradle/gradle-8.13/bin" "$tmp/bin"
cat > "$tmp/bin/sleep" <<'SH'
#!/usr/bin/env bash
exit 0
SH
cat > "$tmp/iris-gradle/gradle-8.13/bin/gradle" <<'SH'
#!/usr/bin/env bash
set -eu
echo "$IRIS_MAVEN_CENTRAL_ALTERNATE $*" >> "$TEST_TRACE"
count=$(wc -l < "$TEST_TRACE")
case "$TEST_MODE" in
 transient) if [[ "$count" == 1 ]]; then echo 'Received status code 429 from server: Too Many Requests'; exit 1; fi ;;
 permanent) echo 'Compilation failed'; exit 7 ;;
 exhausted) echo 'Received status code 503 from server'; exit 9 ;;
 mixed) echo 'Compilation failed'; echo 'Received status code 429 from server'; exit 6 ;;
esac
SH
chmod +x "$tmp/bin/sleep" "$tmp/iris-gradle/gradle-8.13/bin/gradle"
export PATH="$tmp/bin:$PATH"
export TEST_MODE=transient
bash android/ci-gradle.sh :app:assembleDebug :app:lintDebug
test "$(wc -l < "$TEST_TRACE")" -eq 2
grep -Fx '0 -p android --no-daemon :app:assembleDebug :app:lintDebug' "$TEST_TRACE"
grep -Fx '1 -p android --no-daemon :app:assembleDebug :app:lintDebug' "$TEST_TRACE"
for mode in permanent exhausted mixed; do
  : > "$TEST_TRACE"; export TEST_MODE="$mode"
  status=0
  bash android/ci-gradle.sh :app:assembleDebug || status=$?
  case "$mode" in
    permanent) test "$status" = 7; test "$(wc -l < "$TEST_TRACE")" = 1 ;;
    exhausted) test "$status" = 9; test "$(wc -l < "$TEST_TRACE")" = 4 ;;
    mixed) test "$status" = 6; test "$(wc -l < "$TEST_TRACE")" = 1 ;;
  esac
done
echo 'Gradle recovery: transient retry, official endpoint alternation, bounded exhaustion and genuine failure propagation passed'
