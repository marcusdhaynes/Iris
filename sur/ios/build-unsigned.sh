#!/usr/bin/env bash
set -uo pipefail
exec > >(tee /tmp/sur-ios.log) 2>&1
set -e
on_exit(){ c=$?; sleep 1; if [ $c -ne 0 ]; then echo "::error::TAIL: $(tail -c 1800 /tmp/sur-ios.log | tr '\n' ' ')"; fi; }; trap on_exit EXIT
cd "$(dirname "$0")/../.."
# Same universal interface as Android/desktop (bundle tar), staged as www/.
rm -rf sur/ios/www sur/dist/bundle && mkdir -p sur/dist/bundle sur/ios/www
tar -xzf sur/dist/sur-bundle.tar.gz -C sur/dist/bundle
cp -R sur/dist/bundle/interface/. sur/ios/www/
test -s sur/ios/www/index.html; test -s sur/ios/www/app.mjs
test ! -e sur/ios/www/sw.js; test ! -e sur/ios/www/native-update.mjs
command -v xcodegen >/dev/null || brew install xcodegen
cd sur/ios && xcodegen generate
xcodebuild -project Iris.xcodeproj -scheme Iris -sdk iphoneos -destination 'generic/platform=iOS' -configuration Release -derivedDataPath Derived CODE_SIGNING_ALLOWED=NO CODE_SIGNING_REQUIRED=NO build
APP=$(find Derived/Build/Products -maxdepth 2 -name '*.app' | head -1); echo "app=$APP"; test -n "$APP"
test -s "$APP/www/index.html" || { echo "www/ did not make it into $APP"; find "$APP" | sort; exit 1; }
rm -rf build/Payload build/Iris-ios-unsigned.ipa
mkdir -p build/Payload && cp -R "$APP" build/Payload/
(cd build && zip -qr Iris-ios-unsigned.ipa Payload && rm -rf Payload)
cd ../..
ls -l sur/ios/build/
python3 sur/tools/verify-artifact.py zip sur/ios/build/Iris-ios-unsigned.ipa \
  --require '^Payload/[^/]+\.app/Iris$' \
  --require '^Payload/[^/]+\.app/Info\.plist$' \
  --require '^Payload/[^/]+\.app/www/index\.html$' \
  --require '^Payload/[^/]+\.app/www/app\.mjs$' \
  --forbid '/www/sw\.js$' \
  --forbid '/www/native-update\.mjs$'
