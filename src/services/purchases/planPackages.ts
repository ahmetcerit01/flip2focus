/**
 * The paywall sells exactly two plans: monthly and yearly. Anything else in
 * the offering (weekly, lifetime, custom) is ignored so it can never be shown
 * with a wrong label. Order and prices come from the store untouched.
 */
export function selectPlanPackages<T extends { packageType: string }>(packages: readonly T[] | null | undefined): T[] {
  const list = packages ?? [];
  const monthly = list.find((p) => p.packageType === 'MONTHLY');
  const annual = list.find((p) => p.packageType === 'ANNUAL');
  return list.filter((p) => p === monthly || p === annual);
}
