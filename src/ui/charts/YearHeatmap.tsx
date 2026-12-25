import { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Pressable, View, type GestureResponderEvent, type LayoutChangeEvent } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { MONTHS_TINY, formatDayMedium, plural } from '../../domain/format';
import { HEAT_LABELS, HEAT_LEVELS, layoutHeatmap, type HeatLayout, type Heatmap, type PlacedCell } from '../../domain/heatmap';
import type { WeekStart } from '../../domain/types';
import { useTheme } from '../../theme/ThemeProvider';
import { fontFamilies } from '../../theme/typography';
import { selectionHaptic } from '../haptics';
import { springs, useReduceMotion } from '../motion';
import { SegmentedControl, type SegmentOption } from '../SegmentedControl';
import { Text } from '../Text';
import { useGrow } from '../useGrow';
import { HeatLegend, nightValue, Swatch, weekdayLabel } from './heatShared';

/** Сторона квадратика однієї ночі. Менший варіант, якщо великий не сподобається, — 10. */
const CELL = 22;
const GAP = CELL >= 16 ? 3 : 2;
const PITCH = CELL + GAP;
const RADIUS = Math.round(CELL * 0.27);
const GRID_W = 7 * PITCH - GAP;
/** Колонка з назвами місяців ліворуч від сітки. */
const MONTH_W = 30;
/** Виноска з датою праворуч від сітки. */
const CALLOUT_W = 112;
const CALLOUT_H = 52;
const CALLOUT_GAP = 10;
/** Додатковий проміжок між місяцями в режимі «По місяцях». */
const MONTH_GAP = 14;

const MODE_OPTIONS: readonly SegmentOption<'solid' | 'months'>[] = [
  { value: 'solid', label: 'Суцільно' },
  { value: 'months', label: 'По місяцях' },
];
/**
 * Рік сіткою дуже високий, а Android не малює надто великі картинки,
 * тому її зібрано з кількох полотен по стільки тижнів.
 */
const WEEKS_PER_CANVAS = 9;

export interface YearHeatmapProps {
  heatmap: Heatmap;
  weekStartsOn: WeekStart;
  /** Кожен місяць починається з нового рядка. */
  byMonth: boolean;
  onByMonthChange: (byMonth: boolean) => void;
}

interface Canvas {
  top: number;
  height: number;
  levels: string[];
  empty: string;
  future: string;
}

function roundedSquare(x: number, y: number): string {
  const side = CELL - RADIUS * 2;
  const arc = (dx: number, dy: number) => `a${RADIUS} ${RADIUS} 0 0 1 ${dx} ${dy}`;
  return `M${x + RADIUS} ${y}h${side}${arc(RADIUS, RADIUS)}v${side}${arc(-RADIUS, RADIUS)}h${-side}${arc(-RADIUS, -RADIUS)}v${-side}${arc(RADIUS, -RADIUS)}z`;
}

/** Квадратики одного кольору в межах полотна зібрано в один контур: сотні елементів малюються як кілька. */
function buildCanvases(layout: HeatLayout, lineTop: readonly number[], gridHeight: number): Canvas[] {
  const canvases: Canvas[] = [];
  for (let start = 0; start < lineTop.length; start += WEEKS_PER_CANVAS) {
    const top = lineTop[start];
    const bottom = lineTop[start + WEEKS_PER_CANVAS] ?? gridHeight;
    canvases.push({ top, height: bottom - top, levels: Array.from({ length: HEAT_LEVELS }, () => ''), empty: '', future: '' });
  }
  for (const { cell, line } of layout.cells) {
    const canvas = canvases[Math.floor(line / WEEKS_PER_CANVAS)];
    const shape = roundedSquare(cell.day * PITCH, lineTop[line] - canvas.top);
    if (cell.future) canvas.future += shape;
    else if (cell.level === null) canvas.empty += shape;
    else canvas.levels[cell.level] += shape;
  }
  return canvases;
}

/**
 * «Рік у крапках»: кожна ніч року — квадратик, колір — тривалість сну.
 * Рядок — тиждень (дні зліва направо), тижні йдуть униз і гортаються разом зі сторінкою.
 * Торкніться квадратика, щоб побачити дату й тривалість.
 */
