import assert from 'node:assert/strict';
import { test } from 'node:test';

import { diffDays, weekdayIndex } from '../src/domain/dates';
import { HEAT_LABELS, HEAT_LEVELS, buildYearHeatmap, cellAt, heatLevel, layoutHeatmap, monthCells } from '../src/domain/heatmap';

test('групи за тривалістю: межі 6, 7, 8 і 9 годин', () => {
  assert.equal(heatLevel(0), 0);
  assert.equal(heatLevel(359), 0);
  assert.equal(heatLevel(360), 1);
  assert.equal(heatLevel(419), 1);
  assert.equal(heatLevel(420), 2);
  assert.equal(heatLevel(479), 2);
  assert.equal(heatLevel(480), 3);
  assert.equal(heatLevel(539), 3);
  assert.equal(heatLevel(540), 4);
  assert.equal(heatLevel(1440), 4);
  assert.equal(HEAT_LABELS.length, HEAT_LEVELS);
});

test('2025 рік, тиждень з понеділка: 1 січня — середа, 53 тижні', () => {
  const heat = buildYearHeatmap([], 2025, '2025-12-31', 1);
  assert.equal(heat.cells.length, 365);
  assert.equal(heat.weeks, 53);
  assert.equal(heat.lead, 2);
  assert.deepEqual([heat.cells[0].week, heat.cells[0].day], [0, 2]);
  assert.deepEqual([heat.cells[364].week, heat.cells[364].day], [52, 2]);
});

test('тиждень з неділі зсуває дні: 1 січня 2025 стає днем 3', () => {
  const heat = buildYearHeatmap([], 2025, '2025-12-31', 0);
  assert.equal(heat.lead, 3);
  assert.deepEqual([heat.cells[0].week, heat.cells[0].day], [0, 3]);
  assert.equal(heat.weeks, 53);
});

test('високосний рік, що починається з неділі, потребує 54 тижні', () => {
  const heat = buildYearHeatmap([], 2012, '2012-12-31', 1);
  assert.equal(heat.cells.length, 366);
  assert.equal(heat.weeks, 54);
  assert.deepEqual([heat.cells[0].week, heat.cells[0].day], [0, 6]);
  // 31 грудня 2012 — понеділок: перший день останнього, 54-го, тижня.
  assert.deepEqual([heat.cells[365].week, heat.cells[365].day], [53, 0]);
});

test('кожен день стоїть у своєму тижні й дні без накладань', () => {
  for (const weekStartsOn of [0, 1] as const) {
    for (const year of [2023, 2024, 2025, 2026]) {
      const heat = buildYearHeatmap([], year, `${year}-12-31`, weekStartsOn);
      const seen = new Set<string>();
      for (const cell of heat.cells) {
        assert.equal(cell.day, weekdayIndex(cell.date, weekStartsOn));
        assert.ok(cell.day >= 0 && cell.day <= 6);
        assert.ok(cell.week >= 0 && cell.week < heat.weeks);
        const key = `${cell.week}:${cell.day}`;
        assert.ok(!seen.has(key), `накладання ${key}`);
        seen.add(key);
        assert.equal(cellAt(heat, cell.week, cell.day)?.date, cell.date);
      }
    }
  }
});

test('порожні клітинки до 1 січня й після 31 грудня повертають null', () => {
  const heat = buildYearHeatmap([], 2025, '2025-12-31', 1);
  assert.equal(cellAt(heat, 0, 0), null);
  assert.equal(cellAt(heat, 0, 1), null);
  assert.equal(cellAt(heat, 0, 2)?.date, '2025-01-01');
  assert.equal(cellAt(heat, 52, 2)?.date, '2025-12-31');
  assert.equal(cellAt(heat, 52, 3), null);
  assert.equal(cellAt(heat, 53, 0), null);
  assert.equal(cellAt(heat, -1, 0), null);
  assert.equal(cellAt(heat, 0, 7), null);
  assert.equal(cellAt(heat, 1.5, 0), null);
});

test('місяці: перша клітинка кожного місяця лежить у позначеному тижні', () => {
  const heat = buildYearHeatmap([], 2026, '2026-12-31', 1);
  assert.equal(heat.months.length, 12);
  assert.equal(heat.months[0].week, 0);
  for (let i = 0; i < 12; i += 1) {
    const day = `2026-${String(i + 1).padStart(2, '0')}-01`;
    const cell = heat.cells.find((item) => item.date === day);
    assert.ok(cell);
    assert.equal(heat.months[i].week, cell.week);
    if (i > 0) assert.ok(heat.months[i].week > heat.months[i - 1].week, 'тижні місяців зростають');
  }
});

