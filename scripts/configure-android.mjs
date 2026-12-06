import fs from 'node:fs';
import path from 'node:path';

const rootDir = process.cwd();
const androidResDir = path.join(rootDir, 'android', 'app', 'src', 'main', 'res');
const manifestPath = path.join(rootDir, 'android', 'app', 'src', 'main', 'AndroidManifest.xml');
const mainActivityPath = path.join(
  rootDir,
  'android',
  'app',
  'src',
  'main',
  'java',
  'org',
  'sihli',
  'dernek',
  'MainActivity.java'
);

if (!fs.existsSync(path.join(rootDir, 'android'))) {
  console.error('Hata: android klasoru bulunamadi. Once "npx cap add android" calistirilmalidir.');
  process.exit(1);
}

// 1. Copy notification small icon badge and create transparent splash_blank drawable
const badgeSrc = path.join(rootDir, 'src', 'assets', 'image', 'pwa-badge-96x96.png');
const drawableDir = path.join(androidResDir, 'drawable');
fs.mkdirSync(drawableDir, { recursive: true });
if (fs.existsSync(badgeSrc)) {
  fs.copyFileSync(badgeSrc, path.join(drawableDir, 'pwa_badge_96x96.png'));
}
fs.writeFileSync(
  path.join(drawableDir, 'splash_blank.xml'),
  `<?xml version="1.0" encoding="utf-8"?>
<shape xmlns:android="http://schemas.android.com/apk/res/android" android:shape="rectangle">
    <solid android:color="@android:color/transparent" />
    <size android:width="1dp" android:height="1dp" />
</shape>
`
);

// 2. Ensure adaptive launcher icon background always resolves (prevents mipmap/ic_launcher_background not found)
const valuesDir = path.join(androidResDir, 'values');
fs.mkdirSync(valuesDir, { recursive: true });
fs.writeFileSync(
  path.join(valuesDir, 'ic_launcher_background.xml'),
  `<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">#FFFFFF</color>\n</resources>\n`
);

// 2b. Force Android launcher & activity app_name to ŞIHLI (even if android/ already existed)
const stringsXmlPath = path.join(valuesDir, 'strings.xml');
if (fs.existsSync(stringsXmlPath)) {
  let stringsXml = fs.readFileSync(stringsXmlPath, 'utf8');
  if (/<string\s+name="app_name">.*?<\/string>/s.test(stringsXml)) {
    stringsXml = stringsXml.replace(
      /<string\s+name="app_name">.*?<\/string>/s,
      '<string name="app_name">ŞIHLI</string>'
    );
  } else {
    stringsXml = stringsXml.replace(
      '</resources>',
      '    <string name="app_name">ŞIHLI</string>\n</resources>'
    );
  }
  if (/<string\s+name="title_activity_main">.*?<\/string>/s.test(stringsXml)) {
    stringsXml = stringsXml.replace(
      /<string\s+name="title_activity_main">.*?<\/string>/s,
      '<string name="title_activity_main">ŞIHLI</string>'
    );
  } else {
    stringsXml = stringsXml.replace(
      '</resources>',
      '    <string name="title_activity_main">ŞIHLI</string>\n</resources>'
    );
  }
  fs.writeFileSync(stringsXmlPath, stringsXml);
} else {
  fs.writeFileSync(
    stringsXmlPath,
    `<?xml version='1.0' encoding='utf-8'?>\n<resources>\n    <string name="app_name">ŞIHLI</string>\n    <string name="title_activity_main">ŞIHLI</string>\n    <string name="package_name">org.sihli.dernek</string>\n    <string name="custom_url_scheme">org.sihli.dernek</string>\n</resources>\n`
  );
}

const mipmapHasBackgroundPng = [
  'mipmap-mdpi',
  'mipmap-hdpi',
  'mipmap-xhdpi',
  'mipmap-xxhdpi',
  'mipmap-xxxhdpi',
].some((density) => fs.existsSync(path.join(androidResDir, density, 'ic_launcher_background.png')));

