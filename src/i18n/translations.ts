import { AppLanguage } from '../types/exam';

export interface AppStrings {
  appName: string;
  navExam: string;
  navHistory: string;
  navSettings: string;
  scanShortcutLabel: string;
  online: string;
  offline: string;
  batterySimSuffix: string;
  panicLockBtn: string;
  exitBtn: string;
  // Beranda / Portal Ujian
  homeHeading: string;
  homeSubtitle: string;
  sessionTitleLabel: string;
  sessionTitlePlaceholder: string;
  examUrlLabel: string;
  examUrlHelper: string;
  examUrlPlaceholder: string;
  startExamBtn: string;
  qrSectionTitle: string;
  qrSectionDesc: string;
  scanQrBtn: string;
  protocolNote: string;
  // Validasi URL & Penguncian Sesi Selesai
  urlEmptyError: string;
  urlBlockedError: string;
  urlProtocolError: string;
  urlInvalidError: string;
  sessionLockedCompletedError: string;
  // Persetujuan Aturan Ujian & Kesiapan Aksesibilitas Android
  examAgreementTitle: string;
  examAgreementLabel: string;
  examAgreementRequiredError: string;
  readinessSectionTitle: string;
  readinessModeNative: string;
  readinessModeWeb: string;
  readinessAccessibilityActive: string;
  readinessAccessibilityGuide: string;
  accessibilityBtn: string;
  accessibilityWebNotice: string;
  // Pop-up Persetujuan Masuk Ujian
  consentModalTitle: string;
  consentModalSubtitle: string;
  consentLockTitle: string;
  consentLockDesc: string;
  consentVolumeNote: string;
  consentAccessibilityTitle: string;
  consentAccessibilityDesc: string;
  consentOpenAccessibilityBtn: string;
  consentConfirmBtn: string;
  cancelBtn: string;
  openConsentShortcutBtn: string;
  // Pemindai QR
  qrTitle: string;
  qrSubtitle: string;
  qrStarting: string;
  qrInactiveTitle: string;
  qrInactiveDesc: string;
  qrUploadBtn: string;
  qrNotFound: string;
  qrReadError: string;
  qrCameraError: string;
  qrCameraUnavailable: string;
  closeBtn: string;
  // Peringatan Ujian Aktif & Aturan Bertingkat Back / Home
  backPopupExactText: string;
  lightExitWarningTitle: string;
  lightExitAttemptCounter: string;
  backPopupContinueBtn: string;
  screenExitExactWarning: string;
  severeViolationHandleBtn: string;
  severeViolationLogged: string;
  sessionEndedNormal: string;
  panicOverlayTitle: string;
  panicOverlayDesc: string;
  unlockPanicBtn: string;
  exitConfirmTitle: string;
  exitConfirmDesc: string;
  exitConfirmBtn: string;
  continueExamBtn: string;
  reloadExamBtn: string;
  webIframeFallbackNote: string;
  // Histori Pengerjaan
  historyTitle: string;
  historySubtitle: string;
  historyCanDeleteInPrefix: string;
  daysUnit: string;
  hoursUnit: string;
  minutesUnit: string;
  historyUnlocksAt: string;
  historyUnlockedReady: string;
  historyDeleteBtn: string;
  historyClearedMsg: string;
  historyEmptyTitle: string;
  historyEmptyDesc: string;
  historyEmptyHint: string;
  historySessionCountLabel: string;
  startTimeLabel: string;
  endTimeLabel: string;
  durationLabel: string;
  unauthorizedExitLabel: string;
  statusBarAttemptsLabel: string;
  timesUnit: string;
  minutesShort: string;
  secondsShort: string;
  reasonNormal: string;
  reasonFloatingApp: string;
  reasonScreenExit: string;
  // Menu Utama & Sub-menu Pengaturan
  settingsTitle: string;
  settingsSubtitle: string;
  backToSettingsBtn: string;
  menuAppearanceTitle: string;
  menuAppearanceDesc: string;
  menuLanguageTitle: string;
  menuLanguageDesc: string;
  menuSecurityTitle: string;
  menuSecurityDesc: string;
  menuDiagnosticsTitle: string;
  menuDiagnosticsDesc: string;
  menuAboutTitle: string;
  menuAboutDesc: string;
  // Tema & Palet Warna
  uiStyleLabel: string;
  uiStyleDesc: string;
  dayPeriodLabel: string;
  dayPeriodDesc: string;
  dayPeriodSiang: string;
  dayPeriodSiangDesc: string;
  dayPeriodMalam: string;
  dayPeriodMalamDesc: string;
  appearanceBaseTitle: string;
  appearanceThemesTitle: string;
  styleLiquidGlass: string;
  styleLiquidGlassDesc: string;
  styleStandard: string;
  styleStandardDesc: string;
  styleDark: string;
  styleDarkDesc: string;
  styleDaylight: string;
  styleDaylightDesc: string;
  styleAutumn: string;
  styleAutumnDesc: string;
  styleRobot: string;
  styleRobotDesc: string;
  styleRetro: string;
  styleRetroDesc: string;
  paletteLabel: string;
  paletteDesc: string;
  paletteSageSand: string;
  paletteSageSandDesc: string;
  paletteTerracottaCream: string;
  paletteTerracottaCreamDesc: string;
  paletteSlateMint: string;
  paletteSlateMintDesc: string;
  paletteEmerald: string;
  paletteEmeraldDesc: string;
  paletteIndigo: string;
  paletteIndigoDesc: string;
  paletteAmber: string;
  paletteAmberDesc: string;
  paletteSlate: string;
  paletteSlateDesc: string;
  paletteSageOlive: string;
  paletteSageOliveDesc: string;
  paletteForestCream: string;
  paletteForestCreamDesc: string;
  paletteSapphireSlate: string;
  paletteSapphireSlateDesc: string;
  performanceModeLabel: string;
  performanceModeDesc: string;
  performanceAuto: string;
  performanceOn: string;
  performanceOff: string;
  toneAdjustTitle: string;
  toneAdjustDesc: string;
  tonePresetDingin: string;
  tonePresetNetral: string;
  tonePresetWarm: string;
  tonePresetCustom: string;
  toneBalanceLabel: string;
  tonePreviewBtn: string;
  tonePreviewHighlight: string;
  // Bahasa
  languageLabel: string;
  languageDesc: string;
  languageIdDesc: string;
  languageEnDesc: string;
  // Keamanan & Sesi
  securitySectionTitle: string;
  defaultSessionLabel: string;
  saveBtn: string;
  savedNotice: string;
  autoFloatingRuleTitle: string;
  autoFloatingRuleDesc: string;
  fixedAlarmPolicyTitle: string;
  fixedAlarmPolicyDesc: string;
  crossDomainSelectionNoteTitle: string;
  crossDomainSelectionNoteDesc: string;
  androidStatusBarNoteTitle: string;
  androidStatusBarNoteDesc: string;
  // Diagnostik
  diagSubtitle: string;
  diagRefreshBtn: string;
  diagInternetLabel: string;
  diagBatteryLabel: string;
  diagCutoutLabel: string;
  diagAlarmLabel: string;
  diagTestAlarmBtn: string;
  diagStopAlarmBtn: string;
  diagActive: string;
  diagCutoutSafe: string;
  diagBatterySourceNative: string;
  diagBatterySourceWeb: string;
  diagBatterySourceSim: string;
  // Tentang & Pengembang
  aboutSectionTitle: string;
  aboutVersionLabel: string;
  aboutDesc: string;
  developerSectionTitle: string;
  creatorNameLabel: string;
  developerLabel: string;
  gmailFeedbackTitle: string;
  gmailFeedbackDesc: string;
  sendGmailBtn: string;
  copyEmailBtn: string;
  copiedEmailNotice: string;
  supportSectionTitle: string;
  supportSectionDesc: string;
  supportQrAlt: string;
}

