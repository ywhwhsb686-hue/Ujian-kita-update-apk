export type CoreAccentId =
  | 'soft-sage-sand'
  | 'warm-terracotta-cream'
  | 'calm-slate-mint';

export interface CoreAccentPreset {
  id: CoreAccentId;
  name: string;
  descId: string;
  descEn: string;
  swatches: [string, string, string];
  swatchesNight: [string, string, string];
  day: {
    primary: string;
    primaryHover: string;
    secondary: string;
    softTint: string;
    softBorder: string;
    inkStrong: string;
    glassBase: string;
  };
  night: {
    primary: string;
    primaryHover: string;
    inkStrong: string;
    softTint: string;
    softBorder: string;
  };
}

export const CORE_COLOR_ACCENTS: CoreAccentPreset[] = [
  {
    id: 'soft-sage-sand',
    name: 'Soft Sage & Sand',
    descId: 'Hijau sage tenang dengan krem pasir hangat.',
    descEn: 'Calm sage green with warm sand neutrals.',
    swatches: ['#3f6a58', '#e2dacb', '#567085'],
    swatchesNight: ['#5aa385', '#2a3330', '#638199'],
    day: {
      primary: '#3f6a58',
      primaryHover: '#325547',
      secondary: '#4e6b85',
      softTint: 'rgba(63, 106, 88, 0.13)',
      softBorder: 'rgba(63, 106, 88, 0.28)',
      inkStrong: '#274639',
      glassBase: '#dde7e0',
    },
    night: {
      primary: '#5aa385',
      primaryHover: '#498a6f',
      inkStrong: '#c8ebdc',
      softTint: 'rgba(90, 163, 133, 0.18)',
      softBorder: 'rgba(118, 192, 161, 0.34)',
    },
  },
  {
    id: 'warm-terracotta-cream',
    name: 'Warm Terracotta & Cream',
    descId: 'Terakota hangat lembut dengan gading krem.',
    descEn: 'Muted terracotta with warm ivory cream.',
    swatches: ['#8f5340', '#e8ddd0', '#70635a'],
    swatchesNight: ['#c98872', '#322925', '#87786e'],
    day: {
      primary: '#8c5246',
      primaryHover: '#734137',
      secondary: '#6f6259',
      softTint: 'rgba(140, 82, 70, 0.13)',
      softBorder: 'rgba(140, 82, 70, 0.28)',
      inkStrong: '#5a322a',
      glassBase: '#e9dfd5',
    },
    night: {
      primary: '#cf8474',
      primaryHover: '#b86f5f',
      inkStrong: '#f2d5cd',
      softTint: 'rgba(207, 132, 116, 0.18)',
      softBorder: 'rgba(207, 132, 116, 0.36)',
    },
  },
  {
    id: 'calm-slate-mint',
    name: 'Calm Slate & Mint',
    descId: 'Abu kebiruan sejuk dengan mint lembut.',
    descEn: 'Cool slate blue with gentle mint tones.',
    swatches: ['#3b5b75', '#d4e2dc', '#507268'],
    swatchesNight: ['#6f99b8', '#253139', '#668d82'],
    day: {
      primary: '#3b5b75',
      primaryHover: '#2d475d',
      secondary: '#4e7569',
      softTint: 'rgba(59, 91, 117, 0.13)',
      softBorder: 'rgba(59, 91, 117, 0.28)',
      inkStrong: '#233a4d',
      glassBase: '#dce6eb',
    },
    night: {
      primary: '#6c9ec2',
      primaryHover: '#5787aa',
      inkStrong: '#cbe2f2',
      softTint: 'rgba(108, 158, 194, 0.18)',
      softBorder: 'rgba(108, 158, 194, 0.36)',
    },
  },
];

export function normalizeCoreAccentId(raw: unknown): CoreAccentId {
  if (raw === 'soft-sage-sand' || raw === 'sage_sand') {
    return 'soft-sage-sand';
  }
  if (raw === 'warm-terracotta-cream' || raw === 'terracotta_cream') {
    return 'warm-terracotta-cream';
  }
  if (raw === 'calm-slate-mint' || raw === 'slate_mint') {
    return 'calm-slate-mint';
  }
  return 'soft-sage-sand';
}
