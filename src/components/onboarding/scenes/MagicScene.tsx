import { LinearGradient } from 'expo-linear-gradient';
import type { SymbolViewProps } from 'expo-symbols';
import { useCallback, useEffect, useState } from 'react';
import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  cancelAnimation,
  FadeIn,
  FadeInDown,
  FadeOut,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import Svg, { Defs, Ellipse, RadialGradient, Rect, Stop } from 'react-native-svg';
import { scheduleOnRN } from 'react-native-worklets';

import { DISTRACTIONS, NotificationBanner } from '@/components/onboarding/flow/Glass';
import { band, easings, springs, useLoop, useStage } from '@/components/onboarding/flow/motion';
import { PHONE_ASPECT, PhoneMock } from '@/components/onboarding/flow/PhoneMock';
import { RollingNumber } from '@/components/onboarding/flow/RollingNumber';
import { SceneCopy, SceneShell, useSceneT } from '@/components/onboarding/flow/SceneShell';
import { Icon } from '@/components/ui/Icon';
import { intentOption, onboardingStep } from '@/features/onboarding/onboardingContent';
import { haptics } from '@/services/haptics';
import { useFlipToStartDetector } from '@/services/motion/useFlipToStartDetector';
import { useSettingsStore } from '@/stores/settingsStore';
import { useI18n } from '@/i18n';
import { ob } from '@/theme/onboardingTokens';

import type { SceneProps } from './types';

const DEMO_SECONDS = 25 * 60;
const FLIP_THRESHOLD_DEG = 70;

interface MagicSceneProps extends SceneProps {
  flipped: boolean;
  onFlipped: () => void;
  /** Increments when the CTA asks the scene to perform the flip. */
  flipSignal: number;
}

