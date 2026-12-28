import { useCallback, useEffect, useMemo, useState } from 'react';

import { createRemoteTipsProvider } from '../tips/provider';
import { onRemoteTipsUpdated, type RemoteStatus } from '../tips/remote';
import type { KeyValueStore } from '../tips/types';
import { tr, type Language } from '../i18n';
import { tipsFeed } from '../tips/localized';

/** Стан інтернет-порад для «Параметрів»: скільки завантажено й коли, плюс ручне оновлення. */
export function useRemoteTips(store: KeyValueStore, language: Language) {
  const feed = useMemo(() => tipsFeed(language), [language]);
  const provider = useMemo(() => (feed ? createRemoteTipsProvider({ ...feed, store }) : null), [feed, store]);
  const [status, setStatus] = useState<RemoteStatus | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setStatus(null);
    const read = () => {
      provider
        ?.status()
        .then((next) => {
          if (!cancelled) setStatus(next);
        })
        .catch(() => undefined);
    };
    read();
    const unsubscribe = onRemoteTipsUpdated(read);
    return () => {
      cancelled = true;
      unsubscribe();
    };
  }, [provider]);

  /** Завантажує стрічку зараз. Кидає помилку, якщо не вдалося. */
  const refresh = useCallback(async (): Promise<RemoteStatus> => {
    if (!provider) throw new Error(tr().errors.downloadUnavailable);
    setBusy(true);
    try {
      const next = await provider.refresh();
      setStatus(next);
      return next;
    } finally {
      setBusy(false);
    }
  }, [provider]);

  /** false — для цієї мови стрічки немає, і керувати нею нема чим. */
  return { available: feed !== null, status, busy, refresh };
}
