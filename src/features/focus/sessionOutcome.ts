import type { FocusSession } from '@/types/session';

/** A Free Focus session ended by the user counts as completed only past this. */
export const MIN_FREE_COMPLETED_SECONDS = 60;

/**
 * How long a session may stay paused (phone face up) before it is ended as
 * interrupted. It also bounds the grace period for restoring a paused local
 * focus session after an app restart.
 */
export const MAX_PAUSE_MS = 10 * 60 * 1000;

export interface SessionOutcome {
  status: 'COMPLETED' | 'INTERRUPTED';
  focusedSeconds: number;
}

type TimingFields = Pick<FocusSession, 'startedAt' | 'mode' | 'plannedSeconds' | 'targetEndAt'> &
  Partial<Pick<FocusSession, 'pausedAt' | 'pausedTotalMs'>>;

/** Focus time actually accumulated: wall-clock time minus every pause (including a running one). */
export function activeElapsedMs(session: TimingFields, now: number): number {
  const clockEnd = session.pausedAt ?? now;
  return Math.max(0, clockEnd - session.startedAt - (session.pausedTotalMs ?? 0));
}

export function activeElapsedSeconds(session: TimingFields, now: number): number {
  return Math.floor(activeElapsedMs(session, now) / 1000);
}

/**
 * Seconds left in a timed session. While paused the value is frozen at the
 * moment of the pause. Null for Free Focus.
 */
export function remainingSeconds(session: TimingFields, now: number): number | null {
  if (session.mode !== 'TIMED' || session.targetEndAt == null) return null;
  const at = session.pausedAt ?? now;
  return Math.max(0, Math.ceil((session.targetEndAt - at) / 1000));
}

/**
 * Decides how a session that the user (or an expired pause) ends is recorded.
 * Timed: completed only once the target time has been reached, otherwise
 * interrupted with the real focused time. Free: completed after a minimum
 * duration, otherwise interrupted.
 */
export function resolveManualEnd(session: TimingFields, now: number): SessionOutcome {
  const focusedSeconds = activeElapsedSeconds(session, now);
  if (session.mode === 'TIMED' && session.targetEndAt != null) {
    const reachedTarget = session.pausedAt == null && now >= session.targetEndAt;
    return reachedTarget
      ? { status: 'COMPLETED', focusedSeconds: session.plannedSeconds ?? focusedSeconds }
      : { status: 'INTERRUPTED', focusedSeconds };
  }
  return {
    status: focusedSeconds >= MIN_FREE_COMPLETED_SECONDS ? 'COMPLETED' : 'INTERRUPTED',
    focusedSeconds,
  };
}

/** True when a running (not paused) timed session's end time has passed. */
export function isTimedSessionExpired(session: TimingFields, now: number): boolean {
  return (
    session.mode === 'TIMED' && session.pausedAt == null && session.targetEndAt != null && session.targetEndAt <= now
  );
}

export function isPauseExpired(session: TimingFields, now: number, maxPauseMs: number = MAX_PAUSE_MS): boolean {
  return session.pausedAt != null && now - session.pausedAt >= maxPauseMs;
}

/** Values to persist when a pause ends: banked pause time and the shifted target end. */
export function resumeAdjustment(
  session: TimingFields,
  now: number,
): { pausedTotalMs: number; targetEndAt: number | null } {
  const pausedFor = session.pausedAt != null ? Math.max(0, now - session.pausedAt) : 0;
  return {
    pausedTotalMs: (session.pausedTotalMs ?? 0) + pausedFor,
    targetEndAt: session.targetEndAt != null ? session.targetEndAt + pausedFor : null,
  };
}
