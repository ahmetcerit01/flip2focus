import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, StyleSheet, View } from 'react-native';
import Animated, { FadeIn, FadeInDown, ZoomIn } from 'react-native-reanimated';

import { CelebrationConfetti } from '@/components/session/CelebrationConfetti';
import { useCountUp } from '@/components/session/useCountUp';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { GradientButton } from '@/components/ui/GradientButton';
import { Icon } from '@/components/ui/Icon';
import { Screen } from '@/components/ui/Screen';
import { listRecentSessions } from '@/features/focus/sessionRepository';
import { loadSessionReward, VISUAL_TEST_REWARD, type SessionReward } from '@/features/focus/sessionReward';
import { t, useI18n } from '@/i18n';
import { formatHoursMinutes } from '@/i18n/durations';
import type { T } from '@/i18n/types';
import { getNotificationPermissionStatus, requestNotificationPermission } from '@/services/notifications/notificationsService';
import { useFocusStore } from '@/stores/focusStore';
import { useSettingsStore } from '@/stores/settingsStore';
import { useStatsStore } from '@/stores/statsStore';
import { useAppTheme } from '@/theme/ThemeProvider';
import type { FocusSession } from '@/types/session';

const badge = require('@/assets/branding/session-complete-badge.png');

async function maybePromptForNotifications() {
  const { hasSeenNotificationPrompt, notificationsEnabled, markNotificationPromptSeen, setNotificationsEnabled } =
    useSettingsStore.getState();
  if (hasSeenNotificationPrompt || notificationsEnabled) return;
  const status = await getNotificationPermissionStatus();
  if (status !== 'undetermined') return;
  markNotificationPromptSeen();
  Alert.alert(t('prompt.finish.title'), t('prompt.finish.body'), [
      { text: t('common.notNow'), style: 'cancel' },
      {
        text: t('common.enable'),
        onPress: async () => {
          const result = await requestNotificationPermission();
          setNotificationsEnabled(result === 'granted');
        },
      },
    ],
  );
}

/** "42 min" / "1h 17m" split so the unit can be set smaller than the number. */
function splitDuration(tr: T, seconds: number): { value: string; unit: string } {
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return { value: String(minutes), unit: tr('unit.min') };
  return { value: formatHoursMinutes(tr, seconds), unit: '' };
}

