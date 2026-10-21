import { memo, useEffect, useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, ClipPath, Defs, Ellipse, G, LinearGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg';

import { useLoop } from '@/components/onboarding/flow/motion';
import { useWorldTheme } from '@/theme/worldTheme';

interface SeedlingOrbProps {
  size: number;
  /** 0 → 1: today's progress. The sprout grows and the light strengthens with it. */
  growth?: number;
  /** Paused: the ring stops turning, the sprout droops a little and everything dims. */
  paused?: boolean;
}

const PARTICLES = 34;
/** Light mode: a sparse, soft dusting reads as pollen; the dense dark-mode ring reads as dirt on cream. */
const LIGHT_PARTICLES = 12;

function seeded(i: number): number {
  const x = Math.sin(i * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
}

/**
 * The seedling orb — the app's emotional anchor, drawn in vectors so it
 * adapts to light and dark: a glowing disc with a hill and sprout inside,
 * wrapped in a slowly turning ring of particles.
 */
export const SeedlingOrb = memo(function SeedlingOrb({ size, growth = 0, paused = false }: SeedlingOrbProps) {
  const t = useWorldTheme();
  const reduced = useReducedMotion();
  const light = t.scheme === 'light';
  const c = size / 2;
  const r = size * 0.33;

  const spin = useSharedValue(0);
  const breathe = useLoop(paused ? 6000 : 3600);
  const sway = useLoop(4200);
  const grow = useSharedValue(growth);

  useEffect(() => {
    grow.value = withSpring(growth, { damping: 16, stiffness: 90 });
  }, [growth, grow]);

  useEffect(() => {
    if (paused || reduced) {
      cancelAnimation(spin);
      return;
    }
    spin.value = withRepeat(withTiming(spin.value + 360, { duration: 60000, easing: Easing.linear }), -1, false);
    return () => cancelAnimation(spin);
  }, [paused, reduced, spin]);

  const particles = useMemo(
    () =>
      Array.from({ length: light ? LIGHT_PARTICLES : PARTICLES }).map((_, i) => {
        const count = light ? LIGHT_PARTICLES : PARTICLES;
        const angle = (i / count) * Math.PI * 2 + seeded(i) * 0.12;
        const dist = r * (1.06 + seeded(i + 99) * 0.2);
        return {
          key: i,
          cx: c + Math.cos(angle) * dist,
          cy: c + Math.sin(angle) * dist,
          r: 0.6 + seeded(i + 7) * 1.5,
          o: light ? 0.2 + seeded(i + 3) * 0.35 : 0.25 + seeded(i + 3) * 0.75,
        };
      }),
    [c, r, light],
  );

  const haloStyle = useAnimatedStyle(() => ({
    opacity: (paused ? 0.35 : 0.6 + grow.value * 0.25) * (0.75 + breathe.value * 0.25) * t.glowOpacity,
    transform: [{ scale: 0.94 + breathe.value * 0.08 }],
  }));
  const ringStyle = useAnimatedStyle(() => ({
    opacity: (paused ? 0.45 : 0.7 + breathe.value * 0.3),
    transform: [{ rotate: `${spin.value}deg` }],
  }));
  const sproutStyle = useAnimatedStyle(() => ({
    transform: [
      { rotate: `${(paused ? 7 : 0) + (sway.value - 0.5) * (paused ? 2 : 6)}deg` },
      { scale: 0.72 + grow.value * 0.38 },
    ],
  }));

  const sproutW = r * 0.62;
  const sproutH = sproutW * (light ? 1.4 : 1.25);
  const hillTop = c + r * 0.38;

  return (
    <View style={{ width: size, height: size }} pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Animated.View style={[StyleSheet.absoluteFill, haloStyle]}>
        <Svg width={size} height={size}>
          <Defs>
            <RadialGradient id="orbHalo" cx="50%" cy="50%" r="50%">
              <Stop offset="0.45" stopColor={t.lime} stopOpacity={0.34} />
              <Stop offset="0.7" stopColor={t.lime} stopOpacity={0.08} />
              <Stop offset="1" stopColor={t.lime} stopOpacity={0} />
            </RadialGradient>
          </Defs>
          <Rect width={size} height={size} fill="url(#orbHalo)" />
        </Svg>
      </Animated.View>

      <Animated.View style={[StyleSheet.absoluteFill, ringStyle]}>
        <Svg width={size} height={size}>
          {particles.map((p) => (
            <Circle key={p.key} cx={p.cx} cy={p.cy} r={p.r} fill={t.star} opacity={p.o} />
          ))}
        </Svg>
      </Animated.View>

      {light ? (
        <Svg width={size} height={size} style={StyleSheet.absoluteFill}>
          <Defs>
            <RadialGradient id="orbShadow" cx="50%" cy="50%" r="50%">
              <Stop offset="0" stopColor={t.shadow} stopOpacity={0.3} />
              <Stop offset="1" stopColor={t.shadow} stopOpacity={0} />
            </RadialGradient>
          </Defs>
          <Ellipse cx={c} cy={c + r * 1.06} rx={r * 0.92} ry={r * 0.13} fill="url(#orbShadow)" />
        </Svg>
      ) : null}

      <Svg width={size} height={size} style={StyleSheet.absoluteFill}>
        <Defs>
          <RadialGradient id="orbCore" cx="50%" cy="38%" r="65%">
            <Stop offset="0" stopColor={t.orbCore[0]} />
            <Stop offset="1" stopColor={t.orbCore[1]} />
          </RadialGradient>
          <LinearGradient id="orbHill" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={t.hill[0]} />
            <Stop offset="1" stopColor={t.hill[1]} />
          </LinearGradient>
          <ClipPath id="orbClip">
            <Circle cx={c} cy={c} r={r} />
          </ClipPath>
        </Defs>
        <Circle cx={c} cy={c} r={r} fill="url(#orbCore)" />
        <G clipPath="url(#orbClip)">
          <Ellipse cx={c} cy={hillTop + r * 0.62} rx={r * 1.35} ry={r * 0.66} fill="url(#orbHill)" />
          <Path
            d={`M ${c - r} ${hillTop + r * 0.3} Q ${c - r * 0.3} ${hillTop + r * 0.12} ${c + r * 0.2} ${hillTop + r * 0.3} T ${c + r * 1.2} ${hillTop + r * 0.26}`}
            stroke={t.orbRing}
            strokeOpacity={0.35}
            strokeWidth={1}
            fill="none"
          />
        </G>
        {light ? (
          <>
            {/* Glass dome: soft rim and a curved highlight instead of a hard outline. */}
            <Circle cx={c} cy={c} r={r} stroke={t.orbRing} strokeOpacity={0.4} strokeWidth={1.4} fill="none" />
            <Path
              d={`M ${c - r * 0.72} ${c - r * 0.32} A ${r * 0.8} ${r * 0.8} 0 0 1 ${c - r * 0.2} ${c - r * 0.76}`}
              stroke="#FFFFFF"
              strokeOpacity={0.85}
              strokeWidth={Math.max(2, r * 0.035)}
              strokeLinecap="round"
              fill="none"
            />
          </>
        ) : (
          <>
            <Circle cx={c} cy={c} r={r} stroke={t.orbRing} strokeOpacity={0.12} strokeWidth={5} fill="none" />
            <Circle cx={c} cy={c} r={r} stroke={t.orbRing} strokeOpacity={0.72} strokeWidth={1.2} fill="none" />
          </>
        )}
      </Svg>

      <Animated.View
        style={[
          styles.sprout,
          { width: sproutW, height: sproutH, left: c - sproutW / 2, top: hillTop - sproutH + r * 0.06 },
          sproutStyle,
        ]}
      >
        <Svg width={sproutW} height={sproutH} viewBox={light ? '0 0 40 56' : '0 0 40 50'}>
          <Defs>
            <LinearGradient id="leaf" x1="0" y1="0" x2="1" y2="1">
              <Stop offset="0" stopColor={t.scheme === 'dark' ? '#E2FB8E' : '#A6DB6E'} />
              <Stop offset="1" stopColor={t.scheme === 'dark' ? t.lime : '#3F8A4F'} />
            </LinearGradient>
          </Defs>
          <Path d="M20 50 C20 41 20 33 20 25" stroke="url(#leaf)" strokeWidth={3.2} strokeLinecap="round" fill="none" />
          <Path d="M20 27 C12 27 4 21 2.5 11.5 C12 10.5 19 16.5 20 27 Z" fill="url(#leaf)" />
          <Path d="M20 25 C22 14.5 30 7 39 8 C38.5 18.5 30.5 25.5 20 25 Z" fill="url(#leaf)" />
          {light ? (
            <>
              <Path d="M19 26 C14 22 9 17 6 13" stroke="#2F6E3F" strokeOpacity={0.35} strokeWidth={0.9} strokeLinecap="round" fill="none" />
              <Path d="M21 24 C25 18 31 13 36 10.5" stroke="#2F6E3F" strokeOpacity={0.35} strokeWidth={0.9} strokeLinecap="round" fill="none" />
              {/* Soil mound so the stem is rooted rather than floating. */}
              <Ellipse cx={20} cy={54} rx={9.5} ry={2.6} fill="#5E7F45" fillOpacity={0.55} />
              <Ellipse cx={20} cy={53.4} rx={6} ry={1.5} fill="#4B6A38" fillOpacity={0.5} />
            </>
          ) : null}
        </Svg>
      </Animated.View>
    </View>
  );
});

const styles = StyleSheet.create({
  sprout: {
    position: 'absolute',
    transformOrigin: 'bottom',
  },
});
