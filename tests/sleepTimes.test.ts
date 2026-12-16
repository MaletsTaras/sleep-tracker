import assert from 'node:assert/strict';
import { test } from 'node:test';

import { createBackup, parseBackup } from '../src/domain/backup';
import { generateDemoRecords } from '../src/domain/demo';
import { formatTimeOfDay } from '../src/domain/format';
import { parseSettings, serializeSettings } from '../src/domain/settings';
import {
  DEFAULT_BED,
  DEFAULT_WAKE,
  fellAsleepAt,
  inBedMinutes,
  parseTimes,
  readTimes,
  sleepMinutes,
  suggestTimes,
  timesProblem,
  withTimes,
  wrapClock,
  type SleepTimes,
} from '../src/domain/sleepTimes';
import { circularMean, circularSpread, clockDelta, computeTimeStats } from '../src/domain/timeStats';
import { DEFAULT_SETTINGS, DEMO_META_KEY, type SleepRecord } from '../src/domain/types';

const hm = (h: number, m = 0) => h * 60 + m;

function rec(date: string, minutes: number, times?: SleepTimes, extra: Partial<SleepRecord> = {}): SleepRecord {
  return { date, minutes, source: 'manual', meta: times ? { times } : null, createdAt: 1, updatedAt: 1, ...extra };
}

const NIGHT: SleepTimes = { bed: hm(23, 30), wake: hm(7, 15), latency: 15, latencySource: 'manual' };

test('час у ліжку: через північ і в межах доби', () => {
  assert.equal(inBedMinutes(hm(23, 30), hm(7, 15)), 465);
  assert.equal(inBedMinutes(hm(1), hm(8)), 420);
  assert.equal(inBedMinutes(hm(23, 59), hm(0, 1)), 2);
  assert.equal(inBedMinutes(hm(7), hm(7)), 0);
});

test('тривалість сну = час у ліжку мінус засинання', () => {
  assert.equal(sleepMinutes(NIGHT), 450);
  assert.equal(sleepMinutes({ bed: hm(22), wake: hm(6), latency: 0 }), 480);
});

test('засинання о: перехід через північ', () => {
  assert.equal(fellAsleepAt(hm(23, 50), 25), hm(0, 15));
  assert.equal(fellAsleepAt(hm(22), 15), hm(22, 15));
});

test('wrapClock і формат часу доби', () => {
  assert.equal(wrapClock(-30), hm(23, 30));
  assert.equal(wrapClock(1440), 0);
  assert.equal(wrapClock(1500), 60);
  assert.equal(formatTimeOfDay(hm(7, 5)), '07:05');
  assert.equal(formatTimeOfDay(hm(23, 30)), '23:30');
  assert.equal(formatTimeOfDay(-10), '23:50');
});

test('проблеми: однакові часи й засинання довше, ніж час у ліжку', () => {
  assert.equal(timesProblem(hm(7), hm(7), 10), 'same');
  assert.equal(timesProblem(hm(23), hm(23, 10), 10), 'latency');
  assert.equal(timesProblem(hm(23), hm(23, 10), 9), null);
  assert.equal(timesProblem(hm(23, 30), hm(7, 15), 15), null);
});

test('parseTimes приймає лише коректні часи', () => {
  assert.deepEqual(parseTimes({ ...NIGHT }), NIGHT);
  assert.equal(parseTimes(null), null);
  assert.equal(parseTimes({ ...NIGHT, bed: 1440 }), null);
  assert.equal(parseTimes({ ...NIGHT, wake: 7.5 }), null);
  assert.equal(parseTimes({ ...NIGHT, latency: 181 }), null);
  assert.equal(parseTimes({ ...NIGHT, latency: -1 }), null);
  assert.equal(parseTimes({ ...NIGHT, latencySource: 'guess' }), null);
  assert.equal(parseTimes({ ...NIGHT, bed: hm(7), wake: hm(7) }), null);
  assert.equal(parseTimes({ ...NIGHT, bed: hm(23), wake: hm(23, 5), latency: 10 }), null);
});

test('withTimes: додає, замінює й прибирає, не чіпаючи чужі позначки', () => {
  const demo = { [DEMO_META_KEY]: true };
  const added = withTimes(demo, NIGHT);
  assert.equal(added?.[DEMO_META_KEY], true);
  assert.deepEqual(readTimes(added), NIGHT);
  assert.deepEqual(readTimes(withTimes(added, { ...NIGHT, latency: 20, latencySource: 'auto' })), { ...NIGHT, latency: 20, latencySource: 'auto' });
  assert.deepEqual(withTimes(added, null), demo);
  assert.equal(withTimes({ times: NIGHT }, null), null);
  assert.equal(withTimes(null, null), null);
  assert.deepEqual(demo, { [DEMO_META_KEY]: true }, 'вхідний об’єкт не змінюється');
});

test('suggestTimes: часи останнього запису з часами, інакше 23:00 і 7:00', () => {
  assert.deepEqual(suggestTimes([]), { bed: DEFAULT_BED, wake: DEFAULT_WAKE });
  const older: SleepTimes = { bed: hm(22), wake: hm(6), latency: 10, latencySource: 'manual' };
  const records = [rec('2026-10-01', 470, older), rec('2026-10-03', 450, NIGHT), rec('2026-10-04', 420), rec('2026-10-05', 400, older, { source: 'watch' })];
  assert.deepEqual(suggestTimes(records), { bed: NIGHT.bed, wake: NIGHT.wake });
});

