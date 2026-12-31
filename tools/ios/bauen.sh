#!/usr/bin/env bash
# Baut die iPhone-App: Projekt aus der Vorlage von Capacitor, dazu das Spiel (Hauptordner) und unsere eigenen Teile (dieser Ordner). Alles landet in build-ios/.
#   bash tools/ios/bauen.sh projekt     nur das Xcode-Projekt anlegen (braucht Node ab 24, geht auch ohne Mac)
#   bash tools/ios/bauen.sh pruefen     Prüf-Fassung für den iPhone-Simulator (braucht einen Mac mit Xcode und XcodeGen, kein Apple-Konto), danach: node tests/iphone.mjs
#   bash tools/ios/bauen.sh store       signierte Fassung bauen und zu App Store Connect hochladen (braucht die Zugänge aus dem Apple-Konto, siehe .github/workflows/iphone.yml)
set -euo pipefail
cd "$(dirname "$0")/../.."
Z=build-ios; V=$(sed -n "s/^.*AC\.VERSION = '\([0-9.]*\)'.*$/\1/p" data.js | head -1); WAS=${1:-projekt}

rm -rf build-ios; mkdir -p "$Z/www"
cp tools/ios/package.json tools/ios/package-lock.json tools/ios/capacitor.config.json "$Z/"
cp index.html ./*.js ./*.png ./*.webmanifest ./*.woff2 "$Z/www/"
if [ "$WAS" = pruefen ]; then   # Sonde: führt in der App aus, was tests/iphone.mjs ihr schickt
  cp tests/iphone/sonde.js "$Z/www/"
  python3 - "$Z/www/index.html" <<'PY'
import sys
p = sys.argv[1]; s = open(p, encoding='utf8').read(); assert s.count('</body>') == 1
open(p, 'w', encoding='utf8').write(s.replace('</body>', '<script src="sonde.js"></script></body>'))
PY
fi
(cd "$Z" && npm ci --no-audit --no-fund && npx cap add ios)
python3 tools/ios/projekt.py "$Z/ios/App" "$V" $([ "$WAS" = pruefen ] && echo test || true)

P="$Z/ios/App/App.xcodeproj"
case "$WAS" in
  projekt) ;;
  pruefen)
    xcodebuild build -project "$P" -scheme App -configuration Release -sdk iphonesimulator -destination 'generic/platform=iOS Simulator' -derivedDataPath "$Z/dd" -quiet CODE_SIGNING_ALLOWED=NO COMPILER_INDEX_STORE_ENABLE=NO
    mkdir -p "$Z/finger" && cp tests/iphone/project.yml tests/iphone/Finger.swift "$Z/finger/" && (cd "$Z/finger" && xcodegen generate --quiet)   # der Finger: tippt und wischt im Simulator
    xcodebuild build-for-testing -project "$Z/finger/Finger.xcodeproj" -scheme Finger -destination 'generic/platform=iOS Simulator' -derivedDataPath "$Z/dd-finger" -quiet COMPILER_INDEX_STORE_ENABLE=NO
    ls -d "$Z"/dd/Build/Products/Release-iphonesimulator/App.app "$Z"/dd-finger/Build/Products/*/*.app ;;
  store)
    : "${APPLE_TEAM:?Team-ID fehlt}" "${APPLE_KEY_ID:?Schlüssel-ID fehlt}" "${APPLE_ISSUER:?Aussteller-ID fehlt}" "${APPLE_KEY_DATEI:?Pfad zur .p8-Datei fehlt}"
    K=(-allowProvisioningUpdates -authenticationKeyPath "$APPLE_KEY_DATEI" -authenticationKeyID "$APPLE_KEY_ID" -authenticationKeyIssuerID "$APPLE_ISSUER")
    xcodebuild archive -project "$P" -scheme App -configuration Release -destination 'generic/platform=iOS' -archivePath "$Z/App.xcarchive" -quiet DEVELOPMENT_TEAM="$APPLE_TEAM" CODE_SIGN_STYLE=Automatic "${K[@]}"
    python3 -c "import plistlib,sys;plistlib.dump({'method':'app-store-connect','destination':'upload','teamID':sys.argv[1],'signingStyle':'automatic','manageAppVersionAndBuildNumber':False},open(sys.argv[2],'wb'))" "$APPLE_TEAM" "$Z/export.plist"
    xcodebuild -exportArchive -archivePath "$Z/App.xcarchive" -exportOptionsPlist "$Z/export.plist" -exportPath "$Z/fertig" "${K[@]}" ;;
  *) echo "Unbekannt: $WAS"; exit 2 ;;
esac
