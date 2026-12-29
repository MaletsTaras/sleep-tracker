import { useMemo, useRef, useState } from 'react';
import { Alert, ScrollView, View, useWindowDimensions } from 'react-native';

import { addDays, diffDays } from '../domain/dates';
import { formatClock, formatDelta, formatDuration, formatTimeOfDay, relativeDayLong } from '../domain/format';
import { estimateLatency } from '../domain/latency';
import {
  LATENCY_STEP,
  inBedMinutes,
  recordTimes,
  sleepMinutes,
  suggestTimes,
  timesProblem,
  type SleepTimes,
  type TimesProblem,
} from '../domain/sleepTimes';
import type { DateISO, EntryMode } from '../domain/types';
import { useApp } from '../state/AppContext';
import { recordFor, suggestMinutes } from '../state/selectors';
import { useTheme } from '../theme/ThemeProvider';
import { Button } from '../ui/Button';
import { Chip } from '../ui/Chip';
import { ModePager } from '../ui/ModePager';
import { Duration } from '../ui/Duration';
import { DurationPicker } from '../ui/DurationPicker';
import { successHaptic, warningHaptic } from '../ui/haptics';
import { Icon } from '../ui/Icon';
import { SegmentedControl, type SegmentOption } from '../ui/SegmentedControl';
import { Sheet } from '../ui/Sheet';
import { Tap } from '../ui/Tap';
import { Text } from '../ui/Text';
import { TimePicker } from '../ui/TimePicker';
import { TimeTile } from '../ui/TimeTile';
import { useToast } from '../ui/Toast';
import { LatencyEntryPanel } from './LatencyPanel';
import { getLanguage, tr } from '../i18n';

const QUICK_VALUES = [360, 390, 420, 450, 480, 510, 540] as const;

/** Найближче до `minutes` значення, кратне кроку засинання. */
const snapLatency = (minutes: number) => Math.round(minutes / LATENCY_STEP) * LATENCY_STEP;

export interface EntrySheetProps {
  visible: boolean;
  /** Дата, з якої починаємо (за замовчуванням — сьогодні). */
  initialDate: DateISO;
  onClose: () => void;
}

export function EntrySheet({ visible, initialDate, onClose }: EntrySheetProps) {
  return (
    <Sheet visible={visible} onClose={onClose} title={tr().entry.title}>
      <EntryForm initialDate={initialDate} onClose={onClose} />
    </Sheet>
  );
}

