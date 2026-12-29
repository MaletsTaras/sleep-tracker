/** Android будить це у фоні (віджет додано, минув час оновлення, змінено розмір), коли застосунок закритий. */
import { registerWidgetTaskHandler, type WidgetTaskHandlerProps } from 'react-native-android-widget';

import { createSqliteRepository } from '../data/openDatabase';
import { parseSettings } from '../domain/settings';
import { snapshotFor } from './data';
import { WIDGET_NAMES, type WidgetName } from './model';
import { renderSleepWidget } from './render';
import { resolveLanguage, setLanguage } from '../i18n';
import { deviceLanguageCode } from '../i18n/device';

const isWidgetName = (name: string): name is WidgetName => (WIDGET_NAMES as readonly string[]).includes(name);

async function handle({ widgetInfo, widgetAction, renderWidget }: WidgetTaskHandlerProps) {
  const name = widgetInfo.widgetName;
  if (widgetAction === 'WIDGET_DELETED' || !isWidgetName(name)) return;
  const repo = createSqliteRepository();
  await repo.init();
  const settings = parseSettings(await repo.getAllSettings());
  setLanguage(resolveLanguage(settings.language, deviceLanguageCode()));
  const snapshot = await snapshotFor(await repo.listRecords(), settings, (key) => repo.getSetting(key));
  renderWidget(renderSleepWidget(name, snapshot, widgetInfo, settings.theme));
}

export function registerWidgets() {
  registerWidgetTaskHandler(handle);
}
