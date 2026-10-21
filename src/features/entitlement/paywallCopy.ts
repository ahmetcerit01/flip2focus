import type { T } from '@/i18n/types';

export interface IntroOffer {
  price: number;
  periodUnit: string;
  periodNumberOfUnits: number;
  cycles: number;
}

const TRIAL_KEYS = {
  DAY: 'paywall.trial.days',
  WEEK: 'paywall.trial.weeks',
  MONTH: 'paywall.trial.months',
  YEAR: 'paywall.trial.years',
} as const;

/** Free-trial length ("3 days" / "3 gün"), or null when there is no free trial. */
export function trialLengthText(tr: T, intro: IntroOffer | null | undefined): string | null {
  if (!intro || intro.price !== 0) return null;
  const key = TRIAL_KEYS[intro.periodUnit as keyof typeof TRIAL_KEYS];
  if (!key) return null;
  return tr(key, { count: intro.periodNumberOfUnits * Math.max(1, intro.cycles) });
}

/**
 * Auto-renewal disclosure required by App Review 3.1.2. `priceString` is the
 * StoreKit-localized price of the selected plan — never reformatted here.
 */
export function renewalDisclosure(
  tr: T,
  opts: { priceString: string; annual: boolean; trial: string | null },
): string {
  const period = tr(opts.annual ? 'paywall.period.year' : 'paywall.period.month');
  const lead = opts.trial
    ? tr('paywall.disclosure.trial', { trial: opts.trial, price: opts.priceString, period })
    : tr('paywall.disclosure.noTrial', { price: opts.priceString, period });
  return `${lead} ${tr('paywall.disclosure.rest')}`;
}
