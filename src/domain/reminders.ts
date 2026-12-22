/**
 * Планувальник нагадувань про запис сну. Чиста функція: бере записи й «зараз», повертає список сповіщень,
 * які треба запланувати. Нічого не знає про Expo — це робить тонка обгортка в `integrations/notifications`.
 *
 * Правила (для кожного дня T, коли людина прокидається):
 *  1. вранці, трохи згодом після звичного часу пробудження, — «запишіть ніч»;
 *  2. якщо запису ще нема, через 4 години — друге нагадування, інший текст;
 *  3. якщо досі нема — ввечері (20:30) третє;
 *  4. наступного ранку, разом із ранковим нагадуванням, — ще одне про вчорашню ніч, якщо її так і не записали.
 *
 * Планується лише найближчі кілька днів: застосунок перераховує все при кожному запуску, збереженні й зміні налаштувань,
 * а скасувати вже заплановане можна тільки перерахунком — тому запис ночі «гасить» її нагадування.
 */

import { addDays, diffDays, formatISO, parseISO, todayISO } from './dates';
import { MONTHS_GENITIVE, WEEKDAYS_FULL } from './format';
import { nightKind } from './latency';
import { recordTimes } from './sleepTimes';
import { circularMean } from './timeStats';
import { isDemoRecord, type DateISO, type SleepRecord } from './types';

export type ReminderKind = 'morning' | 'followup' | 'evening' | 'missed';

export interface PlannedReminder {
  /** Стабільний ідентифікатор: `sleep-reminder:2026-12-17:morning`. */
  id: string;
  kind: ReminderKind;
  /** Ніч (дата пробудження), яку нагадування просить записати. */
  forDate: DateISO;
  /** Момент показу, мс від початку епохи (локальний час користувача). */
  at: number;
  title: string;
  body: string;
}

export const REMINDER_ID_PREFIX = 'sleep-reminder:';
/** Затримка після звичного пробудження: людині треба встати й узяти телефон. */
export const MORNING_DELAY_MIN = 15;
/** Через скільки після ранкового приходить друге нагадування. */
export const FOLLOWUP_AFTER_MIN = 4 * 60;
export const EVENING_AT_MIN = 20 * 60 + 30;
export const DEFAULT_WAKE_MIN = 8 * 60;
export const WAKE_EARLIEST_MIN = 6 * 60 + 30;
export const WAKE_LATEST_MIN = 11 * 60;
/** Скільки днів уперед планувати (сьогодні + далі). */
export const REMINDER_HORIZON_DAYS = 7;
/** Скільки останніх записів беремо, щоб визначити звичний час пробудження. */
const HABIT_WINDOW = 14;
/** Скільки записів «того ж типу» (будні/вихідні) потрібно, щоб рахувати їх окремо. */
const HABIT_MIN_SAME_KIND = 3;

export function reminderId(kind: ReminderKind, date: DateISO): string {
  return `${REMINDER_ID_PREFIX}${date}:${kind}`;
}

export function isReminderId(id: string): boolean {
  return id.startsWith(REMINDER_ID_PREFIX);
}

/** Розбирає ідентифікатор назад; null, якщо це не наше сповіщення. */
export function parseReminderId(id: string): { kind: ReminderKind; date: DateISO } | null {
  if (!isReminderId(id)) return null;
  const [date, kind] = id.slice(REMINDER_ID_PREFIX.length).split(':');
  if (!parseISO(date ?? '')) return null;
  if (kind !== 'morning' && kind !== 'followup' && kind !== 'evening' && kind !== 'missed') return null;
  return { kind, date };
}

function median(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid]! : (sorted[mid - 1]! + sorted[mid]!) / 2;
}

function clampWake(minutes: number): number {
  return Math.min(WAKE_LATEST_MIN, Math.max(WAKE_EARLIEST_MIN, Math.round(minutes)));
}

interface WakeSample {
  date: DateISO;
  minutes: number;
}

/** Хвилини від півночі за локальним часом момента `ms`. */
function minuteOfDay(ms: number): number {
  const d = new Date(ms);
  return d.getHours() * 60 + d.getMinutes();
}

/** Локальна дата моменту `ms`. */
function localDate(ms: number): DateISO {
  const d = new Date(ms);
  return formatISO(d.getFullYear(), d.getMonth() + 1, d.getDate());
}

/**
 * Зразки часу пробудження з останніх записів. Пріоритет — те, що людина вказала сама (`times.wake`).
 * Для записів без часів беремо момент створення запису, але тільки якщо його зроблено того ж дня вранці
 * (з 4:00 до 13:00): тоді він приблизно збігається зі звичним ранковим моментом, коли людина тягнеться до телефона.
 */
function wakeSamples(records: readonly SleepRecord[]): WakeSample[] {
  const samples: WakeSample[] = [];
  for (const record of records) {
    if (record.source !== 'manual' || isDemoRecord(record)) continue;
    const times = recordTimes(record);
    if (times) {
      samples.push({ date: record.date, minutes: times.wake });
    } else if (localDate(record.createdAt) === record.date) {
      const minutes = minuteOfDay(record.createdAt);
      if (minutes >= 4 * 60 && minutes <= 13 * 60) samples.push({ date: record.date, minutes });
    }
  }
  samples.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
  return samples.slice(-HABIT_WINDOW);
}

/**
 * Звичний час пробудження в день `date`, хв від півночі. Будні й вихідні рахуємо окремо, якщо даних про цей тип
 * достатньо. Без даних — 8:00. Результат тримаємо в межах 6:30–11:00, щоб нагадування не будило й не запізнювалось.
 */
