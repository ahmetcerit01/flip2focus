import { LinearGradient } from 'expo-linear-gradient';
import { useEffect } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Defs, Ellipse, LinearGradient as SvgGradient, Path, RadialGradient, Stop } from 'react-native-svg';

import { useLoop } from '@/components/onboarding/flow/motion';
import { useI18n } from '@/i18n';
import { PhoneMock } from '@/components/onboarding/flow/PhoneMock';
import { useWorldTheme } from '@/theme/worldTheme';

interface FlipToBeginCardProps {
  sessionLabel: string;
  blockedAppCount: number;
  starting: boolean;
  onStart: () => void;
}

const PHONE_W = 50;
/** Face down, lying on the table, seen from above at an angle. */
const DOWN = 102;
const UP = DOWN - 180;
const PRESS = { damping: 18, stiffness: 420, mass: 0.6 };

function Ripple({ delay, color }: { delay: number; color: string }) {
  const loop = useLoop(2600, { reverse: false, delay });
  const style = useAnimatedStyle(() => ({
    opacity: (1 - loop.value) * 0.7,
    transform: [{ scaleX: 0.5 + loop.value * 0.75 }, { scaleY: (0.5 + loop.value * 0.75) * 0.36 }],
  }));
  return <Animated.View style={[styles.ripple, { borderColor: color }, style]} />;
}

/**
 * The primary action. A phone lies face down on rippling light, every few
 * seconds lifts, shows its screen and flips back down — teaching the gesture
 * without words. Tap anywhere on the card to start instead.
 */
