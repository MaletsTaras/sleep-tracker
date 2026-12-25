import assert from 'node:assert/strict';
import { test } from 'node:test';

import type { SleepRecord } from '../src/domain/types';
import { buildSnapshot } from '../src/widgets/model';

const record = (date: string, minutes: number, source: 'manual' | 'watch' = 'manual') =>
  ({ date, minutes, source }) as SleepRecord;
const base = { goalMinutes: 480, today: '2026-12-24', tips: [], now: 0, tzOffsetMinutes: 0 };

test('віджети: сім днів до сьогодні, ваш запис важливіший за годинник', () => {
  const snapshot = buildSnapshot({
    ...base,
    records: [record('2026-12-24', 400, 'watch'), record('2026-12-24', 420), record('2026-12-22', 480, 'watch'), record('2026-12-10', 100)],
  });
  assert.equal(snapshot.week.length, 7);
  assert.equal(snapshot.week[0].date, '2026-12-18');
  assert.equal(snapshot.week[6].label, 'Чт');
  assert.equal(snapshot.lastNight, 420);
  assert.equal(snapshot.week[4].minutes, 480);
  assert.equal(snapshot.average, 450);
});

test('віджети: без записів нема ні ночі, ні середнього', () => {
  const snapshot = buildSnapshot({ ...base, records: [] });
  assert.equal(snapshot.lastNight, null);
  assert.equal(snapshot.average, null);
  assert.equal(snapshot.tip, null);
});
