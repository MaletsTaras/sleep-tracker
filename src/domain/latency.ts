/**
 * Самонавчальна оцінка засинання.
 *
 * Навчальні дані — лише ті ночі, де користувач сам назвав засинання (ручний режим). Оцінки програми не повертаються
 * у навчання, тож вона не «вчиться на собі». Моделі свідомо прості й пояснювані:
 *  1. свіжіші ночі важать більше (вага зменшується вдвічі кожні 14 днів відносно найближчої до потрібної дати);
 *  2. поодинокі безсонні ночі обмежуємо зверху (за медіаною та розкидом), щоб вони не зсували оцінку; обмеження діє
 *     окремо для будніх і вихідних ночей, а нижню межу не чіпає — коротші засинання це нова звичка, а не викид;
 *  3. поки даних мало, оцінка тяжіє до типового значення 15 хв і поступово переходить до власних даних людини;
 *  4. будні й вихідні ночі рахуємо окремо, але обережно: різниця враховується рівно настільки, наскільки її підтверджують дані.
 * Точність перевіряємо чесно: кожну ніч прогнозуємо лише за попередніми й порівнюємо з тим, що людина ввела насправді.
 */

import { diffDays, weekdayMon0 } from './dates';
import { LATENCY_MAX, isMeasuredLatency, recordTimes } from './sleepTimes';
import type { DateISO, SleepRecord } from './types';

/** Типове засинання дорослого, з якого програма починає, поки не знає людину. */
export const LATENCY_PRIOR = 15;
/** Скільки ручних ночей потрібно, щоб вважати, що програма навчилась. */
export const LATENCY_READY_AT = 7;

const HALF_LIFE_DAYS = 14;
const PRIOR_WEIGHT = 1;
const CONTEXT_WEIGHT = 3;
const MAX_OBSERVATIONS = 60;
const MIN_FOR_OUTLIERS = 4;
/** Запас над медіаною, у межах якого довге засинання ще не вважається викидом, хв. */
const MIN_UPPER_SLACK = 15;
const OUTLIER_SPREADS = 3;
const MIN_HISTORY = 2;
const MIN_BACKTESTS = 3;
const MAX_BACKTESTS = 20;

export interface LatencyObservation {
  date: DateISO;
  /** Скільки хвилин людина засинала, за її власними словами. */
  latency: number;
}

/** Ніч після робочого дня (ранок пн–пт) чи вихідна (ранок сб–нд): засинання в них часто різне. */
export type NightKind = 'work' | 'free';

export function nightKind(date: DateISO): NightKind {
  return weekdayMon0(date) >= 5 ? 'free' : 'work';
}

/** Ручні вимірювання засинання з усіх записів, від найстарішого до найновішого. */
export function latencyObservations(records: readonly SleepRecord[]): LatencyObservation[] {
  const out: LatencyObservation[] = [];
  for (const record of records) {
    if (!isMeasuredLatency(record)) continue;
    const times = recordTimes(record);
    if (times) out.push({ date: record.date, latency: times.latency });
  }
  return out.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
}

