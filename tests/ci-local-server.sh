#!/usr/bin/env bash
# Only start the shared HTTP fixture for suites which actually navigate to it.
ci_server_path() {
  case "$1" in
    layout|account) printf '%s\n' '/web/' ;;
    pcm) printf '%s\n' '/tests/pcm-benchmark.html' ;;
    fallback|device|device-1|device-2|online|online-1|online-2) printf '\n' ;;
    *) printf 'Unknown CI suite: %s\n' "$1" >&2; return 1 ;;
  esac
}

ci_stop_server() {
  if [[ -n ${ci_server_pid:-} ]]; then
    kill "$ci_server_pid" 2>/dev/null || true
    wait "$ci_server_pid" 2>/dev/null || true
    unset ci_server_pid
  fi
}

ci_start_server() {
  local path port attempt
  path=$(ci_server_path "$1") || return 1
  if [[ -z "$path" ]]; then
    printf 'No shared HTTP fixture required for %s\n' "$1"
    return 0
  fi
  port=${CI_LOCAL_SERVER_PORT:-8000}
  python -m http.server "$port" --bind 127.0.0.1 >"$2" 2>&1 &
  ci_server_pid=$!
  for attempt in {1..15}; do
    if ! kill -0 "$ci_server_pid" 2>/dev/null; then
      printf 'HTTP fixture exited before readiness\n' >&2
      return 1
    fi
    if curl --max-time 3 -fsS "http://127.0.0.1:$port$path" >/dev/null 2>&1 && kill -0 "$ci_server_pid" 2>/dev/null; then
      printf 'Shared HTTP fixture ready for %s\n' "$1"
      return 0
    fi
    sleep 1
  done
  printf 'HTTP fixture readiness timeout\n' >&2
  return 1
}
