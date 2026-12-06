#!/usr/bin/env bash
set -euo pipefail

echo "=================================================="
echo " ŞIHLI - Sifirdan Android APK Kurulumu"
echo "=================================================="

if ! command -v node >/dev/null 2>&1; then
  echo "Hata: Node.js kurulu degil. Lutfen https://nodejs.org adresinden Node.js 20+ kurun."
  exit 1
fi

echo "[1/6] Sabitlenmis proje ve Capacitor 6 bagimliliklari yukleniyor..."
npm install --legacy-peer-deps

echo "[2/6] Guncel gorseller ve kod ile web paketi derleniyor (dist)..."
rm -rf dist
npm run build

if [ ! -d "android" ]; then
  echo "[3/6] Android projesi sifirdan olusturuluyor..."
  npx cap add android
else
  echo "[3/6] Mevcut Android klasoru guncelleniyor..."
fi

echo "[4/6] Tam oturan logo ve acilis gorselleri hazirlaniyor..."
rm -rf assets
mkdir -p assets
cp src/assets/image/icon-only.png assets/icon-only.png
cp src/assets/image/icon-foreground.png assets/icon-foreground.png
cp src/assets/image/icon-background.png assets/icon-background.png
cp src/assets/image/splash.png assets/splash.png
cp src/assets/image/splash-dark.png assets/splash-dark.png

npx capacitor-assets generate --android --iconBackgroundColor '#FFFFFF' --splashBackgroundColor '#F7F7F5' --splashBackgroundColorDark '#16181D' || true
rm -rf assets

echo "[5/6] Gorunur saat/pil cubugu, uygulama adi (ŞIHLI), navigasyon tuslari ve bildirim izinleri isleniyor..."
node scripts/configure-android.mjs

echo "[6/6] Capacitor Android senkronizasyonu ve Debug APK derlemesi..."
npx cap sync android
node scripts/configure-android.mjs

if [ -f "android/gradlew" ]; then
  chmod +x android/gradlew
  echo "Debug APK derleniyor..."
  (cd android && ./gradlew assembleDebug --no-daemon)
  cp -f android/app/build/outputs/apk/debug/app-debug.apk android/app/build/outputs/apk/debug/SIHLI.apk
  echo ""
  echo "BASARILI! APK dosyaniz hazir:"
  echo " -> android/app/build/outputs/apk/debug/SIHLI.apk"
else
  echo "Android Studio ile acmak icin: npx cap open android"
fi
