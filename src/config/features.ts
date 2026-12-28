/**
 * Перемикачі майбутніх можливостей. Код для них уже в проєкті (див. src/integrations і src/tips),
 * а вмикаються вони тут — після того, як підключення буде реалізоване й перевірене.
 */
export const features: { watchSync: boolean; remoteTips: boolean } = {
  /** Дані з годинника через Health Connect. Потребує нативного модуля — див. docs/ROADMAP.md. */
  watchSync: false,
  /** Поради з інтернету (JSON-стрічка за посиланням нижче); користувач може вимкнути їх у параметрах. */
  remoteTips: true,
};

/**
 * Адреси JSON-стрічок з порадами за мовою. Формат описано в src/tips/remote.ts.
 * Порожній рядок — стрічки для мови ще немає (щоб увімкнути англійську, додайте feed/tips.en.json і його адресу).
 */
export const TIPS_FEED_URLS: { uk: string; en: string } = {
  uk: 'https://raw.githubusercontent.com/MaletsTaras/sleep-tracker/main/feed/tips.json',
  en: '',
};
