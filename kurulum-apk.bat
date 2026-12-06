@echo off
chcp 65001 >nul
echo ==================================================
echo  ŞIHLI - Sifirdan Windows Android APK Kurulumu
echo ==================================================

where node >nul 2>nul
if %errorlevel% neq 0 (
  echo Hata: Node.js bulunamadi. Lutfen https://nodejs.org adresinden Node.js 20+ kurun.
  pause
  exit /b 1
)

echo [1/6] Sabitlenmis proje ve Capacitor 6 bagimliliklari yukleniyor...
call npm install --legacy-peer-deps
if %errorlevel% neq 0 goto :error

echo [2/6] Guncel gorseller ve kod ile web uygulamasi derleniyor (dist)...
if exist "dist" rmdir /s /q dist
call npm run build
if %errorlevel% neq 0 goto :error

if not exist "android" (
  echo [3/6] Android projesi sifirdan olusturuluyor...
  call npx cap add android
  if %errorlevel% neq 0 goto :error
) else (
  echo [3/6] Mevcut Android klasoru guncelleniyor...
)

echo [4/6] Tam oturan logo ve acilis gorselleri hazirlaniyor...
if exist "assets" rmdir /s /q assets
mkdir assets
copy /Y "src\assets\image\icon-only.png" "assets\icon-only.png" >nul
copy /Y "src\assets\image\icon-foreground.png" "assets\icon-foreground.png" >nul
copy /Y "src\assets\image\icon-background.png" "assets\icon-background.png" >nul
copy /Y "src\assets\image\splash.png" "assets\splash.png" >nul
copy /Y "src\assets\image\splash-dark.png" "assets\splash-dark.png" >nul

call npx capacitor-assets generate --android --iconBackgroundColor "#FFFFFF" --splashBackgroundColor "#F7F7F5" --splashBackgroundColorDark "#16181D"
if exist "assets" rmdir /s /q assets

echo [5/6] Gorunur saat/pil cubugu, uygulama adi (ŞIHLI), navigasyon tuslari ve bildirim izinleri isleniyor...
node scripts\configure-android.mjs
if %errorlevel% neq 0 goto :error

echo [6/6] Capacitor Android senkronizasyonu ve Debug APK derlemesi...
call npx cap sync android
if %errorlevel% neq 0 goto :error
node scripts\configure-android.mjs
if %errorlevel% neq 0 goto :error

if exist "android\gradlew.bat" (
  echo Debug APK derleniyor...
  pushd android
  call gradlew.bat assembleDebug --no-daemon
  set BUILD_ERR=%errorlevel%
  popd
  if %BUILD_ERR% neq 0 goto :error
  copy /Y "android\app\build\outputs\apk\debug\app-debug.apk" "android\app\build\outputs\apk\debug\SIHLI.apk" >nul
  echo.
  echo BASARILI! APK dosyaniz olusturuldu:
  echo  -^> android\app\build\outputs\apk\debug\SIHLI.apk
) else (
  echo Android Studio ile acmak icin: npx cap open android
)
pause
exit /b 0

:error
echo.
echo Kurulum sirasinda bir hata olustu. Lutfen Node.js 20+, Java JDK 17 ve Android SDK ayarlarinizi kontrol edin.
pause
exit /b 1
