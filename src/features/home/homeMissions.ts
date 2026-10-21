import type { SymbolViewProps } from 'expo-symbols';

import type { T } from '@/i18n/types';
import { STREAK_QUALIFYING_SECONDS } from '@/features/streak/streakEngine';

export interface MissionStats {
  todaySessionCount: number;
  currentStreak: number;
  longestStreak: number;
  weekActiveDays: number;
}

export type MissionTint = 'amber' | 'blue' | 'gold';

export interface Mission {
  id: 'first-session' | 'best-streak' | 'consistency';
  /** Pre-translated at build time. */
  title: string;
  icon: SymbolViewProps['name'];
  tint: MissionTint;
  /** 0 → 1. */
  progress: number;
  done: boolean;
  /** One line of status shown when the missions are expanded. */
  status: string;
}

/** Active days per week that count as "consistent". */
export const CONSISTENCY_TARGET_DAYS = 5;
const QUALIFYING_MIN = Math.round(STREAK_QUALIFYING_SECONDS / 60);

/**
 * Today's three missions, each derived from real session data — no fake
 * progress. Streaks only count completed sessions of 10+ minutes, so the copy
 * says so.
 */
export function buildMissions(tr: T, s: MissionStats): Mission[] {
  const firstDone = s.todaySessionCount > 0;

  // longestStreak includes the current one, so matching it means you're on your best run ever.
  const streakDone = s.currentStreak > 0 && s.currentStreak >= s.longestStreak;
  const streakProgress = s.longestStreak > 0 ? Math.min(1, s.currentStreak / s.longestStreak) : 0;
  let streakStatus: string;
  if (s.longestStreak === 0) streakStatus = tr('mission.streak.status.none', { minutes: QUALIFYING_MIN });
  else if (streakDone) streakStatus = tr('mission.streak.status.best', { count: s.currentStreak });
  else
    streakStatus = tr('mission.streak.status.chasing', {
      current: s.currentStreak,
      longest: s.longestStreak,
      more: s.longestStreak - s.currentStreak + 1,
    });

  const days = Math.min(s.weekActiveDays, CONSISTENCY_TARGET_DAYS);
  const consistencyDone = s.weekActiveDays >= CONSISTENCY_TARGET_DAYS;

  return [
    {
      id: 'first-session',
      title: tr('mission.first.title'),
      icon: 'bolt.fill',
      tint: 'amber',
      progress: firstDone ? 1 : 0,
      done: firstDone,
      status: firstDone
        ? tr('mission.first.status.done', { count: s.todaySessionCount })
        : tr('mission.first.status.todo'),
    },
    {
      id: 'best-streak',
      title: tr('mission.streak.title'),
      icon: 'chart.bar.fill',
      tint: 'blue',
      progress: streakProgress,
      done: streakDone,
      status: streakStatus,
    },
    {
      id: 'consistency',
      title: tr('mission.consistency.title'),
      icon: 'star.fill',
      tint: 'gold',
      progress: days / CONSISTENCY_TARGET_DAYS,
      done: consistencyDone,
      status: consistencyDone
        ? tr('mission.consistency.status.done', { count: s.weekActiveDays })
        : tr('mission.consistency.status.todo', { count: s.weekActiveDays, target: CONSISTENCY_TARGET_DAYS }),
    },
  ];
}
