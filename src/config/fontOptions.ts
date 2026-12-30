export type FontChoiceId = 'system-sans' | 'editorial-serif' | 'clean-mono';

export interface FontOption {
  id: FontChoiceId;
  label: string;
  previewText: string;
  fontFamily: string;
}

export const FONT_CHOICE_STORAGE_KEY = 'ujian_kita_v1112_font_choice';

export const FONT_OPTIONS: FontOption[] = [
  {
    id: 'system-sans',
    label: 'Bawaan Sistem (Bersih)',
    previewText: 'Ujian Kita - ExamBrowser',
    fontFamily:
      'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
  },
  {
    id: 'editorial-serif',
    label: 'Editorial (Serif Klasik)',
    previewText: 'Catatan & Tampilan Bacaan',
    fontFamily: '"Source Serif 4", Georgia, "Times New Roman", serif',
  },
  {
    id: 'clean-mono',
    label: 'Monospace (Terukur)',
    previewText: '01:22:00 • Sesi Aktif',
    fontFamily:
      '"JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',
  },
];

export function loadFontChoice(): FontChoiceId {
  try {
    const raw = localStorage.getItem(FONT_CHOICE_STORAGE_KEY);
    if (
      raw === 'system-sans' ||
      raw === 'editorial-serif' ||
      raw === 'clean-mono'
    ) {
      return raw;
    }
  } catch {
    // Abaikan bila localStorage dibatasi
  }
  return 'system-sans';
}

function toFontPresetAttr(
  choiceId: FontChoiceId
): 'system' | 'editorial' | 'monospace' {
  if (choiceId === 'editorial-serif') return 'editorial';
  if (choiceId === 'clean-mono') return 'monospace';
  return 'system';
}

export function applyFontChoice(choiceId: FontChoiceId): void {
  const selected =
    FONT_OPTIONS.find((item) => item.id === choiceId) ?? FONT_OPTIONS[0];
  if (typeof document !== 'undefined') {
    document.documentElement.setAttribute('data-font-choice', selected.id);
    document.documentElement.setAttribute(
      'data-font-preset',
      toFontPresetAttr(selected.id)
    );
    document.documentElement.style.setProperty(
      '--app-font-family',
      selected.fontFamily
    );
    document.documentElement.style.setProperty(
      '--heading-font',
      selected.fontFamily
    );
  }
  try {
    localStorage.setItem(FONT_CHOICE_STORAGE_KEY, selected.id);
  } catch {
    // Abaikan bila localStorage dibatasi
  }
}
