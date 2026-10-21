/**
 * Pure classification of RevenueCat errors (no react-native imports, so it is
 * unit-testable). Codes are RevenueCat's PURCHASES_ERROR_CODE string values.
 */
export type PurchaseFailure = 'cancelled' | 'pending' | 'network' | 'alreadyPurchased' | 'notAllowed' | 'unavailable' | 'other';

const NETWORK = new Set(['10', '32', '35']); // NETWORK_ERROR, PRODUCT_REQUEST_TIMED_OUT, OFFLINE_CONNECTION
const ALREADY = new Set(['6', '7', '13']); // PRODUCT_ALREADY_PURCHASED, RECEIPT_ALREADY_IN_USE, …IN_USE_BY_OTHER_SUBSCRIBER
const UNAVAILABLE = new Set(['2', '5']); // STORE_PROBLEM, PRODUCT_NOT_AVAILABLE_FOR_PURCHASE

export function classifyPurchaseError(err: unknown): PurchaseFailure {
  const e = (err ?? {}) as { code?: string | number; userCancelled?: boolean | null };
  const code = e.code == null ? '' : String(e.code);
  if (e.userCancelled || code === '1') return 'cancelled';
  if (code === '20') return 'pending'; // Ask to Buy / deferred: not a failure, not a success
  if (NETWORK.has(code)) return 'network';
  if (ALREADY.has(code)) return 'alreadyPurchased';
  if (code === '3') return 'notAllowed';
  if (UNAVAILABLE.has(code)) return 'unavailable';
  return 'other';
}
