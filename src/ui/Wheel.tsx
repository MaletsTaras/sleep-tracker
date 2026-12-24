import { memo, useEffect, useRef, useState } from 'react';
import { ScrollView, View, type NativeScrollEvent, type NativeSyntheticEvent } from 'react-native';

import { cyclicDistance, homeIndex, nearestIndex, wheelLength, wrapIndex } from '../domain/wheel';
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
/** Пауза без подій прокрутки, після якої вважаємо, що барабан зупинився. */
const SETTLE_MS = 160;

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

interface RowProps {
  text: string;
  /** Відстань від вибраного числа: 0 — вибране, далі дедалі блідіші. */
  distance: number;
  itemHeight: number;
  hasUnit: boolean;
  side: 'left' | 'right';
}

/** Рядки повторюються кількома колами, тож перемальовуємо лише ті, що змінили яскравість. */
const Row = memo(function Row({ text, distance, itemHeight, hasUnit, side }: RowProps) {
  const opacity = distance === 0 ? 1 : distance === 1 ? 0.55 : distance === 2 ? 0.28 : 0.14;
  return (
    <Text
      variant="title2"
      tabular
      numberOfLines={1}
      style={[
        { height: itemHeight, lineHeight: itemHeight, opacity, fontFamily: distance === 0 ? fontFamilies.bold : fontFamilies.medium },
        hasUnit
          ? { width: GROUP_W, alignSelf: 'center', paddingRight: UNIT_GAP + UNIT_W, textAlign: 'right' }
          : { paddingHorizontal: COLON_HALF, textAlign: side === 'left' ? 'right' : 'left' },
      ]}
    >
      {text}
    </Text>
  );
});

/** Барабан, що крутиться по колу: після останнього значення знову йде перше. */
export function Wheel({ count, value, unit, side = 'left', label, pad, itemHeight, rows = WHEEL_ROWS, onChange }: WheelProps) {
  const ref = useRef<ScrollView>(null);
  const ready = useRef(false);
  /** Рядок списку, який барабан зараз показує (значення — його остача від `count`). */
  const shown = useRef(homeIndex(value, count));
  /** Куди барабан їде програмно (кнопки швидкого вибору, зміна дати); під час руху події прокрутки ігноруємо. */
  const travelTo = useRef<number | null>(null);
  const dragging = useRef(false);
  /** Останнє положення прокрутки: за ним видно, чи барабан не зупинився між числами. */
  const offset = useRef(shown.current * itemHeight);
  const settle = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const [active, setActive] = useState(value);
  const padY = (itemHeight * (rows - 1)) / 2;

  const jumpTo = (index: number, animated: boolean) => ref.current?.scrollTo({ y: index * itemHeight, animated });

  /** Коли прокрутка зупинилась, непомітно повертаємось у середнє коло, щоб було куди крутити далі. */
  const settleLater = () => {
    clearTimeout(settle.current);
    settle.current = setTimeout(() => {
      if (dragging.current || travelTo.current !== null) return;
      // Системне «доведення» на Android інколи лишає барабан між двома числами — довертаємо самі.
      const nearest = Math.round(offset.current / itemHeight);
      if (Math.abs(offset.current - nearest * itemHeight) > 1) {
        offset.current = nearest * itemHeight;
        jumpTo(nearest, true);
        return;
      }
      const home = homeIndex(wrapIndex(shown.current, count), count);
      if (home === shown.current) return;
      shown.current = home;
      jumpTo(home, false);
    }, SETTLE_MS);
  };

  useEffect(() => () => clearTimeout(settle.current), []);

  useEffect(() => {
    if (!ready.current || value === wrapIndex(shown.current, count)) return undefined;
    const home = homeIndex(wrapIndex(shown.current, count), count);
    if (home !== shown.current) jumpTo(home, false);
    const target = nearestIndex(home, value, count);
    shown.current = target;
    travelTo.current = target;
    setActive(value);
    jumpTo(target, true);
    const release = setTimeout(() => {
      if (travelTo.current === target) travelTo.current = null;
    }, 700);
    return () => clearTimeout(release);
  }, [value, count, itemHeight]);

  const onScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    if (!ready.current) return;
    offset.current = event.nativeEvent.contentOffset.y;
    const index = Math.min(wheelLength(count) - 1, Math.max(0, Math.round(event.nativeEvent.contentOffset.y / itemHeight)));
    if (travelTo.current !== null) {
      if (index === travelTo.current) travelTo.current = null;
      return;
    }
    settleLater();
    if (index === shown.current) return;
    const before = wrapIndex(shown.current, count);
    const next = wrapIndex(index, count);
    shown.current = index;
    if (next === before) return;
    setActive(next);
    selectionHaptic();
    onChange(next);
  };

  const step = (delta: number) => onChange(wrapIndex(wrapIndex(shown.current, count) + delta, count));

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
        onScrollBeginDrag={() => {
          dragging.current = true;
          travelTo.current = null;
        }}
        onScrollEndDrag={() => {
          dragging.current = false;
          settleLater();
        }}
        onMomentumScrollEnd={settleLater}
        onContentSizeChange={() => {
          if (ready.current) return;
          ready.current = true;
          jumpTo(shown.current, false);
        }}
        contentContainerStyle={{ paddingVertical: padY }}
      >
        {Array.from({ length: wheelLength(count) }, (_, index) => {
          const number = wrapIndex(index, count);
          return (
            <Row
              key={index}
              text={pad ? String(number).padStart(2, '0') : String(number)}
              distance={Math.min(3, cyclicDistance(number, active, count))}
              itemHeight={itemHeight}
              hasUnit={Boolean(unit)}
              side={side}
            />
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
