import React from 'react';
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

  if (hiddenByKeyboard) {
    return null;
  }

  const isLiquid = uiStyle === 'liquid_glass';

  return (
    <div className="exam-bottom-dock" role="navigation" aria-label="Navigasi Utama">
      <div
        className={`exam-nav-pill ${
          isLiquid
            ? 'liquid-glass-surface liquid-glass-luminous liquid-glass-pro liquid-lens-card liquid-video-glass'
            : 'app-surface-elevated'
        }`}
        style={{ '--active-tab-idx': activeIndex } as React.CSSProperties}
      >
        <span
          data-glass-layer="bg"
          className="exam-nav-glider"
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
              onClick={() => onSelectTab(tab.key)}
              aria-current={isActive ? 'page' : undefined}
              className={`exam-nav-btn ${isActive ? 'is-active' : ''}`}
            >
              <Icon
                className="w-[17px] h-[17px] shrink-0"
                strokeWidth={isActive ? 2.2 : 1.8}
              />
              <span className="whitespace-nowrap leading-none">{label}</span>
            </button>
          );
        })}
      </div>

      <button
        type="button"
        onClick={onOpenQr}
        className={`exam-qr-separate-btn ${
          isLiquid
            ? 'liquid-glass-surface liquid-glass-luminous liquid-glass-pro liquid-lens-card liquid-video-glass'
            : 'app-surface-elevated app-btn-secondary'
        }`}
        aria-label={labels?.scanQrAria ?? 'Scan QR Soal Ujian'}
        title={labels?.scanQrAria ?? 'Scan QR Soal Ujian'}
      >
        <QrCode className="w-[19px] h-[19px] relative z-10 shrink-0" strokeWidth={2} />
      </button>
    </div>
  );
};