export const TRANSLATIONS: Record<AppLanguage, AppStrings> = {
  id: {
    appName: 'Ujian Kita - ExamBrowser',
    navExam: 'Beranda',
    navHistory: 'Histori',
    navSettings: 'Pengaturan',
    scanShortcutLabel: 'Pindai QR',
    online: 'Terhubung',
    offline: 'Luring',
    batterySimSuffix: 'Sim',
    panicLockBtn: 'Kunci Layar',
    exitBtn: 'Selesai',
    homeHeading: 'Masuk Ruang Ujian',
    homeSubtitle:
      'Tempel link soal dari pengawas atau pindai QR untuk memulai ujian.',
    sessionTitleLabel: 'Nama Ujian (Opsional)',
    sessionTitlePlaceholder: 'Contoh: Penilaian Akhir Semester',
    examUrlLabel: 'Link Soal Ujian',
    examUrlHelper:
      'Masukkan atau tempel tautan soal di bawah ini.',
    examUrlPlaceholder: 'Tempel link ujian di sini (https://...)',
    startExamBtn: 'Masuk Ujian',
    qrSectionTitle: 'Scan QR Soal Ujian',
    qrSectionDesc:
      'Punya kartu atau gambar QR soal dari pengawas? Pindai langsung lewat kamera atau galeri.',
    scanQrBtn: 'Scan QR Soal Ujian',
    protocolNote:
      'Tautan soal akan dihapus otomatis setelah ujian selesai. Sesi yang sudah selesai dikunci hingga diberikan tautan atau kode QR baru.',
    urlEmptyError: 'Masukkan tautan soal ujian terlebih dahulu.',
    urlBlockedError: 'Format tautan ini tidak diizinkan demi keamanan ujian.',
    urlProtocolError: 'Tautan ujian harus diawali dengan https:// atau http://.',
    urlInvalidError: 'Format tautan ujian tidak valid. Periksa kembali alamat yang dimasukkan.',
    sessionLockedCompletedError:
      'Sesi untuk tautan ini sudah selesai dan dikunci. Gunakan tautan baru atau pindai kode QR baru dari pengawas.',
    examAgreementTitle: 'Persetujuan Aturan Ujian',
    examAgreementLabel:
      'Saya bersedia mengikuti ujian dalam layar penuh terkunci, tidak keluar dari aplikasi, tidak menarik bilah status, serta tidak membuka aplikasi mengambang atau layar belah.',
    examAgreementRequiredError:
      'Centang persetujuan aturan ujian terlebih dahulu sebelum masuk ke ruang ujian.',
    readinessSectionTitle: 'Kesiapan Perangkat & Aksesibilitas',
    readinessModeNative: 'Mode APK Android Native aktif (FLAG_SECURE dan Lock Task).',
    readinessModeWeb: 'Mode Pratinjau Web aktif (penguncian sistem penuh berjalan di APK Android).',
    readinessAccessibilityActive: 'Layanan Aksesibilitas terdeteksi aktif.',
    readinessAccessibilityGuide: 'Aksesibilitas perlu diatur di Pengaturan Android.',
    accessibilityBtn: 'Pengaturan Aksesibilitas',
    accessibilityWebNotice:
      'Menu Pengaturan Aksesibilitas sistem hanya dapat dibuka langsung saat aplikasi dijalankan sebagai APK Android.',
    consentModalTitle: 'Konfirmasi & Persetujuan Ujian',
    consentModalSubtitle:
      'Setujui aturan pengamanan layar dan cek izin aksesibilitas sebelum memulai sesi.',
    consentLockTitle: 'Kunci Layar Saat Pengerjaan Ujian',
    consentLockDesc:
      'Saya bersedia mengikuti ujian dalam mode layar penuh terkunci, tidak keluar dari aplikasi, tidak membuka aplikasi mengambang atau layar belah, dan tidak menurunkan volume perangkat selama ujian berlangsung.',
    consentVolumeNote: 'Volume perangkat otomatis dijaga aktif minimal 70%.',
    consentAccessibilityTitle: 'Izin & Pengaturan Aksesibilitas',
    consentAccessibilityDesc:
      'Saya telah memeriksa pengaturan Aksesibilitas perangkat agar proteksi layar ujian berjalan optimal.',
    consentOpenAccessibilityBtn: 'Buka Pengaturan Aksesibilitas',
    consentConfirmBtn: 'Setuju & Masuk Ujian',
    cancelBtn: 'Batal',
    openConsentShortcutBtn: 'Cek Izin & Aksesibilitas',
    qrTitle: 'Pindai Kode QR Ujian',
    qrSubtitle: 'Arahkan kamera ke kode QR soal atau unggah gambar QR.',
    qrStarting: 'Menyiapkan kamera...',
    qrInactiveTitle: 'Kamera tidak aktif.',
    qrInactiveDesc: 'Unggah gambar kode QR dari perangkat untuk membaca tautan ujian.',
    qrUploadBtn: 'Unggah Gambar QR',
    qrNotFound: 'Kode QR tidak ditemukan pada gambar tersebut.',
    qrReadError: 'Berkas gambar tidak dapat dibaca.',
    qrCameraError: 'Akses kamera tidak tersedia. Silakan unggah gambar kode QR soal.',
    qrCameraUnavailable:
      'Kamera tidak didukung oleh peramban ini. Gunakan tombol unggah gambar QR.',
    closeBtn: 'Tutup',
    backPopupExactText: 'Eits, mau keluar ya? Kunci lagi gih!',
    lightExitWarningTitle: 'Peringatan: Tetap di Ruang Ujian!',
    lightExitAttemptCounter:
      'Percobaan keluar ringan ke-{count} dari batas {max}. Lebih dari {max} kali akan membunyikan alarm kuat.',
    backPopupContinueBtn: 'Kembali ke Ujian',
    screenExitExactWarning: 'TERDETEKSI KELUAR LAYAR, TINDAKAN AKAN DIREKAM.',
    severeViolationHandleBtn: 'Tutup & Lihat Histori',
    severeViolationLogged:
      'Sesi dihentikan karena pelanggaran layar atau jendela mengambang, dan tautan ujian telah dihapus otomatis.',
    sessionEndedNormal:
      'Sesi ujian selesai. Catatan status Selesai dan durasi pengerjaan telah disimpan di Histori.',
    panicOverlayTitle: 'Layar Dikunci Sementara',
    panicOverlayDesc: 'Tampilan soal disembunyikan sementara selama mode kunci layar aktif.',
    unlockPanicBtn: 'Buka Kunci Layar',
    exitConfirmTitle: 'Akhiri Sesi Ujian?',
    exitConfirmDesc:
      'Tombol Selesai dapat digunakan kapan saja. Sesi akan ditutup bersih, tautan soal dihapus, dan durasi dicatat dengan status Selesai di Histori.',
    exitConfirmBtn: 'Ya, Selesai',
    continueExamBtn: 'Lanjutkan Ujian',
    reloadExamBtn: 'Muat Ulang Halaman',
    webIframeFallbackNote:
      'Jika halaman ujian tidak tampil di pratinjau web karena pembatasan situs (iframe), halaman akan dimuat penuh di WebView APK Android.',
    historyTitle: 'Histori Pengerjaan',
    historySubtitle:
      'Catatan jam pengerjaan dan integritas sesi tanpa menyimpan tautan soal.',
    historyCanDeleteInPrefix: 'Dapat dihapus dalam',
    daysUnit: 'hari',
    hoursUnit: 'jam',
    minutesUnit: 'menit',
    historyUnlocksAt: 'Dapat dihapus pada',
    historyUnlockedReady: 'Siklus 7 hari selesai',
    historyDeleteBtn: 'Hapus Histori',
    historyClearedMsg: 'Histori berhasil dibersihkan. Siklus kunci 7 hari dimulai ulang.',
    historyEmptyTitle: 'Belum ada histori pengerjaan',
    historyEmptyDesc:
      'Jam mulai, jam selesai, dan durasi sesi ujian akan tercatat otomatis di sini.',
    historyEmptyHint: '(belum ada tugas nih!)',
    historySessionCountLabel: 'sesi tercatat',
    startTimeLabel: 'Mulai',
    endTimeLabel: 'Selesai',
    durationLabel: 'Durasi',
    unauthorizedExitLabel: 'Upaya Keluar / Back',
    statusBarAttemptsLabel: 'Bilah Status / Home',
    timesUnit: 'kali',
    minutesShort: 'mnt',
    secondsShort: 'dtk',
    reasonNormal: 'Selesai',
    reasonFloatingApp: 'Dihentikan: Floating App / Split Screen',
    reasonScreenExit: 'Keluar Layar / Tombol Home',
    settingsTitle: 'Pengaturan Aplikasi',
    settingsSubtitle: 'Sesuaikan tampilan dan keamanan sesuai seleramu.',
    backToSettingsBtn: 'Kembali ke Pengaturan',
    menuAppearanceTitle: 'Tampilan & Tema UI',
    menuAppearanceDesc: 'Pilih gaya Liquid Glass, UI Biasa, mode Siang/Malam, dan tema warna.',
    menuLanguageTitle: 'Bahasa',
    menuLanguageDesc: 'Atur bahasa antarmuka aplikasi (Indonesia atau Inggris).',
    menuSecurityTitle: 'Keamanan & Sesi Ujian',
    menuSecurityDesc: 'Nama sesi bawaan, aturan proteksi otomatis, dan catatan Android.',
    menuDiagnosticsTitle: 'Uji Perangkat & Diagnostik',
    menuDiagnosticsDesc:
      'Periksa koneksi internet, baterai, area aman kamera, dan suara alarm.',
    menuAboutTitle: 'Tentang & Pengembang',
    menuAboutDesc: 'Versi resmi aplikasi dan informasi pengembang.',
    uiStyleLabel: 'Tampilan & Tema UI',
    uiStyleDesc: 'Pilih gaya tampilan utama atau tema suasana yang paling nyaman di mata.',
    dayPeriodLabel: 'Mode Pencahayaan (Siang / Malam)',
    dayPeriodDesc: 'Berlaku terpisah dan dapat digabungkan dengan seluruh gaya tampilan.',
    dayPeriodSiang: 'Mode Siang',
    dayPeriodSiangDesc: 'Permukaan terang bersih untuk ruangan bercahaya.',
    dayPeriodMalam: 'Mode Malam',
    dayPeriodMalamDesc: 'Latar malam gelap tenang dan nyaman di mata untuk seluruh gaya tampilan.',
    appearanceBaseTitle: 'Gaya Tampilan Utama',
    appearanceThemesTitle: 'Tema Suasana',
    styleLiquidGlass: 'Liquid Glass',
    styleLiquidGlassDesc:
      'Permukaan kaca bening ber-blur halus dengan bar navigasi mengambang.',
    styleStandard: 'UI Biasa',
    styleStandardDesc:
      'Permukaan datar bersih dengan garis tegas, ringan khas aplikasi sekolah resmi.',
    styleDark: 'Mode Malam',
    styleDarkDesc: 'Latar gelap lembut yang nyaman di mata dengan kontras teks yang jelas.',
    styleDaylight: 'Mode Siang',
    styleDaylightDesc:
      'Latar terang bersih dengan keterbacaan tinggi untuk ruangan bercahaya.',
    styleAutumn: 'Musim Gugur',
    styleAutumnDesc: 'Nuansa hangat terakota lembut, krem linen, dan amber kalem.',
    styleRobot: 'Mekanis Robot',
    styleRobotDesc: 'Nuansa teknis presisi berwarna baja dingin dengan garis struktur rapi.',
    styleRetro: 'Klasik Retro',
    styleRetroDesc: 'Nuansa kertas gading, tinta hijau tua, dan tipografi editorial klasik.',
    paletteLabel: 'Variasi Aksen Warna',
    paletteDesc: 'Pilih kombinasi aksen warna rapi untuk seluruh antarmuka tanpa mengubah font.',
    paletteSageSand: 'Soft Sage & Sand',
    paletteSageSandDesc: 'Hijau sage tenang dengan krem pasir hangat.',
    paletteTerracottaCream: 'Warm Terracotta & Cream',
    paletteTerracottaCreamDesc: 'Terakota hangat lembut dengan gading krem.',
    paletteSlateMint: 'Calm Slate & Mint',
    paletteSlateMintDesc: 'Abu kebiruan sejuk dengan mint lembut.',
    paletteEmerald: 'Emerald & Sky',
    paletteEmeraldDesc: 'Zamrud segar dipadukan biru langit jernih.',
    paletteIndigo: 'Indigo & Rose',
    paletteIndigoDesc: 'Nila modern dengan sentuhan rose elegan.',
    paletteAmber: 'Amber & Crimson',
    paletteAmberDesc: 'Kuning amber hangat dengan aksen crimson tegas.',
    paletteSlate: 'Slate & Neutral',
    paletteSlateDesc: 'Abu batu netral berkarakter formal dan bersih.',
    paletteSageOlive: 'Sage Olive',
    paletteSageOliveDesc: 'Hijau zaitun tenang dengan kontras hutan yang sejuk.',
    paletteForestCream: 'Forest & Cream',
    paletteForestCreamDesc: 'Hijau tua forest berpadu gading hangat yang rapi.',
    paletteSapphireSlate: 'Sapphire & Slate',
    paletteSapphireSlateDesc: 'Biru sapphire tegas dengan abu slate yang jernih.',
    performanceModeLabel: 'Performa Liquid Glass (HP Spek Rendah)',
    performanceModeDesc:
      'Sesuaikan intensitas blur kaca agar gulir dan transisi tab tetap mulus di semua perangkat.',
    performanceAuto: 'Otomatis',
    performanceOn: 'Hemat (Ringan)',
    performanceOff: 'Penuh',
    toneAdjustTitle: 'Penyesuaian Tone Warm & Dingin',
    toneAdjustDesc: 'Atur nuansa tombol, garis tepi, dan sorotan aktif ke arah hangat (warm) atau sejuk (dingin) tanpa mengganggu warna latar utama.',
    tonePresetDingin: 'Dingin',
    tonePresetNetral: 'Netral',
    tonePresetWarm: 'Warm',
    tonePresetCustom: 'Kustom',
    toneBalanceLabel: 'Geser Keseimbangan Tone',
    tonePreviewBtn: 'Contoh Tombol',
    tonePreviewHighlight: 'Garis & Sorotan Aktif',
    languageLabel: 'Bahasa Antarmuka',
    languageDesc:
      'Perubahan bahasa langsung diterapkan pada seluruh menu dan pesan peringatan.',
    languageIdDesc: 'Bahasa Indonesia resmi untuk antarmuka ujian sekolah.',
    languageEnDesc: 'Antarmuka bahasa Inggris untuk ujian sekolah dwibahasa.',
    securitySectionTitle: 'Keamanan & Sesi Ujian',
    defaultSessionLabel: 'Nama Sesi Bawaan',
    saveBtn: 'Simpan',
    savedNotice: 'Tersimpan',
    autoFloatingRuleTitle: 'Anti Floating App & Split Screen Otomatis',
    autoFloatingRuleDesc:
      'Deteksi jendela mengambang (floating app), layar belah (split screen), dan Picture-in-Picture aktif otomatis selama ujian berlangsung tanpa dapat dinonaktifkan.',
    fixedAlarmPolicyTitle: 'Aturan Baku Layar Penuh & Alarm',
    fixedAlarmPolicyDesc:
      'Percobaan keluar ringan 1–5 kali hanya menampilkan peringatan tanpa suara. Masuk percobaan ke-6 (> 5 kali) akan membunyikan alarm kuat. Menekan tombol Home atau keluar aplikasi cukup 1 kali langsung membunyikan alarm kuat 15 detik. Tombol Selesai dapat digunakan kapan saja dan mencatat durasi dengan status Selesai.',
    crossDomainSelectionNoteTitle: 'Catatan Penguncian Salin pada Tautan Eksternal',
    crossDomainSelectionNoteDesc:
      'Aplikasi memblokir seleksi teks dan menu konteks pada wadah aplikasi maupun pembungkus soal. Untuk halaman lintas domain di dalam iframe (seperti Google Form), browser web membatasi akses ke dokumen eksternal sehingga penguncian penuh paling efektif saat dijalankan di aplikasi Android WebView.',
    androidStatusBarNoteTitle: 'Catatan Penguncian Bilah Status Android (Android 7–17)',
    androidStatusBarNoteDesc:
      'Pada browser web biasa, sistem Android membatasi halaman web sehingga bilah status tetap dapat ditarik. Penguncian bilah status sepenuhnya saat alarm berbunyi dan penguncian layar penuh pada Android 7–17 berjalan di lapisan native Android (immersive mode, Lock Task Mode, dan AccessibilityService sesuai batasan sistem).',
    diagSubtitle:
      'Periksa kesiapan koneksi internet, baterai, area aman kamera poni, dan suara alarm sebelum ujian.',
    diagRefreshBtn: 'Periksa Ulang',
    diagInternetLabel: 'Status Koneksi Internet',
    diagBatteryLabel: 'Status Baterai Perangkat',
    diagCutoutLabel: 'Area Aman Kamera Poni',
    diagAlarmLabel: 'Uji Suara Alarm (5 Detik)',
    diagTestAlarmBtn: 'Uji Alarm 5 Detik',
    diagStopAlarmBtn: 'Hentikan Uji Alarm',
    diagActive: 'Aktif',
    diagCutoutSafe: 'Penyangga aman aktif (minimal 14 px ditambah inset perangkat).',
    diagBatterySourceNative: 'Sumber: Bridge Native Android.',
    diagBatterySourceWeb: 'Sumber: Web Battery API.',
    diagBatterySourceSim: 'Sumber: Simulasi Web (APK native membaca baterai asli).',
    aboutSectionTitle: 'Tentang Aplikasi',
    aboutVersionLabel: 'Versi Resmi',
    aboutDesc:
      'ExamBrowser adalah aplikasi ujian sekolah buatan anak bangsa yang dikembangkan sepenuhnya oleh anak sekolah.',
    developerSectionTitle: 'Informasi Pengembang',
    creatorNameLabel: 'Nama Pembuat',
    developerLabel: 'TikTok Admin',
    gmailFeedbackTitle: 'Gmail Saran & Kesan',
    gmailFeedbackDesc:
      'Kirimkan saran, masukan, atau kesan penggunaan aplikasi langsung melalui Gmail.',
    sendGmailBtn: 'Kirim via Gmail',
    copyEmailBtn: 'Salin Email',
    copiedEmailNotice: 'Tersalin',
    supportSectionTitle: 'Dukung RWNT yuk!',
    supportSectionDesc:
      'Pindai kode QR di bawah ini apabila ingin memberikan dukungan sukarela.',
    supportQrAlt: 'Kode QR Dukung RWNT yuk',
  },
  en: {
    appName: 'Ujian Kita - ExamBrowser',
    navExam: 'Home',
    navHistory: 'History',
    navSettings: 'Settings',
    scanShortcutLabel: 'Scan QR',
    online: 'Online',
    offline: 'Offline',
    batterySimSuffix: 'Sim',
    panicLockBtn: 'Lock Screen',
    exitBtn: 'Finish',
    homeHeading: 'Enter Exam Room',
    homeSubtitle:
      'Paste your exam link below or scan a QR code from your proctor to begin.',
    sessionTitleLabel: 'Exam Title (Optional)',
    sessionTitlePlaceholder: 'Example: Final Semester Assessment',
    examUrlLabel: 'Link Soal Ujian',
    examUrlHelper:
      'Paste or type your exam link in the field below.',
    examUrlPlaceholder: 'Paste exam link here (https://...)',
    startExamBtn: 'Enter Exam',
    qrSectionTitle: 'Scan QR Soal Ujian',
    qrSectionDesc:
      'Have a printed or image QR code from your proctor? Scan it via camera or gallery.',
    scanQrBtn: 'Scan Exam QR',
    protocolNote:
      'Exam links are auto-cleared on finish. Completed sessions remain locked until a new link or new QR code is provided.',
    urlEmptyError: 'Please enter an exam link first.',
    urlBlockedError: 'This URL format is blocked for exam security.',
    urlProtocolError: 'Exam links must start with https:// or http://.',
    urlInvalidError: 'Invalid exam URL format. Please check the entered address.',
    sessionLockedCompletedError:
      'This exam session link has already been completed and locked. Please use a new link or scan a new QR code from your proctor.',
    examAgreementTitle: 'Exam Rules Agreement',
    examAgreementLabel:
      'I agree to stay in locked fullscreen during the exam, without leaving the app, pulling down the status bar, or opening floating/split-screen apps.',
    examAgreementRequiredError:
      'Please check the exam rules agreement before entering the exam session.',
    readinessSectionTitle: 'Device Readiness & Accessibility',
    readinessModeNative: 'Native Android APK active (FLAG_SECURE and Lock Task).',
    readinessModeWeb: 'Web Preview mode active (full system lock runs inside the Android APK).',
    readinessAccessibilityActive: 'Accessibility Service detected as active.',
    readinessAccessibilityGuide: 'Configure Accessibility in Android System Settings.',
    accessibilityBtn: 'Accessibility Settings',
    accessibilityWebNotice:
      'System Accessibility Settings can only be opened directly when running inside the Android APK.',
    consentModalTitle: 'Exam Consent & Readiness',
    consentModalSubtitle:
      'Confirm the screen-lock rules and verify Android accessibility settings before starting.',
    consentLockTitle: 'Lock Screen During Exam',
    consentLockDesc:
      'I agree to stay in locked fullscreen during the exam, without leaving the app, opening floating or split-screen apps, or lowering the device volume.',
    consentVolumeNote: 'Device volume is kept active at a minimum threshold of 70%.',
    consentAccessibilityTitle: 'Accessibility Permission & Settings',
    consentAccessibilityDesc:
      'I have checked device Accessibility settings so exam screen protection works properly.',
    consentOpenAccessibilityBtn: 'Open Accessibility Settings',
    consentConfirmBtn: 'Agree & Enter Exam',
    cancelBtn: 'Cancel',
    openConsentShortcutBtn: 'Check Rules & Accessibility',
    qrTitle: 'Scan Exam QR Code',
    qrSubtitle: 'Point the camera at the exam QR code or upload a QR image.',
    qrStarting: 'Starting camera...',
    qrInactiveTitle: 'Camera inactive.',
    qrInactiveDesc: 'Upload a QR image from your device to read the exam link.',
    qrUploadBtn: 'Upload QR Image',
    qrNotFound: 'No QR code detected in that image.',
    qrReadError: 'Unable to read the selected image file.',
    qrCameraError: 'Camera access unavailable. Please upload an exam QR image.',
    qrCameraUnavailable: 'Camera unsupported here. Please upload a QR image.',
    closeBtn: 'Close',
    backPopupExactText: 'Hey, trying to leave? Keep the exam screen locked!',
    lightExitWarningTitle: 'Warning: Stay in Exam Room!',
    lightExitAttemptCounter:
      'Light exit attempt {count} of {max}. More than {max} attempts will trigger the loud alarm.',
    backPopupContinueBtn: 'Return to Exam',
    screenExitExactWarning: 'SCREEN EXIT DETECTED. ACTION WILL BE LOGGED.',
    severeViolationHandleBtn: 'Close & Open History',
    severeViolationLogged:
      'Session stopped due to floating app or screen exit, and the exam link has been cleared.',
    sessionEndedNormal:
      'Exam session finished. Logged to History with status Selesai and work duration.',
    panicOverlayTitle: 'Screen Temporarily Locked',
    panicOverlayDesc: 'Exam content is temporarily hidden behind the lock screen.',
    unlockPanicBtn: 'Unlock Screen',
    exitConfirmTitle: 'Finish Exam Session?',
    exitConfirmDesc:
      'You can press Finish anytime. The session closes cleanly, the exam link is cleared, and duration is saved with status Selesai in History.',
    exitConfirmBtn: 'Yes, Finish',
    continueExamBtn: 'Continue Exam',
    reloadExamBtn: 'Reload Page',
    webIframeFallbackNote:
      'If the exam site restricts iframe embedding in web preview, it loads directly inside the Android APK WebView.',
    historyTitle: 'Histori Pengerjaan',
    historySubtitle:
      'Session timestamps and integrity summary stored without any exam URLs.',
    historyCanDeleteInPrefix: 'Deletable in',
    daysUnit: 'days',
    hoursUnit: 'hrs',
    minutesUnit: 'min',
    historyUnlocksAt: 'Unlocks on',
    historyUnlockedReady: '7-day cycle completed',
    historyDeleteBtn: 'Clear History',
    historyClearedMsg: 'History cleared. A new 7-day lock cycle has started.',
    historyEmptyTitle: 'No work history records yet',
    historyEmptyDesc: 'Start time, end time, and session duration will appear here.',
    historyEmptyHint: '(no sessions yet!)',
    historySessionCountLabel: 'sessions logged',
    startTimeLabel: 'Start',
    endTimeLabel: 'End',
    durationLabel: 'Duration',
    unauthorizedExitLabel: 'Unauthorized Exit / Back',
    statusBarAttemptsLabel: 'Status Bar / Home',
    timesUnit: 'times',
    minutesShort: 'min',
    secondsShort: 'sec',
    reasonNormal: 'Selesai',
    reasonFloatingApp: 'Stopped: Floating App / Split Screen',
    reasonScreenExit: 'Screen Exit / Home Button',
    settingsTitle: 'Application Settings',
    settingsSubtitle: 'Customize appearance and protection settings to your liking.',
    backToSettingsBtn: 'Back to Settings',
    menuAppearanceTitle: 'Appearance & UI Theme',
    menuAppearanceDesc: 'Choose Liquid Glass, Standard UI, Day/Night mode, and color themes.',
    menuLanguageTitle: 'Language',
    menuLanguageDesc: 'Switch application interface text (Indonesian or English).',
    menuSecurityTitle: 'Security & Exam Session',
    menuSecurityDesc:
      'Default session title, automatic protection rules, and Android notes.',
    menuDiagnosticsTitle: 'Device Check & Diagnostics',
    menuDiagnosticsDesc:
      'Check internet, battery, camera cutout spacing, and alarm audio.',
    menuAboutTitle: 'About & Developer',
    menuAboutDesc: 'Official application version and developer credit.',
    uiStyleLabel: 'Appearance & UI Theme',
    uiStyleDesc: 'Select a primary interface style or comfortable visual theme.',
    dayPeriodLabel: 'Lighting Mode (Day / Night)',
    dayPeriodDesc: 'Works independently and combines cleanly with every UI style.',
    dayPeriodSiang: 'Day Mode',
    dayPeriodSiangDesc: 'Clean bright surfaces for well-lit classrooms.',
    dayPeriodMalam: 'Night Mode',
    dayPeriodMalamDesc: 'Calm low-glare dark night surfaces compatible with every UI style.',
    appearanceBaseTitle: 'Base Interface Style',
    appearanceThemesTitle: 'Visual Themes',
    styleLiquidGlass: 'Liquid Glass',
    styleLiquidGlassDesc: 'Floating frosted-glass capsule bar with soft edge reflections.',
    styleStandard: 'Standard UI',
    styleStandardDesc: 'Clean solid matte surfaces with crisp borders for formal school use.',
    styleDark: 'Dark Mode',
    styleDarkDesc: 'Soft charcoal dark theme comfortable on the eyes with clear contrast.',
    styleDaylight: 'Daylight Mode',
    styleDaylightDesc: 'Crisp high-legibility bright theme for well-lit classrooms.',
    styleAutumn: 'Autumn Theme',
    styleAutumnDesc: 'Warm terracotta, linen cream, and muted amber tones.',
    styleRobot: 'Robot Mechanical',
    styleRobotDesc: 'Precision steel-gray industrial aesthetic with crisp structural lines.',
    styleRetro: 'Retro Classic',
    styleRetroDesc: 'Warm ivory paper, deep forest ink, and classic editorial typography.',
    paletteLabel: 'Accent Color Combination',
    paletteDesc: 'Select a refined color accent combination across the interface (fonts unchanged).',
    paletteSageSand: 'Soft Sage & Sand',
    paletteSageSandDesc: 'Calm sage green with warm sand neutrals.',
    paletteTerracottaCream: 'Warm Terracotta & Cream',
    paletteTerracottaCreamDesc: 'Muted terracotta with warm ivory cream.',
    paletteSlateMint: 'Calm Slate & Mint',
    paletteSlateMintDesc: 'Cool slate blue with gentle mint tones.',
    paletteEmerald: 'Emerald & Sky',
    paletteEmeraldDesc: 'Crisp emerald paired with clear sky blue.',
    paletteIndigo: 'Indigo & Rose',
    paletteIndigoDesc: 'Modern indigo paired with refined rose.',
    paletteAmber: 'Amber & Crimson',
    paletteAmberDesc: 'Warm amber paired with bold crimson.',
    paletteSlate: 'Slate & Neutral',
    paletteSlateDesc: 'Clean formal slate charcoal neutral tones.',
    paletteSageOlive: 'Sage Olive',
    paletteSageOliveDesc: 'Calm olive sage paired with deep forest contrast.',
    paletteForestCream: 'Forest & Cream',
    paletteForestCreamDesc: 'Deep forest green balanced with clean warm ivory.',
    paletteSapphireSlate: 'Sapphire & Slate',
    paletteSapphireSlateDesc: 'Crisp sapphire blue paired with cool slate neutrals.',
    performanceModeLabel: 'Liquid Glass Performance (Low-Spec)',
    performanceModeDesc:
      'Adjust glass blur intensity so scrolling and tab transitions stay smooth on low-end phones.',
    performanceAuto: 'Auto',
    performanceOn: 'Light (Smooth)',
    performanceOff: 'Full Glass',
    toneAdjustTitle: 'Custom Warm & Cool Tone',
    toneAdjustDesc: 'Adjust button fill, active borders, and highlights toward warm or cool tones while keeping the main background balanced.',
    tonePresetDingin: 'Cool',
    tonePresetNetral: 'Neutral',
    tonePresetWarm: 'Warm',
    tonePresetCustom: 'Custom',
    toneBalanceLabel: 'Tone Balance Slider',
    tonePreviewBtn: 'Button Sample',
    tonePreviewHighlight: 'Active Border & Highlight',
    languageLabel: 'Interface Language',
    languageDesc: 'Language updates immediately across all menus, logs, and alerts.',
    languageIdDesc: 'Indonesian school exam interface.',
    languageEnDesc: 'English interface for bilingual school exams.',
    securitySectionTitle: 'Security & Exam Session',
    defaultSessionLabel: 'Default Session Title',
    saveBtn: 'Save',
    savedNotice: 'Saved',
    autoFloatingRuleTitle: 'Automatic Anti-Floating App & Split Screen',
    autoFloatingRuleDesc:
      'Floating window, split screen, and Picture-in-Picture detection runs automatically throughout every exam session and cannot be turned off.',
    fixedAlarmPolicyTitle: 'Automatic Fullscreen & Alarm Rules',
    fixedAlarmPolicyDesc:
      'Light exit attempts 1–5 show a warning without loud audio. Reaching attempt 6 (> 5) triggers the strong alarm. Pressing Home or leaving the app triggers a 15-second alarm on the very first attempt. Finish can be used anytime and logs duration with status Selesai.',
    crossDomainSelectionNoteTitle: 'Cross-Domain Copy Protection Scope',
    crossDomainSelectionNoteDesc:
      'Text selection and context menus are blocked across the app shell and exam wrapper. For cross-domain external iframes (such as Google Forms), web browsers restrict access inside the external document, so full inner-page selection lock is most effective inside the configured Android WebView wrapper.',
    androidStatusBarNoteTitle: 'Android Status Bar Locking Scope (Android 7–17)',
    androidStatusBarNoteDesc:
      'On standard mobile web browsers, Android OS restricts web pages from locking the system status bar. Full status-bar locking during alarms and cross-version fullscreen lock (Android 7–17) run at the native Android layer (immersive mode, Lock Task Mode, and AccessibilityService as allowed by OS).',
    diagSubtitle:
      'Verify internet connection, battery readout, camera cutout spacing, and alarm sound.',
    diagRefreshBtn: 'Recheck',
    diagInternetLabel: 'Internet Connection',
    diagBatteryLabel: 'Battery Readout',
    diagCutoutLabel: 'Camera Cutout Safe Top',
    diagAlarmLabel: 'Alarm Audio Check (5 Seconds)',
    diagTestAlarmBtn: 'Test 5s Alarm',
    diagStopAlarmBtn: 'Stop Test Alarm',
    diagActive: 'Active',
    diagCutoutSafe: 'Safe top padding active (min 14 px plus device cutout inset).',
    diagBatterySourceNative: 'Source: Native Android Bridge.',
    diagBatterySourceWeb: 'Source: Web Battery API.',
    diagBatterySourceSim: 'Source: Web Simulation (Native APK reads real battery).',
    aboutSectionTitle: 'About Application',
    aboutVersionLabel: 'Official Version',
    aboutDesc:
      'ExamBrowser is an Indonesian school exam browser application built to maintain clean and focused assessments.',
    developerSectionTitle: 'Developer Information',
    creatorNameLabel: 'Creator Name',
    developerLabel: 'Admin TikTok',
    gmailFeedbackTitle: 'Gmail Feedback & Impressions',
    gmailFeedbackDesc:
      'Send suggestions, feedback, or usage impressions directly via Gmail.',
    sendGmailBtn: 'Send via Gmail',
    copyEmailBtn: 'Copy Email',
    copiedEmailNotice: 'Copied',
    supportSectionTitle: 'Dukung RWNT yuk!',
    supportSectionDesc:
      'Scan the QR code below if you would like to send voluntary support.',
    supportQrAlt: 'Dukung RWNT yuk QR code',
  },
};
