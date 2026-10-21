import type { SymbolViewProps } from 'expo-symbols';
import { useEffect, useRef } from 'react';
import { Pressable, StyleSheet, Text, View, type GestureResponderEvent } from 'react-native';
import Animated, {
  interpolateColor,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  type SharedValue,
} from 'react-native-reanimated';

import { Icon } from '@/components/ui/Icon';
import { ob, obLayout, obType } from '@/theme/onboardingTokens';

import { springs, stagger } from './motion';

interface SelectionCardProps {
  index: number;
  icon: SymbolViewProps['name'];
  label: string;
  detail: string;
  selected: boolean;
  /** Another card is selected — this one steps back. */
  dimmed: boolean;
  reveal: SharedValue<number>;
  onPress: () => void;
  /** Shorter cards for small screens. */
  compact?: boolean;
}

const TILT_DEG = 7;

/**
 * Choice card with a morphing selected state: lifts, scales, gains a blue
 * glow and border, its icon tile floods with accent and a check pops in.
 * While pressed it tilts toward the finger for a physical feel.
 */
export function SelectionCard({ index, icon, label, detail, selected, dimmed, reveal, onPress, compact }: SelectionCardProps) {
  const sel = useSharedValue(selected ? 1 : 0);
  const dim = useSharedValue(dimmed ? 1 : 0);
  const pressed = useSharedValue(0);
  const tiltX = useSharedValue(0);
  const tiltY = useSharedValue(0);
  const size = useRef({ w: 1, h: 1 });

  useEffect(() => {
    sel.value = withSpring(selected ? 1 : 0, springs.pop);
  }, [selected, sel]);
  useEffect(() => {
    dim.value = withSpring(dimmed ? 1 : 0, springs.soft);
  }, [dimmed, dim]);

  const cardStyle = useAnimatedStyle(() => {
    const enter = stagger(reveal.value, index, 0.07, 0.4);
    const e = 1 - Math.pow(1 - enter, 3);
    return {
      opacity: e * (1 - dim.value * 0.45),
      borderColor: interpolateColor(sel.value, [0, 1], [ob.glassBorder, ob.accentBright]),
      backgroundColor: interpolateColor(sel.value, [0, 1], [ob.glass, 'rgba(52,120,246,0.16)']),
      shadowOpacity: sel.value * 0.7,
      transform: [
        { perspective: 800 },
        { translateY: (1 - e) * 28 - sel.value * 4 },
        { rotateX: `${tiltX.value}deg` },
        { rotateY: `${tiltY.value}deg` },
        { scale: (0.94 + 0.06 * e) * (1 + sel.value * 0.035 - pressed.value * 0.03 - dim.value * 0.02) },
      ],
    };
  });
  const tileStyle = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(sel.value, [0, 1], ['rgba(255,255,255,0.07)', ob.accent]),
    transform: [{ scale: 1 + sel.value * 0.06 }],
  }));
  const checkStyle = useAnimatedStyle(() => ({
    opacity: sel.value,
    transform: [{ scale: sel.value }],
  }));

  const handlePressIn = (e: GestureResponderEvent) => {
    const { locationX, locationY } = e.nativeEvent;
    tiltX.value = withSpring(-(locationY / size.current.h - 0.5) * TILT_DEG, springs.press);
    tiltY.value = withSpring((locationX / size.current.w - 0.5) * TILT_DEG, springs.press);
    pressed.value = withSpring(1, springs.press);
  };
  const handlePressOut = () => {
    tiltX.value = withSpring(0, springs.soft);
    tiltY.value = withSpring(0, springs.soft);
    pressed.value = withSpring(0, springs.press);
  };

  return (
    <Pressable
      style={styles.pressable}
      onPress={onPress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      onLayout={(e) => (size.current = { w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}
      accessibilityRole="radio"
      accessibilityState={{ selected }}
      accessibilityLabel={`${label}. ${detail}`}
    >
      <Animated.View style={[styles.card, compact && styles.cardCompact, cardStyle]}>
        <Animated.View style={[styles.tile, tileStyle]}>
          <Icon name={icon} size={18} color="#FFFFFF" weight="semibold" />
        </Animated.View>
        <View style={[styles.text, compact && styles.textCompact]}>
          <Text style={styles.label} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75}>{label}</Text>
          <Text style={styles.detail} numberOfLines={2}>
            {detail}
          </Text>
        </View>
        <Animated.View style={[styles.check, checkStyle]}>
          <Icon name="checkmark" size={11} color="#FFFFFF" weight="bold" />
        </Animated.View>
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  pressable: {
    width: '48%',
  },
  card: {
    minHeight: 124,
    padding: 16,
    borderRadius: obLayout.cardRadius,
    borderWidth: 1,
    justifyContent: 'space-between',
    shadowColor: ob.accent,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 8 },
  },
  cardCompact: {
    minHeight: 100,
    padding: 13,
  },
  textCompact: {
    marginTop: 8,
  },
  tile: {
    width: 38,
    height: 38,
    borderRadius: obLayout.tileRadius,
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: {
    marginTop: 14,
  },
  label: {
    ...obType.cardTitle,
    color: ob.text,
  },
  detail: {
    ...obType.cardDetail,
    color: ob.textSecondary,
    marginTop: 3,
  },
  check: {
    position: 'absolute',
    top: 14,
    right: 14,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: ob.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
