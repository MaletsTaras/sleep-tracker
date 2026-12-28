/**
 * Тонка обгортка над expo-notifications. Коли й що показувати, вирішує чистий планувальник
 * `domain/reminders`; тут лише дозвіл, канал Android і перепланування.
 */

import * as Notifications from 'expo-notifications';

import { isReminderId, parseReminderId, type PlannedReminder } from '../domain/reminders';
import type { DateISO } from '../domain/types';
import { tr } from '../i18n';

const CHANNEL_ID = 'sleep-reminders';
const TEST_ID = 'sleep-test';

/** `granted` — можна показувати; `new` — ще не питали; `denied` — відмовлено, але спитати можна; `blocked` — тільки в налаштуваннях телефону. */
export type PermissionState = 'granted' | 'new' | 'denied' | 'blocked';

/** Викликається один раз при запуску: показувати сповіщення, навіть коли застосунок відкритий. */
export function configureNotifications(): void {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
}

/** На Android 13+ системний запит дозволу з'являється лише тоді, коли канал уже створено. */
async function ensureChannel(): Promise<void> {
  await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
    name: tr().notifications.channel,
    importance: Notifications.AndroidImportance.HIGH,
  });
}

function toState(permission: { granted: boolean; canAskAgain: boolean; status: string }): PermissionState {
  if (permission.granted) return 'granted';
  if (permission.status === 'undetermined') return 'new';
  return permission.canAskAgain ? 'denied' : 'blocked';
}

export async function permissionState(): Promise<PermissionState> {
  return toState(await Notifications.getPermissionsAsync());
}

export async function requestPermission(): Promise<PermissionState> {
  await ensureChannel();
  return toState(await Notifications.requestPermissionsAsync());
}

// Перепланування йде по черзі: два одночасні виклики інакше могли б скасувати й запланувати впереміш.
let queue: Promise<unknown> = Promise.resolve();

/**
 * Замінює все заплановане нашим новим планом і прибирає зі шторки нагадування про вже записані ночі.
 * Порожній план вимикає нагадування.
 */
export function applyPlan(plan: readonly PlannedReminder[], recorded: ReadonlySet<DateISO>): Promise<void> {
  const run = async () => {
    await ensureChannel();
    const scheduled = await Notifications.getAllScheduledNotificationsAsync();
    for (const item of scheduled) {
      if (isReminderId(item.identifier)) await Notifications.cancelScheduledNotificationAsync(item.identifier);
    }
    for (const item of plan) {
      await Notifications.scheduleNotificationAsync({
        identifier: item.id,
        content: { title: item.title, body: item.body },
        trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: item.at, channelId: CHANNEL_ID },
      });
    }
    const shown = await Notifications.getPresentedNotificationsAsync();
    for (const item of shown) {
      const parsed = parseReminderId(item.request.identifier);
      if (parsed && recorded.has(parsed.date)) await Notifications.dismissNotificationAsync(item.request.identifier);
    }
  };
  const next = queue.then(run, run);
  queue = next.catch(() => undefined);
  return next;
}

export async function sendTestNotification(): Promise<void> {
  await ensureChannel();
  await Notifications.scheduleNotificationAsync({
    identifier: TEST_ID,
    content: { title: tr().notifications.testTitle, body: tr().notifications.testBody },
    trigger: { type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL, seconds: 5, channelId: CHANNEL_ID },
  });
}

/**
 * Викликає `onOpen` з датою ночі, коли користувач торкнувся нагадування, — зокрема того, яким застосунок
 * було запущено. Повертає функцію відписки.
 */
export function onReminderTap(onOpen: (date: DateISO) => void): () => void {
  const handle = (response: Notifications.NotificationResponse) => {
    const parsed = parseReminderId(response.notification.request.identifier);
    if (!parsed) return;
    Notifications.clearLastNotificationResponse();
    onOpen(parsed.date);
  };
  const last = Notifications.getLastNotificationResponse();
  if (last) handle(last);
  const subscription = Notifications.addNotificationResponseReceivedListener(handle);
  return () => subscription.remove();
}
