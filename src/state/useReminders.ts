import { useCallback, useEffect, useState } from 'react';
import { AppState } from 'react-native';

import { planReminders } from '../domain/reminders';
import type { DateISO } from '../domain/types';
import {
  applyPlan,
  onReminderTap,
  permissionState,
  requestPermission,
  type PermissionState,
} from '../integrations/notifications';
import { useApp } from './AppContext';

/** Лічильник повернень застосунку на екран: за ним перераховуємо план і перечитуємо дозвіл. */
function useForegroundTick(): number {
  const [tick, setTick] = useState(0);
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') setTick((value) => value + 1);
    });
    return () => subscription.remove();
  }, []);
  return tick;
}

/**
 * Тримає заплановані сповіщення у відповідності до записів: збережена ніч «гасить» свої нагадування.
 * Дозвіл просимо самі лише раз — доки система ще жодного разу не питала.
 */
export function useReminders(openEntry: (date: DateISO) => void): void {
  const { records, settings, today, language } = useApp();
  const tick = useForegroundTick();
  const enabled = settings.reminders;

  useEffect(() => {
    const recorded = new Set(records.filter((record) => record.source === 'manual').map((record) => record.date));
    (async () => {
      if (enabled && (await permissionState()) === 'new') await requestPermission();
      await applyPlan(enabled ? planReminders(records) : [], recorded);
    })().catch(() => undefined); // Нагадування — зручність: їхня помилка не повинна заважати вести записи.
  }, [records, enabled, today, tick, language]);

  useEffect(() => onReminderTap(openEntry), [openEntry]);
}

/** Стан дозволу для екрана параметрів; `request` показує системний запит. */
export function useNotificationPermission(): { permission: PermissionState | null; request: () => Promise<PermissionState> } {
  const tick = useForegroundTick();
  const [permission, setPermission] = useState<PermissionState | null>(null);

  useEffect(() => {
    let cancelled = false;
    // Невелика пауза: системний запит при першому запуску міг ще не отримати відповіді.
    const read = () =>
      permissionState()
        .then((state) => {
          if (!cancelled) setPermission(state);
        })
        .catch(() => undefined);
    read();
    const timer = setTimeout(read, 1500);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [tick]);

  const request = useCallback(async () => {
    const state = await requestPermission();
    setPermission(state);
    return state;
  }, []);

  return { permission, request };
}
