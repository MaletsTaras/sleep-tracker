const { open, shot } = require('./lib.cjs');

const results = [];
const check = (name, ok, extra = '') => { results.push(ok); console.log(`${ok ? 'OK  ' : 'FAIL'} ${name}${extra ? ' — ' + extra : ''}`); };
const tab = async (page, label) => (await page.$(`[role=tablist]:last-of-type [role=tab][aria-label="${label}"]`)) || (await page.$(`[role=tab][aria-label="${label}"]`));
const parseMin = (text) => { const h = /(\d+)\s*год/.exec(text); const m = /(\d+)\s*хв/.exec(text); return (h ? +h[1] * 60 : 0) + (m ? +m[1] : 0); };

/** Ефективна прозорість градієнта в панелі засинання: 0 — нейтральна поверхня, 1 — «нічне небо». */
const gradient = (page) => page.evaluate(() => {
  const header = [...document.querySelectorAll('*')].reverse().find((e) => e.children.length === 0 && e.textContent === 'Засинання');
  if (!header) return null;
  let root = header; for (let i = 0; i < 6 && root.parentElement; i += 1) root = root.parentElement;
  let best = 0;
  for (const el of root.querySelectorAll('*')) {
    if (!getComputedStyle(el).backgroundImage.includes('gradient')) continue;
    let o = 1; for (let n = el; n && n !== document.body; n = n.parentElement) o *= Number(getComputedStyle(n).opacity);
    best = Math.max(best, o);
  }
  return best;
});
const text = (page) => page.evaluate(() => document.body.innerText);
/** Текст лише відкритого аркуша «Запис сну»: найменший предок, що містить і заголовок, і панель засинання. */
const sheetText = (page) => page.evaluate(() => {
  const leaf = [...document.querySelectorAll('*')].reverse().find((e) => e.children.length === 0 && e.textContent === 'Запис сну');
  let node = leaf;
  while (node && !/Засинання/.test(node.innerText || '')) node = node.parentElement;
  return node ? node.innerText : '';
});
const setWheel = (page, label, value, itemHeight = 44) => page.evaluate(({ label, value, itemHeight }) => {
  const root = document.querySelector(`[aria-label="${label}"]`);
  const scroller = root && [...root.querySelectorAll('*')].find((e) => e.scrollHeight > e.clientHeight + 4);
  if (!scroller) return false;
  scroller.scrollTop = value * itemHeight; scroller.dispatchEvent(new Event('scroll', { bubbles: true })); return true;
}, { label, value, itemHeight });

