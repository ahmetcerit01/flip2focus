import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { interpolateColor, useAnimatedStyle, useSharedValue, withSpring, type SharedValue } from 'react-native-reanimated';

import { ob } from '@/theme/onboardingTokens';

import { springs } from './motion';

interface SegmentedPillsProps {
  options: readonly string[];
  /** Exact selected option, or -1 when the value sits between options. */
  selectedIndex: number;
  /** Continuous thumb position (0 … options-1), so it can glide between options. Defaults to selectedIndex. */
  position?: number;
  onChange: (index: number) => void;
}

const HEIGHT = 48;
const INSET = 4;

function SegmentLabel({ label, i, position }: { label: string; i: number; position: SharedValue<number> }) {
  const style = useAnimatedStyle(() => {
    const closeness = Math.max(0, 1 - Math.abs(position.value - i));
    return { color: interpolateColor(closeness, [0, 1], [ob.textSecondary, ob.ctaInk]) };
  });
  return <Animated.Text style={[styles.label, style]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75}>{label}</Animated.Text>;
}

/**
 * Segment control whose white thumb glides (springs) between options while
 * label colours cross-fade with the thumb's actual position — the selection
 * morphs instead of switching.
 */
export function SegmentedPills({ options, selectedIndex, position, onChange }: SegmentedPillsProps) {
  const [width, setWidth] = useState(0);
  const thumbAt = position ?? Math.max(0, selectedIndex);
  const target = useSharedValue(thumbAt);
  const segment = width > 0 ? (width - INSET * 2) / options.length : 0;

  useEffect(() => {
    target.value = withSpring(thumbAt, springs.pop);
  }, [thumbAt, target]);

  const thumbStyle = useAnimatedStyle(() => ({
    width: segment,
    transform: [{ translateX: target.value * segment }],
  }));

  return (
    <View style={styles.track} onLayout={(e) => setWidth(e.nativeEvent.layout.width)} accessibilityRole="radiogroup">
      {width > 0 ? <Animated.View style={[styles.thumb, thumbStyle]} /> : null}
      {options.map((label, i) => (
        <Pressable
          key={label}
          style={styles.segment}
          onPress={() => onChange(i)}
          accessibilityRole="radio"
          accessibilityState={{ selected: i === selectedIndex }}
        >
          <SegmentLabel label={label} i={i} position={target} />
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    height: HEIGHT,
    borderRadius: HEIGHT / 2,
    backgroundColor: ob.glass,
    borderWidth: 1,
    borderColor: ob.glassBorder,
    flexDirection: 'row',
    padding: INSET,
  },
  thumb: {
    position: 'absolute',
    top: INSET,
    left: INSET,
    bottom: INSET,
    borderRadius: (HEIGHT - INSET * 2) / 2,
    backgroundColor: ob.ctaLight,
    shadowColor: '#000',
    shadowOpacity: 0.3,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
  },
  segment: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    fontSize: 15,
    fontWeight: '600',
    letterSpacing: -0.2,
  },
});
