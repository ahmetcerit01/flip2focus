import assert from 'node:assert/strict';
import { test } from 'node:test';

import { createTranslator } from '@/i18n/core';
import { dictionaries } from '@/i18n/locales';
import type { T } from '@/i18n/types';

import { renewalDisclosure, trialLengthText } from './paywallCopy';

const en = createTranslator('en', dictionaries) as T;
const tr = createTranslator('tr', dictionaries) as T;

test('trialLengthText only reports free intro offers', () => {
  assert.equal(trialLengthText(en, { price: 0, periodUnit: 'DAY', periodNumberOfUnits: 3, cycles: 1 }), '3 days');
  assert.equal(trialLengthText(en, { price: 0, periodUnit: 'WEEK', periodNumberOfUnits: 1, cycles: 1 }), '1 week');
  assert.equal(trialLengthText(tr, { price: 0, periodUnit: 'DAY', periodNumberOfUnits: 3, cycles: 1 }), '3 gün');
  assert.equal(trialLengthText(en, { price: 0.99, periodUnit: 'MONTH', periodNumberOfUnits: 1, cycles: 1 }), null);
  assert.equal(trialLengthText(en, null), null);
});

test('renewalDisclosure keeps the StoreKit price string verbatim and states renewal terms', () => {
  const e = renewalDisclosure(en, { priceString: '$29.99', annual: true, trial: '3 days' });
  assert.match(e, /\$29\.99 per year/);
  assert.match(e, /3 days free trial/);
  assert.match(e, /24 hours/);
  const t = renewalDisclosure(tr, { priceString: '₺499,99', annual: false, trial: null });
  assert.match(t, /₺499,99/);
  assert.match(t, /24 saat/);
});
