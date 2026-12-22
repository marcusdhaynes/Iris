#!/usr/bin/env bash
# Interface = web/ exactly as shipped, minus sw.js (container serves no-op) and
# native-update.mjs (the EXISTING native updater hook: excluded so the SUR
# bundle can never drive/replace the proven single-click APK updater; the
# container updater replaces it only inside this container). Web untouched.
set -euo pipefail; cd "$(dirname "$0")/.."
DST="$PWD/sur/dist/interface"; rm -rf "$DST"; mkdir -p "$DST"
# SUR-REPUBLISH-FIX: fail with the actual root listing if web/ is not where
# prepare.sh expects it, instead of an opaque cp error.
if [ ! -f web/index.html ]; then
  echo "::error::web/index.html not found from $PWD; root contents:"; ls -la; exit 1
fi
mkdir -p "$DST"
cp -R web/. "$DST/"; find "$DST" -name '*.map' -delete
rm -f "$DST/sw.js" "$DST/native-update.mjs"
test -f "$DST/index.html"; test ! -e "$DST/sw.js"; test ! -e "$DST/native-update.mjs"
echo "interface files: $(find "$DST" -type f | wc -l)"; du -sk "$DST" || true
