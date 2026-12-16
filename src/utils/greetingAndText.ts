import { AppLanguage } from '../types/exam';

/**
 * Mengembalikan sapaan waktu murni sesuai jam perangkat (tanpa kalimat penyemangat tambahan).
 * 04.00–10.59 -> Selamat pagi.
 * 11.00–14.59 -> Selamat siang.
 * 15.00–18.29 -> Selamat sore.
 * 18.30–03.59 -> Selamat malam.
 */
export function getPureTimeGreeting(
  date: Date = new Date(),
  language: AppLanguage = 'id'
): string {
  const hour = date.getHours() + date.getMinutes() / 60;

  if (language === 'en') {
    if (hour >= 4 && hour < 11) return 'Good morning.';
    if (hour >= 11 && hour < 15) return 'Good afternoon.';
    if (hour >= 15 && hour < 18.5) return 'Good evening.';
    return 'Good night.';
  }

  if (hour >= 4 && hour < 11) return 'Selamat pagi.';
  if (hour >= 11 && hour < 15) return 'Selamat siang.';
  if (hour >= 15 && hour < 18.5) return 'Selamat sore.';
  return 'Selamat malam.';
}

export function getTimeGreeting(
  date: Date = new Date(),
  language: AppLanguage = 'id'
): string {
  return getPureTimeGreeting(date, language);
}
