import { useEffect, useMemo, useState } from 'react';
import { View } from 'react-native';
import Svg, { Line } from 'react-native-svg';

import { monthOf, yearOf } from '../domain/dates';
import { formatDayMedium, formatDays, formatDuration, formatPercent, formatTimeOfDay } from '../domain/format';
import { buildYearHeatmap } from '../domain/heatmap';
import {
  canGoNext,
  computeStats,
  getPeriod,
  isCurrentPeriod,
  periodLabel,
  shiftAnchor,
  type PeriodKind,
} from '../domain/stats';
import { computeTimeStats } from '../domain/timeStats';
import { type DateISO, type SourceId } from '../domain/types';
import { useApp } from '../state/AppContext';
import { readoutFor, seriesToBars, weekdayBars, weekdayReadout } from '../state/chartData';
import { buildInsights, dayValuesFor, hasSource } from '../state/selectors';
import { useDemoControls } from '../state/useDemoControls';
import { layout } from '../theme/layout';
import { useTheme } from '../theme/ThemeProvider';
import { fontFamilies } from '../theme/typography';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';
import { BarChart } from '../ui/charts/BarChart';
import { HBars, type HBarRow } from '../ui/charts/HBars';
import { MonthHeatmap } from '../ui/charts/MonthHeatmap';
import { YearHeatmap } from '../ui/charts/YearHeatmap';
import { DeltaBadge } from '../ui/DeltaBadge';
import { Duration } from '../ui/Duration';
import { EmptyState } from '../ui/EmptyState';
import { Icon } from '../ui/Icon';
import { Metric } from '../ui/Metric';
import { Screen, SectionTitle } from '../ui/Screen';
import { SegmentedControl, type SegmentOption } from '../ui/SegmentedControl';
import { Tap } from '../ui/Tap';
import { Text } from '../ui/Text';
import { Tile } from '../ui/Tile';
import { tr } from '../i18n';

export interface StatsScreenProps {
  onAdd: (date?: DateISO) => void;
}

