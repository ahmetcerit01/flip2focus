import { create } from 'zustand';

import { getTodayStats, listCompletedSessionsForStreak, listSessionsInRange } from '@/features/focus/sessionRepository';
import { computeStreak, STREAK_QUALIFYING_SECONDS } from '@/features/streak/streakEngine';
import {
  addDaysToDateKey,
  endOfLocalDayMillis,
  localDateKey,
  localDateKeyFromMillis,
  startOfLocalDayMillis,
  startOfWeekDateKey,
} from '@/lib/date';

interface StatsState {
  todayFocusedSeconds: number;
  todaySessionCount: number;
  /** null until we know there is real prior-day data to compare against. */
  yesterdayFocusedSeconds: number | null;
  currentStreak: number;
  longestStreak: number;
  /** Completed focus since Monday (local calendar week). */
  weekFocusedSeconds: number;
  /** Distinct days this week with at least one completed session. */
  weekActiveDays: number;
  loaded: boolean;
  refresh: () => Promise<void>;
}

export const useStatsStore = create<StatsState>()((set) => ({
  todayFocusedSeconds: 0,
  todaySessionCount: 0,
  yesterdayFocusedSeconds: null,
  currentStreak: 0,
  longestStreak: 0,
  weekFocusedSeconds: 0,
  weekActiveDays: 0,
  loaded: false,
  refresh: async () => {
    const todayKey = localDateKey();
    const yesterdayKey = addDaysToDateKey(todayKey, -1);
    const weekStart = startOfLocalDayMillis(startOfWeekDateKey(todayKey));
    const [today, yesterday, qualifying, week] = await Promise.all([
      getTodayStats(startOfLocalDayMillis(todayKey), endOfLocalDayMillis(todayKey)),
      getTodayStats(startOfLocalDayMillis(yesterdayKey), endOfLocalDayMillis(yesterdayKey)),
      listCompletedSessionsForStreak(STREAK_QUALIFYING_SECONDS),
      listSessionsInRange(weekStart, endOfLocalDayMillis(todayKey)),
    ]);
    const weekCompleted = week.filter((s) => s.status === 'COMPLETED');
    const { currentStreak, longestStreak } = computeStreak(qualifying, todayKey);
    set({
      todayFocusedSeconds: today.totalFocusedSeconds,
      todaySessionCount: today.sessionCount,
      yesterdayFocusedSeconds: yesterday.sessionCount > 0 ? yesterday.totalFocusedSeconds : null,
      currentStreak,
      longestStreak,
      weekFocusedSeconds: weekCompleted.reduce((sum, s) => sum + s.focusedSeconds, 0),
      weekActiveDays: new Set(weekCompleted.map((s) => localDateKeyFromMillis(s.startedAt))).size,
      loaded: true,
    });
  },
}));
