import { useEffect, useState } from 'react';

interface BatteryManagerLike {
  level: number;
  charging: boolean;
  addEventListener: (type: string, listener: () => void) => void;
  removeEventListener: (type: string, listener: () => void) => void;
}

export interface DeviceClockBatteryState {
  clockText: string;
  batteryPercent: number | null;
  isCharging: boolean;
}

function formatDeviceClock(now: Date): string {
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  return `${hh}.${mm}`;
}

export function useDeviceClockAndBattery(): DeviceClockBatteryState {
  const [clockText, setClockText] = useState<string>(() => formatDeviceClock(new Date()));
  const [batteryPercent, setBatteryPercent] = useState<number | null>(null);
  const [isCharging, setIsCharging] = useState<boolean>(false);

  useEffect(() => {
    const updateClock = () => {
      setClockText(formatDeviceClock(new Date()));
    };
    updateClock();

    const now = new Date();
    const msToNextMinute = (60 - now.getSeconds()) * 1000 - now.getMilliseconds();
    let intervalId: number | undefined;

    const timeoutId = window.setTimeout(() => {
      updateClock();
      intervalId = window.setInterval(updateClock, 30000);
    }, Math.max(250, msToNextMinute));

    const onVisibility = () => {
      if (!document.hidden) updateClock();
    };
    const onFocus = () => updateClock();

    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('focus', onFocus);

    return () => {
      window.clearTimeout(timeoutId);
      if (intervalId !== undefined) window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('focus', onFocus);
    };
  }, []);

  useEffect(() => {
    let battery: BatteryManagerLike | null = null;
    let active = true;
    let nativePollId: number | undefined;

    const syncNativeBattery = (): boolean => {
      if (!active) return false;
      const bridge = window.AndroidExamBridge;
      if (typeof bridge?.getBatteryLevel === 'function') {
        try {
          const level = bridge.getBatteryLevel();
          if (Number.isFinite(level)) {
            setBatteryPercent(Math.max(0, Math.min(100, Math.round(level))));
            setIsCharging(Boolean(bridge.isBatteryCharging?.()));
            return true;
          }
        } catch {
          // Lanjut ke fallback navigator.getBattery()
        }
      }
      return false;
    };

    const syncBattery = () => {
      if (!active) return;
      if (syncNativeBattery()) return;
      if (!battery) return;
      setBatteryPercent(Math.max(0, Math.min(100, Math.round(battery.level * 100))));
      setIsCharging(Boolean(battery.charging));
    };

    if (syncNativeBattery()) {
      nativePollId = window.setInterval(syncNativeBattery, 15000);
    }

    const nav = navigator as Navigator & {
      getBattery?: () => Promise<BatteryManagerLike>;
    };

    if (typeof nav.getBattery === 'function') {
      nav
        .getBattery()
        .then((mgr) => {
          if (!active) return;
          battery = mgr;
          syncBattery();
          battery.addEventListener('levelchange', syncBattery);
          battery.addEventListener('chargingchange', syncBattery);
        })
        .catch(() => {
          if (active && !syncNativeBattery()) {
            setBatteryPercent(null);
          }
        });
    }

    const onVisibility = () => {
      if (!document.hidden) syncBattery();
    };
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      active = false;
      if (nativePollId !== undefined) window.clearInterval(nativePollId);
      document.removeEventListener('visibilitychange', onVisibility);
      if (battery) {
        battery.removeEventListener('levelchange', syncBattery);
        battery.removeEventListener('chargingchange', syncBattery);
      }
    };
  }, []);

  return { clockText, batteryPercent, isCharging };
}
