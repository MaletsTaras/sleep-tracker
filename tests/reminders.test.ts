import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  EVENING_AT_MIN,
  FOLLOWUP_AFTER_MIN,
  MORNING_DELAY_MIN,
  REMINDER_HORIZON_DAYS,
  atLocal,
  habitualWake,
  parseReminderId,
  planReminders,
  reminderCopy,
  reminderId,
  type PlannedReminder,
} from '../src/domain/reminders';
import { addDays } from '../src/domain/dates';
import { withTimes } from '../src/domain/sleepTimes';
import { DEMO_META_KEY, type SleepRecord } from '../src/domain/types';

const TODAY = '2026-11-18'; // середа
const at = (date: string, h: number, m = 0) => new Date(atLocal(date, h * 60 + m));

function rec(date: string, wake: number | null, extra: Partial<SleepRecord> = {}): SleepRecord {
  const meta = wake === null ? null : withTimes(null, { bed: 23 * 60, wake, latency: 15, latencySource: 'manual' });
  const created = new Date(atLocal(date, wake ?? 8 * 60)).getTime();
  return { date, minutes: 450, source: 'manual', meta, createdAt: created, updatedAt: created, ...extra };
}

const kinds = (plan: PlannedReminder[]) => plan.map((p) => `${p.forDate}:${p.kind}`);
const find = (plan: PlannedReminder[], date: string, kind: string) => plan.find((p) => p.forDate === date && p.kind === kind);

test('звичний час пробудження: без даних 8:00, далі — середнє з останніх записів', () => {
  assert.equal(habitualWake([], TODAY), 8 * 60);
  const records = [1, 2, 3, 4, 5].map((i) => rec(addDays(TODAY, -i), 7 * 60 + 30));
  assert.equal(habitualWake(records, TODAY), 7 * 60 + 30);
});

test('звичний час тримається в межах 6:30–11:00', () => {
  assert.equal(habitualWake([1, 2, 3].map((i) => rec(addDays(TODAY, -i), 4 * 60)), TODAY), 6 * 60 + 30);
  assert.equal(habitualWake([1, 2, 3].map((i) => rec(addDays(TODAY, -i), 13 * 60)), TODAY), 11 * 60);
});

test('будні й вихідні рахуються окремо, коли даних достатньо', () => {
  const records: SleepRecord[] = [];
  // 2026-11-07 і 14 — суботи; 11-08, 15 — неділі; решта — будні
  for (let i = 1; i <= 14; i += 1) {
    const date = addDays(TODAY, -i);
    const free = new Date(date).getDay() === 6 || new Date(date).getDay() === 0;
    records.push(rec(date, free ? 10 * 60 : 7 * 60));
  }
  assert.equal(habitualWake(records, '2026-11-21'), 10 * 60); // субота
  assert.equal(habitualWake(records, '2026-11-20'), 7 * 60); // п'ятниця
});

test('час із середнім через північ не ламається (кутове середнє)', () => {
  // Пробудження близько 0:00 не може траплятись у межах 6:30–11:00, але алгоритм не має падати.
  const records = [rec(addDays(TODAY, -1), 23 * 60 + 50), rec(addDays(TODAY, -2), 10)];
  const wake = habitualWake(records, TODAY);
  assert.ok(wake >= 6 * 60 + 30 && wake <= 11 * 60);
});

test('новачок: три нагадування на сьогодні й жодного про дні до встановлення', () => {
  const plan = planReminders([], { now: at(TODAY, 6) });
  const today = plan.filter((p) => p.forDate === TODAY && p.kind !== 'missed');
  assert.deepEqual(today.map((p) => p.kind), ['morning', 'followup', 'evening']);
  assert.ok(!plan.some((p) => p.kind === 'missed' && p.forDate === addDays(TODAY, -1)));
});

test('моменти: ранок = звичний час + 15 хв, повтор через 4 години, вечір о 20:30', () => {
  const records = [1, 2, 3].map((i) => rec(addDays(TODAY, -i), 7 * 60));
  const plan = planReminders(records, { now: at(TODAY, 5) });
  const morning = find(plan, TODAY, 'morning')!;
  assert.equal(morning.at, atLocal(TODAY, 7 * 60 + MORNING_DELAY_MIN));
  assert.equal(find(plan, TODAY, 'followup')!.at, morning.at + FOLLOWUP_AFTER_MIN * 60_000);
  assert.equal(find(plan, TODAY, 'evening')!.at, atLocal(TODAY, EVENING_AT_MIN));
});

test('друге нагадування має інший текст, ніж ранкове', () => {
  const plan = planReminders([], { now: at(TODAY, 5) });
  const m = find(plan, TODAY, 'morning')!;
  const f = find(plan, TODAY, 'followup')!;
  const e = find(plan, TODAY, 'evening')!;
  assert.notEqual(m.body, f.body);
  assert.notEqual(m.title, f.title);
  assert.notEqual(f.body, e.body);
});

test('минулі моменти не повертаються', () => {
  const plan = planReminders([], { now: at(TODAY, 13) });
  assert.deepEqual(plan.filter((p) => p.forDate === TODAY).map((p) => p.kind), ['evening', 'missed']);
  const late = planReminders([], { now: at(TODAY, 22) });
  // лишилось тільки завтрашнє «ви пропустили»
  assert.deepEqual(late.filter((p) => p.forDate === TODAY).map((p) => p.kind), ['missed']);
});

