import { router, useFocusEffect } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown, useAnimatedStyle } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { DurationPills, type DurationOption } from '@/components/home/DurationPills';
import { FlipToBeginCard } from '@/components/home/FlipToBeginCard';
import { MissionSection } from '@/components/home/MissionSection';
import { StatCards, statFormats } from '@/components/home/StatCards';
import { TodayFocusCard } from '@/components/home/TodayFocusCard';
import { Icon } from '@/components/ui/Icon';
import { Atmosphere } from '@/components/world/Atmosphere';
import { useI18n } from '@/i18n';
import type { T } from '@/i18n/types';
import { getEffectiveIsPro, useEffectiveIsPro } from '@/features/entitlement/effectiveEntitlement';
import { useStartSession } from '@/features/focus/useStartSession';
import { buildMissions } from '@/features/home/homeMissions';
import { haptics } from '@/services/haptics';
import { useFlipToStartDetector } from '@/services/motion/useFlipToStartDetector';
import { useDurationSelectionStore, type DurationKind } from '@/stores/durationSelectionStore';
import { useFocusStore } from '@/stores/focusStore';
import { usePurchasesStore } from '@/stores/purchasesStore';
import { useScreenTimeStore } from '@/stores/screenTimeStore';
import { useSettingsStore } from '@/stores/settingsStore';
import { useStatsStore } from '@/stores/statsStore';
import { useWorldTheme } from '@/theme/worldTheme';
import { useLoop } from '@/components/onboarding/flow/motion';

function durationOptions(tr: T): DurationOption[] {
  return [
    { kind: '25', label: tr('dur.min', { n: 25 }), pro: false },
    { kind: '50', label: tr('dur.min', { n: 50 }), pro: false },
    { kind: 'free', label: tr('home.duration.free'), pro: true },
    { kind: 'custom', label: tr('home.duration.custom'), pro: true, icon: 'gearshape.fill' },
  ];
}

function sessionLabel(tr: T, kind: DurationKind, customMinutes: number): string {
  if (kind === '25') return tr('dur.min', { n: 25 });
  if (kind === '50') return tr('dur.min', { n: 50 });
  if (kind === 'custom') return tr('dur.min', { n: customMinutes });
  return tr('home.duration.free');
}

/** Staggered spring entrance for each section. */
const enter = (i: number) => FadeInDown.delay(60 + i * 70).springify().damping(18).stiffness(150);

let restoredThisLaunch = false;

