import assert from 'node:assert/strict';
import { test } from 'node:test';

import { addDays } from '../src/domain/dates';
import {
  LATENCY_PRIOR,
  LATENCY_READY_AT,
  backtestError,
  estimateLatency,
  latencyObservations,
  nightKind,
  predictLatency,
  type LatencyObservation,
} from '../src/domain/latency';
import { createRng } from '../src/domain/random';
import type { LatencySource, SleepTimes } from '../src/domain/sleepTimes';
import { DEMO_META_KEY, type SleepRecord } from '../src/domain/types';

const TODAY = '2026-11-18'; // середа

/** Ряд спостережень: по одному на добу, останнє — вчора. */
function series(values: readonly number[]): LatencyObservation[] {
  return values.map((latency, index) => ({ date: addDays(TODAY, -(values.length - index)), latency }));
}

const mean = (values: readonly number[]) => values.reduce((sum, v) => sum + v, 0) / values.length;

test('без даних: типове значення 15 хв і стан «порожньо»', () => {
  const estimate = estimateLatency([], TODAY);
  assert.equal(estimate.minutes, LATENCY_PRIOR);
  assert.equal(estimate.phase, 'empty');
  assert.equal(estimate.observations, 0);
  assert.equal(estimate.typicalError, null);
});

test('оцінка поступово переходить від типового значення до власного', () => {
  let previous = LATENCY_PRIOR;
  for (const n of [1, 3, 7, 14, 30]) {
    const estimate = estimateLatency(series(Array(n).fill(35)), TODAY).minutes;
    assert.ok(estimate >= previous && estimate <= 35, `n=${n}: ${estimate}`);
    if (n <= 7) assert.ok(estimate > previous, `n=${n} має наблизитись до 35: ${estimate}`);
    previous = estimate;
  }
  assert.ok(previous >= 34, `після 30 ночей оцінка поряд із 35: ${previous}`);
});

test('стан навчання: «вчиться» до 7 ночей, потім «готово»', () => {
  assert.equal(estimateLatency(series(Array(LATENCY_READY_AT - 1).fill(20)), TODAY).phase, 'learning');
  assert.equal(estimateLatency(series(Array(LATENCY_READY_AT).fill(20)), TODAY).phase, 'ready');
});

test('одна безсонна ніч не зсуває оцінку', () => {
  const calm = Array(10).fill(20);
  const base = estimateLatency(series(calm), TODAY).minutes;
  const withOutlier = estimateLatency(series([...calm.slice(0, 5), 150, ...calm.slice(5)]), TODAY).minutes;
  assert.ok(Math.abs(withOutlier - base) <= 3, `base=${base}, з викидом=${withOutlier}`);
});

test('свіжі ночі важать більше за давні', () => {
  const old = Array(20).fill(45);
  const recent = Array(10).fill(10);
  const estimate = estimateLatency(series([...old, ...recent]), TODAY).minutes;
  assert.ok(estimate < mean([...old, ...recent]) - 5, `оцінка ${estimate} має бути ближче до свіжих 10, ніж до середнього`);
});

test('після довгої перерви оцінка не повертається до типової, а лишається за даними людини', () => {
  const observations = series(Array(12).fill(40)).map((o) => ({ ...o, date: addDays(o.date, -200) }));
  const estimate = estimateLatency(observations, TODAY).minutes;
  assert.ok(estimate >= 34, `оцінка ${estimate}`);
});

test('вихідні й будні враховуються окремо, коли дані це підтверджують', () => {
  const observations: LatencyObservation[] = [];
  for (let i = 1; i <= 56; i += 1) {
    const date = addDays(TODAY, -i);
    observations.push({ date, latency: nightKind(date) === 'free' ? 45 : 10 });
  }
  const saturday = '2026-11-21';
  const tuesday = '2026-11-24';
  assert.equal(nightKind(saturday), 'free');
  assert.equal(nightKind(tuesday), 'work');
  const free = estimateLatency(observations, saturday).minutes;
  const work = estimateLatency(observations, tuesday).minutes;
  assert.ok(free > work + 15, `вихідна ніч ${free} має бути помітно довшою за будню ${work}`);
});

test('ніч, яку редагують, не впливає на власну оцінку', () => {
  const observations = series([20, 20, 20, 20, 20]);
  const target = observations[2].date;
  const withSelf = estimateLatency([...observations.slice(0, 2), { date: target, latency: 120 }, ...observations.slice(3)], target);
  assert.equal(withSelf.observations, 4);
  assert.equal(withSelf.minutes, estimateLatency([...observations.slice(0, 2), ...observations.slice(3)], target).minutes);
});

test('оцінка завжди в межах 0..180', () => {
  assert.ok(predictLatency(series(Array(10).fill(180)), TODAY) <= 180);
  assert.ok(predictLatency(series(Array(10).fill(0)), TODAY) >= 0);
});

test('чесна перевірка: програма вгадує краще за сталі 15 хв, коли людина стабільна', () => {
  const rng = createRng(42);
  const truth = 35;
  const values = Array.from({ length: 30 }, () => Math.round(truth + (rng() + rng() - 1) * 10));
  const observations = series(values);
  const error = backtestError(observations);
  assert.ok(error !== null);
  const baseline = mean(values.map((v) => Math.abs(v - LATENCY_PRIOR)));
  assert.ok((error as number) < baseline / 2, `похибка ${String(error)} має бути вдвічі меншою за базову ${baseline.toFixed(1)}`);
});

test('похибка не показується, поки даних замало', () => {
  assert.equal(backtestError(series([20, 25, 30, 20])), null);
  assert.notEqual(backtestError(series([20, 25, 30, 20, 25])), null);
});

function rec(date: string, times: SleepTimes | null, extra: Partial<SleepRecord> = {}): SleepRecord {
  return { date, minutes: 450, source: 'manual', meta: times ? { times } : null, createdAt: 1, updatedAt: 1, ...extra };
}

test('навчальні дані — лише ручні виміри користувача', () => {
  const night = (latencySource: LatencySource): SleepTimes => ({ bed: 1410, wake: 465, latency: 15, latencySource });
  const records = [
    rec('2026-11-01', night('manual')),
    rec('2026-11-02', night('auto')), // оцінка програми
    rec('2026-11-03', null), // лише тривалість
    rec('2026-11-04', night('manual'), { source: 'watch' }), // годинник
    rec('2026-11-05', night('manual'), { meta: { [DEMO_META_KEY]: true, times: night('manual') } }), // демо
    rec('2026-10-30', { ...night('manual'), latency: 25 }),
  ];
  assert.deepEqual(latencyObservations(records), [
    { date: '2026-10-30', latency: 25 },
    { date: '2026-11-01', latency: 15 },
  ]);
});
