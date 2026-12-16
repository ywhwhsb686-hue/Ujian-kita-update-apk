import React, { useCallback, useEffect, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import {
  Activity,
  ArrowLeft,
  Battery,
  BatteryCharging,
  Check,
  ChevronRight,
  Copy,
  Cpu,
  Feather,
  Globe,
  Heart,
  Info,
  Layers,
  Leaf,
  Mail,
  Moon,
  Palette,
  RefreshCw,
  Settings2,
  Shield,
  ShieldCheck,
  Smartphone,
  Sun,
  User,
  Volume2,
  VolumeX,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { AppStrings } from '../i18n/translations';
import { examAlarmAudio } from '../services/alarmAudio';
import {
  getDeviceSecurityReadiness,
  getNativeCutoutTopInsetPx,
  openAndroidAccessibilitySettings,
  readBatteryStatus,
} from '../services/androidBridge';
import { APP_VERSION, DEVELOPER_PROFILE } from '../services/storage';
import { ScrollReveal } from './ScrollReveal';
import {
  AppLanguage,
  BatteryStatusState,
  ColorPaletteId,
  ExamDayPeriod,
  ExamSettings,
  LowSpecModePreference,
  ToneTemperaturePreset,
  UiStyleMode,
} from '../types/exam';

interface SettingsViewProps {
  settings: ExamSettings;
  t: AppStrings;
  lowPerf?: boolean;
  isActiveTab?: boolean;
  onUpdateSettings: (next: ExamSettings) => void;
  onPatchSettings?: (patch: Partial<ExamSettings>) => void;
}

type SettingsSubMenu =
  | 'root'
  | 'appearance'
  | 'language'
  | 'security'
  | 'diagnostics'
  | 'about';

const TikTokLogoIcon: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <svg
    viewBox="0 0 24 24"
    fill="currentColor"
    aria-hidden="true"
    className={className}
  >
    <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 5 20.1a6.34 6.34 0 0 0 10.86-4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1-.1z" />
  </svg>
);

export const SettingsView: React.FC<SettingsViewProps> = ({
  settings,
  t,
  lowPerf = false,
  isActiveTab = true,
  onUpdateSettings,
  onPatchSettings,
}) => {
  const shouldReduceMotion = useReducedMotion();
  const [subMenu, setSubMenu] = useState<SettingsSubMenu>('root');
  const [renderedSubMenu, setRenderedSubMenu] =
    useState<Exclude<SettingsSubMenu, 'root'>>('appearance');
  const [sessionTitleInput, setSessionTitleInput] = useState(
    settings.defaultSessionTitle
  );
  const [titleSavedMsg, setTitleSavedMsg] = useState(false);

  // State Diagnostik Perangkat (tanpa opsi/menu layar penuh)
  const [diagOnline, setDiagOnline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [diagBattery, setDiagBattery] = useState<BatteryStatusState>({
    levelPercent: 86,
    charging: false,
    source: 'simulated_fallback',
  });
  const [diagCutoutPx, setDiagCutoutPx] = useState<number>(() =>
    getNativeCutoutTopInsetPx()
  );
  const [isTestAlarmPlaying, setIsTestAlarmPlaying] = useState(false);
  const [emailCopied, setEmailCopied] = useState(false);
  const [securityReadiness, setSecurityReadiness] = useState(() =>
    getDeviceSecurityReadiness()
  );
  const [accessibilityWebNote, setAccessibilityWebNote] = useState(false);

  const handleCopyFeedbackEmail = useCallback(async () => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(DEVELOPER_PROFILE.feedbackEmail);
      } else {
        const helper = document.createElement('textarea');
        helper.value = DEVELOPER_PROFILE.feedbackEmail;
        helper.setAttribute('readonly', 'true');
        helper.style.position = 'fixed';
        helper.style.opacity = '0';
        document.body.appendChild(helper);
        helper.select();
        document.execCommand('copy');
        document.body.removeChild(helper);
      }
      setEmailCopied(true);
      window.setTimeout(() => setEmailCopied(false), 2000);
    } catch {
      setEmailCopied(false);
    }
  }, []);

  const openSubMenu = (next: SettingsSubMenu) => {
    if (subMenu === 'diagnostics' && next !== 'diagnostics') {
      examAlarmAudio.stopAlarm();
      setIsTestAlarmPlaying(false);
    }
    if (next !== 'root') {
      setRenderedSubMenu(next);
    }
    setSubMenu(next);
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const refreshDiagnostics = useCallback(async () => {
    setDiagOnline(typeof navigator !== 'undefined' ? navigator.onLine : true);
    setDiagCutoutPx(getNativeCutoutTopInsetPx());
    const bat = await readBatteryStatus();
    setDiagBattery(bat);
  }, []);

  useEffect(() => {
    if (subMenu !== 'diagnostics') return;
    refreshDiagnostics();

    const onNetChange = () => setDiagOnline(navigator.onLine);
    window.addEventListener('online', onNetChange);
    window.addEventListener('offline', onNetChange);
    return () => {
      window.removeEventListener('online', onNetChange);
      window.removeEventListener('offline', onNetChange);
    };
  }, [refreshDiagnostics, subMenu]);

  useEffect(() => {
    return () => {
      examAlarmAudio.stopAlarm();
    };
  }, []);

  const patchSetting = (patch: Partial<ExamSettings>) => {
    if (onPatchSettings) {
      onPatchSettings(patch);
      return;
    }
    onUpdateSettings({ ...settings, ...patch });
  };

  const handleLanguageChange = (language: AppLanguage) => {
    patchSetting({ language });
  };

  const handleUiStyleChange = (uiStyle: UiStyleMode) => {
    patchSetting({ uiStyle });
  };

  const handleDayPeriodChange = (dayPeriod: ExamDayPeriod) => {
    patchSetting({ dayPeriod });
  };

  const handlePaletteChange = (colorPalette: ColorPaletteId) => {
    patchSetting({ colorPalette });
  };

  const handleLowSpecChange = (lowSpecMode: LowSpecModePreference) => {
    patchSetting({ lowSpecMode });
  };

  const currentTonePreset: ToneTemperaturePreset = settings.toneTemperature ?? 'neutral';
  const currentToneBalance = settings.toneBalance ?? 0;

  const handleTonePresetChange = (preset: 'dingin' | 'neutral' | 'warm') => {
    const balance = preset === 'dingin' ? -65 : preset === 'warm' ? 65 : 0;
    patchSetting({ toneTemperature: preset, toneBalance: balance });
  };

  const handleToneBalanceChange = (rawValue: number) => {
    const clamped = Math.max(-100, Math.min(100, Math.round(rawValue)));
    const preset: ToneTemperaturePreset =
      clamped === 0
        ? 'neutral'
        : clamped === -65
        ? 'dingin'
        : clamped === 65
        ? 'warm'
        : 'custom';
    patchSetting({ toneTemperature: preset, toneBalance: clamped });
  };

  const handleSaveTitle = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = sessionTitleInput.trim() || 'Ujian Sekolah';
    setSessionTitleInput(cleaned);
    patchSetting({ defaultSessionTitle: cleaned });
    setTitleSavedMsg(true);
    window.setTimeout(() => setTitleSavedMsg(false), 2200);
  };

  const handleToggleTestAlarm = () => {
    if (isTestAlarmPlaying) {
      examAlarmAudio.stopAlarm();
      setIsTestAlarmPlaying(false);
      return;
    }
    examAlarmAudio.primeAudio();
    setIsTestAlarmPlaying(true);
    examAlarmAudio.playBackWarning5s(() => {
      setIsTestAlarmPlaying(false);
    });
  };

  const themeOptions: {
    id: UiStyleMode;
    name: string;
    desc: string;
    icon: typeof Layers;
    swatches: [string, string, string];
  }[] = [
    {
      id: 'liquid_glass',
      name: t.styleLiquidGlass,
      desc: t.styleLiquidGlassDesc,
      icon: Layers,
      swatches: ['#e1ebe6', '#ffffff', '#3f6a58'],
    },
    {
      id: 'standard',
      name: t.styleStandard,
      desc: t.styleStandardDesc,
      icon: Shield,
      swatches: ['#eef0f2', '#ffffff', '#3f6a58'],
    },
    {
      id: 'autumn',
      name: t.styleAutumn,
      desc: t.styleAutumnDesc,
      icon: Leaf,
      swatches: ['#f4ece3', '#fdf9f4', '#934b38'],
    },
    {
      id: 'robot',
      name: t.styleRobot,
      desc: t.styleRobotDesc,
      icon: Cpu,
      swatches: ['#dde2e7', '#eff2f5', '#2d516b'],
    },
    {
      id: 'retro',
      name: t.styleRetro,
      desc: t.styleRetroDesc,
      icon: Feather,
      swatches: ['#f2ead8', '#fbf7ec', '#26493a'],
    },
  ];

  const paletteOptions: {
    id: ColorPaletteId;
    name: string;
    desc: string;
    swatches: [string, string, string];
  }[] = [
    {
      id: 'sage_sand',
      name: t.paletteSageSand,
      desc: t.paletteSageSandDesc,
      swatches: ['#3f6a58', '#e8dfce', '#4e6b85'],
    },
    {
      id: 'terracotta_cream',
      name: t.paletteTerracottaCream,
      desc: t.paletteTerracottaCreamDesc,
      swatches: ['#8c5246', '#f2e8dc', '#6f6259'],
    },
    {
      id: 'slate_mint',
      name: t.paletteSlateMint,
      desc: t.paletteSlateMintDesc,
      swatches: ['#3b5b75', '#d9eae3', '#4e7569'],
    },
    {
      id: 'emerald',
      name: t.paletteEmerald,
      desc: t.paletteEmeraldDesc,
      swatches: ['#0f766e', '#0284c7', '#dcebe8'],
    },
    {
      id: 'indigo',
      name: t.paletteIndigo,
      desc: t.paletteIndigoDesc,
      swatches: ['#4338ca', '#be185d', '#e2e3f2'],
    },
    {
      id: 'amber',
      name: t.paletteAmber,
      desc: t.paletteAmberDesc,
      swatches: ['#b45309', '#991b1b', '#efe6dc'],
    },
    {
      id: 'slate',
      name: t.paletteSlate,
      desc: t.paletteSlateDesc,
      swatches: ['#1e293b', '#475569', '#e2e8f0'],
    },
    {
      id: 'sage-olive',
      name: t.paletteSageOlive,
      desc: t.paletteSageOliveDesc,
      swatches: ['#5f834e', '#1b3828', '#e4e8dd'],
    },
    {
      id: 'forest-cream',
      name: t.paletteForestCream,
      desc: t.paletteForestCreamDesc,
      swatches: ['#1d3b2b', '#102419', '#e7e6de'],
    },
    {
      id: 'sapphire-slate',
      name: t.paletteSapphireSlate,
      desc: t.paletteSapphireSlateDesc,
      swatches: ['#2563eb', '#0f295a', '#e1e8f4'],
    },
  ];

  const activeStyleLabel =
    themeOptions.find((item) => item.id === settings.uiStyle)?.name ?? t.styleLiquidGlass;
  const activeDayPeriodLabel =
    settings.dayPeriod === 'malam' ? t.dayPeriodMalam : t.dayPeriodSiang;
  const activeThemeName = `${activeStyleLabel} · ${activeDayPeriodLabel}`;

  const menuRows: {
    id: Exclude<SettingsSubMenu, 'root'>;
    title: string;
    desc: string;
    summary: string;
    icon: typeof Palette;
  }[] = [
    {
      id: 'appearance',
      title: t.menuAppearanceTitle,
      desc: t.menuAppearanceDesc,
      summary: activeThemeName,
      icon: Palette,
    },
    {
      id: 'language',
      title: t.menuLanguageTitle,
      desc: t.menuLanguageDesc,
      summary: settings.language === 'id' ? 'Indonesia' : 'English',
      icon: Globe,
    },
    {
      id: 'security',
      title: t.menuSecurityTitle,
      desc: t.menuSecurityDesc,
      summary: settings.defaultSessionTitle,
      icon: Shield,
    },
    {
      id: 'diagnostics',
      title: t.menuDiagnosticsTitle,
      desc: t.menuDiagnosticsDesc,
      summary: diagOnline ? t.online : t.offline,
      icon: Activity,
    },
    {
      id: 'about',
      title: t.menuAboutTitle,
      desc: t.menuAboutDesc,
      summary: `v${APP_VERSION} · gooming_12`,
      icon: Info,
    },
  ];

  const currentSubTitle: Record<Exclude<SettingsSubMenu, 'root'>, string> = {
    appearance: t.menuAppearanceTitle,
    language: t.menuLanguageTitle,
    security: t.menuSecurityTitle,
    diagnostics: t.menuDiagnosticsTitle,
    about: t.menuAboutTitle,
  };

  const batterySourceText =
    diagBattery.source === 'native_bridge'
      ? t.diagBatterySourceNative
      : diagBattery.source === 'web_battery_api'
      ? t.diagBatterySourceWeb
      : t.diagBatterySourceSim;

  return (
    <div className="max-w-3xl mx-auto pb-10">
      <div className="spatial-stage">
        <div
          aria-hidden={subMenu !== 'root'}
          className={`spatial-root-view space-y-6 ${
            subMenu !== 'root' ? 'main-underlay-shifted' : ''
          }`}
        >
          <header className="exam-hero-block v1110-header-group v1110-anim-enter anim-stagger-1 border-b border-[var(--divider-subtle)]">
            <h1 className="exam-hero-title exam-text-primary">{t.settingsTitle}</h1>
            <p className="exam-hero-subtitle">{t.settingsSubtitle}</p>
          </header>

          <nav
            aria-label={t.settingsTitle}
            className={`app-surface surface-card exam-style-accent v1110-anim-enter anim-stagger-2 ${
              settings.uiStyle === 'liquid_glass'
                ? 'lg-surface liquid-lens-card liquid-video-glass'
                : ''
            } overflow-hidden divide-y divide-[var(--divider-subtle)]`}
          >
            {menuRows.map((row, idx) => {
              const Icon = row.icon;
              const staggerClass = `anim-stagger-${Math.min(idx + 1, 6)}`;
              return (
                <div
                  key={row.id}
                  className={`v1110-anim-enter ${staggerClass}`}
                >
                  <motion.button
                    type="button"
                    whileTap={shouldReduceMotion ? undefined : { scale: 0.99 }}
                    onClick={() => openSubMenu(row.id)}
                    className="settings-root-row w-full text-left px-4 sm:px-6 py-4 min-h-[68px] flex items-center justify-between gap-4 hover:bg-[var(--hover-tint)] transition-colors cursor-pointer"
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <div className="w-10 h-10 rounded-xl bg-[var(--accent-soft-tint)] border border-[var(--accent-soft-border)] flex items-center justify-center shrink-0">
                        <Icon className="w-[18px] h-[18px] text-[var(--accent-primary)]" />
                      </div>
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-[var(--text-primary)] truncate">
                          {row.title}
                        </div>
                        <div className="text-xs text-[var(--text-secondary)] mt-0.5 line-clamp-1">
                          {row.desc}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2.5 shrink-0">
                      <span className="hidden sm:inline text-xs font-medium text-[var(--text-muted)] max-w-[160px] truncate">
                        {row.summary}
                      </span>
                      <ChevronRight className="w-4 h-4 text-[var(--text-muted)]" />
                    </div>
                  </motion.button>
                </div>
              );
            })}
          </nav>
        </div>

        <div
          aria-hidden={subMenu === 'root'}
          className={`subpage-drawer space-y-5 ${subMenu !== 'root' ? 'is-open' : ''}`}
        >
          {/* Header Navigasi Sub-Menu */}
          <div className="pb-4 border-b border-[var(--divider-subtle)] flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => openSubMenu('root')}
                aria-label={t.backToSettingsBtn}
                className="app-btn-secondary action-secondary btn-press min-w-[40px] min-h-[40px] flex items-center justify-center shrink-0 cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4 text-[var(--text-primary)]" />
              </button>
              <div className="min-w-0">
                <div className="section-label">
                  {t.settingsTitle}
                </div>
                <h1 className="screen-heading text-lg sm:text-xl text-[var(--text-primary)] truncate">
                  {currentSubTitle[renderedSubMenu]}
                </h1>
              </div>
            </div>
          </div>

          {/* SUB-MENU 1: TAMPILAN & TEMA UI */}
          {renderedSubMenu === 'appearance' && (
              <section
                key={`appearance-${subMenu !== 'root' ? 'open' : 'closed'}`}
                className={`app-surface surface-card exam-style-accent v1110-anim-enter anim-stagger-1 ${
                  settings.uiStyle === 'liquid_glass'
                    ? 'lg-surface liquid-lens-card liquid-video-glass'
                    : ''
                } divide-y divide-[var(--divider-subtle)]`}
              >
                <div className="p-5 sm:p-6 space-y-3">
                  <div>
                    <p className="section-label mb-1">{t.dayPeriodLabel}</p>
                    <p className="text-xs text-[var(--text-secondary)]">
                      {t.dayPeriodDesc}
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {(
                      [
                        {
                          id: 'siang',
                          name: t.dayPeriodSiang,
                          desc: t.dayPeriodSiangDesc,
                          icon: Sun,
                        },
                        {
                          id: 'malam',
                          name: t.dayPeriodMalam,
                          desc: t.dayPeriodMalamDesc,
                          icon: Moon,
                        },
                      ] as {
                        id: ExamDayPeriod;
                        name: string;
                        desc: string;
                        icon: typeof Sun;
                      }[]
                    ).map((mode) => {
                      const ModeIcon = mode.icon;
                      const active = settings.dayPeriod === mode.id;
                      return (
                        <button
                          key={mode.id}
                          type="button"
                          onClick={() => handleDayPeriodChange(mode.id)}
                          aria-pressed={active}
                          className={`btn-press action-secondary text-left p-4 border transition-all cursor-pointer ${
                            active
                              ? 'tone-active-card bg-[var(--accent-soft-tint)] border-[var(--accent-primary)] text-[var(--text-primary)]'
                              : 'app-btn-secondary'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2 min-w-0">
                              <ModeIcon className="w-4 h-4 text-[var(--accent-primary)] shrink-0" />
                              <span className="text-sm font-semibold text-[var(--text-primary)] truncate">
                                {mode.name}
                              </span>
                            </div>
                            {active && (
                              <Check className="w-4 h-4 text-[var(--accent-primary)] shrink-0" />
                            )}
                          </div>
                          <p className="text-xs text-[var(--text-secondary)] mt-1.5 leading-relaxed">
                            {mode.desc}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="p-5 sm:p-6 space-y-5">
                  <div>
                    <p className="section-label mb-1">{t.appearanceBaseTitle}</p>
                    <p className="text-xs text-[var(--text-secondary)]">
                      {t.uiStyleDesc}
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {themeOptions.slice(0, 2).map((theme) => {
                      const Icon = theme.icon;
                      const active = settings.uiStyle === theme.id;
                      return (
                        <button
                          key={theme.id}
                          type="button"
                          onClick={() => handleUiStyleChange(theme.id)}
                          className={`btn-press action-secondary text-left p-4 border transition-all cursor-pointer ${
                            active
                              ? 'tone-active-card bg-[var(--accent-soft-tint)] border-[var(--accent-primary)] text-[var(--text-primary)]'
                              : 'app-btn-secondary'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2 min-w-0">
                              <Icon className="w-4 h-4 text-[var(--accent-primary)] shrink-0" />
                              <span className="text-sm font-semibold text-[var(--text-primary)] truncate">
                                {theme.name}
                              </span>
                            </div>
                            <div className="flex items-center gap-1 shrink-0">
                              {theme.swatches.map((hex, i) => (
                                <span
                                  key={`${theme.id}-${i}`}
                                  className="w-3.5 h-3.5 rounded-full border border-black/20"
                                  style={{ backgroundColor: hex }}
                                />
                              ))}
                            </div>
                          </div>
                          <p className="text-xs text-[var(--text-secondary)] mt-1.5 leading-relaxed">
                            {theme.desc}
                          </p>
                        </button>
                      );
                    })}
                  </div>

                  <div className="pt-4 border-t border-[var(--divider-subtle)] space-y-3">
                    <h2 className="section-label">{t.appearanceThemesTitle}</h2>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {themeOptions.slice(2).map((theme) => {
                        const Icon = theme.icon;
                        const active = settings.uiStyle === theme.id;
                        return (
                          <button
                            key={theme.id}
                            type="button"
                            onClick={() => handleUiStyleChange(theme.id)}
                            className={`btn-press action-secondary text-left p-4 border transition-all cursor-pointer ${
                              active
                                ? 'tone-active-card bg-[var(--accent-soft-tint)] border-[var(--accent-primary)] text-[var(--text-primary)]'
                                : 'app-btn-secondary'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex items-center gap-2 min-w-0">
                                <Icon className="w-4 h-4 text-[var(--accent-primary)] shrink-0" />
                                <span className="text-sm font-semibold text-[var(--text-primary)] truncate">
                                  {theme.name}
                                </span>
                              </div>
                              <div className="flex items-center gap-1 shrink-0">
                                {theme.swatches.map((hex, i) => (
                                  <span
                                    key={`${theme.id}-${i}`}
                                    className="w-3.5 h-3.5 rounded-full border border-black/20"
                                    style={{ backgroundColor: hex }}
                                  />
                                ))}
                              </div>
                            </div>
                            <p className="text-xs text-[var(--text-secondary)] mt-1.5 leading-relaxed">
                              {theme.desc}
                            </p>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {(settings.uiStyle === 'liquid_glass' || settings.uiStyle === 'standard') && (
                  <div className="p-5 sm:p-6 space-y-4">
                    <div>
                      <h2 className="section-label">{t.paletteLabel}</h2>
                      <p className="text-xs text-[var(--text-secondary)] mt-1">
                        {t.paletteDesc}
                      </p>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                      {paletteOptions.map((pal) => {
                        const selected = settings.colorPalette === pal.id;
                        return (
                          <button
                            key={pal.id}
                            type="button"
                            onClick={() => handlePaletteChange(pal.id)}
                            className={`btn-press action-secondary text-left p-3.5 border transition-all cursor-pointer ${
                              selected
                                ? 'tone-active-card bg-[var(--accent-soft-tint)] border-[var(--accent-primary)]'
                                : 'app-btn-secondary'
                            }`}
                          >
                            <div className="flex items-center gap-1.5 mb-2">
                              {pal.swatches.map((hex) => (
                                <span
                                  key={hex}
                                  className="w-4 h-4 rounded-full border border-black/15 shrink-0"
                                  style={{ backgroundColor: hex }}
                                />
                              ))}
                            </div>
                            <div className="text-xs font-semibold text-[var(--text-primary)]">
                              {pal.name}
                            </div>
                            <div className="text-xs text-[var(--text-secondary)] mt-0.5 leading-snug">
                              {pal.desc}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* PENYESUAIAN TONE WARM & DINGIN (FOKUS KE TOMBOL & AKSEN) */}
                <div className="p-5 sm:p-6 space-y-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h2 className="section-label">{t.toneAdjustTitle}</h2>
                      <p className="text-xs text-[var(--text-secondary)] mt-1 leading-relaxed">
                        {t.toneAdjustDesc}
                      </p>
                    </div>
                    <span className="tone-accent-text text-xs font-mono tabular-nums font-semibold shrink-0">
                      {currentToneBalance === 0
                        ? t.tonePresetNetral
                        : currentToneBalance > 0
                        ? `${t.tonePresetWarm} +${currentToneBalance}`
                        : `${t.tonePresetDingin} ${currentToneBalance}`}
                    </span>
                  </div>

                  <div className="grid grid-cols-3 gap-2">
                    {(
                      [
                        { id: 'dingin', label: t.tonePresetDingin },
                        { id: 'neutral', label: t.tonePresetNetral },
                        { id: 'warm', label: t.tonePresetWarm },
                      ] as { id: 'dingin' | 'neutral' | 'warm'; label: string }[]
                    ).map((preset) => {
                      const isSelected = currentTonePreset === preset.id;
                      return (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() => handleTonePresetChange(preset.id)}
                          aria-pressed={isSelected}
                          className={`btn-press action-secondary min-h-[40px] px-3 border text-xs font-semibold cursor-pointer transition-colors ${
                            isSelected
                              ? 'tone-active-card bg-[var(--accent-soft-tint)] border-[var(--accent-primary)] text-[var(--accent-ink-strong)]'
                              : 'app-btn-secondary'
                          }`}
                        >
                          {preset.label}
                        </button>
                      );
                    })}
                  </div>

                  <div className="space-y-2 pt-1">
                    <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
                      <span>{t.tonePresetDingin} (-100)</span>
                      <label htmlFor="tone-balance-slider" className="font-medium text-[var(--text-secondary)]">
                        {t.toneBalanceLabel}
                      </label>
                      <span>{t.tonePresetWarm} (+100)</span>
                    </div>
                    <input
                      id="tone-balance-slider"
                      type="range"
                      min={-100}
                      max={100}
                      step={5}
                      value={currentToneBalance}
                      onChange={(e) => handleToneBalanceChange(Number(e.target.value))}
                      className="v1110-tone-slider"
                    />
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5 pt-1">
                    <span className="v1110-btn-tone tone-target-btn app-btn-primary action-primary inline-flex items-center justify-center min-h-[34px] px-3.5 text-xs font-semibold pointer-events-none select-none">
                      {t.tonePreviewBtn}
                    </span>
                    <span className="tone-active-card tone-accent-text inline-flex items-center justify-center min-h-[34px] px-3.5 rounded-xl border border-[var(--accent-soft-border)] bg-[var(--accent-soft-tint)] text-xs font-medium select-none">
                      {t.tonePreviewHighlight}
                    </span>
                  </div>
                </div>

                <div className="p-5 sm:p-6 space-y-2.5">
                  <div>
                    <h3 className="section-label">{t.performanceModeLabel}</h3>
                    <p className="text-xs text-[var(--text-secondary)] mt-1">
                      {t.performanceModeDesc}
                    </p>
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    {(
                      [
                        { id: 'auto', label: t.performanceAuto },
                        { id: 'on', label: t.performanceOn },
                        { id: 'off', label: t.performanceOff },
                      ] as { id: LowSpecModePreference; label: string }[]
                    ).map((opt) => {
                      const activePref = (settings.lowSpecMode ?? 'auto') === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => handleLowSpecChange(opt.id)}
                          className={`btn-press action-secondary min-h-[38px] px-3 border text-xs font-semibold cursor-pointer transition-colors ${
                            activePref
                              ? 'tone-active-card bg-[var(--accent-soft-tint)] border-[var(--accent-primary)] text-[var(--accent-ink-strong)]'
                              : 'app-btn-secondary'
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </section>
            )}

            {/* SUB-MENU 2: BAHASA (Label Terpisah Jelas dari Daftar Pilihan) */}
            {renderedSubMenu === 'language' && (
              <div
                key={`language-${subMenu !== 'root' ? 'open' : 'closed'}`}
                className="space-y-3 v1110-anim-enter anim-stagger-1"
              >
                <div className="px-1">
                  <h2 className="theme-heading text-sm font-semibold text-[var(--text-primary)]">
                    {t.languageLabel}
                  </h2>
                  <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                    {t.languageDesc}
                  </p>
                </div>

                <section
                  role="radiogroup"
                  aria-label={t.languageLabel}
                  className={`app-surface surface-card exam-style-accent v1110-anim-enter anim-stagger-2 ${
                    settings.uiStyle === 'liquid_glass'
                      ? 'lg-surface liquid-lens-card liquid-video-glass'
                      : ''
                  } overflow-hidden divide-y divide-[var(--divider-subtle)]`}
                >
                  <button
                    type="button"
                    role="radio"
                    aria-checked={settings.language === 'id'}
                    onClick={() => handleLanguageChange('id')}
                    className="w-full text-left px-5 sm:px-6 py-4 min-h-[64px] flex items-center justify-between gap-4 hover:bg-[var(--hover-tint)] transition-colors cursor-pointer"
                  >
                    <div>
                      <div className="text-sm font-semibold text-[var(--text-primary)]">
                        Bahasa Indonesia
                      </div>
                      <div className="text-xs text-[var(--text-secondary)] mt-0.5">
                        {t.languageIdDesc}
                      </div>
                    </div>
                    {settings.language === 'id' && (
                      <Check className="w-5 h-5 text-[var(--accent-primary)] shrink-0" />
                    )}
                  </button>

                  <button
                    type="button"
                    role="radio"
                    aria-checked={settings.language === 'en'}
                    onClick={() => handleLanguageChange('en')}
                    className="w-full text-left px-5 sm:px-6 py-4 min-h-[64px] flex items-center justify-between gap-4 hover:bg-[var(--hover-tint)] transition-colors cursor-pointer"
                  >
                    <div>
                      <div className="text-sm font-semibold text-[var(--text-primary)]">
                        English
                      </div>
                      <div className="text-xs text-[var(--text-secondary)] mt-0.5">
                        {t.languageEnDesc}
                      </div>
                    </div>
                    {settings.language === 'en' && (
                      <Check className="w-5 h-5 text-[var(--accent-primary)] shrink-0" />
                    )}
                  </button>
                </section>
              </div>
            )}

            {/* SUB-MENU 3: KEAMANAN & SESI UJIAN (Anti Floating App Otomatis + Aksesibilitas Android) */}
            {renderedSubMenu === 'security' && (
              <section
                key={`security-${subMenu !== 'root' ? 'open' : 'closed'}`}
                className={`app-surface surface-card exam-style-accent v1110-anim-enter anim-stagger-1 ${
                  settings.uiStyle === 'liquid_glass'
                    ? 'lg-surface liquid-lens-card liquid-video-glass'
                    : ''
                } overflow-hidden divide-y divide-[var(--divider-subtle)]`}
              >
                <div className="p-5 sm:p-6">
                  <form onSubmit={handleSaveTitle}>
                    <label
                      htmlFor="default-session-title"
                      className="section-label block mb-2"
                    >
                      {t.defaultSessionLabel}
                    </label>
                    <div className="flex gap-2">
                      <input
                        id="default-session-title"
                        type="text"
                        value={sessionTitleInput}
                        onChange={(e) => setSessionTitleInput(e.target.value)}
                        onFocus={(e) => {
                          const el = e.currentTarget;
                          const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
                          window.setTimeout(() => {
                            el.scrollIntoView({
                              behavior: reduced ? 'auto' : 'smooth',
                              block: 'center',
                            });
                          }, 220);
                        }}
                        className="app-input allow-input-select flex-1 h-11 px-3.5 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]/25 focus:border-[var(--accent-primary)]"
                      />
                      <button
                        type="submit"
                        className="app-btn-primary v1110-btn-tone tone-target-btn action-primary btn-press min-h-[44px] px-4 text-xs font-semibold cursor-pointer whitespace-nowrap"
                      >
                        {titleSavedMsg ? t.savedNotice : t.saveBtn}
                      </button>
                    </div>
                  </form>
                </div>

                <div className="p-5 sm:p-6 space-y-3.5">
                  <div className="flex items-start gap-3">
                    <div className="w-9 h-9 rounded-xl bg-[var(--accent-soft-tint)] border border-[var(--accent-soft-border)] flex items-center justify-center shrink-0">
                      <ShieldCheck className="w-[18px] h-[18px] text-[var(--accent-primary)]" />
                    </div>
                    <div className="min-w-0">
                      <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                        {t.readinessSectionTitle}
                      </h2>
                      <p className="text-xs text-[var(--text-secondary)] mt-0.5 leading-relaxed">
                        {securityReadiness.isNativeApk
                          ? t.readinessModeNative
                          : t.readinessModeWeb}
                      </p>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-[var(--divider-subtle)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <span className="text-xs font-medium text-[var(--text-secondary)]">
                      {securityReadiness.accessibilityReady
                        ? t.readinessAccessibilityActive
                        : t.readinessAccessibilityGuide}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        const opened = openAndroidAccessibilitySettings();
                        setAccessibilityWebNote(!opened);
                        if (opened) {
                          window.setTimeout(
                            () => setSecurityReadiness(getDeviceSecurityReadiness()),
                            600
                          );
                        }
                      }}
                      className="app-btn-secondary action-secondary btn-press min-h-[40px] px-4 text-xs font-semibold inline-flex items-center justify-center gap-2 shrink-0 cursor-pointer whitespace-nowrap"
                    >
                      <Settings2 className="w-3.5 h-3.5 text-[var(--accent-primary)] shrink-0" />
                      <span>{t.accessibilityBtn}</span>
                    </button>
                  </div>

                  {accessibilityWebNote && (
                    <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                      {t.accessibilityWebNotice}
                    </p>
                  )}
                </div>

                <div className="px-5 sm:px-6 py-4">
                  <h2 className="text-sm font-semibold text-[var(--accent-ink-strong)]">
                    {t.autoFloatingRuleTitle}
                  </h2>
                  <p className="text-[13px] text-[var(--text-secondary)] mt-1 leading-[1.6]">
                    {t.autoFloatingRuleDesc}
                  </p>
                </div>

                <div className="px-5 sm:px-6 py-4">
                  <h2 className="text-sm font-semibold text-[var(--accent-ink-strong)]">
                    {t.fixedAlarmPolicyTitle}
                  </h2>
                  <p className="text-[13px] text-[var(--text-secondary)] mt-1 leading-[1.6]">
                    {t.fixedAlarmPolicyDesc}
                  </p>
                </div>

                <div className="px-5 sm:px-6 py-4">
                  <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                    {t.androidStatusBarNoteTitle}
                  </h2>
                  <p className="text-[13px] text-[var(--text-secondary)] mt-1 leading-[1.6]">
                    {t.androidStatusBarNoteDesc}
                  </p>
                </div>

                <div className="px-5 sm:px-6 py-4">
                  <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                    {t.crossDomainSelectionNoteTitle}
                  </h2>
                  <p className="text-[13px] text-[var(--text-secondary)] mt-1 leading-[1.6]">
                    {t.crossDomainSelectionNoteDesc}
                  </p>
                </div>
              </section>
            )}

            {/* SUB-MENU 4: UJI PERANGKAT & DIAGNOSTIK (TANPA MENU/TOMBOL LAYAR PENUH) */}
            {renderedSubMenu === 'diagnostics' && (
              <section
                key={`diagnostics-${subMenu !== 'root' ? 'open' : 'closed'}`}
                className={`app-surface surface-card exam-style-accent v1110-anim-enter anim-stagger-1 ${
                  settings.uiStyle === 'liquid_glass'
                    ? 'lg-surface liquid-lens-card liquid-video-glass'
                    : ''
                } overflow-hidden`}
              >
                <div className="p-5 sm:p-6 border-b border-[var(--divider-subtle)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                    {t.diagSubtitle}
                  </p>
                  <button
                    type="button"
                    onClick={refreshDiagnostics}
                    className="app-btn-secondary btn-press min-h-[38px] px-3.5 rounded-xl text-xs font-medium flex items-center justify-center gap-1.5 shrink-0 cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>{t.diagRefreshBtn}</span>
                  </button>
                </div>

                <div className="divide-y divide-[var(--divider-subtle)]">
                  {/* Status Internet */}
                  <div className="px-5 sm:px-6 py-4 flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                      {diagOnline ? (
                        <Wifi className="w-4 h-4 text-[var(--accent-primary)] shrink-0" />
                      ) : (
                        <WifiOff className="w-4 h-4 text-[var(--danger-text)] shrink-0" />
                      )}
                      <span className="text-sm font-medium text-[var(--text-primary)]">
                        {t.diagInternetLabel}
                      </span>
                    </div>
                    <span
                      className={`text-xs font-semibold ${
                        diagOnline ? 'text-[var(--accent-primary)]' : 'text-[var(--danger-text)]'
                      }`}
                    >
                      {diagOnline ? t.online : t.offline}
                    </span>
                  </div>

                  {/* Status Baterai */}
                  <div className="px-5 sm:px-6 py-4 flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3 min-w-0">
                      {diagBattery.charging ? (
                        <BatteryCharging className="w-4 h-4 text-[var(--accent-primary)] shrink-0" />
                      ) : (
                        <Battery className="w-4 h-4 text-[var(--accent-secondary)] shrink-0" />
                      )}
                      <div className="min-w-0">
                        <div className="text-sm font-medium text-[var(--text-primary)]">
                          {t.diagBatteryLabel}
                        </div>
                        <div className="text-xs text-[var(--text-muted)]">
                          {batterySourceText}
                        </div>
                      </div>
                    </div>
                    <span className="text-sm font-mono tabular-nums font-semibold text-[var(--text-primary)] shrink-0">
                      {diagBattery.levelPercent}%
                    </span>
                  </div>

                  {/* Safe Area Kamera Poni / Notch */}
                  <div className="px-5 sm:px-6 py-4 flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3 min-w-0">
                      <Smartphone className="w-4 h-4 text-[var(--accent-primary)] shrink-0" />
                      <div className="min-w-0">
                        <div className="text-sm font-medium text-[var(--text-primary)]">
                          {t.diagCutoutLabel}
                        </div>
                        <div className="text-xs text-[var(--text-muted)]">
                          {t.diagCutoutSafe}
                        </div>
                      </div>
                    </div>
                    <span className="text-xs font-mono tabular-nums font-semibold text-[var(--accent-primary)] shrink-0">
                      {diagCutoutPx > 0 ? `${diagCutoutPx}px` : t.diagActive}
                    </span>
                  </div>

                  {/* Uji Suara Alarm */}
                  <div className="px-5 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      {isTestAlarmPlaying ? (
                        <Volume2 className="w-4 h-4 text-[var(--danger-text)] shrink-0" />
                      ) : (
                        <VolumeX className="w-4 h-4 text-[var(--accent-primary)] shrink-0" />
                      )}
                      <div className="text-sm font-medium text-[var(--text-primary)]">
                        {t.diagAlarmLabel}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={handleToggleTestAlarm}
                      className={`btn-press min-h-[38px] px-3.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                        isTestAlarmPlaying
                          ? 'bg-[var(--danger-bg)] border border-[var(--danger-border)] text-[var(--danger-text)]'
                          : 'app-btn-primary v1110-btn-tone tone-target-btn'
                      }`}
                    >
                      {isTestAlarmPlaying ? (
                        <>
                          <VolumeX className="w-3.5 h-3.5" />
                          <span>{t.diagStopAlarmBtn}</span>
                        </>
                      ) : (
                        <>
                          <Volume2 className="w-3.5 h-3.5" />
                          <span>{t.diagTestAlarmBtn}</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </section>
            )}

            {/* SUB-MENU 5: TENTANG & PENGEMBANG */}
            {renderedSubMenu === 'about' && (
              <div
                key={`about-${subMenu !== 'root' ? 'open' : 'closed'}`}
                className="space-y-5"
              >
                <section
                  className={`app-surface surface-card exam-style-accent v1110-anim-enter anim-stagger-1 ${
                    settings.uiStyle === 'liquid_glass'
                      ? 'lg-surface liquid-lens-card liquid-video-glass'
                      : ''
                  } overflow-hidden`}
                >
                  {/* Dashboard Banner Video Aliran Not Balok / Tinta Halus */}
                  <div className="relative h-36 sm:h-44 w-full overflow-hidden bg-black/10 border-b border-[var(--divider-subtle)]">
                    <video
                      src="/assets/aistudio/ssstik.io_1797035293797_162ba2af.mp4"
                      autoPlay={!shouldReduceMotion}
                      muted
                      loop
                      playsInline
                      preload="metadata"
                      disablePictureInPicture
                      controlsList="nodownload nofullscreen noremoteplayback"
                      aria-hidden="true"
                      className="w-full h-full object-cover pointer-events-none select-none"
                    />
                    <div
                      aria-hidden="true"
                      className="absolute inset-0 bg-gradient-to-t from-black/15 via-transparent to-transparent pointer-events-none"
                    />
                  </div>

                  <div className="p-5 sm:p-6 space-y-5">
                    <div className="flex items-center justify-between gap-4 pb-4 border-b border-[var(--divider-subtle)]">
                      <div className="flex items-center gap-3.5 min-w-0">
                        <div className="w-12 h-12 rounded-[22%] overflow-hidden shrink-0 border border-black/10 shadow-xs bg-[#f5dec0]">
                          <img
                            src="/assets/app-icon.png"
                            alt={t.appName}
                            draggable={false}
                            className="w-full h-full object-cover scale-[1.12]"
                          />
                        </div>
                        <div className="min-w-0">
                          <div className="text-xs text-[var(--text-muted)]">
                            {t.aboutVersionLabel}
                          </div>
                          <h2 className="theme-heading text-base sm:text-lg font-bold text-[var(--text-primary)] truncate">
                            {t.appName}
                          </h2>
                        </div>
                      </div>
                      <span className="text-sm font-mono tabular-nums font-semibold text-[var(--accent-primary)] shrink-0">
                        v{APP_VERSION}
                      </span>
                    </div>

                    <p className="text-sm text-[var(--text-secondary)] leading-[1.65]">
                      {t.aboutDesc}
                    </p>
                  </div>
                </section>

                {/* Informasi Pengembang */}
                <ScrollReveal
                  staggerIndex={1}
                  lowPerf={lowPerf}
                  active={isActiveTab && subMenu === 'about'}
                >
                  <section
                    className={`app-surface surface-card ${
                      settings.uiStyle === 'liquid_glass'
                        ? 'lg-surface liquid-lens-card liquid-video-glass'
                        : ''
                    } overflow-hidden divide-y divide-[var(--divider-subtle)]`}
                  >
                    <div className="px-5 sm:px-6 py-4">
                      <h2 className="theme-heading text-sm font-semibold text-[var(--text-primary)]">
                        {t.developerSectionTitle}
                      </h2>
                    </div>

                    {/* Nama Pembuat */}
                    <div className="px-5 sm:px-6 py-4 flex items-center justify-between gap-4">
                      <div className="flex items-center gap-3 min-w-0">
                        <User className="w-4 h-4 text-[var(--accent-primary)] shrink-0" />
                        <span className="text-xs sm:text-sm text-[var(--text-secondary)]">
                          {t.creatorNameLabel}
                        </span>
                      </div>
                      <span className="text-sm font-semibold text-[var(--text-primary)] text-right truncate">
                        {DEVELOPER_PROFILE.creatorName}
                      </span>
                    </div>

                    {/* TikTok Admin */}
                    <div className="px-5 sm:px-6 py-4 flex items-center justify-between gap-4">
                      <div className="flex items-center gap-3 min-w-0">
                        <TikTokLogoIcon className="w-4 h-4 text-[var(--accent-primary)] shrink-0" />
                        <span className="text-xs sm:text-sm text-[var(--text-secondary)]">
                          {t.developerLabel}
                        </span>
                      </div>
                      <div className="inline-flex items-center gap-2 text-[var(--text-primary)] shrink-0">
                        <TikTokLogoIcon className="w-3.5 h-3.5 text-[var(--accent-primary)] shrink-0" />
                        <span className="text-sm font-mono font-semibold tracking-tight">
                          {DEVELOPER_PROFILE.tiktokHandle}
                        </span>
                      </div>
                    </div>

                    {/* Gmail Saran & Kesan */}
                    <div className="px-5 sm:px-6 py-4 space-y-3">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-start gap-3 min-w-0">
                          <Mail className="w-4 h-4 text-[var(--accent-primary)] mt-0.5 shrink-0" />
                          <div className="min-w-0">
                            <div className="text-sm font-semibold text-[var(--text-primary)]">
                              {t.gmailFeedbackTitle}
                            </div>
                            <p className="text-xs text-[var(--text-secondary)] mt-0.5 leading-relaxed">
                              {t.gmailFeedbackDesc}
                            </p>
                            <div className="text-xs font-mono font-medium text-[var(--accent-ink-strong)] mt-1.5 break-all">
                              {DEVELOPER_PROFILE.feedbackEmail}
                            </div>
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 pt-0.5">
                        <a
                          href={`mailto:${DEVELOPER_PROFILE.feedbackEmail}?subject=${encodeURIComponent(
                            `Saran & Kesan ${t.appName} v${APP_VERSION}`
                          )}`}
                          className="app-btn-primary v1110-btn-tone tone-target-btn btn-press min-h-[40px] px-4 rounded-xl text-xs font-semibold inline-flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
                        >
                          <Mail className="w-3.5 h-3.5 shrink-0" />
                          <span>{t.sendGmailBtn}</span>
                        </a>

                        <button
                          type="button"
                          onClick={handleCopyFeedbackEmail}
                          className="app-btn-secondary btn-press min-h-[40px] px-3.5 rounded-xl text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
                        >
                          {emailCopied ? (
                            <>
                              <Check className="w-3.5 h-3.5 text-[var(--accent-primary)] shrink-0" />
                              <span>{t.copiedEmailNotice}</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3.5 h-3.5 shrink-0" />
                              <span>{t.copyEmailBtn}</span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  </section>
                </ScrollReveal>

                {/* Dukungan QR: Dukung RWNT yuk */}
                <ScrollReveal
                  staggerIndex={2}
                  lowPerf={lowPerf}
                  active={isActiveTab && subMenu === 'about'}
                >
                  <section
                    className={`app-surface surface-card ${
                      settings.uiStyle === 'liquid_glass'
                        ? 'lg-surface liquid-lens-card liquid-video-glass'
                        : ''
                    } p-5 sm:p-6 text-center space-y-4`}
                  >
                    <div className="space-y-1">
                      <div className="inline-flex items-center justify-center gap-2 text-[var(--accent-primary)]">
                        <Heart className="w-4 h-4 shrink-0" />
                        <h2 className="theme-heading text-base font-bold text-[var(--text-primary)]">
                          {t.supportSectionTitle}
                        </h2>
                      </div>
                      <p className="text-xs sm:text-[13px] text-[var(--text-secondary)] max-w-sm mx-auto leading-relaxed">
                        {t.supportSectionDesc}
                      </p>
                    </div>

                    <div className="inline-block p-3 rounded-2xl bg-white border border-black/10 shadow-sm">
                      <img
                        src="/assets/aistudio/IMG_20261115_102958_b5553591.jpg"
                        alt={t.supportQrAlt}
                        draggable={false}
                        className="w-52 sm:w-56 h-auto object-contain rounded-xl block mx-auto"
                      />
                    </div>
                  </section>
                </ScrollReveal>
              </div>
          )}
        </div>
      </div>
    </div>
  );
};
