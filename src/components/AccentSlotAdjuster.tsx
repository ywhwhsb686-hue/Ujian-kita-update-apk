import React from 'react';
import { RotateCcw } from 'lucide-react';
import { ColorPaletteId } from '../types/exam';

export type AccentSlotKey = 'sage' | 'terracotta' | 'slate';

export type AccentSlotValues = Record<AccentSlotKey, number>;

export const DEFAULT_ACCENT_SLOT_VALUES: AccentSlotValues = {
  sage: 0,
  terracotta: 0,
  slate: 0,
};

export function clampSlotValue(raw: unknown): number {
  const num = typeof raw === 'number' ? raw : Number(raw);
  if (!Number.isFinite(num)) return 0;
  return Math.max(-100, Math.min(100, Math.round(num)));
}

export function paletteToSlotKey(palette: ColorPaletteId): AccentSlotKey {
  if (palette === 'warm-terracotta-cream') return 'terracotta';
  if (palette === 'calm-slate-mint') return 'slate';
  return 'sage';
}

export function slotKeyToPalette(slot: AccentSlotKey): ColorPaletteId {
  if (slot === 'terracotta') return 'warm-terracotta-cream';
  if (slot === 'slate') return 'calm-slate-mint';
  return 'soft-sage-sand';
}

interface SlotMeta {
  key: AccentSlotKey;
  label: string;
  baseHex: string;
  cssVar: string;
  descId: string;
  descEn: string;
}

const SLOT_ITEMS: SlotMeta[] = [
  {
    key: 'sage',
    label: 'Soft Sage & Sand',
    baseHex: '#4a7c59',
    cssVar: 'var(--slot-sage, #4a7c59)',
    descId: 'Nuansa hijau sage tetap terjaga saat digeser.',
    descEn: 'Preserves calm sage green while shifting warm or cool.',
  },
  {
    key: 'terracotta',
    label: 'Warm Terracotta & Cream',
    baseHex: '#9c523b',
    cssVar: 'var(--slot-terracotta, #9c523b)',
    descId: 'Terakota lembut dari sejuk pasir hingga tanah hangat.',
    descEn: 'Soft terracotta from muted sand to warm clay.',
  },
  {
    key: 'slate',
    label: 'Calm Slate & Mint',
    baseHex: '#3b6078',
    cssVar: 'var(--slot-slate, #3b6078)',
    descId: 'Biru abu tenang dari senja dingin hingga mint sejuk.',
    descEn: 'Calm slate blue from cool dusk to soft mint.',
  },
];

function computeSlotPreviewColor(slot: AccentSlotKey, value: number): string {
  const clamped = clampSlotValue(value);
  const ratio = clamped / 100; // -1..+1
  const baseHue = slot === 'sage' ? 148 : slot === 'terracotta' ? 18 : 205;
  const maxShift = slot === 'sage' ? 28 : slot === 'terracotta' ? 16 : 26;
  const hue = Math.round(baseHue - ratio * maxShift);
  const sat = slot === 'sage' ? 28 + Math.round(Math.abs(ratio) * 8) : slot === 'terracotta' ? 40 + Math.round(ratio * 6) : 34 + Math.round(Math.abs(ratio) * 6);
  const light = slot === 'sage' ? 39 : slot === 'terracotta' ? 42 : 36;
  return `hsl(${hue}, ${sat}%, ${light}%)`;
}

interface AccentSlotAdjusterProps {
  activePalette: ColorPaletteId;
  values: AccentSlotValues;
  language?: 'id' | 'en';
  onSelectSlot: (slot: AccentSlotKey) => void;
  onChangeSlotValue: (slot: AccentSlotKey, value: number) => void;
  onResetAll: () => void;
}

export const AccentSlotAdjuster: React.FC<AccentSlotAdjusterProps> = ({
  activePalette,
  values,
  language = 'id',
  onSelectSlot,
  onChangeSlotValue,
  onResetAll,
}) => {
  const activeSlot = paletteToSlotKey(activePalette);
  const hasCustomValue =
    clampSlotValue(values.sage) !== 0 ||
    clampSlotValue(values.terracotta) !== 0 ||
    clampSlotValue(values.slate) !== 0;

  return (
    <div className="accent-slot-adjuster pt-4 border-t border-[var(--divider-subtle)] space-y-3">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="section-label">
            {language === 'en'
              ? '3 Accent Slot Adjustments'
              : 'Penyesuaian 3 Slot Aksen'}
          </h3>
          <p className="text-xs text-[var(--text-secondary)] mt-1 leading-relaxed">
            {language === 'en'
              ? 'Fine-tune each palette slot independently (-100 cool to +100 warm).'
              : 'Atur masing-masing palet secara terpisah (-100 dingin s/d +100 warm).'}
          </p>
        </div>
        {hasCustomValue && (
          <button
            type="button"
            onClick={onResetAll}
            className="app-btn-secondary inline-flex items-center gap-1.5 min-h-[32px] px-2.5 rounded-lg text-[11px] font-semibold shrink-0 cursor-pointer"
          >
            <RotateCcw className="w-3 h-3" />
            <span>{language === 'en' ? 'Reset' : 'Netral'}</span>
          </button>
        )}
      </div>

      <div className="space-y-2.5">
        {SLOT_ITEMS.map((item) => {
          const isSelected = activeSlot === item.key;
          const safeVal = clampSlotValue(values[item.key]);
          const previewColor = computeSlotPreviewColor(item.key, safeVal);
          const sliderId = `accent-slot-slider-${item.key}`;

          return (
            <div
              key={item.key}
              className={`accent-slot-card rounded-xl border px-3.5 py-3 space-y-2 ${
                isSelected ? 'is-selected' : ''
              }`}
              onClick={() => {
                if (!isSelected) {
                  onSelectSlot(item.key);
                }
              }}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    className="palette-swatch-dot w-4 h-4 rounded-full shrink-0"
                    style={{ backgroundColor: previewColor }}
                    aria-hidden="true"
                  />
                  <div className="min-w-0">
                    <label
                      htmlFor={sliderId}
                      className="block text-xs font-semibold text-[var(--text-primary)] truncate cursor-pointer"
                    >
                      {item.label}
                    </label>
                    <span className="block text-[11px] text-[var(--text-muted)] truncate">
                      {language === 'en' ? item.descEn : item.descId}
                    </span>
                  </div>
                </div>

                <span className="tabular-nums text-[11px] font-semibold text-[var(--text-secondary)] shrink-0 min-w-[44px] text-right">
                  {safeVal > 0 ? `+${safeVal}` : `${safeVal}`}
                </span>
              </div>

              <div className="flex items-center gap-2.5">
                <span className="tabular-nums text-[10px] font-medium text-[var(--text-muted)] shrink-0">
                  -100
                </span>
                <input
                  id={sliderId}
                  type="range"
                  min={-100}
                  max={100}
                  step={5}
                  value={safeVal}
                  aria-label={`${item.label} tone adjustment`}
                  onChange={(e) => {
                    e.stopPropagation();
                    const nextVal = clampSlotValue(e.target.value);
                    onChangeSlotValue(item.key, nextVal);
                  }}
                  className="accent-slot-range w-full cursor-pointer"
                  style={
                    {
                      '--slot-thumb-color': previewColor,
                    } as React.CSSProperties
                  }
                />
                <span className="tabular-nums text-[10px] font-medium text-[var(--text-muted)] shrink-0">
                  +100
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
