import assert from 'node:assert/strict';
import { test } from 'node:test';

import { classifyPurchaseError } from './purchaseErrors';
import { selectPlanPackages } from './planPackages';

test('purchase errors are classified safely', () => {
  assert.equal(classifyPurchaseError({ userCancelled: true, code: '1' }), 'cancelled');
  assert.equal(classifyPurchaseError({ code: '1' }), 'cancelled');
  assert.equal(classifyPurchaseError({ code: '20' }), 'pending');
  assert.equal(classifyPurchaseError({ code: '10' }), 'network');
  assert.equal(classifyPurchaseError({ code: '35' }), 'network');
  assert.equal(classifyPurchaseError({ code: '6' }), 'alreadyPurchased');
  assert.equal(classifyPurchaseError({ code: '3' }), 'notAllowed');
  assert.equal(classifyPurchaseError({ code: '5' }), 'unavailable');
  assert.equal(classifyPurchaseError({ code: '0' }), 'other');
  assert.equal(classifyPurchaseError(undefined), 'other');
  assert.equal(classifyPurchaseError(new Error('boom')), 'other');
});

test('only monthly and yearly plans are offered, once each, in store order', () => {
  const pkgs = [
    { identifier: 'w', packageType: 'WEEKLY' },
    { identifier: 'a', packageType: 'ANNUAL' },
    { identifier: 'l', packageType: 'LIFETIME' },
    { identifier: 'm', packageType: 'MONTHLY' },
    { identifier: 'm2', packageType: 'MONTHLY' },
  ];
  assert.deepEqual(selectPlanPackages(pkgs).map((p) => p.identifier), ['a', 'm']);
  assert.deepEqual(selectPlanPackages([{ identifier: 'x', packageType: 'CUSTOM' }]), []);
  assert.deepEqual(selectPlanPackages(null), []);
});
