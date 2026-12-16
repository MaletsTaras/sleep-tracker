import { useEffect, useRef, type ReactNode } from 'react';
import { Animated, StyleSheet, View } from 'react-native';

import { useTheme } from '../theme/ThemeProvider';
import { springs, useReduceMotion } from './motion';
import { Tap } from './Tap';
import { Text } from './Text';

export interface TimeTileProps {
  label: string;
  value: ReactNode;
  /** Плитку зараз редагує барабан під нею. */
  selected?: boolean;
  /** Без обробника плитка лише показує значення. */
  onPress?: () => void;
  accessibilityLabel?: string;
}

const RADIUS = 16;

/** Плитка з підписом і значенням; вибрана плавно підсвічується акцентом. */
export function TimeTile({ label, value, selected = false, onPress, accessibilityLabel }: TimeTileProps) {
  const { colors } = useTheme();
  const reduceMotion = useReduceMotion();
  const glow = useRef(new Animated.Value(selected ? 1 : 0)).current;

  useEffect(() => {
    if (reduceMotion) {
      glow.setValue(selected ? 1 : 0);
      return;
    }
    Animated.spring(glow, { toValue: selected ? 1 : 0, ...springs.press, useNativeDriver: true }).start();
  }, [selected, reduceMotion, glow]);

  const content = (
    <>
      <Animated.View
        pointerEvents="none"
        style={[
          StyleSheet.absoluteFill,
          { borderRadius: RADIUS, backgroundColor: colors.accentSoft, borderWidth: 1.5, borderColor: colors.accent, opacity: glow },
        ]}
      />
      <Text variant="footnote" color={selected ? 'tint' : 'secondaryLabel'} numberOfLines={1}>
        {label}
      </Text>
      <View style={{ marginTop: 2 }}>{value}</View>
    </>
  );
  const style = { flex: 1, borderRadius: RADIUS, paddingVertical: 10, paddingHorizontal: 12, backgroundColor: colors.fill } as const;

  if (!onPress) {
    return (
      <View style={style} accessible accessibilityLabel={accessibilityLabel}>
        {content}
      </View>
    );
  }
  return (
    <Tap
      onPress={onPress}
      haptic="selection"
      accessibilityRole="radio"
      accessibilityState={{ checked: selected }}
      accessibilityLabel={accessibilityLabel}
      style={style}
    >
      {content}
    </Tap>
  );
}
