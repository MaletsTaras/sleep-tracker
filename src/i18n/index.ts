/**
 * Мова інтерфейсу. Тексти лежать у `uk.ts` і `en.ts`; тип словника задає український,
 * тож пропущений переклад — це помилка перевірки типів.
 *
 * Поточна мова — одна на весь застосунок: її ставить AppProvider (і віджет перед малюванням),
 * а чисті функції форматування читають її через `tr()`. За замовчуванням — українська.
 */
import { en } from './en';
import { uk, type Strings } from './uk';

export type Language = 'uk' | 'en';
/** Що обрано в параметрах: конкретна мова або «як у телефоні». */
export type LanguagePreference = 'system' | Language;

export type { Strings };

const DICTIONARIES: Record<Language, Strings> = { uk, en };

let current: Language = 'uk';

export function setLanguage(language: Language): void {
  current = language;
}

export function getLanguage(): Language {
  return current;
}

/** Словник поточної мови. Викликайте під час малювання, а не на рівні модуля. */
export function tr(): Strings {
  return DICTIONARIES[current];
}

/** «Як у телефоні»: український телефон — українська, будь-яка інша мова — англійська. */
export function resolveLanguage(preference: LanguagePreference, deviceLanguageCode: string | null | undefined): Language {
  if (preference !== 'system') return preference;
  return deviceLanguageCode === 'uk' ? 'uk' : 'en';
}
