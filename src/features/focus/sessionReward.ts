import { getTodayStats, listCompletedSessionsForStreak } from '@/features/focus/sessionRepository';
import { computeStreak, STREAK_QUALIFYING_SECONDS } from '@/features/streak/streakEngine';
import { addDaysToDateKey, endOfLocalDayMillis, localDateKeyFromMillis, startOfLocalDayMillis } from '@/lib/date';
import type { FocusSession } from '@/types/session';

/**
 * Flip2Focus has no stored points ledger, so Focus Points are a pure function
 * of real focused time: 2 points per focused minute. Because it is derived,
 * it can never drift from session history.
 */
export const FOCUS_POINTS_PER_MINUTE = 2;

export function focusPointsForSeconds(focusedSeconds: number): number {
  return Math.round((Math.max(0, focusedSeconds) / 60) * FOCUS_POINTS_PER_MINUTE);
}

export type StreakOutcome =
  /** First qualifying session of the day extended (or started) the streak. */
  | 'increased'
  /** Streak already counted today; this session kept it alive. */
  | 'kept'
  /** Session was shorter than the streak threshold and there is no streak to protect. */
  | 'none';

export interface SessionReward {
  focusedSeconds: number;
  points: number;
  streak: number;
  streakOutcome: StreakOutcome;
  todayFocusedSeconds: number;
  todaySessionCount: number;
  /** null when there is no real prior-day data to compare against. */
  yesterdayFocusedSeconds: number | null;
}

export * from './summaryCopy';

/**
 * Builds the reward for a finished session from the source-of-truth tables.
 * Streak "before" is recomputed with this session excluded, so an increase is
 * real rather than assumed.
 */
export async function loadSessionReward(session: FocusSession): Promise<SessionReward> {
  const dayKey = localDateKeyFromMillis(session.startedAt);
  const yesterdayKey = addDaysToDateKey(dayKey, -1);
  const [today, yesterday, qualifying] = await Promise.all([
    getTodayStats(startOfLocalDayMillis(dayKey), endOfLocalDayMillis(dayKey)),
    getTodayStats(startOfLocalDayMillis(yesterdayKey), endOfLocalDayMillis(yesterdayKey)),
    listCompletedSessionsForStreak(STREAK_QUALIFYING_SECONDS),
  ]);

  const after = computeStreak(qualifying, dayKey).currentStreak;
  const before = computeStreak(
    qualifying.filter((s) => s.id !== session.id),
    dayKey,
  ).currentStreak;

  const streakOutcome: StreakOutcome = after > before ? 'increased' : after > 0 ? 'kept' : 'none';

  return {
    focusedSeconds: session.focusedSeconds,
    points: focusPointsForSeconds(session.focusedSeconds),
    streak: after,
    streakOutcome,
    todayFocusedSeconds: today.totalFocusedSeconds,
    todaySessionCount: today.sessionCount,
    yesterdayFocusedSeconds: yesterday.sessionCount > 0 ? yesterday.totalFocusedSeconds : null,
  };
}

/** Deterministic reward for the dev visual-test routes (matches the reference: 42 min, +84, +1 day). */
export const VISUAL_TEST_REWARD: SessionReward = {
  focusedSeconds: 42 * 60,
  points: 84,
  streak: 7,
  streakOutcome: 'increased',
  todayFocusedSeconds: 42 * 60,
  todaySessionCount: 1,
  yesterdayFocusedSeconds: null,
};