export function habitualWake(records: readonly SleepRecord[], date: DateISO): number {
  const samples = wakeSamples(records);
  if (samples.length === 0) return DEFAULT_WAKE_MIN;
  const kind = nightKind(date);
  const same = samples.filter((s) => nightKind(s.date) === kind);
  const pool = same.length >= HABIT_MIN_SAME_KIND ? same : samples;
  const values = pool.map((s) => s.minutes);
  return clampWake(circularMean(values) ?? median(values));
}

/** Локальний момент `date` + `minutes` хвилин від півночі (може вийти за добу — Date сам перенесе). */
export function atLocal(date: DateISO, minutes: number): number {
  const ymd = parseISO(date)!;
  return new Date(ymd.y, ymd.m - 1, ymd.d, 0, minutes, 0, 0).getTime();
}

// ─────────────────────────────── Тексти ───────────────────────────────
// Без роду («ви лягли», «записано»), щоб підходило всім. Варіанти обираються за датою — без випадковості,
// тому тест і перерахунок завжди дають однаковий результат.

interface Copy {
  title: string;
  body: string;
}

const MORNING: Copy[] = [
  { title: 'Доброго ранку', body: 'Скільки ви спали цієї ночі? Запишіть, поки пам’ятаєте.' },
  { title: 'Нова ніч — новий запис', body: 'Пів хвилини: коли ви лягли й коли прокинулись.' },
  { title: 'Як вам спалось?', body: 'Занотуйте ніч, щоб статистика була точною.' },
];

const FOLLOWUP: Copy[] = [
  { title: 'Не забули про сон?', body: 'Нічного запису ще нема. Досить кількох дотиків.' },
  { title: 'Ніч досі без запису', body: 'Внесіть її зараз, поки деталі не стерлися з пам’яті.' },
  { title: 'Невеличке нагадування', body: 'Сон за цю ніч ще не записано. Додайте його — це швидко.' },
];

const EVENING: Copy[] = [
  { title: 'Ще не пізно записати ніч', body: 'Сьогоднішній запис досі порожній. Згадайте, коли ви лягли й прокинулись.' },
  { title: 'Останнє нагадування на сьогодні', body: 'Запишіть сон за минулу ніч — і вечір буде спокійнішим.' },
  { title: 'Закриємо день?', body: 'Додайте запис про сон, щоб тиждень у статистиці не мав прогалин.' },
];

function pick<T>(pool: readonly T[], date: DateISO): T {
  const n = ((diffDays(date, '2000-01-01') % pool.length) + pool.length) % pool.length;
  return pool[n]!;
}

function longDay(date: DateISO): string {
  const ymd = parseISO(date)!;
  const weekday = WEEKDAYS_FULL[(new Date(ymd.y, ymd.m - 1, ymd.d).getDay() + 6) % 7]!;
  return `${weekday}, ${ymd.d} ${MONTHS_GENITIVE[ymd.m - 1]!}`;
}

export function reminderCopy(kind: ReminderKind, date: DateISO): Copy {
  switch (kind) {
    case 'morning':
      return pick(MORNING, date);
    case 'followup':
      return pick(FOLLOWUP, date);
    case 'evening':
      return pick(EVENING, date);
    case 'missed':
      return {
        title: 'Вчорашня ніч без запису',
        body: `Ви не додали сон за ${longDay(date)}. Запишіть його зараз, поки ще можна пригадати.`,
      };
  }
}

// ─────────────────────────────── План ───────────────────────────────

export interface PlanOptions {
  now?: Date;
  horizonDays?: number;
}

/**
 * Усе, що треба показати від `now` і до кінця горизонту, за часом. Сповіщення, час яких минув, не повертаються.
 * Ніч вважається записаною, якщо є ручний запис на цю дату (демо теж).
 */
export function planReminders(records: readonly SleepRecord[], options: PlanOptions = {}): PlannedReminder[] {
  const now = options.now ?? new Date();
  const nowMs = now.getTime();
  const horizon = Math.max(1, options.horizonDays ?? REMINDER_HORIZON_DAYS);
  const today = todayISO(now);

  const recorded = new Set<DateISO>();
  // Першу «пропущену» ніч рахуємо не раніше за початок ведення записів: новачка не вичитуємо за дні до встановлення.
  let trackingSince: DateISO = today;
  for (const record of records) {
    if (record.source !== 'manual') continue;
    recorded.add(record.date);
    if (record.date < trackingSince) trackingSince = record.date;
  }

  const out: PlannedReminder[] = [];
  const add = (kind: ReminderKind, forDate: DateISO, at: number) => {
    if (at <= nowMs) return;
    const copy = reminderCopy(kind, forDate);
    out.push({ id: reminderId(kind, forDate), kind, forDate, at, title: copy.title, body: copy.body });
  };

  for (let i = 0; i < horizon; i += 1) {
    const day = addDays(today, i);
    const first = atLocal(day, habitualWake(records, day) + MORNING_DELAY_MIN);

    if (!recorded.has(day)) {
      add('morning', day, first);
      add('followup', day, first + FOLLOWUP_AFTER_MIN * 60_000);
      add('evening', day, atLocal(day, EVENING_AT_MIN));
    }
    // Попередня ніч так і лишилась без запису: нагадуємо про неї разом з ранковим нагадуванням цього дня.
    const previous = addDays(day, -1);
    if (previous >= trackingSince && !recorded.has(previous)) add('missed', previous, first);
  }

  out.sort((a, b) => a.at - b.at || a.id.localeCompare(b.id));
  return out;
}
