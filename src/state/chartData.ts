/**
 * Перетворення статистики на дані для графіків (чисті функції).
 */

import { dayOf, monthOf } from '../domain/dates';
import {
  capitalize,
  formatDayLong,
  formatDayMedium,
  formatDuration,
  formatMonthYear,
  MONTHS_NOMINATIVE,
  plural,
  WEEKDAYS_FULL,
  weekdayLabels,
} from '../domain/format';
import type { PeriodKind, SeriesPoint } from '../domain/stats';
import type { WeekStart } from '../domain/types';
import type { BarDatum } from '../ui/charts/BarChart';
import { isMonthAxisLabel } from './selectors';

export function seriesToBars(series: readonly SeriesPoint[], kind: PeriodKind): BarDatum[] {
  return series.map((point) => {
    let label = point.label;
    if (kind === 'month') label = isMonthAxisLabel(point.date) ? String(dayOf(point.date)) : '';

    let a11y: string;
    if (kind === 'year') {
      const month = MONTHS_NOMINATIVE[monthOf(point.date) - 1];
      a11y = point.value === null ? `${month}: немає записів` : `${month}: у середньому ${formatDuration(point.value)}`;
    } else {
      a11y = point.value === null ? `${formatDayMedium(point.date)}: немає запису` : `${formatDayMedium(point.date)}: ${formatDuration(point.value)}`;
    }

    return { key: point.date, label, value: point.value, future: point.future, a11y };
  });
}

/** Підпис над графіком, коли вибрано стовпчик. */
export function readoutFor(point: SeriesPoint, kind: PeriodKind): { title: string; value: string } {
  if (kind === 'year') {
    return {
      title: formatMonthYear(point.date),
      value: point.value === null ? 'Немає записів' : `${formatDuration(point.value)} у середньому`,
    };
  }
  return {
    title: capitalize(formatDayLong(point.date)),
    value: point.value === null ? 'Немає запису' : formatDuration(point.value),
  };
}

/** Середнє за днями тижня у порядку, що починається з обраного першого дня. */
export function weekdayBars(averages: readonly (number | null)[], weekStartsOn: WeekStart): BarDatum[] {
  return weekdayLabels(weekStartsOn).map(({ mon0, label }) => {
    const value = averages[mon0] ?? null;
    return {
      key: `wd${mon0}`,
      label,
      value,
      a11y: value === null ? `${WEEKDAYS_FULL[mon0]}: немає даних` : `${WEEKDAYS_FULL[mon0]}: у середньому ${formatDuration(value)}`,
    };
  });
}

/** Підпис над графіком «За днями тижня», коли вибрано стовпчик. `index` — позиція в порядку графіка. */
export function weekdayReadout(
  averages: readonly (number | null)[],
  counts: readonly number[],
  weekStartsOn: WeekStart,
  index: number,
): { title: string; value: string } | null {
  const day = weekdayLabels(weekStartsOn)[index];
  if (!day) return null;
  const name = capitalize(WEEKDAYS_FULL[day.mon0]!);
  const average = averages[day.mon0] ?? null;
  const count = counts[day.mon0] ?? 0;
  if (average === null) return { title: name, value: 'Немає записів' };
  return {
    title: `${name} · ${count} ${plural(count, 'ніч', 'ночі', 'ночей')}`,
    value: `${formatDuration(average)} у середньому`,
  };
}
