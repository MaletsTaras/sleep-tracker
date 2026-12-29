/** Спільне для «Року в крапках» і «Місяця в крапках»: квадратик, легенда, колір цифри, підпис ночі. */
import { View } from 'react-native';

import { formatDuration } from '../../domain/format';
import { HEAT_LABELS, type HeatCell } from '../../domain/heatmap';
import type { WeekStart } from '../../domain/types';
import { useTheme } from '../../theme/ThemeProvider';
import { Text } from '../Text';
import { tr } from '../../i18n';

/** Колір цифри поверх квадратика кожної групи: на жовтому й зеленому білий погано читається. */
export const HEAT_INK = ['#FFFFFF', '#000000', '#000000', '#000000', '#FFFFFF'] as const;

export function Swatch({ color }: { color: string }) {
  return <View style={{ width: 10, height: 10, borderRadius: 3, backgroundColor: color }} />;
}

export function HeatLegend() {
  const { colors } = useTheme();
  return (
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
        {tr().heat.hoursUnit}
      </Text>
    </View>
  );
}

/** Підпис стовпця `day` (0..6) з урахуванням того, з якого дня починається тиждень. */
export function weekdayLabel(day: number, weekStartsOn: WeekStart): string {
  return tr().dates.weekdaysShort[(day + (weekStartsOn === 0 ? 6 : 0)) % 7];
}

/** Що написати про вибрану ніч. */
export function nightValue(cell: HeatCell): string {
  if (cell.minutes !== null) return formatDuration(cell.minutes);
  return cell.future ? tr().heat.future : tr().heat.none;
}
