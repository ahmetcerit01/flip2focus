import { router, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useMemo, useState } from 'react';
import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Animated, { FadeIn, FadeInDown, FadeInUp, ZoomIn } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useCountUp } from '@/components/session/useCountUp';
import { GlowButton } from '@/components/ui/GlowButton';
import { Icon } from '@/components/ui/Icon';
import { RingProgress } from '@/components/ui/RingProgress';
import { Atmosphere } from '@/components/world/Atmosphere';
import { SeedlingOrb } from '@/components/world/SeedlingOrb';
import { buildInterruptedCopy } from '@/features/focus/interruptedCopy';
import { useStartSession } from '@/features/focus/useStartSession';
import { useI18n } from '@/i18n';
import { formatFocusedTime } from '@/i18n/durations';
import { useFocusStore } from '@/stores/focusStore';
import { useStatsStore } from '@/stores/statsStore';
import { useWorldTheme } from '@/theme/worldTheme';
import type { FocusSession } from '@/types/session';

/** Dev-only deterministic sessions: flip2focus://focus/interrupted?visualTest=<seconds>[&free=1] */
function visualTestSession(seconds: string, free: boolean): FocusSession {
  const focusedSeconds = Number(seconds) || 0;
  const startedAt = new Date(2026, 9, 18, 21, 4).getTime();
  return {
    id: 'visual-test',
    startedAt,
    endedAt: startedAt + focusedSeconds * 1000,
    plannedSeconds: free ? null : 25 * 60,
    targetEndAt: null,
    focusedSeconds,
    status: 'INTERRUPTED',
    mode: free ? 'FREE' : 'TIMED',
    blockedAppCount: 0,
    createdAt: startedAt,
    interruptions: 0,
    pausedAt: null,
    pausedTotalMs: 0,
  };
}

/**
 * Session Interrupted — the "it's okay" screen. The seedling orb from Home,
 * paused: the ring stops turning and the sprout droops a little, as if
 * waiting. Supportive copy tiered by how long the user lasted, the focus they
 * did complete, and one lime action to pick up exactly where they left off.
 */