test('запис сьогоднішньої ночі прибирає всі її нагадування', () => {
  const plan = planReminders([rec(TODAY, 7 * 60)], { now: at(TODAY, 7) });
  assert.ok(!plan.some((p) => p.forDate === TODAY));
  // завтрашні плани лишаються
  assert.ok(find(plan, addDays(TODAY, 1), 'morning'));
});

test('наступного дня приходять два: про цю ніч і про вчорашню, якщо її не записано', () => {
  // користувач вів записи до позавчора; вчора (11-17) пропустив
  const records = [2, 3, 4].map((i) => rec(addDays(TODAY, -i), 7 * 60));
  const plan = planReminders(records, { now: at(TODAY, 6) });
  const morning = find(plan, TODAY, 'morning')!;
  const missed = find(plan, addDays(TODAY, -1), 'missed')!;
  assert.ok(missed, 'є нагадування про вчорашню ніч');
  assert.equal(missed.at, morning.at, 'приходить разом з ранковим');
  assert.equal(missed.forDate, addDays(TODAY, -1));
  assert.match(missed.body, /вівторок, 17 листопада/);
});

test('«пропущена» — лише раз: тільки разом із ранковим, не з повтором і не ввечері', () => {
  const records = [2, 3, 4].map((i) => rec(addDays(TODAY, -i), 7 * 60));
  const plan = planReminders(records, { now: at(TODAY, 6) });
  const missed = plan.filter((p) => p.kind === 'missed' && p.forDate === addDays(TODAY, -1));
  assert.equal(missed.length, 1);
});

test('вчорашня ніч записана — «пропущеної» нема', () => {
  const records = [1, 2, 3].map((i) => rec(addDays(TODAY, -i), 7 * 60));
  const plan = planReminders(records, { now: at(TODAY, 6) });
  assert.ok(!plan.some((p) => p.kind === 'missed' && p.forDate === addDays(TODAY, -1)));
});

test('сценарій користувача: цілий день без реакції, наступного ранку — два сповіщення', () => {
  const records = [3, 4, 5, 6].map((i) => rec(addDays(TODAY, -i), 7 * 60));
  // Перерахунок о 18:00, а за сьогодні нічого не записано.
  const plan = planReminders(records, { now: at(TODAY, 18) });
  const tomorrow = addDays(TODAY, 1);
  const rows = plan.filter((p) => p.at >= atLocal(tomorrow, 0) && p.at < atLocal(addDays(tomorrow, 1), 0));
  const morningAt = atLocal(tomorrow, 7 * 60 + MORNING_DELAY_MIN);
  const first = rows.filter((p) => p.at === morningAt).map((p) => p.kind).sort();
  assert.deepEqual(first, ['missed', 'morning']);
  // сьогоднішній вечір ще попереду
  assert.ok(find(plan, TODAY, 'evening'));
});

test('горизонт: тиждень, ідентифікатори унікальні й відсортовані за часом', () => {
  const plan = planReminders([], { now: at(TODAY, 5) });
  const ids = plan.map((p) => p.id);
  assert.equal(new Set(ids).size, ids.length);
  for (let i = 1; i < plan.length; i += 1) assert.ok(plan[i - 1]!.at <= plan[i]!.at);
  const last = Math.max(...plan.map((p) => p.at));
  assert.ok(last < atLocal(addDays(TODAY, REMINDER_HORIZON_DAYS), 0));
});

test('запис із годинника не гасить нагадування, демо-запис — гасить', () => {
  const watch = rec(TODAY, null, { source: 'watch' });
  assert.ok(find(planReminders([watch], { now: at(TODAY, 5) }), TODAY, 'morning'));
  const demo = rec(TODAY, null, { meta: { [DEMO_META_KEY]: true } });
  assert.ok(!find(planReminders([demo], { now: at(TODAY, 5) }), TODAY, 'morning'));
});

test('звичний час із записів без часів — за моментом створення, лише ранкових', () => {
  const morning = (i: number) => rec(addDays(TODAY, -i), null, { createdAt: atLocal(addDays(TODAY, -i), 9 * 60 + 20) });
  assert.equal(habitualWake([1, 2, 3].map(morning), TODAY), 9 * 60 + 20);
  const night = rec(addDays(TODAY, -1), null, { createdAt: atLocal(addDays(TODAY, -1), 23 * 60) });
  assert.equal(habitualWake([night], TODAY), 8 * 60, 'пізній вечір ігноруємо');
});

test('тексти: детерміновані, непорожні', () => {
  for (const kind of ['morning', 'followup', 'evening', 'missed'] as const) {
    for (let i = 0; i < 6; i += 1) {
      const date = addDays(TODAY, i);
      const a = reminderCopy(kind, date);
      assert.deepEqual(a, reminderCopy(kind, date));
      assert.ok(a.title.length > 3 && a.body.length > 10);
    }
  }
});

test('ідентифікатор розбирається назад', () => {
  assert.deepEqual(parseReminderId(reminderId('missed', TODAY)), { kind: 'missed', date: TODAY });
  assert.equal(parseReminderId('щось-інше'), null);
  assert.equal(parseReminderId('sleep-reminder:2026-13-40:morning'), null);
  assert.equal(parseReminderId('sleep-reminder:2026-11-18:nope'), null);
});
