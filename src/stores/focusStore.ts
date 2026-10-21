import { create } from 'zustand';

import { isTimedSessionExpired, resolveManualEnd } from '@/features/focus/sessionOutcome';
import {
  finalizeSession,
  getActiveSession,
  insertSimulatedCompletedSession,
  startSession as repoStartSession,
} from '@/features/focus/sessionRepository';
import { haptics } from '@/services/haptics';
import {
  cancelBreakCompleteNotification,
  cancelFocusCompleteNotification,
  scheduleBreakCompleteNotification,
  scheduleFocusCompleteNotification,
} from '@/services/notifications/notificationsService';
import {
  getScreenTimeAuthorizationStatus,
  getShieldState,
  startShielding,
  stopShielding,
} from '@/services/screenTime/screenTimeService';
import { useSettingsStore } from '@/stores/settingsStore';
import { useStatsStore } from '@/stores/statsStore';
import type { FocusSession, SessionMode } from '@/types/session';

export type FocusPhase = 'idle' | 'active' | 'grace';

const BREAK_SECONDS = 5 * 60;

interface FocusState {
  activeSession: FocusSession | null;
  phase: FocusPhase;
  graceEndsAt: number | null;
  lastFinishedSession: FocusSession | null;
  isBreakActive: boolean;
  breakEndsAt: number | null;
  hydrated: boolean;
}

interface FocusActions {
  reconcileOnLaunch: () => Promise<void>;
  /** Re-checks persisted state after the app returns to the foreground. */
  reconcileOnForeground: () => Promise<void>;
  devCompleteCurrentSession: () => Promise<FocusSession | null>;
  devInterruptCurrentSession: () => Promise<FocusSession | null>;
  devSimulateCompletion: (minutes: number) => Promise<FocusSession>;
  startFocusSession: (input: {
    plannedSeconds: number | null;
    mode: SessionMode;
    blockedAppCount: number;
  }) => Promise<FocusSession>;
  checkForAutoCompletion: () => Promise<void>;
  endSessionManually: () => Promise<void>;
  enterGrace: () => void;
  resumeFromGrace: () => void;
  expireGrace: () => Promise<void>;
  startBreak: () => Promise<void>;
  skipBreak: () => Promise<void>;
  clearLastFinishedSession: () => void;
}

async function finishSession(
  session: FocusSession,
  status: 'COMPLETED' | 'INTERRUPTED',
  focusedSeconds: number,
): Promise<FocusSession | null> {
  const finalized = await finalizeSession(session.id, status, focusedSeconds);
  await stopShielding(session.id);
  await cancelFocusCompleteNotification();
  return finalized;
}

/**
 * Keeps the OS-level shield consistent with the persisted session: clears an
 * orphaned shield (session ended while the app was dead) and re-applies it if
 * the system dropped it during an active, shield-enabled session.
 */
async function reconcileShield(active: FocusSession | null): Promise<void> {
  const shield = await getShieldState();
  if (!active) {
    if (shield.active) await stopShielding();
    return;
  }
  if (active.blockedAppCount > 0 && !shield.active) {
    const auth = await getScreenTimeAuthorizationStatus();
    if (auth === 'approved') {
      await startShielding(active.id, active.targetEndAt ?? Date.now() + OPEN_ENDED_MS);
    }
  }
}

const OPEN_ENDED_MS = 365 * 24 * 60 * 60 * 1000;

