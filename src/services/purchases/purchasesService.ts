import Constants, { ExecutionEnvironment } from 'expo-constants';
import { Platform } from 'react-native';
import Purchases, {
  PurchasesError,
  type CustomerInfo,
  type PurchasesOffering,
  type PurchasesPackage,
} from 'react-native-purchases';

import { t, type TKey } from '@/i18n';
import { classifyPurchaseError, type PurchaseFailure } from '@/services/purchases/purchaseErrors';
import { PRO_ENTITLEMENT_ID, REVENUECAT_IOS_API_KEY } from '@/config/purchases';

let configured = false;

/** Expo Go has no native RevenueCat store; purchases must stay off there. Dev/production builds are 'bare' or 'standalone'. */
export const isExpoGo = Constants.executionEnvironment === ExecutionEnvironment.StoreClient;

export function isPurchasesConfigured(): boolean {
  return configured && REVENUECAT_IOS_API_KEY.length > 0;
}

export async function configurePurchases(): Promise<void> {
  if (configured || Platform.OS !== 'ios') return;
  if (isExpoGo) {
    console.warn('[purchases] Running in Expo Go — native purchases are disabled. Use a development build.');
    return;
  }
  if (!REVENUECAT_IOS_API_KEY) {
    console.warn('[purchases] EXPO_PUBLIC_REVENUECAT_IOS_KEY is not set — Pro purchases are disabled. See STORE_SETUP.md.');
    return;
  }
  try {
    Purchases.configure({ apiKey: REVENUECAT_IOS_API_KEY });
    configured = true;
  } catch (err) {
    configured = false;
    console.warn('[purchases] configure failed — purchases disabled:', (err as Error)?.message);
  }
}

export function customerInfoHasPro(info: CustomerInfo): boolean {
  return Boolean(info.entitlements.active[PRO_ENTITLEMENT_ID]);
}

export async function fetchCustomerInfo(): Promise<CustomerInfo | null> {
  if (!isPurchasesConfigured()) return null;
  return Purchases.getCustomerInfo();
}

export async function fetchCurrentOffering(): Promise<PurchasesOffering | null> {
  if (!isPurchasesConfigured()) return null;
  const offerings = await Purchases.getOfferings();
  return offerings.current;
}

export function addCustomerInfoListener(listener: (info: CustomerInfo) => void): () => void {
  if (!isPurchasesConfigured()) return () => {};
  Purchases.addCustomerInfoUpdateListener(listener);
  return () => Purchases.removeCustomerInfoUpdateListener(listener);
}

export type PurchaseOutcome =
  /** Purchase went through AND the `pro` entitlement is active — the only outcome that unlocks Pro. */
  | { kind: 'success' }
  | { kind: 'cancelled' }
  /** Ask to Buy / deferred payment: neither a failure nor a success. */
  | { kind: 'pending' }
  /** Store charged/confirmed but the `pro` entitlement is not active (misconfigured offering, sync lag). */
  | { kind: 'notActive' }
  | { kind: 'error'; message: string };

const PURCHASE_MESSAGE: Record<PurchaseFailure, TKey> = {
  cancelled: 'paywall.error.purchase',
  pending: 'paywall.error.purchase',
  network: 'paywall.error.network',
  alreadyPurchased: 'paywall.error.alreadyPurchased',
  notAllowed: 'paywall.error.notAllowed',
  unavailable: 'paywall.error.productUnavailable',
  other: 'paywall.error.purchase',
};

export async function purchasePackage(pkg: PurchasesPackage): Promise<PurchaseOutcome> {
  if (!isPurchasesConfigured()) return { kind: 'error', message: t('paywall.error.unavailable') };
  try {
    const { customerInfo } = await Purchases.purchasePackage(pkg);
    // Premium is granted only from a confirmed, active entitlement — never from "the call returned".
    return customerInfoHasPro(customerInfo) ? { kind: 'success' } : { kind: 'notActive' };
  } catch (err) {
    const failure = classifyPurchaseError(err);
    if (failure === 'cancelled') return { kind: 'cancelled' };
    if (failure === 'pending') return { kind: 'pending' };
    // RevenueCat/StoreKit messages are English-only; log them, show the localized text.
    console.warn('[purchases] purchase failed:', (err as PurchasesError)?.message);
    return { kind: 'error', message: t(PURCHASE_MESSAGE[failure]) };
  }
}

export type RestoreOutcome =
  | { kind: 'success' }
  | { kind: 'nothingToRestore' }
  | { kind: 'error'; message: string };

export async function restorePurchases(): Promise<RestoreOutcome> {
  if (!isPurchasesConfigured()) return { kind: 'error', message: t('paywall.error.unavailable') };
  try {
    const info = await Purchases.restorePurchases();
    return customerInfoHasPro(info) ? { kind: 'success' } : { kind: 'nothingToRestore' };
  } catch (err) {
    const failure = classifyPurchaseError(err);
    console.warn('[purchases] restore failed:', (err as PurchasesError)?.message);
    return { kind: 'error', message: t(failure === 'network' ? 'paywall.error.network' : 'paywall.error.restore') };
  }
}