export default function SessionInterruptedScreen() {
  const t = useWorldTheme();
  const { t: tr, formatTimeOfDay } = useI18n();
  const { visualTest, free } = useLocalSearchParams<{ visualTest?: string; free?: string }>();
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const lastFinishedSession = useFocusStore((s) => s.lastFinishedSession);
  const clearLastFinishedSession = useFocusStore((s) => s.clearLastFinishedSession);
  const { attemptStart, starting } = useStartSession();

  // Snapshot once: the store entry is cleared as soon as the user acts.
  const [session] = useState<FocusSession | null>(() =>
    __DEV__ && visualTest != null ? visualTestSession(visualTest, free === '1') : lastFinishedSession,
  );

  useEffect(() => {
    useStatsStore.getState().refresh();
  }, []);

  const copy = useMemo(() => buildInterruptedCopy(tr, session), [tr, session]);
  const focused = formatFocusedTime(tr, session?.focusedSeconds ?? 0);
  const numeric = /^\d+$/.test(focused.value);
  const countedValue = useCountUp(numeric ? Number(focused.value) : 0, { durationMs: 900, delayMs: 500 });
  const countedPercent = useCountUp(Math.round((copy.progress ?? 0) * 100), { durationMs: 1100, delayMs: 600 });

  const orbSize = Math.min(width * 0.68, height * 0.3, 290);
  const plannedMin = session?.plannedSeconds ? Math.round(session.plannedSeconds / 60) : null;

  const handleResume = () => {
    clearLastFinishedSession();
    if (copy.resumeSeconds != null) {
      attemptStart({ plannedSeconds: copy.resumeSeconds, mode: 'TIMED', replace: true });
    } else {
      attemptStart({ plannedSeconds: null, mode: 'FREE', replace: true });
    }
  };

  const handleEnd = () => {
    clearLastFinishedSession();
    router.dismissTo('/(tabs)/home');
  };

  return (
    <View style={[styles.root, { backgroundColor: t.bgBottom }]}>
      <StatusBar style={t.scheme === 'dark' ? 'light' : 'dark'} />
      <Atmosphere />

      <View style={[styles.top, { paddingTop: insets.top + 10 }]}>
        <Animated.View entering={FadeInDown.duration(500)} style={[styles.badge, { backgroundColor: t.card, borderColor: t.cardBorder }]}>
          <Icon name="pause.fill" size={11} color={t.limeText} />
          <Text style={[styles.badgeText, { color: t.text }]}>{tr('interrupted.badge')}</Text>
        </Animated.View>

        <Animated.View entering={ZoomIn.duration(900).springify().damping(16)} style={styles.orb}>
          <SeedlingOrb size={orbSize} growth={copy.progress ?? 0.4} paused />
        </Animated.View>
      </View>

      <View style={[styles.bottom, { paddingBottom: insets.bottom + 12 }]}>
        <Animated.View entering={FadeInDown.delay(150).springify().damping(18)} style={styles.copy}>
          <Text style={[styles.title, { color: t.text }]} accessibilityRole="header">
            {copy.title}
          </Text>
          <Text style={[styles.message, { color: t.textSecondary }]}>{copy.message}</Text>
        </Animated.View>

        <Animated.View
          entering={FadeInUp.delay(280).springify().damping(17)}
          style={[styles.card, { backgroundColor: t.card, borderColor: t.heroBorder, shadowColor: t.scheme === 'dark' ? t.lime : t.shadow, shadowOpacity: t.scheme === 'dark' ? 0.1 : 0.1 }]}
        >
          <View style={styles.cardTop}>
            <View style={styles.cardValueCol}>
              <Text style={[styles.cardLabel, { color: t.textSecondary }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>{tr('interrupted.focusedFor')}</Text>
              <Text style={[styles.value, { color: t.text }]} accessibilityLabel={`${focused.value} ${focused.unit}`}>
                {numeric ? countedValue : focused.value}
                {focused.unit ? <Text style={[styles.unit, { color: t.textSecondary }]}> {focused.unit}</Text> : null}
              </Text>
            </View>
            {copy.progress != null ? (
              <RingProgress
                size={64}
                strokeWidth={6}
                progress={countedPercent / 100}
                trackColor={t.track}
                gradientFrom={t.blue}
                gradientTo={t.lime}
                gradientId="interruptedRing"
              >
                <Text style={[styles.ringText, { color: t.text }]}>{countedPercent}%</Text>
              </RingProgress>
            ) : null}
          </View>

          <View style={[styles.divider, { backgroundColor: t.cardBorder }]} />

          <View style={styles.metaRow}>
            {plannedMin != null ? (
              <>
                <Meta label={tr('interrupted.planned')} value={tr('dur.min', { n: plannedMin })} />
                <Meta label={tr('interrupted.left')} value={tr('dur.min', { n: Math.ceil((copy.resumeSeconds ?? 0) / 60) })} />
              </>
            ) : session ? (
              <>
                <Meta label={tr('interrupted.started')} value={formatTimeOfDay(session.startedAt)} />
                <Meta label={tr('interrupted.ended')} value={formatTimeOfDay(session.endedAt ?? session.startedAt + session.focusedSeconds * 1000)} />
              </>
            ) : null}
          </View>

          {copy.footnote ? (
            <Animated.Text entering={FadeIn.delay(900)} style={[styles.footnote, { color: t.limeText }]}>
              {copy.footnote}
            </Animated.Text>
          ) : null}
        </Animated.View>

        <Animated.View entering={FadeInUp.delay(420).springify().damping(18)} style={styles.actions}>
          <GlowButton
            label={copy.resumeLabel}
            detail={copy.resumeSeconds != null ? tr('dur.min', { n: Math.ceil(copy.resumeSeconds / 60) }) : undefined}
            onPress={handleResume}
            loading={starting}
            icon={<Icon name="play.fill" size={14} color={t.onLime} />}
          />
          <GlowButton label={tr('interrupted.end')} variant="glass" onPress={handleEnd} disabled={starting} />
        </Animated.View>
      </View>
    </View>
  );
}

function Meta({ label, value }: { label: string; value: string }) {
  const t = useWorldTheme();
  return (
    <View style={styles.meta}>
      <Text style={[styles.metaLabel, { color: t.textTertiary }]} numberOfLines={1}>{label}</Text>
      <Text style={[styles.metaValue, { color: t.text }]}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  top: {
    alignItems: 'center',
  },
  badge: {
    height: 34,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 16,
    borderRadius: 17,
    borderWidth: 1,
  },
  badgeText: {
    fontSize: 14,
    fontWeight: '600',
    letterSpacing: -0.1,
  },
  orb: {
    marginTop: 4,
  },
  bottom: {
    flex: 1,
    justifyContent: 'flex-end',
    paddingHorizontal: 20,
    gap: 18,
  },
  copy: {
    alignItems: 'center',
    paddingHorizontal: 8,
  },
  title: {
    fontSize: 29,
    fontWeight: '800',
    letterSpacing: -0.9,
    textAlign: 'center',
  },
  message: {
    fontSize: 16,
    lineHeight: 22,
    letterSpacing: -0.2,
    textAlign: 'center',
    marginTop: 8,
  },
  card: {
    padding: 18,
    borderRadius: 26,
    borderWidth: 1,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 8 },
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  cardValueCol: {
    flex: 1,
  },
  cardLabel: {
    fontSize: 13,
    fontWeight: '500',
  },
  value: {
    fontSize: 38,
    fontWeight: '800',
    letterSpacing: -1.2,
    marginTop: 2,
    fontVariant: ['tabular-nums'],
  },
  unit: {
    fontSize: 19,
    fontWeight: '600',
    letterSpacing: -0.3,
  },
  ringText: {
    fontSize: 14,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    marginVertical: 14,
  },
  metaRow: {
    flexDirection: 'row',
  },
  meta: {
    flex: 1,
  },
  metaLabel: {
    fontSize: 12,
    fontWeight: '600',
    letterSpacing: 0.6,
    textTransform: 'uppercase',
  },
  metaValue: {
    fontSize: 16,
    fontWeight: '600',
    marginTop: 3,
    fontVariant: ['tabular-nums'],
  },
  footnote: {
    fontSize: 13,
    marginTop: 14,
  },
  actions: {
    gap: 10,
  },
});
