/** Мова телефона. Окремим файлом, щоб решта `i18n` лишалась чистою й тестувалась без Expo. */
import { getLocales, useLocales } from 'expo-localization';

export function deviceLanguageCode(): string | null {
  return getLocales()[0]?.languageCode ?? null;
}

/** Те саме, але оновлюється, якщо мову телефона змінили, поки застосунок відкритий. */
export function useDeviceLanguageCode(): string | null {
  return useLocales()[0]?.languageCode ?? null;
}
