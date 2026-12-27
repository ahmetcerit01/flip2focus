import type { PurchasesOffering } from 'react-native-purchases';
import { create } from 'zustand';

import {
  addCustomerInfoListener,
  configurePurchases,
  customerInfoHasPro,
  fetchCurrentOffering,
  fetchCustomerInfo,
  isPurchasesConfigured,
} from '@/services/purchases/purchasesService';

/** Dev-only entitlement override. Never persisted; ignored outside __DEV__. */
export type DevProOverride = 'real' | 'free' | 'pro';

export type PurchaseFlowState = 'idle' | 'purchasing' | 'restoring';

interface PurchasesState {
  /** REAL RevenueCat entitlement only. Gates must use useEffectiveIsPro(). */
  isPro: boolean;
  devProOverride: DevProOverride;
  setDevProOverride: (value: DevProOverride) => void;
  entitlementLoaded: boolean;
  offering: PurchasesOffering | null;
  offeringLoaded: boolean;
  flowState: PurchaseFlowState;
  lastError: string | null;
  init: () => Promise<void>;
  refreshEntitlement: () => Promise<void>;
  /** Resolves once the first entitlement read has finished, so gates never act on the pre-load "not Pro" default. */
  ensureEntitlementLoaded: () => Promise<void>;
  loadOffering: () => Promise<void>;
  setFlowState: (state: PurchaseFlowState) => void;
  setLastError: (message: string | null) => void;
}

export const usePurchasesStore = create<PurchasesState>()((set, get) => ({
  isPro: false,
  devProOverride: 'real',
  setDevProOverride: (value) => {
    if (__DEV__) set({ devProOverride: value });
  },
  entitlementLoaded: false,
  offering: null,
  offeringLoaded: false,
  flowState: 'idle',
  lastError: null,

  init: async () => {
    try {
      await configurePurchases();
      if (isPurchasesConfigured()) {
        addCustomerInfoListener((info) => set({ isPro: customerInfoHasPro(info) }));
      }
    } catch (err) {
      console.warn('[purchases] init failed:', err instanceof Error ? err.message : String(err));
    }
    await get().refreshEntitlement();
  },

  refreshEntitlement: async () => {
    try {
      const info = await fetchCustomerInfo();
      set({ isPro: info ? customerInfoHasPro(info) : false, entitlementLoaded: true });
    } catch {
      set({ entitlementLoaded: true });
    }
  },

  ensureEntitlementLoaded: async () => {
    if (!isPurchasesConfigured() || get().entitlementLoaded) return;
    await get().refreshEntitlement();
  },

  loadOffering: async () => {
    set({ offeringLoaded: false });
    try {
      const offering = await fetchCurrentOffering();
      set({ offering, offeringLoaded: true });
    } catch (err) {
      set({ offering: null, offeringLoaded: true, lastError: err instanceof Error ? err.message : String(err) });
    }
  },

  setFlowState: (flowState) => set({ flowState }),
  setLastError: (lastError) => set({ lastError }),
}));
