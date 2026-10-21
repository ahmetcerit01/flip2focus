import type { ScreenTimeAuthorizationStatus, ShieldStartResult, ShieldState } from 'flip2focus-screen-time';

type NativeModule = typeof import('flip2focus-screen-time');

let nativeModule: NativeModule | null = null;
let resolved = false;

/**
 * Lazily resolves the native module. Returns null when it isn't compiled
 * into the current binary yet (e.g. an interim JS-only dev iteration before
 * a fresh native build) so the rest of the app can degrade gracefully
 * instead of crashing on import.
 */
function getNative(): NativeModule | null {
  if (resolved) return nativeModule;
  resolved = true;
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    nativeModule = require('flip2focus-screen-time');
  } catch {
    nativeModule = null;
  }
  return nativeModule;
}

export function isScreenTimeModuleAvailable(): boolean {
  return getNative() !== null;
}

export async function requestScreenTimeAuthorization(): Promise<ScreenTimeAuthorizationStatus> {
  const native = getNative();
  if (!native) return 'notDetermined';
  return native.requestAuthorization();
}

export async function getScreenTimeAuthorizationStatus(): Promise<ScreenTimeAuthorizationStatus> {
  const native = getNative();
  if (!native) return 'notDetermined';
  return native.getAuthorizationStatus();
}

export async function presentBlockedAppsPicker(): Promise<number> {
  const native = getNative();
  if (!native) return 0;
  const result = await native.presentActivityPicker();
  return result.selectedCount;
}

export async function getBlockedAppsCount(): Promise<number> {
  const native = getNative();
  if (!native) return 0;
  return native.getSelectedCount();
}

/** Never throws: a Screen Time failure must not break starting a session. */
export async function startShielding(sessionId: string, endsAt: number): Promise<ShieldStartResult> {
  const native = getNative();
  if (!native) return 'unavailable';
  try {
    return await native.startShielding(sessionId, endsAt);
  } catch {
    return 'unavailable';
  }
}

export async function stopShielding(sessionId?: string): Promise<void> {
  const native = getNative();
  if (!native) return;
  try {
    await native.stopShielding(sessionId);
  } catch {
    // Clearing is best-effort; reconcileShield retries on the next launch/foreground.
  }
}

export async function resetAllShields(): Promise<void> {
  const native = getNative();
  if (!native) return;
  await native.resetAllShields();
}

export async function getShieldState(): Promise<ShieldState> {
  const native = getNative();
  if (!native) return { active: false, sessionId: '', endsAt: 0, monitoring: false };
  return native.getShieldState();
}

export async function isShieldingActive(): Promise<boolean> {
  const native = getNative();
  if (!native) return false;
  return native.isShieldingActive();
}
