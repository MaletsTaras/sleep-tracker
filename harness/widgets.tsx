/** Сторінка-прев'ю віджетів: світла й темна тема. */
import { createRoot } from 'react-dom/client';

import { generateDemoSet } from '../src/domain/demo';
import { todayISO } from '../src/domain/dates';
import { setLanguage } from '../src/i18n';
import { buildSnapshot } from '../src/widgets/model';
import { renderSleepWidget } from '../src/widgets/render';

const english = new URLSearchParams(location.search).get('lang') === 'en';
setLanguage(english ? 'en' : 'uk');
const today = todayISO();
const records = generateDemoSet(today);
const tips = [{ id: 'a', kind: 'tip' as const, text: english ? 'Get up at the same time every day, even on weekends: your body will tell you when to go to bed.' : 'Прокидайтеся в один і той самий час щодня, навіть у вихідні: так тіло саме підказує, коли лягати.' }];
const input = { goalMinutes: 480, today, tips, now: Date.now(), tzOffsetMinutes: 120 };
const full = buildSnapshot({ ...input, records });
const empty = buildSnapshot({ ...input, records: records.filter((r) => r.date !== today) });
const box = (name: any, snapshot: any, width: number) => {
  const views = renderSleepWidget(name, snapshot, { width, height: 130 }, 'system') as any;
  return views;
};
const items: [any, any, number][] = [['SleepToday', full, 150], ['SleepToday', empty, 150], ['SleepWeek', full, 312], ['SleepTip', full, 312]];

createRoot(document.getElementById('root')!).render(
  <div style={{ display: 'flex' }}>
    {(['light', 'dark'] as const).map((scheme) => (
      <div key={scheme} style={{ width: 360, padding: 24, display: 'flex', flexWrap: 'wrap', gap: 12, alignContent: 'flex-start', background: scheme === 'light' ? '#c9d3ea' : '#1b2233' }}>
        {items.map(([name, snapshot, width], i) => (
          <div key={i} style={{ width, height: 130 }}>{box(name, snapshot, width)[scheme]}</div>
        ))}
      </div>
    ))}
  </div>,
);
