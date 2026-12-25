import React from 'react';

import type { ThemePreference } from '../domain/types';
import type { WidgetName, WidgetSnapshot } from './model';
import { THEMES, TipView, TodayView, WeekView } from './views';

const VIEWS = { SleepToday: TodayView, SleepWeek: WeekView, SleepTip: TipView };

/** Віджет у світлому й темному вигляді; якщо тему в застосунку задано вручну — лише в ній. */
export function renderSleepWidget(
  name: WidgetName,
  snapshot: WidgetSnapshot,
  size: { width: number; height: number },
  theme: ThemePreference,
) {
  const View = VIEWS[name];
  const draw = (scheme: 'light' | 'dark') => <View snapshot={snapshot} colors={THEMES[scheme]} {...size} />;
  return theme === 'system' ? { light: draw('light'), dark: draw('dark') } : draw(theme);
}
