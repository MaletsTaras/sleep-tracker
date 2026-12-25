/* «Крапки»: перемикач «Суцільно / По місяцях» у році та сітка за місяць. */
const { open, shot } = require('./lib.cjs');

let failed = 0;
const check = (name, ok, extra = '') => {
  console.log(`${ok ? 'OK ' : 'FAIL'} ${name}${extra ? ` (${extra})` : ''}`);
  if (!ok) failed += 1;
};
const tab = (page, label) => page.locator(`[role=tab][aria-label="${label}"]`).last();
const text = (page) => page.evaluate(() => document.body.innerText);
const gridHeight = (page) => page.evaluate(() => document.querySelector('[aria-label^="Рік у крапках"]').getBoundingClientRect().height);
const mode = (page, label) => page.locator('[role=tab]', { hasText: label }).last();

(async () => {
  const { browser, page, logs } = await open({ query: 'seed=demo' });
  await tab(page, 'Статистика').click();
  await page.waitForTimeout(900);

  await page.getByText('Місяць', { exact: true }).click();
  await page.waitForTimeout(1500);
  // квадратики місяця мають підпис «вт, 1 груд.: …» (рядки Історії теж, тому шукаємо лише квадратики сітки)
  const cells = () => page.evaluate(() => [...document.querySelectorAll('[role=button][aria-label]')]
    .filter((e) => /^(пн|вт|ср|чт|пт|сб|нд), \d+ груд\.:/.test(e.getAttribute('aria-label')) && getComputedStyle(e).position === 'absolute')
    .map((e) => { e.dataset.cell = '1'; return e.getAttribute('aria-label'); }));
  await cells();
  const day = page.locator('[data-cell="1"]').first();
  await day.scrollIntoViewIfNeeded();
  check('місяць: є сітка «Місяць у крапках»', /Місяць у крапках/.test(await text(page)));
  const days = (await cells()).length;
  check('місяць: 31 квадратик у грудні', days === 31, `${days}`);
  await day.click();
  await page.waitForTimeout(500);
  check('місяць: тап показує ніч', /вт, 1 груд\. · (\d|немає)/.test(await text(page)));
  await shot(page, 'm1-month');

  await page.getByText('Рік', { exact: true }).click();
  await page.waitForTimeout(1600);
  const solid = await gridHeight(page);
  await mode(page, 'По місяцях').scrollIntoViewIfNeeded();
  await mode(page, 'По місяцях').click();
  await page.waitForTimeout(900);
  const split = await gridHeight(page);
  check('рік: «По місяцях» додає розриви між місяцями', split > solid + 150, `${solid} → ${split}`);

  // вибір працює й у розділеній сітці: перший квадратик січня
  const box = await page.evaluate(() => {
    const grid = document.querySelector('[aria-label^="Рік у крапках"]');
    const svg = grid.querySelector('svg');
    svg.scrollIntoView({ block: 'start' });
    const r = svg.getBoundingClientRect();
    return { x: r.x, y: r.y };
  });
  await page.mouse.click(box.x + 3 * 25 + 11, box.y + 11);
  await page.waitForTimeout(400);
  check('рік по місяцях: тап по 1 січня', /чт, 1 січ\./.test(await text(page)));

  // вибір режиму запам’ятовується після переходу між періодами
  await page.getByText('Тиждень', { exact: true }).click();
  await page.waitForTimeout(800);
  await page.getByText('Рік', { exact: true }).click();
  await page.waitForTimeout(1500);
  const again = await gridHeight(page);
  check('режим запам’ятовано', Math.abs(again - split) < 2, `${split} → ${again}`);
  await mode(page, 'Суцільно').scrollIntoViewIfNeeded();
  await mode(page, 'Суцільно').click();
  await page.waitForTimeout(900);
  const back = await gridHeight(page);
  check('«Суцільно» повертає сітку без розривів', Math.abs(back - solid) < 2, `${solid} → ${back}`);

  const errors = logs.filter((l) => /error/i.test(l) && !/shorthand/.test(l));
  check('без помилок у консолі', errors.length === 0, errors.slice(0, 2).join(' | '));
  await browser.close();
  console.log(failed ? `\n${failed} FAIL` : '\nусе гаразд');
  process.exit(failed ? 1 : 0);
})();