/** Форма монтується разом з аркушем, тому початкові значення беруться свіжими під час кожного відкриття. */
function EntryForm({ initialDate, onClose }: { initialDate: DateISO; onClose: () => void }) {
  const { colors } = useTheme();
  const toast = useToast();
  const text = tr().entry;
  const { common } = tr();
  const modeOptions: readonly SegmentOption<EntryMode>[] = [
    { value: 'times', label: text.byTimes },
    { value: 'duration', label: text.byDuration },
  ];
  const problemText: Record<TimesProblem, string> = { same: text.sameTimes, latency: text.longLatency };
  const { height: windowHeight } = useWindowDimensions();
  const { records, settings, today, latencyData, saveSleep, deleteSleep, updateSettings } = useApp();

  const startRecord = recordFor(records, initialDate);
  const startTimes = startRecord ? recordTimes(startRecord) : null;
  const [suggested] = useState(() => suggestTimes(records));

  const [date, setDate] = useState<DateISO>(initialDate);
  // Існуючу ніч відкриваємо в тому вигляді, в якому її введено; нову — у способі, яким користувались востаннє.
  const [mode, setMode] = useState<EntryMode>(startRecord ? (startTimes ? 'times' : 'duration') : settings.entryMode);
  const [minutes, setMinutes] = useState<number>(startRecord ? startRecord.minutes : suggestMinutes(records));
  const [bed, setBed] = useState<number>(startTimes?.bed ?? suggested.bed);
  const [wake, setWake] = useState<number>(startTimes?.wake ?? suggested.wake);
  const [manualLatency, setManualLatency] = useState<number>(() =>
    startTimes ? startTimes.latency : snapLatency(estimateLatency(latencyData, initialDate).minutes),
  );
  const [editing, setEditing] = useState<'bed' | 'wake'>('bed');
  const [busy, setBusy] = useState(false);
  /** Користувач уже сам виставляв засинання в цій формі: тоді перемикання «Авто → Вручну» його не затирає. */
  const typedLatency = useRef(false);

  const existing = useMemo(() => recordFor(records, date), [records, date]);
  const goal = settings.goalMinutes;
  const auto = settings.autoLatency;
  const compact = windowHeight < 720;
  const itemHeight = compact ? 38 : 44;
  const rows = windowHeight >= 860 ? 5 : 3;
  const maxHeight = windowHeight - 160;

  const estimate = useMemo(() => estimateLatency(latencyData, date), [latencyData, date]);
  const latency = auto ? estimate.minutes : manualLatency;
  const problem = timesProblem(bed, wake, latency);
  const timesMinutes = problem === null ? inBedMinutes(bed, wake) - latency : null;
  const shownMinutes = mode === 'times' ? (timesMinutes ?? 0) : minutes;

  const [contentHeight, setContentHeight] = useState(0);

  const changeDate = (delta: number) => {
    const next = addDays(date, delta);
    if (next > today) return;
    setDate(next);
    const found = recordFor(records, next);
    if (!found) {
      if (!typedLatency.current && !auto) setManualLatency(snapLatency(estimateLatency(latencyData, next).minutes));
      return;
    }
    const foundTimes = recordTimes(found);
    if (foundTimes) {
      setBed(foundTimes.bed);
      setWake(foundTimes.wake);
      setManualLatency(foundTimes.latency);
      setMode('times');
    } else {
      setMinutes(found.minutes);
      setMode('duration');
    }
  };

  const changeMode = (next: EntryMode) => {
    if (next === mode) return;
    // Від часів до тривалості переходимо без стрибка: беремо те, що щойно вийшло з часів.
    if (next === 'duration' && timesMinutes !== null) setMinutes(timesMinutes);
    setMode(next);
    // Запис у базу перемальовує весь застосунок — робимо це, коли перехід уже відіграв.
    setTimeout(() => {
      updateSettings({ entryMode: next }).catch(() => undefined);
    }, 400);
  };

  const changeAuto = (next: boolean) => {
    if (next === auto) return;
    // Переходячи на «Вручну», починаємо з того, що щойно називала програма (якщо користувач ще нічого не вводив).
    if (!next && !typedLatency.current) setManualLatency(snapLatency(estimate.minutes));
    updateSettings({ autoLatency: next }).catch((failure: unknown) =>
      toast.show(failure instanceof Error ? failure.message : common.settingsFailed, 'info'),
    );
  };

  const changeLatency = (value: number) => {
    typedLatency.current = true;
    setManualLatency(value);
  };

  const save = async () => {
    if (busy) return;
    if (mode === 'times' && timesMinutes === null) return;
    setBusy(true);
    try {
      if (mode === 'times' && timesMinutes !== null) {
        const times: SleepTimes = { bed, wake, latency, latencySource: auto ? 'auto' : 'manual' };
        await saveSleep({ date, minutes: sleepMinutes(times), source: 'manual', times });
      } else {
        await saveSleep({ date, minutes, source: 'manual', times: null });
      }
      successHaptic();
      onClose();
      toast.show(text.saved(formatDuration(shownMinutes)));
    } catch (failure) {
      setBusy(false);
      toast.show(failure instanceof Error ? failure.message : text.saveFailed, 'info');
    }
  };

  const remove = () => {
    warningHaptic();
    // Українською дата всередині речення пишеться з малої, англійською — з великої.
    const day = relativeDayLong(date, today, diffDays);
    Alert.alert(text.deleteTitle, text.deleteText(getLanguage() === 'uk' ? day.toLowerCase() : day), [
      { text: common.cancel, style: 'cancel' },
      {
        text: text.delete,
        style: 'destructive',
        onPress: async () => {
          try {
            await deleteSleep({ date, source: 'manual' });
            onClose();
            toast.show(text.deleted);
          } catch (failure) {
            toast.show(failure instanceof Error ? failure.message : text.deleteFailed, 'info');
          }
        },
      },
    ]);
  };

  const reached = shownMinutes >= goal;
  const canGoNext = addDays(date, 1) <= today;
  const saveBlocked = mode === 'times' && timesMinutes === null;

  return (
    <View>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 12, marginTop: 4 }}>
        <Tap
          onPress={() => changeDate(-1)}
          haptic="selection"
          accessibilityLabel={text.prevDay}
          style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}
        >
          <Icon name="chevronLeft" size={22} color={colors.tint} strokeWidth={2.2} />
        </Tap>
        <Text variant="headline" align="center" style={{ flex: 1 }} accessibilityLiveRegion="polite">
          {relativeDayLong(date, today, diffDays)}
        </Text>
        <Tap
          onPress={() => changeDate(1)}
          disabled={!canGoNext}
          haptic="selection"
          accessibilityLabel={text.nextDay}
          style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}
        >
          <Icon name="chevronRight" size={22} color={colors.tint} strokeWidth={2.2} />
        </Tap>
      </View>

      <SegmentedControl options={modeOptions} value={mode} onChange={changeMode} style={{ marginHorizontal: 20, marginTop: 2 }} />

      <ScrollView
        style={{ maxHeight }}
        scrollEnabled={contentHeight > maxHeight}
        nestedScrollEnabled
        bounces={false}
        overScrollMode="never"
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        onContentSizeChange={(_width, height) => setContentHeight(height)}
      >
        <ModePager
          second={mode === 'duration'}
          firstContent={
            <View>
              <View style={{ flexDirection: 'row', paddingHorizontal: 20, marginTop: 12 }}>
                <TimeTile
                  label={text.bed}
                  selected={editing === 'bed'}
                  onPress={() => setEditing('bed')}
                  accessibilityLabel={text.bedA11y(formatTimeOfDay(bed))}
                  value={
                    <Text variant="metricS" tabular>
                      {formatTimeOfDay(bed)}
                    </Text>
                  }
                />
                <View style={{ width: 10 }} />
                <TimeTile
                  label={text.woke}
                  selected={editing === 'wake'}
                  onPress={() => setEditing('wake')}
                  accessibilityLabel={text.wokeA11y(formatTimeOfDay(wake))}
                  value={
                    <Text variant="metricS" tabular>
                      {formatTimeOfDay(wake)}
                    </Text>
                  }
                />
              </View>

              <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', paddingHorizontal: 22, marginTop: 12, marginBottom: 6 }}>
                <View style={{ flexDirection: 'row', alignItems: 'baseline' }} accessibilityLiveRegion="polite">
                  <Text variant="footnote" color="secondaryLabel" style={{ marginRight: 8 }}>
                    {text.sleep}
                  </Text>
                  {timesMinutes === null ? (
                    <Text variant="title2">—</Text>
                  ) : (
                    <Duration minutes={timesMinutes} variant="title2" unitScale={0.7} />
                  )}
                </View>
                <Text
                  variant="footnote"
                  color={problem ? 'danger' : reached ? 'positive' : 'secondaryLabel'}
                  numberOfLines={2}
                  align="right"
                  style={{ flexShrink: 1, marginLeft: 12 }}
                >
                  {problem
                    ? problemText[problem]
                    : reached
                      ? common.goalReached
                      : common.toGoal(formatDelta(shownMinutes - goal), formatDuration(goal))}
                </Text>
              </View>

              <TimePicker
                minutes={editing === 'bed' ? bed : wake}
                onChange={editing === 'bed' ? setBed : setWake}
                label={editing === 'bed' ? text.whenBed : text.whenWoke}
                itemHeight={itemHeight}
                rows={rows}
              />

              <View style={{ marginTop: 14 }}>
                <LatencyEntryPanel
                  auto={auto}
                  onAutoChange={changeAuto}
                  estimate={estimate}
                  value={manualLatency}
                  onChange={changeLatency}
                  bed={bed}
                />
              </View>
            </View>
          }
          secondContent={
            <View>
              <View style={{ alignItems: 'center', marginTop: compact ? 4 : 10, marginBottom: compact ? 6 : 12 }}>
                <Duration minutes={minutes} variant="metricL" />
                <Text variant="footnote" color={reached ? 'positive' : 'secondaryLabel'} style={{ marginTop: 2 }}>
                  {reached ? common.goalReached : common.toGoal(formatDelta(minutes - goal), formatDuration(goal))}
                </Text>
              </View>

              <DurationPicker minutes={minutes} onChange={setMinutes} itemHeight={itemHeight} />

              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{ paddingHorizontal: 20, paddingVertical: compact ? 10 : 16 }}
              >
                {QUICK_VALUES.map((value) => (
                  <View key={value} style={{ marginRight: 8 }}>
                    <Chip label={formatClock(value)} selected={minutes === value} onPress={() => setMinutes(value)} accessibilityLabel={formatDuration(value)} />
                  </View>
                ))}
              </ScrollView>
              {startTimes ? (
                <Text variant="footnote" color="secondaryLabel" style={{ paddingHorizontal: 22, marginBottom: 8 }}>
                  {text.timesRemoved}
                </Text>
              ) : null}
            </View>
          }
        />
      </ScrollView>

      <View style={{ paddingHorizontal: 20, marginTop: 12 }}>
        <Button title={existing ? text.update : text.save} onPress={save} disabled={busy || saveBlocked} />
        {existing ? (
          <Button title={text.deleteRecord} variant="plain" onPress={remove} disabled={busy} style={{ marginTop: 4 }} />
        ) : null}
      </View>
    </View>
  );
}
