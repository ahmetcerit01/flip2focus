import { LinearGradient } from 'expo-linear-gradient';
import { memo } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { useAnimatedStyle, type SharedValue } from 'react-native-reanimated';
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg';

import { ob } from '@/theme/onboardingTokens';

import { band, useLoop, useStage } from './motion';

const STEPS = [0, 1, 2, 3, 4, 5, 6];

interface BlobSpec {
  id: string;
  color: string;
  /** Per-step opacity, x and y (fractions of the screen). */
  opacity: number[];
  x: number[];
  y: number[];
  /** Diameter as a multiple of screen width. */
  size: number;
  /** How the blob reacts to the Magic flip: +1 brightens with calm, -1 fades. */
  calmResponse?: 1 | -1;
}

/**
 * Each step owns a light setup; the stage cross-fades and slides glow blobs
 * between them so the room itself changes mood: cool on Welcome, a warm alarm
 * on The Problem, mint calm once the phone is flipped, and a violet-blue
 * spotlight for Pro.
 */
const BLOBS: BlobSpec[] = [
  {
    id: 'blue',
    color: ob.accent,
    opacity: [0.55, 0.22, 0.4, 0.5, 0.36, 0.38, 0.62],
    x: [0.5, 0.25, 0.75, 0.5, 0.5, 0.3, 0.5],
    y: [0.3, 0.26, 0.2, 0.34, 0.3, 0.3, 0.2],
    size: 1.45,
  },
  {
    id: 'violet',
    color: ob.violet,
    opacity: [0.2, 0.12, 0.26, 0.3, 0.14, 0.22, 0.58],
    x: [0.9, 0.85, 0.15, 0.9, 0.85, 0.85, 0.85],
    y: [0.1, 0.08, 0.55, 0.15, 0.12, 0.12, 0.06],
    size: 1.1,
  },
  {
    id: 'warm',
    color: ob.warn,
    opacity: [0, 0.42, 0, 0, 0.26, 0, 0],
    x: [0.3, 0.7, 0.5, 0.5, 0.2, 0.5, 0.5],
    y: [0.2, 0.3, 0.3, 0.3, 0.22, 0.3, 0.3],
    size: 1.2,
    calmResponse: -1,
  },
  {
    id: 'mint',
    color: ob.calm,
    opacity: [0.07, 0, 0.06, 0.16, 0.02, 0.28, 0.06],
    x: [0.15, 0.2, 0.3, 0.3, 0.5, 0.8, 0.15],
    y: [0.62, 0.6, 0.72, 0.42, 0.34, 0.48, 0.7],
    size: 1.15,
    calmResponse: 1,
  },
];

function GlowBlob({ spec, drift, index }: { spec: BlobSpec; drift: SharedValue<number>; index: number }) {
  const { width, height } = useWindowDimensions();
  const { backdrop, calm } = useStage();
  const size = width * spec.size;

  const style = useAnimatedStyle(() => {
    const p = backdrop.value;
    // Calm only matters while The Magic (step 4) is on stage.
    const magicWeight = band(Math.abs(p - 4), [0, 1], [1, 0]);
    let opacity = band(p, STEPS, spec.opacity);
    if (spec.calmResponse === 1) opacity += calm.value * magicWeight * 0.5;
    if (spec.calmResponse === -1) opacity *= 1 - calm.value * magicWeight;

    const phase = drift.value * Math.PI * 2 + index * 1.7;
    const dx = Math.sin(phase) * width * 0.05;
    const dy = Math.cos(phase * 0.8) * height * 0.025;
    return {
      opacity,
      transform: [
        { translateX: band(p, STEPS, spec.x) * width - size / 2 + dx },
        { translateY: band(p, STEPS, spec.y) * height - size / 2 + dy },
        { scale: 1 + Math.sin(phase * 0.6) * 0.06 },
      ],
    };
  });

  return (
    <Animated.View pointerEvents="none" style={[styles.blob, { width: size, height: size }, style]}>
      <Svg width={size} height={size}>
        <Defs>
          <RadialGradient id={`glow-${spec.id}`} cx="50%" cy="50%" r="50%">
            <Stop offset="0" stopColor={spec.color} stopOpacity={0.75} />
            <Stop offset="0.45" stopColor={spec.color} stopOpacity={0.22} />
            <Stop offset="1" stopColor={spec.color} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Rect width={size} height={size} fill={`url(#glow-${spec.id})`} />
      </Svg>
    </Animated.View>
  );
}

/** Vertical light beam that fades in for the Pro reveal. */
function Spotlight() {
  const { backdrop } = useStage();
  const style = useAnimatedStyle(() => ({
    opacity: band(backdrop.value, [5, 6], [0, 1]),
    transform: [{ scaleX: band(backdrop.value, [5, 6], [0.4, 1]) }],
  }));
  return (
    <Animated.View pointerEvents="none" style={[styles.spotlight, style]}>
      <LinearGradient
        colors={['rgba(140,170,255,0.20)', 'rgba(110,120,255,0.07)', 'rgba(110,120,255,0)']}
        locations={[0, 0.45, 1]}
        style={StyleSheet.absoluteFill}
      />
    </Animated.View>
  );
}

export const AmbientBackdrop = memo(function AmbientBackdrop() {
  const drift = useLoop(14000, { reverse: false });
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: ob.bg }]}>
      {BLOBS.map((spec, i) => (
        <GlowBlob key={spec.id} spec={spec} drift={drift} index={i} />
      ))}
      <Spotlight />
      {/* Bottom scrim keeps the CTA zone quiet whatever the glow is doing. */}
      <LinearGradient
        colors={['rgba(5,7,10,0)', 'rgba(5,7,10,0.72)', ob.bg]}
        locations={[0, 0.55, 1]}
        style={styles.scrim}
      />
    </View>
  );
});

const styles = StyleSheet.create({
  blob: {
    position: 'absolute',
    left: 0,
    top: 0,
  },
  spotlight: {
    position: 'absolute',
    top: 0,
    left: '12%',
    right: '12%',
    height: '62%',
    borderBottomLeftRadius: 400,
    borderBottomRightRadius: 400,
    overflow: 'hidden',
  },
  scrim: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: '30%',
  },
});