export function StatsScreen({ onAdd }: StatsScreenProps) {
  const { colors } = useTheme();
  const { records, settings, today, updateSettings, language } = useApp();
  const text = tr().stats;
  const { common } = tr();
  const kindOptions: readonly SegmentOption<PeriodKind>[] = [
    { value: 'week', label: text.week },
    { value: 'month', label: text.month },
    { value: 'year', label: text.year },
  ];
  const sourceOptions: readonly SegmentOption<SourceId>[] = [
    { value: 'manual', label: tr().sources.manual },
    { value: 'watch', label: tr().sources.watch },
  ];
  const demoControls = useDemoControls();

  const [kind, setKind] = useState<PeriodKind>('week');
  const [anchor, setAnchor] = useState<DateISO>(today);
  const [source, setSource] = useState<SourceId>('manual');
  const [selected, setSelected] = useState<number | null>(null);

  const [weekday, setWeekday] = useState<number | null>(null);

  useEffect(() => {
    setSelected(null);
    setWeekday(null);
  }, [kind, anchor, source]);

  const showSourceSwitch = hasSource(records, 'watch');
  const activeSource: SourceId = showSourceSwitch ? source : 'manual';
  const days = useMemo(() => dayValuesFor(records, activeSource), [records, activeSource]);

  const period = useMemo(() => getPeriod(kind, anchor, settings.weekStartsOn), [kind, anchor, settings.weekStartsOn]);
  const stats = useMemo(
    () => computeStats(days, period, { today, goalMinutes: settings.goalMinutes }),
    [days, period, today, settings.goalMinutes, language],
  );

  const current = isCurrentPeriod(period, today);
  const bars = useMemo(() => seriesToBars(stats.series, kind), [stats.series, kind, language]);
  const weekdays = useMemo(() => weekdayBars(stats.weekdayAverages, settings.weekStartsOn), [stats.weekdayAverages, settings.weekStartsOn, language]);
  const insights = useMemo(() => buildInsights(stats), [stats, language]);
  // Сітка «в крапках» є в місяці та році; джерело (мої записи / годинник) те саме, що й у решти статистики.
  const heatmap = useMemo(
    () => (kind !== 'week' ? buildYearHeatmap(days, yearOf(period.start), today, settings.weekStartsOn) : null),
    [kind, days, period.start, today, settings.weekStartsOn],
  );
  // Режим сну (коли лягає, прокидається, скільки засинає) є лише в ручних записів, де користувач вводив часи.
  const timeStats = useMemo(
    () => (activeSource === 'manual' ? computeTimeStats(records, { start: period.start, end: period.end }) : null),
    [activeSource, records, period.start, period.end],
  );
  const readout = selected !== null ? readoutFor(stats.series[selected], kind) : null;
  const dayReadout =
    weekday !== null ? weekdayReadout(stats.weekdayAverages, stats.weekdayCounts, settings.weekStartsOn, weekday) : null;

  const maxBucket = Math.max(0, ...stats.buckets.map((bucket) => bucket.count));
  const bucketRows: HBarRow[] = stats.buckets.map((bucket) => ({
    key: bucket.key,
    label: text.bucket(bucket.label),
    count: bucket.count,
    valueText: bucket.count > 0 ? formatDays(bucket.count) : '—',
    strong: bucket.count > 0 && bucket.count === maxBucket,
    a11y: text.bucketA11y(bucket.label, formatDays(bucket.count)),
  }));

  const changeKind = (next: PeriodKind) => {
    setKind(next);
    setAnchor(today);
  };

  const hasAnyRecords = days.length > 0;
  const std = stats.stdDevMinutes;

  return (
    <Screen title={text.title}>
      <SegmentedControl options={kindOptions} value={kind} onChange={changeKind} />
      {showSourceSwitch ? <SegmentedControl style={{ marginTop: 10 }} options={sourceOptions} value={source} onChange={setSource} /> : null}

      <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 16, marginBottom: 14 }}>
        <Tap
          onPress={() => setAnchor(shiftAnchor(kind, anchor, -1))}
          haptic="selection"
          accessibilityLabel={text.prevPeriod}
          style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}
        >
          <Icon name="chevronLeft" size={22} color={colors.tint} strokeWidth={2.2} />
        </Tap>
        <View style={{ flex: 1, alignItems: 'center' }}>
          <Text variant="headline" accessibilityLiveRegion="polite">
            {periodLabel(period, today)}
          </Text>
          {current ? (
            <Text variant="footnote" color="secondaryLabel">
              {text.current[kind]}
            </Text>
          ) : (
            <Tap onPress={() => setAnchor(today)} hitSlop={8} accessibilityLabel={text.backToToday}>
              <Text variant="footnote" color="tint" style={{ fontFamily: fontFamilies.semibold }}>
                {text.toToday}
              </Text>
            </Tap>
          )}
        </View>
        <Tap
          onPress={() => setAnchor(shiftAnchor(kind, anchor, 1))}
          disabled={!canGoNext(period, today)}
          haptic="selection"
          accessibilityLabel={text.nextPeriod}
          style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}
        >
          <Icon name="chevronRight" size={22} color={colors.tint} strokeWidth={2.2} />
        </Tap>
      </View>

      {stats.loggedDays === 0 ? (
        hasAnyRecords ? (
          <EmptyState
            icon="calendar"
            title={text.emptyPeriod}
            message={text.emptyPeriodText}
          >
            <Button title={common.addRecord} icon="plus" onPress={() => onAdd(stats.period.end < today ? stats.period.end : today)} />
          </EmptyState>
        ) : (
          <EmptyState
            icon="chart"
            title={text.emptyAll}
            message={text.emptyAllText}
          >
            {activeSource === 'manual' ? (
              <>
                <Button title={common.addRecord} icon="plus" onPress={() => onAdd(today)} />
                <Button title={common.seeExample} variant="plain" onPress={demoControls.load} style={{ marginTop: 6 }} />
              </>
            ) : null}
          </EmptyState>
        )
      ) : (
        <>
          <Card padding={20}>
            <Text variant="subhead" color="secondaryLabel">
              {text.average}
            </Text>
            <View style={{ marginTop: 6 }}>
              <Duration minutes={stats.averageMinutes ?? 0} variant="metricXL" />
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', marginTop: 12 }}>
              {stats.deltaMinutes !== null ? (
                <View style={{ marginRight: 10, marginBottom: 4 }}>
                  <DeltaBadge minutes={stats.deltaMinutes} suffix={text.versus[kind]} />
                </View>
              ) : null}
              <Text variant="footnote" color="secondaryLabel" style={{ marginBottom: 4 }}>
                {text.logged(stats.loggedDays, stats.elapsedDays)}
              </Text>
            </View>
          </Card>

          <Card style={{ marginTop: layout.gap }}>
            <View style={{ marginBottom: 12 }}>
              <Text variant="footnote" color="secondaryLabel">
                {readout ? readout.title : kind === 'year' ? text.byMonths : text.byDays}
              </Text>
              <Text variant="title3">
                {readout ? readout.value : stats.averageMinutes !== null ? text.onAverage(formatDuration(stats.averageMinutes)) : '—'}
              </Text>
            </View>
            <BarChart data={bars} goal={settings.goalMinutes} selectedIndex={selected} onSelect={setSelected} />
            <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 8 }}>
              <Svg width={22} height={4} style={{ marginRight: 8 }}>
                <Line x1={0} x2={22} y1={2} y2={2} stroke={colors.chartGoal} strokeWidth={1.5} strokeDasharray="5,4" />
              </Svg>
              <Text variant="footnote" color="secondaryLabel">
                {common.goal(formatDuration(settings.goalMinutes))}
              </Text>
            </View>
          </Card>

          <SectionTitle title={text.summary} />
          <View style={{ flexDirection: 'row' }}>
            <Tile
              style={{ flex: 1, marginRight: layout.gap / 2 }}
              label={text.typical}
              icon="moon"
              value={stats.medianMinutes !== null ? <Duration minutes={stats.medianMinutes} /> : <Text variant="metricM">—</Text>}
              caption={text.median}
            />
            <Tile
              style={{ flex: 1, marginLeft: layout.gap / 2 }}
              label={text.longest}
              icon="sun"
              value={stats.longest ? <Duration minutes={stats.longest.minutes} /> : <Text variant="metricM">—</Text>}
              caption={stats.longest ? formatDayMedium(stats.longest.date) : undefined}
            />
          </View>
          <View style={{ flexDirection: 'row', marginTop: layout.gap }}>
            <Tile
              style={{ flex: 1, marginRight: layout.gap / 2 }}
              label={text.shortest}
              icon="bed"
              value={stats.shortest ? <Duration minutes={stats.shortest.minutes} /> : <Text variant="metricM">—</Text>}
              caption={stats.shortest ? formatDayMedium(stats.shortest.date) : undefined}
            />
            <Tile
              style={{ flex: 1, marginLeft: layout.gap / 2 }}
              label={text.goalTile}
              icon="target"
              value={<Metric value={String(stats.goalMetDays)} unit={text.of(stats.loggedDays)} />}
              caption={stats.goalMetRate !== null ? text.ofNights(formatPercent(stats.goalMetRate)) : undefined}
            />
          </View>
          <View style={{ flexDirection: 'row', marginTop: layout.gap }}>
            <Tile
              style={{ flex: 1, marginRight: layout.gap / 2 }}
              label={text.debt}
              icon="trendDown"
              value={<Duration minutes={stats.sleepDebtMinutes} />}
              caption={text.debtCaption}
            />
            <Tile
              style={{ flex: 1, marginLeft: layout.gap / 2 }}
              label={text.regularity}
              icon="clock"
              value={
                std !== null ? (
                  <Text variant="metricM" numberOfLines={1}>
                    {'±'}
                    <Duration minutes={std} />
                  </Text>
                ) : (
                  <Text variant="metricM" color="tertiaryLabel">
                    —
                  </Text>
                )
              }
              caption={std !== null ? text.deviation : text.need2}
            />
          </View>

          {timeStats && timeStats.nights > 0 ? (
            <>
              <SectionTitle title={text.routine} />
              <View style={{ flexDirection: 'row' }}>
                <Tile
                  style={{ flex: 1, marginRight: layout.gap / 2 }}
                  label={text.bedAt}
                  icon="bed"
                  value={
                    <Text variant="metricM" tabular numberOfLines={1}>
                      {timeStats.avgBed !== null ? formatTimeOfDay(timeStats.avgBed) : '—'}
                    </Text>
                  }
                  caption={timeStats.bedSpread !== null ? text.spread(Math.max(1, Math.round(timeStats.bedSpread))) : text.averageTime}
                />
                <Tile
                  style={{ flex: 1, marginLeft: layout.gap / 2 }}
                  label={text.wakeAt}
                  icon="sun"
                  value={
                    <Text variant="metricM" tabular numberOfLines={1}>
                      {timeStats.avgWake !== null ? formatTimeOfDay(timeStats.avgWake) : '—'}
                    </Text>
                  }
                  caption={text.averageTime}
                />
              </View>
              <View style={{ flexDirection: 'row', marginTop: layout.gap }}>
                <Tile
                  style={{ flex: 1, marginRight: layout.gap / 2 }}
                  label={text.fallAsleep}
                  icon="clock"
                  value={<Duration minutes={timeStats.avgLatency ?? 0} />}
                  caption={
                    timeStats.autoNights > 0
                      ? text.estimated(timeStats.autoNights, timeStats.nights)
                      : text.yourData
                  }
                />
                <Tile
                  style={{ flex: 1, marginLeft: layout.gap / 2 }}
                  label={text.efficiency}
                  icon="target"
                  value={<Text variant="metricM">{timeStats.efficiency !== null ? formatPercent(timeStats.efficiency) : '—'}</Text>}
                  caption={text.withTimes(timeStats.nights)}
                />
              </View>
            </>
          ) : null}

          <SectionTitle title={text.histogram} />
          <Card>
            <Text variant="footnote" color="secondaryLabel" style={{ marginBottom: 8 }}>
              {text.histogramHint}
            </Text>
            <HBars rows={bucketRows} />
          </Card>

          {kind !== 'week' ? (
            <>
              <SectionTitle title={text.weekdays} />
              <Card>
                <View style={{ marginBottom: 12 }}>
                  <Text variant="footnote" color="secondaryLabel">
                    {dayReadout ? dayReadout.title : text.average}
                  </Text>
                  <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' }}>
                    <Text variant="title3">{dayReadout ? dayReadout.value : formatDuration(stats.averageMinutes ?? 0)}</Text>
                    {dayReadout ? null : (
                      <Text variant="footnote" color="secondaryLabel" style={{ marginLeft: 12 }}>
                        {text.pickDay}
                      </Text>
                    )}
                  </View>
                </View>
                <BarChart
                  data={weekdays}
                  goal={settings.goalMinutes}
                  plotHeight={120}
                  showYAxis={false}
                  selectedIndex={weekday}
                  onSelect={setWeekday}
                />
              </Card>
            </>
          ) : null}

          {insights.length > 0 ? (
            <>
              <SectionTitle title={text.insights} />
              <Card>
                {insights.map((line, index) => (
                  <View key={line} style={{ flexDirection: 'row', alignItems: 'flex-start', marginTop: index === 0 ? 0 : 12 }}>
                    <View style={{ marginTop: 1, marginRight: 10 }}>
                      <Icon name="sparkles" size={18} color={colors.tint} />
                    </View>
                    <Text variant="subhead" style={{ flex: 1 }}>
                      {line}
                    </Text>
                  </View>
                ))}
              </Card>
            </>
          ) : null}

          {heatmap && kind === 'month' ? (
            <>
              <SectionTitle title={text.monthDots} />
              <Card padding={18}>
                <MonthHeatmap heatmap={heatmap} month={monthOf(period.start)} weekStartsOn={settings.weekStartsOn} />
              </Card>
            </>
          ) : null}

          {heatmap && kind === 'year' ? (
            <>
              <SectionTitle title={text.yearDots} />
              <Card padding={18}>
                <YearHeatmap
                  heatmap={heatmap}
                  weekStartsOn={settings.weekStartsOn}
                  byMonth={settings.heatByMonth}
                  onByMonthChange={(byMonth) => {
                    updateSettings({ heatByMonth: byMonth }).catch(() => undefined);
                  }}
                />
              </Card>
            </>
          ) : null}
        </>
      )}
    </Screen>
  );
}
