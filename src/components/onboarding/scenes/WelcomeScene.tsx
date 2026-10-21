import { LinearGradient } from 'expo-linear-gradient';
import { useEffect } from 'react';
import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Animated, {
  cancelAnimation,
  useAnimatedStyle,
  useDerivedValue,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Defs, Ellipse, RadialGradient, Stop } from 'react-native-svg';

import { BrandRing } from '@/components/onboarding/flow/Glass';
import { band, easings, useLoop } from '@/components/onboarding/flow/motion';
import { PHONE_ASPECT, PhoneMock } from '@/components/onboarding/flow/PhoneMock';
import { SceneCopy, SceneShell, useSceneT } from '@/components/onboarding/flow/SceneShell';
import { onboardingStep } from '@/features/onboarding/onboardingContent';
import { useI18n } from '@/i18n';
import { ob } from '@/theme/onboardingTokens';

import type { SceneProps } from './types';

/** The phone's own screen: a tiny Flip2Focus session, so the hero is the product. */
function MiniFocusScreen({ width }: { width: number }) {
  const { t: tr } = useI18n();
  const ring = width * 0.62;
  return (
    <LinearGradient colors={['#0D1622', '#070A0E']} style={styles.miniScreen}>
      <Text style={[styles.miniLabel, { fontSize: width * 0.065, marginTop: width * 0.26 }]}>{tr('onb.welcome.mini')}</Text>
      <View style={{ marginTop: width * 0.08, width: ring, height: ring }}>
        <BrandRing size={ring} stroke={width * 0.035} progress={0.68} id="welcome-ring" />
        <View style={styles.miniRingCenter}>
          <Text style={[styles.miniTimer, { fontSize: width * 0.14 }]}>25:00</Text>
        </View>
      </View>
      <View style={[styles.miniPill, { marginTop: width * 0.14, paddingHorizontal: width * 0.07, height: width * 0.12 }]}>
        <Text style={[styles.miniPillText, { fontSize: width * 0.058 }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.6}>{tr('onb.welcome.pill')}</Text>
      </View>
    </LinearGradient>
  );
}

/** Thin rings expanding out of the phone — attention settling, like a dropped pebble. */
function Ripple({ size, delay }: { size: number; delay: number }) {
  const loop = useLoop(4200, { reverse: false, delay });
  const style = useAnimatedStyle(() => ({
    opacity: band(loop.value, [0, 0.15, 1], [0, 0.32, 0]),
    transform: [{ scale: band(loop.value, [0, 1], [0.55, 1.35]) }],
  }));
  return <Animated.View style={[styles.ripple, { width: size, height: size, borderRadius: size / 2 }, style]} />;
}

export function WelcomeScene({ index, active }: SceneProps) {
  const { t: tr } = useI18n();
  const step = onboardingStep(tr, 'welcome');
  const { width, height } = useWindowDimensions();
  const t = useSceneT(index);
  const reduced = useReducedMotion();
  const phoneWidth = Math.min(width * 0.4, height * 0.19, 172);
  const phoneHeight = phoneWidth * PHONE_ASPECT;

  const float = useLoop(4200);
  const sway = useLoop(9000);
  const rotateX = useSharedValue(0);
  const rotateY = useDerivedValue(() => (sway.value - 0.5) * 34);

  // Idle "flip" demo: rests face up, flips face down, flips back. Repeats while on stage.
  useEffect(() => {
    if (!active || reduced) return;
    const flip = (to: number) => withTiming(to, { duration: 1150, easing: easings.inOut });
    rotateX.value = withRepeat(withSequence(withDelay(2200, flip(180)), withDelay(1700, flip(360))), -1, false);
    return () => {
      cancelAnimation(rotateX);
      rotateX.value = withTiming(0, { duration: 400 });
    };
  }, [active, reduced, rotateX]);

  const phoneStyle = useAnimatedStyle(() => {
    const v = t.value;
    // Out to The Problem: the phone shrinks into the point the notifications burst from.
    const exit = band(v, [0, 0.7], [0, 1]);
    return {
      opacity: 1 - exit,
      transform: [
        { translateY: (float.value - 0.5) * 18 - exit * 10 },
        { scale: (v < 0 ? band(v, [-1, 0], [0.86, 1]) : 1) * (1 - exit * 0.55) },
      ],
    };
  });

  const poolStyle = useAnimatedStyle(() => ({
    opacity: band(float.value, [0, 1], [0.95, 0.6]) * band(t.value, [0, 0.5], [1, 0]),
    transform: [{ scaleX: band(float.value, [0, 1], [1, 0.82]) }],
  }));

  const hero = (
    <View style={styles.heroCenter} pointerEvents="none">
      <View style={styles.rippleLayer}>
        <Ripple size={phoneHeight * 1.25} delay={0} />
        <Ripple size={phoneHeight * 1.25} delay={1400} />
        <Ripple size={phoneHeight * 1.25} delay={2800} />
      </View>
      <View style={{ width: phoneWidth, height: phoneHeight }}>
        <Animated.View style={[styles.pool, { top: phoneHeight - 6, left: -phoneWidth / 2 }, poolStyle]}>
          <Svg width={phoneWidth * 2} height={60}>
            <Defs>
              <RadialGradient id="pool" cx="50%" cy="50%" r="50%">
                <Stop offset="0" stopColor={ob.accent} stopOpacity={0.55} />
                <Stop offset="1" stopColor={ob.accent} stopOpacity={0} />
              </RadialGradient>
            </Defs>
            <Ellipse cx={phoneWidth} cy={30} rx={phoneWidth} ry={22} fill="url(#pool)" />
          </Svg>
        </Animated.View>
        <Animated.View style={phoneStyle}>
          <PhoneMock width={phoneWidth} rotateX={rotateX} rotateY={rotateY}>
            <MiniFocusScreen width={phoneWidth} />
          </PhoneMock>
        </Animated.View>
      </View>
    </View>
  );

  return (
    <SceneShell
      index={index}
      active={active}
      layout="hero-first"
      customHeroTransition
      hero={hero}
      copy={<SceneCopy t={t} eyebrow={step.eyebrow} title={step.title} subtitle={step.subtitle} />}
    />
  );
}

const styles = StyleSheet.create({
  heroCenter: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rippleLayer: {
    position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ripple: {
    position: 'absolute',
    borderWidth: 1,
    borderColor: 'rgba(120,160,255,0.55)',
  },
  pool: {
    position: 'absolute',
  },
  miniScreen: {
    flex: 1,
    alignItems: 'center',
  },
  miniLabel: {
    color: ob.textTertiary,
    fontWeight: '600',
    letterSpacing: 2,
  },
  miniRingCenter: {
    position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  miniTimer: {
    color: ob.text,
    fontWeight: '700',
    letterSpacing: -0.5,
    fontVariant: ['tabular-nums'],
  },
  miniPill: {
    borderRadius: 999,
    backgroundColor: 'rgba(52,120,246,0.18)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  miniPillText: {
    color: ob.accentBright,
    fontWeight: '600',
  },
});
