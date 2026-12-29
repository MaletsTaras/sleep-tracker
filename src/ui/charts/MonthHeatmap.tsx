import { useEffect, useState } from 'react';
import { Pressable, View, type LayoutChangeEvent } from 'react-native';

import { dayOf } from '../../domain/dates';
import { formatDayMedium } from '../../domain/format';
import { monthCells, type HeatCell, type Heatmap } from '../../domain/heatmap';
import type { WeekStart } from '../../domain/types';
import { useTheme } from '../../theme/ThemeProvider';
import { fontFamilies } from '../../theme/typography';
import { selectionHaptic } from '../haptics';
import { Text } from '../Text';
import { HEAT_INK, HeatLegend, nightValue, Swatch, weekdayLabel } from './heatShared';
import { tr } from '../../i18n';

const GAP = 6;
const MAX_CELL = 40;

export interface MonthHeatmapProps {
  heatmap: Heatmap;
  /** 1..12. */
  month: number;
  weekStartsOn: WeekStart;
}

/** «Місяць у крапках»: та сама сітка, що й у році, але для одного місяця й з числами. */
export function MonthHeatmap({ heatmap, month, weekStartsOn }: MonthHeatmapProps) {
  const { colors } = useTheme();
  const [width, setWidth] = useState(0);
  const [selected, setSelected] = useState<HeatCell | null>(null);

  // Інший місяць чи джерело — починаємо без вибраної ночі.
  useEffect(() => setSelected(null), [heatmap, month]);

  const cells = monthCells(heatmap, month);
  const firstWeek = cells[0].week;
  const size = Math.max(0, Math.min(MAX_CELL, Math.floor((width - GAP * 6) / 7)));
  const gridWidth = size * 7 + GAP * 6;
  const rows = cells[cells.length - 1].week - firstWeek + 1;

  return (
    <View onLayout={(event: LayoutChangeEvent) => setWidth(event.nativeEvent.layout.width)}>
      {size > 0 ? (
        <View style={{ width: gridWidth, alignSelf: 'center' }}>
          <View style={{ flexDirection: 'row', marginBottom: 8 }}>
            {[0, 1, 2, 3, 4, 5, 6].map((day) => (
              <Text
                key={day}
                variant="caption"
                color="secondaryLabel"
                numberOfLines={1}
                align="center"
                style={{ width: size, marginLeft: day === 0 ? 0 : GAP, fontSize: 11 }}
              >
                {weekdayLabel(day, weekStartsOn)}
              </Text>
            ))}
          </View>
          <View style={{ height: rows * (size + GAP) - GAP }}>
            {cells.map((cell) => {
              const active = selected?.date === cell.date;
              return (
                <Pressable
                  key={cell.date}
                  accessibilityRole="button"
                  accessibilityLabel={`${formatDayMedium(cell.date)}: ${nightValue(cell)}`}
                  accessibilityState={{ selected: active }}
                  onPress={() => {
                    selectionHaptic();
                    setSelected(cell);
                  }}
                  style={{
                    position: 'absolute',
                    left: cell.day * (size + GAP),
                    top: (cell.week - firstWeek) * (size + GAP),
                    width: size,
                    height: size,
                    borderRadius: Math.round(size * 0.27),
                    alignItems: 'center',
                    justifyContent: 'center',
                    borderWidth: 2,
                    borderColor: active ? colors.label : 'transparent',
                    backgroundColor: cell.level !== null ? colors.heat[cell.level] : colors.fill,
                    opacity: cell.future ? 0.45 : 1,
                  }}
                >
                  <Text
                    variant="footnote"
                    tabular
                    color="secondaryLabel"
                    style={[{ fontFamily: fontFamilies.semibold }, cell.level !== null && { color: HEAT_INK[cell.level] }]}
                  >
                    {String(dayOf(cell.date))}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      ) : null}

      <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 14, minHeight: 20 }}>
        {selected ? (
          <View style={{ marginRight: 8 }}>
            <Swatch color={selected.level !== null ? colors.heat[selected.level] : colors.fill} />
          </View>
        ) : null}
        <Text
          variant="subhead"
          color={selected ? 'label' : 'secondaryLabel'}
          numberOfLines={1}
          accessibilityLiveRegion="polite"
          style={{ flex: 1, fontFamily: selected ? fontFamilies.semibold : fontFamilies.regular }}
        >
          {selected ? `${formatDayMedium(selected.date)} · ${nightValue(selected)}` : tr().heat.tapDay}
        </Text>
      </View>
      <HeatLegend />
    </View>
  );
}
