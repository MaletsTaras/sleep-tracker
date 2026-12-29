import { useEffect, useRef } from 'react';
import { Linking, Platform } from 'react-native';
import { requestWidgetUpdate } from 'react-native-android-widget';

import { onRemoteTipsUpdated } from '../tips/remote';
import { snapshotFor } from '../widgets/data';
import { WIDGET_NAMES } from '../widgets/model';
import { renderSleepWidget } from '../widgets/render';
import { ADD_URI } from '../widgets/views';
import { useApp } from './AppContext';

/**
 * Тримає віджети свіжими, поки застосунок відкритий (нова ніч, інша ціль чи тема),
 * і відкриває форму запису, коли натиснуто «Записати» на віджеті.
 */
export function useWidgets(onAdd: () => void) {
  const { records, settings, today, tipsStore, language } = useApp();
  const add = useRef(onAdd);
  add.current = onAdd;

  useEffect(() => {
    if (Platform.OS !== 'android') return undefined;
    const update = async () => {
      const snapshot = await snapshotFor(records, settings, (key) => tipsStore.get(key));
      await Promise.all(
        WIDGET_NAMES.map((widgetName) =>
          requestWidgetUpdate({ widgetName, renderWidget: (info) => renderSleepWidget(widgetName, snapshot, info, settings.theme) }),
        ),
      );
    };
    const run = () => {
      // Віджет — другорядне: якщо Android відмовив, застосунок працює далі.
      update().catch(() => undefined);
    };
    run();
    return onRemoteTipsUpdated(run);
  }, [records, settings, today, tipsStore, language]);

  useEffect(() => {
    if (Platform.OS !== 'android') return undefined;
    const open = (url: string | null) => {
      if (url?.startsWith(ADD_URI)) add.current();
    };
    Linking.getInitialURL()
      .then(open)
      .catch(() => undefined);
    const subscription = Linking.addEventListener('url', (event) => open(event.url));
    return () => subscription.remove();
  }, []);
}
