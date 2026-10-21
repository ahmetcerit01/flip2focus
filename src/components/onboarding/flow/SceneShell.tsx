import { PropsWithChildren, ReactNode } from 'react';
import { StyleSheet, View, type ViewStyle } from 'react-native';
import Animated, { FadeIn, FadeOut, useAnimatedStyle, useDerivedValue, type SharedValue } from 'react-native-reanimated';

import { ob, obLayout, obType } from '@/theme/onboardingTokens';

import { band, useStage } from './motion';

/** t = progress - index. Negative while upcoming, positive once passed. */
export function useSceneT(index: number): SharedValue<number> {
  const { progress } = useStage();
  return useDerivedValue(() => progress.value - index);
}

interface CopyProps {
  t: SharedValue<number>;
  eyebrow: string;
  title: string;
  subtitle?: string;
  align?: 'center' | 'left';
  eyebrowColor?: string;
}

/**
 * Eyebrow, title and subtitle travel at different speeds (parallax depth 1 →
 * 1.7) and arrive in reading order — a staggered reveal that also plays in
 * reverse when the user goes back.
 */
function CopyLine({ t, depth, order, children, style }: PropsWithChildren<{ t: SharedValue<number>; depth: number; order: number; style?: ViewStyle }>) {
  const animated = useAnimatedStyle(() => {
    const v = t.value;
    const opacity = v < 0 ? band(v, [-0.75 + order * 0.12, -0.1 + order * 0.05], [0, 1]) : band(v, [0, 0.4], [1, 0]);
    return {
      opacity,
      transform: [{ translateY: v < 0 ? -v * 26 * depth : -v * 16 * depth }],
    };
  });
  return <Animated.View style={[style, animated]}>{children}</Animated.View>;
}

export function SceneCopy({ t, eyebrow, title, subtitle, align = 'center', eyebrowColor = ob.accentBright }: CopyProps) {
  const textAlign = align;
  return (
    <View style={[styles.copy, align === 'center' && styles.copyCenter]}>
      <CopyLine t={t} depth={1} order={0}>
        <Animated.Text style={[styles.eyebrow, { color: eyebrowColor, textAlign }]}>{eyebrow}</Animated.Text>
      </CopyLine>
      <CopyLine t={t} depth={1.35} order={1}>
        <Animated.Text style={[styles.title, { textAlign }]} accessibilityRole="header" adjustsFontSizeToFit numberOfLines={3} minimumFontScale={0.7}>
          {title}
        </Animated.Text>
      </CopyLine>
      {subtitle ? (
        <CopyLine t={t} depth={1.7} order={2}>
          <Animated.Text
            key={subtitle}
            entering={FadeIn.duration(420)}
            exiting={FadeOut.duration(180)}
            style={[styles.subtitle, { textAlign }]}
          >
            {subtitle}
          </Animated.Text>
        </CopyLine>
      ) : null}
    </View>
  );
}

interface SceneShellProps {
  index: number;
  active: boolean;
  /** 'hero-first' = hero above copy (cinematic); 'copy-first' = question above controls. */
  layout: 'hero-first' | 'copy-first';
  hero: ReactNode;
  copy: ReactNode;
  /** Skip the default hero depth transition when the scene choreographs its own. */
  customHeroTransition?: boolean;
  heroStyle?: ViewStyle;
  /** How far past centre (in t) the scene takes to fade out. Longer lets a hero finish a hand-off. */
  exitFade?: number;
}

/**
 * Reusable screen pattern for every onboarding step. Owns the scene's
 * cross-fade and the hero's default depth move (incoming zooms down into
 * place, outgoing recedes and lifts away), so individual scenes only describe
 * what is special about them.
 */
export function SceneShell({ index, active, layout, hero, copy, customHeroTransition, heroStyle, exitFade = 0.55 }: SceneShellProps) {
  const t = useSceneT(index);

  const sceneStyle = useAnimatedStyle(() => {
    const v = t.value;
    return { opacity: v < 0 ? band(v, [-0.8, -0.05], [0, 1]) : band(v, [0, exitFade], [1, 0]) };
  });

  const heroAnimated = useAnimatedStyle(() => {
    if (customHeroTransition) return {};
    const v = t.value;
    return {
      transform: [
        { translateY: v < 0 ? band(v, [-1, 0], [50, 0]) : band(v, [0, 1], [0, -40]) },
        { scale: v < 0 ? band(v, [-1, 0], [1.08, 1]) : band(v, [0, 1], [1, 0.9]) },
      ],
    };
  });

  const heroNode = (
    <Animated.View style={[styles.hero, heroStyle, heroAnimated]} pointerEvents="box-none">
      {hero}
    </Animated.View>
  );

  return (
    <Animated.View
      style={[StyleSheet.absoluteFill, sceneStyle]}
      pointerEvents={active ? 'box-none' : 'none'}
      accessibilityElementsHidden={!active}
      importantForAccessibility={active ? 'auto' : 'no-hide-descendants'}
    >
      {layout === 'copy-first' ? <View style={styles.copyFirst}>{copy}</View> : null}
      {heroNode}
      {layout === 'hero-first' ? copy : null}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  hero: {
    flex: 1,
  },
  copyFirst: {
    paddingTop: 20,
  },
  copy: {
    paddingHorizontal: obLayout.gutter,
    paddingBottom: 8,
  },
  copyCenter: {
    alignItems: 'center',
  },
  eyebrow: {
    ...obType.eyebrow,
    marginBottom: 10,
  },
  title: {
    ...obType.title,
    color: ob.text,
  },
  subtitle: {
    ...obType.subtitle,
    color: ob.textSecondary,
    marginTop: 12,
    maxWidth: 340,
  },
});