export default function HomeScreen() {
  const t = useWorldTheme();
  const { t: tr, formatNumber } = useI18n();
  const insets = useSafeAreaInsets();
  const [isFocused, setIsFocused] = useState(false);

  const stats = useStatsStore();
  const screenTime = useScreenTimeStore();
  const isPro = useEffectiveIsPro();
  const activeSession = useFocusStore((s) => s.activeSession);
  const defaultDuration = useSettingsStore((s) => s.defaultDurationMinutes);
  const dailyGoalMinutes = useSettingsStore((s) => s.dailyGoalMinutes);
  const { kind: selectedKind, customMinutes, select } = useDurationSelectionStore();
  const { attemptStart, starting } = useStartSession();
  const flameMotion = useLoop(1800);
  const flameStyle = useAnimatedStyle(() => ({
    transform: [{ scale: 0.94 + flameMotion.value * 0.1 }, { translateY: (flameMotion.value - 0.5) * -1.5 }],
    opacity: 0.86 + flameMotion.value * 0.14,
  }));

  useFocusEffect(
    useCallback(() => {
      setIsFocused(true);
      stats.refresh();
      screenTime.refresh();
      if (useDurationSelectionStore.getState().kind === '25' && defaultDuration === 50) {
        useDurationSelectionStore.getState().select('50');
      }
      return () => setIsFocused(false);
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [defaultDuration]),
  );

  // Cold-start restore: a session that was running (or finished while the app
  // was dead) is surfaced once per app launch.
  useEffect(() => {
    if (restoredThisLaunch || !isFocused) return;
    restoredThisLaunch = true;
    const { activeSession: running, lastFinishedSession: finished } = useFocusStore.getState();
    // A running session is handled by the session guard (root layout); only results are surfaced here.
    if (!running && finished) router.push(finished.status === 'COMPLETED' ? '/focus/complete' : '/focus/interrupted');
  }, [isFocused]);

  const flipEnabled = isFocused && !activeSession && !starting;
  useFlipToStartDetector(() => attemptStart(), flipEnabled);

  const handleSelectDuration = async (kind: DurationKind) => {
    haptics.selection();
    await usePurchasesStore.getState().ensureEntitlementLoaded();
    if ((kind === 'free' || kind === 'custom') && !getEffectiveIsPro()) {
      router.push('/paywall');
      return;
    }
    if (kind === 'custom') {
      router.push('/duration-sheet');
      return;
    }
    select(kind);
  };

  const handleStart = () => {
    haptics.tap();
    attemptStart();
  };

  const revoked = screenTime.loaded && screenTime.authorizationStatus === 'denied';
  const missions = buildMissions(tr, {
    todaySessionCount: stats.todaySessionCount,
    currentStreak: stats.currentStreak,
    longestStreak: stats.longestStreak,
    weekActiveDays: stats.weekActiveDays,
  });

  return (
    <View style={[styles.root, { backgroundColor: t.bgBottom }]}>
      <StatusBar style={t.scheme === 'dark' ? 'light' : 'dark'} />
      <Atmosphere />

      <ScrollView contentContainerStyle={[styles.content, { paddingTop: insets.top + 6 }]} showsVerticalScrollIndicator={false}>
        <Animated.View entering={enter(0)} style={styles.topBar}>
          <View />
          <View
            style={[styles.streakPill, { backgroundColor: t.card, borderColor: t.cardBorder }]}
            accessible
            accessibilityLabel={tr('home.streak.a11y', { count: stats.currentStreak })}
          >
            <Animated.View style={flameStyle}>
              <Icon name="flame.fill" size={16} color={t.flame} />
            </Animated.View>
            <Text style={[styles.streakText, { color: t.text }]}>{formatNumber(stats.currentStreak)}</Text>
          </View>
        </Animated.View>

        <Animated.View entering={enter(1)} style={styles.hero}>
          <Text style={[styles.title, { color: t.text }]} accessibilityRole="header">
            {tr('home.title.lead')}{' '}
            <Text style={[styles.titleAccent, { color: t.limeText, textShadowColor: t.scheme === 'dark' ? t.limeGlow : 'transparent' }]}>
              {tr('home.title.accent')}
            </Text>
          </Text>
          <Text style={[styles.subtitle, { color: t.textSecondary }]}>{tr('home.subtitle')}</Text>
        </Animated.View>

        {revoked ? (
          <Animated.View entering={enter(2)}>
            <Pressable
              style={[styles.notice, { backgroundColor: t.card, borderColor: 'rgba(245,185,66,0.35)' }]}
              onPress={() => router.push('/settings/blocked-apps')}
              accessibilityRole="button"
            >
              <Icon name="exclamationmark.shield.fill" size={18} color={t.amber} />
              <View style={styles.noticeText}>
                <Text style={[styles.noticeTitle, { color: t.text }]}>{tr('home.screenTimeOff.title')}</Text>
                <Text style={[styles.noticeBody, { color: t.textSecondary }]}>{tr('home.screenTimeOff.body')}</Text>
              </View>
              <Icon name="chevron.right" size={13} color={t.textTertiary} />
            </Pressable>
          </Animated.View>
        ) : null}

        <Animated.View entering={enter(2)}>
          <TodayFocusCard todayFocusedSeconds={stats.todayFocusedSeconds} dailyGoalMinutes={dailyGoalMinutes} />
        </Animated.View>

        <Animated.View entering={enter(3)}>
          <StatCards
            specs={[
              { key: 'streak', icon: 'flame.fill', color: t.flame, value: stats.currentStreak, format: statFormats(tr).days, label: tr('home.stat.streak') },
              { key: 'sessions', icon: 'chart.bar.fill', color: t.blue, value: stats.todaySessionCount, format: statFormats(tr).count, label: tr('home.stat.sessions') },
              {
                key: 'week',
                icon: 'clock',
                color: t.limeText,
                value: Math.floor(stats.weekFocusedSeconds / 60),
                format: statFormats(tr).minutes,
                label: tr('home.stat.week'),
              },
            ]}
          />
        </Animated.View>

        <Animated.View entering={enter(4)}>
          <DurationPills options={durationOptions(tr)} selected={selectedKind} locked={(o) => o.pro && !isPro} onSelect={handleSelectDuration} />
        </Animated.View>

        <Animated.View entering={enter(5)}>
          <FlipToBeginCard
            sessionLabel={sessionLabel(tr, selectedKind, customMinutes)}
            blockedAppCount={screenTime.blockedAppCount}
            starting={starting}
            onStart={handleStart}
          />
        </Animated.View>

        <Animated.View entering={enter(6)}>
          <MissionSection missions={missions} />
        </Animated.View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  content: {
    paddingHorizontal: 18,
    paddingBottom: 28,
    gap: 16,
  },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  roundButton: {
    width: 42,
    height: 42,
    borderRadius: 21,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  streakPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    height: 38,
    paddingHorizontal: 15,
    borderRadius: 19,
    borderWidth: 1,
  },
  streakText: {
    fontSize: 16,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  hero: {
    marginTop: 4,
  },
  title: {
    fontSize: 38,
    fontWeight: '700',
    letterSpacing: -1.4,
  },
  titleAccent: {
    textShadowRadius: 9,
    textShadowOffset: { width: 0, height: 0 },
  },
  subtitle: {
    fontSize: 17,
    letterSpacing: -0.3,
    marginTop: 4,
  },
  notice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    borderRadius: 18,
    borderWidth: 1,
  },
  noticeText: {
    flex: 1,
  },
  noticeTitle: {
    fontSize: 14,
    fontWeight: '600',
  },
  noticeBody: {
    fontSize: 13,
    marginTop: 2,
  },
});
