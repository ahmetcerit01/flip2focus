import { create } from 'zustand';

import {
  activeElapsedSeconds,
  isPauseExpired,
  isTimedSessionExpired,
  MAX_PAUSE_MS,
  resolveManualEnd,
  resumeAdjustment,
} from '@/features/focus/sessionOutcome';
import {
  finalizeSession,
  getActiveSession,
  insertSimulatedCompletedSession,
  markSessionPaused,
  markSessionResumed,
  setSessionBlockedAppCount,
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
  setKeepAwake,
  startShielding,
  stopShielding,
} from '@/services/screenTime/screenTimeService';
import { useSettingsStore } from '@/stores/settingsStore';
import { useStatsStore } from '@/stores/statsStore';
import type { FocusSession, SessionMode } from '@/types/session';

/**
 * idle    – no session
 * active  – running, phone face down
 * grace   – phone just lifted; timer still counts, short chance to put it back
 * paused  – phone stayed up: timer frozen, interruption counted, shield stays on
 */
export type FocusPhase = 'idle' | 'active' | 'grace' | 'paused';

/** Why blocking could not be started for a session that asked for it. */
export type ShieldFailure = 'notAuthorized' | 'noSelection' | 'failed' | 'unavailable';

const BREAK_SECONDS = 5 * 60;
const OPEN_ENDED_MS = 365 * 24 * 60 * 60 * 1000;

interface FocusState {
  activeSession: FocusSession | null;
  phase: FocusPhase;
  graceStartedAt: number | null;
  graceEndsAt: number | null;
  lastFinishedSession: FocusSession | null;
  isBreakActive: boolean;
  breakEndsAt: number | null;
  hydrated: boolean;
  /** Set when the user selected apps to block but blocking could not be started. */
  shieldFailure: ShieldFailure | null;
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
  /** Ends the running/paused session on the user's request. Safe to call repeatedly. */
  endSessionManually: () => Promise<FocusSession | null>;
  enterGrace: () => void;
  resumeFromGrace: () => void;
  /** Grace ran out: pause the same session and count an interruption (it is NOT ended). */
  expireGrace: () => Promise<void>;
  pauseSession: () => Promise<void>;
  resumeSession: () => Promise<void>;
  checkPauseExpiry: () => Promise<void>;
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
  setKeepAwake(false);
  return finalized;
}

/** Serialises state transitions so double taps / repeated sensor events can't run one twice. */
let transitioning = false;
async function exclusive<T>(fn: () => Promise<T>, fallback: T): Promise<T> {
  if (transitioning) return fallback;
  transitioning = true;
  try {
    return await fn();
  } finally {
    transitioning = false;
  }
}

function failureFromShieldResult(result: string): ShieldFailure | null {
  if (result === 'scheduled' || result === 'appManaged') return null;
  if (result === 'notAuthorized' || result === 'noSelection' || result === 'failed') return result;
  return 'unavailable';
}

