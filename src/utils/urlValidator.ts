import { AppStrings } from '../i18n/translations';

export interface UrlValidationResult {
  isValid: boolean;
  normalizedUrl: string;
  error?: string;
  mayBlockIframe?: boolean;
}

const BLOCKED_PROTOCOLS = ['javascript:', 'data:', 'vbscript:', 'file:', 'blob:'];

const KNOWN_IFRAME_RESTRICTED_HOSTS = [
  'google.com',
  'docs.google.com',
  'accounts.google.com',
  'classroom.google.com',
  'youtube.com',
];

export function validateExamUrl(
  rawInput: string,
  t?: Pick<AppStrings, 'urlEmptyError' | 'urlBlockedError' | 'urlProtocolError' | 'urlInvalidError'>
): UrlValidationResult {
  const trimmed = rawInput.trim();
  if (!trimmed) {
    return {
      isValid: false,
      normalizedUrl: '',
      error: t?.urlEmptyError || 'Masukkan tautan soal ujian terlebih dahulu.',
    };
  }

  const lower = trimmed.toLowerCase();
  if (BLOCKED_PROTOCOLS.some((proto) => lower.startsWith(proto))) {
    return {
      isValid: false,
      normalizedUrl: '',
      error: t?.urlBlockedError || 'Skema tautan tidak diizinkan demi keamanan ujian.',
    };
  }

  const candidate =
    lower.startsWith('http://') || lower.startsWith('https://')
      ? trimmed
      : `https://${trimmed}`;

  try {
    const parsed = new URL(candidate);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return {
        isValid: false,
        normalizedUrl: '',
        error: t?.urlProtocolError || 'Hanya tautan HTTP atau HTTPS yang diperbolehkan.',
      };
    }

    if (!parsed.hostname || !parsed.hostname.includes('.')) {
      if (parsed.hostname !== 'localhost') {
        return {
          isValid: false,
          normalizedUrl: '',
          error: t?.urlInvalidError || 'Format tautan ujian tidak valid.',
        };
      }
    }

    const host = parsed.hostname.toLowerCase();
    const mayBlockIframe =
      KNOWN_IFRAME_RESTRICTED_HOSTS.some((d) => host === d || host.endsWith(`.${d}`)) &&
      !parsed.searchParams.has('embedded');

    return {
      isValid: true,
      normalizedUrl: parsed.toString(),
      mayBlockIframe,
    };
  } catch {
    return {
      isValid: false,
      normalizedUrl: '',
      error: t?.urlInvalidError || 'Format tautan ujian tidak valid.',
    };
  }
}