test('підрахунок ночей і груп; майбутні дні й чужі роки не рахуються', () => {
  const today = '2026-10-05';
  const heat = buildYearHeatmap(
    [
      { date: '2026-01-01', minutes: 300 }, // <6
      { date: '2026-01-02', minutes: 360 }, // 6–7
      { date: '2026-01-03', minutes: 450 }, // 7–8
      { date: '2026-01-04', minutes: 480 }, // 8–9
      { date: '2026-01-05', minutes: 600 }, // 9+
      { date: '2026-10-05', minutes: 420 }, // сьогодні: 7–8
      { date: '2026-10-06', minutes: 500 }, // майбутнє — ігнорується
      { date: '2025-12-31', minutes: 480 }, // інший рік
    ],
    2026,
    today,
    1,
  );
  assert.equal(heat.nights, 6);
  assert.deepEqual(heat.levelCounts, [1, 1, 2, 1, 1]);
  assert.equal(heat.levelCounts.reduce((sum, n) => sum + n, 0), heat.nights);

  const future = heat.cells.find((cell) => cell.date === '2026-10-06');
  assert.equal(future?.future, true);
  assert.equal(future?.minutes, null);
  assert.equal(future?.level, null);

  const missing = heat.cells.find((cell) => cell.date === '2026-01-06');
  assert.equal(missing?.future, false);
  assert.equal(missing?.minutes, null);
  assert.equal(missing?.level, null);

  const logged = heat.cells.find((cell) => cell.date === '2026-01-04');
  assert.equal(logged?.minutes, 480);
  assert.equal(logged?.level, 3);
});

test('запис із 0 хвилин — це записана ніч у найкоротшій групі', () => {
  const heat = buildYearHeatmap([{ date: '2026-03-03', minutes: 0 }], 2026, '2026-12-31', 1);
  assert.equal(heat.nights, 1);
  assert.deepEqual(heat.levelCounts, [1, 0, 0, 0, 0]);
});

test('позиція за датою збігається з математикою тижнів', () => {
  const heat = buildYearHeatmap([], 2026, '2026-12-31', 1);
  const gridStart = '2025-12-29'; // понеділок тижня, у якому 1 січня 2026
  for (const cell of heat.cells) {
    assert.equal(cell.week * 7 + cell.day, diffDays(gridStart, cell.date));
  }
});

test('суцільно: місяць підписано біля першого тижня, де його більшість', () => {
  const labels = (year: number) => layoutHeatmap(buildYearHeatmap([], year, `${year}-12-31`, 1), false).labels;
  const line = (year: number, date: string) => {
    const heat = buildYearHeatmap([], year, `${year}-12-31`, 1);
    return heat.cells.find((cell) => cell.date === date)!.week;
  };
  // 1 березня 2026 — неділя: тиждень ще лютневий, «бер» іде з наступного рядка
  assert.equal(labels(2026)[2].line, line(2026, '2026-03-01') + 1);
  // 1 квітня 2026 — середа: у тижні два дні березня й п’ять квітня, тож «кві» в цьому ж рядку
  assert.equal(labels(2026)[3].line, line(2026, '2026-04-01'));
  assert.equal(labels(2027)[0].line, 0);
});

test('суцільно: правило більшості тримається для будь-якого року й початку тижня', () => {
  for (const weekStartsOn of [0, 1] as const) {
    for (let year = 2026; year <= 2060; year += 1) {
      const heat = buildYearHeatmap([], year, `${year}-12-31`, weekStartsOn);
      const { labels } = layoutHeatmap(heat, false);
      assert.equal(labels.length, 12);
      for (const { month, line } of labels.slice(1)) {
        const inLine = monthCells(heat, month).filter((cell) => cell.week === line).length;
        const before = monthCells(heat, month).filter((cell) => cell.week === line - 1).length;
        assert.ok(inLine >= 4 && before < 4, `${year}-${month}, тиждень з ${weekStartsOn}`);
      }
    }
  }
});

test('по місяцях: у рядку лише один місяць, дні тижня на своїх місцях', () => {
  for (const year of [2026, 2027, 2028]) {
    const heat = buildYearHeatmap([], year, `${year}-12-31`, 1);
    const { cells, labels, lineBlocks } = layoutHeatmap(heat, true);
    assert.equal(cells.length, heat.cells.length);
    const monthOfLine = new Map<number, string>();
    const seen = new Set<string>();
    for (const { cell, line } of cells) {
      const month = cell.date.slice(0, 7);
      assert.equal(monthOfLine.get(line) ?? month, month);
      monthOfLine.set(line, month);
      assert.ok(!seen.has(`${line}:${cell.day}`));
      seen.add(`${line}:${cell.day}`);
      assert.equal(lineBlocks[line], Number(month.slice(5)) - 1);
    }
    assert.equal(lineBlocks.length, monthOfLine.size);
    for (const { month, line } of labels) assert.equal(cells.find((item) => item.cell.date.endsWith(`-${String(month).padStart(2, '0')}-01`))!.line, line);
  }
});
