import type { T } from '@/i18n/types';

import type { SessionReward } from './sessionReward';

export interface Milestone {
  /** Target in minutes. */
  minutes: number;
}

const FIXED_MILESTONES = [50, 60, 90, 120];

export function milestoneLabel(tr: T, minutes: number): string {
  if (minutes < 60) return tr('milestone.minutes', { n: minutes });
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (m === 0) return tr('milestone.hours', { count: h });
  return tr('milestone.hm', { h, m });
}

/** Next sensible target above today's total: 50 → 60 → 90 → 120, then hourly. */
export function nextMilestone(todayMinutes: number): Milestone {
  const fixed = FIXED_MILESTONES.find((m) => todayMinutes < m);
  const minutes = fixed ?? (Math.floor(todayMinutes / 60) + 1) * 60;
  return { minutes };
}

/** Fraction of the way from the previous milestone (or 0) to the next one. */
export function milestoneProgress(todayMinutes: number, next: Milestone): number {
  const idx = FIXED_MILESTONES.indexOf(next.minutes);
  const prev = idx > 0 ? FIXED_MILESTONES[idx - 1] : idx === 0 ? 0 : next.minutes - 60;
  return Math.min(1, Math.max(0, (todayMinutes - prev) / (next.minutes - prev)));
}

export interface SummaryMessages {
  headline: string;
  milestone: string;
  encouragement: string;
}

/** Dynamic, data-driven coaching copy for the summary screen. */
export function buildSummaryMessages(tr: T, reward: SessionReward): SummaryMessages {
  const sessionMin = Math.max(1, Math.round(reward.focusedSeconds / 60));
  const todayMin = Math.round(reward.todayFocusedSeconds / 60);
  const next = nextMilestone(todayMin);
  const nextLabel = milestoneLabel(tr, next.minutes);
  const gap = Math.max(1, next.minutes - todayMin);

  const headline =
    sessionMin >= 45
      ? tr('summary.headline.deep', { minutes: sessionMin })
      : sessionMin >= 20
        ? tr('summary.headline.mid', { minutes: sessionMin })
        : tr('summary.headline.short', { count: sessionMin });

  const milestone =
    sessionMin >= gap
      ? tr('summary.milestone.past', { label: nextLabel })
      : tr('summary.milestone.gap', { count: gap, label: nextLabel });

  let encouragement: string;
  if (reward.yesterdayFocusedSeconds != null && reward.yesterdayFocusedSeconds > 0) {
    const yMin = Math.round(reward.yesterdayFocusedSeconds / 60);
    encouragement =
      todayMin > yMin
        ? tr('summary.encourage.ahead', { minutes: yMin })
        : tr('summary.encourage.behind', { minutes: yMin - todayMin + 1 });
  } else if (reward.streakOutcome === 'increased' && reward.streak > 1) {
    encouragement = tr('summary.encourage.streak', { count: reward.streak });
  } else if (reward.streakOutcome === 'kept') {
    encouragement = tr('summary.encourage.kept');
  } else {
    encouragement = tr('summary.encourage.default');
  }

  return { headline, milestone, encouragement };
}
