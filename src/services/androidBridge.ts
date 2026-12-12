import { BatteryStatusState } from '../types/exam';

/**
 * Modul Bridge Native Android (WebView @JavascriptInterface & Capacitor MainActivity)
 * Menyinkronkan state penguncian layar ujian, Lock Task Mode, pengaturan aksesibilitas,
 * deteksi jendela mengambang / multi-window, serta pembacaan baterai & notch perangkat.
 */

export const ANDROID_APK_ICON_STRUCTURE = {
  sourceAsset: 'public/assets/app-icon.png',
  adaptiveBackgroundHex: '#F5DEC0',
  mipmapTargets: [
    { density: 'mdpi', sizePx: 48, path: 'android/app/src/main/res/mipmap-mdpi/ic_launcher.png' },
    { density: 'hdpi', sizePx: 72, path: 'android/app/src/main/res/mipmap-hdpi/ic_launcher.png' },
    { density: 'xhdpi', sizePx: 96, path: 'android/app/src/main/res/mipmap-xhdpi/ic_launcher.png' },
    { density: 'xxhdpi', sizePx: 144, path: 'android/app/src/main/res/mipmap-xxhdpi/ic_launcher.png' },
    { density: 'xxxhdpi', sizePx: 192, path: 'android/app/src/main/res/mipmap-xxxhdpi/ic_launcher.png' },
  ],
  adaptiveXml: [
    'android/app/src/main/res/mipmap-anydpi-v26/ic_launcher.xml',
    'android/app/src/main/res/mipmap-anydpi-v26/ic_launcher_round.xml',
  ],
} as const;

export interface NativeAndroidExamInterface {
  getBatteryLevel?: () => number;
  isBatteryCharging?: () => boolean;
  getDisplayCutoutTopPx?: () => number;
  setExamLockState?: (active: boolean) => void;
  setExamLockStateWithVolume?: (active: boolean, minVolumeLevel: number) => void;
  startExamLockMode?: () => void;
  stopExamLockMode?: () => void;
  openAccessibilitySettings?: () => void;
  isAccessibilityServiceEnabled?: () => boolean;
  setExamSelectionBlocked?: (blocked: boolean) => void;
  hasOverlayRisk?: () => boolean;
  isInMultiWindowMode?: () => boolean;
  collapseStatusBar?: () => void;
  openExamWebView?: (url: string, topInsetCssPx: number) => void;
  setExamWebViewVisible?: (visible: boolean) => void;
  reloadExamWebView?: () => void;
  closeExamWebView?: () => void;
}

export interface DeviceSecurityReadiness {
  isNativeApk: boolean;
  accessibilityReady: boolean;
  fullscreenSupported: boolean;
}

declare global {
  interface Window {
    AndroidExamBridge?: NativeAndroidExamInterface;
    onAndroidBackPressed?: () => void;
    onAndroidHomeOrRecentPressed?: () => void;
    onAndroidFloatingAppDetected?: (source?: string) => void;
    onAndroidMultiWindowDetected?: () => void;
    onAndroidStatusBarPulled?: () => void;
    onAndroidLockTaskExited?: () => void;
  }
}

export const isNativeBridgeAvailable = (): boolean => {
  return typeof window !== 'undefined' && Boolean(window.AndroidExamBridge);
};

export function getDeviceSecurityReadiness(): DeviceSecurityReadiness {
  const isNativeApk = isNativeBridgeAvailable();
  let accessibilityReady = false;

  if (isNativeApk && window.AndroidExamBridge?.isAccessibilityServiceEnabled) {
    try {
      accessibilityReady = Boolean(window.AndroidExamBridge.isAccessibilityServiceEnabled());
    } catch {
      accessibilityReady = false;
    }
  }

  const fullscreenSupported =
    typeof document !== 'undefined' &&
    Boolean(document.documentElement?.requestFullscreen || isNativeApk);

  return {
    isNativeApk,
    accessibilityReady,
    fullscreenSupported,
  };
}

export function openAndroidAccessibilitySettings(): boolean {
  if (window.AndroidExamBridge?.openAccessibilitySettings) {
    try {
      window.AndroidExamBridge.openAccessibilitySettings();
      return true;
    } catch {
      return false;
    }
  }
  return false;
}

