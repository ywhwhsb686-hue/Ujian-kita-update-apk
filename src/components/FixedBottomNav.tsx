import React, { useCallback, useRef, useState } from 'react';
import { Clock, Home, QrCode, Settings as SettingsIcon } from 'lucide-react';
import { UiStyleMode } from '../types/exam';

export type MainTabKey = 'beranda' | 'histori' | 'pengaturan';

interface FixedBottomNavProps {
  activeTab: MainTabKey;
  onSelectTab: (tab: MainTabKey) => void;
  onOpenQr: () => void;
  hiddenByKeyboard?: boolean;
  uiStyle?: UiStyleMode;
  labels?: {
    beranda: string;
    histori: string;
    pengaturan: string;
    scanQrAria: string;
  };
}

const TABS: {
  key: MainTabKey;
  defaultLabel: string;
  icon: typeof Home;
}[] = [
  { key: 'beranda', defaultLabel: 'Beranda', icon: Home },
  { key: 'histori', defaultLabel: 'Histori', icon: Clock },
  { key: 'pengaturan', defaultLabel: 'Pengaturan', icon: SettingsIcon },
];

export const FixedBottomNav: React.FC<FixedBottomNavProps> = ({
  activeTab,
  onSelectTab,
  onOpenQr,
  hiddenByKeyboard = false,
  uiStyle = 'liquid_glass',
  labels,
}) => {
  const activeIndex = Math.max(
    0,
    TABS.findIndex((t) => t.key === activeTab)
  );

  const isLiquid = uiStyle === 'liquid_glass';
  const [isPressingLens, setIsPressingLens] = useState(false);
  const [isPressingQr, setIsPressingQr] = useState(false);
  const settleTimerRef = useRef<number | null>(null);

  const triggerLensPress = useCallback(() => {
    if (settleTimerRef.current !== null) {
      window.clearTimeout(settleTimerRef.current);
      settleTimerRef.current = null;
    }
    setIsPressingLens(true);
  }, []);

  const releaseLensPress = useCallback(() => {
    if (settleTimerRef.current !== null) {
      window.clearTimeout(settleTimerRef.current);
    }
    settleTimerRef.current = window.setTimeout(() => {
      setIsPressingLens(false);
      settleTimerRef.current = null;
    }, 140);
  }, []);

  return (
    <div
      data-testid="bottom-bar"
      className={`exam-bottom-dock lg26-bottom-dock ${
        hiddenByKeyboard ? 'is-hidden-keyboard' : ''
      }`}
      role="navigation"
      aria-label="Navigasi Utama"
      aria-hidden={hiddenByKeyboard}
    >
      <div
        className={`exam-nav-pill exam-tab-pill exam-center-bar lg26-nav-pill ${
          isLiquid
            ? 'glass lg-ios-glass lg-surface-floating exam-bottom-nav exam-bottom-nav-pill'
            : 'app-surface-elevated'
        } ${isPressingLens ? 'is-pressing' : ''}`}
        style={{ '--active-tab-idx': activeIndex } as React.CSSProperties}
        onPointerDown={triggerLensPress}
        onPointerUp={releaseLensPress}
        onPointerCancel={releaseLensPress}
        onPointerLeave={releaseLensPress}
      >
        {/* Sliding glass lens behind active tab */}
        <span
          data-glass-layer="bg"
          className={`exam-nav-glider lg26-nav-lens ${
            isLiquid ? 'glass-lens' : ''
          } ${isPressingLens ? 'is-pressing' : ''}`}
          aria-hidden="true"
        />

        {TABS.map((tab) => {
          const isActive = tab.key === activeTab;
          const Icon = tab.icon;
          const label =
            tab.key === 'beranda'
              ? labels?.beranda ?? tab.defaultLabel
              : tab.key === 'histori'
              ? labels?.histori ?? tab.defaultLabel
              : labels?.pengaturan ?? tab.defaultLabel;

          return (
            <button
              key={tab.key}
              type="button"
              tabIndex={hiddenByKeyboard ? -1 : 0}
              onClick={() => {
                triggerLensPress();
                onSelectTab(tab.key);
                releaseLensPress();
              }}
              aria-current={isActive ? 'page' : undefined}
              className={`exam-nav-btn lg26-nav-btn ${isActive ? 'is-active' : ''}`}
            >
              <Icon
                className="lg26-nav-icon shrink-0"
                strokeWidth={isActive ? 2.2 : 1.8}
              />
              <span className="lg26-nav-label whitespace-nowrap leading-none">
                {label}
              </span>
            </button>
          );
        })}
      </div>

      {/* Separate circular Liquid Glass QR button */}
      <button
        type="button"
        tabIndex={hiddenByKeyboard ? -1 : 0}
        onClick={onOpenQr}
        onPointerDown={() => setIsPressingQr(true)}
        onPointerUp={() => setIsPressingQr(false)}
        onPointerCancel={() => setIsPressingQr(false)}
        onPointerLeave={() => setIsPressingQr(false)}
        className={`exam-qr-separate-btn lg26-qr-btn ${
          isLiquid
            ? 'glass lg-ios-glass lg-surface-floating exam-qr-btn exam-qr-separate-pill'
            : 'app-surface-elevated app-btn-secondary'
        } ${isPressingQr ? 'is-pressing' : ''}`}
        aria-label={labels?.scanQrAria ?? 'Scan QR Soal Ujian'}
        title={labels?.scanQrAria ?? 'Scan QR Soal Ujian'}
      >
        <QrCode className="w-[21px] h-[21px] relative z-10 shrink-0" strokeWidth={2} />
      </button>
    </div>
  );
};