export const useFocusStore = create<FocusState & FocusActions>()((set, get) => ({
  activeSession: null,
  phase: 'idle',
  graceEndsAt: null,
  lastFinishedSession: null,
  isBreakActive: false,
  breakEndsAt: null,
  hydrated: false,

  reconcileOnLaunch: async () => {
    const active = await getActiveSession();
    if (!active) {
      await reconcileShield(null);
      set({ hydrated: true });
      return;
    }
    if (isTimedSessionExpired(active, Date.now())) {
      const finalized = await finishSession(active, 'COMPLETED', active.plannedSeconds ?? active.focusedSeconds);
      set({ activeSession: null, phase: 'idle', lastFinishedSession: finalized, hydrated: true });
      return;
    }
    await reconcileShield(active);
    set({ activeSession: active, phase: 'active', hydrated: true });
  },

  reconcileOnForeground: async () => {
    const { activeSession, phase } = get();
    if (activeSession && phase !== 'idle') {
      if (isTimedSessionExpired(activeSession, Date.now())) {
        await get().checkForAutoCompletion();
        return;
      }
      await reconcileShield(activeSession);
      return;
    }
    if (!activeSession) {
      const persisted = await getActiveSession();
      if (persisted) {
        await get().reconcileOnLaunch();
        return;
      }
      await reconcileShield(null);
    }
  },

  devCompleteCurrentSession: async () => {
    if (!__DEV__) return null;
    const { activeSession } = get();
    if (!activeSession) return null;
    const finalized = await finishSession(
      activeSession,
      'COMPLETED',
      activeSession.plannedSeconds ?? Math.max(60, Math.floor((Date.now() - activeSession.startedAt) / 1000)),
    );
    set({ activeSession: null, phase: 'idle', graceEndsAt: null, lastFinishedSession: finalized });
    useStatsStore.getState().refresh();
    return finalized;
  },

  devInterruptCurrentSession: async () => {
    if (!__DEV__) return null;
    const { activeSession } = get();
    if (!activeSession) return null;
    const elapsed = Math.max(0, Math.floor((Date.now() - activeSession.startedAt) / 1000));
    const finalized = await finishSession(activeSession, 'INTERRUPTED', elapsed);
    set({ activeSession: null, phase: 'idle', graceEndsAt: null, lastFinishedSession: finalized });
    useStatsStore.getState().refresh();
    return finalized;
  },

  devSimulateCompletion: async (minutes) => {
    if (!__DEV__) throw new Error('devSimulateCompletion is development-only');
    const session = await insertSimulatedCompletedSession(minutes);
    set({ lastFinishedSession: session });
    useStatsStore.getState().refresh();
    return session;
  },

  startFocusSession: async ({ plannedSeconds, mode, blockedAppCount }) => {
    // Never start a second session on top of a running one (double flip, double tap).
    const running = get().activeSession ?? (await getActiveSession());
    if (running) {
      if (get().activeSession == null) set({ activeSession: running, phase: 'active' });
      return running;
    }
    let shieldedCount = 0;
    if (blockedAppCount > 0 && (await getScreenTimeAuthorizationStatus()) === 'approved') {
      shieldedCount = blockedAppCount;
    }
    const session = await repoStartSession({ plannedSeconds, mode, blockedAppCount: shieldedCount });
    if (shieldedCount > 0) {
      await startShielding(session.id, session.targetEndAt ?? Date.now() + OPEN_ENDED_MS);
    }
    if (session.targetEndAt) {
      await scheduleFocusCompleteNotification(session.targetEndAt);
    }
    haptics.sessionStart();
    set({ activeSession: session, phase: 'active', graceEndsAt: null });
    return session;
  },

  checkForAutoCompletion: async () => {
    const { activeSession, phase } = get();
    if (!activeSession || phase !== 'active') return;
    if (activeSession.mode !== 'TIMED' || activeSession.targetEndAt == null) return;
    if (Date.now() < activeSession.targetEndAt) return;
    const finalized = await finishSession(activeSession, 'COMPLETED', activeSession.plannedSeconds ?? 0);
    haptics.success();
    set({ activeSession: null, phase: 'idle', graceEndsAt: null, lastFinishedSession: finalized });
    useStatsStore.getState().refresh();
  },

  endSessionManually: async () => {
    const { activeSession } = get();
    if (!activeSession) return;
    const { status, focusedSeconds } = resolveManualEnd(activeSession, Date.now());
    const finalized = await finishSession(activeSession, status, focusedSeconds);
    set({ activeSession: null, phase: 'idle', graceEndsAt: null, lastFinishedSession: finalized });
    useStatsStore.getState().refresh();
  },

  enterGrace: () => {
    const { activeSession, phase } = get();
    if (!activeSession || phase !== 'active') return;
    const gracePeriodSeconds = useSettingsStore.getState().gracePeriodSeconds;
    haptics.warning();
    set({ phase: 'grace', graceEndsAt: Date.now() + gracePeriodSeconds * 1000 });
  },

  resumeFromGrace: () => {
    if (get().phase !== 'grace') return;
    haptics.tap();
    set({ phase: 'active', graceEndsAt: null });
  },

  expireGrace: async () => {
    if (get().phase !== 'grace') return;
    await get().endSessionManually();
  },

  startBreak: async () => {
    await stopShielding();
    const breakEndsAt = Date.now() + BREAK_SECONDS * 1000;
    await scheduleBreakCompleteNotification(breakEndsAt);
    set({ isBreakActive: true, breakEndsAt, lastFinishedSession: null });
  },

  skipBreak: async () => {
    await cancelBreakCompleteNotification();
    set({ isBreakActive: false, breakEndsAt: null });
  },

  clearLastFinishedSession: () => set({ lastFinishedSession: null }),
}));

export { BREAK_SECONDS };
