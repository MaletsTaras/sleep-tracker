import { View } from 'react-native';

import { wrapClock } from '../domain/sleepTimes';
import { useTheme } from '../theme/ThemeProvider';
import { fontFamilies } from '../theme/typography';
import { Text } from './Text';
import { WHEEL_ROWS, Wheel } from './Wheel';
import { tr } from '../i18n';

export interface TimePickerProps {
  /** Час доби в хвилинах від півночі (0..1439). */
  minutes: number;
  onChange: (minutes: number) => void;
  /** Що саме обирають («Коли ліг», «Коли прокинувся»): потрібно для озвучення барабанів. */
  label: string;
  itemHeight?: number;
  rows?: number;
}

/** Барабани часу доби «ГГ : ХХ» (24 години), у стилі годинника iOS. */
export function TimePicker({ minutes, onChange, label, itemHeight = 44, rows = WHEEL_ROWS }: TimePickerProps) {
  const { colors } = useTheme();
  const clock = wrapClock(minutes);
  const hours = Math.floor(clock / 60);
  const mins = clock % 60;
  const padY = (itemHeight * (rows - 1)) / 2;

  return (
    <View style={{ height: itemHeight * rows, marginHorizontal: 20 }}>
      <View
        pointerEvents="none"
        style={{ position: 'absolute', left: 0, right: 0, top: padY, height: itemHeight, borderRadius: 14, backgroundColor: colors.fill }}
      />
      <View style={{ flex: 1, flexDirection: 'row' }}>
        <Wheel
          count={24}
          value={hours}
          side="left"
          pad
          label={tr().entry.pickerHours(label)}
          itemHeight={itemHeight}
          rows={rows}
          onChange={(h) => onChange(h * 60 + mins)}
        />
        <Wheel
          count={60}
          value={mins}
          side="right"
          pad
          label={tr().entry.pickerMinutes(label)}
          itemHeight={itemHeight}
          rows={rows}
          onChange={(m) => onChange(hours * 60 + m)}
        />
      </View>
      <View
        pointerEvents="none"
        style={{ position: 'absolute', left: 0, right: 0, top: padY, height: itemHeight, alignItems: 'center', justifyContent: 'center' }}
      >
        <Text variant="title2" style={{ fontFamily: fontFamilies.bold }}>
          :
        </Text>
      </View>
    </View>
  );
}
