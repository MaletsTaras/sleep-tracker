import { useCallback, useEffect, useMemo, useState } from 'react';

import { TIPS_FEED_URL } from '../config/features';
import { createRemoteTipsProvider } from '../tips/provider';
import { onRemoteTipsUpdated, type RemoteStatus } from '../tips/remote';
import type { KeyValueStore } from '../tips/types';
import { tr } from '../i18n';

/** Стан інтернет-порад для «Параметрів»: скільки завантажено й коли, плюс ручне оновлення. */
export function useRemoteTips(store: KeyValueStore) {
  const provider = useMemo(() => createRemoteTipsProvider({ url: TIPS_FEED_URL, store }), [store]);
  const [status, setStatus] = useState<RemoteStatus | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let cancelled = false;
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

  return { status, busy, refresh };
}
