import React, { useCallback, useEffect, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import {
  Activity,
  ArrowLeft,
  Battery,
  BatteryCharging,
  Check,
  ChevronRight,
  Cpu,
  Feather,
  Globe,
  Heart,
  Info,
  Layers,
  Leaf,
  Moon,
  Palette,
  RefreshCw,
  Settings2,
  Shield,
  ShieldCheck,
  Smartphone,
  Sun,
  Volume2,
  VolumeX,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { CORE_COLOR_ACCENTS } from '../config/coreColorAccents';
import {
  FONT_OPTIONS,
  FontChoiceId,
  applyFontChoice,
  loadFontChoice,
} from '../config/fontOptions';
import { AppStrings } from '../i18n/translations';
import { examAlarmAudio } from '../services/alarmAudio';
import {
  getDeviceSecurityReadiness,
  getNativeCutoutTopInsetPx,
  openAndroidAccessibilitySettings,
  readBatteryStatus,
} from '../services/androidBridge';
import {
  APP_VERSION,
  loadAccentSlotValues,
  saveAccentSlotValues,
} from '../services/storage';
import {
  AccentSlotAdjuster,
  AccentSlotKey,
  AccentSlotValues,
  DEFAULT_ACCENT_SLOT_VALUES,
  clampSlotValue,
  paletteToSlotKey,
  slotKeyToPalette,
} from './AccentSlotAdjuster';
import { DeveloperInfoSection } from './DeveloperInfoSection';
import { PageWatermark } from './PageWatermark';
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


export const SettingsView: React.FC<SettingsViewProps> = React.memo(({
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
  const [fontChoice, setFontChoice] = useState<FontChoiceId>(() => loadFontChoice());
  const [accentSlotValues, setAccentSlotValues] = useState<AccentSlotValues>(() =>
    loadAccentSlotValues()
  );
  const [securityReadiness, setSecurityReadiness] = useState(() =>
    getDeviceSecurityReadiness()
  );
  const [accessibilityWebNote, setAccessibilityWebNote] = useState(false);

  const handleFontChoiceChange = (nextFont: FontChoiceId) => {
    setFontChoice(nextFont);
    applyFontChoice(nextFont);
  };

  const isLiquid = settings.uiStyle === 'liquid_glass';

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

  const resolveTonePreset = (val: number): ToneTemperaturePreset =>
    val === 0 ? 'neutral' : val === -65 ? 'dingin' : val === 65 ? 'warm' : 'custom';

  const handlePaletteChange = (colorPalette: ColorPaletteId) => {
    const slotKey = paletteToSlotKey(colorPalette);
    const savedVal = clampSlotValue(accentSlotValues[slotKey]);
    patchSetting({
      colorPalette,
      toneTemperature: resolveTonePreset(savedVal),
      toneBalance: savedVal,
    });
  };

  const handleLowSpecChange = (lowSpecMode: LowSpecModePreference) => {
    patchSetting({ lowSpecMode });
  };

  const currentTonePreset: ToneTemperaturePreset = settings.toneTemperature ?? 'neutral';
  const currentToneBalance = clampSlotValue(settings.toneBalance ?? 0);

  const syncActiveSlotValue = (clamped: number) => {
    const slotKey = paletteToSlotKey(settings.colorPalette);
    setAccentSlotValues((prev) => {
      const next = { ...prev, [slotKey]: clamped };
      saveAccentSlotValues(next);
      return next;
    });
  };

  const handleTonePresetChange = (preset: 'dingin' | 'neutral' | 'warm') => {
    const balance = preset === 'dingin' ? -65 : preset === 'warm' ? 65 : 0;
    syncActiveSlotValue(balance);
    patchSetting({ toneTemperature: preset, toneBalance: balance });
  };

  const handleToneBalanceChange = (rawValue: number) => {
    const clamped = clampSlotValue(rawValue);
    syncActiveSlotValue(clamped);
    patchSetting({ toneTemperature: resolveTonePreset(clamped), toneBalance: clamped });
  };

  const handleSelectAccentSlot = (slot: AccentSlotKey) => {
    const nextPalette = slotKeyToPalette(slot);
    const savedVal = clampSlotValue(accentSlotValues[slot]);
    patchSetting({
      colorPalette: nextPalette,
      toneTemperature: resolveTonePreset(savedVal),
      toneBalance: savedVal,
    });
  };

  const handleChangeAccentSlotValue = (slot: AccentSlotKey, value: number) => {
    const clamped = clampSlotValue(value);
    const nextPalette = slotKeyToPalette(slot);
    setAccentSlotValues((prev) => {
      const next = { ...prev, [slot]: clamped };
      saveAccentSlotValues(next);
      return next;
    });
    patchSetting({
      colorPalette: nextPalette,
      toneTemperature: resolveTonePreset(clamped),
      toneBalance: clamped,
    });
  };

  const handleResetAllAccentSlots = () => {
    const reset = { ...DEFAULT_ACCENT_SLOT_VALUES };
    setAccentSlotValues(reset);
    saveAccentSlotValues(reset);
    patchSetting({ toneTemperature: 'neutral', toneBalance: 0 });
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

  const isNightMode = settings.dayPeriod === 'malam';

  const themeOptions: {
    id: UiStyleMode;
    name: string;
    desc: string;
    icon: typeof Layers;
    swatches: [string, string, string];
  }[] = [
    {
      id: 'standard',
      name: t.styleStandard,
      desc: t.styleStandardDesc,
      icon: Shield,
      swatches: isNightMode
        ? ['#151b17', '#1e2621', '#3b6b50']
        : ['#e8efe9', '#dce6de', '#2f5a42'],
    },
    {
      id: 'liquid_glass',
      name: t.styleLiquidGlass,
      desc: t.styleLiquidGlassDesc,
      icon: Layers,
      swatches: isNightMode
        ? ['#151b26', '#27549d', '#7cb2ff']
        : ['#dfe7e3', '#f5f8f6', '#3f6a58'],
    },
    {
      id: 'autumn',
      name: t.styleAutumn,
      desc: t.styleAutumnDesc,
      icon: Leaf,
      swatches: isNightMode
        ? ['#211b18', '#3c3029', '#c98872']
        : ['#f3ede6', '#e6d8ca', '#8f5340'],
    },
    {
      id: 'robot',
      name: t.styleRobot,
      desc: t.styleRobotDesc,
      icon: Cpu,
      swatches: isNightMode
        ? ['#1b2129', '#313d49', '#6f99b8']
        : ['#e4e9ee', '#cfd8e0', '#35556e'],
    },
    {
      id: 'retro',
      name: t.styleRetro,
      desc: t.styleRetroDesc,
      icon: Feather,
      swatches: isNightMode
        ? ['#1f1d17', '#39352b', '#6c9b84']
        : ['#f0e9da', '#dfd5bf', '#2f5444'],
    },
  ];

  const accentOptions = CORE_COLOR_ACCENTS.map((item) => ({
    id: item.id,
    name:
      item.id === 'soft-sage-sand'
        ? t.paletteSageSand
        : item.id === 'warm-terracotta-cream'
        ? t.paletteTerracottaCream
        : t.paletteSlateMint,
    desc:
      item.id === 'soft-sage-sand'
        ? t.paletteSageSandDesc
        : item.id === 'warm-terracotta-cream'
        ? t.paletteTerracottaCreamDesc
        : t.paletteSlateMintDesc,
    swatches: isNightMode ? item.swatchesNight : item.swatches,
  }));

  const activeStyleLabel =
    themeOptions.find((item) => item.id === settings.uiStyle)?.name ?? t.styleStandard;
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
      summary: `v${APP_VERSION} · gooming_12 · tryys23`,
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

  const dayModeOptions: {
    id: ExamDayPeriod;
    name: string;
    desc: string;
    icon: typeof Sun;
  }[] = [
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
  ];

  const showPaletteOptions =
    settings.uiStyle === 'liquid_glass' || settings.uiStyle === 'standard';

  return (
    <div className="settings-page about-dev-page max-w-3xl mx-auto pb-10">
      <div className="spatial-stage">
        <div
          aria-hidden={subMenu !== 'root'}
          className={`spatial-root-view space-y-6 ${
            subMenu !== 'root' ? 'main-underlay-shifted' : ''
          }`}
        >
          <ScrollReveal
            staggerIndex={0}
            lowPerf={lowPerf}
            active={isActiveTab && subMenu === 'root'}
          >
            <header className="exam-hero-block v1110-header-group border-b border-[var(--divider-subtle)]">
              <h1 className="exam-hero-title exam-text-primary">{t.settingsTitle}</h1>
              <p className="exam-hero-subtitle">{t.settingsSubtitle}</p>
            </header>
          </ScrollReveal>

          <nav
            aria-label={t.settingsTitle}
            className={`app-surface surface-card exam-style-accent ${
              isLiquid ? 'lg-surface glass-clear glass-clear-panel' : ''
            } px-4 sm:px-6 overflow-hidden`}
          >
            {menuRows.map((row, idx) => {
              const Icon = row.icon;
              return (
                <ScrollReveal
                  key={row.id}
                  staggerIndex={idx + 1}
                  lowPerf={lowPerf}
                  active={isActiveTab && subMenu === 'root'}
                >
                  <motion.button
                    type="button"
                    whileTap={shouldReduceMotion ? undefined : { scale: 0.99 }}
                    onClick={() => openSubMenu(row.id)}
                    className="antislop-option-row min-h-[60px] cursor-pointer"
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <Icon className="w-[18px] h-[18px] text-[var(--accent-primary)] shrink-0" />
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
                </ScrollReveal>
              );
            })}
          </nav>

          <PageWatermark />
        </div>

        <div
          aria-hidden={subMenu === 'root'}
          className={`subpage-drawer space-y-6 ${subMenu !== 'root' ? 'is-open' : ''}`}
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

          {/* SUB-MENU 1: TAMPILAN & TEMA UI (Daftar Terbuka Garis Pemisah Tipis) */}
          {renderedSubMenu === 'appearance' && (
            <div
              key={`appearance-${subMenu !== 'root' ? 'open' : 'closed'}`}
              className="space-y-6"
            >
              <ScrollReveal
                staggerIndex={0}
                lowPerf={lowPerf}
                active={isActiveTab && subMenu === 'appearance'}
              >
                <section
                  className={`app-surface surface-card exam-style-accent ${
                    isLiquid ? 'lg-surface glass-clear glass-clear-panel' : ''
                  } px-5 sm:px-6 py-5 space-y-2`}
                >
                <div className="pb-2">
                  <p className="section-label mb-1">{t.dayPeriodLabel}</p>
                  <p className="text-xs text-[var(--text-secondary)]">
                    {t.dayPeriodDesc}
                  </p>
                </div>

                <div>
                  {dayModeOptions.map((mode) => {
                    const ModeIcon = mode.icon;
                    const active = settings.dayPeriod === mode.id;
                    return (
                      <button
                        key={mode.id}
                        type="button"
                        aria-selected={active}
                        onClick={() => handleDayPeriodChange(mode.id)}
                        className={`antislop-option-row cursor-pointer ${
                          active ? 'is-active flat-option-selected' : ''
                        }`}
                      >
                        <div className="flex items-start gap-3 min-w-0">
                          <ModeIcon className="w-[18px] h-[18px] text-[var(--accent-primary)] mt-0.5 shrink-0" />
                          <div className="min-w-0">
                            <div className="text-sm font-semibold text-[var(--text-primary)]">
                              {mode.name}
                            </div>
                            <p className="text-xs text-[var(--text-secondary)] mt-0.5 leading-relaxed">
                              {mode.desc}
                            </p>
                          </div>
                        </div>
                        {active && (
                          <Check className="w-4 h-4 text-[var(--accent-primary)] shrink-0" />
                        )}
                      </button>
                    );
                  })}
                </div>
              </section>
              </ScrollReveal>

              <ScrollReveal
                staggerIndex={1}
                lowPerf={lowPerf}
                active={isActiveTab && subMenu === 'appearance'}
              >
                <section
                  className={`app-surface surface-card exam-style-accent ${
                    isLiquid ? 'lg-surface glass-clear glass-clear-panel' : ''
                  } px-5 sm:px-6 py-5 space-y-4`}
                >
                  <div>
                    <p className="section-label mb-1">{t.appearanceBaseTitle}</p>
                    <p className="text-xs text-[var(--text-secondary)]">
                      {t.uiStyleDesc}
                    </p>
                  </div>

                  <div>
                    {themeOptions.slice(0, 2).map((theme) => {
                      const Icon = theme.icon;
                      const active = settings.uiStyle === theme.id;
                      return (
                        <button
                          key={theme.id}
                          type="button"
                          aria-selected={active}
                          onClick={() => handleUiStyleChange(theme.id)}
                          className={`antislop-option-row theme-choice option-item palette-accent-target cursor-pointer ${
                            active ? 'is-active is-selected flat-option-selected' : ''
                          }`}
                        >
                          <div className="flex items-start gap-3 min-w-0">
                            <Icon className="w-[18px] h-[18px] text-[var(--accent-primary)] mt-0.5 shrink-0" />
                            <div className="min-w-0">
                              <div className="text-sm font-semibold text-[var(--text-primary)]">
                                {theme.name}
                              </div>
                              <p className="text-xs text-[var(--text-secondary)] mt-0.5 leading-relaxed">
                                {theme.desc}
                              </p>
                            </div>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <div className="flex items-center gap-1">
                              {theme.swatches.map((hex, i) => (
                                <span
                                  key={`${theme.id}-${i}`}
                                  className="palette-swatch-dot w-3 h-3 rounded-full"
                                  style={{ backgroundColor: hex }}
                                />
                              ))}
                            </div>
                            {active && (
                              <Check className="w-4 h-4 text-[var(--accent-primary)] shrink-0" />
                            )}
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  <div className="pt-3 border-t border-[var(--divider-subtle)] space-y-2">
                    <h2 className="section-label">{t.appearanceThemesTitle}</h2>
                    <div>
                      {themeOptions.slice(2).map((theme) => {
                        const Icon = theme.icon;
                        const active = settings.uiStyle === theme.id;
                        return (
                          <button
                            key={theme.id}
                            type="button"
                            aria-selected={active}
                            onClick={() => handleUiStyleChange(theme.id)}
                            className={`antislop-option-row theme-choice option-item palette-accent-target cursor-pointer ${
                              active ? 'is-active is-selected flat-option-selected' : ''
                            }`}
                          >
                            <div className="flex items-start gap-3 min-w-0">
                              <Icon className="w-[18px] h-[18px] text-[var(--accent-primary)] mt-0.5 shrink-0" />
                              <div className="min-w-0">
                                <div className="text-sm font-semibold text-[var(--text-primary)]">
                                  {theme.name}
                                </div>
                                <p className="text-xs text-[var(--text-secondary)] mt-0.5 leading-relaxed">
                                  {theme.desc}
                                </p>
                              </div>
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                              <div className="flex items-center gap-1">
                                {theme.swatches.map((hex, i) => (
                                  <span
                                    key={`${theme.id}-${i}`}
                                    className="palette-swatch-dot w-3 h-3 rounded-full"
                                    style={{ backgroundColor: hex }}
                                  />
                                ))}
                              </div>
                              {active && (
                                <Check className="w-4 h-4 text-[var(--accent-primary)] shrink-0" />
                              )}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </section>
              </ScrollReveal>

              {showPaletteOptions && (
                <ScrollReveal
                  staggerIndex={2}
                  lowPerf={lowPerf}
                  active={isActiveTab && subMenu === 'appearance'}
                >
                  <section
                    className={`app-surface surface-card exam-style-accent ${
                      isLiquid ? 'lg-surface glass-clear glass-clear-panel' : ''
                    } px-5 sm:px-6 py-5 space-y-2`}
                  >
                    <div className="pb-2">
                      <h2 className="section-label">{t.paletteLabel}</h2>
                      <p className="text-xs text-[var(--text-secondary)] mt-1">
                        {t.paletteDesc}
                      </p>
                    </div>

                    <div>
                      {accentOptions.map((pal) => {
                        const selected = settings.colorPalette === pal.id;
                        return (
                          <button
                            key={pal.id}
                            type="button"
                            aria-selected={selected}
                            onClick={() => handlePaletteChange(pal.id)}
                            className={`antislop-option-row option-item palette-accent-target cursor-pointer ${
                              selected ? 'is-active is-selected flat-option-selected' : ''
                            }`}
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <div className="flex items-center gap-1 shrink-0">
                                {pal.swatches.map((hex) => (
                                  <span
                                    key={hex}
                                    className="palette-swatch-dot w-3.5 h-3.5 rounded-full"
                                    style={{ backgroundColor: hex }}
                                  />
                                ))}
                              </div>
                              <div className="min-w-0">
                                <div className="text-sm font-semibold text-[var(--text-primary)]">
                                  {pal.name}
                                </div>
                                <div className="text-xs text-[var(--text-secondary)] mt-0.5 leading-snug">
                                  {pal.desc}
                                </div>
                              </div>
                            </div>
                            {selected && (
                              <Check className="w-4 h-4 text-[var(--accent-primary)] shrink-0" />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </section>
                </ScrollReveal>
              )}

              {/* PENYESUAIAN TONE WARM & DINGIN (FOKUS KE TOMBOL & AKSEN) */}
              <ScrollReveal
                staggerIndex={3}
                lowPerf={lowPerf}
                active={isActiveTab && subMenu === 'appearance'}
              >
                <section
                  className={`app-surface surface-card exam-style-accent palette-surface-harmonized ${
                    isLiquid ? 'lg-surface glass-clear glass-clear-panel' : ''
                  } px-5 sm:px-6 py-5 space-y-5`}
                >
                  <div className="space-y-4">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h2 className="section-label">{t.toneAdjustTitle}</h2>
                        <p className="text-xs text-[var(--text-secondary)] mt-1 leading-relaxed">
                          {t.toneAdjustDesc}
                        </p>
                      </div>
                      <span className="tone-accent-text palette-accent-target text-xs font-mono tabular-nums font-semibold shrink-0">
                        {currentToneBalance === 0
                          ? t.tonePresetNetral
                          : currentToneBalance > 0
                          ? `${t.tonePresetWarm} +${currentToneBalance}`
                          : `${t.tonePresetDingin} ${currentToneBalance}`}
                      </span>
                    </div>

                    <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-[var(--subtle-chip-bg)] border border-[var(--divider-subtle)]">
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
                            className={`tone-pill palette-accent-target min-h-[38px] px-3 rounded-lg text-xs font-semibold cursor-pointer ${
                              isSelected
                                ? 'tone-active-card is-active text-[var(--accent-ink-strong)]'
                                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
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
                        <label
                          htmlFor="tone-balance-slider"
                          className="font-medium text-[var(--text-secondary)]"
                        >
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

                    <div className="tone-preview-card flex flex-wrap items-center justify-between gap-2.5 rounded-xl px-3.5 py-2.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className="tone-preview-swatch palette-swatch-dot w-3.5 h-3.5 rounded-full shrink-0"
                          style={{ backgroundColor: 'var(--active-slot-color)' }}
                          aria-hidden="true"
                        />
                        <span className="flat-btn-primary v1110-btn-tone tone-target-btn app-btn-primary action-primary inline-flex items-center justify-center min-h-[32px] px-3 text-xs font-semibold pointer-events-none select-none">
                          {t.tonePreviewBtn}
                        </span>
                        <span className="tone-active-card tone-accent-text inline-flex items-center justify-center min-h-[32px] px-3 rounded-xl border border-[var(--accent-soft-border)] bg-[var(--accent-soft-tint)] text-xs font-medium select-none">
                          {t.tonePreviewHighlight}
                        </span>
                      </div>
                      <span className="tabular-nums text-[11px] font-semibold text-[var(--text-secondary)]">
                        {currentToneBalance > 0
                          ? `+${currentToneBalance}`
                          : `${currentToneBalance}`}
                      </span>
                    </div>
                  </div>

                  <AccentSlotAdjuster
                    activePalette={settings.colorPalette}
                    values={accentSlotValues}
                    language={settings.language}
                    onSelectSlot={handleSelectAccentSlot}
                    onChangeSlotValue={handleChangeAccentSlotValue}
                    onResetAll={handleResetAllAccentSlots}
                  />

                  <div className="pt-4 border-t border-[var(--divider-subtle)] space-y-2.5">
                    <div>
                      <h3 className="section-label">{t.performanceModeLabel}</h3>
                      <p className="text-xs text-[var(--text-secondary)] mt-1">
                        {t.performanceModeDesc}
                      </p>
                    </div>
                    <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-[var(--subtle-chip-bg)] border border-[var(--divider-subtle)]">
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
                            aria-pressed={activePref}
                            className={`min-h-[36px] px-3 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                              activePref
                                ? 'tone-active-card bg-[var(--seg-active-bg)] text-[var(--accent-ink-strong)] shadow-xs'
                                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                            }`}
                          >
                            {opt.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="pt-4 border-t border-[var(--divider-subtle)] space-y-2.5">
                    <div>
                      <h3 className="section-label">
                        {settings.language === 'en' ? 'Font Style' : 'Pemilihan Font'}
                      </h3>
                      <p className="text-xs text-[var(--text-secondary)] mt-1">
                        {settings.language === 'en'
                          ? 'Choose a comfortable typeface applied across all pages and menus.'
                          : 'Pilih jenis font yang paling nyaman dibaca di seluruh halaman dan menu.'}
                      </p>
                    </div>
                    <div role="radiogroup" aria-label={settings.language === 'en' ? 'Font Style' : 'Pemilihan Font'}>
                      {FONT_OPTIONS.map((opt) => {
                        const isSelected = fontChoice === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            role="radio"
                            aria-checked={isSelected}
                            aria-selected={isSelected}
                            onClick={() => handleFontChoiceChange(opt.id)}
                            className={`antislop-option-row min-h-[60px] cursor-pointer ${
                              isSelected ? 'is-active flat-option-selected' : ''
                            }`}
                          >
                            <div className="min-w-0">
                              <div className="text-sm font-semibold text-[var(--text-primary)]">
                                {opt.label}
                              </div>
                              <div
                                className="font-preview-sample text-xs sm:text-sm text-[var(--text-secondary)] mt-0.5 truncate"
                                style={{ '--sample-font': opt.fontFamily } as React.CSSProperties}
                              >
                                {opt.previewText}
                              </div>
                            </div>
                            {isSelected && (
                              <Check className="w-4 h-4 text-[var(--accent-primary)] shrink-0" />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </section>
              </ScrollReveal>
            </div>
          )}

          {/* SUB-MENU 2: BAHASA */}
          {renderedSubMenu === 'language' && (
            <div
              key={`language-${subMenu !== 'root' ? 'open' : 'closed'}`}
              className="space-y-3"
            >
              <ScrollReveal
                staggerIndex={0}
                lowPerf={lowPerf}
                active={isActiveTab && subMenu === 'language'}
              >
                <div className="px-1">
                  <h2 className="theme-heading text-sm font-semibold text-[var(--text-primary)]">
                    {t.languageLabel}
                  </h2>
                  <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                    {t.languageDesc}
                  </p>
                </div>
              </ScrollReveal>

              <ScrollReveal
                staggerIndex={1}
                lowPerf={lowPerf}
                active={isActiveTab && subMenu === 'language'}
              >
              <section
                role="radiogroup"
                aria-label={t.languageLabel}
                className={`app-surface surface-card exam-style-accent ${
                  isLiquid ? 'lg-surface glass-clear glass-clear-panel' : ''
                } px-5 sm:px-6 overflow-hidden`}
              >
                <button
                  type="button"
                  role="radio"
                  aria-checked={settings.language === 'id'}
                  aria-selected={settings.language === 'id'}
                  onClick={() => handleLanguageChange('id')}
                  className={`antislop-option-row min-h-[64px] cursor-pointer ${
                    settings.language === 'id' ? 'is-active flat-option-selected' : ''
                  }`}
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
                  aria-selected={settings.language === 'en'}
                  onClick={() => handleLanguageChange('en')}
                  className={`antislop-option-row min-h-[64px] cursor-pointer ${
                    settings.language === 'en' ? 'is-active flat-option-selected' : ''
                  }`}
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
              </ScrollReveal>
            </div>
          )}

          {/* SUB-MENU 3: KEAMANAN & SESI UJIAN */}
          {renderedSubMenu === 'security' && (
            <ScrollReveal
              key={`security-${subMenu !== 'root' ? 'open' : 'closed'}`}
              staggerIndex={0}
              lowPerf={lowPerf}
              active={isActiveTab && subMenu === 'security'}
            >
            <section
              className={`app-surface surface-card exam-style-accent ${
                isLiquid ? 'lg-surface glass-clear glass-clear-panel' : ''
              } px-5 sm:px-6 overflow-hidden`}
            >
              <div className="py-5 border-b border-[var(--divider-subtle)]">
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

              <div className="py-5 border-b border-[var(--divider-subtle)] space-y-3.5">
                <div className="flex items-start gap-3">
                  <ShieldCheck className="w-[18px] h-[18px] text-[var(--accent-primary)] mt-0.5 shrink-0" />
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

              <div className="antislop-option-row !block !px-0">
                <h2 className="text-sm font-semibold text-[var(--accent-ink-strong)]">
                  {t.autoFloatingRuleTitle}
                </h2>
                <p className="text-[13px] text-[var(--text-secondary)] mt-1 leading-[1.6]">
                  {t.autoFloatingRuleDesc}
                </p>
              </div>

              <div className="antislop-option-row !block !px-0">
                <h2 className="text-sm font-semibold text-[var(--accent-ink-strong)]">
                  {t.fixedAlarmPolicyTitle}
                </h2>
                <p className="text-[13px] text-[var(--text-secondary)] mt-1 leading-[1.6]">
                  {t.fixedAlarmPolicyDesc}
                </p>
              </div>

              <div className="antislop-option-row !block !px-0">
                <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                  {t.androidStatusBarNoteTitle}
                </h2>
                <p className="text-[13px] text-[var(--text-secondary)] mt-1 leading-[1.6]">
                  {t.androidStatusBarNoteDesc}
                </p>
              </div>

              <div className="antislop-option-row !block !px-0">
                <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                  {t.crossDomainSelectionNoteTitle}
                </h2>
                <p className="text-[13px] text-[var(--text-secondary)] mt-1 leading-[1.6]">
                  {t.crossDomainSelectionNoteDesc}
                </p>
              </div>
            </section>
            </ScrollReveal>
          )}

          {/* SUB-MENU 4: UJI PERANGKAT & DIAGNOSTIK */}
          {renderedSubMenu === 'diagnostics' && (
            <ScrollReveal
              key={`diagnostics-${subMenu !== 'root' ? 'open' : 'closed'}`}
              staggerIndex={0}
              lowPerf={lowPerf}
              active={isActiveTab && subMenu === 'diagnostics'}
            >
            <section
              className={`app-surface surface-card exam-style-accent ${
                isLiquid ? 'lg-surface glass-clear glass-clear-panel' : ''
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

              <div className="px-5 sm:px-6">
                <div className="antislop-option-row !px-0">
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

                <div className="antislop-option-row !px-0">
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

                <div className="antislop-option-row !px-0">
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

                <div className="antislop-option-row !px-0 flex-wrap">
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
            </ScrollReveal>
          )}

          {/* SUB-MENU 5: TENTANG & PENGEMBANG */}
          {renderedSubMenu === 'about' && (
            <div
              key={`about-${subMenu !== 'root' ? 'open' : 'closed'}`}
              className="space-y-5"
            >
              <ScrollReveal
                staggerIndex={0}
                lowPerf={lowPerf}
                active={isActiveTab && subMenu === 'about'}
              >
              <section
                className={`app-surface surface-card exam-style-accent ${
                  isLiquid ? 'lg-surface glass-clear glass-clear-panel' : ''
                } overflow-hidden`}
              >
                <div className="relative h-36 sm:h-44 w-full overflow-hidden bg-black/10 border-b border-[var(--divider-subtle)]">
                  {isActiveTab && subMenu === 'about' ? (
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
                  ) : null}
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 bg-gradient-to-t from-black/15 via-transparent to-transparent pointer-events-none"
                  />
                </div>

                <div className="p-5 sm:p-6 space-y-5">
                  <div className="flex items-center justify-between gap-4 pb-4 border-b border-[var(--divider-subtle)]">
                    <div className="flex items-center gap-3.5 min-w-0">
                      <div className="w-12 h-12 rounded-[22%] overflow-hidden shrink-0 border border-black/10 shadow-xs bg-[#27549D]">
                        <img
                          src="/assets/app-icon.png"
                          alt={t.appName}
                          draggable={false}
                          className="w-full h-full object-cover"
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
              </ScrollReveal>

              <ScrollReveal
                staggerIndex={1}
                lowPerf={lowPerf}
                active={isActiveTab && subMenu === 'about'}
              >
                <div className="about-dev-page px-1 sm:px-0">
                  <DeveloperInfoSection />
                </div>
              </ScrollReveal>

              <ScrollReveal
                staggerIndex={2}
                lowPerf={lowPerf}
                active={isActiveTab && subMenu === 'about'}
              >
                <section
                  className={`app-surface surface-card ${
                    isLiquid ? 'lg-surface glass-clear glass-clear-panel' : ''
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
});
