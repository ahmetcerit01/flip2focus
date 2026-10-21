import { LinearGradient } from 'expo-linear-gradient';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  FadeIn,
  FadeInDown,
  FadeOut,
  FadeOutUp,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import { Palette } from '@/theme/tokens';
import { ob, obLayout, obType } from '@/theme/onboardingTokens';

import { band, springs, useLoop, useStage } from './motion';

interface StageCTAProps {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  loading?: boolean;
  hint?: string;
}

const PRO_STEP = 6;

/**
 * One persistent CTA for the whole flow. It never remounts between steps:
 * the label cross-fades, and as the stage approaches Pro the quiet white pill
 * morphs into the brand gradient with a glow and a shimmer sweep — the single
 * moment in the flow that is allowed to shout.
 */
export function StageCTA({ label, onPress, disabled, loading, hint }: StageCTAProps) {
  const { progress } = useStage();
  const pressed = useSharedValue(0);
  const shimmer = useLoop(2600, { reverse: false, delay: 600 });

  const containerStyle = useAnimatedStyle(() => {
    const pro = band(progress.value, [PRO_STEP - 1, PRO_STEP], [0, 1]);
    return {
      opacity: withTiming(disabled ? 0.38 : 1, { duration: 220 }),
      shadowOpacity: pro * 0.55,
      transform: [{ scale: 1 - pressed.value * 0.035 }],
    };
  });
  const gradientStyle = useAnimatedStyle(() => ({
    opacity: band(progress.value, [PRO_STEP - 1, PRO_STEP], [0, 1]),
  }));
  const shimmerStyle = useAnimatedStyle(() => ({
    opacity: band(progress.value, [PRO_STEP - 0.3, PRO_STEP], [0, 1]),
    // Sweep for the first 45% of the loop, then rest off-screen.
    transform: [{ translateX: band(shimmer.value, [0, 0.45], [-160, 420]) }, { rotate: '18deg' }],
  }));

  return (
    <View style={styles.wrap}>
      <Pressable
        onPress={onPress}
        disabled={disabled || loading}
        onPressIn={() => (pressed.value = withSpring(1, springs.press))}
        onPressOut={() => (pressed.value = withSpring(0, springs.press))}
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityState={{ disabled: !!disabled, busy: !!loading }}
      >
        <Animated.View style={[styles.button, containerStyle]}>
          <View style={styles.clip}>
            <View style={[StyleSheet.absoluteFill, { backgroundColor: ob.ctaLight }]} />
            <Animated.View style={[StyleSheet.absoluteFill, gradientStyle]}>
              <LinearGradient
                colors={[Palette.blue, Palette.mint, Palette.lime]}
                start={{ x: 0, y: 0.5 }}
                end={{ x: 1, y: 0.5 }}
                style={StyleSheet.absoluteFill}
              />
            </Animated.View>
            <Animated.View style={[styles.shimmer, shimmerStyle]}>
              <LinearGradient
                colors={['rgba(255,255,255,0)', 'rgba(255,255,255,0.55)', 'rgba(255,255,255,0)']}
                start={{ x: 0, y: 0.5 }}
                end={{ x: 1, y: 0.5 }}
                style={StyleSheet.absoluteFill}
              />
            </Animated.View>
            {loading ? (
              <ActivityIndicator color={ob.ctaInk} />
            ) : (
              <Animated.Text
                key={label}
                entering={FadeInDown.duration(260).springify().damping(18)}
                exiting={FadeOutUp.duration(160)}
                style={styles.label}
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.7}
              >
                {label}
              </Animated.Text>
            )}
          </View>
        </Animated.View>
      </Pressable>

      <View style={styles.hintSlot}>
        {hint ? (
          <Animated.View key={hint} entering={FadeIn.duration(300)} exiting={FadeOut.duration(150)}>
            <Text style={styles.hint} numberOfLines={3} adjustsFontSizeToFit minimumFontScale={0.8}>{hint}</Text>
          </Animated.View>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    paddingHorizontal: obLayout.gutter,
  },
  button: {
    height: obLayout.ctaHeight,
    borderRadius: obLayout.ctaHeight / 2,
    shadowColor: ob.accent,
    shadowRadius: 22,
    shadowOffset: { width: 0, height: 8 },
  },
  clip: {
    flex: 1,
    borderRadius: obLayout.ctaHeight / 2,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  shimmer: {
    position: 'absolute',
    top: -30,
    bottom: -30,
    left: 0,
    width: 70,
  },
  label: {
    ...obType.cta,
    color: ob.ctaInk,
  },
  hintSlot: {
    height: 44,
    paddingHorizontal: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  hint: {
    color: ob.textTertiary,
    fontSize: 13,
    letterSpacing: -0.1,
    textAlign: 'center',
  },
});
