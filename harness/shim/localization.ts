/** Імітація expo-localization: мова «телефона» стенду — `?lang=en` в адресі, за замовчуванням українська. */
const locales = () => [{ languageCode: (globalThis as any).__locale ?? 'uk' }];
export const getLocales = locales;
export const useLocales = locales;
