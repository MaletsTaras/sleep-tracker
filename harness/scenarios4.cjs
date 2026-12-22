// Нагадування: план, «гасіння» після збереження, дотик по сповіщенню, перемикач і дозвіл.
const { open, shot } = require('./lib.cjs');

const results = [];
const check = (name, ok, extra = '') => { results.push(ok); console.log(`${ok ? 'OK  ' : 'FAIL'} ${name}${extra ? ' — ' + extra : ''}`); };
const tab = (page, label) => page.locator(`[role=tab][aria-label="${label}"]`).last();
const state = (page) => page.evaluate(() => ({
  ids: [...window.__notif.scheduled.keys()].sort(),
  requests: window.__notif.requests,
  channels: window.__notif.channels.length,
}));
const iso = (page, shift) => page.evaluate((shift) => {
  const d = new Date(); d.setDate(d.getDate() + shift);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}, shift);
const text = (page) => page.evaluate(() => document.body.innerText);

(async () => {
  const main = await open({ query: 'seed=learn&n=12&perm=undetermined' });
  const { page } = main;
  const today = await iso(page, 0);
  const tomorrow = await iso(page, 1);
  let s = await state(page);
  check('дозвіл спитано рівно один раз, канал створено', s.requests === 1 && s.channels > 0, `requests=${s.requests}`);
  check('заплановано нагадування на кілька днів', s.ids.length > 10 && s.ids.some((id) => id.startsWith(`sleep-reminder:${tomorrow}:`)), `${s.ids.length} шт.`);

  await page.locator('[aria-label="Додати запис сну"]').click();
  await page.waitForTimeout(900);
  await page.getByText('Зберегти', { exact: true }).last().click();
  await page.waitForTimeout(900);
  s = await state(page);
  const own = s.ids.filter((id) => id.startsWith(`sleep-reminder:${today}:`));
  check('збережена ніч прибирає свої нагадування', own.length === 0, own.join(', '));
  check('завтрашні лишаються', s.ids.includes(`sleep-reminder:${tomorrow}:morning`));
  check('про записану ніч «пропущеної» теж нема', !s.ids.includes(`sleep-reminder:${today}:missed`));
  check('повторного запиту дозволу нема', s.requests === 1);

  const past = await iso(page, -3);
  await page.evaluate((id) => window.__notif.tap(id), `sleep-reminder:${past}:missed`);
  await page.waitForTimeout(1000);
  const day = String(Number(past.slice(8)));
  const t = await text(page);
  check('дотик по сповіщенню відкриває форму потрібної дати', t.includes('Запис сну') && new RegExp(`(^|[^0-9])${day} (січня|лютого|березня|квітня|травня|червня|липня|серпня|вересня|жовтня|листопада|грудня)`).test(t), past);
  await page.locator('[aria-label="Закрити"]').last().click();
  await page.waitForTimeout(900);

  await tab(page, 'Параметри').click();
  await page.waitForTimeout(900);
  check('Параметри: блок «Нагадування» і найближчий час', /Нагадувати записати ніч/.test(await text(page)) && /Найближче: (сьогодні|завтра)/.test(await text(page)));
  const toggle = page.locator('[aria-label="Нагадувати записати ніч"]').last();
  await toggle.scrollIntoViewIfNeeded();
  await shot(page, 'g-reminders');
  await page.getByText('Надіслати пробне сповіщення').click();
  await page.waitForTimeout(500);
  check('пробне сповіщення заплановано', (await state(page)).ids.includes('sleep-test'));
  await toggle.click();
  await page.waitForTimeout(700);
  s = await state(page);
  check('вимкнення скасовує всі нагадування', s.ids.every((id) => id === 'sleep-test'), s.ids.join(', '));
  await toggle.click();
  await page.waitForTimeout(700);
  check('увімкнення планує знову', (await state(page)).ids.length > 10);
  const logs = [...main.logs];
  await main.browser.close();

  const blocked = await open({ query: 'seed=demo&perm=blocked' });
  await tab(blocked.page, 'Параметри').click();
  await blocked.page.waitForTimeout(2000);
  check('без дозволу є рядок «Дозволити сповіщення»', /Дозволити сповіщення/.test(await text(blocked.page)));
  await blocked.page.getByText('Дозволити сповіщення').click();
  await blocked.page.waitForTimeout(400);
  check('він відкриває налаштування телефону', await blocked.page.evaluate(() => window.__openedSettings === true));
  await shot(blocked.page, 'g-reminders-blocked');
  logs.push(...blocked.logs);
  await blocked.browser.close();

  const real = logs.filter((l) => !/ERR_FILE_NOT_FOUND/.test(l));
  console.log('LOGS:', real.length ? real : 'нічого');
  console.log(`Підсумок: ${results.filter(Boolean).length}/${results.length}`);
})();