const anyDpiDir = path.join(androidResDir, 'mipmap-anydpi-v26');
if (!mipmapHasBackgroundPng && fs.existsSync(anyDpiDir)) {
  for (const xmlName of ['ic_launcher.xml', 'ic_launcher_round.xml']) {
    const xmlPath = path.join(anyDpiDir, xmlName);
    if (fs.existsSync(xmlPath)) {
      const updated = fs
        .readFileSync(xmlPath, 'utf8')
        .replace(/@mipmap\/ic_launcher_background/g, '@color/ic_launcher_background');
      fs.writeFileSync(xmlPath, updated);
    }
  }
}

// 3. Remove stale values-v35 if present (Capacitor 6 uses compileSdkVersion = 34)
const valuesV35Dir = path.join(androidResDir, 'values-v35');
if (fs.existsSync(valuesV35Dir)) {
  fs.rmSync(valuesV35Dir, { recursive: true, force: true });
}

// 4. Write compatible non-fullscreen Android themes (API 22 - API 34)
// NOTE: Use transparent @drawable/splash_blank so Android 12+ never displays a blurry zoomed mipmap squircle on startup.
const valuesV23Dir = path.join(androidResDir, 'values-v23');
const valuesV27Dir = path.join(androidResDir, 'values-v27');
const valuesV29Dir = path.join(androidResDir, 'values-v29');
const valuesV31Dir = path.join(androidResDir, 'values-v31');

for (const dir of [valuesDir, valuesV23Dir, valuesV27Dir, valuesV29Dir, valuesV31Dir]) {
  fs.mkdirSync(dir, { recursive: true });
}

const baseStylesXml = `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <style name="AppTheme" parent="Theme.AppCompat.Light.DarkActionBar">
        <item name="colorPrimary">#981F35</item>
        <item name="colorPrimaryDark">#681525</item>
        <item name="colorAccent">#981F35</item>
    </style>

    <style name="AppTheme.NoActionBar" parent="Theme.AppCompat.Light.NoActionBar">
        <item name="windowActionBar">false</item>
        <item name="windowNoTitle">true</item>
        <item name="android:windowFullscreen">false</item>
        <item name="android:windowTranslucentStatus">false</item>
        <item name="android:windowTranslucentNavigation">false</item>
        <item name="android:windowDrawsSystemBarBackgrounds">true</item>
        <item name="android:statusBarColor">#F7F7F5</item>
        <item name="android:navigationBarColor">#FFFFFF</item>
        <item name="android:background">@null</item>
    </style>

    <style name="AppTheme.NoActionBarLaunch" parent="Theme.SplashScreen">
        <item name="windowSplashScreenBackground">#F7F7F5</item>
        <item name="windowSplashScreenAnimatedIcon">@drawable/splash_blank</item>
        <item name="windowSplashScreenAnimationDuration">0</item>
        <item name="postSplashScreenTheme">@style/AppTheme.NoActionBar</item>
        <item name="android:windowBackground">#F7F7F5</item>
        <item name="android:windowFullscreen">false</item>
        <item name="android:windowDrawsSystemBarBackgrounds">true</item>
        <item name="android:statusBarColor">#F7F7F5</item>
        <item name="android:navigationBarColor">#FFFFFF</item>
    </style>
</resources>
`;

const v23StylesXml = `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <style name="AppTheme.NoActionBar" parent="Theme.AppCompat.Light.NoActionBar">
        <item name="windowActionBar">false</item>
        <item name="windowNoTitle">true</item>
        <item name="android:windowFullscreen">false</item>
        <item name="android:windowTranslucentStatus">false</item>
        <item name="android:windowTranslucentNavigation">false</item>
        <item name="android:windowDrawsSystemBarBackgrounds">true</item>
        <item name="android:statusBarColor">#F7F7F5</item>
        <item name="android:navigationBarColor">#FFFFFF</item>
        <item name="android:windowLightStatusBar">true</item>
        <item name="android:background">@null</item>
    </style>

    <style name="AppTheme.NoActionBarLaunch" parent="Theme.SplashScreen">
        <item name="windowSplashScreenBackground">#F7F7F5</item>
        <item name="windowSplashScreenAnimatedIcon">@drawable/splash_blank</item>
        <item name="windowSplashScreenAnimationDuration">0</item>
        <item name="postSplashScreenTheme">@style/AppTheme.NoActionBar</item>
        <item name="android:windowBackground">#F7F7F5</item>
        <item name="android:windowFullscreen">false</item>
        <item name="android:windowDrawsSystemBarBackgrounds">true</item>
        <item name="android:statusBarColor">#F7F7F5</item>
        <item name="android:navigationBarColor">#FFFFFF</item>
        <item name="android:windowLightStatusBar">true</item>
    </style>
</resources>
`;

