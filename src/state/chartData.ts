/**
 * Перетворення статистики на дані для графіків (чисті функції).
 */

import { tr } from '../i18n';
import { dayOf, monthOf } from '../domain/dates';
import {
  capitalize,
  formatDayLong,
  formatDayMedium,
  formatDuration,
  formatMonthYear,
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
    const texts = tr().stats;
    if (kind === 'year') {
      const month = tr().dates.months[monthOf(point.date) - 1];
      a11y = point.value === null ? texts.barNone(month) : texts.barAverage(month, formatDuration(point.value));
    } else {
      const day = formatDayMedium(point.date);
      a11y = point.value === null ? texts.barNoneDay(day) : `${day}: ${formatDuration(point.value)}`;
    }

    return { key: point.date, label, value: point.value, future: point.future, a11y };
  });
}

/** Підпис над графіком, коли вибрано стовпчик. */
export function readoutFor(point: SeriesPoint, kind: PeriodKind): { title: string; value: string } {
  if (kind === 'year') {
    return {
      title: formatMonthYear(point.date),
      value: point.value === null ? tr().common.noRecords : tr().stats.valueOnAverage(formatDuration(point.value)),
    };
  }
  return {
    title: capitalize(formatDayLong(point.date)),
    value: point.value === null ? tr().common.noRecord : formatDuration(point.value),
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
      a11y:
        value === null
          ? tr().stats.barNoData(tr().dates.weekdaysFull[mon0])
          : tr().stats.barAverage(tr().dates.weekdaysFull[mon0], formatDuration(value)),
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
  const name = capitalize(tr().dates.weekdaysFull[day.mon0]!);
  const average = averages[day.mon0] ?? null;
  const count = counts[day.mon0] ?? 0;
  if (average === null) return { title: name, value: tr().common.noRecords };
  return {
    title: `${name} · ${tr().units.nights(count)}`,
    value: tr().stats.valueOnAverage(formatDuration(average)),
  };
}
