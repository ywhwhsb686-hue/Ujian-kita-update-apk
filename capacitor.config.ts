import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.rwnt.ujiankita.exambrowser',
  appName: 'Ujian Kita - ExamBrowser',
  webDir: 'dist',
  backgroundColor: '#dde7e0',
  server: {
    androidScheme: 'https',
    cleartext: true,
  },
  android: {
    allowMixedContent: true,
    captureInput: true,
    webContentsDebuggingEnabled: false,
    backgroundColor: '#dde7e0',
  },
  plugins: {
    SplashScreen: {
      launchAutoHide: true,
      launchShowDuration: 0,
      backgroundColor: '#dde7e0',
    },
  },
};

export default config;