export function getNativeCutoutTopInsetPx(): number {
  if (window.AndroidExamBridge?.getDisplayCutoutTopPx) {
    const val = window.AndroidExamBridge.getDisplayCutoutTopPx();
    return Number.isFinite(val) && val > 0 ? Math.round(val) : 0;
  }
  return 0;
}

export async function readBatteryStatus(): Promise<BatteryStatusState> {
  if (window.AndroidExamBridge?.getBatteryLevel) {
    const level = window.AndroidExamBridge.getBatteryLevel();
    const charging = Boolean(window.AndroidExamBridge.isBatteryCharging?.());
    return {
      levelPercent: Math.max(0, Math.min(100, Math.round(level))),
      charging,
      source: 'native_bridge',
    };
  }

  const nav = navigator as Navigator & {
    getBattery?: () => Promise<{
      level: number;
      charging: boolean;
    }>;
  };
  if (typeof nav.getBattery === 'function') {
    try {
      const battery = await nav.getBattery();
      return {
        levelPercent: Math.round(battery.level * 100),
        charging: battery.charging,
        source: 'web_battery_api',
      };
    } catch {
      // Lanjut ke fallback simulasi
    }
  }

  return {
    levelPercent: 86,
    charging: false,
    source: 'simulated_fallback',
  };
}

export async function enterProtectedExamScreen(
  enforceFullscreen: boolean,
  minVolumeLevel = 10
): Promise<void> {
  if (window.AndroidExamBridge?.setExamLockStateWithVolume) {
    window.AndroidExamBridge.setExamLockStateWithVolume(true, minVolumeLevel);
  } else if (window.AndroidExamBridge?.setExamLockState) {
    window.AndroidExamBridge.setExamLockState(true);
  } else if (window.AndroidExamBridge?.startExamLockMode) {
    window.AndroidExamBridge.startExamLockMode();
  }

  if (window.AndroidExamBridge?.setExamSelectionBlocked) {
    window.AndroidExamBridge.setExamSelectionBlocked(true);
  }
  if (window.AndroidExamBridge?.collapseStatusBar) {
    window.AndroidExamBridge.collapseStatusBar();
  }

  if (enforceFullscreen && document.documentElement.requestFullscreen) {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      }
    } catch {
      // Memerlukan gesture langsung pada beberapa browser
    }
  }
}

export async function exitProtectedExamScreen(): Promise<void> {
  if (window.AndroidExamBridge?.setExamSelectionBlocked) {
    window.AndroidExamBridge.setExamSelectionBlocked(false);
  }
  if (window.AndroidExamBridge?.setExamLockState) {
    window.AndroidExamBridge.setExamLockState(false);
  } else if (window.AndroidExamBridge?.stopExamLockMode) {
    window.AndroidExamBridge.stopExamLockMode();
  }
  if (document.fullscreenElement && document.exitFullscreen) {
    try {
      await document.exitFullscreen();
    } catch {
      // Abaikan
    }
  }
}

export function checkNativeFloatingOrMultiWindowRisk(): boolean {
  if (window.AndroidExamBridge?.hasOverlayRisk?.()) {
    return true;
  }
  if (window.AndroidExamBridge?.isInMultiWindowMode?.()) {
    return true;
  }
  return false;
}

export function openNativeExamWebView(url: string, topInsetCssPx: number): boolean {
  if (window.AndroidExamBridge?.openExamWebView) {
    try {
      window.AndroidExamBridge.openExamWebView(url, Math.max(0, Math.round(topInsetCssPx)));
      return true;
    } catch {
      return false;
    }
  }
  return false;
}

export function setNativeExamWebViewVisible(visible: boolean): void {
  try {
    window.AndroidExamBridge?.setExamWebViewVisible?.(visible);
  } catch {
    // Abaikan
  }
}

export function reloadNativeExamWebView(): void {
  try {
    window.AndroidExamBridge?.reloadExamWebView?.();
  } catch {
    // Abaikan
  }
}

export function closeNativeExamWebView(): void {
  try {
    window.AndroidExamBridge?.closeExamWebView?.();
  } catch {
    // Abaikan
  }
}
