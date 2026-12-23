const { open, shot } = require('./lib.cjs');

const results = [];
const check = (name, ok, extra = '') => { results.push(ok); console.log(`${ok ? 'OK  ' : 'FAIL'} ${name}${extra ? ' — ' + extra : ''}`); };
const tab = async (page, label) => (await page.$(`[role=tablist]:last-of-type [role=tab][aria-label="${label}"]`)) || (await page.$(`[role=tab][aria-label="${label}"]`));

(async () => {
  const { browser, page, logs } = await open({ query: 'seed=demo' });

  // --- E. Статистика → Рік → «Рік у крапках»
  await (await tab(page, 'Статистика')).click();
  await page.waitForTimeout(900);
  await page.getByText('Рік', { exact: true }).click();
  await page.waitForTimeout(1600);
  const info = await page.evaluate(() => {
    const box = document.querySelector('[aria-label^="Рік у крапках"]');
    if (!box) return null;
    const canvases = [...box.querySelectorAll('svg')].filter((s) => s.getBoundingClientRect().width > 50);
    canvases[0].scrollIntoView({ block: 'start' });
    const r = canvases[0].getBoundingClientRect();
    const height = canvases.reduce((sum, c) => sum + c.getBoundingClientRect().height, 0);
    const paths = canvases.map((c) => c.querySelectorAll('path').length);
    return { label: box.getAttribute('aria-label'), x: r.x, y: r.y, w: r.width, height, canvases: canvases.length, paths: Math.max(...paths) };
  });
  check('блок «Рік у крапках» присутній у річному режимі', !!info, info ? info.label.slice(0, 80) : '');
  if (info) {
    await page.waitForTimeout(500);
    await shot(page, '06-year-heatmap');
    // сім стовпців (дні), тижні — рядками вниз
    const gap = 3;
    const pitch = (info.w + gap) / 7;
    check('сітка: 7 стовпців і 53–54 рядки-тижні', Math.abs(info.height / pitch - 53) < 1.5, `ширина ${info.w}, висота ${info.height}, крок ${pitch}`);
    check('контури груп зібрані в кілька path на полотно', info.canvases >= 5 && info.paths <= 7, `полотен ${info.canvases}, path ≤ ${info.paths}`);
    // дотик: тиждень 3 (19–25 січня 2026), день 3 — середа 21 січня… визначаємо дату з виноски
    const tapCell = async (week, day) => {
      await page.mouse.click(info.x + day * pitch + 8, info.y + week * pitch + 8);
      await page.waitForTimeout(300);
      return page.evaluate(() => document.body.innerText);
    };
    let text = await tapCell(3, 2);
    check('дотик показує дату й тривалість', /ср, 21 січ\.\s*\n[^\n]*(год|хв|запис)/.test(text), (text.match(/ср, 21 січ\.\s*\n[^\n]*/) || ['—'])[0].replace('\n', ' · '));
    text = await tapCell(5, 6);
    check('інший квадратик — інша ніч', /нд, 8 лют\./.test(text) && !/ср, 21 січ\./.test(text));
    await shot(page, '07-year-heatmap-selected');
    // проведення пальцем не вибирає ніч і не забирає прокрутку в сторінки
    await page.mouse.move(info.x + pitch, info.y + 8 * pitch);
    await page.mouse.down();
    for (let i = 1; i <= 6; i += 1) await page.mouse.move(info.x + pitch, info.y + 8 * pitch - i * 30);
    await page.mouse.move(info.x + 300, info.y + 2);
    await page.mouse.up();
    await page.waitForTimeout(300);
    text = await page.evaluate(() => document.body.innerText);
    check('проведення пальцем не змінює вибрану ніч', /нд, 8 лют\./.test(text));
    const order = await page.evaluate(() => {
      const all = document.body.innerText;
      return { heat: all.indexOf('Рік у крапках'), totals: all.indexOf('Підсумки') };
    });
    check('«Рік у крапках» стоїть унизу, після «Підсумків»', order.totals >= 0 && order.heat > order.totals);
    // перемикач джерела: годинник
    await page.locator('[role=tab]', { hasText: 'Годинник' }).first().click();
    await page.waitForTimeout(900);
    const nights = await page.evaluate(() => (document.querySelector('[aria-label^="Рік у крапках"]')?.getAttribute('aria-label') || '').slice(0, 60));
    check('перемикач «Годинник» перебудовує крапки', /Записано \d+ /.test(nights), nights);
    await page.locator('[role=tab]', { hasText: 'Мої записи' }).first().click();
    await page.waitForTimeout(500);
  }

  // --- F. аркуш запису: відкриття, барабан, перетягування вниз
  await (await page.$('[aria-label="Додати запис сну"]')).click();
  await page.waitForTimeout(1000);
  const sheetRect = await page.evaluate(() => {
    const m = [...document.querySelectorAll('div')].find((d) => d.style.position === 'fixed' && d.style.zIndex === '1000');
    if (!m) return null;
    const sheet = m.children[m.children.length - 1].getBoundingClientRect();
    return { x: sheet.x, y: sheet.y, w: sheet.width, h: sheet.height };
  });
  check('аркуш запису відкрився', !!sheetRect && sheetRect.h > 300, sheetRect ? `h=${sheetRect.h.toFixed(0)} y=${sheetRect.y.toFixed(0)}` : '');
  // форма відкривається в режимі «За часом»; цей сценарій перевіряє барабани тривалості
  await page.locator('[role=tab]', { hasText: 'За тривалістю' }).last().click();
  await page.waitForTimeout(700);
  await shot(page, '08-sheet');
  if (sheetRect) {
    // центрування цифр у барабані: група «число + підпис» відносно центра колонки
    const offsets = await page.evaluate(() => {
      const out = [];
      const wheels = [...document.querySelectorAll('[aria-label="Години"], [aria-label="Хвилини"]')];
      for (const w of wheels) {
        const wr = w.getBoundingClientRect();
        const unit = [...w.querySelectorAll('div')].find((d) => /^(год|хв)$/.test(d.textContent || '') && d.children.length === 0);
        const num = [...w.querySelectorAll('div')].filter((d) => d.children.length === 0 && /^\d+$/.test(d.textContent || '')).find((d) => getComputedStyle(d).opacity === '1');
        if (!unit || !num) continue;
        const ur = unit.getBoundingClientRect();
        const range = document.createRange(); range.selectNodeContents(num);
        const nr = range.getBoundingClientRect();
        out.push({ label: w.getAttribute('aria-label'), value: num.textContent, groupCenterOffset: +(((nr.left + ur.right) / 2) - (wr.left + wr.width / 2)).toFixed(1) });
      }
      return out;
    });
    console.log('    барабан (зсув центру групи від центру колонки, px):', JSON.stringify(offsets));
    check('барабан: обидві колонки знайдено', offsets.length === 2);
    // перетягування за смужку вниз
    const hdr = await page.evaluate(() => { const r = [...document.querySelectorAll('div')].find((d) => d.textContent === 'Запис сну').getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; });
    const hx = hdr.x;
    const hy = hdr.y;
    await page.mouse.move(hx, hy);
    await page.mouse.down();
    for (let i = 1; i <= 10; i += 1) { await page.mouse.move(hx, hy + i * 28); await page.waitForTimeout(18); }
    await page.screenshot({ path: 'shots/09-sheet-dragging.png' });
    await page.mouse.up();
    await page.waitForTimeout(1200);
    const still = await page.evaluate(() => [...document.querySelectorAll('div')].some((d) => d.style.position === 'fixed' && d.style.zIndex === '1000'));
    check('потяг за смужку вниз закриває аркуш', !still);
  }

  // --- G. порада «Ще одна»
  await (await tab(page, 'Сьогодні')).click();
  await page.waitForTimeout(900);
  const tipBefore = await page.evaluate(() => document.querySelector('[aria-live=polite], [aria-label="Показати іншу пораду"]') ? document.body.innerText.match(/(Порада|Цікавий факт|Факт)[\s\S]{0,200}/)?.[0] : '');
  await (await page.$('[aria-label="Показати іншу пораду"]')).click();
  await page.waitForTimeout(900);
  const tipAfter = await page.evaluate(() => document.body.innerText.match(/(Порада|Цікавий факт|Факт)[\s\S]{0,200}/)?.[0]);
  check('«Ще одна» змінює пораду', tipBefore !== tipAfter, (tipAfter || '').replace(/\n/g, ' ').slice(0, 70));

  // --- H. демо-дані: діалог із двома варіантами
  await (await tab(page, 'Параметри')).click();
  await page.waitForTimeout(900);
  await page.getByText('Прибрати демонстраційні дані', { exact: true }).click();
  await page.waitForTimeout(300);
  const alerts = await page.evaluate(() => window.__alerts.map((a) => ({ title: a.title, buttons: a.buttons.map((b) => b.text) })));
  // діалог з'являється лише коли є змінені демо-записи; тут їх нема, тому видалення відбувається одразу
  const removedToast = await page.evaluate(() => /Прибрано: \d+/.test(document.body.innerText));
  check('незмінені демо-дані прибираються без діалогу', alerts.length === 0 && removedToast, JSON.stringify(alerts));
  await shot(page, '10-settings');

  console.log(logs.length ? 'LOGS:\n' + logs.join('\n') : 'LOGS: нічого');
  console.log(`\nПідсумок: ${results.filter(Boolean).length}/${results.length}`);
  await browser.close();
})().catch((e) => { console.error('СЦЕНАРІЙ ВПАВ:', e); process.exit(1); });
