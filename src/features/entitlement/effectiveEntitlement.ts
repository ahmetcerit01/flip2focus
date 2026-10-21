import { usePurchasesStore, type DevProOverride } from '@/stores/purchasesStore';

/**
 * Single source of truth for "does this user have Pro?". Every Pro gate must
 * read this instead of `usePurchasesStore().isPro`, which is only the real
 * RevenueCat entitlement. A missing/failed RevenueCat setup leaves the real
 * entitlement false, i.e. the user is simply Free — never blocked.
 *
 * The dev override only exists under __DEV__; in release builds it is ignored
 * regardless of store contents.
 */
export function resolveEffectiveIsPro(realIsPro: boolean, override: DevProOverride): boolean {
  if (__DEV__ && override === 'pro') return true;
  if (__DEV__ && override === 'free') return false;
  return realIsPro;
}

export function useEffectiveIsPro(): boolean {
  return usePurchasesStore((s) => resolveEffectiveIsPro(s.isPro, s.devProOverride));
}

export function getEffectiveIsPro(): boolean {
  const { isPro, devProOverride } = usePurchasesStore.getState();
  return resolveEffectiveIsPro(isPro, devProOverride);
}
