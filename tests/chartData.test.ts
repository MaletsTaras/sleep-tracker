import assert from 'node:assert/strict';
import { test } from 'node:test';

import { weekdayReadout } from '../src/state/chartData';

const averages = [432, null, 390, null, null, null, 480];
const counts = [5, 0, 1, 0, 0, 0, 2];

test('підпис дня тижня: день, кількість ночей і середнє', () => {
  assert.deepEqual(weekdayReadout(averages, counts, 1, 0), { title: 'Понеділок · 5 ночей', value: '7 год 12 хв у середньому' });
  assert.deepEqual(weekdayReadout(averages, counts, 1, 2), { title: 'Середа · 1 ніч', value: '6 год 30 хв у середньому' });
  assert.deepEqual(weekdayReadout(averages, counts, 1, 1), { title: 'Вівторок', value: 'Немає записів' });
});

test('підпис враховує тиждень, що починається з неділі', () => {
  assert.equal(weekdayReadout(averages, counts, 0, 0)?.title, 'Неділя · 2 ночі');
  assert.equal(weekdayReadout(averages, counts, 0, 1)?.title, 'Понеділок · 5 ночей');
  assert.equal(weekdayReadout(averages, counts, 0, 7), null);
});
