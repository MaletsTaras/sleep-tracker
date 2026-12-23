import { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Pressable, View, type GestureResponderEvent, type LayoutChangeEvent } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { MONTHS_TINY, WEEKDAYS_SHORT, formatDayMedium, formatDuration, plural } from '../../domain/format';
import { HEAT_LABELS, HEAT_LEVELS, cellAt, type HeatCell, type Heatmap } from '../../domain/heatmap';
import type { WeekStart } from '../../domain/types';
import { useTheme } from '../../theme/ThemeProvider';
import { fontFamilies } from '../../theme/typography';
import { selectionHaptic } from '../haptics';
import { springs, useReduceMotion } from '../motion';
import { Text } from '../Text';
import { useGrow } from '../useGrow';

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
/**
 * Рік сіткою дуже високий, а Android не малює надто великі картинки,
 * тому її зібрано з кількох полотен по стільки тижнів.
 */
const WEEKS_PER_CANVAS = 9;

export interface YearHeatmapProps {
  heatmap: Heatmap;
  weekStartsOn: WeekStart;
}

interface CanvasPaths {
  weeks: number;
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
function buildCanvases(heatmap: Heatmap): CanvasPaths[] {
  const canvases: CanvasPaths[] = [];
  for (let start = 0; start < heatmap.weeks; start += WEEKS_PER_CANVAS) {
    canvases.push({
      weeks: Math.min(WEEKS_PER_CANVAS, heatmap.weeks - start),
      levels: Array.from({ length: HEAT_LEVELS }, () => ''),
      empty: '',
      future: '',
    });
  }
  for (const cell of heatmap.cells) {
    const canvas = canvases[Math.floor(cell.week / WEEKS_PER_CANVAS)];
    const shape = roundedSquare(cell.day * PITCH, (cell.week % WEEKS_PER_CANVAS) * PITCH);
    if (cell.future) canvas.future += shape;
    else if (cell.level === null) canvas.empty += shape;
    else canvas.levels[cell.level] += shape;
  }
  return canvases;
}

/** Квадратик легенди й виноски. */
function Swatch({ color }: { color: string }) {
  return <View style={{ width: 10, height: 10, borderRadius: 3, backgroundColor: color }} />;
}

/**
 * «Рік у крапках»: кожна ніч року — квадратик, колір — тривалість сну.
 * Рядок — тиждень (дні зліва направо), тижні йдуть униз і гортаються разом зі сторінкою.
 * Торкніться квадратика, щоб побачити дату й тривалість.
 */
export function YearHeatmap({ heatmap, weekStartsOn }: YearHeatmapProps) {
  const { colors } = useTheme();
  const grow = useGrow(80);
  const [width, setWidth] = useState(0);
  const [selected, setSelected] = useState<HeatCell | null>(null);

  // Нові дані (інший рік чи джерело) — починаємо без вибраної ночі.
  useEffect(() => setSelected(null), [heatmap]);

  const canvases = useMemo(() => buildCanvases(heatmap), [heatmap]);
  const gridHeight = heatmap.weeks * PITCH - GAP;
  // Сітка стоїть по центру, але лишає місце для виноски праворуч.
  const gridLeft = Math.max(MONTH_W, Math.min((width - GRID_W) / 2, width - GRID_W - CALLOUT_GAP - CALLOUT_W));

  const pick = (event: GestureResponderEvent) => {
    const { locationX, locationY } = event.nativeEvent;
    const cell = cellAt(heatmap, Math.floor(locationY / PITCH), Math.floor(locationX / PITCH));
    if (cell) selectionHaptic();
    setSelected(cell);
  };

  const weekdayLabel = (day: number) => WEEKDAYS_SHORT[(day + (weekStartsOn === 0 ? 6 : 0)) % 7];
  // Над вузькими стовпцями всі сім підписів не вміщуються — лишаємо через один.
  const labeledDays = PITCH >= 18 ? [0, 1, 2, 3, 4, 5, 6] : [0, 2, 4, 6];

  const value = selected
    ? selected.minutes !== null
      ? formatDuration(selected.minutes)
      : selected.future
        ? 'ще не настав'
        : 'немає запису'
    : '';

  const nightsWord = plural(heatmap.nights, 'ніч', 'ночі', 'ночей');
  const summary = HEAT_LABELS.map((label, level) => `${label} год — ${heatmap.levelCounts[level]}`).join('; ');

  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={`Рік у крапках, ${heatmap.year}. Записано ${heatmap.nights} ${nightsWord}. ${summary}.`}
      onLayout={(event: LayoutChangeEvent) => setWidth(event.nativeEvent.layout.width)}
    >
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between' }}>
        <Text variant="metricL" tabular>
          {String(heatmap.year)}
        </Text>
        <Text variant="subhead" color="secondaryLabel" style={{ marginBottom: 6 }}>
          {`${heatmap.nights} ${nightsWord}`}
        </Text>
      </View>

      <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', marginTop: 10 }}>
        {HEAT_LABELS.map((label, level) => (
          <View key={label} style={{ flexDirection: 'row', alignItems: 'center', marginRight: 12 }}>
            <Swatch color={colors.heat[level]} />
            <Text variant="caption" color="secondaryLabel" tabular style={{ marginLeft: 5, fontSize: 11 }}>
              {label}
            </Text>
          </View>
        ))}
        <Text variant="caption" color="secondaryLabel" style={{ fontSize: 11 }}>
          год
        </Text>
      </View>
      <Text variant="footnote" color="secondaryLabel" style={{ marginTop: 8 }}>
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
                {weekdayLabel(day)}
              </Text>
            ))}
          </View>

          <View style={{ height: gridHeight }}>
            {heatmap.months.map((item) => (
              <Text
                key={item.month}
                variant="caption"
                color="secondaryLabel"
                numberOfLines={1}
                style={{ position: 'absolute', left: gridLeft - MONTH_W, top: item.week * PITCH + CELL / 2 - 7, fontSize: 10, lineHeight: 14 }}
              >
                {MONTHS_TINY[item.month - 1]}
              </Text>
            ))}

            <Animated.View pointerEvents="none" style={{ position: 'absolute', left: gridLeft, top: 0, width: GRID_W, opacity: grow }}>
              {canvases.map((canvas, index) => (
                <View key={index} style={{ height: canvas.weeks * PITCH }}>
                  <Svg width={GRID_W} height={canvas.weeks * PITCH}>
                    {canvas.future ? <Path d={canvas.future} fill={colors.fill} opacity={0.45} /> : null}
                    {canvas.empty ? <Path d={canvas.empty} fill={colors.fill} /> : null}
                    {canvas.levels.map((d, level) => (d ? <Path key={level} d={d} fill={colors.heat[level]} /> : null))}
                  </Svg>
                </View>
              ))}
            </Animated.View>

            <SelectionRing cell={selected} left={gridLeft} color={colors.label} />

            {/* Прозорий шар зверху ловить лише дотики: проведення пальцем гортає сторінку. */}
            <Pressable onPress={pick} style={{ position: 'absolute', left: gridLeft, top: 0, width: GRID_W, height: gridHeight }} />

            {selected ? (
              <View
                pointerEvents="none"
                accessibilityLiveRegion="polite"
                style={{
                  position: 'absolute',
                  left: Math.min(gridLeft + GRID_W + CALLOUT_GAP, width - CALLOUT_W),
                  top: Math.max(0, Math.min(selected.week * PITCH + CELL / 2 - CALLOUT_H / 2, gridHeight - CALLOUT_H)),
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
                    <Swatch color={selected.level !== null ? colors.heat[selected.level] : colors.fill} />
                  </View>
                  <Text variant="caption" color="secondaryLabel" numberOfLines={1}>
                    {formatDayMedium(selected.date)}
                  </Text>
                </View>
                <Text variant="subhead" numberOfLines={1} style={{ marginTop: 2, fontFamily: fontFamilies.semibold }}>
                  {value}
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
  cell: HeatCell | null;
  /** Відступ сітки від лівого краю. */
  left: number;
  color: string;
}

/** Рамка навколо вибраного квадратика: пружно перелітає від одного до іншого, а не стрибає. */
function SelectionRing({ cell, left, color }: SelectionRingProps) {
  const reduceMotion = useReduceMotion();
  const x = useRef(new Animated.Value(0)).current;
  const y = useRef(new Animated.Value(0)).current;
  const show = useRef(new Animated.Value(0)).current;
  const placed = useRef(false);
  const size = CELL + 6;

  useEffect(() => {
    if (!cell) {
      Animated.timing(show, { toValue: 0, duration: 120, useNativeDriver: true }).start(() => {
        placed.current = false;
      });
      return;
    }
    const tx = left + cell.day * PITCH - 3;
    const ty = cell.week * PITCH - 3;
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
  }, [cell, left, reduceMotion, x, y, show]);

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
