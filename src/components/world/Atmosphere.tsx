import { LinearGradient } from 'expo-linear-gradient';
import { memo, useMemo } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { useAnimatedStyle, type SharedValue } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';

import { useLoop } from '@/components/onboarding/flow/motion';
import { useWorldTheme } from '@/theme/worldTheme';

interface WaveBand {
  /** Vertical centre as a fraction of the screen height. */
  y: number;
  lines: number;
  amplitude: number;
  /** Fraction of the width where the band starts (waves sweep in from the right). */
  from: number;
}

const BANDS: WaveBand[] = [
  { y: 0.16, lines: 5, amplitude: 26, from: 0.35 },
  { y: 0.6, lines: 4, amplitude: 18, from: 0.45 },
];

function bandPath(width: number, baseY: number, amplitude: number, from: number, i: number): string {
  const x0 = width * from;
  const span = width * 1.15 - x0;
  const lift = i * 7;
  return [
    `M ${x0} ${baseY + amplitude + lift}`,
    `C ${x0 + span * 0.35} ${baseY + amplitude * 1.1 + lift}, ${x0 + span * 0.45} ${baseY - amplitude * 0.6 + lift * 0.5}, ${x0 + span * 0.7} ${baseY - amplitude * 0.4 + lift * 0.4}`,
    `S ${x0 + span} ${baseY - amplitude * 1.4 + lift * 0.3}, ${x0 + span * 1.1} ${baseY - amplitude * 1.6}`,
  ].join(' ');
}

function Star({ x, y, size, drift, phase }: { x: number; y: number; size: number; drift: SharedValue<number>; phase: number }) {
  const t = useWorldTheme();
  const style = useAnimatedStyle(() => {
    const v = (Math.sin(drift.value * Math.PI * 2 * 3 + phase) + 1) / 2;
    return {
      opacity: (0.15 + v * 0.75) * t.glowOpacity,
      transform: [{ translateY: Math.sin(drift.value * Math.PI * 2 + phase) * 4 }],
    };
  });
  return (
    <Animated.View
      style={[
        styles.star,
        { left: x, top: y, width: size, height: size, borderRadius: size / 2, backgroundColor: t.star, shadowColor: t.star },
        style,
      ]}
    />
  );
}

/**
 * The focus world's air: a soft vertical wash, organic contour lines that
 * drift slowly (the same lines as the Active Focus terrain), and a scatter of
 * twinkling motes. Purely decorative.
 */
export const Atmosphere = memo(function Atmosphere() {
  const t = useWorldTheme();
  const { width, height } = useWindowDimensions();
  const drift = useLoop(16000, { reverse: false });
  const sway = useLoop(9000);

  const stars = useMemo(
    () =>
      Array.from({ length: 16 }).map((_, i) => {
        const r = (n: number) => {
          const x = Math.sin((i + 1) * 91.7 + n * 13.3) * 10000;
          return x - Math.floor(x);
        };
        return { key: i, x: width * (0.45 + r(1) * 0.52), y: height * (0.05 + r(2) * 0.2), size: 1.5 + r(3) * 2, phase: r(4) * 6.28 };
      }),
    [width, height],
  );

  const waveStyle = useAnimatedStyle(() => ({ transform: [{ translateX: (sway.value - 0.5) * 18 }, { translateY: (sway.value - 0.5) * 6 }] }));

  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <LinearGradient colors={[t.bgTop, t.bgMid, t.bgBottom]} locations={[0, 0.45, 1]} style={StyleSheet.absoluteFill} />
      <Animated.View style={[StyleSheet.absoluteFill, waveStyle]}>
        <Svg width={width} height={height}>
          {BANDS.map((band, b) =>
            Array.from({ length: band.lines }).map((_, i) => (
              <Path
                key={`${b}-${i}`}
                d={bandPath(width, height * band.y, band.amplitude, band.from, i)}
                stroke={t.wave}
                strokeOpacity={0.15 + (i === 1 ? 0.5 : 0.25 / (i + 1))}
                strokeWidth={i === 1 ? 1.2 : 0.8}
                fill="none"
              />
            )),
          )}
        </Svg>
      </Animated.View>
      {stars.map((s) => (
        <Star key={s.key} x={s.x} y={s.y} size={s.size} drift={drift} phase={s.phase} />
      ))}
    </View>
  );
});

const styles = StyleSheet.create({
  star: {
    position: 'absolute',
    shadowOpacity: 0.9,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 0 },
  },
});
