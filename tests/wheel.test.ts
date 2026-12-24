import assert from 'node:assert/strict';
import { test } from 'node:test';

import { cyclicDistance, homeIndex, nearestIndex, sideCycles, snapOffsets, wheelLength, wrapIndex } from '../src/domain/wheel';

test('значення йдуть по колу', () => {
  assert.equal(wrapIndex(24, 24), 0);
  assert.equal(wrapIndex(-1, 24), 23);
  assert.equal(wrapIndex(60, 60), 0);
  assert.equal(wrapIndex(-61, 60), 59);
});

test('середнє коло має запас з обох боків', () => {
  for (const count of [24, 60]) {
    const before = sideCycles(count) * count;
    assert.ok(before >= 72);
    assert.equal(wheelLength(count), before * 2 + count);
    assert.equal(wrapIndex(homeIndex(5, count), count), 5);
    assert.equal(homeIndex(0, count), before);
  }
});

test('до значення барабан їде найкоротшою дорогою', () => {
  const at23 = homeIndex(23, 24);
  assert.equal(nearestIndex(at23, 0, 24), at23 + 1);
  assert.equal(nearestIndex(homeIndex(0, 24), 23, 24), homeIndex(0, 24) - 1);
  assert.equal(nearestIndex(homeIndex(10, 60), 40, 60), homeIndex(40, 60));
  assert.equal(nearestIndex(homeIndex(58, 60), 2, 60), homeIndex(58, 60) + 4);
});

test('відстань рахується по колу', () => {
  assert.equal(cyclicDistance(23, 0, 24), 1);
  assert.equal(cyclicDistance(0, 23, 24), 1);
  assert.equal(cyclicDistance(58, 1, 60), 3);
  assert.equal(cyclicDistance(5, 5 + 24 * 3, 24), 0);
});

test('позиції прилипання не накопичують похибку від цілих пікселів', () => {
  for (const density of [1.5, 2, 2.625, 2.75, 2.8125, 3.5]) {
    for (const itemHeight of [38, 44]) {
      for (const count of [24, 60]) {
        snapOffsets(count, itemHeight).forEach((offset, row) => {
          // Android відкидає дробову частину позиції, а рядки лежать на округлених пікселях.
          const error = Math.abs(Math.trunc(offset * density) - Math.round(row * itemHeight * density));
          assert.ok(error <= 1, `щільність ${density}, рядок ${row}: ${error} px`);
        });
      }
    }
  }
});