const v27StylesXml = `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <style name="AppTheme.NoActionBar" parent="Theme.AppCompat.Light.NoActionBar">
        <item name="windowActionBar">false</item>
        <item name="windowNoTitle">true</item>
        <item name="android:windowFullscreen">false</item>
        <item name="android:windowTranslucentStatus">false</item>
        <item name="android:windowTranslucentNavigation">false</item>
        <item name="android:windowDrawsSystemBarBackgrounds">true</item>
        <item name="android:statusBarColor">#F7F7F5</item>
        <item name="android:navigationBarColor">#FFFFFF</item>
        <item name="android:windowLightStatusBar">true</item>
        <item name="android:windowLightNavigationBar">true</item>
        <item name="android:background">@null</item>
    </style>

    <style name="AppTheme.NoActionBarLaunch" parent="Theme.SplashScreen">
        <item name="windowSplashScreenBackground">#F7F7F5</item>
        <item name="windowSplashScreenAnimatedIcon">@drawable/splash_blank</item>
        <item name="windowSplashScreenAnimationDuration">0</item>
        <item name="postSplashScreenTheme">@style/AppTheme.NoActionBar</item>
        <item name="android:windowBackground">#F7F7F5</item>
        <item name="android:windowFullscreen">false</item>
        <item name="android:windowDrawsSystemBarBackgrounds">true</item>
        <item name="android:statusBarColor">#F7F7F5</item>
        <item name="android:navigationBarColor">#FFFFFF</item>
        <item name="android:windowLightStatusBar">true</item>
        <item name="android:windowLightNavigationBar">true</item>
    </style>
</resources>
`;

const v29StylesXml = `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <style name="AppTheme.NoActionBar" parent="Theme.AppCompat.Light.NoActionBar">
        <item name="windowActionBar">false</item>
        <item name="windowNoTitle">true</item>
        <item name="android:windowFullscreen">false</item>
        <item name="android:windowTranslucentStatus">false</item>
        <item name="android:windowTranslucentNavigation">false</item>
        <item name="android:windowDrawsSystemBarBackgrounds">true</item>
        <item name="android:statusBarColor">#F7F7F5</item>
        <item name="android:navigationBarColor">#FFFFFF</item>
        <item name="android:windowLightStatusBar">true</item>
        <item name="android:windowLightNavigationBar">true</item>
        <item name="android:forceDarkAllowed">false</item>
        <item name="android:background">@null</item>
    </style>

    <style name="AppTheme.NoActionBarLaunch" parent="Theme.SplashScreen">
        <item name="windowSplashScreenBackground">#F7F7F5</item>
        <item name="windowSplashScreenAnimatedIcon">@drawable/splash_blank</item>
        <item name="windowSplashScreenAnimationDuration">0</item>
        <item name="postSplashScreenTheme">@style/AppTheme.NoActionBar</item>
        <item name="android:windowBackground">#F7F7F5</item>
        <item name="android:windowFullscreen">false</item>
        <item name="android:windowDrawsSystemBarBackgrounds">true</item>
        <item name="android:statusBarColor">#F7F7F5</item>
        <item name="android:navigationBarColor">#FFFFFF</item>
        <item name="android:windowLightStatusBar">true</item>
        <item name="android:windowLightNavigationBar">true</item>
        <item name="android:forceDarkAllowed">false</item>
    </style>
</resources>
`;

