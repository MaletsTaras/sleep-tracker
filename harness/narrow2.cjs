const { open, shot } = require('./lib.cjs');
(async () => {
  for (const [name, w, h, q] of [['dark390', 390, 844, 'seed=learn&scheme=dark'], ['light360', 360, 740, 'seed=learn'], ['dark360', 360, 740, 'seed=learn&scheme=dark']]) {
    const { browser, page, logs } = await open({ w, h, query: q });
    await page.locator('[aria-label="Додати запис сну"]').click();
    await page.waitForTimeout(900);
    await shot(page, `f-${name}-manual`);
    await page.locator('[role=tab]', { hasText: 'Авто' }).last().click();
    await page.waitForTimeout(900);
    await shot(page, `f-${name}-auto`);
    const real = logs.filter((l) => !/ERR_FILE_NOT_FOUND/.test(l));
    console.log(name, real.length ? real : 'ok');
    await browser.close();
  }
})();
