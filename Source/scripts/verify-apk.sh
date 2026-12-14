#!/bin/sh
# Usage: scripts/verify-apk.sh app-release.apk   (needs Android build-tools: apksigner, aapt2)
set -e
APK=$1; AS=$(find "${ANDROID_HOME:-$HOME/Android/Sdk}/build-tools" -name apksigner | sort | tail -1)
"$AS" verify --verbose --print-certs "$APK" | tee /tmp/cert.txt
! grep -qi "Android Debug" /tmp/cert.txt || { echo "FAIL: debug certificate"; exit 1; }
grep -q "v2 scheme.*true" /tmp/cert.txt || { echo "FAIL: no v2 signature"; exit 1; }
AAPT=$(dirname "$AS")/aapt2; "$AAPT" dump badging "$APK" | grep -E "package:|uses-permission|debuggable" || true
echo "OK (check: no uses-permission lines above, versionName/versionCode correct)"
