import { todayISO } from '../domain/dates';
import type { Settings, SleepRecord } from '../domain/types';
import { getLanguage } from '../i18n';
import { localTips, tipsFeed } from '../tips/localized';
import { mergeTips } from '../tips/provider';
import { parseTipsFeed } from '../tips/remote';
import { buildSnapshot, type WidgetSnapshot } from './model';

/** Кеш інтернет-порад поточної мови — без звернення в мережу. */
export async function cachedRemoteTips(read: (key: string) => Promise<string | null>) {
  const feed = tipsFeed(getLanguage());
  if (!feed) return [];
  try {
    const raw = await read(feed.cacheKey);
    return raw ? (parseTipsFeed({ version: 1, ...JSON.parse(raw) })?.tips ?? []) : [];
  } catch {
    return [];
  }
}

export async function snapshotFor(
  records: readonly SleepRecord[],
  settings: Settings,
  read: (key: string) => Promise<string | null>,
): Promise<WidgetSnapshot> {
  const now = Date.now();
  const remote = settings.remoteTips ? await cachedRemoteTips(read) : [];
  return buildSnapshot({
    records,
    goalMinutes: settings.goalMinutes,
    today: todayISO(new Date(now)),
    tips: mergeTips(localTips(getLanguage()), remote),
    now,
    tzOffsetMinutes: new Date(now).getTimezoneOffset(),
  });
}