test('налаштування: нові ключі читаються й пишуться, сміття замінюється значеннями за замовчуванням', () => {
  assert.equal(DEFAULT_SETTINGS.autoLatency, false);
  assert.equal(DEFAULT_SETTINGS.entryMode, 'times');
  const parsed = parseSettings({ autoLatency: 'true', entryMode: 'duration' });
  assert.equal(parsed.autoLatency, true);
  assert.equal(parsed.entryMode, 'duration');
  const junk = parseSettings({ autoLatency: 'maybe', entryMode: 'wheel' });
  assert.equal(junk.autoLatency, false);
  assert.equal(junk.entryMode, 'times');
  assert.deepEqual(serializeSettings({ autoLatency: true, entryMode: 'duration' }), { autoLatency: 'true', entryMode: 'duration' });
});

test('копія зберігає часи й повертає їх без втрат', () => {
  const records = [rec('2026-10-03', 450, NIGHT), rec('2026-10-02', 400)];
  const text = createBackup(records, { ...DEFAULT_SETTINGS, autoLatency: true, entryMode: 'duration' });
  const parsed = parseBackup(text);
  assert.equal(parsed.ok, true);
  if (!parsed.ok) return;
  assert.deepEqual(parsed.records, [
    { date: '2026-10-02', minutes: 400, source: 'manual' },
    { date: '2026-10-03', minutes: 450, source: 'manual', meta: { times: NIGHT } },
  ]);
  assert.equal(parsed.settings?.autoLatency, true);
  assert.equal(parsed.settings?.entryMode, 'duration');
});

test('копія: часи, що суперечать тривалості чи некоректні, відкидаються, а запис лишається', () => {
  const text = `{"app":"sleep-tracker","version":1,"records":[
    {"date":"2026-10-03","minutes":999,"source":"manual","times":${JSON.stringify(NIGHT)}},
    {"date":"2026-10-02","minutes":450,"source":"manual","times":{"bed":"x"}}
  ]}`;
  const parsed = parseBackup(text);
  assert.equal(parsed.ok, true);
  if (!parsed.ok) return;
  assert.equal(parsed.skipped, 0);
  assert.deepEqual(parsed.records.map((r) => r.meta), [undefined, undefined]);
});

test('кутове середнє: 23:50 і 00:10 дають північ, а не полудень', () => {
  const mean = circularMean([hm(23, 50), hm(0, 10)]);
  assert.ok(mean !== null && (mean === 0 || mean === 1439 || mean === 1), `mean=${String(mean)}`);
  assert.equal(circularMean([]), null);
  assert.equal(circularMean([hm(0), hm(12)]), null);
  assert.equal(clockDelta(hm(0, 10), hm(23, 50)), 20);
  assert.equal(clockDelta(hm(23, 50), hm(0, 10)), -20);
  assert.ok(Math.abs(circularSpread([hm(23, 50), hm(0, 10)], 0) - 10) < 1e-9);
});

test('статистика режиму: лише ручні записи з часами в межах періоду', () => {
  const a: SleepTimes = { bed: hm(23), wake: hm(7), latency: 10, latencySource: 'manual' }; // 470
  const b: SleepTimes = { bed: hm(0, 30), wake: hm(8, 30), latency: 30, latencySource: 'auto' }; // 450
  const records = [
    rec('2026-10-01', 470, a),
    rec('2026-10-02', 450, b),
    rec('2026-10-03', 400), // без часів
    rec('2026-10-04', 450, b, { source: 'watch' }), // годинник
    rec('2026-09-20', 470, a), // поза періодом
  ];
  const stats = computeTimeStats(records, { start: '2026-10-01', end: '2026-10-31' });
  assert.equal(stats.nights, 2);
  assert.equal(stats.autoNights, 1);
  assert.equal(stats.avgLatency, 20);
  assert.ok(stats.avgBed !== null && Math.abs(clockDelta(stats.avgBed, hm(23, 45))) <= 1, `avgBed=${String(stats.avgBed)}`);
  assert.ok(stats.avgWake !== null && Math.abs(clockDelta(stats.avgWake, hm(7, 45))) <= 1, `avgWake=${String(stats.avgWake)}`);
  assert.ok(stats.bedSpread !== null && Math.abs(stats.bedSpread - 45) < 1);
  assert.ok(stats.efficiency !== null && Math.abs(stats.efficiency - 920 / 960) < 1e-9);
  const empty = computeTimeStats([], { start: '2026-10-01', end: '2026-10-31' });
  assert.equal(empty.nights, 0);
  assert.equal(empty.avgBed, null);
  assert.equal(empty.efficiency, null);
});

test('демо: у свіжих ночей є коректні часи, що збігаються з тривалістю; давні — без часів', () => {
  const records = generateDemoRecords('2026-11-18', 200);
  const withTimesCount = records.filter((r) => readTimes(r.meta ?? null) !== null).length;
  assert.ok(withTimesCount > 100 && withTimesCount < records.length, `з часами ${withTimesCount} із ${records.length}`);
  for (const r of records) {
    const times = readTimes(r.meta ?? null);
    if (times) assert.equal(sleepMinutes(times), r.minutes, r.date);
  }
});
