/**
 * «Рік у крапках»: кожна ніч року — одна крапка, її колір залежить від тривалості сну.
 * Чисті функції: приймають записи й повертають сітку «тижні × дні тижня», нічого не знають про екран.
 */

import { addDays, dayOf, diffDays, endOfYear, monthOf, startOfWeek, weekdayIndex } from './dates';
import { toDayMap, type DayValue } from './stats';
import type { DateISO, WeekStart } from './types';

/** Кількість груп за тривалістю сну. */
export const HEAT_LEVELS = 5;

/** Нижні межі груп у хвилинах: менше 6 год, 6–7, 7–8, 8–9, 9 і більше. */
const HEAT_FROM_MINUTES = [0, 360, 420, 480, 540] as const;

/** Підписи груп (у годинах), у порядку від найкоротшого сну. */
export const HEAT_LABELS = ['<6', '6–7', '7–8', '8–9', '9+'] as const;

export type HeatLevel = 0 | 1 | 2 | 3 | 4;

/** До якої групи належить ніч такої тривалості. */
export function heatLevel(minutes: number): HeatLevel {
  let level: HeatLevel = 0;
  for (let i = 1; i < HEAT_LEVELS; i += 1) {
    if (minutes >= HEAT_FROM_MINUTES[i]) level = i as HeatLevel;
  }
  return level;
}

export interface HeatCell {
  date: DateISO;
  /** Номер тижня в сітці (0 — той, де 1 січня) і день тижня в ньому (0..6). */
  week: number;
  day: number;
  /** Хвилини сну або null, якщо запису немає (чи день ще не настав). */
  minutes: number | null;
  level: HeatLevel | null;
  /** День ще не настав. */
  future: boolean;
}

export interface HeatMonth {
  /** 1..12. */
  month: number;
  /** Тиждень, у якому стоїть перше число місяця. */
  week: number;
}

export interface Heatmap {
  year: number;
  /** Скільки тижнів у сітці: 53 або 54. */
  weeks: number;
  /** Яким днем тижня є 1 січня (скільки клітинок першого тижня порожні). */
  lead: number;
  /** Усі дні року підряд. */
  cells: HeatCell[];
  months: HeatMonth[];
  /** Скільки ночей року вже записано. */
  nights: number;
  /** Скільки записаних ночей у кожній групі (довжина `HEAT_LEVELS`). */
  levelCounts: number[];
}

/** Будує сітку року. Тиждень починається з `weekStartsOn`; дні після `today` позначені як майбутні. */
export function buildYearHeatmap(
  days: Iterable<DayValue>,
  year: number,
  today: DateISO,
  weekStartsOn: WeekStart = 1,
): Heatmap {
  const first: DateISO = `${String(year).padStart(4, '0')}-01-01`;
  const last = endOfYear(first);
  const gridStart = startOfWeek(first, weekStartsOn);
  const map = toDayMap(days);

  const total = diffDays(first, last) + 1;
  const cells: HeatCell[] = [];
  const levelCounts = new Array<number>(HEAT_LEVELS).fill(0);
  let nights = 0;

  for (let i = 0; i < total; i += 1) {
    const date = addDays(first, i);
    const offset = diffDays(gridStart, date);
    const future = date > today;
    const recorded = future ? undefined : map.get(date);
    const level = recorded === undefined ? null : heatLevel(recorded);
    if (level !== null) {
      levelCounts[level] += 1;
      nights += 1;
    }
    cells.push({
      date,
      week: Math.floor(offset / 7),
      day: weekdayIndex(date, weekStartsOn),
      minutes: recorded === undefined ? null : recorded,
      level,
      future,
    });
  }

  const months: HeatMonth[] = [];
  for (let month = 1; month <= 12; month += 1) {
    const firstDay = `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-01`;
    months.push({ month, week: Math.floor(diffDays(gridStart, firstDay) / 7) });
  }

  return {
    year,
    weeks: cells[cells.length - 1].week + 1,
    lead: diffDays(gridStart, first),
    cells,
    months,
    nights,
    levelCounts,
  };
}

/** Клітинка тижня `week` у день `day`; null, якщо там порожньо (до 1 січня чи після 31 грудня). */
export function cellAt(heatmap: Heatmap, week: number, day: number): HeatCell | null {
  if (!Number.isInteger(week) || !Number.isInteger(day) || day < 0 || day > 6 || week < 0) return null;
  return heatmap.cells[week * 7 + day - heatmap.lead] ?? null;
}
/** Усі дні місяця `month` (1..12) із сітки року. */
export function monthCells(heatmap: Heatmap, month: number): HeatCell[] {
  return heatmap.cells.filter((cell) => monthOf(cell.date) === month);
}

export interface PlacedCell {
  cell: HeatCell;
  /** Номер рядка на екрані. */
  line: number;
}

export interface HeatLayout {
  cells: PlacedCell[];
  /** Біля якого рядка підписати кожен місяць. */
  labels: { month: number; line: number }[];
  /** Для кожного рядка — скільки перерв між місяцями перед ним. */
  lineBlocks: number[];
}

/**
 * Розкладка сітки по рядках.
 *
 * Суцільно: рядок = тиждень; місяць підписано біля першого тижня, де його днів більшість (щонайменше 4 з 7).
 * По місяцях: кожен місяць починається з нового рядка, дні тижня лишаються у своїх стовпцях.
 * Усе рахується з календаря, тож працює для будь-якого року.
 */
export function layoutHeatmap(heatmap: Heatmap, byMonth: boolean): HeatLayout {
  const cells: PlacedCell[] = [];
  const labels: HeatLayout['labels'] = [];
  const lineBlocks: number[] = [];
  let line = 0;

  heatmap.cells.forEach((cell, index) => {
    const first = dayOf(cell.date) === 1;
    const month = monthOf(cell.date);
    if (!byMonth) line = cell.week;
    else if (index > 0 && (cell.day === 0 || first)) line += 1;
    cells.push({ cell, line });
    lineBlocks[line] = byMonth ? month - 1 : 0;
    if (first) {
      // Четвертий і пізніші дні тижня лишають новому місяцю меншість: підпис переходить на наступний рядок.
      const shift = !byMonth && month > 1 && cell.day > 3 ? 1 : 0;
      labels.push({ month, line: line + shift });
    }
  });

  return { cells, labels, lineBlocks };
}
