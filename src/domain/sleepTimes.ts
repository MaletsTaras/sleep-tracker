/**
 * Час відходу до сну, пробудження й засинання.
 *
 * Ці дані лежать у `meta.times` запису про сон, тож схема бази не змінюється, а старі записи (лише з тривалістю) працюють як і раніше.
 * Тривалість сну `minutes` лишається головним числом, яке читає вся статистика: вона розрахована один раз під час збереження
 * (час у ліжку мінус засинання) і потім не «пливе», навіть коли програма вчиться й міняє свою оцінку засинання.
 */

import { isDemoRecord, type SleepRecord } from './types';

export const TIMES_META_KEY = 'times';
export const DAY_MINUTES = 24 * 60;
/** Найдовше засинання, яке приймаємо (3 години). */
export const LATENCY_MAX = 180;
/** Крок швидкого вибору засинання. */
export const LATENCY_STEP = 5;

/** Хто назвав засинання: користувач чи програма за своєю оцінкою. */
export type LatencySource = 'manual' | 'auto';

export interface SleepTimes {
  /** Коли ліг: хвилини від півночі, 0..1439. */
  bed: number;
  /** Коли прокинувся: хвилини від півночі, 0..1439. */
  wake: number;
  /** Скільки хвилин минуло від «ліг» до «заснув», 0..LATENCY_MAX. */
  latency: number;
  latencySource: LatencySource;
}

/** Хвилини доби в діапазоні 0..1439, навіть для від'ємних чи завеликих значень. */
export function wrapClock(minutes: number): number {
  const rounded = Math.round(minutes);
  return ((rounded % DAY_MINUTES) + DAY_MINUTES) % DAY_MINUTES;
}

/**
 * Скільки хвилин минуло від «ліг» до «прокинувся». Якщо час пробудження менший — це наступна доба (через північ).
 * Нуль означає однакові часи: такого запису бути не може.
 */
export function inBedMinutes(bed: number, wake: number): number {
  return wrapClock(wake - bed);
}

/** Коли людина заснула: час відходу до сну плюс засинання. */
export function fellAsleepAt(bed: number, latency: number): number {
  return wrapClock(bed + latency);
}

export type TimesProblem = 'same' | 'latency';

/** Чому часи не можуть стати записом (або null, якщо все гаразд). */
export function timesProblem(bed: number, wake: number, latency: number): TimesProblem | null {
  const inBed = inBedMinutes(bed, wake);
  if (inBed === 0) return 'same';
  if (latency >= inBed) return 'latency';
  return null;
}

/** Тривалість сну: час у ліжку без засинання. */
export function sleepMinutes(times: Pick<SleepTimes, 'bed' | 'wake' | 'latency'>): number {
  return Math.max(0, inBedMinutes(times.bed, times.wake) - times.latency);
}

function isClock(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0 && value < DAY_MINUTES;
}

function isLatency(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0 && value <= LATENCY_MAX;
}

/** Перевіряє довільне значення з бази чи копії й повертає допустимі часи або null. */
export function parseTimes(value: unknown): SleepTimes | null {
  if (typeof value !== 'object' || value === null) return null;
  const raw = value as Record<string, unknown>;
  if (!isClock(raw.bed) || !isClock(raw.wake) || !isLatency(raw.latency)) return null;
  if (raw.latencySource !== 'manual' && raw.latencySource !== 'auto') return null;
  if (timesProblem(raw.bed, raw.wake, raw.latency) !== null) return null;
  return { bed: raw.bed, wake: raw.wake, latency: raw.latency, latencySource: raw.latencySource };
}

export function readTimes(meta: Record<string, unknown> | null | undefined): SleepTimes | null {
  return meta ? parseTimes(meta[TIMES_META_KEY]) : null;
}

export function recordTimes(record: Pick<SleepRecord, 'meta'>): SleepTimes | null {
  return readTimes(record.meta);
}

/** Повертає копію `meta` з новими часами (або без них, якщо `times` — null). Порожній результат — null. */
export function withTimes(meta: Record<string, unknown> | null | undefined, times: SleepTimes | null): Record<string, unknown> | null {
  const next: Record<string, unknown> = { ...(meta ?? {}) };
  if (times) {
    next[TIMES_META_KEY] = { bed: times.bed, wake: times.wake, latency: times.latency, latencySource: times.latencySource };
  } else {
    delete next[TIMES_META_KEY];
  }
  return Object.keys(next).length > 0 ? next : null;
}

export interface TimesSuggestion {
  bed: number;
  wake: number;
}

export const DEFAULT_BED = 23 * 60;
export const DEFAULT_WAKE = 7 * 60;

/** Що показати у формі за замовчуванням: часи останнього запису, де вони є, інакше 23:00 і 7:00. */
export function suggestTimes(records: readonly SleepRecord[]): TimesSuggestion {
  let latest: SleepRecord | null = null;
  let latestTimes: SleepTimes | null = null;
  for (const record of records) {
    if (record.source !== 'manual') continue;
    if (latest !== null && record.date <= latest.date) continue;
    const times = recordTimes(record);
    if (!times) continue;
    latest = record;
    latestTimes = times;
  }
  return latestTimes ? { bed: latestTimes.bed, wake: latestTimes.wake } : { bed: DEFAULT_BED, wake: DEFAULT_WAKE };
}

/** Чи це запис, який користувач ввів сам (а не демонстраційний і не з годинника) і де він назвав засинання. */
export function isMeasuredLatency(record: SleepRecord): boolean {
  if (record.source !== 'manual' || isDemoRecord(record)) return false;
  return recordTimes(record)?.latencySource === 'manual';
}

/** Чи збігаються два набори часів (відсутність часів збігається лише з відсутністю). */
export function sameTimes(a: SleepTimes | null, b: SleepTimes | null): boolean {
  if (a === null || b === null) return a === b;
  return a.bed === b.bed && a.wake === b.wake && a.latency === b.latency && a.latencySource === b.latencySource;
}
