import { todayISO } from '../domain/dates';
import type { Settings, SleepRecord } from '../domain/types';
import { LOCAL_TIPS } from '../tips/localTips';
import { mergeTips } from '../tips/provider';
import { parseTipsFeed } from '../tips/remote';
import { buildSnapshot, type WidgetSnapshot } from './model';

/** Кеш інтернет-порад (той самий ключ, що в RemoteTipsProvider) — без звернення в мережу. */
export async function cachedRemoteTips(read: (key: string) => Promise<string | null>) {
  try {
    const raw = await read('tips.remote.cache.v1');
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
    tips: mergeTips(LOCAL_TIPS, remote),
    now,
    tzOffsetMinutes: new Date(now).getTimezoneOffset(),
  });
}
