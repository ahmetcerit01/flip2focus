import { useEffect } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';

import { Palette } from '@/theme/tokens';

const COLORS = [Palette.blue, Palette.mint, Palette.lime, Palette.amber, Palette.blue, Palette.lime];

/** Deterministic pseudo-random so the burst looks the same every run. */
function pieceFor(i: number) {
  const r = (n: number) => {
    const x = Math.sin(i * 127.1 + n * 311.7) * 43758.5453;
    return x - Math.floor(x);
  };
  return {
    x: 0.04 + r(1) * 0.92,
    drift: (r(2) - 0.5) * 50,
    fall: 150 + r(3) * 190,
    size: 5 + Math.round(r(4) * 4),
    rotate: (r(5) - 0.5) * 540,
    delay: Math.round(r(6) * 500),
    color: COLORS[i % COLORS.length],
    round: r(7) > 0.55,
  };
}

const PIECES = Array.from({ length: 26 }, (_, i) => pieceFor(i));

function Piece({ index }: { index: number }) {
  const p = PIECES[index];
  const progress = useSharedValue(0);

  useEffect(() => {
    progress.value = withDelay(p.delay, withTiming(1, { duration: 2400, easing: Easing.out(Easing.quad) }));
  }, [p.delay, progress]);

  const style = useAnimatedStyle(() => ({
    opacity: progress.value < 0.08 ? progress.value / 0.08 : 1 - Math.max(0, (progress.value - 0.55) / 0.45),
    transform: [
      { translateX: p.drift * progress.value },
      { translateY: p.fall * progress.value },
      { rotate: `${p.rotate * progress.value}deg` },
    ],
  }));

  return (
    <Animated.View
      style={[
        styles.piece,
        { left: `${p.x * 100}%`, width: p.size, height: p.size, backgroundColor: p.color, borderRadius: p.round ? p.size : 2 },
        style,
      ]}
    />
  );
}

/** A restrained one-shot burst of confetti that drifts down and fades; not a looping cannon. */
export function CelebrationConfetti({ height = 360 }: { height?: number }) {
  const reduceMotion = useReducedMotion();
  const { width } = useWindowDimensions();
  if (reduceMotion) return null;
  return (
    <View pointerEvents="none" style={[styles.wrap, { width, height }]}>
      {PIECES.map((_, i) => (
        <Piece key={i} index={i} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: 'absolute',
    top: 0,
    left: 0,
    overflow: 'hidden',
  },
  piece: {
    position: 'absolute',
    top: 0,
  },
});