export function YearHeatmap({ heatmap, weekStartsOn, byMonth, onByMonthChange }: YearHeatmapProps) {
  const { colors } = useTheme();
  const grow = useGrow(80);
  const [width, setWidth] = useState(0);
  const [selectedDate, setSelectedDate] = useState<string | null>(null);

  // Нові дані (інший рік чи джерело) — починаємо без вибраної ночі.
  useEffect(() => setSelectedDate(null), [heatmap]);

  const layout = useMemo(() => layoutHeatmap(heatmap, byMonth), [heatmap, byMonth]);
  const lineTop = useMemo(() => layout.lineBlocks.map((block, line) => line * PITCH + block * MONTH_GAP), [layout]);
  const gridHeight = lineTop[lineTop.length - 1] + CELL;
  const canvases = useMemo(() => buildCanvases(layout, lineTop, gridHeight), [layout, lineTop, gridHeight]);
  const places = useMemo(() => {
    const byPosition = new Map<number, PlacedCell>();
    const byDate = new Map<string, PlacedCell>();
    for (const placed of layout.cells) {
      byPosition.set(placed.line * 7 + placed.cell.day, placed);
      byDate.set(placed.cell.date, placed);
    }
    return { byPosition, byDate };
  }, [layout]);
  const selected = selectedDate ? (places.byDate.get(selectedDate) ?? null) : null;
  // Сітка стоїть по центру, але лишає місце для виноски праворуч.
  const gridLeft = Math.max(MONTH_W, Math.min((width - GRID_W) / 2, width - GRID_W - CALLOUT_GAP - CALLOUT_W));

  const pick = (event: GestureResponderEvent) => {
    const { locationX, locationY } = event.nativeEvent;
    const line = lineTop.findIndex((top) => locationY >= top && locationY < top + PITCH);
    const placed = line < 0 ? undefined : places.byPosition.get(line * 7 + Math.min(6, Math.floor(locationX / PITCH)));
    if (placed) selectionHaptic();
    setSelectedDate(placed?.cell.date ?? null);
  };

  // Над вузькими стовпцями всі сім підписів не вміщуються — лишаємо через один.
  const labeledDays = PITCH >= 18 ? [0, 1, 2, 3, 4, 5, 6] : [0, 2, 4, 6];

  const nightsWord = plural(heatmap.nights, 'ніч', 'ночі', 'ночей');
  const summary = HEAT_LABELS.map((label, level) => `${label} год — ${heatmap.levelCounts[level]}`).join('; ');

  return (
    <View onLayout={(event: LayoutChangeEvent) => setWidth(event.nativeEvent.layout.width)}>
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between' }}>
        <Text variant="metricL" tabular>
          {String(heatmap.year)}
        </Text>
        <Text variant="subhead" color="secondaryLabel" style={{ marginBottom: 6 }}>
          {`${heatmap.nights} ${nightsWord}`}
        </Text>
      </View>

      <HeatLegend />
      <SegmentedControl
        style={{ marginTop: 12 }}
        options={MODE_OPTIONS}
        value={byMonth ? 'months' : 'solid'}
        onChange={(mode) => onByMonthChange(mode === 'months')}
      />
      <Text variant="footnote" color="secondaryLabel" style={{ marginTop: 10 }}>
        Торкніться квадратика, щоб побачити ніч
      </Text>

      {width > 0 ? (
        <>
          <View style={{ height: 16, marginTop: 12, marginBottom: 4 }} pointerEvents="none">
            {labeledDays.map((day) => (
              <Text
                key={day}
                variant="caption"
                color="secondaryLabel"
                numberOfLines={1}
                align="center"
                style={{ position: 'absolute', left: gridLeft + day * PITCH - 4, top: 0, width: CELL + 8, fontSize: 10, lineHeight: 14 }}
              >
                {weekdayLabel(day, weekStartsOn)}
              </Text>
            ))}
          </View>

          <View
            accessible
            accessibilityRole="image"
            accessibilityLabel={`Рік у крапках, ${heatmap.year}. Записано ${heatmap.nights} ${nightsWord}. ${summary}.`}
            style={{ height: gridHeight }}
          >
            {layout.labels.map((item) => (
              <Text
                key={item.month}
                variant="caption"
                color="secondaryLabel"
                numberOfLines={1}
                style={{ position: 'absolute', left: gridLeft - MONTH_W, top: lineTop[item.line] + CELL / 2 - 7, fontSize: 10, lineHeight: 14 }}
              >
                {MONTHS_TINY[item.month - 1]}
              </Text>
            ))}

            <Animated.View pointerEvents="none" style={{ position: 'absolute', left: gridLeft, top: 0, width: GRID_W, opacity: grow }}>
              {canvases.map((canvas, index) => (
                <View key={index} style={{ height: canvas.height }}>
                  <Svg width={GRID_W} height={canvas.height}>
                    {canvas.future ? <Path d={canvas.future} fill={colors.fill} opacity={0.45} /> : null}
                    {canvas.empty ? <Path d={canvas.empty} fill={colors.fill} /> : null}
                    {canvas.levels.map((d, level) => (d ? <Path key={level} d={d} fill={colors.heat[level]} /> : null))}
                  </Svg>
                </View>
              ))}
            </Animated.View>

            <SelectionRing
              position={selected ? { x: gridLeft + selected.cell.day * PITCH, y: lineTop[selected.line] } : null}
              color={colors.label}
            />

            {/* Прозорий шар зверху ловить лише дотики: проведення пальцем гортає сторінку. */}
            <Pressable onPress={pick} style={{ position: 'absolute', left: gridLeft, top: 0, width: GRID_W, height: gridHeight }} />

            {selected ? (
              <View
                pointerEvents="none"
                accessibilityLiveRegion="polite"
                style={{
                  position: 'absolute',
                  left: Math.min(gridLeft + GRID_W + CALLOUT_GAP, width - CALLOUT_W),
                  top: Math.max(0, Math.min(lineTop[selected.line] + CELL / 2 - CALLOUT_H / 2, gridHeight - CALLOUT_H)),
                  width: CALLOUT_W,
                  height: CALLOUT_H,
                  borderRadius: 12,
                  paddingHorizontal: 10,
                  justifyContent: 'center',
                  backgroundColor: colors.card,
                  borderWidth: 1,
                  borderColor: colors.separator,
                }}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <View style={{ marginRight: 5 }}>
                    <Swatch color={selected.cell.level !== null ? colors.heat[selected.cell.level] : colors.fill} />
                  </View>
                  <Text variant="caption" color="secondaryLabel" numberOfLines={1}>
                    {formatDayMedium(selected.cell.date)}
                  </Text>
                </View>
                <Text variant="subhead" numberOfLines={1} style={{ marginTop: 2, fontFamily: fontFamilies.semibold }}>
                  {nightValue(selected.cell)}
                </Text>
              </View>
            ) : null}
          </View>
        </>
      ) : null}
    </View>
  );
}