export function FlipToBeginCard({ sessionLabel, blockedAppCount, starting, onStart }: FlipToBeginCardProps) {
  const t = useWorldTheme();
  const { t: tr } = useI18n();
  const reduced = useReducedMotion();
  const rotateX = useSharedValue(DOWN);
  const hover = useSharedValue(0);
  const pressed = useSharedValue(0);
  const float = useLoop(3200);

  useEffect(() => {
    if (reduced) return;
    const ease = Easing.bezier(0.65, 0, 0.35, 1);
    rotateX.value = withRepeat(
      withSequence(
        withDelay(2200, withTiming(UP + 360, { duration: 1150, easing: ease })),
        withDelay(650, withTiming(DOWN + 360, { duration: 1150, easing: ease })),
      ),
      -1,
      false,
    );
    hover.value = withRepeat(
      withSequence(
        withDelay(2200, withTiming(1, { duration: 575, easing: Easing.out(Easing.quad) })),
        withTiming(0.85, { duration: 575 }),
        withDelay(650, withTiming(1, { duration: 400 })),
        withTiming(0, { duration: 700, easing: Easing.in(Easing.quad) }),
      ),
      -1,
      false,
    );
    return () => {
      cancelAnimation(rotateX);
      cancelAnimation(hover);
    };
  }, [reduced, rotateX, hover]);

  const phoneStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: -hover.value * 12 + (float.value - 0.5) * 1.5 }, { rotate: '-18deg' }, { scale: 0.96 + hover.value * 0.04 }],
  }));
  const poolStyle = useAnimatedStyle(() => ({ opacity: (1 - hover.value * 0.5) * t.glowOpacity, transform: [{ scaleX: 1 - hover.value * 0.2 }] }));
  const arrowStyle = useAnimatedStyle(() => ({ opacity: 0.55 + float.value * 0.45, transform: [{ translateY: float.value * 3 }] }));
  const cardStyle = useAnimatedStyle(() => ({ transform: [{ scale: 1 - pressed.value * 0.02 }] }));

  const details = [sessionLabel, blockedAppCount > 0 ? tr('apps.blocked', { count: blockedAppCount }) : null]
    .filter(Boolean)
    .join(', ');

  return (
    <Pressable
      onPress={onStart}
      disabled={starting}
      onPressIn={() => (pressed.value = withSpring(1, PRESS))}
      onPressOut={() => (pressed.value = withSpring(0, PRESS))}
      accessibilityRole="button"
      accessibilityLabel={tr('home.flip.a11y', { details })}
      accessibilityHint={tr('home.flip.hint')}
    >
      <Animated.View
        style={[styles.card, { backgroundColor: t.card, borderColor: t.cardBorder, shadowColor: t.shadow, shadowOpacity: t.shadowOpacity }, cardStyle]}
      >
        <View style={[StyleSheet.absoluteFill, styles.clip]}>
          <LinearGradient
            colors={['rgba(0,0,0,0)', t.heroWash[0]]}
            start={{ x: 0.3, y: 0.2 }}
            end={{ x: 1, y: 1 }}
            style={StyleSheet.absoluteFill}
          />
        </View>

        <View style={styles.text}>
          <Text style={[styles.title, { color: t.text }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>
            {tr('home.flip.lead')}{' '}
            <Text style={[styles.titleAccent, { color: t.limeText, textShadowColor: t.scheme === 'dark' ? t.limeGlow : 'transparent' }]}>{tr('home.flip.accent')}</Text>
          </Text>
          <Text style={[styles.subtitle, { color: t.textSecondary }]} numberOfLines={3} adjustsFontSizeToFit minimumFontScale={0.8}>{tr('home.flip.subtitle')}</Text>
        </View>

        <View style={styles.art} pointerEvents="none">
          <Animated.View style={[styles.pool, poolStyle]}>
            <Svg width={170} height={70}>
              <Defs>
                <RadialGradient id="flipPool" cx="50%" cy="50%" r="50%">
                  <Stop offset="0" stopColor={t.lime} stopOpacity={0.45} />
                  <Stop offset="1" stopColor={t.lime} stopOpacity={0} />
                </RadialGradient>
              </Defs>
              <Ellipse cx={85} cy={35} rx={85} ry={30} fill="url(#flipPool)" />
            </Svg>
          </Animated.View>
          <View style={styles.rippleCenter}>
            <Ripple delay={0} color={t.lime} />
            <Ripple delay={870} color={t.lime} />
            <Ripple delay={1740} color={t.lime} />
          </View>

          <Animated.View style={[styles.arrow, arrowStyle]}>
            <Svg width={56} height={46}>
              <Defs>
                <SvgGradient id="flipArrow" x1="0" y1="0" x2="1" y2="1">
                  <Stop offset="0" stopColor={t.lime} stopOpacity={0.2} />
                  <Stop offset="1" stopColor={t.lime} />
                </SvgGradient>
              </Defs>
              <Path d="M 4 10 C 20 0, 42 2, 46 30" stroke="url(#flipArrow)" strokeWidth={2.6} strokeLinecap="round" fill="none" />
              <Path d="M 38 25 L 46.5 36 L 53 24" stroke={t.lime} strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round" fill="none" />
            </Svg>
          </Animated.View>

          <Animated.View style={[styles.phone, phoneStyle]}>
            <PhoneMock width={PHONE_W} rotateX={rotateX}>
              <LinearGradient colors={['#13202A', '#070A0E']} style={styles.screen}>
                <View style={[styles.screenRing, { borderColor: t.lime }]} />
              </LinearGradient>
            </PhoneMock>
          </Animated.View>
        </View>

        {starting ? <ActivityIndicator style={styles.spinner} color={t.limeText} /> : null}
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    height: 122,
    borderRadius: 26,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 8 },
  },
  clip: {
    borderRadius: 25,
    overflow: 'hidden',
  },
  text: {
    flex: 1,
    paddingLeft: 20,
  },
  title: {
    fontSize: 27,
    fontWeight: '700',
    letterSpacing: -0.9,
  },
  titleAccent: {
    textShadowRadius: 7,
    textShadowOffset: { width: 0, height: 0 },
  },
  subtitle: {
    fontSize: 14.5,
    lineHeight: 20,
    marginTop: 6,
    letterSpacing: -0.2,
  },
  art: {
    width: 150,
    height: 122,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pool: {
    position: 'absolute',
    top: 52,
    left: -10,
  },
  rippleCenter: {
    position: 'absolute',
    top: 68,
    left: 75,
    width: 0,
    height: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ripple: {
    position: 'absolute',
    width: 130,
    height: 130,
    borderRadius: 65,
    borderWidth: 1.5,
  },
  arrow: {
    position: 'absolute',
    top: 6,
    right: 14,
  },
  phone: {
    marginTop: -6,
  },
  screen: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  screenRing: {
    width: 26,
    height: 26,
    borderRadius: 13,
    borderWidth: 2,
  },
  spinner: {
    position: 'absolute',
    right: 20,
    top: 14,
  },
});
