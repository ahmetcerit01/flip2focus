import assert from 'node:assert/strict';
import { test } from 'node:test';

import { isTimedSessionExpired, MIN_FREE_COMPLETED_SECONDS, resolveManualEnd } from './sessionOutcome';

const T0 = 1_700_000_000_000;
const timed = (minutes: number) => ({
  startedAt: T0,
  mode: 'TIMED' as const,
  plannedSeconds: minutes * 60,
  targetEndAt: T0 + minutes * 60_000,
});
const free = { startedAt: T0, mode: 'FREE' as const, plannedSeconds: null, targetEndAt: null };

test('timed session ended early is INTERRUPTED with real elapsed time', () => {
  assert.deepEqual(resolveManualEnd(timed(25), T0 + 10 * 60_000), { status: 'INTERRUPTED', focusedSeconds: 600 });
});

test('timed session ended at/after target is COMPLETED with the planned duration', () => {
  assert.deepEqual(resolveManualEnd(timed(25), T0 + 26 * 60_000), { status: 'COMPLETED', focusedSeconds: 1500 });
  assert.equal(resolveManualEnd(timed(25), T0 + 25 * 60_000).status, 'COMPLETED');
});

test('free session: short is INTERRUPTED, long enough is COMPLETED', () => {
  assert.equal(resolveManualEnd(free, T0 + (MIN_FREE_COMPLETED_SECONDS - 1) * 1000).status, 'INTERRUPTED');
  assert.deepEqual(resolveManualEnd(free, T0 + 90_000), { status: 'COMPLETED', focusedSeconds: 90 });
});

test('expiry only applies to timed sessions past their target', () => {
  assert.equal(isTimedSessionExpired(timed(25), T0 + 24 * 60_000), false);
  assert.equal(isTimedSessionExpired(timed(25), T0 + 25 * 60_000), true);
  assert.equal(isTimedSessionExpired(free, T0 + 999_999_999), false);
});
