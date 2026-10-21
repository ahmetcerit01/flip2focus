import { useState } from 'react';
import { Pressable, StyleSheet, Text, View, type LayoutChangeEvent } from 'react-native';
import Animated, {
  FadeIn,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';

import { DISTRACTIONS, NotificationBanner, type NotificationSpec } from '@/components/onboarding/flow/Glass';
import { band, easings, stagger, useLoop, useReveal } from '@/components/onboarding/flow/motion';
import { SceneCopy, SceneShell, useSceneT } from '@/components/onboarding/flow/SceneShell';
import { onboardingStep } from '@/features/onboarding/onboardingContent';
import { haptics } from '@/services/haptics';
import { useI18n } from '@/i18n';
import { ob } from '@/theme/onboardingTokens';

import type { SceneProps } from './types';

/** Scatter layout, in fractions of the hero's half-size from its centre. Depth < 1 sits further back. */
const SCATTER = [
  { x: -0.3, y: -0.82, rot: -5, depth: 0.82 },
  { x: 0.34, y: -0.5, rot: 4, depth: 1 },
  { x: -0.36, y: -0.14, rot: -2, depth: 0.9 },
  { x: 0.3, y: 0.2, rot: 6, depth: 0.78 },
  { x: -0.26, y: 0.52, rot: 3, depth: 1 },
  { x: 0.32, y: 0.84, rot: -4, depth: 0.86 },
] as const;

const CARDS = DISTRACTIONS.slice(0, SCATTER.length);
const CARD_WIDTH = 232;

interface FloatingCardProps {
  spec: NotificationSpec;
  slot: (typeof SCATTER)[number];
  i: number;
  box: { w: number; h: number };
  reveal: SharedValue<number>;
  t: SharedValue<number>;
  bob: SharedValue<number>;
  onDismiss: () => void;
}

function FloatingCard({ spec, slot, i, box, reveal, t, bob, onDismiss }: FloatingCardProps) {
  const { t: tr } = useI18n();
  const dismissed = useSharedValue(0);
  const [gone, setGone] = useState(false);
  const tx = slot.x * box.w * 0.5;
  const ty = slot.y * box.h * 0.5;
  const distance = Math.hypot(tx, ty) || 1;

  const style = useAnimatedStyle(() => {
    // Burst: every card starts at the centre — where the Welcome phone just shrank to.
    const s = stagger(reveal.value, i, 0.07, 0.38);
    const e = 1 - Math.pow(1 - s, 3);
    // Dissolve: on exit each card drifts radially outward and fades, slightly out of sync.
    const exit = band(t.value, [0.02 * i, 0.32 + 0.03 * i], [0, 1]);
    const push = 1 + exit * 0.55;
    const phase = bob.value * Math.PI * 2 + i * 1.3;
    const flick = dismissed.value;
    return {
      opacity: e * (1 - exit) * (1 - flick) * band(slot.depth, [0.78, 1], [0.7, 1]),
      zIndex: Math.round(slot.depth * 10),
      transform: [
        { translateX: tx * e * push + Math.sin(phase) * 3 + flick * Math.sign(tx || 1) * 220 },
        { translateY: ty * e * push + Math.cos(phase) * 6 + (ty / distance) * exit * 20 },
        { rotate: `${slot.rot * e + Math.sin(phase) * 1.2 + flick * Math.sign(tx || 1) * 14}deg` },
        { scale: (0.3 + 0.7 * e) * slot.depth * (1 + exit * 0.18) },
      ],
    };
  });

  return (
    <Animated.View style={[styles.cardAnchor, { marginLeft: -CARD_WIDTH / 2 }, style]}>
      <Pressable
        disabled={gone}
        onPress={() => {
          setGone(true);
          haptics.tap();
          dismissed.value = withTiming(1, { duration: 420, easing: easings.out });
          onDismiss();
        }}
        accessibilityRole="button"
        accessibilityLabel={tr('onb.problem.dismiss', { app: tr(`onb.notif.${spec.id}.app`) })}
      >
        <NotificationBanner spec={spec} style={{ width: CARD_WIDTH }} />
      </Pressable>
    </Animated.View>
  );
}

export function ProblemScene({ index, active }: SceneProps) {
  const { t: tr } = useI18n();
  const step = onboardingStep(tr, 'problem');
  const t = useSceneT(index);
  const reveal = useReveal(active, 1300, 60);
  const bob = useLoop(5200, { reverse: false });
  const [box, setBox] = useState({ w: 0, h: 0 });
  const [cleared, setCleared] = useState(0);

  const onLayout = (e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    setBox({ w: width, h: height - 60 });
  };

  const hero = (
    <View style={styles.hero} onLayout={onLayout}>
      {box.w > 0
        ? CARDS.map((spec, i) => (
            <FloatingCard
              key={spec.id}
              spec={spec}
              slot={SCATTER[i]}
              i={i}
              box={box}
              reveal={reveal}
              t={t}
              bob={bob}
              onDismiss={() => setCleared((c) => c + 1)}
            />
          ))
        : null}
      {cleared >= CARDS.length ? (
        <Animated.View entering={FadeIn.delay(250).duration(700)} style={styles.calmNote}>
          <Text style={styles.calmText}>{tr('onb.problem.calm')}</Text>
        </Animated.View>
      ) : null}
    </View>
  );

  return (
    <SceneShell
      index={index}
      active={active}
      layout="hero-first"
      customHeroTransition
      hero={hero}
      copy={<SceneCopy t={t} eyebrow={step.eyebrow} title={step.title} subtitle={step.subtitle} eyebrowColor="#FF8A78" />}
    />
  );
}

const styles = StyleSheet.create({
  hero: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardAnchor: {
    position: 'absolute',
    left: '50%',
    top: '50%',
    marginTop: -26,
  },
  calmNote: {
    position: 'absolute',
  },
  calmText: {
    color: ob.calm,
    fontSize: 17,
    fontWeight: '600',
    letterSpacing: -0.3,
  },
});
