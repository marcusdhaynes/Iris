#!/usr/bin/env bash
set -uo pipefail
exec > >(tee /tmp/sur-bundle.log) 2>&1
set -e
redact(){ sed -E 's/AIza[0-9A-Za-z_-]+/[REDACTED]/g; s/sk-[A-Za-z0-9_-]+/[REDACTED]/g; s/eyJ[A-Za-z0-9_.-]+/[REDACTED]/g; s/(ghp|github_pat)_[A-Za-z0-9_]+/[REDACTED]/g'; }
on_exit(){ c=$?; sleep 1; if [ $c -ne 0 ]; then echo "::error::ERRORS: $(grep -iE 'error|failed|exception|not found|VERIFY|SECRET|cannot|TS[0-9]{4}|panic' /tmp/sur-bundle.log | tail -n 25 | redact | tr '\n' ' ' | tail -c 2200)"; echo "::error::TAIL: $(tail -c 1800 /tmp/sur-bundle.log | redact | tr '\n' ' ')"; fi; }; trap on_exit EXIT
cd "$(dirname "$0")/.."
echo "STAGE node"; command -v node; node --version; echo "STAGE test"; node --test sur/tests/sur.test.mjs
echo "STAGE prepare"; bash sur/prepare.sh
rm -rf sur/dist/bundle && mkdir -p sur/dist/bundle
echo "STAGE build-bundle"; node sur/tools/build-bundle.mjs --src sur/dist/interface --out sur/dist/bundle --version 1.0.0 --build "${GITHUB_RUN_NUMBER:-1}" --created "$(date -u +%FT%TZ)" --blob-base https://marcusdhaynes.github.io/Iris/sur/objects/
# containers need interface too (bundled fallback) - same tarball
# SUR-REPUBLISH-FIX: replace, never nest (cp -R into an existing
# bundle/interface would create interface/interface).
test -f sur/dist/interface/index.html || { echo '::error::sur/dist/interface/index.html missing'; ls -la sur/dist || true; exit 1; }
rm -rf sur/dist/bundle/interface && cp -R sur/dist/interface sur/dist/bundle/interface
tar -czf sur/dist/sur-bundle.tar.gz -C sur/dist/bundle .
ls -l sur/dist/sur-bundle.tar.gz && cat sur/dist/bundle/bundled-release.json
LIST=$(tar -tzf sur/dist/sur-bundle.tar.gz)
echo "STAGE verify"
printf '%s\n' "$LIST" | sort
grep -q 'interface/index.html$' <<<"$LIST" || { echo "VERIFY FAILED: interface/index.html missing"; exit 1; }
grep -q 'bundled-release.json$' <<<"$LIST" || { echo "VERIFY FAILED: bundled-release.json missing"; exit 1; }
grep -qE 'objects/[0-9a-f]{64}$' <<<"$LIST" || { echo "VERIFY FAILED: objects/<sha256> missing"; exit 1; }
grep -qE 'interface/.+\.(js|mjs)$' <<<"$LIST" || { echo "VERIFY FAILED: interface JS missing"; exit 1; }
if grep -q 'interface/sw.js$' <<<"$LIST"; then echo "VERIFY FAILED: sw.js in bundle"; exit 1; fi
if grep -q 'interface/native-update.mjs$' <<<"$LIST"; then echo "VERIFY FAILED: native-update.mjs in bundle (existing updater hook must stay out)"; exit 1; fi
grep -q 'interface/app.mjs$' <<<"$LIST" || { echo "VERIFY FAILED: app.mjs missing"; exit 1; }
echo "VERIFY OK: bundle contains interface+manifest+objects"
