import { requireOptionalNativeModule } from 'expo-modules-core';

import type {
  ActivityPickerResult,
  ScreenTimeAuthorizationStatus,
  ShieldStartResult,
  ShieldState,
} from './Flip2FocusScreenTime.types';

interface Flip2FocusScreenTimeNativeModule {
  requestAuthorization(): Promise<ScreenTimeAuthorizationStatus>;
  getAuthorizationStatus(): Promise<ScreenTimeAuthorizationStatus>;
  presentActivityPicker(): Promise<ActivityPickerResult>;
  getSelectedCount(): Promise<number>;
  startShielding(sessionId: string, endsAt: number): Promise<ShieldStartResult>;
  resetAllShields(): Promise<void>;
  getShieldState(): Promise<ShieldState>;
  stopShielding(sessionId?: string): Promise<void>;
  isShieldingActive(): Promise<boolean>;
}

const nativeModule = requireOptionalNativeModule<Flip2FocusScreenTimeNativeModule>('Flip2FocusScreenTimeModule');

export function requestAuthorization(): Promise<ScreenTimeAuthorizationStatus> {
  return nativeModule?.requestAuthorization() ?? Promise.resolve('notDetermined');
}

export function getAuthorizationStatus(): Promise<ScreenTimeAuthorizationStatus> {
  return nativeModule?.getAuthorizationStatus() ?? Promise.resolve('notDetermined');
}

export function presentActivityPicker(): Promise<ActivityPickerResult> {
  return nativeModule?.presentActivityPicker() ?? Promise.resolve({ selectedCount: 0 });
}

export function getSelectedCount(): Promise<number> {
  return nativeModule?.getSelectedCount() ?? Promise.resolve(0);
}

export function startShielding(sessionId: string, endsAt: number): Promise<ShieldStartResult> {
  return nativeModule?.startShielding(sessionId, endsAt) ?? Promise.resolve('unavailable');
}

export function resetAllShields(): Promise<void> {
  return nativeModule?.resetAllShields() ?? Promise.resolve();
}

export function getShieldState(): Promise<ShieldState> {
  return nativeModule?.getShieldState() ?? Promise.resolve({ active: false, sessionId: '', endsAt: 0, monitoring: false });
}

export function stopShielding(sessionId?: string): Promise<void> {
  return nativeModule?.stopShielding(sessionId) ?? Promise.resolve();
}

export function isShieldingActive(): Promise<boolean> {
  return nativeModule?.isShieldingActive() ?? Promise.resolve(false);
}

export type { ActivityPickerResult, ScreenTimeAuthorizationStatus, ShieldStartResult, ShieldState };
