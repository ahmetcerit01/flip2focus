import assert from 'node:assert/strict';
import { test } from 'node:test';

import type { FocusSession } from '@/types/session';

import { computeStreak, STREAK_QUALIFYING_SECONDS } from './streakEngine';

const DAY = 24 * 60 * 60 * 1000;
const NOON = new Date(2026, 5, 15, 12, 0, 0).getTime();

function session(daysAgo: number, overrides: Partial<FocusSession> = {}): FocusSession {
  const startedAt = NOON - daysAgo * DAY;
  return {
    id: `s-${daysAgo}-${Math.random()}`,
    startedAt,
    endedAt: startedAt + 1_800_000,
    plannedSeconds: 1800,
    targetEndAt: startedAt + 1_800_000,
    focusedSeconds: 1800,
    status: 'COMPLETED',
    mode: 'TIMED',
    blockedAppCount: 0,
    createdAt: startedAt,
    ...overrides,
  };
}

const TODAY = '2026-06-15';

test('no sessions -> zero streak', () => {
  assert.deepEqual(computeStreak([], TODAY), { currentStreak: 0, longestStreak: 0 });
});

test('consecutive days including today', () => {
  assert.deepEqual(computeStreak([session(0), session(1), session(2)], TODAY), { currentStreak: 3, longestStreak: 3 });
});

test('streak stays alive if today has no session yet but yesterday does', () => {
  assert.equal(computeStreak([session(1), session(2)], TODAY).currentStreak, 2);
});

test('a missed day breaks the current streak but keeps the longest', () => {
  const r = computeStreak([session(0), session(3), session(4), session(5)], TODAY);
  assert.deepEqual(r, { currentStreak: 1, longestStreak: 3 });
});

test('interrupted or too-short sessions do not count', () => {
  const r = computeStreak(
    [
      session(0, { status: 'INTERRUPTED' }),
      session(1, { focusedSeconds: STREAK_QUALIFYING_SECONDS - 1 }),
    ],
    TODAY,
  );
  assert.deepEqual(r, { currentStreak: 0, longestStreak: 0 });
});

test('several sessions on one day count as one streak day', () => {
  assert.equal(computeStreak([session(0), session(0), session(1)], TODAY).currentStreak, 2);
});
