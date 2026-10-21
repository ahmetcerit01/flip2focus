import type { FocusSession } from '@/types/session';

/** A Free Focus session ended by the user counts as completed only past this. */
export const MIN_FREE_COMPLETED_SECONDS = 60;

export interface SessionOutcome {
  status: 'COMPLETED' | 'INTERRUPTED';
  focusedSeconds: number;
}

type TimingFields = Pick<FocusSession, 'startedAt' | 'mode' | 'plannedSeconds' | 'targetEndAt'>;

/**
 * Decides how a session that the user (or the grace timer) ends is recorded.
 * Timed: completed only once the target time has been reached, otherwise
 * interrupted with the real elapsed time. Free: completed after a minimum
 * duration, otherwise interrupted.
 */
export function resolveManualEnd(session: TimingFields, now: number): SessionOutcome {
  const elapsedSeconds = Math.max(0, Math.floor((now - session.startedAt) / 1000));
  if (session.mode === 'TIMED' && session.targetEndAt != null) {
    const reachedTarget = now >= session.targetEndAt;
    return reachedTarget
      ? { status: 'COMPLETED', focusedSeconds: session.plannedSeconds ?? elapsedSeconds }
      : { status: 'INTERRUPTED', focusedSeconds: elapsedSeconds };
  }
  return {
    status: elapsedSeconds >= MIN_FREE_COMPLETED_SECONDS ? 'COMPLETED' : 'INTERRUPTED',
    focusedSeconds: elapsedSeconds,
  };
}

/** True when a timed session's end time has passed (used on launch/foreground). */
export function isTimedSessionExpired(session: TimingFields, now: number): boolean {
  return session.mode === 'TIMED' && session.targetEndAt != null && session.targetEndAt <= now;
}
