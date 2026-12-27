import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  activeElapsedSeconds,
  isPauseExpired,
  isTimedSessionExpired,
  MAX_PAUSE_MS,
  remainingSeconds,
  resolveManualEnd,
  resumeAdjustment,
} from './sessionOutcome';

const MIN = 60_000;
const timed = (over = {}) => ({
  startedAt: 0,
  mode: 'TIMED' as const,
  plannedSeconds: 25 * 60,
  targetEndAt: 25 * MIN,
  pausedAt: null as number | null,
  pausedTotalMs: 0,
  ...over,
});

test('focus time excludes pauses; a running pause is frozen at its start', () => {
  assert.equal(activeElapsedSeconds(timed(), 10 * MIN), 600);
  assert.equal(activeElapsedSeconds(timed({ pausedTotalMs: 3 * MIN }), 10 * MIN), 420);
  assert.equal(activeElapsedSeconds(timed({ pausedAt: 8 * MIN }), 30 * MIN), 480); // frozen
});

test('remaining time is frozen while paused and null for Free Focus', () => {
  assert.equal(remainingSeconds(timed({ pausedAt: 10 * MIN }), 20 * MIN), 15 * 60);
  assert.equal(remainingSeconds(timed(), 10 * MIN), 15 * 60);
  assert.equal(remainingSeconds({ ...timed(), mode: 'FREE', plannedSeconds: null, targetEndAt: null }, MIN), null);
});

test('resume shifts the target by the pause length and keeps the same session', () => {
  const paused = timed({ pausedAt: 10 * MIN });
  const out = resumeAdjustment(paused, 13 * MIN);
  assert.equal(out.pausedTotalMs, 3 * MIN);
  assert.equal(out.targetEndAt, 28 * MIN);
  // After resuming, the remaining time equals what was left at the pause (15 min).
  const resumed = timed({ pausedAt: null, pausedTotalMs: out.pausedTotalMs, targetEndAt: out.targetEndAt });
  assert.equal(remainingSeconds(resumed, 13 * MIN), 15 * 60);
});

test('several interruptions accumulate pause time', () => {
  let s = timed({ pausedAt: 5 * MIN });
  let adj = resumeAdjustment(s, 6 * MIN);
  s = timed({ pausedTotalMs: adj.pausedTotalMs, targetEndAt: adj.targetEndAt, pausedAt: 10 * MIN });
  adj = resumeAdjustment(s, 12 * MIN);
  assert.equal(adj.pausedTotalMs, 3 * MIN);
  assert.equal(adj.targetEndAt, 28 * MIN);
});

test('a paused session never auto-completes; it expires only after the pause allowance', () => {
  const paused = timed({ pausedAt: 10 * MIN });
  assert.equal(isTimedSessionExpired(paused, 40 * MIN), false);
  assert.equal(isPauseExpired(paused, 10 * MIN + MAX_PAUSE_MS - 1), false);
  assert.equal(isPauseExpired(paused, 10 * MIN + MAX_PAUSE_MS), true);
  assert.equal(isPauseExpired(timed(), 99 * MIN), false);
});

test('ending a paused timed session is INTERRUPTED with the focused time before the pause', () => {
  const out = resolveManualEnd(timed({ pausedAt: 12 * MIN, pausedTotalMs: 2 * MIN }), 40 * MIN);
  assert.equal(out.status, 'INTERRUPTED');
  assert.equal(out.focusedSeconds, 10 * 60);
});

test('ending a timed session that reached its (shifted) target is COMPLETED', () => {
  const s = timed({ pausedTotalMs: 3 * MIN, targetEndAt: 28 * MIN });
  assert.equal(resolveManualEnd(s, 27 * MIN).status, 'INTERRUPTED');
  assert.deepEqual(resolveManualEnd(s, 28 * MIN), { status: 'COMPLETED', focusedSeconds: 25 * 60 });
});
