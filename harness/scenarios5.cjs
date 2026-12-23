// 1.3.0: хрестик у формі запису має працювати й тоді, коли палець трохи зсунувся під час натискання.
const { open, shot } = require('./lib.cjs');

const results = [];
const check = (name, ok, extra = '') => { results.push(ok); console.log(`${ok ? 'OK  ' : 'FAIL'} ${name}${extra ? ' — ' + extra : ''}`); };
const sheetOpen = (page) => page.evaluate(() => document.body.innerText.includes('Запис сну'));

/** Дотик із тремтінням: натиснули, зсунули на кілька пікселів, відпустили. */
async function wobblyTap(page, locator, dx, dy) {
  const box = await locator.boundingBox();
  const x = box.x + box.width / 2;
  const y = box.y + box.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + dx, y + dy, { steps: 3 });
  await page.mouse.up();
}

(async () => {
  const { browser, page, logs } = await open({ query: 'seed=learn&n=12' });
  for (const [name, dx, dy] of [['без зсуву', 0, 0], ['зсув 2 px', 2, 1], ['зсув 5 px униз', 1, 5]]) {
    await page.locator('[aria-label="Додати запис сну"]').click();
    await page.waitForTimeout(900);
    await wobblyTap(page, page.locator('[aria-label="Закрити"]').last(), dx, dy);
    await page.waitForTimeout(900);
    check(`хрестик закриває форму (${name})`, !(await sheetOpen(page)));
    if (await sheetOpen(page)) {
      await page.mouse.click(195, 20); // затемнення над аркушем
      await page.waitForTimeout(900);
    }
  }

  // Перетягування за заголовок донизу так само закриває аркуш.
  await page.locator('[aria-label="Додати запис сну"]').click();
  await page.waitForTimeout(900);
  const title = page.getByText('Запис сну', { exact: true }).last();
  await wobblyTap(page, title, 0, 320);
  await page.waitForTimeout(900);
  check('потягнути за заголовок донизу — аркуш закривається', !(await sheetOpen(page)));

  // «За днями тижня»: тап по стовпчику показує день і середнє (місяць і рік).
  await page.locator('[role=tab][aria-label="Статистика"]').last().click();
  await page.waitForTimeout(900);
  for (const period of ['Місяць', 'Рік']) {
    await page.locator('[role=tab]', { hasText: period }).last().click();
    await page.waitForTimeout(900);
    const bar = page.locator('[aria-label^="понеділок:"]').last();
    await bar.scrollIntoViewIfNeeded();
    await bar.click();
    await page.waitForTimeout(500);
    const t = await page.evaluate(() => document.body.innerText);
    check(`дні тижня, ${period.toLowerCase()}: тап показує час`, /Понеділок · \d+ (ніч|ночі|ночей)\n+[^\n]*год[^\n]*у середньому/.test(t), (t.match(/Понеділок[^\n]*\n+[^\n]*/) || [''])[0].replace(/\n+/g, ' | '));
    if (period === 'Місяць') await shot(page, 'h-weekday');
    await bar.click();
    await page.waitForTimeout(300);
    check(`дні тижня, ${period.toLowerCase()}: повторний тап знімає вибір`, /Торкніться дня/.test(await page.evaluate(() => document.body.innerText)));
  }

  const real = logs.filter((l) => !/ERR_FILE_NOT_FOUND/.test(l));
  console.log('LOGS:', real.length ? real : 'нічого');
  console.log(`Підсумок: ${results.filter(Boolean).length}/${results.length}`);
  await browser.close();
})();
