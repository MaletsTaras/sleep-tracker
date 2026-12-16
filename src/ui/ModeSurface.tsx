import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useMemo, useRef, type ReactNode } from 'react';
import { Animated, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { useTheme } from '../theme/ThemeProvider';
import { springs, useReduceMotion } from './motion';

export interface ModeSurfaceProps {
  /** Режим увімкнено: поверхня заливається «нічним небом» і показує `onContent`, інакше — нейтральна з `offContent`. */
  on: boolean;
  /** Висота фіксована, тож зміна режиму не штовхає решту форми. */
  height: number;
  radius?: number;
  offContent: ReactNode;
  onContent: ReactNode;
  style?: StyleProp<ViewStyle>;
}

const SHIFT = 8;

/**
 * Поверхня, чий фон і вміст помітно змінюються разом із режимом: нейтральна заливка плавно переходить у градієнт, а вміст
 * «переливається» з одного в інший. Усе (прозорість і зсув) іде на рідному потоці, тому не гальмує навіть під час жесту.
 */
export function ModeSurface({ on, height, radius = 20, offContent, onContent, style }: ModeSurfaceProps) {
  const { colors } = useTheme();
  const reduceMotion = useReduceMotion();
  const progress = useRef(new Animated.Value(on ? 1 : 0)).current;

  useEffect(() => {
    if (reduceMotion) {
      progress.setValue(on ? 1 : 0);
      return;
    }
    Animated.spring(progress, { toValue: on ? 1 : 0, ...springs.soft, useNativeDriver: true }).start();
  }, [on, reduceMotion, progress]);

  const motion = useMemo(
    () => ({
      onOpacity: progress.interpolate({ inputRange: [0, 1], outputRange: [0, 1], extrapolate: 'clamp' }),
      offOpacity: progress.interpolate({ inputRange: [0, 1], outputRange: [1, 0], extrapolate: 'clamp' }),
      onShift: progress.interpolate({ inputRange: [0, 1], outputRange: [SHIFT, 0], extrapolate: 'clamp' }),
      offShift: progress.interpolate({ inputRange: [0, 1], outputRange: [0, -SHIFT], extrapolate: 'clamp' }),
    }),
    [progress],
  );

  return (
    <View style={[{ height, borderRadius: radius, overflow: 'hidden' }, style]}>
      <View style={[StyleSheet.absoluteFill, { backgroundColor: colors.fill }]} />
      <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { opacity: motion.onOpacity }]}>
        <LinearGradient colors={[colors.heroFrom, colors.heroTo]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
      </Animated.View>
      <Animated.View
        style={[StyleSheet.absoluteFill, { opacity: motion.offOpacity, transform: [{ translateY: motion.offShift }] }]}
        pointerEvents={on ? 'none' : 'auto'}
        importantForAccessibility={on ? 'no-hide-descendants' : 'auto'}
        accessibilityElementsHidden={on}
      >
        {offContent}
      </Animated.View>
      <Animated.View
        style={[StyleSheet.absoluteFill, { opacity: motion.onOpacity, transform: [{ translateY: motion.onShift }] }]}
        pointerEvents={on ? 'auto' : 'none'}
        importantForAccessibility={on ? 'auto' : 'no-hide-descendants'}
        accessibilityElementsHidden={!on}
      >
        {onContent}
      </Animated.View>
    </View>
  );
}