(async () => {
  const { browser, page, logs } = await open({ query: 'seed=learn&n=12' });
  await page.locator('[aria-label="Додати запис сну"]').click();
  await page.waitForTimeout(900);

  // --- форма за замовчуванням: «За часом», ручний режим, часи останнього запису
  let t = await sheetText(page);
  check('форма відкривається в режимі «За часом»', /Ліг спати/.test(t) && /Прокинувся/.test(t));
  check('часи за замовчуванням — з останнього запису (23:00 і 07:15)', /23:00/.test(t) && /07:15/.test(t));
  check('ручний режим: градієнт панелі прихований', (await gradient(page)) < 0.05, String(await gradient(page)));
  check('панель показує, що програма вже навчилась на 12 ночах', /Навчена на 12 ночах/.test(t), (t.match(/Навчена[^\n]*/) || ['—'])[0]);
  await shot(page, 'e1-times-manual');

  // --- перемикаємо на «Авто»: фон видимо змінюється
  await page.locator('[role=tab]', { hasText: 'Авто' }).last().click();
  await page.waitForTimeout(900);
  t = await sheetText(page);
  check('«Авто»: градієнт панелі проявився', (await gradient(page)) > 0.95, String(await gradient(page)));
  check('«Авто»: з’явився напис «Оцінка програми»', /Оцінка програми/.test(t));
  const est = parseMin((t.match(/≈\s*([^\n]*)/) || [])[1] || '');
  const sleepShown = parseMin((t.match(/Сон\s*\n\s*([^\n]*)/) || [])[1] || '');
  check('«Авто»: сон = час у ліжку (8 год 15 хв) мінус оцінка', est > 0 && sleepShown === 495 - est, `оцінка ${est} хв, сон ${sleepShown} хв`);
  await shot(page, 'e2-times-auto');

  // --- назад на «Вручну»: ступінчасте значення змінює сон
  await page.locator('[role=tab]', { hasText: 'Вручну' }).last().click();
  await page.waitForTimeout(900);
  check('«Вручну»: градієнт знову прихований', (await gradient(page)) < 0.05, String(await gradient(page)));
  const before = await sheetText(page);
  const sleep0 = parseMin((before.match(/Сон\s*\n\s*([^\n]*)/) || [])[1] || '');
  await page.locator('[aria-label="Більше засинання на 5 хвилин"]').click();
  await page.waitForTimeout(300);
  const after = await sheetText(page);
  const sleep1 = parseMin((after.match(/Сон\s*\n\s*([^\n]*)/) || [])[1] || '');
  check('+5 хв засинання зменшує сон на 5 хв', sleep1 === sleep0 - 5, `${sleep0} → ${sleep1}`);

  // --- некоректні часи: ліг = прокинувся
  await page.locator('[role=radio]', { hasText: 'Ліг спати' }).click();
  await page.waitForTimeout(300);
  const okH = await setWheel(page, 'Коли ліг спати, години', 7);
  await page.waitForTimeout(250);
  const okM = await setWheel(page, 'Коли ліг спати, хвилини', 15);
  await page.waitForTimeout(400);
  t = await sheetText(page);
  check('колесо змінює час «ліг»', okH && okM && /07:15/.test(t));
  check('однакові часи: показано помилку', /збігається/.test(t));
  const disabled = await page.evaluate(() => { const b = [...document.querySelectorAll('[role=button]')].find((e) => /Зберегти|Оновити запис/.test(e.textContent || '')); return !!b && (b.getAttribute('aria-disabled') === 'true' || b.hasAttribute('disabled')); });
  check('кнопку збереження заблоковано', disabled);
  await shot(page, 'e3-problem');

  // --- повертаємо 23:00, обираємо «Авто» й зберігаємо
  await setWheel(page, 'Коли ліг спати, години', 23); await page.waitForTimeout(250);
  await setWheel(page, 'Коли ліг спати, хвилини', 0); await page.waitForTimeout(400);
  await page.locator('[role=tab]', { hasText: 'Авто' }).last().click();
  await page.waitForTimeout(700);
  await page.getByText('Зберегти', { exact: true }).click().catch(async () => page.getByText('Оновити запис', { exact: true }).click());
  await page.waitForTimeout(900);
  t = await text(page);
  check('після збереження — повідомлення', /Збережено: /.test(t), (t.match(/Збережено:[^\n]*/) || ['—'])[0]);

  // --- Історія: рядок із часами та позначкою «авто»
  await (await tab(page, 'Історія')).click();
  await page.waitForTimeout(900);
  t = await text(page);
  check('Історія показує часи й «(авто)»', /23:00 → 07:15 · засинання \d+ хв \(авто\)/.test(t), (t.match(/\d\d:\d\d → [^\n]*/) || ['—'])[0]);
  await shot(page, 'e4-history');

  // --- Параметри: оцінка не вчиться на «авто»-записі (лишається 12 ночей)
  await (await tab(page, 'Параметри')).click();
  await page.waitForTimeout(900);
  t = await text(page);
  check('Параметри: «авто»-запис не потрапив у навчання (12 ночей)', /Навчена на 12 ночах/.test(t), (t.match(/Навчена[^\n]*/) || ['—'])[0]);
  check('Параметри: автоматичний режим увімкнено (градієнт)', (await gradient(page)) > 0.95, String(await gradient(page)));
  await shot(page, 'e5-settings-auto');
  await page.locator('[role=tab]', { hasText: 'Вручну' }).last().click();
  await page.waitForTimeout(900);
  check('Параметри: «Вручну» прибирає градієнт', (await gradient(page)) < 0.05, String(await gradient(page)));
  await shot(page, 'e6-settings-manual');

  // --- Статистика: блок «Режим сну»
  await (await tab(page, 'Статистика')).click();
  await page.waitForTimeout(900);
  await page.getByText('Місяць', { exact: true }).click();
  await page.waitForTimeout(900);
  t = await text(page);
  check('Статистика: є блок «Режим сну» з «Лягаю о» і «Засинаю за»', /Режим сну/.test(t) && /Лягаю о/.test(t) && /Засинаю за/.test(t));
  await page.evaluate(() => { const e = [...document.querySelectorAll('*')].find((x) => x.children.length === 0 && x.textContent === 'Режим сну'); e && e.scrollIntoView({ block: 'center' }); });
  await page.waitForTimeout(500);
  await shot(page, 'e7-stats-regime');

  console.log('LOGS:', logs.length ? logs.slice(0, 5) : 'нічого');
  console.log(`Підсумок: ${results.filter(Boolean).length}/${results.length}`);
  await browser.close();
})();
