#!/usr/bin/env bash
# Checks a built APK (P14-S01): identity, version, permissions, signature and
# release settings. Reads the APK itself, after manifests are merged.
#
#   scripts/android/check_apk.sh <apk> <test|release> [SHA-256 of the certificate]
#
# Without the last, the APK must be signed with the public test key.
set -euo pipefail

apk="$1"
kind="$2"
owners_key="${3:-}"
root="$(cd "$(dirname "$0")/../.." && pwd)"
tools="$(ls -d "${ANDROID_HOME:?}"/build-tools/* | sort -V | tail -n 1)"

fail() {
  echo "::error::$1"
  exit 1
}

badging="$("$tools/aapt2" dump badging "$apk")"
manifest="$("$tools/aapt2" dump xmltree --file AndroidManifest.xml "$apk")"
version="$(node -p "require('$root/package.json').version")"
code="$(node -p "'$version'.split('.').map(Number).reduce((sum, part) => sum * 100 + part, 0)")"
app_id="io.github.munna7862.chessforge"
[ "$kind" = "test" ] && app_id="$app_id.debug"

echo "$badging" | head -n 1
grep -q "^package: name='$app_id' versionCode='$code' versionName='$version'" <<<"$badging" ||
  fail "Expected $app_id, version $version ($code)."

# AndroidX adds one permission that only the app itself can hold.
permissions="$(sed -n "s/^uses-permission[^:]*: name='\([^']*\)'.*/\1/p" <<<"$badging" |
  grep -vx "$app_id.DYNAMIC_RECEIVER_NOT_EXPORTED_PERMISSION" || true)"
echo "Permissions: ${permissions:-none}"
[ -z "$permissions" ] || fail "Unexpected permission: $permissions"

grep -q "allowBackup.*=false" <<<"$manifest" || fail "Backup is not off."
grep -q "dataExtractionRules" <<<"$manifest" ||
  fail "Copying to a new phone is not off (dataExtractionRules)."

# Counted, not `grep -q`: that stops reading early, which fails the pipe.
page_files="$(unzip -p "$apk" 'assets/public/assets/*.js' | grep -c "Engine speed on this phone" || true)"
battery_plugin="$(unzip -p "$apk" 'classes*.dex' | grep -ac "PhoneConditionPlugin" || true)"
engine_files="$(unzip -l "$apk" | grep -c "assets/public/vendor/stockfish/stockfish-19-lite-single.wasm" || true)"

if [ "$kind" = "release" ]; then
  grep -q "^application-debuggable" <<<"$badging" && fail "The release build is debuggable."
  [ "$page_files" -eq 0 ] || fail "The measuring page is in the release build."
  [ "$battery_plugin" -eq 0 ] || fail "The battery plugin is in the release build."
else
  [ "$page_files" -gt 0 ] || fail "The measuring page is missing from the test app."
  [ "$battery_plugin" -gt 0 ] || fail "The battery plugin is missing from the test app."
fi
[ "$engine_files" -eq 1 ] || fail "The engine is missing."

config="$(unzip -p "$apk" assets/capacitor.config.json)"
node -e '
  const config = JSON.parse(process.argv[1]);
  if (config.android?.minWebViewVersion !== 109) process.exit(1);
  if (config.server?.errorPath !== "webview-update.html") process.exit(1);
' "$config" || fail "The oldest WebView or its page is not set."
[ "$(unzip -l "$apk" | grep -c "assets/public/webview-update.html" || true)" -eq 1 ] ||
  fail "The page for an old WebView is missing."

# The public test key. With any other, a test build cannot install over the
# last one.
test_key="62f4aa338f66cc607d732549e3439c2b82d1e8c2dd97ae64efe9439eec8f1d8f"
certificates="$("$tools/apksigner" verify --print-certs "$apk")"
grep "SHA-256 digest" <<<"$certificates"
expected_key="${owners_key:-$test_key}"
[[ "$expected_key" =~ ^[0-9a-f]{64}$ ]] || fail "The certificate's SHA-256 must be 64 small letters and digits."
[ "$owners_key" != "$test_key" ] || fail "The public test key cannot sign a release."
grep -q "certificate SHA-256 digest: $expected_key$" <<<"$certificates" ||
  fail "Not signed with the expected key ($expected_key)."
ls -lh "$apk" | awk '{print "Size: " $5}'
