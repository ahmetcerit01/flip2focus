import { useEffect, useState } from 'react';
import { StyleSheet, Text, useWindowDimensions, View, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, type SharedValue } from 'react-native-reanimated';
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg';

import { GlassCard } from '@/components/onboarding/flow/Glass';
import { band, stagger, useLoop, useReveal } from '@/components/onboarding/flow/motion';
import { RollingNumber, zeroed } from '@/components/onboarding/flow/RollingNumber';
import { SceneCopy, SceneShell, useSceneT } from '@/components/onboarding/flow/SceneShell';
import { Icon } from '@/components/ui/Icon';
import { onboardingStep } from '@/features/onboarding/onboardingContent';
import { formatHoursMinutes } from '@/i18n/durations';
import { FOCUS_POINTS_PER_MINUTE } from '@/features/focus/sessionReward';
import { useI18n } from '@/i18n';
import { useSettingsStore } from '@/stores/settingsStore';
import { ob, obLayout } from '@/theme/onboardingTokens';

import type { SceneProps } from './types';

/** Shape of an illustrative week, scaled by the user's own goal. */
const WEEK_SHAPE = [0.6, 1.1, 1.0, 0.45, 1.25, 1.05, 0.85];
const STREAK_DAYS = 7;

/**
 * 06 → 07: on exit every card is pulled toward one point — the spot the Pro
 * medallion rises from — so the journey literally condenses into the offer.
 */
function useConvergeStyle(t: SharedValue<number>, reveal: SharedValue<number>, i: number, toward: { x: number; y: number }) {
  return useAnimatedStyle(() => {
    const enter = stagger(reveal.value, i, 0.12, 0.4);
    const e = 1 - Math.pow(1 - enter, 3);
    const exit = band(t.value, [0, 0.6], [0, 1]);
    return {
      opacity: e * (1 - band(t.value, [0.3, 0.65], [0, 1])),
      transform: [
        { translateX: toward.x * exit },
        { translateY: (1 - e) * 30 + toward.y * exit },
        { scale: (0.95 + 0.05 * e) * (1 - exit * 0.35) },
      ],
    };
  });
}

function Bar({ i, ratio, maxHeight, reveal, onGoal }: { i: number; ratio: number; maxHeight: number; reveal: SharedValue<number>; onGoal: boolean }) {
  const style = useAnimatedStyle(() => {
    const g = stagger(reveal.value, i, 0.05, 0.35);
    return { height: Math.max(4, maxHeight * ratio * (1 - Math.pow(1 - g, 3))) };
  });
  return (
    <View style={[styles.barSlot, { height: maxHeight }]}>
      <Animated.View style={[styles.bar, { backgroundColor: onGoal ? ob.calm : 'rgba(255,255,255,0.22)' }, style]} />
    </View>
  );
}

function Flame() {
  const flicker = useLoop(900);
  const glow = useLoop(1800);
  const flameStyle = useAnimatedStyle(() => ({
    transform: [{ scale: 1 + (flicker.value - 0.5) * 0.12 }, { rotate: `${(flicker.value - 0.5) * 8}deg` }],
  }));
  const glowStyle = useAnimatedStyle(() => ({ opacity: 0.45 + glow.value * 0.45, transform: [{ scale: 0.9 + glow.value * 0.25 }] }));
  return (
    <View style={styles.flameWrap}>
      <Animated.View style={[StyleSheet.absoluteFill, glowStyle]}>
        <Svg width={56} height={56}>
          <Defs>
            <RadialGradient id="flameGlow" cx="50%" cy="50%" r="50%">
              <Stop offset="0" stopColor={ob.flame} stopOpacity={0.7} />
              <Stop offset="1" stopColor={ob.flame} stopOpacity={0} />
            </RadialGradient>
          </Defs>
          <Rect width={56} height={56} fill="url(#flameGlow)" />
        </Svg>
      </Animated.View>
      <Animated.View style={flameStyle}>
        <Icon name="flame.fill" size={26} color={ob.flame} />
      </Animated.View>
    </View>
  );
}

function ProgressLine({ fraction, reveal }: { fraction: number; reveal: SharedValue<number> }) {
  const style = useAnimatedStyle(() => ({ width: `${fraction * 100 * band(reveal.value, [0.35, 0.95], [0, 1])}%` }));
  return (
    <View style={styles.progressTrack}>
      <Animated.View style={[styles.progressFill, style]} />
    </View>
  );
}

