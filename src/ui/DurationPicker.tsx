import { View } from 'react-native';

import { useTheme } from '../theme/ThemeProvider';
import { WHEEL_ROWS, Wheel } from './Wheel';
import { tr } from '../i18n';

export interface DurationPickerProps {
  /** Тривалість у хвилинах (0..1439). */
  minutes: number;
  onChange: (minutes: number) => void;
  itemHeight?: number;
}

/** Два барабани, як у годиннику iOS: години (0–23) і хвилини (0–59). Кожна зупинка дає легку вібрацію. */
export function DurationPicker({ minutes, onChange, itemHeight = 44 }: DurationPickerProps) {
  const { colors } = useTheme();
  const clamped = Math.min(1439, Math.max(0, Math.round(minutes)));
  const hours = Math.floor(clamped / 60);
  const mins = clamped % 60;
  const padY = (itemHeight * (WHEEL_ROWS - 1)) / 2;

  return (
    <View style={{ height: itemHeight * WHEEL_ROWS, marginHorizontal: 20 }}>
      <View
        pointerEvents="none"
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          top: padY,
          height: itemHeight,
          borderRadius: 14,
          backgroundColor: colors.fill,
        }}
      />
      <View style={{ flex: 1, flexDirection: 'row' }}>
        <Wheel count={24} value={hours} unit={tr().units.h} label={tr().entry.hours} itemHeight={itemHeight} onChange={(h) => onChange(h * 60 + mins)} />
        <Wheel count={60} value={mins} unit={tr().units.min} label={tr().entry.minutes} pad itemHeight={itemHeight} onChange={(m) => onChange(hours * 60 + m)} />
      </View>
    </View>
  );
}