function formatClock(totalSeconds: number): string {
  const m = Math.floor(totalSeconds / 60);
  const s = totalSeconds % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

/** The phone's screen before the flip: a lock screen drowning in pings. */
function BusyLockScreen({ width }: { width: number }) {
  return (
    <LinearGradient colors={['#2A1A22', '#141018', '#0B0B10']} style={styles.lock}>
      <Text style={[styles.lockTime, { fontSize: width * 0.25, marginTop: width * 0.2 }]}>9:41</Text>
      <View style={{ marginTop: width * 0.12, gap: width * 0.03, paddingHorizontal: width * 0.05, alignSelf: 'stretch' }}>
        {DISTRACTIONS.slice(0, 4).map((spec) => (
          <NotificationBanner key={spec.id} spec={spec} scale={width / 250} />
        ))}
      </View>
    </LinearGradient>
  );
}

const ORBITERS: { icon: SymbolViewProps['name']; tint: string; x: number; y: number }[] = [
  { icon: 'message.fill', tint: '#30C85A', x: -0.95, y: -0.55 },
  { icon: 'heart.fill', tint: '#FF4F7B', x: 0.98, y: -0.3 },
  { icon: 'envelope.fill', tint: '#3A8DFF', x: -1.02, y: 0.35 },
  { icon: 'play.rectangle.fill', tint: '#FF3B30', x: 0.92, y: 0.62 },
];

/** App icons with badges hovering around the phone; they drift away once it's flipped. */
function Orbiter({ spec, i, reach, calmLocal }: { spec: (typeof ORBITERS)[number]; i: number; reach: { x: number; y: number }; calmLocal: SharedValue<number> }) {
  const bob = useLoop(2600 + i * 400, { delay: i * 200 });
  const style = useAnimatedStyle(() => {
    const c = calmLocal.value;
    return {
      opacity: 1 - c,
      transform: [
        { translateX: spec.x * reach.x * (1 + c * 0.6) },
        { translateY: spec.y * reach.y + (bob.value - 0.5) * 10 - c * 20 },
        { scale: 1 - c * 0.5 },
        { rotate: `${(bob.value - 0.5) * 10}deg` },
      ],
    };
  });
  return (
    <Animated.View style={[styles.orbiter, style]}>
      <View style={[styles.orbiterIcon, { backgroundColor: spec.tint }]}>
        <Icon name={spec.icon} size={18} color="#FFFFFF" weight="semibold" />
      </View>
      <View style={styles.badge}>
        <Text style={styles.badgeText}>{(i * 7 + 3) % 19}</Text>
      </View>
    </Animated.View>
  );
}

export function MagicScene({ index, active, flipped, onFlipped, flipSignal }: MagicSceneProps) {
  const { t: tr } = useI18n();
  const step = onboardingStep(tr, 'magic');
  const { width, height } = useWindowDimensions();
  const t = useSceneT(index);
  const { calm } = useStage();
  const reduced = useReducedMotion();
  const intent = intentOption(tr, useSettingsStore((s) => s.focusIntent));
  const phoneWidth = Math.min(width * 0.36, height * 0.16, 156);
  const phoneHeight = phoneWidth * PHONE_ASPECT;

  const rotateX = useSharedValue(flipped ? 180 : 0);
  const lift = useSharedValue(0);
  const buzz = useSharedValue(0);
  const calmLocal = useSharedValue(flipped ? 1 : 0);
  const breathe = useLoop(3800);
  const hint = useLoop(1300);
  const [remaining, setRemaining] = useState(DEMO_SECONDS);
  // Latches on the first flip request so a double-tap or a CTA press mid-flip can't replay it.
  const flipStarted = useSharedValue(flipped);

  const settle = useCallback(() => {
    haptics.sessionStart();
    calm.set(withTiming(1, { duration: 1400, easing: easings.out }));
    calmLocal.set(withTiming(1, { duration: 1100, easing: easings.out }));
    onFlipped();
  }, [calm, calmLocal, onFlipped]);

  /** Runs the full flip from wherever the phone currently is (button, tap, drag release, real device). */
  const performFlip = useCallback(() => {
    if (flipStarted.get()) return;
    flipStarted.set(true);
    cancelAnimation(buzz);
    buzz.set(withTiming(0, { duration: 80 }));
    lift.set(withSequence(withTiming(1, { duration: 420, easing: easings.out }), withSpring(0, springs.soft)));
    rotateX.set(withTiming(180, { duration: reduced ? 1 : 950, easing: easings.inOut }));
    setTimeout(settle, reduced ? 0 : 650);
  }, [flipStarted, buzz, lift, rotateX, reduced, settle]);

  useEffect(() => {
    if (flipSignal > 0) performFlip();
  }, [flipSignal, performFlip]);

  // The real thing: flip the actual phone face down on a table.
  useFlipToStartDetector(performFlip, active && !flipped);

  // Before the flip the phone buzzes every couple of seconds.
  useEffect(() => {
    if (!active || flipped || reduced) return;
    buzz.set(
      withRepeat(
        withSequence(
          withDelay(1500, withTiming(1, { duration: 50 })),
          withRepeat(withTiming(-1, { duration: 55 }), 5, true),
          withTiming(0, { duration: 50 }),
        ),
        -1,
        false,
      ),
    );
    return () => cancelAnimation(buzz);
  }, [active, flipped, reduced, buzz]);

  // Timer starts the moment the phone lands face down.
  useEffect(() => {
    if (!flipped || !active) return;
    const id = setInterval(() => setRemaining((r) => Math.max(0, r - 1)), 1000);
    return () => clearInterval(id);
  }, [flipped, active]);

  const pan = Gesture.Pan()
    .enabled(!flipped)
    .activeOffsetY([-8, 8])
    .onUpdate((e) => {
      rotateX.set(Math.min(175, Math.max(0, e.translationY * 0.9)));
    })
    .onEnd((e) => {
      if (rotateX.get() > FLIP_THRESHOLD_DEG || e.velocityY > 700) {
        scheduleOnRN(performFlip);
      } else {
        rotateX.set(withSpring(0, springs.pop));
      }
    });
  const tap = Gesture.Tap()
    .enabled(!flipped)
    .onEnd(() => scheduleOnRN(performFlip));
  const gesture = Gesture.Race(pan, tap);

  const phoneStyle = useAnimatedStyle(() => {
    const v = t.value;
    // 04 → 05: the phone grows out of the light the goal dial collapsed into.
    const enter = band(v, [-1, -0.05], [0, 1]);
    const exit = band(v, [0, 1], [0, 1]);
    return {
      opacity: band(v, [-0.75, -0.3], [0, 1]),
      transform: [
        { translateX: buzz.value * 2.5 },
        { translateY: (1 - enter) * 120 - lift.value * 36 - exit * 30 + (breathe.value - 0.5) * 6 * calmLocal.value },
        { scale: (0.55 + 0.45 * enter) * (1 - calmLocal.value * 0.06) * (1 - exit * 0.15) },
      ],
    };
  });
  const burstStyle = useAnimatedStyle(() => ({
    opacity: band(t.value, [-0.8, -0.4, -0.05], [0, 0.9, 0]),
    transform: [{ scale: band(t.value, [-0.8, -0.05], [0.2, 2.6]) }],
  }));
  const auraStyle = useAnimatedStyle(() => ({
    opacity: calmLocal.value * band(breathe.value, [0, 1], [0.55, 0.95]),
    transform: [{ scale: 0.9 + breathe.value * 0.15 }],
  }));
  const shadowStyle = useAnimatedStyle(() => ({
    opacity: band(t.value, [-0.5, 0], [0, 1]) * (1 - lift.value * 0.5),
    transform: [{ scaleX: 1 - lift.value * 0.25 + calmLocal.value * 0.1 }],
  }));
  const hintStyle = useAnimatedStyle(() => ({ transform: [{ translateY: hint.value * 6 }] }));

  const hero = (
    <View style={styles.hero}>
      <View style={styles.status}>
        {flipped ? (
          <Animated.View key="on" entering={FadeInDown.springify().damping(16)} style={styles.statusCol}>
            <View style={styles.focusPill}>
              <View style={styles.focusDot} />
              <Text style={styles.focusPillText}>{intent ? tr('onb.magic.pill', { noun: intent.sessionNoun }) : tr('onb.magic.pillDefault')}</Text>
            </View>
            <RollingNumber text={formatClock(remaining)} style={styles.timer} cascadeMs={0} />
          </Animated.View>
        ) : (
          <Animated.View key="hint" entering={FadeIn.delay(500).duration(500)} exiting={FadeOut.duration(200)} style={styles.statusCol}>
            <Text style={styles.hintText}>{tr('onb.magic.swipe')}</Text>
            <Animated.View style={hintStyle}>
              <Icon name="chevron.down" size={16} color={ob.textTertiary} weight="semibold" />
            </Animated.View>
          </Animated.View>
        )}
      </View>

      <View style={styles.stage}>
        <Animated.View pointerEvents="none" style={[styles.burst, burstStyle]}>
          <Svg width={220} height={220}>
            <Defs>
              <RadialGradient id="burst" cx="50%" cy="50%" r="50%">
                <Stop offset="0" stopColor="#FFFFFF" stopOpacity={0.9} />
                <Stop offset="0.3" stopColor={ob.accentBright} stopOpacity={0.6} />
                <Stop offset="1" stopColor={ob.accent} stopOpacity={0} />
              </RadialGradient>
            </Defs>
            <Rect width={220} height={220} fill="url(#burst)" />
          </Svg>
        </Animated.View>

        <Animated.View pointerEvents="none" style={[styles.aura, { width: phoneHeight * 1.5, height: phoneHeight * 1.5 }, auraStyle]}>
          <Svg width={phoneHeight * 1.5} height={phoneHeight * 1.5}>
            <Defs>
              <RadialGradient id="aura" cx="50%" cy="50%" r="50%">
                <Stop offset="0" stopColor={ob.calm} stopOpacity={0.4} />
                <Stop offset="1" stopColor={ob.calm} stopOpacity={0} />
              </RadialGradient>
            </Defs>
            <Rect width={phoneHeight * 1.5} height={phoneHeight * 1.5} fill="url(#aura)" />
          </Svg>
        </Animated.View>

        {ORBITERS.map((spec, i) => (
          <Orbiter key={i} spec={spec} i={i} reach={{ x: phoneWidth * 0.95, y: phoneHeight * 0.45 }} calmLocal={calmLocal} />
        ))}

        <View style={{ width: phoneWidth, height: phoneHeight }}>
          <Animated.View pointerEvents="none" style={[styles.shadow, { top: phoneHeight - 4, left: -phoneWidth * 0.4 }, shadowStyle]}>
            <Svg width={phoneWidth * 1.8} height={40}>
              <Defs>
                <RadialGradient id="magicShadow" cx="50%" cy="50%" r="50%">
                  <Stop offset="0" stopColor="#000" stopOpacity={0.8} />
                  <Stop offset="1" stopColor="#000" stopOpacity={0} />
                </RadialGradient>
              </Defs>
              <Ellipse cx={phoneWidth * 0.9} cy={20} rx={phoneWidth * 0.9} ry={14} fill="url(#magicShadow)" />
            </Svg>
          </Animated.View>
          <GestureDetector gesture={gesture}>
            <Animated.View style={phoneStyle} accessible accessibilityRole="button" accessibilityLabel={tr('onb.magic.a11y')}>
              <PhoneMock width={phoneWidth} rotateX={rotateX}>
                <BusyLockScreen width={phoneWidth} />
              </PhoneMock>
            </Animated.View>
          </GestureDetector>
        </View>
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
      copy={
        <SceneCopy
          t={t}
          eyebrow={step.eyebrow}
          title={step.title}
          subtitle={flipped ? tr('onb.magic.flipped') : step.subtitle}
          eyebrowColor={flipped ? ob.calm : ob.accentBright}
        />
      }
    />
  );
}

const styles = StyleSheet.create({
  hero: {
    flex: 1,
  },
  status: {
    height: 104,
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  statusCol: {
    alignItems: 'center',
    gap: 6,
  },
  hintText: {
    color: ob.textTertiary,
    fontSize: 14,
    fontWeight: '500',
  },
  focusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    height: 28,
    borderRadius: 14,
    backgroundColor: 'rgba(97,217,194,0.12)',
  },
  focusDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: ob.calm,
  },
  focusPillText: {
    color: ob.calm,
    fontSize: 13,
    fontWeight: '600',
  },
  timer: {
    fontSize: 52,
    fontWeight: '700',
    letterSpacing: -1.5,
    color: ob.text,
  },
  stage: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  burst: {
    position: 'absolute',
    width: 220,
    height: 220,
  },
  aura: {
    position: 'absolute',
  },
  shadow: {
    position: 'absolute',
  },
  orbiter: {
    position: 'absolute',
  },
  orbiterIcon: {
    width: 40,
    height: 40,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badge: {
    position: 'absolute',
    top: -6,
    right: -7,
    minWidth: 20,
    height: 20,
    paddingHorizontal: 5,
    borderRadius: 10,
    backgroundColor: '#FF3B30',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: ob.bg,
  },
  badgeText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
  },
  lock: {
    flex: 1,
    alignItems: 'center',
  },
  lockTime: {
    color: 'rgba(255,255,255,0.92)',
    fontWeight: '600',
    letterSpacing: -1,
  },
});
