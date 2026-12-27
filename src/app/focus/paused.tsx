import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Animated, { FadeIn, FadeInDown, FadeInUp, ZoomIn } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { GlowButton } from '@/components/ui/GlowButton';
import { Icon } from '@/components/ui/Icon';
import { Atmosphere } from '@/components/world/Atmosphere';
import { SeedlingOrb } from '@/components/world/SeedlingOrb';
import { activeElapsedSeconds, MAX_PAUSE_MS, remainingSeconds } from '@/features/focus/sessionOutcome';
import { useEndSession } from '@/features/focus/useEndSession';
import { useI18n } from '@/i18n';
import { formatClock } from '@/lib/format';
import { useFaceDownResume } from '@/services/motion/useFaceDownResume';
import { useFocusStore } from '@/stores/focusStore';
import { useWorldTheme } from '@/theme/worldTheme';

/**
 * Shown while a session is paused (phone lifted). The timer is frozen, the
 * interruption is counted and the shield stays on. Putting the phone face down
 * again resumes the SAME session. Navigation to this screen is driven by the
 * session guard in the root layout, not by this screen.
 */
export default function PausedScreen() {
  const t = useWorldTheme();
  const { t: tr } = useI18n();
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const confirmEnd = useEndSession();
  const session = useFocusStore((s) => s.activeSession);
  const phase = useFocusStore((s) => s.phase);
  const lastFinished = useFocusStore((s) => s.lastFinishedSession);
  const [now, setNow] = useState(() => Date.now());

  useFaceDownResume(() => useFocusStore.getState().resumeSession(), phase === 'paused' && !!session);

  useEffect(() => {
    const interval = setInterval(() => {
      setNow(Date.now());
      useFocusStore.getState().checkPauseExpiry();
    }, 500);
    return () => clearInterval(interval);
  }, []);

  // The pause ran out (or the session ended elsewhere): show the result.
  useEffect(() => {
    if (!session && lastFinished) {
      router.replace(lastFinished.status === 'COMPLETED' ? '/focus/complete' : '/focus/interrupted');
    }
  }, [session, lastFinished]);

  if (!session) return <View style={[styles.root, { backgroundColor: t.bgBottom }]} />;

  const left = remainingSeconds(session, now);
  const mainValue = left ?? activeElapsedSeconds(session, now);
  const orbSize = Math.min(width * 0.6, height * 0.26, 260);

  return (
    <View style={[styles.root, { backgroundColor: t.bgBottom }]}>
      <StatusBar style={t.scheme === 'dark' ? 'light' : 'dark'} />
      <Atmosphere />

      <View style={[styles.top, { paddingTop: insets.top + 10 }]}>
        <Animated.View entering={FadeInDown.duration(500)} style={[styles.badge, { backgroundColor: t.card, borderColor: t.cardBorder }]}>
          <Icon name="pause.fill" size={11} color={t.limeText} />
          <Text style={[styles.badgeText, { color: t.text }]}>{tr('paused.badge')}</Text>
        </Animated.View>
        <Animated.View entering={ZoomIn.duration(700).springify().damping(16)} style={styles.orb}>
          <SeedlingOrb size={orbSize} growth={0.4} paused />
        </Animated.View>
      </View>

      <View style={[styles.bottom, { paddingBottom: insets.bottom + 12 }]}>
        <Animated.View entering={FadeInDown.delay(120).springify().damping(18)} style={styles.copy}>
          <Text style={[styles.title, { color: t.text }]} accessibilityRole="header">
            {tr('paused.title')}
          </Text>
          <Text style={[styles.message, { color: t.textSecondary }]}>{tr('paused.message')}</Text>
        </Animated.View>

        <Animated.View
          entering={FadeInUp.delay(240).springify().damping(17)}
          style={[styles.card, { backgroundColor: t.card, borderColor: t.heroBorder }]}
        >
          <View style={styles.row}>
            <View style={styles.cell}>
              <Text style={[styles.label, { color: t.textTertiary }]} numberOfLines={1}>
                {left != null ? tr('paused.remaining') : tr('paused.elapsed')}
              </Text>
              <Text style={[styles.value, { color: t.text }]} numberOfLines={1} adjustsFontSizeToFit>
                {formatClock(mainValue)}
              </Text>
            </View>
            <View style={styles.cell}>
              <Text style={[styles.label, { color: t.textTertiary }]} numberOfLines={1}>
                {tr('paused.interruptions')}
              </Text>
              <Text style={[styles.value, { color: t.text }]}>{session.interruptions}</Text>
            </View>
          </View>
          {session.blockedAppCount > 0 ? (
            <Animated.Text entering={FadeIn.delay(600)} style={[styles.note, { color: t.limeText }]}>
              {tr('paused.blockedStay')}
            </Animated.Text>
          ) : null}
          <Text style={[styles.note, { color: t.textTertiary }]}>{tr('paused.autoEnd', { minutes: MAX_PAUSE_MS / 60000 })}</Text>
        </Animated.View>

        <Animated.View entering={FadeInUp.delay(380).springify().damping(18)} style={styles.actions}>
          <GlowButton label={tr('end.confirm')} variant="glass" onPress={confirmEnd} />
        </Animated.View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  top: { alignItems: 'center' },
  badge: {
    height: 34,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 16,
    borderRadius: 17,
    borderWidth: 1,
  },
  badgeText: { fontSize: 14, fontWeight: '600', letterSpacing: -0.1 },
  orb: { marginTop: 4 },
  bottom: { flex: 1, justifyContent: 'flex-end', paddingHorizontal: 20, gap: 18 },
  copy: { alignItems: 'center', paddingHorizontal: 8 },
  title: { fontSize: 29, fontWeight: '800', letterSpacing: -0.9, textAlign: 'center' },
  message: { fontSize: 16, lineHeight: 22, letterSpacing: -0.2, textAlign: 'center', marginTop: 8 },
  card: { padding: 18, borderRadius: 26, borderWidth: 1, gap: 10 },
  row: { flexDirection: 'row' },
  cell: { flex: 1 },
  label: { fontSize: 12, fontWeight: '600', letterSpacing: 0.4, textTransform: 'uppercase' },
  value: { fontSize: 34, fontWeight: '700', letterSpacing: -1, fontVariant: ['tabular-nums'], marginTop: 2 },
  note: { fontSize: 13, lineHeight: 18 },
  actions: { gap: 10 },
});
