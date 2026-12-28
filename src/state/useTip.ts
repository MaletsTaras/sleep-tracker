import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AppState } from 'react-native';

import { features } from '../config/features';
import type { Language } from '../i18n';
import { localTips, tipsFeed } from '../tips/localized';
import { createRemoteTipsProvider, mergeTips } from '../tips/provider';
import { onRemoteTipsUpdated } from '../tips/remote';
import { nextSlotStart, pickBySlot, slotIndex } from '../tips/rotation';
import type { KeyValueStore, Tip } from '../tips/types';

export interface CurrentTip {
  tip: Tip | null;
  /** Коли поточна порада зміниться сама (мс від епохи). */
  nextAt: number;
  /** Показати наступну пораду просто зараз, не чекаючи кінця двогодинного слота. */
  another: () => void;
}

/**
 * Порада для головної: змінюється кожні 2 години за місцевим часом.
 * Вбудований набір доступний одразу; якщо ввімкнено інтернет-стрічку, її поради додаються до нього
 * (стрічка кешується на добу, тож працює й без мережі). Порада, що вже показана в поточному слоті, не «стрибає»,
 * коли стрічка дозавантажилась, — новий набір починає діяти з наступного слота.
 */
export function useCurrentTip(enabled: boolean, store: KeyValueStore, remoteEnabled: boolean, language: Language): CurrentTip {
  const [loaded, setRemote] = useState<{ language: Language; list: readonly Tip[] } | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const [skipped, setSkipped] = useState({ slot: -1, count: 0 });
  const pinned = useRef<{ slot: number; count: number; language: Language; tip: Tip } | null>(null);

  const useRemote = remoteEnabled && features.remoteTips;

  useEffect(() => {
    const feed = tipsFeed(language);
    if (!enabled || !useRemote || !feed) {
      setRemote(null);
      return undefined;
    }
    const provider = createRemoteTipsProvider({ ...feed, store });
    if (!provider) return undefined;
    let cancelled = false;
    const refresh = () => {
      provider
        .load()
        .then((list) => {
          if (!cancelled && list.length > 0) setRemote({ language, list });
        })
        .catch(() => undefined);
    };
    refresh();
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') refresh();
    });
    // «Оновити зараз» у параметрах: підхоплюємо свіжу стрічку одразу.
    const unsubscribe = onRemoteTipsUpdated(refresh);
    return () => {
      cancelled = true;
      subscription.remove();
      unsubscribe();
    };
  }, [enabled, useRemote, store, language]);

  useEffect(() => {
    if (!enabled) return undefined;
    let timer: ReturnType<typeof setTimeout> | undefined;

    const arm = () => {
      if (timer) clearTimeout(timer);
      const current = Date.now();
      setNow(current);
      const until = nextSlotStart(current, new Date(current).getTimezoneOffset()) - current;
      timer = setTimeout(arm, Math.max(1000, until + 500));
    };

    arm();
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') arm();
    });
    return () => {
      if (timer) clearTimeout(timer);
      subscription.remove();
    };
  }, [enabled]);

  const pool = useMemo<readonly Tip[]>(() => {
    const local = localTips(language);
    // Стрічку іншої мови (щойно перемкнули) не домішуємо.
    return loaded?.language === language ? mergeTips(local, loaded.list) : local;
  }, [loaded, language]);

  const offset = new Date(now).getTimezoneOffset();
  const slot = slotIndex(now, offset);
  const count = skipped.slot === slot ? skipped.count : 0;

  let tip: Tip | null;
  const pin = pinned.current;
  if (pin && pin.slot === slot && pin.count === count && pin.language === language) {
    tip = pin.tip;
  } else {
    tip = pickBySlot(pool, slot + count);
    pinned.current = tip ? { slot, count, language, tip } : null;
  }

  const another = useCallback(() => {
    setSkipped((previous) => ({ slot, count: (previous.slot === slot ? previous.count : 0) + 1 }));
  }, [slot]);

  return { tip: enabled ? tip : null, nextAt: nextSlotStart(now, offset), another };
}
