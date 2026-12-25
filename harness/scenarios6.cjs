/* Барабани часу крутяться по колу: після 23 — 0, перед 0 — 23; так само хвилини. */
const { open, shot } = require('./lib.cjs');

let failed = 0;
const check = (name, ok, extra = '') => {
  console.log(`${ok ? 'OK ' : 'FAIL'} ${name}${extra ? ` (${extra})` : ''}`);
  if (!ok) failed += 1;
};

const ITEM = 44;
/** Прокрутити барабан на `steps` рядків і повернути, що він показує. */
const turn = async (page, label, steps) => {
  await page.evaluate(({ label, steps, ITEM }) => {
    const scroller = [...document.querySelector(`[aria-label="${label}"]`).querySelectorAll('[data-scroll=y]')][0];
    scroller.scrollTop += steps * ITEM;
    scroller.dispatchEvent(new Event('scroll', { bubbles: true }));
  }, { label, steps, ITEM });
  await page.waitForTimeout(450);
  return read(page, label);
};
/** Вибране число (повністю яскраве, у центрі барабана) та позиція прокрутки в рядках. */
const read = (page, label) => page.evaluate(({ label, ITEM }) => {
  const root = document.querySelector(`[aria-label="${label}"]`);
  const scroller = root.querySelector('[data-scroll=y]');
  const box = scroller.getBoundingClientRect();
  const cy = box.y + box.height / 2;
  const num = [...scroller.querySelectorAll('div')].find((d) => d.children.length === 0 && /^\d+$/.test(d.textContent) && Math.abs(d.getBoundingClientRect().y + d.getBoundingClientRect().height / 2 - cy) < ITEM / 2);
  return { value: num ? Number(num.textContent) : null, row: Math.round(scroller.scrollTop / ITEM) };
}, { label, ITEM });

/** Крутити, доки барабан не покаже `target` (вперед, найкоротше). */
const spinTo = async (page, label, target, count) => {
  const now = await read(page, label);
  return turn(page, label, ((target - now.value) % count + count) % count);
};

(async () => {
  const { browser, page, logs } = await open({ query: 'seed=learn&n=12' });
  await page.locator('[aria-label="Додати запис сну"]').click();
  await page.waitForTimeout(900);

  for (const [label, count] of [['Коли ліг спати, години', 24], ['Коли ліг спати, хвилини', 60]]) {
    const last = count - 1;
    const atLast = await spinTo(page, label, last, count);
    check(`${label}: доїхали до ${last}`, atLast.value === last, `${atLast.value}`);
    const next = await turn(page, label, 1);
    check(`${label}: після ${last} іде 0`, next.value === 0, `${next.value}`);
    const back = await turn(page, label, -1);
    check(`${label}: перед 0 — знову ${last}`, back.value === last, `${back.value}`);
    // кілька повних кіл поспіль: барабан не впирається в край
    let state = back;
    for (let i = 0; i < 5; i += 1) state = await turn(page, label, count + 1);
    check(`${label}: п’ять кіл уперед без упору`, state.value === (last + 5) % count, `${state.value}`);
    const home = Math.ceil(72 / count) * count;
    check(`${label}: після зупинки барабан у середньому колі`, state.row >= home && state.row < home + count, `рядок ${state.row}`);
  }
  await spinTo(page, 'Коли ліг спати, години', 0, 24);
  await spinTo(page, 'Коли ліг спати, хвилини', 5, 60);
  const sheet = await page.evaluate(() => document.body.innerText);
  check('форма показує вибраний час 00:05', /00:05/.test(sheet));
  await shot(page, 'w1-times');

  await page.locator('[role=tab]', { hasText: 'За тривалістю' }).last().click();
  await page.waitForTimeout(700);
  for (const [label, count] of [['Години', 24], ['Хвилини', 60]]) {
    await spinTo(page, label, count - 1, count);
    const next = await turn(page, label, 1);
    check(`тривалість, ${label}: після ${count - 1} іде 0`, next.value === 0, `${next.value}`);
  }
  // кнопка швидкого вибору після прокрутки: барабан приїжджає саме на неї
  await page.locator('[role=radio][aria-label="7 год"]').last().click();
  await page.waitForTimeout(1200);
  const h = await read(page, 'Години');
  const m = await read(page, 'Хвилини');
  check('кнопка «7 год» ставить барабани на 7:00', h.value === 7 && m.value === 0, `${h.value}:${m.value}`);
  await shot(page, 'w2-duration');

  // попередження веб-оболонки про padding з’являється і без барабанів (перемикання режиму форми)
  // Екран із «нерівною» щільністю пікселів: відпущений будь-де барабан стає рівно на число
  // й не стрибає туди-сюди (на кроці прив’язки Android тут відкидає пів пікселя з кожного рядка).
  await page.evaluate(() => { window.__density = 2.625; });
  for (const label of ['Години', 'Хвилини']) {
    const rests = [];
    let jumps = 0;
    for (const shift of [ITEM * 3 + 10, -(ITEM * 2 + 15), ITEM + 30]) {
      const moves = await page.evaluate(async ({ label, shift }) => {
        const scroller = document.querySelector(`[aria-label="${label}"] [data-scroll=y]`);
        scroller.scrollTop += shift;
        let previous = scroller.scrollTop;
        let count = 0;
        for (let i = 0; i < 60; i += 1) {
          await new Promise((done) => setTimeout(done, 20));
          if (Math.abs(scroller.scrollTop - previous) > 1) count += 1;
          previous = scroller.scrollTop;
        }
        return { count, rest: scroller.scrollTop - Math.round(scroller.scrollTop / 44) * 44 };
      }, { label, shift });
      rests.push(moves.rest);
      jumps = Math.max(jumps, moves.count);
    }
    check(`${label}: після відпускання стоїть рівно на числі`, rests.every((r) => Math.abs(r) <= 1.5), `відхилення ${rests.join(', ')}`);
    // не більше двох рухів: прилипання і непомітне повернення в середнє коло
    check(`${label}: без стрибків туди-сюди`, jumps <= 2, `рухів ${jumps}`);
  }

  const errors = logs.filter((l) => /error/i.test(l) && !/shorthand/.test(l));
  check('без помилок у консолі', errors.length === 0, errors.slice(0, 3).join(' | '));
  await browser.close();
  console.log(failed ? `\n${failed} FAIL` : '\nусе гаразд');
  process.exit(failed ? 1 : 0);
})();