const v31StylesXml = `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <style name="AppTheme.NoActionBar" parent="Theme.AppCompat.Light.NoActionBar">
        <item name="windowActionBar">false</item>
        <item name="windowNoTitle">true</item>
        <item name="android:windowFullscreen">false</item>
        <item name="android:windowTranslucentStatus">false</item>
        <item name="android:windowTranslucentNavigation">false</item>
        <item name="android:windowDrawsSystemBarBackgrounds">true</item>
        <item name="android:statusBarColor">#F7F7F5</item>
        <item name="android:navigationBarColor">#FFFFFF</item>
        <item name="android:windowLightStatusBar">true</item>
        <item name="android:windowLightNavigationBar">true</item>
        <item name="android:forceDarkAllowed">false</item>
        <item name="android:windowSplashScreenBackground">#F7F7F5</item>
        <item name="android:windowSplashScreenAnimatedIcon">@drawable/splash_blank</item>
        <item name="android:windowSplashScreenAnimationDuration">0</item>
        <item name="android:background">@null</item>
    </style>

    <style name="AppTheme.NoActionBarLaunch" parent="Theme.SplashScreen">
        <item name="windowSplashScreenBackground">#F7F7F5</item>
        <item name="windowSplashScreenAnimatedIcon">@drawable/splash_blank</item>
        <item name="windowSplashScreenAnimationDuration">0</item>
        <item name="android:windowSplashScreenBackground">#F7F7F5</item>
        <item name="android:windowSplashScreenAnimatedIcon">@drawable/splash_blank</item>
        <item name="android:windowSplashScreenAnimationDuration">0</item>
        <item name="postSplashScreenTheme">@style/AppTheme.NoActionBar</item>
        <item name="android:windowBackground">#F7F7F5</item>
        <item name="android:windowFullscreen">false</item>
        <item name="android:windowDrawsSystemBarBackgrounds">true</item>
        <item name="android:statusBarColor">#F7F7F5</item>
        <item name="android:navigationBarColor">#FFFFFF</item>
        <item name="android:windowLightStatusBar">true</item>
        <item name="android:windowLightNavigationBar">true</item>
        <item name="android:forceDarkAllowed">false</item>
    </style>
</resources>
`;

fs.writeFileSync(path.join(valuesDir, 'styles.xml'), baseStylesXml);
fs.writeFileSync(path.join(valuesV23Dir, 'styles.xml'), v23StylesXml);
fs.writeFileSync(path.join(valuesV27Dir, 'styles.xml'), v27StylesXml);
fs.writeFileSync(path.join(valuesV29Dir, 'styles.xml'), v29StylesXml);
fs.writeFileSync(path.join(valuesV31Dir, 'styles.xml'), v31StylesXml);

