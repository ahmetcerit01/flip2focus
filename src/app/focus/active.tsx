import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { ActiveFocusView } from '@/components/focus/ActiveFocusView';
import { AppText } from '@/components/ui/AppText';
import { Icon } from '@/components/ui/Icon';
import { useI18n } from '@/i18n';
import { formatClock } from '@/lib/format';
import { usePickupDetector } from '@/services/motion/usePickupDetector';
import { activeElapsedSeconds, remainingSeconds } from '@/features/focus/sessionOutcome';
import { useEndSession } from '@/features/focus/useEndSession';
import { useFocusStore } from '@/stores/focusStore';
import { focusColors } from '@/theme/focusTokens';

export default function ActiveFocusRoute() {
  const { visualTest, animate } = useLocalSearchParams<{ visualTest?: string; animate?: string }>();
  if (__DEV__ && visualTest === '1') return <ActiveFocusVisualTest animated={animate === '1'} />;
  return <ActiveFocusScreen />;
}

function ActiveFocusScreen() {
  const { t: tr } = useI18n();
  const [now, setNow] = useState(0);
  const [screenFocused, setScreenFocused] = useState(false);

  const activeSession = useFocusStore((s) => s.activeSession);
  const phase = useFocusStore((s) => s.phase);
  const graceEndsAt = useFocusStore((s) => s.graceEndsAt);
  const lastFinishedSession = useFocusStore((s) => s.lastFinishedSession);
  const shieldFailure = useFocusStore((s) => s.shieldFailure);
  const confirmEnd = useEndSession();

  const navigatedRef = useRef(false);

  useFocusEffect(
    useCallback(() => {
      setScreenFocused(true);
      navigatedRef.current = false;
      return () => setScreenFocused(false);
    }, []),
  );

  useEffect(() => {
    const tick = () => {
      setNow(Date.now());
      useFocusStore.getState().checkForAutoCompletion();
    };
    const raf = requestAnimationFrame(tick);
    const interval = setInterval(tick, 500);
    return () => {
      cancelAnimationFrame(raf);
      clearInterval(interval);
    };
  }, []);

  useEffect(() => {
    if (navigatedRef.current) return;
    if (!activeSession && lastFinishedSession) {
      navigatedRef.current = true;
      const dest = lastFinishedSession.status === 'COMPLETED' ? '/focus/complete' : '/focus/interrupted';
      router.replace(dest);
    }
  }, [activeSession, lastFinishedSession]);

  usePickupDetector(
    () => useFocusStore.getState().enterGrace(),
    () => useFocusStore.getState().resumeFromGrace(),
    // Stays enabled during the grace window: that is when the put-back must be detected.
    screenFocused && (phase === 'active' || phase === 'grace') && !!activeSession,
  );

  const [graceRemaining, setGraceRemaining] = useState(0);
  useEffect(() => {
    if (phase !== 'grace' || !graceEndsAt) return;
    const tick = () => {
      const remaining = Math.max(0, Math.ceil((graceEndsAt - Date.now()) / 1000));
      setGraceRemaining(remaining);
      if (remaining <= 0) useFocusStore.getState().expireGrace();
    };
    const raf = requestAnimationFrame(tick);
    const interval = setInterval(tick, 250);
    return () => {
      cancelAnimationFrame(raf);
      clearInterval(interval);
    };
  }, [phase, graceEndsAt]);

  if (!activeSession || now === 0) {
    return <View style={styles.blank} />;
  }

  const isFree = activeSession.mode === 'FREE';
  const displaySeconds = isFree
    ? activeElapsedSeconds(activeSession, now)
    : (remainingSeconds(activeSession, now) ?? 0);

  const handleEndSession = confirmEnd;

  return (
    <ActiveFocusView
      timeLabel={formatClock(displaySeconds)}
      subtitle={isFree ? tr('focus.subtitle.free') : tr('focus.subtitle.timed')}
      blockedApps={
        shieldFailure
          ? { kind: 'failed', reason: shieldFailure === 'notAuthorized' ? 'notAuthorized' : 'other' }
          : { kind: 'count', count: activeSession.blockedAppCount }
      }
      onEndSession={handleEndSession}
      overlay={
        phase === 'grace' ? (
          <View style={styles.graceOverlay}>
            <Icon name="hand.raised.fill" size={32} color={focusColors.warning} />
            <AppText variant="title" weight="semibold" color={focusColors.text} style={{ marginTop: 16 }}>
              {tr('focus.grace.title')}
            </AppText>
            <AppText center color={focusColors.subtitle} style={styles.graceSubtitle}>
              {tr('focus.grace.body', { seconds: graceRemaining })}
            </AppText>
            <Pressable onPress={handleEndSession} style={styles.graceEndButton}>
              <AppText color={focusColors.subtitle}>{tr('focus.grace.end')}</AppText>
            </Pressable>
          </View>
        ) : null
      }
    />
  );
}

/**
 * Dev-only deterministic render of Screen 5 for screenshot comparison against
 * docs/ui-reference.png. Open with:
 *   xcrun simctl openurl booted "flip2focus://focus/active?visualTest=1"
 * (append &animate=1 to play the scene instead of freezing it).
 * Touches no store and runs no session logic.
 */
function ActiveFocusVisualTest({ animated }: { animated: boolean }) {
  const { t: tr } = useI18n();
  return (
    <ActiveFocusView
      timeLabel="24:36"
      subtitle={tr('focus.subtitle.timed')}
      blockedApps={{ kind: 'glyphs', apps: ['instagram', 'tiktok', 'youtube', 'x', 'reddit'], overflow: 3 }}
      onEndSession={() => (router.canGoBack() ? router.back() : router.replace('/'))}
      animated={animated}
    />
  );
}

const styles = StyleSheet.create({
  blank: {
    flex: 1,
    backgroundColor: focusColors.backgroundTop,
  },
  graceOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
    backgroundColor: focusColors.graceOverlay,
  },
  graceSubtitle: {
    marginTop: 10,
    lineHeight: 20,
  },
  graceEndButton: {
    marginTop: 28,
  },
});
