import assert from 'node:assert/strict';
import { test } from 'node:test';

import { sessionLockTarget } from './sessionGuard';

test('no session → no lock', () => {
  assert.equal(sessionLockTarget(false, 'idle', '/(tabs)/home'), null);
  assert.equal(sessionLockTarget(false, 'idle', '/paywall'), null);
});

test('running session pins the user to the active screen, including deep links', () => {
  assert.equal(sessionLockTarget(true, 'active', '/focus/active'), null);
  assert.equal(sessionLockTarget(true, 'active', '/home'), '/focus/active');
  assert.equal(sessionLockTarget(true, 'active', '/settings'), '/focus/active');
  assert.equal(sessionLockTarget(true, 'active', '/paywall'), '/focus/active');
  assert.equal(sessionLockTarget(true, 'active', '/onboarding/flow'), '/focus/active');
  assert.equal(sessionLockTarget(true, 'grace', '/history'), '/focus/active');
});

test('paused session pins the user to the paused screen and back again on resume', () => {
  assert.equal(sessionLockTarget(true, 'paused', '/focus/active'), '/focus/paused');
  assert.equal(sessionLockTarget(true, 'paused', '/focus/paused'), null);
  assert.equal(sessionLockTarget(true, 'active', '/focus/paused'), '/focus/active');
});
