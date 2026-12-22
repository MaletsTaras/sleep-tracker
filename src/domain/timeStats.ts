/**
 * Статистика режиму: коли людина лягає, прокидається й скільки засинає.
 * Час доби — величина «по колу» (23:50 і 00:10 лежать поруч), тому середнє рахуємо як кутове, а не арифметичне.
 */

import { DAY_MINUTES, inBedMinutes, recordTimes, wrapClock } from './sleepTimes';
import type { DateISO, SleepRecord } from './types';

/** Відстань між двома часами доби зі знаком, у межах −720..720 хв. */
export function clockDelta(a: number, b: number): number {
  const diff = wrapClock(a - b);
  return diff > DAY_MINUTES / 2 ? diff - DAY_MINUTES : diff;
}

/** Середній час доби (хвилини від півночі) або null, якщо значень немає чи вони розподілені рівномірно по колу. */
export function circularMean(minutes: readonly number[]): number | null {
  if (minutes.length === 0) return null;
  let sin = 0;
  let cos = 0;
  for (const value of minutes) {
    const angle = (value / DAY_MINUTES) * 2 * Math.PI;
    sin += Math.sin(angle);
    cos += Math.cos(angle);
  }
  if (Math.hypot(sin, cos) < 1e-9 * minutes.length) return null;
  return wrapClock((Math.atan2(sin, cos) / (2 * Math.PI)) * DAY_MINUTES);
}

/** Середнє відхилення від середнього часу доби, хв. */
export function circularSpread(minutes: readonly number[], mean: number): number {
  if (minutes.length === 0) return 0;
  return minutes.reduce((sum, value) => sum + Math.abs(clockDelta(value, mean)), 0) / minutes.length;
}

export interface TimeStats {
  /** Ночей, у яких є часи. */
  nights: number;
  avgBed: number | null;
  avgWake: number | null;
  /** Наскільки «пливе» час відходу до сну: середнє відхилення, хв. */
  bedSpread: number | null;
  avgLatency: number | null;
  /** Скільки ночей із них засинання назвала програма, а не людина. */
  autoNights: number;
  /** Частка часу в ліжку, який людина справді спала (0..1). */
  efficiency: number | null;
}

export function computeTimeStats(records: readonly SleepRecord[], range: { start: DateISO; end: DateISO }): TimeStats {
  const beds: number[] = [];
  const wakes: number[] = [];
  let latencySum = 0;
  let autoNights = 0;
  let asleep = 0;
  let inBed = 0;
  for (const record of records) {
    if (record.source !== 'manual' || record.date < range.start || record.date > range.end) continue;
    const times = recordTimes(record);
    if (!times) continue;
    beds.push(times.bed);
    wakes.push(times.wake);
    latencySum += times.latency;
    if (times.latencySource === 'auto') autoNights += 1;
    inBed += inBedMinutes(times.bed, times.wake);
    asleep += record.minutes;
  }
  const nights = beds.length;
  const avgBed = circularMean(beds);
  return {
    nights,
    avgBed,
    avgWake: circularMean(wakes),
    bedSpread: avgBed !== null && nights >= 2 ? circularSpread(beds, avgBed) : null,
    avgLatency: nights > 0 ? latencySum / nights : null,
    autoNights,
    efficiency: inBed > 0 ? Math.min(1, asleep / inBed) : null,
  };
}
