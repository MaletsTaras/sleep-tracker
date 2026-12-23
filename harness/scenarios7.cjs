/* Інтернет-поради в «Параметрах»: стан завантаження та «Оновити зараз». Мережу підмінено. */
const fs = require('node:fs');
const path = require('node:path');
const { open, shot } = require('./lib.cjs');

const tab = (page, label) => page.locator(`[role=tab][aria-label="${label}"]`).last();

let failed = 0;
const check = (name, ok, extra = '') => {
  console.log(`${ok ? 'OK ' : 'FAIL'} ${name}${extra ? ` (${extra})` : ''}`);
  if (!ok) failed += 1;
};
const FEED = fs.readFileSync(path.join(__dirname, '..', 'feed', 'tips.json'), 'utf8');

(async () => {
  const { browser, page } = await open({ query: 'seed=demo' });
  let online = false;
  await page.route('https://raw.githubusercontent.com/**', (route) =>
    online ? route.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: FEED }) : route.abort(),
  );
  const text = () => page.evaluate(() => document.body.innerText);
  await tab(page, 'Параметри').click();
  await page.waitForTimeout(900);
  const button = page.locator('[role=button][aria-label="Оновити зараз"]');
  await button.scrollIntoViewIfNeeded();

  await button.click();
  await page.waitForTimeout(900);
  let t = await text();
  check('без мережі: зрозуміле повідомлення', /Не вдалося завантажити/.test(t));

  online = true;
  await page.waitForTimeout(3500);
  await button.click();
  await page.waitForTimeout(900);
  t = await text();
  const count = JSON.parse(FEED).tips.length;
  check('після оновлення показано кількість і час', new RegExp(`З інтернету: ${count} порад.*, оновлено сьогодні о \\d\\d:\\d\\d`).test(t), (t.match(/З інтернету:[^\n]*/) || ['—'])[0]);
  await shot(page, 't1-settings');

  await page.locator('[aria-label="Підвантажувати нові поради з інтернету"]').click();
  await page.waitForTimeout(500);
  check('вимкнений перемикач ховає кнопку', (await button.count()) === 0);

  await browser.close();
  console.log(failed ? `\n${failed} FAIL` : '\nусе гаразд');
  process.exit(failed ? 1 : 0);
})();
