import { router } from 'expo-router';
import { useCallback, useRef, useState } from 'react';

import { FREE_DAILY_SESSION_LIMIT } from '@/config/purchases';
import { countStartedSessionsToday } from '@/features/focus/sessionRepository';
import { endOfLocalDayMillis, localDateKey, startOfLocalDayMillis } from '@/lib/date';
import { durationSelectionToPlannedSeconds, useDurationSelectionStore } from '@/stores/durationSelectionStore';
import { useFocusStore } from '@/stores/focusStore';
import { getEffectiveIsPro } from '@/features/entitlement/effectiveEntitlement';
import { usePurchasesStore } from '@/stores/purchasesStore';
import { useScreenTimeStore } from '@/stores/screenTimeStore';
import type { SessionMode } from '@/types/session';

export interface StartOverride {
  /** Exact session to start instead of the Home duration selection (e.g. resuming the remainder). */
  plannedSeconds: number | null;
  mode: SessionMode;
  /** Replace the current route instead of pushing (used from result screens). */
  replace?: boolean;
}

export function useStartSession() {
  const [starting, setStarting] = useState(false);
  const inFlightRef = useRef(false);

  const attemptStart = useCallback(async (override?: StartOverride) => {
    if (inFlightRef.current) return;
    inFlightRef.current = true;
    setStarting(true);
    try {
      const { kind, customMinutes } = useDurationSelectionStore.getState();
      const { plannedSeconds, mode } = override ?? durationSelectionToPlannedSeconds(kind, customMinutes);
      // A Pro user must never be bounced to the paywall because the first entitlement read hasn't finished.
      await usePurchasesStore.getState().ensureEntitlementLoaded();
      const isPro = getEffectiveIsPro();

      if (!override && (kind === 'free' || kind === 'custom') && !isPro) {
        router.push('/paywall');
        return;
      }

      if (!isPro) {
        const todayKey = localDateKey();
        const startedToday = await countStartedSessionsToday(
          startOfLocalDayMillis(todayKey),
          endOfLocalDayMillis(todayKey),
        );
        if (startedToday >= FREE_DAILY_SESSION_LIMIT) {
          router.push('/paywall');
          return;
        }
      }

      const blockedAppCount = useScreenTimeStore.getState().blockedAppCount;
      await useFocusStore.getState().startFocusSession({ plannedSeconds, mode, blockedAppCount });
      if (override?.replace) router.replace('/focus/active');
      else router.push('/focus/active');
    } finally {
      inFlightRef.current = false;
      setStarting(false);
    }
  }, []);

  return { attemptStart, starting };
}
