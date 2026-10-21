import { getEffectiveIsPro, useEffectiveIsPro } from '@/features/entitlement/effectiveEntitlement';

/**
 * Single gate for any ad surface. The app has no AdMob SDK yet; when one is
 * added, every ad component must render only if this returns true so an
 * active `pro` entitlement (real or dev-override) never sees ads.
 */
export function useShouldShowAds(): boolean {
  return !useEffectiveIsPro();
}

export function shouldShowAds(): boolean {
  return !getEffectiveIsPro();
}
