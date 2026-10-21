import { useEffect, useState } from 'react';
import { Alert } from 'react-native';
import type { PurchasesPackage } from 'react-native-purchases';

import { trialLengthText } from '@/features/entitlement/paywallCopy';
import { useI18n } from '@/i18n';
import type { T } from '@/i18n/types';
import { selectPlanPackages } from '@/services/purchases/planPackages';
import { isPurchasesConfigured, purchasePackage, restorePurchases } from '@/services/purchases/purchasesService';
import { usePurchasesStore } from '@/stores/purchasesStore';

/** "3 days" when the package carries a free intro offer, else null. Never invented. */
export function freeTrialLabel(tr: T, pkg: PurchasesPackage | null): string | null {
  return trialLengthText(tr, pkg?.product.introPrice);
}

/** Localized billing period of a package ("year", "ay", …). */
export function packagePeriod(tr: T, pkg: PurchasesPackage): string {
  switch (pkg.packageType) {
    case 'ANNUAL':
      return tr('paywall.period.year');
    case 'SIX_MONTH':
      return tr('paywall.period.months6');
    case 'THREE_MONTH':
      return tr('paywall.period.months3');
    case 'WEEKLY':
      return tr('paywall.period.week');
    case 'LIFETIME':
      return tr('paywall.period.once');
    default:
      return tr('paywall.period.month');
  }
}

export type PaywallOutcome = 'purchased' | 'skipped';

/**
 * Purchase state for the Pro Reveal step. Mirrors the paywall's logic but
 * stays headless so the onboarding stage can render it in its own style.
 */
export function useOnboardingPaywall() {
  const { t: tr } = useI18n();
  const offering = usePurchasesStore((s) => s.offering);
  const offeringLoaded = usePurchasesStore((s) => s.offeringLoaded);
  const flowState = usePurchasesStore((s) => s.flowState);
  const setFlowState = usePurchasesStore((s) => s.setFlowState);
  const refreshEntitlement = usePurchasesStore((s) => s.refreshEntitlement);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  useEffect(() => {
    usePurchasesStore.getState().loadOffering();
  }, []);

  const packages = selectPlanPackages(offering?.availablePackages);
  const fallback = packages.find((p) => p.packageType === 'ANNUAL') ?? packages[0] ?? null;
  const selected = packages.find((p) => p.identifier === selectedId) ?? fallback;
  const trial = freeTrialLabel(tr, selected);

  const ctaLabel = !selected
    ? tr('common.continue')
    : trial
      ? tr('onb.pro.startTrial', { trial })
      : tr('onb.pro.unlock');
  const priceNote = selected
    ? tr(trial ? 'onb.pro.note.trial' : 'onb.pro.note.noTrial', {
        trial: trial ?? '',
        price: selected.product.priceString,
        period: packagePeriod(tr, selected),
      })
    : isPurchasesConfigured() && !offeringLoaded
      ? tr('onb.pro.loading')
      : undefined;

  /** Resolves 'purchased' only on a real, successful purchase. */
  const purchase = async (): Promise<PaywallOutcome | 'stay'> => {
    if (!selected) return 'skipped';
    setFlowState('purchasing');
    const outcome = await purchasePackage(selected);
    setFlowState('idle');
    if (outcome.kind === 'success') {
      await refreshEntitlement();
      return 'purchased';
    }
    if (outcome.kind === 'pending') Alert.alert(tr('paywall.pendingTitle'), tr('paywall.pendingBody'));
    else if (outcome.kind === 'notActive') {
      await refreshEntitlement();
      Alert.alert(tr('paywall.notActiveTitle'), tr('paywall.notActiveBody'));
    } else if (outcome.kind === 'error') Alert.alert(tr('paywall.purchaseFailed'), outcome.message);
    // 'cancelled' stays silent; in every non-success case the user remains on the step and can tap "Not now".
    return 'stay';
  };

  const restore = async (): Promise<boolean> => {
    if (!isPurchasesConfigured()) return false;
    setFlowState('restoring');
    const outcome = await restorePurchases();
    setFlowState('idle');
    if (outcome.kind === 'success') {
      await refreshEntitlement();
      return true;
    }
    if (outcome.kind === 'nothingToRestore') {
      Alert.alert(tr('paywall.nothingTitle'), tr('paywall.nothingBody'));
    } else {
      Alert.alert(tr('paywall.restoreFailed'), outcome.message);
    }
    return false;
  };

  return {
    packages,
    selected,
    select: setSelectedId,
    ctaLabel,
    priceNote,
    purchasing: flowState === 'purchasing',
    restoring: flowState === 'restoring',
    canRestore: isPurchasesConfigured(),
    /** True only when RevenueCat is configured AND real, purchasable plans were loaded. */
    canPurchase: isPurchasesConfigured() && offeringLoaded && packages.length > 0,
    purchase,
    restore,
  };
}

export type OnboardingPaywall = ReturnType<typeof useOnboardingPaywall>;