export function JourneyScene({ index, active }: SceneProps) {
  const { t: tr, formatNumber, narrowWeekdays } = useI18n();
  const days = narrowWeekdays();
  const step = onboardingStep(tr, 'journey');
  const { height } = useWindowDimensions();
  const t = useSceneT(index);
  const reveal = useReveal(active, 1600, 150);
  const goal = useSettingsStore((s) => s.dailyGoalMinutes);
  const [live, setLive] = useState(false);
  useEffect(() => {
    if (!active) return;
    const id = setTimeout(() => setLive(true), 350);
    return () => clearTimeout(id);
  }, [active]);

  const week = WEEK_SHAPE.map((r) => Math.round(r * goal));
  const total = week.reduce((a, b) => a + b, 0);
  const daysOnGoal = week.filter((m) => m >= goal).length;
  const peak = Math.max(...week);
  const compact = height < 720;
  const chartHeight = compact ? 56 : Math.min(96, height * 0.1);

  const totalText = formatHoursMinutes(tr, total * 60);
  const pointsText = formatNumber(total * FOCUS_POINTS_PER_MINUTE);

  const weeklyStyle = useConvergeStyle(t, reveal, 0, { x: 0, y: 60 });
  const streakStyle = useConvergeStyle(t, reveal, 1, { x: 60, y: -50 });
  const pointsStyle = useConvergeStyle(t, reveal, 2, { x: -60, y: -50 });

  const card = (style: ViewStyle | ViewStyle[]) => [styles.card, ...(Array.isArray(style) ? style : [style])];

  const hero = (
    <View style={styles.hero}>
      <Animated.View style={weeklyStyle}>
        <GlassCard style={card({ padding: 18 })}>
          <View style={styles.cardHeader}>
            <View>
              <Text style={styles.cardLabel}>{tr('onb.journey.week')}</Text>
              <RollingNumber text={live ? totalText : zeroed(totalText)} style={styles.bigNumber} />
            </View>
            <View style={styles.previewChip}>
              <Text style={styles.previewChipText}>{tr('onb.journey.preview')}</Text>
            </View>
          </View>

          <View style={[styles.chart, { height: chartHeight + 18 }]}>
            <View style={[styles.goalLine, { bottom: 18 + (chartHeight * goal) / peak }]} />
            {week.map((m, i) => (
              <View key={i} style={styles.barCol}>
                <Bar i={i} ratio={m / peak} maxHeight={chartHeight} reveal={reveal} onGoal={m >= goal} />
                <Text style={styles.dayLabel}>{days[i]}</Text>
              </View>
            ))}
          </View>

          <View style={styles.goalRow}>
            <Text style={styles.goalText}>
              <Text style={{ color: ob.text, fontWeight: '600' }}>{tr('onb.journey.onGoal', { days: daysOnGoal })}</Text> {tr('onb.journey.onGoalSuffix')}
            </Text>
            <ProgressLine fraction={daysOnGoal / 7} reveal={reveal} />
          </View>
        </GlassCard>
      </Animated.View>

      <View style={styles.row}>
        <Animated.View style={[styles.half, streakStyle]}>
          <GlassCard style={card({ padding: 16 })}>
            <Flame />
            <View style={styles.statLine}>
              <RollingNumber text={live ? String(STREAK_DAYS) : '0'} style={styles.midNumber} />
              <Text style={styles.statUnit}>{tr('onb.journey.days')}</Text>
            </View>
            <Text style={styles.cardLabel}>{tr('onb.journey.streak')}</Text>
          </GlassCard>
        </Animated.View>
        <Animated.View style={[styles.half, pointsStyle]}>
          <GlassCard style={card({ padding: 16 })}>
            <View style={styles.pointsIcon}>
              <Icon name="sparkles" size={20} color={ob.reward} />
            </View>
            <View style={styles.statLine}>
              <RollingNumber text={live ? pointsText : zeroed(pointsText)} style={styles.midNumber} />
            </View>
            <Text style={styles.cardLabel}>{tr('onb.journey.points')}</Text>
          </GlassCard>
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
      exitFade={0.75}
      hero={hero}
      copy={<SceneCopy t={t} eyebrow={step.eyebrow} title={step.title} subtitle={compact ? undefined : step.subtitle} eyebrowColor={ob.calm} />}
    />
  );
}

const styles = StyleSheet.create({
  hero: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: obLayout.gutter,
    gap: 12,
  },
  card: {
    backgroundColor: ob.glassRaised,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  cardLabel: {
    color: ob.textSecondary,
    fontSize: 13,
    fontWeight: '500',
    letterSpacing: -0.1,
  },
  bigNumber: {
    fontSize: 30,
    fontWeight: '700',
    letterSpacing: -0.8,
    color: ob.text,
  },
  previewChip: {
    paddingHorizontal: 8,
    height: 22,
    borderRadius: 11,
    justifyContent: 'center',
    backgroundColor: ob.glass,
    borderWidth: 1,
    borderColor: ob.glassBorder,
  },
  previewChipText: {
    color: ob.textTertiary,
    fontSize: 11,
    fontWeight: '600',
  },
  chart: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    marginTop: 14,
  },
  goalLine: {
    position: 'absolute',
    left: 0,
    right: 0,
    borderTopWidth: 1,
    borderStyle: 'dashed',
    borderColor: 'rgba(97,217,194,0.5)',
  },
  barCol: {
    alignItems: 'center',
    gap: 6,
  },
  barSlot: {
    width: 22,
    justifyContent: 'flex-end',
  },
  bar: {
    width: 22,
    borderRadius: 7,
  },
  dayLabel: {
    color: ob.textTertiary,
    fontSize: 11,
    fontWeight: '600',
    height: 12,
  },
  goalRow: {
    marginTop: 14,
    gap: 8,
  },
  goalText: {
    color: ob.textSecondary,
    fontSize: 13,
  },
  progressTrack: {
    height: 6,
    borderRadius: 3,
    backgroundColor: ob.track,
    overflow: 'hidden',
  },
  progressFill: {
    height: 6,
    borderRadius: 3,
    backgroundColor: ob.calm,
  },
  row: {
    flexDirection: 'row',
    gap: 12,
  },
  half: {
    flex: 1,
  },
  flameWrap: {
    width: 56,
    height: 56,
    margin: -12,
    marginBottom: -8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pointsIcon: {
    height: 36,
    justifyContent: 'center',
  },
  statLine: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 6,
    marginTop: 8,
  },
  midNumber: {
    fontSize: 28,
    fontWeight: '700',
    letterSpacing: -0.8,
    color: ob.text,
  },
  statUnit: {
    color: ob.textSecondary,
    fontSize: 15,
    fontWeight: '500',
  },
});
