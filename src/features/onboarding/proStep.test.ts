import assert from 'node:assert/strict';
import { test } from 'node:test';

import { isProStepAvailable, lastOnboardingStep } from './proStep';

test('Pro step is hidden in production unless a purchase is really possible', () => {
  assert.equal(isProStepAvailable(false, false), false); // RevenueCat missing / no plans
  assert.equal(isProStepAvailable(true, false), true);
  assert.equal(isProStepAvailable(false, true), true); // dev builds keep the design reviewable
});

test('without Pro the flow ends one step earlier', () => {
  assert.equal(lastOnboardingStep(7, true), 6);
  assert.equal(lastOnboardingStep(7, false), 5);
});
