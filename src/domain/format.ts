/**
 * Форматування: тривалість, множина, дати — мовою інтерфейсу (див. `i18n`).
 * Свідомо не користуємось Intl — його підтримка на Android залежить від збірки Hermes,
 * а цей код легко тестувати окремо.
 */

import { tr } from '../i18n';
import { addDays, dayOf, monthOf, todayISO, weekdayMon0, yearOf } from './dates';
import type { DateISO, WeekStart } from './types';

export function capitalize(text: string): string {
  return text.length === 0 ? text : text[0].toUpperCase() + text.slice(1);
}

export { plural } from '../i18n/plural';

export function formatDays(n: number): string {
  return tr().units.days(n);
}

export function formatNights(n: number): string {
  return tr().units.nights(n);
}

export function formatRecords(n: number): string {
  return tr().units.records(n);
}

/** Розбиває хвилини на години й хвилини (з округленням до цілої хвилини). */
export function splitHM(minutes: number): { h: number; m: number } {
  const total = Math.max(0, Math.round(minutes));
  return { h: Math.floor(total / 60), m: total % 60 };
}

/** «7 год 30 хв», «7 год», «45 хв». */
export function formatDuration(minutes: number): string {
  const { h, m } = splitHM(minutes);
  const { units } = tr();
  if (h === 0) return `${m} ${units.min}`;
  if (m === 0) return `${h} ${units.h}`;
  return `${h} ${units.h} ${m} ${units.min}`;
}

/** «7:30» — компактний запис для підписів і таблиць. */
export function formatClock(minutes: number): string {
  const { h, m } = splitHM(minutes);
  return `${h}:${String(m).padStart(2, '0')}`;
}

/** Час доби з нулем попереду: «07:05», «23:30». Приймає хвилини від півночі. */
export function formatTimeOfDay(minutes: number): string {
  const total = ((Math.round(minutes) % 1440) + 1440) % 1440;
  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
}

/** «+18 хв», «−1 год 5 хв», «0 хв». Мінус — справжній (U+2212). */
export function formatDelta(minutes: number): string {
  const rounded = Math.round(minutes);
  if (rounded === 0) return `0 ${tr().units.min}`;
  return `${rounded > 0 ? '+' : '−'}${formatDuration(Math.abs(rounded))}`;
}

/** «57%» зі співвідношення 0..1. */
export function formatPercent(ratio: number): string {
  return `${Math.round(ratio * 100)}%`;
}

const dayMonth = (date: DateISO) => tr().dates.dayMonth(dayOf(date), monthOf(date) - 1);

/** «субота, 3 жовтня». */
export function formatDayLong(date: DateISO): string {
  return `${tr().dates.weekdaysFull[weekdayMon0(date)]}, ${dayMonth(date)}`;
}

/** «3 жовт.». */
export function formatDayShort(date: DateISO): string {
  return tr().dates.dayMonthShort(dayOf(date), monthOf(date) - 1);
}

/** «сб, 3 жовт.». */
export function formatDayMedium(date: DateISO): string {
  return `${tr().dates.weekdaysShort[weekdayMon0(date)]}, ${formatDayShort(date)}`;
}

/** Момент часу поруч із сьогоднішнім днем: «сьогодні о 09:05», «вчора о 23:10», «3 березня о 07:00». */
export function formatMoment(at: number, today: DateISO): string {
  const moment = new Date(at);
  const date = todayISO(moment);
  const { dates } = tr();
  const day =
    date === today
      ? dates.today
      : date === addDays(today, 1)
        ? dates.tomorrow
        : date === addDays(today, -1)
          ? dates.yesterday
          : formatDayMedium(date);
  return dates.at(day, formatTimeOfDay(moment.getHours() * 60 + moment.getMinutes()));
}

/** «Жовтень 2026». */
export function formatMonthYear(date: DateISO): string {
  return `${formatMonthName(date)} ${yearOf(date)}`;
}

/** «Жовтень». */
export function formatMonthName(date: DateISO): string {
  return capitalize(tr().dates.months[monthOf(date) - 1]);
}

/** «Сьогодні» / «Вчора» / «сб, 3 жовт.». */
export function relativeDayLabel(date: DateISO, today: DateISO, diff: (a: DateISO, b: DateISO) => number): string {
  const delta = diff(date, today);
  const { dates } = tr();
  if (delta === 0) return capitalize(dates.today);
  if (delta === 1) return capitalize(dates.yesterday);
  if (delta === 2) return capitalize(dates.dayBefore);
  return formatDayMedium(date);
}

/** «Сьогодні, 3 жовтня» / «Вчора, 2 жовтня» / «Субота, 3 жовтня». */
export function relativeDayLong(date: DateISO, today: DateISO, diff: (a: DateISO, b: DateISO) => number): string {
  const delta = diff(date, today);
  if (delta >= 0 && delta <= 2) return `${relativeDayLabel(date, today, diff)}, ${dayMonth(date)}`;
  return capitalize(formatDayLong(date));
}

/** «28 вер. – 4 жовт.»; рік додається, якщо діапазон не в поточному році. */
export function formatRange(start: DateISO, end: DateISO, today: DateISO): string {
  const sameYearAsToday = yearOf(start) === yearOf(today) && yearOf(end) === yearOf(today);
  const base = `${formatDayShort(start)} – ${formatDayShort(end)}`;
  if (sameYearAsToday) return base;
  const { withYear } = tr().dates;
  return yearOf(start) === yearOf(end)
    ? withYear(base, yearOf(end))
    : `${withYear(formatDayShort(start), yearOf(start))} – ${withYear(formatDayShort(end), yearOf(end))}`;
}

/** Підписи днів тижня у порядку, що починається з обраного першого дня. */
export function weekdayLabels(weekStartsOn: WeekStart): { mon0: number; label: string }[] {
  const out: { mon0: number; label: string }[] = [];
  for (let i = 0; i < 7; i += 1) {
    const mon0 = (i + (weekStartsOn === 1 ? 0 : 6)) % 7;
    out.push({ mon0, label: tr().dates.weekdaysCap[mon0] });
  }
  return out;
}
