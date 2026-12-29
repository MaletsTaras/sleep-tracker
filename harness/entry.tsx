import { createRoot } from 'react-dom/client';

import { MemorySleepRepository } from '../src/data/memoryRepository';
import { generateDemoSet } from '../src/domain/demo';
import { addDays, todayISO } from '../src/domain/dates';
import { Root } from '../src/screens/Root';
import { AppProvider, useApp } from '../src/state/AppContext';
import { ThemeProvider, useTheme } from '../src/theme/ThemeProvider';
import { ErrorBoundary } from '../src/ui/ErrorBoundary';
import { ToastProvider } from '../src/ui/Toast';
import { SafeAreaProvider } from './shim/misc';

declare const window: any;
const params = new URLSearchParams(window.location.search);
window.__scheme = params.get('scheme') ?? 'light';
window.__reduceMotion = params.get('reduce') === '1';
window.__locale = params.get('lang') ?? 'uk';

/** Власні (не демо) записи з часами й ручним засинанням: на них «вчиться» оцінка. Число записів — з параметра `n`. */
function learnSet(today: string, count: number) {
  const out = [];
  for (let i = 1; i <= count; i += 1) {
    const latency = [20, 25, 30, 20, 25, 35, 30][i % 7];
    const wake = 7 * 60 + 10 + (i % 3) * 5;
    const inBed = 8 * 60 + 5 + (i % 4) * 10;
    const bed = (wake - inBed + 1440) % 1440;
    const date = addDays(today, -i);
    out.push({ date, minutes: inBed - latency, source: 'manual' as const, meta: { times: { bed, wake, latency, latencySource: 'manual' } } });
  }
  return out;
}

class SeededRepository extends MemorySleepRepository {
  async init() {
    if (params.get('seed') === 'demo') await this.upsertMany(generateDemoSet(todayISO()));
    if (params.get('seed') === 'learn') await this.upsertMany(learnSet(todayISO(), Number(params.get('n') ?? 12)));
  }
}
const createRepository = () => new SeededRepository();

function Shell() {
  const { settings, status } = useApp();
  return (
    <ThemeProvider preference={settings.theme}>
      <Gate ready={status !== 'loading'} />
    </ThemeProvider>
  );
}
function Gate({ ready }: { ready: boolean }) {
  const { colors } = useTheme();
  if (!ready) return null;
  document.body.style.background = colors.background;
  return (
    <ToastProvider>
      <Root />
    </ToastProvider>
  );
}

createRoot(document.getElementById('root')!).render(
  <ErrorBoundary>
    <SafeAreaProvider>
      <AppProvider createRepository={createRepository}>
        <Shell />
      </AppProvider>
    </SafeAreaProvider>
  </ErrorBoundary>,
);