export default function SessionCompleteScreen() {
  const { visualTest } = useLocalSearchParams<{ visualTest?: string }>();
  const isVisualTest = __DEV__ && visualTest === '1';

  const { colors } = useAppTheme();
  const { t: tr, formatNumber } = useI18n();
  const lastFinishedSession = useFocusStore((s) => s.lastFinishedSession);
  const clearLastFinishedSession = useFocusStore((s) => s.clearLastFinishedSession);

  const [session, setSession] = useState<FocusSession | null>(null);
  const [reward, setReward] = useState<SessionReward | null>(isVisualTest ? VISUAL_TEST_REWARD : null);

  useEffect(() => {
    if (isVisualTest) return;
    let cancelled = false;
    (async () => {
      let finished = lastFinishedSession?.status === 'COMPLETED' ? lastFinishedSession : null;
      if (!finished) {
        const recent = await listRecentSessions(10);
        finished = recent.find((s) => s.status === 'COMPLETED') ?? null;
      }
      if (cancelled) return;
      setSession(finished);
      if (finished) setReward(await loadSessionReward(finished));
      useStatsStore.getState().refresh();
    })();
    maybePromptForNotifications();
    return () => {
      cancelled = true;
    };
    // Resolve once on mount; the store entry is cleared on exit.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const focusedSeconds = reward?.focusedSeconds ?? 0;
  const duration = splitDuration(tr, focusedSeconds);
  const points = useCountUp(reward?.points ?? 0);

  const finish = () => {
    clearLastFinishedSession();
    router.replace('/(tabs)/home');
  };

  const viewSummary = () => {
    router.push({
      pathname: '/focus/summary',
      params: isVisualTest ? { visualTest: '1' } : { sessionId: session?.id ?? '' },
    });
  };

  const streakMessage =
    reward?.streakOutcome === 'increased'
      ? reward.streak > 1
        ? tr('complete.streakDays', { count: reward.streak })
        : tr('complete.streakStarted')
      : reward?.streakOutcome === 'kept'
        ? tr('complete.streakKept')
        : null;

  return (
    <Screen contentContainerStyle={styles.container}>
      <CelebrationConfetti />

      <View style={styles.center}>
        <Animated.View entering={FadeIn.duration(500)}>
          <AppText variant="title" weight="bold" center>
            {tr('complete.title')}
          </AppText>
        </Animated.View>
        <Animated.View entering={FadeIn.delay(150).duration(500)}>
          <AppText secondary center style={styles.praise}>
            {tr('complete.praise')}
          </AppText>
        </Animated.View>

        <Animated.View entering={ZoomIn.delay(100).springify().damping(13).stiffness(120)}>
          <Image source={badge} style={styles.badge} contentFit="contain" />
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(300).duration(600)} style={styles.durationRow}>
          <AppText weight="bold" style={styles.durationValue}>
            {duration.value}
          </AppText>
          {duration.unit ? (
            <AppText weight="semibold" secondary style={styles.durationUnit}>
              {duration.unit}
            </AppText>
          ) : null}
        </Animated.View>
        <Animated.View entering={FadeIn.delay(450).duration(500)}>
          <AppText secondary center>
            {tr('complete.focused')}
          </AppText>
        </Animated.View>
      </View>

      <View>
        <Animated.View entering={FadeInDown.delay(550).duration(550)}>
          <Card style={styles.statsCard}>
            <View style={styles.statCol}>
              <AppText weight="bold" style={styles.statValue} color={colors.accentBlue} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>
                +{formatNumber(points)}
              </AppText>
              <AppText variant="caption" muted numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} center>
                {tr('complete.points')}
              </AppText>
            </View>
            <View style={[styles.divider, { backgroundColor: colors.border }]} />
            <View style={styles.statCol}>
              <AppText weight="bold" style={styles.statValue} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>
                {reward?.streakOutcome === 'increased' ? '+1' : (reward?.streak ?? 0)}
              </AppText>
              <AppText variant="caption" muted numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} center>
                {tr('complete.streak')}
              </AppText>
            </View>
            <View style={[styles.divider, { backgroundColor: colors.border }]} />
            <View style={styles.statCol}>
              <AppText weight="bold" style={styles.statValue} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>
                {formatHoursMinutes(tr, reward?.todayFocusedSeconds ?? 0)}
              </AppText>
              <AppText variant="caption" muted numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} center>
                {tr('complete.today')}
              </AppText>
            </View>
          </Card>
        </Animated.View>

        {streakMessage ? (
          <Animated.View entering={FadeInDown.delay(800).duration(450)} style={styles.streakChip}>
            <Icon name="flame.fill" size={14} color={colors.warning} />
            <AppText variant="small" weight="semibold">
              {streakMessage}
            </AppText>
          </Animated.View>
        ) : null}
      </View>

      <Animated.View entering={FadeInDown.delay(900).springify().damping(14)} style={styles.footer}>
        <GradientButton label={tr('complete.continue')} onPress={finish} height={58} radius={19} />
        <Button label={tr('complete.viewSummary')} variant="ghost" onPress={viewSummary} />
      </Animated.View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    justifyContent: 'space-between',
    paddingTop: 24,
  },
  center: {
    alignItems: 'center',
  },
  praise: {
    marginTop: 8,
    paddingHorizontal: 24,
  },
  badge: {
    width: 150,
    height: 150,
    marginTop: 22,
  },
  durationRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 8,
    marginTop: 18,
  },
  durationValue: {
    fontSize: 64,
    lineHeight: 70,
  },
  durationUnit: {
    fontSize: 30,
  },
  statsCard: {
    flexDirection: 'row',
    paddingVertical: 20,
  },
  statCol: {
    flex: 1,
    alignItems: 'center',
    gap: 2,
  },
  statValue: {
    fontSize: 24,
  },
  divider: {
    width: StyleSheet.hairlineWidth,
  },
  streakChip: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'center',
    gap: 6,
    marginTop: 14,
  },
  footer: {
    gap: 4,
    marginTop: 20,
  },
});
