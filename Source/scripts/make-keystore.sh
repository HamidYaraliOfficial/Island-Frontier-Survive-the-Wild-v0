#!/bin/sh
# Creates a fresh private release key for THIS app (RSA 4096, 30 years). Run it on your own computer before the first release.
# Keep the .jks and the passwords safe and backed up: losing them means you can never update the app on Cafe Bazaar.
set -e
OUT=${1:-islandfrontier-release.jks}; ALIAS=islandfrontier
PASS=$(openssl rand -base64 24 | tr -dc 'A-Za-z0-9' | head -c 24)
keytool -genkeypair -v -keystore "$OUT" -storetype JKS -alias $ALIAS -keyalg RSA -keysize 4096 -validity 10950 \
  -storepass "$PASS" -keypass "$PASS" -dname "CN=Hamid Yarali, OU=Island Frontier, O=Hamid Yarali"
echo "Keystore: $OUT   alias: $ALIAS   password (store+key): $PASS"
echo "For GitHub secrets:  base64 -w0 $OUT   (PowerShell: [Convert]::ToBase64String([IO.File]::ReadAllBytes(\"$OUT\")))"
