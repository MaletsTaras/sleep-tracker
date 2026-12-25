import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Animated, StyleSheet, View } from 'react-native';

import { useReduceMotion } from './motion';

export interface ModePagerProps {
  /** Показувати другий вміст замість першого. */
  second: boolean;
  /** Вищий із двох: він задає висоту, тому під час перемикання нічого не «стрибає». */
  firstContent: ReactNode;
  secondContent: ReactNode;
}

const SHIFT = 28;
/** Прихований другий вміст збираємо вже після виїзду аркуша, щоб не сповільнювати відкриття. */
const LATE_MOUNT_MS = 450;

/**
 * Два режими форми одним листком: обидва лишаються зібраними, а перемикання — це лише зсув і прозорість
 * на рідному потоці. Нічого не перебудовується посеред анімації.
 */
export function ModePager({ second, firstContent, secondContent }: ModePagerProps) {
  const reduceMotion = useReduceMotion();
  const progress = useRef(new Animated.Value(second ? 1 : 0)).current;
  const [secondReady, setSecondReady] = useState(second);

  useEffect(() => {
    const timer = setTimeout(() => setSecondReady(true), LATE_MOUNT_MS);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (second) setSecondReady(true);
    if (reduceMotion) {
      progress.setValue(second ? 1 : 0);
      return;
    }
    Animated.timing(progress, { toValue: second ? 1 : 0, duration: 260, useNativeDriver: true }).start();
  }, [second, reduceMotion, progress]);

  const motion = useMemo(
    () => ({
      firstOpacity: progress.interpolate({ inputRange: [0, 0.6, 1], outputRange: [1, 0, 0] }),
      secondOpacity: progress.interpolate({ inputRange: [0, 0.4, 1], outputRange: [0, 0, 1] }),
      firstShift: progress.interpolate({ inputRange: [0, 1], outputRange: [0, -SHIFT] }),
      secondShift: progress.interpolate({ inputRange: [0, 1], outputRange: [SHIFT, 0] }),
    }),
    [progress],
  );

  return (
    <View>
      <Animated.View
        pointerEvents={second ? 'none' : 'auto'}
        importantForAccessibility={second ? 'no-hide-descendants' : 'auto'}
        accessibilityElementsHidden={second}
        style={{ opacity: motion.firstOpacity, transform: [{ translateX: motion.firstShift }] }}
      >
        {firstContent}
      </Animated.View>
      <Animated.View
        pointerEvents={second ? 'auto' : 'none'}
        importantForAccessibility={second ? 'auto' : 'no-hide-descendants'}
        accessibilityElementsHidden={!second}
        style={[StyleSheet.absoluteFill, { justifyContent: 'center', opacity: motion.secondOpacity, transform: [{ translateX: motion.secondShift }] }]}
      >
        {secondReady ? secondContent : null}
      </Animated.View>
    </View>
  );
}
