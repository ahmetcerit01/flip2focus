/**
 * The Pro Reveal is the last onboarding step. It is shown only when a purchase
 * can really be made (RevenueCat configured and plans loaded). Otherwise the
 * flow ends after the previous step, so users never see a purchase screen that
 * cannot work. Development builds always show it so the design stays reviewable.
 */
export function isProStepAvailable(canPurchase: boolean, isDev: boolean): boolean {
  return isDev || canPurchase;
}

/** Index of the last reachable onboarding step. */
export function lastOnboardingStep(totalSteps: number, proAvailable: boolean): number {
  return proAvailable ? totalSteps - 1 : totalSteps - 2;
}
