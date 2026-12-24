/** Що показують віджети: чисті функції над записами, без React і без Android. */
import { addDays, weekdayMon0 } from '../domain/dates';
import { WEEKDAYS_SHORT } from '../domain/format';
import type { DateISO, SleepRecord } from '../domain/types';
import { pickBySlot, slotIndex } from '../tips/rotation';
import type { Tip } from '../tips/types';

export const WIDGET_NAMES = ['SleepToday', 'SleepWeek', 'SleepTip'] as const;
export type WidgetName = (typeof WIDGET_NAMES)[number];

export interface WidgetDay {
  date: DateISO;
  label: string;
  minutes: number | null;
}

export interface WidgetSnapshot {
  goalMinutes: number;
  /** Ніч, записана на сьогодні; null — ще не записано. */
  lastNight: number | null;
  /** Сім останніх днів, найдавніший перший. */
  week: WidgetDay[];
  average: number | null;
  tip: Tip | null;
}

/** Ваш запис важливіший за дані годинника. */
function minutesOn(records: readonly SleepRecord[], date: DateISO): number | null {
  const manual = records.find((record) => record.date === date && record.source === 'manual');
  return (manual ?? records.find((record) => record.date === date))?.minutes ?? null;
}

export function buildSnapshot(input: {
  records: readonly SleepRecord[];
  goalMinutes: number;
  today: DateISO;
  tips: readonly Tip[];
  now: number;
  tzOffsetMinutes: number;
}): WidgetSnapshot {
  const week = Array.from({ length: 7 }, (_, index) => {
    const date = addDays(input.today, index - 6);
    const short = WEEKDAYS_SHORT[weekdayMon0(date)];
    return { date, label: short[0].toUpperCase() + short.slice(1), minutes: minutesOn(input.records, date) };
  });
  const logged = week.flatMap((day) => (day.minutes === null ? [] : [day.minutes]));
  return {
    goalMinutes: input.goalMinutes,
    lastNight: week[6].minutes,
    week,
    average: logged.length ? Math.round(logged.reduce((sum, value) => sum + value, 0) / logged.length) : null,
    tip: pickBySlot(input.tips, slotIndex(input.now, input.tzOffsetMinutes)),
  };
}