// 5. Write null-safe MainActivity.java so non-fullscreen status bar, clock, battery, nav keys & native Excel/CSV export always work
fs.mkdirSync(path.dirname(mainActivityPath), { recursive: true });
const mainActivityJava = `package org.sihli.dernek;

import android.content.ContentResolver;
import android.content.ContentValues;
import android.content.Intent;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.provider.MediaStore;
import android.util.Base64;
import android.view.View;
import android.view.Window;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;
import android.widget.Toast;
import androidx.core.content.FileProvider;
import androidx.core.graphics.ColorUtils;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.BridgeActivity;
import java.io.File;
import java.io.FileOutputStream;
import java.io.OutputStream;

public class MainActivity extends BridgeActivity {

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        applyInitialSystemBars();
        enforceVisibleSystemBars();
        registerExportBridge();
    }

    @Override
    public void onResume() {
        super.onResume();
        enforceVisibleSystemBars();
    }

    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus) {
            enforceVisibleSystemBars();
        }
    }

    private void registerExportBridge() {
        try {
            if (this.bridge != null && this.bridge.getWebView() != null) {
                WebView webView = this.bridge.getWebView();
                webView.addJavascriptInterface(new NativeExportBridge(), "SihliNativeExport");
            }
        } catch (Throwable ignored) {
        }
    }

    private class NativeExportBridge {
        @JavascriptInterface
        public boolean saveAndOpenFile(final String fileName, final String mimeType, final String base64Content) {
            try {
                final String safeName = (fileName == null || fileName.trim().isEmpty())
                    ? "Sihli_Rapor.xlsx"
                    : fileName.replaceAll("[^a-zA-Z0-9._-]", "_");
                final String safeMime = (mimeType == null || mimeType.trim().isEmpty())
                    ? "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
                    : mimeType;
                final byte[] bytes = Base64.decode(base64Content, Base64.DEFAULT);

                final File cacheFile = new File(getCacheDir(), safeName);
                try (FileOutputStream fos = new FileOutputStream(cacheFile)) {
                    fos.write(bytes);
                    fos.flush();
                }

                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                    try {
                        ContentResolver resolver = getContentResolver();
                        ContentValues values = new ContentValues();
                        values.put(MediaStore.Downloads.DISPLAY_NAME, safeName);
                        values.put(MediaStore.Downloads.MIME_TYPE, safeMime);
                        values.put(MediaStore.Downloads.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS);
                        Uri dlUri = resolver.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, values);
                        if (dlUri != null) {
                            try (OutputStream os = resolver.openOutputStream(dlUri)) {
                                if (os != null) {
                                    os.write(bytes);
                                    os.flush();
                                }
                            }
                        }
                    } catch (Throwable ignored) {
                    }
                } else {
                    try {
                        File extDownloads = getExternalFilesDir(Environment.DIRECTORY_DOWNLOADS);
                        if (extDownloads != null) {
                            extDownloads.mkdirs();
                            try (FileOutputStream fos = new FileOutputStream(new File(extDownloads, safeName))) {
                                fos.write(bytes);
                                fos.flush();
                            }
                        }
                    } catch (Throwable ignored) {
                    }
                }

                runOnUiThread(new Runnable() {
                    @Override
                    public void run() {
                        try {
                            Toast.makeText(
                                MainActivity.this,
                                safeName + " \\u0130ndirilenler klas\\u00f6r\\u00fcne kaydedildi.",
                                Toast.LENGTH_LONG
                            ).show();

                            Uri shareUri = FileProvider.getUriForFile(
                                MainActivity.this,
                                getPackageName() + ".fileprovider",
                                cacheFile
                            );

                            try {
                                Intent viewIntent = new Intent(Intent.ACTION_VIEW);
                                viewIntent.setDataAndType(shareUri, safeMime);
                                viewIntent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK);
                                startActivity(Intent.createChooser(viewIntent, safeName));
                            } catch (Throwable viewError) {
                                Intent sendIntent = new Intent(Intent.ACTION_SEND);
                                sendIntent.setType(safeMime);
                                sendIntent.putExtra(Intent.EXTRA_STREAM, shareUri);
                                sendIntent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                                startActivity(Intent.createChooser(sendIntent, safeName));
                            }
                        } catch (Throwable ignored) {
                        }
                    }
                });
                return true;
            } catch (Throwable ignored) {
                return false;
            }
        }
    }

    private void applyInitialSystemBars() {
        try {
            Window window = getWindow();
            if (window == null) {
                return;
            }
            window.clearFlags(
                WindowManager.LayoutParams.FLAG_FULLSCREEN
                    | WindowManager.LayoutParams.FLAG_TRANSLUCENT_STATUS
                    | WindowManager.LayoutParams.FLAG_TRANSLUCENT_NAVIGATION
            );
            window.addFlags(WindowManager.LayoutParams.FLAG_DRAWS_SYSTEM_BAR_BACKGROUNDS);
            window.setStatusBarColor(Color.parseColor("#F7F7F5"));
            window.setNavigationBarColor(Color.parseColor("#FFFFFF"));
        } catch (Throwable ignored) {
        }
    }

    private void enforceVisibleSystemBars() {
        try {
            Window window = getWindow();
            if (window == null) {
                return;
            }
            window.clearFlags(
                WindowManager.LayoutParams.FLAG_FULLSCREEN
                    | WindowManager.LayoutParams.FLAG_TRANSLUCENT_STATUS
                    | WindowManager.LayoutParams.FLAG_TRANSLUCENT_NAVIGATION
            );
            window.addFlags(WindowManager.LayoutParams.FLAG_DRAWS_SYSTEM_BAR_BACKGROUNDS);
            WindowCompat.setDecorFitsSystemWindows(window, true);

            View decorView = window.getDecorView();
            if (decorView == null) {
                return;
            }
            WindowInsetsControllerCompat controller = WindowCompat.getInsetsController(window, decorView);
            if (controller != null) {
                controller.show(WindowInsetsCompat.Type.statusBars() | WindowInsetsCompat.Type.navigationBars());

                boolean isLightStatus = ColorUtils.calculateLuminance(window.getStatusBarColor()) > 0.45;
                boolean isLightNav = ColorUtils.calculateLuminance(window.getNavigationBarColor()) > 0.45;
                controller.setAppearanceLightStatusBars(isLightStatus);
                controller.setAppearanceLightNavigationBars(isLightNav);
            }
        } catch (Throwable ignored) {
        }
    }
}
`;
fs.writeFileSync(mainActivityPath, mainActivityJava);

