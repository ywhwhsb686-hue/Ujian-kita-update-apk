# Panduan Build APK Android — Ujian Kita - ExamBrowser (v1.1.5)

Proyek ini telah dikonfigurasi menggunakan **Capacitor** (`capacitor.config.ts`) dengan identitas resmi:

- **Nama Aplikasi (`appName`)**: `Ujian Kita - ExamBrowser`
- **Package / Application ID (`appId`)**: `com.rwnt.ujiankita.exambrowser`
- **Direktori Build Web (`webDir`)**: `dist`

---

## 1. Persiapan & Build Lokal (Capacitor + Gradle)

Pastikan **Node.js 20+** dan **Java JDK 21** (serta Android SDK / Android Studio) sudah terpasang:

```bash
# 1. Pasang dependensi proyek
npm ci

# 2. Build aplikasi web ke folder dist/
npm run build

# 3. Tambahkan platform Android (jika folder android/ belum ada)
npx cap add android

# 4. Sinkronkan aset dist/ dan konfigurasi ke proyek Android
npx cap sync android

# 5. Build Debug APK melalui Gradle
cd android
./gradlew assembleDebug
```

Hasil Debug APK akan tersedia di:
`android/app/build/outputs/apk/debug/app-debug.apk`

---

## 2. Build Otomatis via GitHub Actions

Workflow siap pakai tersedia di `.github/workflows/build-apk.yml`. Saat kode didorong ke branch `main` atau dijalankan manual lewat tab **Actions -> Build Android APK -> Run workflow**, workflow akan:

1. Menjalankan `npm ci` dan `npm run build` untuk menghasilkan `dist/`.
2. Menjalankan `npx cap add android` (jika folder `android/` belum ada) dan `npx cap sync android`.
3. Menjalankan `./gradlew assembleDebug` secara otomatis (atau `./gradlew assembleRelease` apabila secret signing `ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, dan `ANDROID_KEY_PASSWORD` ditambahkan di repository GitHub).
4. Mengunggah file `.apk` sebagai artifact bernama **`ujian-kita-exambrowser-apk`** yang dapat diunduh langsung dari halaman hasil workflow run.

---

## 3. Penempatan Aset Ikon APK

Sumber ikon utama aplikasi berada di `public/assets/app-icon.png` (`1254x1254` PNG). Setelah menjalankan `npx cap add android`, salin atau generate ikon peluncur Android menggunakan Android Studio **Image Asset Studio** atau `@capacitor/assets` ke struktur:

- `android/app/src/main/res/mipmap-mdpi/ic_launcher.png` (`48x48`)
- `android/app/src/main/res/mipmap-hdpi/ic_launcher.png` (`72x72`)
- `android/app/src/main/res/mipmap-xhdpi/ic_launcher.png` (`96x96`)
- `android/app/src/main/res/mipmap-xxhdpi/ic_launcher.png` (`144x144`)
- `android/app/src/main/res/mipmap-xxxhdpi/ic_launcher.png` (`192x192`)
- `android/app/src/main/res/mipmap-anydpi-v26/ic_launcher.xml` & `ic_launcher_round.xml`

---

## 4. Catatan Penting Lapisan Native Android (Keamanan Sistem)

> **Catatan Teknis:** Fitur penguncian di level sistem operasi Android seperti **penguncian bilah status (*status bar*) agar tidak dapat ditarik**, **deteksi/pencegahan *floating app*, *split screen*, dan *Picture-in-Picture***, pemblokiran *ActionMode* salin-tempel pada WebView lintas domain, serta pembacaan *notch/cutout* perangkat (`DisplayCutout`) **bergantung pada lapisan *native* Android** saat APK dijalankan di perangkat.

Pada lapisan web, aplikasi sudah memanggil jembatan `window.AndroidExamBridge` (`src/services/androidBridge.ts`). Setelah menjalankan `npx cap add android`, lengkapi `MainActivity` dan `AndroidManifest.xml` di folder `android/` agar selaras dengan jembatan tersebut:

1. **`AndroidManifest.xml`**:
   - Atur `android:resizeableActivity="false"` dan `android:supportsPictureInPicture="false"` pada `<activity>`.
   - Tambahkan izin kamera (`<uses-permission android:name="android.permission.CAMERA" />`) untuk fitur Scan QR.
2. **`MainActivity` (`FLAG_SECURE`, Immersive Mode & Lock Task)**:
   - Aktifkan `WindowManager.LayoutParams.FLAG_SECURE`, `WindowCompat.setDecorFitsSystemWindows(window, false)`, dan *Immersive Sticky Mode* selama sesi ujian berlangsung.
   - Hubungkan `@JavascriptInterface` bernama `AndroidExamBridge` ke WebView dengan method: `startExamLockMode()`, `stopExamLockMode()`, `collapseStatusBar()`, `hasOverlayRisk()`, `isInMultiWindowMode()`, `getDisplayCutoutTopPx()`, `getBatteryLevel()`, dan `isBatteryCharging()`.
   - Panggil `startLockTask()` saat `startExamLockMode()` dan `stopLockTask()` saat `stopExamLockMode()`, serta teruskan event `onBackPressed`, `onUserLeaveHint`, dan `onMultiWindowModeChanged` ke callback JS (`window.onAndroidBackPressed()`, `window.onAndroidHomeOrRecentPressed()`, `window.onAndroidFloatingAppDetected()`).