interface SelectionRingProps {
  /** Лівий верхній кут вибраного квадратика або null. */
  position: { x: number; y: number } | null;
  color: string;
}

/** Рамка навколо вибраного квадратика: пружно перелітає від одного до іншого, а не стрибає. */
function SelectionRing({ position, color }: SelectionRingProps) {
  const reduceMotion = useReduceMotion();
  const x = useRef(new Animated.Value(0)).current;
  const y = useRef(new Animated.Value(0)).current;
  const show = useRef(new Animated.Value(0)).current;
  const placed = useRef(false);
  const size = CELL + 6;
  const left = position?.x;
  const top = position?.y;

  useEffect(() => {
    if (left === undefined || top === undefined) {
      Animated.timing(show, { toValue: 0, duration: 120, useNativeDriver: true }).start(() => {
        placed.current = false;
      });
      return;
    }
    const tx = left - 3;
    const ty = top - 3;
    if (!placed.current || reduceMotion) {
      x.setValue(tx);
      y.setValue(ty);
      placed.current = true;
    } else {
      Animated.parallel([
        Animated.spring(x, { toValue: tx, ...springs.press, useNativeDriver: true }),
        Animated.spring(y, { toValue: ty, ...springs.press, useNativeDriver: true }),
      ]).start();
    }
    Animated.spring(show, { toValue: 1, ...springs.press, useNativeDriver: true }).start();
  }, [left, top, reduceMotion, x, y, show]);

  const scale = useMemo(() => show.interpolate({ inputRange: [0, 1], outputRange: [0.5, 1] }), [show]);

  return (
    <Animated.View
      pointerEvents="none"
      style={{
        position: 'absolute',
        left: 0,
        top: 0,
        width: size,
        height: size,
        borderRadius: RADIUS + 3,
        borderWidth: 2,
        borderColor: color,
        opacity: show,
        transform: [{ translateX: x }, { translateY: y }, { scale }],
      }}
    />
  );
}