function median(values: readonly number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 1 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

function weightedMedian(items: readonly { x: number; w: number }[]): number {
  const sorted = [...items].sort((a, b) => a.x - b.x);
  const half = sorted.reduce((sum, item) => sum + item.w, 0) / 2;
  let acc = 0;
  for (const item of sorted) {
    acc += item.w;
    if (acc >= half) return item.x;
  }
  return sorted[sorted.length - 1].x;
}

function clamp(value: number, low: number, high: number): number {
  return Math.min(high, Math.max(low, value));
}

/**
 * Значення спостережень, у яких надто довгі засинання (поодинокі безсонні ночі) притиснуто до межі: зваженої медіани плюс
 * запас. Короткі значення не чіпаємо: безсонна ніч буває лише довшою, а коротшою — це нова звичка, а не викид.
 */
function capped(items: readonly { x: number; w: number }[]): number[] {
  if (items.length < MIN_FOR_OUTLIERS) return items.map((item) => item.x);
  const center = weightedMedian(items);
  const spread = 1.4826 * median(items.map((item) => Math.abs(item.x - center)));
  const cap = center + Math.max(MIN_UPPER_SLACK, OUTLIER_SPREADS * spread);
  return items.map((item) => Math.min(item.x, cap));
}

/** Прогноз засинання на `date` за спостереженнями (вони не мусять бути відсортовані). */
export function predictLatency(observations: readonly LatencyObservation[], date: DateISO): number {
  if (observations.length === 0) return LATENCY_PRIOR;

  const nearest = observations
    .map((o) => ({ o, gap: Math.abs(diffDays(date, o.date)) }))
    .sort((a, b) => a.gap - b.gap)
    .slice(0, MAX_OBSERVATIONS);
  const closest = nearest[0].gap;
  const items = nearest.map(({ o, gap }) => ({
    x: o.latency,
    w: Math.pow(0.5, (gap - closest) / HALF_LIFE_DAYS),
    kind: nightKind(o.date),
  }));

  const all = capped(items);
  let weightSum = 0;
  let valueSum = 0;
  items.forEach((item, index) => {
    weightSum += item.w;
    valueSum += item.w * all[index];
  });
  const overall = (PRIOR_WEIGHT * LATENCY_PRIOR + valueSum) / (PRIOR_WEIGHT + weightSum);

  // Ночі того ж виду (будні чи вихідні) мають власне відсікання викидів, а якщо їх замало, беруть загальне.
  const kind = nightKind(date);
  const sameIndex = items.flatMap((item, index) => (item.kind === kind ? [index] : []));
  let estimate = overall;
  if (sameIndex.length > 0) {
    const same = sameIndex.map((index) => items[index]);
    const sameValues = same.length >= MIN_FOR_OUTLIERS ? capped(same) : sameIndex.map((index) => all[index]);
    let sameWeight = 0;
    let sameSum = 0;
    same.forEach((item, index) => {
      sameWeight += item.w;
      sameSum += item.w * sameValues[index];
    });
    estimate = (CONTEXT_WEIGHT * overall + sameSum) / (CONTEXT_WEIGHT + sameWeight);
  }
  return clamp(Math.round(estimate), 0, LATENCY_MAX);
}

export type LatencyPhase = 'empty' | 'learning' | 'ready';

export interface LatencyEstimate {
  /** Оцінка засинання, хвилини. */
  minutes: number;
  /** Скільки ручних ночей використано. */
  observations: number;
  phase: LatencyPhase;
  /** Середня похибка прогнозів «на крок уперед» (хв) або null, поки даних замало для чесної перевірки. */
  typicalError: number | null;
  kind: NightKind;
}

/** Середня похибка, з якою програма вгадувала б кожну ніч, знаючи лише попередні. */
export function backtestError(observations: readonly LatencyObservation[]): number | null {
  const sorted = [...observations].sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
  const errors: number[] = [];
  for (let i = MIN_HISTORY; i < sorted.length; i += 1) {
    errors.push(Math.abs(predictLatency(sorted.slice(0, i), sorted[i].date) - sorted[i].latency));
  }
  if (errors.length < MIN_BACKTESTS) return null;
  const recent = errors.slice(-MAX_BACKTESTS);
  return Math.round((recent.reduce((sum, e) => sum + e, 0) / recent.length) * 10) / 10;
}

/**
 * Оцінка засинання для ночі `date`. Сама ніч у навчанні не бере участі: редагуючи запис, ми не підганяємо оцінку під нього.
 */
export function estimateLatency(observations: readonly LatencyObservation[], date: DateISO): LatencyEstimate {
  const used = observations.filter((o) => o.date !== date);
  return {
    minutes: predictLatency(used, date),
    observations: used.length,
    phase: used.length === 0 ? 'empty' : used.length < LATENCY_READY_AT ? 'learning' : 'ready',
    typicalError: backtestError(used),
    kind: nightKind(date),
  };
}
