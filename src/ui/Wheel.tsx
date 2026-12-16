import { useEffect, useRef, useState } from 'react';
import { ScrollView, View, type NativeScrollEvent, type NativeSyntheticEvent } from 'react-native';

import { fontFamilies } from '../theme/typography';
import { selectionHaptic } from './haptics';
import { Text } from './Text';

/** Скільки рядків видно в барабані за замовчуванням. */
export const WHEEL_ROWS = 5;

/**
 * Пара «число — підпис» стоїть по центру свого стовпця, тому обидва барабани
 * симетричні відносно середини смуги вибору: число вирівняно праворуч до центра, підпис — одразу за ним.
 */
const NUM_W = 38;
const UNIT_GAP = 6;
const UNIT_W = 34;
const GROUP_W = NUM_W + UNIT_GAP + UNIT_W;
/** Відступ числа від середини, коли між двома барабанами стоїть двокрапка (час доби). */
const COLON_HALF = 12;

export interface WheelProps {
  count: number;
  value: number;
  /** Підпис поруч із числом («год», «хв»). Без нього число притиснуто до середини пари барабанів (як у часі доби). */
  unit?: string;
  /** З якого боку від середини стоїть цей барабан, коли підпису немає: «left» — ліворуч (години), «right» — праворуч (хвилини). */
  side?: 'left' | 'right';
  label: string;
  pad?: boolean;
  itemHeight: number;
  rows?: number;
  onChange: (value: number) => void;
}

export function Wheel({ count, value, unit, side = 'left', label, pad, itemHeight, rows = WHEEL_ROWS, onChange }: WheelProps) {
  const ref = useRef<ScrollView>(null);
  const ready = useRef(false);
  /** Індекс, який барабан зараз показує. */
  const shown = useRef(value);
  /** Куди барабан їде програмно (кнопки швидкого вибору, зміна дати); під час руху події прокрутки ігноруємо. */
  const travelTo = useRef<number | null>(null);
  const [active, setActive] = useState(value);
  const padY = (itemHeight * (rows - 1)) / 2;

  useEffect(() => {
    if (!ready.current || value === shown.current) return undefined;
    shown.current = value;
    travelTo.current = value;
    setActive(value);
    ref.current?.scrollTo({ y: value * itemHeight, animated: true });
    const release = setTimeout(() => {
      if (travelTo.current === value) travelTo.current = null;
    }, 700);
    return () => clearTimeout(release);
  }, [value, itemHeight]);

  const onScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    if (!ready.current) return;
    const index = Math.min(count - 1, Math.max(0, Math.round(event.nativeEvent.contentOffset.y / itemHeight)));
    if (travelTo.current !== null) {
      if (index === travelTo.current) travelTo.current = null;
      return;
    }
    if (index !== shown.current) {
      shown.current = index;
      setActive(index);
      selectionHaptic();
      onChange(index);
    }
  };

  const step = (delta: number) => {
    const next = Math.min(count - 1, Math.max(0, shown.current + delta));
    if (next !== shown.current) onChange(next);
  };

  return (
    <View
      style={{ flex: 1 }}
      accessible
      accessibilityRole="adjustable"
      accessibilityLabel={label}
      accessibilityValue={{ text: unit ? `${value} ${unit}` : String(value) }}
      accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
      onAccessibilityAction={(event) => step(event.nativeEvent.actionName === 'increment' ? 1 : -1)}
    >
      <ScrollView
        ref={ref}
        showsVerticalScrollIndicator={false}
        overScrollMode="never"
        bounces={false}
        decelerationRate="fast"
        snapToInterval={itemHeight}
        snapToAlignment="start"
        scrollEventThrottle={16}
        onScroll={onScroll}
        onContentSizeChange={() => {
          if (ready.current) return;
          ready.current = true;
          ref.current?.scrollTo({ y: shown.current * itemHeight, animated: false });
        }}
        contentContainerStyle={{ paddingVertical: padY }}
      >
        {Array.from({ length: count }, (_, index) => {
          const distance = Math.abs(index - active);
          const opacity = distance === 0 ? 1 : distance === 1 ? 0.55 : distance === 2 ? 0.28 : 0.14;
          return (
            <View key={index} style={{ height: itemHeight, justifyContent: 'center', alignItems: 'center' }}>
              <View
                style={
                  unit
                    ? { width: GROUP_W, paddingRight: UNIT_GAP + UNIT_W, alignItems: 'flex-end' }
                    : { width: '100%', paddingHorizontal: COLON_HALF, alignItems: side === 'left' ? 'flex-end' : 'flex-start' }
                }
              >
                <Text
                  variant="title2"
                  tabular
                  numberOfLines={1}
                  style={{ opacity, fontFamily: distance === 0 ? fontFamilies.bold : fontFamilies.medium }}
                >
                  {pad ? String(index).padStart(2, '0') : String(index)}
                </Text>
              </View>
            </View>
          );
        })}
      </ScrollView>
      {unit ? (
        <View
          pointerEvents="none"
          style={{ position: 'absolute', left: 0, right: 0, top: padY, height: itemHeight, alignItems: 'center', justifyContent: 'center' }}
        >
          <View style={{ width: GROUP_W, paddingLeft: NUM_W + UNIT_GAP }}>
            <Text variant="callout" color="secondaryLabel" numberOfLines={1} style={{ fontFamily: fontFamilies.medium }}>
              {unit}
            </Text>
          </View>
        </View>
      ) : null}
    </View>
  );
}