// 6. Ensure file_paths.xml supports cache, files, and external paths for FileProvider (.xlsx / .csv sharing)
const xmlDir = path.join(androidResDir, 'xml');
fs.mkdirSync(xmlDir, { recursive: true });
fs.writeFileSync(
  path.join(xmlDir, 'file_paths.xml'),
  `<?xml version="1.0" encoding="utf-8"?>
<paths xmlns:android="http://schemas.android.com/apk/res/android">
    <cache-path name="my_cache_images" path="." />
    <files-path name="my_files" path="." />
    <external-path name="my_images" path="." />
    <external-files-path name="my_external_files" path="." />
</paths>
`
);

// 7. Write android/local.properties when ANDROID_HOME / ANDROID_SDK_ROOT is defined
const sdkDirEnv = process.env.ANDROID_HOME || process.env.ANDROID_SDK_ROOT;
if (sdkDirEnv && fs.existsSync(sdkDirEnv)) {
  const normalizedSdk = sdkDirEnv.replace(/\\/g, '\\\\');
  fs.writeFileSync(path.join(rootDir, 'android', 'local.properties'), `sdk.dir=${normalizedSdk}\n`);
}

// 8. Patch AndroidManifest.xml with safe notification / lock-screen permissions, FileProvider queries, and adjustResize
// Note: Omit restricted USE_EXACT_ALARM (Android 14+ blocks non-calendar/alarm apps on many OEMs);
// LocalNotificationManager safely handles SCHEDULE_EXACT_ALARM with automatic fallback.
if (fs.existsSync(manifestPath)) {
  let manifestXml = fs.readFileSync(manifestPath, 'utf8');
  manifestXml = manifestXml.replace(/\s*<uses-permission android:name="android\.permission\.USE_EXACT_ALARM"\s*\/>/g, '');
  const permissions = [
    'android.permission.INTERNET',
    'android.permission.POST_NOTIFICATIONS',
    'android.permission.SCHEDULE_EXACT_ALARM',
    'android.permission.RECEIVE_BOOT_COMPLETED',
    'android.permission.WAKE_LOCK',
    'android.permission.VIBRATE',
  ];
  for (const permission of permissions) {
    if (!manifestXml.includes(permission)) {
      manifestXml = manifestXml.replace(
        '<application',
        `    <uses-permission android:name="${permission}" />\n    <application`
      );
    }
  }
  if (!manifestXml.includes('<queries>')) {
    manifestXml = manifestXml.replace(
      '</manifest>',
      `    <queries>\n        <intent>\n            <action android:name="android.intent.action.VIEW" />\n            <data android:mimeType="*/*" />\n        </intent>\n        <intent>\n            <action android:name="android.intent.action.SEND" />\n            <data android:mimeType="*/*" />\n        </intent>\n    </queries>\n</manifest>`
    );
  }
  if (!manifestXml.includes('android:windowSoftInputMode')) {
    manifestXml = manifestXml.replace(
      'android:name=".MainActivity"',
      'android:name=".MainActivity"\n            android:windowSoftInputMode="adjustResize"'
    );
  }
  manifestXml = manifestXml
    .replace(/android:label="Şıhlı Yardımlaşma ve Dayanışma Derneği"/g, 'android:label="@string/app_name"')
    .replace(/android:label="Şıhlı Derneği"/g, 'android:label="@string/app_name"')
    .replace(/android:label="Şıhlı Dernek"/g, 'android:label="@string/app_name"');
  fs.writeFileSync(manifestPath, manifestXml);
}

console.log('Android gorunum (saat/pil/tuslar), launcher ikonu, MainActivity, Excel FileProvider ve bildirim izinleri basariyla islendi.');
