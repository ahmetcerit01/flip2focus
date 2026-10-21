import { LinearGradient } from 'expo-linear-gradient';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  FadeInDown,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';

import { useCountUp } from '@/components/session/useCountUp';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { GradientButton } from '@/components/ui/GradientButton';
import { Icon } from '@/components/ui/Icon';
import { Screen } from '@/components/ui/Screen';
import { getSessionById } from '@/features/focus/sessionRepository';
import {
  buildSummaryMessages,
  loadSessionReward,
  milestoneProgress,
  nextMilestone,
  VISUAL_TEST_REWARD,
  type SessionReward,
} from '@/features/focus/sessionReward';
import { useI18n } from '@/i18n';
import { formatHoursMinutes } from '@/i18n/durations';
import { useFocusStore } from '@/stores/focusStore';
import { Palette } from '@/theme/tokens';
import { useAppTheme } from '@/theme/ThemeProvider';
import type { FocusSession } from '@/types/session';

const STAGGER = 140;

function ProgressBar({ progress, delay }: { progress: number; delay: number }) {
  const { colors } = useAppTheme();
  const value = useSharedValue(0);
  useEffect(() => {
    value.value = withDelay(delay, withTiming(progress, { duration: 1100, easing: Easing.out(Easing.cubic) }));
  }, [progress, delay, value]);
  const fillStyle = useAnimatedStyle(() => ({ width: `${value.value * 100}%` }));
  return (
    <View style={[styles.barTrack, { backgroundColor: colors.surfaceRaised, borderColor: colors.border }]}>
      <Animated.View style={[styles.barFill, fillStyle]}>
        <LinearGradient
          colors={[Palette.blue, Palette.mint, Palette.lime]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={StyleSheet.absoluteFill}
        />
      </Animated.View>
    </View>
  );
}

export default function SessionSummaryScreen() {
  const { sessionId, visualTest } = useLocalSearchParams<{ sessionId?: string; visualTest?: string }>();
  const isVisualTest = __DEV__ && visualTest === '1';
  const { colors } = useAppTheme();
  const { t: tr, formatNumber } = useI18n();
  const clearLastFinishedSession = useFocusStore((s) => s.clearLastFinishedSession);

  const [session, setSession] = useState<FocusSession | null>(null);
  const [reward, setReward] = useState<SessionReward | null>(isVisualTest ? VISUAL_TEST_REWARD : null);

  useEffect(() => {
    if (isVisualTest || !sessionId) return;
    (async () => {
      const found = await getSessionById(sessionId);
      setSession(found);
      if (found) setReward(await loadSessionReward(found));
    })();
  }, [sessionId, isVisualTest]);

  const sessionMinutes = Math.round((reward?.focusedSeconds ?? 0) / 60);
  const todayMinutes = Math.round((reward?.todayFocusedSeconds ?? 0) / 60);
  const next = nextMilestone(todayMinutes);
  const progress = milestoneProgress(todayMinutes, next);
  const messages = reward ? buildSummaryMessages(tr, reward) : null;
  const points = useCountUp(reward?.points ?? 0, { delayMs: 350 });
  const showBreak = !isVisualTest && session?.mode === 'TIMED';

  const done = () => {
    clearLastFinishedSession();
    router.replace('/(tabs)/home');
  };

  const startBreak = () => {
    clearLastFinishedSession();
    router.replace('/focus/break');
  };

  if (!reward || !messages) return <Screen />;

  return (
    <Screen scroll contentContainerStyle={styles.container}>
      <View style={styles.topBar}>
        <Pressable onPress={() => router.back()} hitSlop={12}>
          <Icon name="chevron.left" size={20} color={colors.text} />
        </Pressable>
        <AppText weight="semibold" numberOfLines={1}>{tr('summary.title')}</AppText>
        <View style={{ width: 20 }} />
      </View>

      <Animated.View entering={FadeInDown.duration(500)}>
        <Card style={styles.heroCard}>
          <AppText variant="small" muted>
            {tr('summary.focused')}
          </AppText>
          <View style={styles.heroRow}>
            <AppText weight="bold" style={styles.heroValue}>
              {sessionMinutes}
            </AppText>
            <AppText weight="semibold" secondary style={styles.heroUnit}>
              {tr('unit.minutes', { count: sessionMinutes })}
            </AppText>
          </View>
          <AppText weight="medium" style={styles.headline}>
            {messages.headline}
          </AppText>
          <View style={[styles.pointsPill, { backgroundColor: colors.surfaceRaised }]}>
            <Icon name="sparkles" size={13} color={colors.accentBlue} />
            <AppText variant="small" weight="semibold">
              {tr('summary.points', { points: formatNumber(points) })}
            </AppText>
          </View>
        </Card>
      </Animated.View>

      <Animated.View entering={FadeInDown.delay(STAGGER).duration(500)}>
        <Card style={styles.card}>
          <View style={styles.rowBetween}>
            <View>
              <AppText variant="small" muted>
                {tr('summary.todayTotal')}
              </AppText>
              <AppText variant="title" weight="bold" style={{ marginTop: 2 }}>
                {formatHoursMinutes(tr, reward.todayFocusedSeconds)}
              </AppText>
            </View>
            <View style={styles.rightCol}>
              <AppText variant="small" muted>
                {tr('summary.sessionsToday')}
              </AppText>
              <AppText variant="title" weight="bold" style={{ marginTop: 2 }}>
                {reward.todaySessionCount}
              </AppText>
            </View>
          </View>
        </Card>
      </Animated.View>

      <Animated.View entering={FadeInDown.delay(STAGGER * 2).duration(500)}>
        <Card style={styles.card}>
          <View style={styles.rowBetween}>
            <AppText variant="small" muted>
              {tr('summary.nextMilestone')}
            </AppText>
            <AppText variant="small" weight="semibold">
              {tr('summary.milestoneProgress', { today: todayMinutes, next: next.minutes })}
            </AppText>
          </View>
          <ProgressBar progress={progress} delay={STAGGER * 2 + 300} />
          <AppText style={styles.cardCopy}>{messages.milestone}</AppText>
        </Card>
      </Animated.View>

      <Animated.View entering={FadeInDown.delay(STAGGER * 3).duration(500)}>
        <Card style={styles.card}>
          <View style={styles.encourageRow}>
            <Icon name="flame.fill" size={18} color={colors.warning} />
            <AppText style={styles.encourageText} secondary>
              {messages.encouragement}
            </AppText>
          </View>
        </Card>
      </Animated.View>

      <Animated.View entering={FadeInDown.delay(STAGGER * 4).duration(500)} style={styles.footer}>
        <GradientButton label={tr('summary.done')} onPress={done} height={58} radius={19} />
        {showBreak ? <Button label={tr('summary.startBreak')} variant="ghost" onPress={startBreak} /> : null}
      </Animated.View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 14,
    paddingTop: 8,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 8,
  },
  heroCard: {
    alignItems: 'center',
    paddingVertical: 24,
  },
  heroRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 8,
    marginTop: 4,
  },
  heroValue: {
    fontSize: 60,
    lineHeight: 66,
  },
  heroUnit: {
    fontSize: 22,
  },
  headline: {
    marginTop: 6,
    fontSize: 17,
    textAlign: 'center',
  },
  pointsPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 16,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
  },
  card: {
    gap: 12,
  },
  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  rightCol: {
    alignItems: 'flex-end',
  },
  barTrack: {
    height: 10,
    borderRadius: 5,
    overflow: 'hidden',
    borderWidth: StyleSheet.hairlineWidth,
  },
  barFill: {
    height: '100%',
    borderRadius: 5,
    overflow: 'hidden',
  },
  cardCopy: {
    lineHeight: 22,
  },
  encourageRow: {
    flexDirection: 'row',
    gap: 12,
    alignItems: 'flex-start',
  },
  encourageText: {
    flex: 1,
    lineHeight: 22,
  },
  footer: {
    marginTop: 8,
    gap: 4,
  },
});