/**
 * Keeps the OS-level shield consistent with the persisted session: clears an
 * orphaned shield (session ended while the app was dead) and re-applies it if
 * the system dropped it during an active, shield-enabled session. A paused
 * session keeps its shield (bounded by the pause allowance).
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
      const end = active.pausedAt != null ? (active.targetEndAt ?? Date.now() + OPEN_ENDED_MS) + MAX_PAUSE_MS : (active.targetEndAt ?? Date.now() + OPEN_ENDED_MS);
      await startShielding(active.id, end);
    }
  }
}

function phaseFor(session: FocusSession): FocusPhase {
  return session.pausedAt != null ? 'paused' : 'active';
}

export const useFocusStore = create<FocusState & FocusActions>()((set, get) => ({
  activeSession: null,
  phase: 'idle',
  graceStartedAt: null,
  graceEndsAt: null,
  lastFinishedSession: null,
  isBreakActive: false,
  breakEndsAt: null,
  hydrated: false,
  shieldFailure: null,

  reconcileOnLaunch: async () => {
    const active = await getActiveSession();
    if (!active) {
      await reconcileShield(null);
      setKeepAwake(false);
      set({ hydrated: true });
      return;
    }
    const now = Date.now();
    if (isPauseExpired(active, now)) {
      const outcome = resolveManualEnd(active, now);
      const finalized = await finishSession(active, 'INTERRUPTED', outcome.focusedSeconds);
      set({ activeSession: null, phase: 'idle', lastFinishedSession: finalized, hydrated: true });
      return;
    }
    if (isTimedSessionExpired(active, now)) {
      const finalized = await finishSession(active, 'COMPLETED', active.plannedSeconds ?? activeElapsedSeconds(active, now));
      set({ activeSession: null, phase: 'idle', lastFinishedSession: finalized, hydrated: true });
      return;
    }
    await reconcileShield(active);
    setKeepAwake(true);
    set({ activeSession: active, phase: phaseFor(active), hydrated: true });
  },

  reconcileOnForeground: async () => {
    const { activeSession, phase } = get();
    if (activeSession && phase !== 'idle') {
      if (phase === 'paused') {
        await get().checkPauseExpiry();
        return;
      }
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
      activeSession.plannedSeconds ?? Math.max(60, activeElapsedSeconds(activeSession, Date.now())),
    );
    set({ activeSession: null, phase: 'idle', graceEndsAt: null, graceStartedAt: null, lastFinishedSession: finalized });
    useStatsStore.getState().refresh();
    return finalized;
  },

  devInterruptCurrentSession: async () => {
    if (!__DEV__) return null;
    const { activeSession } = get();
    if (!activeSession) return null;
    const finalized = await finishSession(activeSession, 'INTERRUPTED', activeElapsedSeconds(activeSession, Date.now()));
    set({ activeSession: null, phase: 'idle', graceEndsAt: null, graceStartedAt: null, lastFinishedSession: finalized });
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
      if (get().activeSession == null) set({ activeSession: running, phase: phaseFor(running) });
      return running;
    }
    let session = await repoStartSession({ plannedSeconds, mode, blockedAppCount });
    let shieldFailure: ShieldFailure | null = null;
    if (blockedAppCount > 0) {
      // Blocking is only reported as active when the native layer confirms it.
      const auth = await getScreenTimeAuthorizationStatus();
      if (auth !== 'approved') {
        shieldFailure = 'notAuthorized';
      } else {
        const result = await startShielding(session.id, session.targetEndAt ?? Date.now() + OPEN_ENDED_MS);
        shieldFailure = failureFromShieldResult(result);
      }
      if (shieldFailure) {
        await setSessionBlockedAppCount(session.id, 0);
        session = { ...session, blockedAppCount: 0 };
      }
    }
    if (session.targetEndAt) {
      await scheduleFocusCompleteNotification(session.targetEndAt);
    }
    setKeepAwake(true);
    haptics.sessionStart();
    set({ activeSession: session, phase: 'active', graceStartedAt: null, graceEndsAt: null, shieldFailure });
    return session;
  },

  checkForAutoCompletion: async () => {
    const { activeSession, phase } = get();
    if (!activeSession || phase !== 'active') return;
    if (activeSession.mode !== 'TIMED' || activeSession.targetEndAt == null) return;
    if (Date.now() < activeSession.targetEndAt) return;
    await exclusive(async () => {
      const current = get().activeSession;
      if (!current) return;
      const finalized = await finishSession(current, 'COMPLETED', current.plannedSeconds ?? 0);
      haptics.success();
      set({ activeSession: null, phase: 'idle', graceStartedAt: null, graceEndsAt: null, lastFinishedSession: finalized });
      useStatsStore.getState().refresh();
    }, undefined);
  },

  endSessionManually: async () =>
    exclusive(async () => {
      const { activeSession } = get();
      if (!activeSession) return null;
      const { status, focusedSeconds } = resolveManualEnd(activeSession, Date.now());
      const finalized = await finishSession(activeSession, status, focusedSeconds);
      // Manual end returns the user home, so no result screen is queued.
      set({ activeSession: null, phase: 'idle', graceStartedAt: null, graceEndsAt: null, lastFinishedSession: null });
      useStatsStore.getState().refresh();
      return finalized;
    }, null),

  enterGrace: () => {
    const { activeSession, phase } = get();
    if (!activeSession || phase !== 'active') return;
    const gracePeriodSeconds = useSettingsStore.getState().gracePeriodSeconds;
    const now = Date.now();
    haptics.warning();
    set({ phase: 'grace', graceStartedAt: now, graceEndsAt: now + gracePeriodSeconds * 1000 });
  },

  resumeFromGrace: () => {
    if (get().phase !== 'grace') return;
    haptics.tap();
    set({ phase: 'active', graceStartedAt: null, graceEndsAt: null });
  },

  expireGrace: async () => {
    if (get().phase !== 'grace') return;
    await get().pauseSession();
  },

  pauseSession: async () =>
    exclusive(async () => {
      const { activeSession, phase, graceStartedAt } = get();
      if (!activeSession || (phase !== 'active' && phase !== 'grace')) return;
      // The pause starts when the phone was lifted, not when the grace window ran out.
      const pausedAt = graceStartedAt ?? Date.now();
      const paused = await markSessionPaused(activeSession.id, pausedAt);
      if (!paused) return;
      await cancelFocusCompleteNotification();
      if (paused.blockedAppCount > 0) {
        // Keep the paused session state alive for the whole pause allowance.
        const end = (paused.targetEndAt ?? Date.now() + OPEN_ENDED_MS) + MAX_PAUSE_MS;
        await startShielding(paused.id, end);
      }
      haptics.warning();
      set({ activeSession: paused, phase: 'paused', graceStartedAt: null, graceEndsAt: null });
    }, undefined),

  resumeSession: async () =>
    exclusive(async () => {
      const { activeSession, phase } = get();
      if (!activeSession || phase !== 'paused' || activeSession.pausedAt == null) return;
      const now = Date.now();
      if (isPauseExpired(activeSession, now)) return; // checkPauseExpiry ends it instead
      const { pausedTotalMs, targetEndAt } = resumeAdjustment(activeSession, now);
      const resumed = await markSessionResumed(activeSession.id, pausedTotalMs, targetEndAt);
      if (!resumed) return;
      if (resumed.blockedAppCount > 0) {
        await startShielding(resumed.id, resumed.targetEndAt ?? now + OPEN_ENDED_MS);
      }
      if (resumed.targetEndAt) await scheduleFocusCompleteNotification(resumed.targetEndAt);
      haptics.tap();
      set({ activeSession: resumed, phase: 'active' });
    }, undefined),

  checkPauseExpiry: async () => {
    const { activeSession, phase } = get();
    if (!activeSession || phase !== 'paused' || !isPauseExpired(activeSession, Date.now())) return;
    await exclusive(async () => {
      const current = get().activeSession;
      if (!current) return;
      const outcome = resolveManualEnd(current, Date.now());
      const finalized = await finishSession(current, 'INTERRUPTED', outcome.focusedSeconds);
      set({ activeSession: null, phase: 'idle', graceStartedAt: null, graceEndsAt: null, lastFinishedSession: finalized });
      useStatsStore.getState().refresh();
    }, undefined);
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
