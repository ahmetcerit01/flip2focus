import { useState } from 'react';
import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Animated, { FadeIn, FadeOut, useAnimatedStyle } from 'react-native-reanimated';

import { GoalDial } from '@/components/onboarding/flow/GoalDial';
import { band } from '@/components/onboarding/flow/motion';
import { SceneCopy, SceneShell, useSceneT } from '@/components/onboarding/flow/SceneShell';
import { SegmentedPills } from '@/components/onboarding/flow/SegmentedPills';
import {
  GOAL_MAX_MINUTES,
  GOAL_MIN_MINUTES,
  GOAL_OPTIONS,
  GOAL_STEP_MINUTES,
  goalPresetPosition,
  intentOption, onboardingStep } from '@/features/onboarding/onboardingContent';
import { useI18n } from '@/i18n';
import { formatHoursMinutes, goalShort } from '@/i18n/durations';
import { haptics } from '@/services/haptics';
import { useSettingsStore } from '@/stores/settingsStore';
import { ob, obLayout } from '@/theme/onboardingTokens';

import type { SceneProps } from './types';


export function GoalScene({ index, active }: SceneProps) {
  const { t: tr, locale } = useI18n();
  const pillLabels = GOAL_OPTIONS.map((m) => goalShort(tr, m));
  const step = onboardingStep(tr, 'goal');
  const { width, height } = useWindowDimensions();
  const t = useSceneT(index);
  const goal = useSettingsStore((s) => s.dailyGoalMinutes);
  const setGoal = useSettingsStore((s) => s.setDailyGoalMinutes);
  const intent = intentOption(tr, useSettingsStore((s) => s.focusIntent));
  const [weeklyPre, weeklyPost] = tr('onb.goal.weekly', { time: '\u0000' }).split('\u0000');
  const dialSize = Math.min(width * 0.68, height * 0.32, 290);
  // Latches on first appearance so the dial fills once, then only re-springs on changes.
  const [live, setLive] = useState(active);
  if (active && !live) setLive(true);

  // 04 → 05: the dial collapses into a point of light that the Magic phone grows out of.
  const dialStyle = useAnimatedStyle(() => {
    const v = t.value;
    if (v < 0) {
      return {
        opacity: band(v, [-0.8, -0.1], [0, 1]),
        transform: [{ scale: band(v, [-1, 0], [0.82, 1]) }, { rotate: `${band(v, [-1, 0], [-40, 0])}deg` }],
      };
    }
    return {
      opacity: band(v, [0.35, 0.7], [1, 0]),
      transform: [{ translateY: band(v, [0, 0.7], [0, 34]) }, { scale: band(v, [0, 0.7], [1, 0.18]) }, { rotate: `${v * 120}deg` }],
    };
  });
  const controlsStyle = useAnimatedStyle(() => {
    const v = t.value;
    return {
      opacity: v < 0 ? band(v, [-0.5, 0], [0, 1]) : band(v, [0, 0.3], [1, 0]),
      transform: [{ translateY: v < 0 ? band(v, [-1, 0], [40, 0]) : band(v, [0, 0.4], [0, 24]) }],
    };
  });

  // -1 while the dial sits between presets; the thumb still glides to the matching spot.
  const selectedIndex = (GOAL_OPTIONS as readonly number[]).indexOf(goal);
  const suggested = intent?.suggestedGoal === goal;

  const hero = (
    <View style={styles.hero}>
      <Animated.View style={[styles.dialWrap, dialStyle]}>
        <GoalDial
          size={dialSize}
          minutes={goal}
          minMinutes={GOAL_MIN_MINUTES}
          maxMinutes={GOAL_MAX_MINUTES}
          step={GOAL_STEP_MINUTES}
          live={live}
          onChange={setGoal}
        />
      </Animated.View>

      <Animated.View style={[styles.controls, controlsStyle]}>
        <View style={styles.tagSlot}>
          {suggested && intent ? (
            <Animated.View entering={FadeIn.duration(260)} exiting={FadeOut.duration(140)} style={styles.tag}>
              <Text style={styles.tagText}>{tr('onb.goal.suggested', { intent: intent.label.toLocaleLowerCase(locale === 'tr' ? 'tr-TR' : 'en-US') })}</Text>
            </Animated.View>
          ) : null}
        </View>
        <SegmentedPills
          options={pillLabels}
          selectedIndex={selectedIndex}
          position={goalPresetPosition(goal)}
          onChange={(i) => {
            if (GOAL_OPTIONS[i] === goal) return;
            haptics.selection();
            setGoal(GOAL_OPTIONS[i]);
          }}
        />
        <Animated.Text entering={FadeIn.duration(380)} style={styles.weekly}>
          {weeklyPre}
          <Text style={styles.weeklyStrong}>{formatHoursMinutes(tr, goal * 7 * 60)}</Text>
          {weeklyPost}
        </Animated.Text>
      </Animated.View>
    </View>
  );

  return (
    <SceneShell
      index={index}
      active={active}
      layout="copy-first"
      customHeroTransition
      exitFade={0.85}
      hero={hero}
      copy={<SceneCopy t={t} eyebrow={step.eyebrow} title={step.title} />}
    />
  );
}

const styles = StyleSheet.create({
  hero: {
    flex: 1,
    justifyContent: 'space-evenly',
    paddingHorizontal: obLayout.gutter,
  },
  dialWrap: {
    alignItems: 'center',
  },
  controls: {
    gap: 14,
  },
  tagSlot: {
    height: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tag: {
    paddingHorizontal: 10,
    height: 24,
    borderRadius: 12,
    justifyContent: 'center',
    backgroundColor: 'rgba(97,217,194,0.12)',
  },
  tagText: {
    color: ob.calm,
    fontSize: 12,
    fontWeight: '600',
  },
  weekly: {
    textAlign: 'center',
    color: ob.textSecondary,
    fontSize: 15,
    letterSpacing: -0.2,
  },
  weeklyStrong: {
    color: ob.text,
    fontWeight: '700',
  },
});
