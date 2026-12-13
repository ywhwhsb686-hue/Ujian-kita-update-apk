import { AppLanguage } from '../types/exam';

/**
 * Mengembalikan sapaan waktu otomatis dengan tanda baca yang rapi dan tanpa emoji.
 */
export function getTimeGreeting(
  date: Date = new Date(),
  language: AppLanguage = 'id'
): string {
  const hour = date.getHours() + date.getMinutes() / 60;

  if (language === 'en') {
    if (hour >= 4 && hour < 11) {
      return 'Good morning. Stay focused on your exam!';
    }
    if (hour >= 11 && hour < 15) {
      return 'Good afternoon. Stay calm and thorough.';
    }
    if (hour >= 15 && hour < 18.5) {
      return 'Good evening. Work carefully at your own pace.';
    }
    return 'Good night. Keep your concentration steady.';
  }

  if (hour >= 4 && hour < 11) {
    return 'Selamat pagi. Semangat ujiannya!';
  }
  if (hour >= 11 && hour < 15) {
    return 'Selamat siang. Tetap fokus dan teliti.';
  }
  if (hour >= 15 && hour < 18.5) {
    return 'Selamat sore. Kerjakan dengan tenang.';
  }
  return 'Selamat malam. Jaga konsentrasi saat ujian.';
}
