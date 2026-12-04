#!/usr/bin/env bash
set -euo pipefail
source "$(dirname "$0")/ci-local-server.sh"
for suite in fallback device device-1 device-2 online online-1 online-2; do
  [[ -z $(ci_server_path "$suite") ]]
  ci_start_server "$suite" /dev/null
  [[ -z ${ci_server_pid:-} ]]
done
[[ $(ci_server_path layout) == /web/ ]]
[[ $(ci_server_path account) == /web/ ]]
[[ $(ci_server_path pcm) == /tests/pcm-benchmark.html ]]
if ci_start_server unexpected /dev/null; then
  echo 'Unknown suite incorrectly accepted' >&2
  exit 1
fi
fixture=$(mktemp -d)
trap 'ci_stop_server; rm -rf "$fixture"' EXIT
mkdir -p "$fixture/web" "$fixture/tests"
printf 'layout fixture' >"$fixture/web/index.html"
printf 'pcm fixture' >"$fixture/tests/pcm-benchmark.html"
cd "$fixture"
for suite in layout account pcm; do
  export CI_LOCAL_SERVER_PORT=$(python -c 'import socket; s=socket.socket(); s.bind(("127.0.0.1",0)); print(s.getsockname()[1]); s.close()')
  ci_start_server "$suite" "$fixture/server.log"
  pid=$ci_server_pid
  [[ $(curl --max-time 3 -fsS "http://127.0.0.1:$CI_LOCAL_SERVER_PORT$(ci_server_path "$suite")") == "$([[ $suite == pcm ]] && echo 'pcm fixture' || echo 'layout fixture')" ]]
  ci_stop_server
  if kill -0 "$pid" 2>/dev/null; then
    echo 'HTTP fixture was not stopped' >&2
    exit 1
  fi
done
printf 'PASS seven routed suites, three HTTP fixtures and unknown-suite rejection\n'
