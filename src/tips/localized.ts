/** Вбудовані поради й адреса інтернет-стрічки для кожної мови інтерфейсу. */
import { TIPS_FEED_URLS } from '../config/features';
import type { Language } from '../i18n';
import { ENGLISH_TIP_TEXTS } from './englishTips';
import { LOCAL_TIPS } from './localTips';
import type { Tip } from './types';

const ENGLISH_TIPS: readonly Tip[] = LOCAL_TIPS.map((tip) => ({ ...tip, text: ENGLISH_TIP_TEXTS[tip.id] ?? tip.text }));

export function localTips(language: Language): readonly Tip[] {
  return language === 'uk' ? LOCAL_TIPS : ENGLISH_TIPS;
}

export interface TipsFeed {
  url: string;
  /** Ключ кешу в базі: у кожної мови свій, щоб тексти не змішувались. */
  cacheKey: string;
}

/** null — для цієї мови стрічки ще немає: показуються лише вбудовані тексти. */
export function tipsFeed(language: Language): TipsFeed | null {
  const url = TIPS_FEED_URLS[language];
  if (!url) return null;
  return { url, cacheKey: language === 'uk' ? 'tips.remote.cache.v1' : `tips.remote.cache.v1.${language}` };
}
